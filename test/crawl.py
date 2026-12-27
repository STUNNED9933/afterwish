# (2.77.0) The crawler. Ko Ko, 27 December 2026: "Many bugs were noticed while I was playing with the UI, and many were found easily. It seems your old testing methods have not been very effective".
# The other tests check rules; this one behaves like somebody clicking about. It opens every window by its key, presses every tab and every harmless button in it, twice over, at several sizes, and after each
# press looks for the things a player would notice: an error, a word like "undefined", a picture that did not load, a scrollbar that should not be there, a button something else is lying on, text cut off, two
# windows at once, a window Esc does not close.   python3 test/crawl.py [dist] [out] [--quick]
import http.server, threading, sys, json, pathlib, re
from playwright.sync_api import sync_playwright
args = [a for a in sys.argv[1:] if not a.startswith('--')]
DIST = args[0] if args else 'dist'; OUT = pathlib.Path(args[1] if len(args) > 1 else '/tmp/crawl'); OUT.mkdir(parents=True, exist_ok=True)
QUICK = '--quick' in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
LOOK = r"""(root) => { const bad = [], vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return null; if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null; return r; };
  const name = (e) => { const p = []; for (let n = e; n && n !== document.body && p.length < 4; n = n.parentElement) p.unshift(n.id ? '#' + n.id : n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join(' > '); };
  const R = root ? document.querySelector(root) : document.body; if (!R) return bad;
  const inside = (e, r) => { for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(c.overflowY + c.overflowX)) { const q = p.getBoundingClientRect(); if (r.top + r.height / 2 < q.top || r.top + r.height / 2 > q.bottom || r.left + r.width / 2 < q.left || r.left + r.width / 2 > q.right) return false; } } return true; };
  for (const e of R.querySelectorAll('*')) { if (e.closest('#world-ui, svg, canvas, script, style')) continue; const r = vis(e); if (!r) continue; const c = getComputedStyle(e);
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim();
    if (own && /\bundefined\b|\bNaN\b|\[object |\bnull\b|\$\{|Infinity/.test(own)) bad.push(['words', name(e), own.slice(0, 80)]);
    if (e.tagName === 'IMG' && e.complete && !e.naturalWidth && e.getAttribute('src')) bad.push(['picture', name(e), e.getAttribute('src').slice(0, 80)]);
    if (/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 40 && e.offsetHeight - e.clientHeight > 3) bad.push(['sideways', name(e), `${e.scrollWidth} in ${e.clientWidth}`]);
    if (own && own.length > 2 && inside(e, r) && c.textOverflow !== 'ellipsis' && /hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 8) bad.push(['cut', name(e), own.slice(0, 60)]);
    if ((e.tagName === 'BUTTON' || e.getAttribute('role') === 'tab') && !e.disabled && c.pointerEvents !== 'none' && inside(e, r)) { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x > 0 && y > 0 && x < innerWidth && y < innerHeight) { const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) { const over = t.closest('#tutor, #tooltip, .tooltip, #boot') ? null : name(t); if (over) bad.push(['covered', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', over]); } else if (t && t !== e && t.contains(e) && c.pointerEvents !== 'none') bad.push(['dead', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', name(t)]); }
      if (r.right > innerWidth + 2 || r.bottom > innerHeight + 2 || r.left < -2 || r.top < -2) bad.push(['off', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', [r.left, r.top, r.right, r.bottom].map(Math.round).join()]); }
  } return bad; }"""
OPEN = "() => [...document.querySelectorAll('section, dialog, [role=dialog]')].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().width > 200 && e.getBoundingClientRect().height > 120 && !e.parentElement.closest('section, dialog, [role=dialog]')).map((e) => '#' + e.id)"
# what is never pressed: it spends, gives away, deletes, leaves, or opens another site
NEVER = re.compile(r'delete|scrap|sell|buy|leave|quit|log ?out|sign|reset|rebirth|discard|unlink|erase|wipe|start fresh|burn|trade|post|send|report|download|discord|steam|google|export|import|copy|paste|share|reload|fuse|smash|convert|donate|give|claim|accept|abandon|enter|challenge|go\b|travel|warp|teleport|full ?screen|record|roll|cube|flame|upgrade|enhance|craft|forge|learn|assign|spend|exchange|swap server|title|town|haven', re.I)
found, seen, errs = [], set(), []
def report(kind, where, what, more, page=None):
    key = (kind, re.sub(r'\d+', '#', what), re.sub(r'\d+', '#', where.split(' ')[0]))
    if key in seen: return
    seen.add(key); n = len(found); found.append([kind, where, what, more]); print(f'{kind:9} {where} | {what} | {more}', flush=True)
    if page and n < 80:
        try: page.screenshot(path=str(OUT / f'{n:03d}_{kind}.png'))
        except Exception: pass
def look(g, where, root=None):
    for e in errs: report('error', where, e, '', g)
    errs.clear()
    for k, what, more in g.evaluate(LOOK, root): report(k, where, what, more, g)
def idle(g, ms=250): g.wait_for_timeout(ms)
SIZES = [(1280, 720)] if QUICK else [(1280, 720), (1920, 1040), (1100, 640)]
HEROES = [('warrior', 'berserker', 100)] if QUICK else [('warrior', 'berserker', 200), ('rogue', 'shadowdancer', 1), ('mage', 'leymage', 35)]
KEYS = [('Tab', 'Inventory'), ('l', 'Skills'), ('j', 'Journal'), ('m', 'Map'), ('h', 'Guide'), ('k', 'k'), ('o', 'o'), ('p', 'p'), ('u', 'Wishkin'), ('b', 'b'), ('n', 'n'), ('y', 'y'), ('i', 'i'), ('g', 'g'), ('Shift+U', 'Collection'), ('Shift+X', 'Emotes'), ('?', 'Help'), ('Escape', 'Menu')]
with sync_playwright() as pw:
    b = pw.chromium.launch(ignore_default_args=['--hide-scrollbars'], args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for W, Hh in SIZES:
        for cls, spec, lv in HEROES:
            g = b.new_page(viewport={'width': W, 'height': Hh}); g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.on('dialog', lambda d: d.dismiss())
            g.add_init_script("window.__noWarm = 1; localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true, gpuGate: 'x', tutSkipSeen: true, tutSeen: %s }))" % json.dumps([]))
            g.goto(URL); g.wait_for_function('() => window.game'); idle(g, 2500)
            g.evaluate("([c, s, l]) => game.realmMake({ cls: c, spec: s, level: l, gear: 'typical' }, { map: 'town' })", [cls, spec, lv]); idle(g, 2500)
            g.wait_for_function("() => document.getElementById('boot').classList.contains('gone')", timeout=120000); idle(g, 1200)
            tag = f'{W}x{Hh} {spec}{lv}'
            g.evaluate("() => { const s = document.createElement('style'); s.textContent = '#tutor, #tutor-held { display: none !important; }'; document.head.appendChild(s); }")
            look(g, f'{tag} play')
            base = g.evaluate(OPEN)
            for key, label in KEYS:
                g.keyboard.press(key); idle(g, 450)
                now = [s for s in g.evaluate(OPEN) if s not in base]
                if not now: continue
                w = now[-1]; where = f'{tag} {label} {w}'
                look(g, where)
                pressed = set()
                for turn in range(2):
                    n = 0
                    while n < (20 if QUICK else 60):
                        btns = g.evaluate("(w) => { const R = document.querySelector(w); if (!R) return []; return [...R.querySelectorAll('button, [role=tab], summary, label.tab')].filter((e) => !e.disabled && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map((e, i) => { e.dataset.cr = i; return [i, (e.id || '') + '|' + (e.getAttribute('aria-label') || e.title || '') + '|' + e.textContent.trim().slice(0, 40)]; }); }", w) if w != '#null' else []
                        nxt = next(((i, t) for i, t in btns if t not in pressed and not NEVER.search(t) and not re.search(r'close|×|✕|back', t, re.I)), None)
                        if not nxt: break
                        i, t = nxt; pressed.add(t); n += 1
                        try: g.evaluate("([w, i]) => { const e = document.querySelector(`${w} [data-cr='${i}']`); e && e.click(); }", [w, i])
                        except Exception as e: report('error', where, str(e)[:160], t, g)
                        idle(g, 160); look(g, f'{where} > {t[-26:]}')
                        if not g.evaluate("(w) => { const e = document.querySelector(w); return !!e && e.checkVisibility(); }", w):
                            for _ in range(3):
                                if [s for s in g.evaluate(OPEN) if s not in base]: g.keyboard.press('Escape'); idle(g, 250)
                            g.keyboard.press(key); idle(g, 400)
                            if not g.evaluate("(w) => { const e = document.querySelector(w); return !!e && e.checkVisibility(); }", w): break
                    pressed = set() if not QUICK and turn == 0 and len(pressed) < 12 else pressed
                for _ in range(4):
                    if g.evaluate("() => document.body.dataset.mode") == 'play' and not [s for s in g.evaluate(OPEN) if s not in base]: break
                    g.keyboard.press('Escape'); idle(g, 300)
                left = [s for s in g.evaluate(OPEN) if s not in base]
                if left or g.evaluate("() => document.body.dataset.mode") != 'play': report('stuck', where, f"Esc four times, and still {left} mode {g.evaluate('() => document.body.dataset.mode')}", '', g); g.evaluate("() => game.setMode && game.setMode('play')")
            g.close()
    b.close()
json.dump(found, open(OUT / 'found.json', 'w'), indent=1)
hard = [f for f in found if f[0] in ('error', 'words', 'picture', 'stuck', 'dead')]
print(f'crawl: {len(found)} things to look at, {len(hard)} of them plainly broken'); sys.exit(1 if hard else 0)
