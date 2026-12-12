# (1.74.30) Ko Ko: "UI overlap. Please make sure there is never any UI overlap in the game." A browser plays the opening,
# Haven and a world event on the Greenwood road at three window sizes and interface sizes, and checks that no two parts
# of the screen (the skill bar, the opening's lines and tips, hints, prompts, the feed, the minimap, the quest list,
# the event box...) lie on top of each other. Exits 1 on any overlap.
#
#   python3 tools/playtest/ui_overlap.py [out-dir]
import pathlib, sys, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[2]
import urllib.parse, mimetypes, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2] / 'dist'
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass  # (1.97) the page closed with a request still out (a region's maps load in the background since 1.96)
CHECK = """(label) => {
  const sels = ['#opening .op-tip', '#opening .op-say', '#opening .op-skip', '#prompt', '#hint', '#combo', '#feed', '#ability-wrap', '#hero-box', '#hud-buttons', '#minimap', '#quest-track', '#guide-switch', '#event-box', '#wave-box', '#boss-box', '#rift-box', '#room-badge', '#banner-title', '#area-title', '#map-title', '#arrive', '#might-tag', '#gear-toast', '#miracles', '#practice-bar'];
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05 || el.classList.contains('hidden')) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight; };
  const list = [];
  for (const s of sels) for (const el of document.querySelectorAll(s)) if (vis(el)) list.push([s, el.getBoundingClientRect()]);
  const out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [a, A] = list[i], [b, B] = list[j];
    const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (ox > 3 && oy > 3) out.push(`${a} x ${b} (${Math.round(ox)}x${Math.round(oy)})`);
  }
  return label + ': ' + (out.length ? out.join('; ') : 'none') + ' | shown: ' + list.map((x) => x[0]).join(' ');
}"""
errs = []
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'out/ui'); OUT.mkdir(parents=True, exist_ok=True)
bad = []
for W, Hh, UI in ((1380, 760, '1'), (1280, 720, '1.5'), (1920, 1000, '1.3')):
  def _run(W=W, Hh=Hh, UI=UI):
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_context(viewport={'width': W, 'height': Hh}).new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.route('http://g.local/**', handle)
        pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'low', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, uiSize: %s, textSize: %s}))" % (UI, UI))
        pg.goto('http://g.local/index.html?opening'); pg.wait_for_timeout(3000)
        pg.click('#btn-explore'); pg.wait_for_timeout(800)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(7000)
        r = (pg.evaluate(CHECK, 'opening step 1')); print(W, UI, r); bad.extend([r] if ': none' not in r else [])
        # a long line from Bram with the tip, and an event's Surge bar up
        pg.evaluate("() => { const w = game.world; w.openingLock = false; const m = w.map; w.map = Object.assign({}, m, { opening: false, tutorial: false }); try { w.startEvent('meteor'); } catch (e) {} w.map = m; w.openingLock = true; }")
        pg.evaluate("() => { const s = document.querySelector('#opening .op-say'); s.classList.remove('hidden'); s.querySelector('span').textContent = 'Not a scratch on you. Better than I was at your age, and don\\'t go telling anyone at all.'; }")
        pg.wait_for_timeout(1500)
        r = (pg.evaluate(CHECK, 'opening + event + Bram')); print(W, UI, r); bad.extend([r] if ': none' not in r else [])
        pg.screenshot(path=str(OUT / f'open_{W}.png'))
        pg.click('#opening .op-skip', no_wait_after=True); pg.wait_for_timeout(6000)  # (1.97) the click is the test's, the load after it is not: on a slow runner the wait for it ran out
        pg.evaluate("() => { document.getElementById('boot').style.display = 'none'; }")
        pg.evaluate("() => { game.hud.hint('A long hint to see where it sits over the skill bar and everything else down there.', 8); }")
        pg.wait_for_timeout(700)
        r = (pg.evaluate(CHECK, 'haven + hint')); print(W, UI, r); bad.extend([r] if ': none' not in r else [])
        pg.screenshot(path=str(OUT / f'haven_{W}.png'))
        pg.evaluate("() => { const w = game.world; w.loadMap('greenwood', 'town'); }"); pg.wait_for_timeout(4000)
        pg.evaluate("() => { const w = game.world; w.startEvent('meteor') || w.startEvent('shrine'); }"); pg.wait_for_timeout(1500)
        pg.evaluate("() => { game.hud.hint('A long hint to see where it sits over the skill bar and everything else down there.', 8); }")
        pg.wait_for_timeout(700)
        r = (pg.evaluate(CHECK, 'greenwood + event + hint')); print(W, UI, r); bad.extend([r] if ': none' not in r else [])
        pg.screenshot(path=str(OUT / f'event_{W}.png'))
        if errs: bad.append('errors: ' + '; '.join(errs[:3]))
  _run()
print('UI overlap:', 'none' if not bad else str(len(bad)) + ' problem(s)')
sys.exit(1 if bad else 0)
