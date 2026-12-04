# (1.23) The body checker's driver: python3 tools/bodycheck/run.py [out_dir] [hero_id,hero_id,...]
# Bundles bodycheck.js, serves it with the models, plays every hero's day in Chromium, and writes report.md (with the
# worst frame of each finding, front and side) and report.json. Exits 1 if any finding is bad and not in known.json.
import sys, os, json, subprocess, time, base64, io, shutil, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'tools/bodycheck/out')
only = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None
out.mkdir(parents=True, exist_ok=True)
www = out / 'www'
shutil.rmtree(www, ignore_errors=True); www.mkdir()
subprocess.run([str(ROOT / 'node_modules/.bin/esbuild'), str(ROOT / 'tools/bodycheck/bodycheck.js'), '--bundle', '--format=esm', f'--outfile={www / "bodycheck.js"}', '--log-level=warning'], check=True)
(www / 'index.html').write_text('<!doctype html><body><script type="module" src="bodycheck.js"></script></body>')
os.symlink(ROOT / 'assets/models', www / 'models')
port = 8793
srv = subprocess.Popen(['python3', '-m', 'http.server', str(port), '--directory', str(www)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
known = json.loads((ROOT / 'tools/bodycheck/known.json').read_text()) if (ROOT / 'tools/bodycheck/known.json').exists() else []
# walking, running, stopping and putting the weapon away are what players see all day: bad. Swings and skills: warn.
BAD = ('idle', 'run', 'stop', 'walk', 'standing')
findings, errs = [], []
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(f'http://localhost:{port}/index.html')
        pg.wait_for_function('window.bodycheck', timeout=60000)
        ids = pg.evaluate('(o) => window.bodycheck.heroes(o)', only)
        for i, hid in enumerate(ids):
            try:
                fs = pg.evaluate('(id) => window.bodycheck.checkHero(id)', hid)
            except Exception as e:
                fs = [{'model': hid, 'check': 'error', 'phase': '', 'what': str(e)[:200], 'depth': 0, 'at': 0, 'T': 0, 'frames': 0}]
            for f in fs:
                f['level'] = 'bad' if f['phase'].startswith(BAD) or f['check'] in ('load', 'error') else 'warn'
                for k in known:
                    if k['model'] == f['model'] and k['check'] == f['check'] and k.get('phase', f['phase']) == f['phase'] and k.get('what', f['what']) == f['what']:
                        f['level'] = 'info'; f['why'] = k['why']
            findings += fs
            print(f'[{i + 1}/{len(ids)}] {hid}: ' + (', '.join(f"{f['level']} {f['check']} ({f['phase']}: {f['what']})" for f in fs) or 'clean'), flush=True)
        # the worst frame of each bad or warn finding (one per model, check and phase)
        shown = set()
        for f in sorted(findings, key=lambda f: f['depth']):
            key = (f['model'], f['check'], f['phase'])
            if f['level'] == 'info' or f['check'] in ('load', 'error') or key in shown: continue
            shown.add(key)
            imgs = pg.evaluate('([id, T]) => window.bodycheck.frame(id, T)', [f['model'], f['T']])
            from PIL import Image
            ims = [Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))) for d in imgs]
            sheet = Image.new('RGB', (sum(im.width for im in ims), ims[0].height))
            x = 0
            for im in ims: sheet.paste(im, (x, 0)); x += im.width
            name = f"{f['model']}__{f['check']}__{''.join(c if c.isalnum() else '_' for c in f['phase'])}.png"
            sheet.save(out / name); f['png'] = name
        b.close()
finally:
    srv.terminate()
bad = [f for f in findings if f['level'] == 'bad']
lines = [f"# Body check: {len(set(f['model'] for f in findings)) if findings else 0} heroes with findings, {len(bad)} bad", '',
         'Each hero played as the game plays it (weapon in hand, put away walking, drawn, swung, every skill, a long stand). '
         'depth: how far in from the skin towards the middle of the bone it is in (1 = at the skin, 0 = at the middle).', '']
for f in sorted(findings, key=lambda f: ({'bad': 0, 'warn': 1, 'info': 2}[f['level']], f['model'], f['depth'])):
    lines.append(f"- **{f['level']}** `{f['model']}` {f['check']}: {f['what']} ({f['phase']}, {f['at']} s in, depth {f['depth']}, {f['frames']} frames, in {f.get('where', '')})" + (f" [known: {f['why']}]" if f.get('why') else '') + (f" ![]({f['png']})" if f.get('png') else ''))
(out / 'report.md').write_text('\n'.join(lines) + '\n')
(out / 'report.json').write_text(json.dumps(findings, indent=1))
print('\n'.join(lines[:1]), errs[:3])
sys.exit(1 if bad else 0)
