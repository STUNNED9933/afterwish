# (2.77.2) Every amount of a thing has its picture. Ko Ko, 28 December 2026: "All rewards should have an icon to let players visualize their rewards, rather than just reading text."
# Opens every window and every talk of a well-travelled hero and lists each "12 Recasting Sand" with no picture beside it. python3 -I test/pictures.py dist
import http.server, threading, sys, pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
LOOK = r"""() => {
  const N = 'recasting sand|starfire|starseals?|anvil wards?|starglass shards?|skill shards?|wishdust|warden keys?|lucky stars?|unwishing glass(?:es)?|(?:immortal|eternal) fragments?|(?:dull|gilded|sealed) prisms?|wishglass|skeins?|tearglass|moonleaf|bag expansion tokens?|boss coins?|faith|wishstone|anvil scrap|scrap|gold|EXP';
  const RX = new RegExp(`(?:^|[^a-z])(?:\\+?\\d[\\d,.]*[KMBT]?|an?|one|two|three) (?:${N})\\b`, 'i'), out = [];
  const vis = (e) => e.checkVisibility && e.checkVisibility();
  for (const root of document.querySelectorAll('section.screen, dialog, [role=dialog], .menu-card, #talk, #inventory')) {
    if (!vis(root)) continue;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode, s = t.nodeValue.trim(), e = t.parentElement; if (s.length < 4 || s.length > 64 || !RX.test(s) || !vis(e) || e.closest('button, h1, h2, h3, select, option, .setting-desc, .kin-line')) continue;
      let p = e, pic = false; for (let i = 0; i < 3 && p && p !== root; i++, p = p.parentElement) { if (p.querySelector('img, svg') && p.textContent.trim().length < s.length + 70) { pic = true; break; } }
      if (!pic) out.push(s);
    }
  }
  return [...new Set(out)];
}"""
fails = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:200]))
    g.add_init_script("window.__noWarm=1;localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'lowest',muted:true,openingSeen:true,sizesTold:true,gpuGate:'x',tutorialsOff:true}))")
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(2500)
    for lv, mp in ((45, 'town'), (120, 'town')):
        g.evaluate("([l,m])=>game.realmMake({cls:'warrior',spec:'berserker',level:l,gear:'typical'},{map:m})", [lv, mp]); g.wait_for_timeout(5000)
        g.wait_for_function("()=>document.getElementById('boot').classList.contains('gone')", timeout=90000); g.wait_for_timeout(1200)
        g.evaluate("()=>{const p=game.world.player;for(const k of ['sand','starfire','ward'])p.misc[k]=5;p.gold=1e6;p.tickets=500;game.tutor&&game.tutor.cancel();}")
        ids = g.evaluate("()=>game.world.obstacles.filter(o=>o.kind==='npc').map(o=>o.id)") + ['board', 'bounties', 'sleepingblade', 'trophies', 'delve', 'keepboard', 'rift', 'breach']
        for kind, names in (('panel', ['journal', 'guide', 'gear', 'talents', 'casebook', 'expedition', 'cashshop', 'festival', 'travel', 'counter']), ('talk', ids)):
            for n in names:
                try:
                    g.evaluate("([k,n])=>{try{game[k](n)}catch(e){}}", [kind, n]); g.wait_for_timeout(350)
                    for t in g.evaluate(LOOK): fails.setdefault(t, f'{kind} {n} at {lv}')
                    g.evaluate("()=>game.panel('play')"); g.wait_for_timeout(60)
                except Exception as e: print('SKIP', n, str(e)[:100])
        print('level', lv, 'looked at', len(ids) + 10, 'windows', flush=True)
    b.close()
for t, where in fails.items(): print('FAIL no picture:', repr(t), '|', where)
for e in errs[:4]: print('FAIL page error', e)
print('FAILED' if fails or errs else 'ALL PASSED')
