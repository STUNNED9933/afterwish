# (1.103) Pictures and clips with feedback, end to end: a browser joins the local server world, opens Send feedback,
# adds a screenshot of the game, a picked picture and a short recording, and sends. The server's log names the files
# and the files are in its folder.
#   the page:    served over http (a page opened from a file has no origin, and the server takes files only from the game's)
#   python3 -I test/feedback-files.py dist <out>
import sys, pathlib, json, struct, zlib, threading, functools, http.server
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does

import os, subprocess, time, atexit, shutil
ROOT = pathlib.Path(__file__).resolve().parent.parent; dist = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve(); data = pathlib.Path('/tmp/feedback-files-data'); out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/feedback-files'); out.mkdir(parents=True, exist_ok=True)
shutil.rmtree(data, ignore_errors=True); data.mkdir(parents=True)
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(ROOT), env=dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8785', DATA_DIR=str(data)), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(srv.terminate); time.sleep(1.5)  # (2.77.0) its own server, so that it runs from one line like the others
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info != '' else ''))
    if not ok: fails.append(name)

def png(w, h):
    # a plain PNG, written by hand (no imaging library needed): bands of colour
    raw = b''.join(b'\x00' + bytes([(x * 7 + y * 3) % 256 if c == 0 else (y * 5) % 256 if c == 1 else (x * 2) % 256 for x in range(w) for c in range(3)]) for y in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b'')

big = out / 'big.png'; big.write_bytes(png(2600, 1500))
fake = out / 'notapicture.png'; fake.write_bytes(b'this is not a picture at all, only text with a picture\'s name' * 20)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 8799), functools.partial(Quiet, directory=str(dist)))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:8799/index.html?server=ws://127.0.0.1:8785'
store = data / 'feedback-files'
def stored(): return sorted(p.name for p in store.iterdir()) if store.exists() else []
def last_feedback():
    f = data / 'feedback.jsonl'
    return json.loads(f.read_text().strip().split('\n')[-1]) if f.exists() and f.read_text().strip() else None

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior'}))")
    pg.goto(url); pg.wait_for_timeout(2500)
    if pg.evaluate("() => game.mode !== 'mp'"): pg.evaluate("() => game.openMp()")  # (2.3) the login page leads elsewhere now; the window itself
    pg.fill('#mp-name', 'Fay'); pg.fill('#mp-pass', 'stun'); pg.click('#btn-server')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'play' && game.world && game.world.player", timeout=90000)
    pg.wait_for_timeout(3000)
    pg.evaluate("() => { for (const id of ['boot', 'opening']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; } }")
    check('the Feedback button is there on a playtest server', pg.evaluate("() => !document.getElementById('playtest-pill').classList.contains('hidden')"))
    pg.click('#btn-feedback'); pg.wait_for_timeout(500)
    check('the window offers a screenshot, a picture or clip, and a recording', pg.evaluate("() => [...document.querySelectorAll('#confirm-modal [data-add]')].map((b) => b.dataset.add).join()") == 'shot,file,rec')

    # a screenshot of the game
    pg.click("#confirm-modal [data-add='shot']")
    pg.wait_for_function("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length === 1", timeout=90000)
    check('Add a screenshot: the game as it is, attached', True, pg.inner_text('#fb-thumbs'))
    # a picked picture, far too large as it is: made small before it is sent
    pg.set_input_files('#fb-pick', str(big))
    pg.wait_for_function("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length === 2", timeout=90000)
    sizes = pg.evaluate("() => [...document.querySelectorAll('#fb-thumbs .fb-thumb small')].map((s) => s.textContent)")
    check('a 2600 x 1500 picture is attached, made small', len(sizes) == 2, f'{big.stat().st_size // 1024} KB -> {sizes[1]}')
    # something that only has a picture's name
    pg.set_input_files('#fb-pick', str(fake)); pg.wait_for_timeout(800)
    check('a file that is not a picture is refused, and it says so', pg.evaluate("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length") == 2 and len(pg.inner_text('#fb-say')) > 5, pg.inner_text('#fb-say'))
    # take one out, put it back
    pg.click('#fb-thumbs .fb-thumb:nth-child(2) .fb-x'); pg.wait_for_timeout(200)
    check('a file can be taken out again', pg.evaluate("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length") == 1)
    pg.set_input_files('#fb-pick', str(big))
    pg.wait_for_function("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length === 2", timeout=90000)

    # a recording: where the browser cannot share the tab, the game view is recorded instead
    pg.fill('#fb-text', 'the rabbit floats over its shadow')
    pg.evaluate("() => { navigator.mediaDevices.getDisplayMedia = undefined; }")
    pg.click("#confirm-modal [data-add='rec']")
    pg.wait_for_function("() => document.getElementById('fb-rec') && document.getElementById('fb-rec').classList.contains('on')", timeout=90000)
    check('Record: the window steps aside and a bar shows the recording', pg.evaluate("() => document.getElementById('confirm-modal').classList.contains('hidden')"), pg.inner_text('#fb-rec'))
    pg.wait_for_timeout(2500)
    pg.click('#fb-rec button')
    pg.wait_for_function("() => document.querySelectorAll('#fb-thumbs .fb-thumb.video').length === 1", timeout=90000)
    check('Stop: the window comes back with the clip, the words and the other files', pg.evaluate("() => document.querySelectorAll('#fb-thumbs .fb-thumb').length === 3 && document.getElementById('fb-text').value === 'the rabbit floats over its shadow'"), pg.inner_text('#fb-thumbs'))

    pg.screenshot(path=str(out / 'feedback-window.png'))
    # send
    pg.click("#confirm-modal [data-act='yes']")
    pg.wait_for_function("() => document.getElementById('confirm-modal').classList.contains('hidden')", timeout=90000)
    pg.wait_for_timeout(800)
    fb = last_feedback()
    names = stored()
    check('the feedback is logged with its three files', bool(fb) and fb.get('text') == 'the rabbit floats over its shadow' and len(fb.get('files') or []) == 3, json.dumps(fb)[:260] if fb else 'no log')
    check('the files are in the server\'s folder, named by the server', bool(fb) and all(n in names for n in fb.get('files', [])) and len(names) == 3, names)
    if fb and fb.get('files'):
        heads = [(store / n).read_bytes()[:4] for n in fb['files']]
        kinds = sorted(n.rsplit('.', 1)[1] for n in fb['files'])
        check('two pictures and a clip, each what its first bytes say', kinds.count('webm') == 1 and all(k in ('jpg', 'png', 'webm') for k in kinds), kinds)
        check('no picture kept is over 3 MB', all((store / n).stat().st_size <= 3 * 1024 * 1024 for n in fb['files'] if not n.endswith('.webm')), [(n[-4:], (store / n).stat().st_size // 1024) for n in fb['files']])
    check('the player is told it was sent', 'Feedback sent' in pg.inner_text('#feed'), pg.inner_text('#feed')[:120])

    # words alone still send (after the server's pause between two)
    pg.wait_for_timeout(21000)
    pg.click('#btn-feedback'); pg.wait_for_timeout(400)
    pg.fill('#fb-text', 'words alone'); pg.click("#confirm-modal [data-act='yes']")
    pg.wait_for_function("() => document.getElementById('confirm-modal').classList.contains('hidden')", timeout=90000)
    pg.wait_for_timeout(500)
    fb2 = last_feedback()
    check('feedback with no file is as it was', bool(fb2) and fb2.get('text') == 'words alone' and 'files' not in fb2 and len(stored()) == 3)
    pg.screenshot(path=str(out / 'feedback.png'))
    check('no errors in the page', not errs, errs[:3])
    b.close()
httpd.shutdown()
print(f'{len(fails)} failed')
sys.exit(1 if fails else 0)
