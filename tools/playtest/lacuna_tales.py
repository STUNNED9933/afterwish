# The Lacuna tale sweep (1.5.8): plays every tale (side quest) from its first word to its keepsake, step by step
# (talk, gather, hunt, meet, reach, lead), and watches every line of every scene the way the story bot does: is the
# one speaking in the shot, is anyone or anything in the way, is the camera inside something or under the land, any
# error on the page. Tales are side content the story bot never plays (the carved cairn's scene was filmed from
# under the ground for five versions). Writes report.md and report.html (a screenshot of every line) to the out
# folder; exit code 1 if anything 'bad' was found.
#
#   python3 tools/playtest/lacuna_tales.py [out-dir] [--only ID,ID]
import sys, json, time, math, pathlib, html, argparse, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser()
ap.add_argument('out', nargs='?', default=str(ROOT / 'tools/playtest/out/lacuna-tales'))
ap.add_argument('--only', default='')
ap.add_argument('--url', default='http://game.local/lacuna.html')  # (served from dist/, as the story bot does)
args = ap.parse_args()
OUT = pathlib.Path(args.out); OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob('*.png'): f.unlink()

DIST = ROOT / 'dist'


def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'lacuna.html'
    f = DIST / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')


# what must be done before a tale opens (beyond the story being at Act II)
NEEDS = {'overdue': ['letter'], 'frost': ['glass'], 'dare': ['kite']}
findings, lines = [], []
n_shot = [0]


def finding(tale, level, text):
    findings.append({'tale': tale, 'level': level, 'text': text})
    print(f'  [{level}] {tale}: {text}', flush=True)


with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    probe = b.new_page()
    probe.route('http://game.local/**', handle)
    probe.goto(args.url); probe.wait_for_timeout(15000)
    ids = probe.evaluate('() => window.land.__bot.taleIds()')
    probe.close()
    if args.only: ids = [i for i in ids if i in args.only.split(',')]
    for tid in ids:
        t0 = time.time()
        pg = b.new_page(viewport={'width': 1000, 'height': 600}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('http://game.local/**', handle)
        done = {k: True for k in NEEDS.get(tid, [])}
        pg.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('lacuna-story-v1', JSON.stringify({stage:'act2', path:'warrior', ilse:'gone', ninth:true, xp: 30000, talesDone: %s, learned:['combo'], lessons: {}})); }" % json.dumps(done))
        pg.goto(args.url + '?timescale=2'); pg.wait_for_timeout(18000); pg.keyboard.press('Escape')
        bot = lambda js: pg.evaluate(f'() => window.land.__bot.{js}')
        tp = lambda x, z: pg.evaluate(f'() => {{ const m = window.land.me; m.x = {x}; m.z = {z}; m.y = 0; }}')
        steps = bot(f"taleSteps('{tid}')")
        print(f'{tid}: {len(steps)} steps', flush=True)
        seen = set()

        def scenes():
            for _ in range(140):
                st = bot('state()')
                sc = st.get('scene')
                if not sc: return
                if sc.get('shown') and sc.get('text') and sc['text'] not in seen:
                    seen.add(sc['text'])
                    time.sleep(0.9)  # (the camera's move)
                    g = bot('camGround()')
                    if g is not None and g < 0.3: finding(tid, 'bad', f'the camera is under the ground ({g} m): "{sc["text"][:70]}"')
                    if sc.get('who'):
                        vw = bot('view()')
                        if vw and vw.get('missing'): finding(tid, 'bad', f'{sc["name"]} speaks but is not in the scene: "{sc["text"][:70]}"')
                        elif vw and not vw.get('onscreen'): finding(tid, 'warn', f'{sc["name"]} speaks off screen: "{sc["text"][:70]}"')
                        elif vw and vw.get('hidden'): finding(tid, 'warn', f'{sc["name"]} speaks hidden behind a {vw["hidden"]}: "{sc["text"][:70]}"')
                        if vw and vw.get('camIn'): finding(tid, 'warn', f'the camera is inside a {vw["camIn"]}: "{sc["text"][:70]}"')
                        blk = bot('blocker()')
                        if blk: finding(tid, 'bad', f'{blk} stands between the camera and {sc["name"]}: "{sc["text"][:70]}"')
                    n_shot[0] += 1
                    f = f'{n_shot[0]:04d}_{tid}.png'
                    pg.screenshot(path=str(OUT / f))
                    lines.append({'tale': tid, 'who': sc.get('name') or '', 'text': sc['text'], 'shot': f})
                pg.keyboard.press('Space'); time.sleep(0.35)
            finding(tid, 'bad', 'a scene would not end')

        def at_step():
            t = bot('tales()')
            return t['at'].get(tid), t['done'].get(tid)

        for guard in range(40):
            k, fin = at_step()
            if fin: break
            if time.time() - t0 > 480: finding(tid, 'bad', f'not done in 8 minutes (step {k})'); break
            s = steps[k or 0]
            kind = s['kind']
            if kind == 'talk':
                w = bot(f"taleWho('{s['who']}')")
                if not w: finding(tid, 'bad', f'{s["who"]} is not there for step {k or 0}'); break
                tp(w['x'] + 0.6, w['z'] + 1.2)
                pg.evaluate(f"() => window.land.__look({math.atan2(-1.2, -0.6)}, 0.1, 4)"); time.sleep(0.9)  # (facing them, as a player would)
                use = bot('state()').get('use')
                pg.keyboard.press('KeyF'); time.sleep(0.8)
                if not bot('state()').get('scene') and at_step()[0] == k:
                    finding(tid, 'warn', f'F by {s["who"]} did "{use}", not the tale (step {k or 0}): started directly')
                    bot(f"taleTalk('{tid}')"); time.sleep(0.6)
            elif kind == 'gather':
                got_before = k
                for p in s['spots']:
                    tp(p['x'] + 0.4, p['z']); time.sleep(0.8); pg.keyboard.press('KeyF'); time.sleep(0.5)
                    if at_step()[0] != got_before: break
            elif kind == 'hunt':
                tp(s['at']['x'] + 8, s['at']['z']); time.sleep(1.5)
                for _ in range(s['n'] + 4):
                    left = pg.evaluate(f"""() => {{ const W = window.land.world, p = W.players.get(1); const g = W.beasts.filter((b) => b.type === '{s['type']}' && !b.dead && Math.hypot(b.x - {s['at']['x']}, b.z - {s['at']['z']}) < {s['r']})[0]; if (g) W.hurt(g, p, 1e9); return !!g; }}""")
                    time.sleep(0.6)
                    if not left: finding(tid, 'bad', f'too few {s["type"]}s round step {k}\'s place'); break
                    if at_step()[0] != k: break
            elif kind == 'meet':
                tp(s['at']['x'] + 6, s['at']['z'] - 4); time.sleep(0.6); tp(s['at']['x'] + 1.2, s['at']['z'] + 0.6); time.sleep(1.5)
            elif kind == 'reach':
                pg.evaluate(f"() => {{ const m = window.land.me; m.x = {s['at']['x']}; m.z = {s['at']['z']}; m.y = window.land.__ground({s['at']['x']}, {s['at']['z']}) + {s['up']} + 2.5; }}"); time.sleep(0.6)
                pg.keyboard.press('KeyF'); time.sleep(2.5)
            elif kind == 'lead':
                g = bot('goat()')
                tp(g['x'] + 1.2, g['z'] + 1.2); time.sleep(0.8); pg.keyboard.press('KeyF'); time.sleep(0.5)
                for _ in range(120):
                    if at_step()[0] != k: break
                    pg.evaluate(f"() => {{ const m = window.land.me, G = window.land.__bot.goat(), h = G.wait ? G : {{ x: {s['home']['x']}, z: {s['home']['z']} }}, d = Math.hypot(h.x - m.x, h.z - m.z); if (d > 0.5) {{ const st = Math.min(2.6, d); m.x += (h.x - m.x) / d * st; m.z += (h.z - m.z) / d * st; }} }}")
                    time.sleep(0.45)
            scenes()
        k, fin = at_step()
        if not fin: finding(tid, 'bad', f'not finished (stuck at step {k})')
        # (1.5.13) the people a finished tale leaves standing: each there, and with a word for you
        if fin:
            time.sleep(1.0)
            for who in bot(f"taleAfter('{tid}')"):
                w = bot(f"taleWho('{who}')")
                if not w: finding(tid, 'bad', f'{who} is not there after the tale'); continue
                tp(w['x'] + 0.6, w['z'] + 1.2)
                pg.evaluate(f"() => window.land.__look({math.atan2(-1.2, -0.6)}, 0.1, 4)"); time.sleep(0.9)
                use = bot('state()').get('use')
                pg.keyboard.press('KeyF'); time.sleep(0.5)
                said = pg.evaluate("() => document.getElementById('bark').textContent")
                if bot('state()').get('scene'): lines.append({'tale': tid, 'who': who, 'text': f'(after) {who} offers another tale first ("{use}")', 'shot': ''}); continue  # (an offer comes before small talk)
                if not said: finding(tid, 'bad', f'no word from {who} after the tale (F did "{use}")')
                else: lines.append({'tale': tid, 'who': who, 'text': '(after) ' + said, 'shot': ''})
        for e in errs[:3]: finding(tid, 'bad', f'page error: {e[:120]}')
        print(f'  {tid}: {"done" if fin else "NOT done"} in {time.time() - t0:.0f} s', flush=True)
        pg.close()
    b.close()

bad = [f for f in findings if f['level'] == 'bad']
md = [f'# Lacuna tale sweep: {len(ids)} tales, {len(lines)} lines, {len(bad)} bad, {len(findings) - len(bad)} to look at', '']
md += [f'- **{f["level"]}** {f["tale"]}: {f["text"]}' for f in findings]
(OUT / 'report.md').write_text('\n'.join(md) + '\n')
h = ['<!doctype html><meta charset=utf-8><title>Lacuna tale sweep</title><style>body{font:14px system-ui;background:#111;color:#ddd}figure{display:inline-block;width:320px;margin:6px;vertical-align:top}img{width:320px}figcaption{font-size:12px}</style>', f'<h1>{html.escape(md[0][2:])}</h1>', '<ul>' + ''.join(f'<li><b>{f["level"]}</b> {html.escape(f["tale"])}: {html.escape(f["text"])}</li>' for f in findings) + '</ul>']
h += [f'<figure><img src="{l["shot"]}"><figcaption><b>{html.escape(l["tale"])}</b> {html.escape(l["who"])}: {html.escape(l["text"][:140])}</figcaption></figure>' for l in lines]
(OUT / 'report.html').write_text(''.join(h))
print(md[0])
sys.exit(1 if bad else 0)
