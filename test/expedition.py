# (2.6.1) Expeditions, offline: locked below 100, the camp, Seals by the clock, a voucher bought. python3 -I test/expedition.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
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
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['anvil','kin','fishing']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => !game.scene.state().load", timeout=60000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 40; w.recalcStats(); }")
    pg.click('#btn-exped'); pg.wait_for_timeout(700)
    check('below 100: it says when it opens', 'level 100' in pg.inner_text('#exped-body'), pg.inner_text('#exped-body')[:120])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 125; w.recalcStats(); }")
    pg.click('#btn-exped'); pg.wait_for_timeout(700)
    check('the camp opens at 125', pg.is_visible('#expedition .xp-chest'))
    pg.evaluate("() => { const S = JSON.parse(localStorage.getItem('afterwish-expedition-v1')); S.at -= 8 * 3600e3; localStorage.setItem('afterwish-expedition-v1', JSON.stringify(S)); }")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.click('#btn-exped'); pg.wait_for_timeout(800)
    shot = pg.screenshot(path='/tmp/exped.png')
    pg.click('#expedition [data-xp-collect]'); pg.wait_for_timeout(600)
    coins = pg.evaluate("() => JSON.parse(localStorage.getItem('afterwish-expedition-v1')).coins")
    check('eight hours away: Seals to collect', coins > 150, coins)
    lv, ex = pg.evaluate("() => [game.world.player.level, game.world.player.exp]")
    pg.click('#expedition [data-xp-buy="voucher"]'); pg.wait_for_timeout(600)
    lv2, ex2 = pg.evaluate("() => [game.world.player.level, game.world.player.exp]")
    check('a voucher bought: EXP on the hero', lv2 > lv or ex2 > ex, (lv, ex, lv2, ex2))
    pg.screenshot(path='/tmp/exped2.png')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
