# (2.77.3) Every window, at the levels where it has something in it, at three screen sizes: each tab pressed, and looked at the way a player looks.
# Ko Ko, 28 December 2026: "don't let players be the one to encounter the bugs, we should always find them first".
# Flags: undefined / NaN on screen, a picture that did not load, words cut off, words lying on words, words too small to read, a window past the edge of the
# screen with no way to scroll, a window Esc does not close.      python3 tools/playtest/windows.py [out] [--levels 5,30] [--sizes 1280x720] [--only gear,talents]
import pathlib, sys, json, urllib.parse, mimetypes, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'dist'
A = sys.argv[1:]; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
OUT = pathlib.Path(A[0] if A and not A[0].startswith('--') else '/tmp/windows'); OUT.mkdir(parents=True, exist_ok=True)
LEVELS = [int(x) for x in opt('--levels', '6,34,72,118,210').split(',')]; SIZES = [tuple(map(int, s.split('x'))) for s in opt('--sizes', '1920x1080,1280x720,1024x640').split(',')]
# (not here: augment and trial ask for a choice, mp and watch are the old arena's and cannot be reached from the world)
MODES = opt('--only', 'gear,talents,journal,guide,travel,expedition,cashshop,anvil,casebook,auction,pause,bugdesk').split(',')
WHO = [('warrior', 'berserker'), ('mage', 'frostbinder'), ('archer', 'windrunner'), ('rogue', 'corsair'), ('warrior', 'samurai')]
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
LINT = r"""() => {
  const W = innerWidth, H = innerHeight, out = [];
  const seen = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.06) return false; } return true; };
  const top = (x, y) => document.elementFromPoint(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y)));
  const name = (e) => { const p = []; for (let k = e, i = 0; k && k !== document.body && i < 3; k = k.parentElement, i++) p.unshift(k.id ? '#' + k.id : k.className && k.className.baseVal === undefined ? '.' + String(k.className).trim().split(/\s+/)[0] : k.tagName.toLowerCase()); return p.join(' '); };
  const T = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const s = n.nodeValue.trim(); if (!s) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|OPTION|TITLE)$/.test(e.tagName) || !seen(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const L = [...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1); if (!L.length) continue;
    const b = r.getBoundingClientRect(); if (b.bottom < 0 || b.top > H || b.right < 0 || b.left > W) continue;
    if (/\b(undefined|NaN|Infinity)\b|\[object/.test(s)) out.push(['bad', 'words', name(e), s.slice(0, 80)]);
    const c = getComputedStyle(e), px = parseFloat(c.fontSize) * (b.height && e.offsetHeight ? 1 : 1);
    const at = top(b.left + b.width / 2, b.top + b.height / 2), shown = at && (at === e || e.contains(at) || at.contains(e)); if (!shown) continue;
    if (px < 10.5 && /[a-z]{3}/i.test(s)) out.push(['warn', 'small', name(e), `${px.toFixed(1)}px "${s.slice(0, 40)}"`]);
    // cut off by something above it that hides what overflows
    for (let k = e, i = 0; k && i < 6; k = k.parentElement, i++) { const q = getComputedStyle(k), R = k.getBoundingClientRect(); if (/hidden|clip/.test(q.overflowX) && (b.right > R.right + 2 || b.left < R.left - 2) && c.textOverflow !== 'ellipsis' && q.textOverflow !== 'ellipsis') { out.push(['warn', 'cut', name(e), `"${s.slice(0, 50)}" by ${Math.round(Math.max(b.right - R.right, R.left - b.left))}px`]); break; }
      if (/hidden|clip/.test(q.overflowY) && !/auto|scroll/.test(q.overflowY) && (b.bottom > R.bottom + 3 || b.top < R.top - 3)) { out.push(['warn', 'cut', name(e), `"${s.slice(0, 50)}" in height by ${Math.round(Math.max(b.bottom - R.bottom, R.top - b.top))}px`]); break; }
      if (/auto|scroll/.test(q.overflowY + q.overflowX)) break; }
    if (q2(c) && e.scrollWidth > e.clientWidth + 1 && !e.title && !e.closest('[title]') && !e.dataset.tip) out.push(['info', 'dots', name(e), `"${s.slice(0, 50)}" ends in dots, and nothing tells the rest`]);
    if (b.right > W + 1 || b.left < -1) out.push(['bad', 'edge', name(e), `"${s.slice(0, 40)}" past the side of the screen`]);
    T.push([e, L, s]);
  }
  function q2(c) { return c.textOverflow === 'ellipsis' && /hidden|clip/.test(c.overflowX); }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const [a, A, s] = T[i], [b, B, t] = T[j]; if (a === b || a.contains(b) || b.contains(a)) continue;
    let hit = false; for (const p of A) { for (const q of B) { const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (ox > 4 && oy > Math.min(p.height, q.height) * 0.45) { hit = true; break; } } if (hit) break; }
    if (hit) out.push(['bad', 'over', name(a), `"${s.slice(0, 30)}" lies on "${t.slice(0, 30)}" (${name(b)})`]); }
  for (const im of document.images) if (seen(im) && im.src && im.complete && !im.naturalWidth) out.push(['bad', 'picture', name(im), im.src.slice(-60)]);
  for (const el of document.querySelectorAll('.panel, .window, .screen > div, [role=dialog]')) { if (!seen(el)) continue; const r = el.getBoundingClientRect(); if (r.width > 80 && r.height > 80 && (r.bottom > H + 3 || r.top < -3)) { let k = el, sc = false; while (k && k !== document.body) { if (/auto|scroll/.test(getComputedStyle(k).overflowY)) { sc = true; break; } k = k.parentElement; } if (!sc) out.push(['bad', 'edge', name(el), `runs ${Math.round(Math.max(r.bottom - H, -r.top))}px past the screen, with no way to scroll`]); } }
  return out;
}"""
TABS = r"""() => [...document.querySelectorAll('button, [role=tab], .tab')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !b.disabled && getComputedStyle(b).visibility !== 'hidden' && (/tab/i.test(b.id + ' ' + b.className + ' ' + (b.getAttribute('role') || '') + ' ' + Object.keys(b.dataset).join(' ')) ) && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((b) => (b.id ? '#' + CSS.escape(b.id) : '') || b.innerText.trim().slice(0, 30)).filter(Boolean)"""
finds = {}
def note(where, L, shot):
    for lv, kind, el, text in L:
        k = (kind, el, re.sub(r'[\d.,]+', '#', text)[:60]); f = finds.setdefault(k, {'level': lv, 'kind': kind, 'el': el, 'text': text, 'where': [], 'shot': shot}); f['where'].append(where)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for i, lv in enumerate(LEVELS):
        pg = b.new_context(viewport={'width': SIZES[0][0], 'height': SIZES[0][1]}).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        lost = []; pg.on('response', lambda r: lost.append(r.url[-70:]) if r.status == 404 else None); pg.route('http://g.local/**', handle)
        pg.add_init_script("window.__noWarm=true;localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, viewSouthTold:true, sizesTold:true, openingSeen:true, tutSkip:true, systemTutorials:false, autoPotAsked:true}))")
        pg.goto('http://g.local/index.html'); pg.wait_for_function('() => window.game', timeout=60000); J = pg.evaluate; cls, sp = WHO[i % len(WHO)]
        J("([c, s, l]) => game.realmMake({cls:c, spec:l >= 30 ? s : undefined, level:l, gear:'typical', story:'done'}, {map:'town'})", [cls, sp, lv])
        pg.wait_for_function("() => game.mode === 'play' && game.world && !game.scene.state().load", timeout=120000); pg.wait_for_timeout(1500)
        J("() => { if (game.tutor.active) game.tutor.cancel(); }")
        for (W, H) in SIZES:
            pg.set_viewport_size({'width': W, 'height': H}); pg.wait_for_timeout(300)
            for m in MODES:
                errs.clear(); J("(m) => { if (game.mode !== 'play') game.panel('play'); game.panel(m); }", m); pg.wait_for_timeout(350)
                if J('() => game.mode') != m: continue
                tag = f'{m} L{lv} {W}x{H}'; done = set()
                def look(t):
                    L = J(LINT); shot = f"{re.sub(r'[^a-z0-9]+', '_', t.lower())}.jpg"
                    if L or errs: pg.screenshot(path=str(OUT / shot), type='jpeg', quality=70)
                    note(t, L + [['bad', 'error', m, e] for e in errs], shot); errs.clear()
                look(tag)
                for _ in range(14):
                    nxt = [t for t in J(TABS) if t not in done]
                    if not nxt or J('() => game.mode') != m: break
                    t = nxt[0]; done.add(t)
                    try: (pg.locator(t) if t.startswith('#') else pg.locator('button, [role=tab], .tab').filter(has_text=t)).first.click(timeout=1200)
                    except Exception: continue
                    pg.wait_for_timeout(220); look(f'{tag} > {t}')
                for _ in range(4):
                    if J('() => game.mode') == 'play': break
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
                else: note(tag, [['bad', 'esc', m, 'four presses of Esc do not close it']], ''); J("() => game.panel('play')")
        if lost: note(f'L{lv}', [['bad', 'picture', '404', u] for u in sorted(set(lost)) if 'favicon' not in u], '')
        pg.context.close(); print('level', lv, 'looked at,', len(finds), 'kinds of thing so far', flush=True)
        F = sorted(finds.values(), key=lambda f: ({'bad': 0, 'warn': 1, 'info': 2}[f['level']], f['kind'], f['el']))
        (OUT / 'report.md').write_text('\n'.join(f"- **{f['level']}** {f['kind']} `{f['el']}`: {f['text']}  ({len(f['where'])}x, first {f['where'][0]}, {f['shot']})" for f in F) + '\n')
    b.close()
bad = sum(f['level'] == 'bad' for f in finds.values()); print(bad, 'bad,', len(finds) - bad, 'to look at:', OUT / 'report.md'); sys.exit(1 if bad else 0)
