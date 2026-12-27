# (2.77.0) The front of the game, walked the way a player walks it: every screen forward and Back, twice, and in the wrong order. Ko Ko, 27 December 2026: "that screen when you click back going into the character
# creation screen when it should bring to the login page"; "tutorial is broken when i tried samurai ... happens on other classes after i keep trying". Each step says where it should be, and is looked over with the
# crawler's eyes (test/crawl.py LOOK).   python3 test/flows.py [dist] [out]
import sys, os, json, mimetypes, pathlib, re
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright
DIST = sys.argv[1] if len(sys.argv) > 1 else 'dist'; OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/flows'); OUT.mkdir(parents=True, exist_ok=True)
LOOK = re.search(r'LOOK = r"""(.*?)"""', (pathlib.Path(__file__).parent / 'crawl.py').read_text(), re.S).group(1)
fails, n = [], [0]
def check(ok, what, info=''):
    print(('PASS ' if ok else 'FAIL ') + what + (f'  {info}' if info != '' and not ok else '')); ok or fails.append(what)
def serve(r):
    u = urlparse(r.request.url); f = DIST + unquote(u.path if u.path != '/' else '/index.html')
    if u.hostname not in ('afterwish.stunnedgames.net', 'localhost') or not os.path.isfile(f): return r.abort()
    r.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
with sync_playwright() as pw:
    b = pw.chromium.launch(ignore_default_args=['--hide-scrollbars'], args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def fresh(live=True, size=(1280, 720), saves=None, **st):
        c = b.new_context(viewport={'width': size[0], 'height': size[1]}); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.route('**/*', serve)
        s = {'graphics': 'lowest', 'muted': True, 'gpuGate': 'x', 'gpuTold': True, **st}
        g.add_init_script("window.__noWarm = 1; if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('stunned-arena-settings-v1', %s); %s }" % (json.dumps(json.dumps(s)), ''.join(f"localStorage.setItem('stunned-arena-save-v1-{k}', {json.dumps(json.dumps(v))});" for k, v in (saves or {}).items())))
        g.goto('http://%s/index.html' % ('afterwish.stunnedgames.net' if live else 'localhost')); g.wait_for_function('() => window.game'); g.wait_for_timeout(2500); return g
    mode = lambda g: g.evaluate('() => document.body.dataset.mode')
    press = lambda g, q: (g.evaluate("(q) => { const e = document.querySelector(q); if (!e || !e.checkVisibility()) throw new Error('not there: ' + q); e.click(); }", q), g.wait_for_timeout(700))
    def look(g, where, root=None):
        bad = [x for x in g.evaluate(LOOK, root) if x[0] != 'covered']; n[0] += 1
        check(not bad and not g.errs, f'{where}: nothing out of place', (bad + g.errs)[:4]); g.errs.clear()
        if bad: g.screenshot(path=str(OUT / f'{n[0]:02d}.png'))
    for size in [(1280, 720), (1920, 1040), (2560, 1300), (1100, 620)]:
        g = fresh(size=size); tag = f'{size[0]}x{size[1]}'
        look(g, f'{tag} front page')
        for turn in (1, 2):
            press(g, '#btn-play-now'); check(mode(g) == 'charmake', f'{tag} Play: choose a path ({turn})', mode(g)); look(g, f'{tag} choosing a path ({turn})')
            for s in ('samurai', 'leymage', 'corsair'): press(g, f'#charmake [data-spec={s}]')
            look(g, f'{tag} after three paths ({turn})')
            press(g, '#charmake .cm-back'); check(mode(g) == 'title', f'{tag} Back is the front page ({turn})', mode(g))
        g.context.close()
    # the opening, tried on three paths in a row, let go of at three different places
    g = fresh(); seen = []
    for turn, (sp, stop) in enumerate([('samurai', 'dream'), ('berserker', 'yard'), ('shadowdancer', 'gate'), ('samurai', 'yard')]):
        press(g, '#btn-play-now'); press(g, f'#charmake [data-spec={sp}]'); press(g, '#charmake .cm-make')
        g.wait_for_function("() => document.body.classList.contains('op-dreaming') && document.getElementById('boot').classList.contains('gone')", timeout=120000); g.wait_for_timeout(500)
        st = g.evaluate("() => ({ star: !!document.querySelector('.op-star.fall'), line: document.querySelector('.op-dline').textContent, cls: document.querySelector('.op-dream').className, path: game.world.player.path || game.world.player.spec, foes: game.world.enemies.length, mode: document.body.dataset.mode })")
        check(not st['star'] and st['cls'] == 'op-dream in' and st['path'] == sp, f'opening {turn + 1} ({sp}) begins at its beginning', st); seen.append(st['line'])
        if stop != 'dream':
            g.keyboard.press('Escape'); g.wait_for_timeout(1500)
            check(g.evaluate("() => !document.body.classList.contains('op-dreaming')"), f'opening {turn + 1}: Esc wakes you')
            check(g.evaluate("() => game.opening.step") == 'follow', f'opening {turn + 1}: the yard, at its first step', g.evaluate('() => game.opening.step')); look(g, f'opening {turn + 1} in the yard')
        press(g, '#opening .op-skip'); g.wait_for_timeout(1500)
        check(mode(g) == 'title', f'opening {turn + 1}: skipped, the front page', mode(g)); look(g, f'front page after opening {turn + 1}')
        left = g.evaluate("() => [...document.querySelectorAll('#opening > *')].filter((e) => e.checkVisibility()).map((e) => e.className)"); check(not left, f'opening {turn + 1}: nothing of it left on the screen', left)
    check(len(set(seen)) == 1, 'every opening starts on the same words', seen); g.context.close()
    # an old browser with its own heroes: the select screen, at sizes, and Back
    hero = lambda nm, lv: {'v': 2, 'name': nm, 'level': lv, 'made': 1, 'gold': 0}
    for size in [(1280, 720), (2560, 1300), (1920, 1040), (1024, 600)]:
        g = fresh(live=False, size=size, saves={'berserker': hero('Longestname1', 200), 'samurai': hero('Bo', 1), 'corsair': hero('Wrack', 45)}, openingSeen=True); tag = f'{size[0]}x{size[1]}'
        press(g, '#btn-explore'); g.wait_for_timeout(1500); check(mode(g) == 'chars', f'{tag} heroes of their own: the select screen', mode(g)); look(g, f'{tag} select a character')
        for turn in (1, 2):
            press(g, '#chars .ch-create'); check(mode(g) == 'charmake', f'{tag} Create character ({turn})', mode(g)); press(g, '#charmake .cm-back'); check(mode(g) == 'chars', f'{tag} Back is the select screen ({turn})', mode(g))
        press(g, '#chars .ch-back'); check(mode(g) == 'title', f'{tag} and Back again the front page', mode(g)); g.context.close()
    b.close()
print(f'flows: {"ALL PASSED" if not fails else str(len(fails)) + " failed"}'); sys.exit(1 if fails else 0)
