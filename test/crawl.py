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
    if (e.tagName === 'BUTTON' && c.borderTopStyle === 'outset') bad.push(['plain', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', 'the browser\'s own grey button']);
    if (e.tagName === 'IMG' && e.complete && !e.naturalWidth && e.getAttribute('src')) bad.push(['picture', name(e), e.getAttribute('src').slice(0, 80)]);
    if (/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 40 && e.offsetHeight - e.clientHeight > 3) bad.push(['sideways', name(e), `${e.scrollWidth} in ${e.clientWidth}`]);
    if (own && own.length > 2 && inside(e, r) && c.textOverflow !== 'ellipsis' && /hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 8) bad.push(['cut', name(e), own.slice(0, 60)]);
    if ((e.tagName === 'BUTTON' || e.getAttribute('role') === 'tab') && !e.disabled && c.pointerEvents !== 'none' && inside(e, r)) { const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x > 0 && y > 0 && x < innerWidth && y < innerHeight) { const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) { const float = '[class*=pop], [class*=menu], .mp-card, section, dialog, [role=dialog], [role=menu], [role=listbox], #realm-bar, #realm-note, #emote-wheel', lid = t.closest(float), over = t.closest('#tutor, #tooltip, .tooltip, #boot, #realm-bar, #realm-note') || (lid && !lid.contains(e)) ? null : name(t); // (something open on top of it, or the tester's own bar, is not a fault)
         if (over) bad.push(['covered', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', over]); } else if (t && t !== e && t.contains(e) && c.pointerEvents !== 'none') bad.push(['dead', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', name(t)]); }
      let rolls = false; for (let p = e.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { rolls = true; break; }
      if (!rolls) if (r.right > innerWidth + 2 || r.bottom > innerHeight + 2 || r.left < -2 || r.top < -2) bad.push(['off', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', [r.left, r.top, r.right, r.bottom].map(Math.round).join()]); }
  } return bad; }"""
OPEN = "() => [...document.querySelectorAll('section, dialog, [role=dialog]')].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().width > 200 && e.getBoundingClientRect().height > 120 && !e.parentElement.closest('section, dialog, [role=dialog]')).map((e) => '#' + e.id)"
# what is never pressed: it leaves the page or opens another site. Everything else is (this hero lives only in this browser): buying, selling, burning, starting over, all of it
NEVER = re.compile(r'download|discord|steam|google|export|import|report|send|full ?screen|record|clip|reload|install|save a copy|upload|privacy|terms', re.I)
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
SIZES = [(1280, 720)] if QUICK or '--one' in sys.argv else [(1280, 720), (1920, 1040), (1100, 640)]
HEROES = [('warrior', 'berserker', 100)] if QUICK else [('warrior', 'berserker', 200), ('rogue', 'shadowdancer', 12), ('mage', 'leymage', 35)]
KEYS = [('Tab', 'gear'), ('l', 'skills'), ('j', 'journal'), ('m', 'map'), ('h', 'guide'), ('k', 'k'), ('o', 'o'), ('p', 'p'), ('u', 'wishkin'), ('b', 'b'), ('n', 'n'), ('y', 'y'), ('i', 'i'), ('g', 'g'), ('Shift+U', 'collection'), ('Shift+X', 'emotes'), ('?', 'help'), ('Escape', 'menu')]
PANELS = ['gear', 'talents', 'journal', 'guide', 'travel', 'pause', 'anvil', 'counter', 'auction', 'cashshop', 'casebook', 'expedition', 'festival']  # (the Weekly Echo, the transfer and the old town need a server or a run)
PART = next((a[7:] for a in sys.argv if a.startswith('--part=')), 'keys,panels,people')
BTNS = r"""(w) => { const R = w ? document.querySelector(w) : document.body; if (!R) return []; for (const o of document.querySelectorAll('[data-cr]')) delete o.dataset.cr; return [...R.querySelectorAll('button, [role=tab], summary, label.tab, [role=button]')].filter((e) => !e.disabled && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('#world-ui')).map((e, i) => { e.dataset.cr = i; const on = e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-current') || /(^| )(on|sel|active|here|current)( |$)/.test(e.className); return [i, on, (e.id || '') + '|' + (e.getAttribute('aria-label') || e.title || '') + '|' + e.textContent.trim().replace(/[0-9.,:]+/g, '#').slice(0, 40)]; }); }"""
SHOWN = "(w) => { const e = document.querySelector(w); return !!e && e.checkVisibility(); }"
STATE = r"""(w) => { const e = document.querySelector(w); const words = (q) => [...document.querySelectorAll(q)].map((x) => x.textContent).join('~'); return [document.body.dataset.mode, document.body.className, e ? e.innerHTML.replace(/ data-cr="\d+"/g, '') : '', words('#tooltip, #hint, .hint, .banner, .toast, #toast, #banner, [role=status], [aria-live]'), [...document.querySelectorAll('section, dialog, [role=dialog]')].filter((x) => x.checkVisibility()).map((x) => x.id || x.className).join()].join('^'); }"""
TOP = "() => { const o = [...document.querySelectorAll('section, dialog, [role=dialog]')].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.getBoundingClientRect().width > 200 && e.getBoundingClientRect().height > 80); return o.map((e) => '#' + e.id); }"
FINE = r"""() => { const w = game.world, p = w && w.player; if (!p) return 'no hero'; const bad = []; for (const k of ['x', 'z', 'hp', 'maxHp', 'gold', 'level', 'xp']) if (p[k] !== undefined && typeof p[k] === 'number' && !Number.isFinite(p[k])) bad.push(k + '=' + p[k]); if (p.gold < 0) bad.push('gold ' + p.gold); return bad.join(); }"""
def start_page(g):
    for i in range(4):
        try: g.goto(URL); break
        except Exception: idle(g, 1500)  # (the page was already on its way somewhere: a button that loads it again)
    g.wait_for_function('() => window.game', timeout=90000); idle(g, 2500)
    g.evaluate("() => { const s = document.createElement('style'); s.textContent = '#tutor, #tutor-held { display: none !important; }'; document.head.appendChild(s); }")
def fresh(g, hero, where='town', again=False):
    cls, spec, lv = hero
    if g.evaluate("() => !window.game || ['title', 'chars', 'charmake', 'worlds', 'channels'].includes(document.body.dataset.mode)"): start_page(g)
    g.evaluate("([c, s, l, m]) => { game.renderer.render = game.__r || game.renderer.render; game.realmMake({ cls: c, spec: s, level: l, gear: 'typical' }, { map: m }); }", [cls, spec, lv, where]); idle(g, 1500)
    try: g.wait_for_function("() => document.getElementById('boot').classList.contains('gone') && document.body.dataset.mode === 'play'", timeout=150000)
    except Exception: report('stuck', where, 'a hero set down there never got to play', str(g.evaluate("() => [document.body.dataset.mode, document.getElementById('boot').className]")), g); start_page(g); return fresh(g, hero, where, True) if not again else None
    idle(g, 500)
def quiet(g): g.evaluate("() => { game.__r = game.__r || game.renderer.render; game.renderer.render = () => {}; }")  # (nothing drawn: a click then answers in milliseconds here too)
def shut(g, base, where):
    for _ in range(5):
        if g.evaluate("() => document.body.dataset.mode") == 'play' and not [s for s in g.evaluate(OPEN) if s not in base]: return
        g.keyboard.press('Escape'); idle(g, 200)
    left = [s for s in g.evaluate(OPEN) if s not in base]
    report('stuck', where, f"Esc five times, and still {left} mode {g.evaluate('() => document.body.dataset.mode')}", '', g); g.evaluate("() => game.panel('play')"); idle(g, 200)
def press_all(g, w, where, again, most):
    """every button of the window `w`, once each by its words; `again` opens it anew when a press closed it"""
    print('..', where, flush=True); look(g, where, w); pressed, lost = set(), 0
    for _ in range(most):
        nxt = next(((i, on, t) for i, on, t in g.evaluate(BTNS, w) if t not in pressed and not NEVER.search(t)), None)
        if not nxt: break
        i, on, t = nxt; pressed.add(t); was = g.evaluate(STATE, w); at = f'{where} > {t[-30:]}'
        try: g.evaluate("([w, i]) => { const e = document.querySelector(`${w} [data-cr='${i}']`); if (e) e.click(); }", [w, i])
        except Exception as e: report('error', where, str(e)[:160], t, g)
        idle(g, 130)
        f = g.evaluate(FINE)
        if f: report('hero', at, f, '', g)
        shown = g.evaluate(SHOWN, w)
        top = w if shown else next((x for x in g.evaluate(TOP)[::-1] if x != '#'), None)
        if top or g.evaluate("() => document.body.dataset.mode") == 'play': look(g, at, top)
        if shown and not on and g.evaluate(STATE, w) == was: idle(g, 500); (g.evaluate(STATE, w) == was) and report('nothing', where, t, 'pressed, and nothing at all happened', g)
        if not shown or g.evaluate("() => document.body.dataset.mode") in ('title', 'chars', 'charmake', 'worlds', 'channels'):
            lost += 1
            if lost > 25 or not again(): break
    return len(pressed)
with sync_playwright() as pw:
    b = pw.chromium.launch(ignore_default_args=['--hide-scrollbars'], args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for W, Hh in SIZES:
        for hero in HEROES:
            g = b.new_page(viewport={'width': W, 'height': Hh}); g.on('pageerror', lambda e: errs.append((str(e) + ' ' + str(getattr(e, 'stack', '') or '')[:300])[:420])); g.on('dialog', lambda d: d.dismiss())
            g.add_init_script("window.__noWarm = 1; window.open = () => null; localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true, gpuGate: 'x', tutorialsOff: true }))")
            start_page(g); fresh(g, hero); tag = f'{W}x{Hh} {hero[1]}{hero[2]}'; most = 25 if QUICK else 90
            look(g, f'{tag} play'); quiet(g); base = g.evaluate(OPEN)
            def back_in():
                """alive, in the town, with nothing open"""
                m = g.evaluate("() => [document.body.dataset.mode, game.world && game.world.map && game.world.map.id, !!(game.world && game.world.player && game.world.player.hp > 0)]")
                if m[0] in ('title', 'chars', 'charmake', 'worlds', 'channels', 'defeat') or m[1] != 'town' or not m[2]: fresh(g, hero); quiet(g)
            if 'keys' in PART:
                for key, label in KEYS:
                    back_in(); g.keyboard.press(key); idle(g, 350)
                    now = [s for s in g.evaluate(OPEN) if s not in base and s != '#']
                    if not now: continue
                    w = now[-1]; where = f'{tag} key {label} {w}'
                    def again():
                        back_in(); shut(g, base, where); g.keyboard.press(key); idle(g, 350); return g.evaluate(SHOWN, w)
                    press_all(g, w, where, again, most); back_in(); shut(g, base, where)
            if 'panels' in PART:
                for m in PANELS:
                    back_in(); g.evaluate("(m) => game.panel(m)", m); idle(g, 350); now = [s for s in g.evaluate(OPEN) if s not in base and s != '#']
                    if not now: continue
                    w = now[-1]; where = f'{tag} window {m} {w}'
                    def again():
                        back_in(); shut(g, base, where); g.evaluate("(m) => game.panel(m)", m); idle(g, 300); return g.evaluate(SHOWN, w)
                    press_all(g, w, where, again, most); back_in(); shut(g, base, where)
            if 'people' in PART:
                maps = ['town'] if QUICK else g.evaluate("() => game.maps") if hero is HEROES[0] and (W, Hh) == SIZES[0] else ['town']
                for m in maps:
                    fresh(g, hero, m); quiet(g)
                    for who in g.evaluate("() => game.world.interactables().filter((o) => o.kind === 'npc' || o.npc).map((o) => o.npc || o.id)"):
                        def again():
                            if g.evaluate("(m) => document.body.dataset.mode === 'title' || !game.world || !game.world.map || game.world.map.id !== m", m): fresh(g, hero, m); quiet(g)
                            shut(g, base, where); g.evaluate("(id) => game.talk(id)", who); idle(g, 250); return g.evaluate(SHOWN, '#talk')
                        where = f'{tag} {m} talk {who}'
                        if again(): press_all(g, '#talk', where, again, 15 if QUICK else 40)
                        shut(g, base, where)
            g.close()
    b.close()
json.dump(found, open(OUT / 'found.json', 'w'), indent=1)
hard = [f for f in found if f[0] in ('error', 'words', 'picture', 'stuck', 'dead', 'hero', 'plain')]
print(f'crawl: {len(found)} things to look at, {len(hard)} of them plainly broken'); sys.exit(1 if hard else 0)
