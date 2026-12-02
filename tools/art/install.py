# (1.13.5) Bring loading art from the tripo-models branch into the game:
#   python3 tools/art/install.py <run id> [id ...]     (no ids: every picture that run made)
# Each becomes assets/art/<id>.webp (1920 wide), and the list in src/index.html (window.AW_ART) is rewritten from
# tools/art/jobs.json for every picture now in assets/art (title, line, kind, where).
import sys, json, subprocess, io, pathlib, re
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
run, ids = sys.argv[1], sys.argv[2:]
files = subprocess.run(['git', 'ls-tree', '-r', '--name-only', 'origin/tripo-models', f'art/{run}/'], cwd=ROOT, capture_output=True, text=True).stdout.split()
out = ROOT / 'assets/art'; out.mkdir(parents=True, exist_ok=True)
for f in files:
    if not f.endswith('.png'): continue
    id = pathlib.Path(f).stem
    if ids and id not in ids: continue
    data = subprocess.run(['git', 'show', f'origin/tripo-models:{f}'], cwd=ROOT, capture_output=True).stdout
    im = Image.open(io.BytesIO(data)).convert('RGB')
    if im.width > 1920: im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS)
    im.save(out / f'{id}.webp', 'WEBP', quality=82, method=6)
    print('ok', id, im.size, (out / f'{id}.webp').stat().st_size // 1024, 'KB')
jobs = {j['id']: j for j in json.loads((ROOT / 'tools/art/jobs.json').read_text())['jobs']}
have = sorted(p.stem for p in out.glob('*.webp') if p.stem in jobs)
art = [{k: v for k, v in {'id': i, 'kind': jobs[i]['kind'], 'title': jobs[i]['title'], 'line': jobs[i]['line'], 'where': jobs[i].get('where'), 'paint': 1 if jobs[i].get('style') == 'painterly' else None}.items() if v} for i in have]
page = ROOT / 'src/index.html'
s = page.read_text()
s2 = re.sub(r'window\.AW_ART = \[.*?\];', 'window.AW_ART = ' + json.dumps(art, ensure_ascii=False) + ';', s, count=1, flags=re.S)
assert s2 != s or 'window.AW_ART = ' + json.dumps(art, ensure_ascii=False) in s
page.write_text(s2)
print(len(art), 'pictures listed')
