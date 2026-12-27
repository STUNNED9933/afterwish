# (2.77.2) One dialog at a time, tutorials that never leave you in the dark, and pictures that come in the end. python3 -I test/onedialog.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
import sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['storage','gear','quests','stats','jobadv','kindled','anvil','kin','fishing','counter']}))")
    pg.goto('http://g.local/index.html?lessons'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    J = pg.evaluate
    card = "() => { const e = document.getElementById('job-card-pop'); return !!e && e.classList.contains('on'); }"
    # the 1st Job's card waits for the instructor's window to close
    J("() => { const w = game.world, p = w.player; p.level = 11; p.quests.road = { s: 'done', n: 1 }; p.quests.job1_archer = { s: 'ready', n: 12 }; w.recalcStats(); game.talk('m_archer'); }"); pg.wait_for_timeout(1200)
    J("() => { const b = [...document.querySelectorAll('#talk button')].find((b) => /become|take|done|claim|archer/i.test(b.textContent) && !b.disabled && !/goodbye/i.test(b.textContent)); if (b) b.click(); }"); pg.wait_for_timeout(2600)
    check('the job is taken', J("() => !!game.world.player.job1"), J("() => document.querySelector('#talk') && document.querySelector('#talk').innerText.slice(0, 300)") if not J("() => !!game.world.player.job1") else '')
    check('its card does not come up over the instructor', J("() => game.mode") == 'talk' and not J(card), J("() => game.mode"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(1500)
    check('it comes once that window is closed', J(card))
    pg.click('#job-card-pop .jc-ok'); pg.wait_for_timeout(1500)
    check('and its skill points are taught straight after', J("() => game.tutor.active") == 'skills', J("() => game.tutor.active"))
    # a step about the screen itself waits while a window is open
    vis = "() => !document.getElementById('tutor').classList.contains('hidden')"
    J("() => { const w = game.world; w.player.signs = []; const s = w.map.obstacles.find((o) => o.kind === 'sign'); w.player.x = w.player.px = s.x + 1; w.player.z = w.player.pz = s.z + 1; }"); pg.wait_for_timeout(700)
    pg.keyboard.press('g'); pg.wait_for_timeout(900)
    if J("() => game.mode") != 'play':
        check('a glimmer read: the tutorial is out of sight', not J(vis), J("() => game.mode"))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
        check('and back when it closes', J("() => game.mode") == 'play' and J(vis))
    pg.keyboard.press('l'); pg.wait_for_timeout(900); check('L opens Skills in the middle of it', J("() => game.mode") == 'talents'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); J("() => game.tutor.cancel()"); pg.wait_for_timeout(300)
    # Better gear, read again from the Tutorials page
    if J("() => game.mode") != 'play': pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    J("() => { const p = game.world.player; p.bag.length = 0; game.tutor.read('gear'); }"); pg.wait_for_timeout(500)
    pg.keyboard.press('Tab'); pg.wait_for_timeout(700)
    check('Better gear: opening the Inventory moves it on, being read', J("() => game.tutor.step") == 1, J("() => [game.mode, game.tutor.step]"))
    pg.click('#bagtab-etc'); pg.wait_for_timeout(500)
    lit = "() => { const h = document.querySelector('#tutor .tu-hole').getBoundingClientRect(), e = document.elementsFromPoint(h.x + h.width / 2, h.y + h.height / 2).find((x) => !document.getElementById('tutor').contains(x)); return [document.querySelector('#tutor .tu-hole').classList.contains('none'), e ? (e.closest('button') || e).id : '', document.querySelector('#tutor .tu-text').textContent]; }"
    check('on the wrong tab of the bag: the right one is lit', J(lit)[1] == 'bagtab-gear', J(lit))
    pg.click('#bagtab-gear'); pg.wait_for_timeout(500)
    check('nothing better in the bag: it says so, and nothing is dimmed', J(lit)[0] and 'Nothing in your bag' in J(lit)[2] and J("() => getComputedStyle(document.querySelector('#tutor .tu-hole')).boxShadow") == 'none', J(lit))
    J("() => game.tutor.cancel()"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # every lesson read from end to end, from the game and from behind a window: never dark with nothing lit
    LIT = "() => { const t = document.getElementById('tutor'), h = t.querySelector('.tu-hole'); if (t.classList.contains('hidden') || h.classList.contains('none')) return null; const b = h.getBoundingClientRect(), e = document.elementsFromPoint(b.x + b.width / 2, b.y + b.height / 2).find((x) => !t.contains(x)); const w = e && e.closest('.screen, dialog'); return [game.mode, b.width > 4 && b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight, !!e]; }"
    bad = []
    for page in ('play', 'gear'):
        for id in J("() => game.tutor.ids"):
            if J("() => game.mode") != page: J("(m) => m === 'play' ? document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) : 0", page); pg.keyboard.press('Escape') if page == 'play' else pg.keyboard.press('Tab'); pg.wait_for_timeout(200)
            J("(id) => game.tutor.read(id)", id); pg.wait_for_timeout(250)
            for n in range(12):
                if not J("() => game.tutor.active"): break
                r = J(LIT)
                for _ in range(8):  # (2.78.0) a frame here can take a second: what is lit is given time to get where it is going
                    if not r or (r[1] and r[2]): break
                    pg.wait_for_timeout(400); r = J(LIT)
                if r and not (r[1] and r[2]): bad.append((page, id, n, r))
                nx = pg.query_selector('#tutor:not(.hidden) .tu-next:not(.hidden)')
                if not nx: break
                nx.evaluate('(e) => e.click()'); pg.wait_for_timeout(160)  # (2.77.4) pressed in the page: a click from outside waits for two still frames, nine seconds each here
            J("() => game.tutor.cancel()"); pg.wait_for_timeout(60)
    check('every tutorial, read through from the game and from a window: what is lit is on the screen', not bad, bad[:6])
    # a picture that does not come is asked for again
    J("() => { const i = new Image(); i.id = 'zz'; i.src = 'icons/items/hp1.webp?nope'; i.src = 'icons/items/none-such.webp'; document.body.appendChild(i); }")
    for _ in range(30):
        pg.wait_for_timeout(700)
        if J("() => getComputedStyle(document.getElementById('zz')).visibility") == 'hidden': break
    check('a picture that never comes leaves an empty space, not a torn page', J("() => getComputedStyle(document.getElementById('zz')).visibility") == 'hidden')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
