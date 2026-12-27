# (2.77.2) The Sleeping Blade's quest and window: its lesson waits for the talk to close, the day's three clears and each grade's pay in pictures. python3 -I test/blade.py dist
import pathlib, urllib.parse, mimetypes, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info != '' else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'low', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['quests','stats','gear','skills','jobadv','kin','autopot','combo','storage','guard','pings']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    J = pg.evaluate
    J("() => { const w = game.world, p = w.player; p.level = 45; p.job1 = true; p.quests.road = { s: 'done', n: 1 }; w.recalcStats(); game.tutor.cancel(); game.talk('wren'); }"); pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/shots/wren-rewards.png')
    noimg = J("() => [...document.querySelectorAll('#talk .rw')].filter((e) => !e.querySelector('img')).map((e) => e.textContent)")
    check('every reward in the talk has a picture', J("() => document.querySelectorAll('#talk .rw').length") > 2 and not noimg, noimg)
    J("() => { const c = [...document.querySelectorAll('#talk .quest')].find((e) => /Sleeping Blade/.test(e.innerText)); if (c) c.querySelector('button').click(); }"); pg.wait_for_timeout(2500)
    check('its lesson does not come up over the talk', J("() => game.world.player.quests.sleepingblade.s") == 'active' and J("() => game.tutor.active") is None, J("() => game.tutor.active"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(6000)
    if J("() => game.tutor.active") is None: pg.wait_for_timeout(6000)
    check('it comes once the talk is closed', J("() => game.tutor.active") == 'spirit' and J("() => game.mode") == 'play', [J("() => game.tutor.active"), J("() => game.mode")])
    pg.screenshot(path='/tmp/shots/blade-1.png')
    lit = J("() => { const h = document.querySelector('.tu-hole'); const r = h.getBoundingClientRect(), b = document.getElementById('btn-spirit').getBoundingClientRect(); return [h.className, r.left <= b.left + 4 && r.right >= b.right - 4, b.width]; }")
    check('and lights the Blade button', lit[1] and lit[2] > 5, lit)
    pg.click('#btn-spirit', force=True); pg.wait_for_timeout(1500)
    check('the window opens and the lesson goes on in it', J("() => game.tutor.step") == 1, J("() => game.tutor.step"))
    J("() => game.tutor.cancel()"); pg.wait_for_timeout(300)
    J("() => { const p = game.world.player; p.spirit = { v: 2, top: 1, open: 2, day: Math.floor(Date.now() / 86400000), runs: 2, clears: 2, best: { 1: 171.4 } }; game.talk('sleepingblade'); }"); pg.wait_for_timeout(900)
    pg.screenshot(path='/tmp/shots/blade-2.png')
    check('the day: two done, one to go, new every day', J("() => document.querySelectorAll('.sp-mark.got').length") == 2 and 'New every day' in J("() => document.querySelector('.sp-day').innerText"))
    check('four grades, each with its pay in pictures', J("() => [...document.querySelectorAll('.sp-grade')].every((g) => g.querySelectorAll('img').length >= 2)") and J("() => document.querySelectorAll('.sp-grade').length") == 4)
    pg.evaluate("() => [...document.querySelectorAll('.sp-depth .ghost')].pop().click()"); pg.wait_for_timeout(500)
    check('another depth can be looked at', J("() => document.querySelector('.sp-depth.on').dataset.depth") == '1' and J("() => !!document.querySelector('.sp-grade.mine')"))
    pg.screenshot(path='/tmp/shots/blade-3.png')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED ' + str(fails) if fails else 'ALL PASSED')
