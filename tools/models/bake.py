"""Bake clips posed in code (author.js, fullbody.js and a moves file) onto a model, and write them into it.
  python3 -I tools/models/bake.py <moves file.js> <export name> <model.glb>[,<model.glb>...] <folder with gltf-transform installed> [only,these]
Each clip is posed on the model's own skeleton in headless Chromium (its own proportions, its own idle), sampled 60 times a
second (a strike is over in four pictures), and written by add-clips.mjs."""
import sys, json, pathlib, subprocess, urllib.parse, os, tempfile
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
moves, name, models, libs = sys.argv[1:5]; only = sys.argv[5] if len(sys.argv) > 5 else ''
tmp = pathlib.Path(tempfile.mkdtemp())
ENTRY = f"""
import * as THREE from 'three';
import {{ GLTFLoader }} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {{ MeshoptDecoder }} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {{ makePoser, bake }} from '{HERE}/author.js';
import {{ {name} as MOVES }} from '{pathlib.Path(moves).resolve()}';
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
window.run = async (url, only) => {{ const g = await L.loadAsync(url); const P = makePoser(g.scene, g.animations);
  // the lowest point of the skinned body as posed, over a couple of thousand of its points
  const M = []; g.scene.traverse((o) => {{ if (o.isSkinnedMesh) M.push(o); }}); const v = new THREE.Vector3();
  P.lowest = () => {{ g.scene.updateMatrixWorld(true); let low = Infinity; for (const m of M) {{ m.skeleton.update(); const p = m.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / 2500)); for (let i = 0; i < p.count; i += n) {{ m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y < low) low = v.y; }} }} return low; }};
  const defs = Object.fromEntries(Object.entries(MOVES).filter(([k]) => !only.length || only.includes(k)));
  const r = bake(P, defs, 60); // (six decimals: plenty)
  for (const c of Object.values(r)) {{ for (const k in c.rot) c.rot[k] = c.rot[k].map((x) => +x.toFixed(6)); c.hipPos = c.hipPos.map((x) => +x.toFixed(6)); }}
  return r; }};
window.ready = true;"""
subprocess.run(['npx', 'esbuild', '--bundle', '--format=iife', '--log-level=error', f'--outfile={tmp}/b.js', '--loader=js'], cwd=ROOT, input=ENTRY.encode(), check=True)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    if p == '/': return route.fulfill(body='<!doctype html><script src=/b.js></script>', content_type='text/html')
    if p == '/b.js': return route.fulfill(path=str(tmp / 'b.js'), content_type='text/javascript')
    route.fulfill(path=str(ROOT / 'assets/models' / pathlib.Path(p).name), content_type='model/gltf-binary')
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
    pg.route('http://bake.local/**', handle); pg.goto('http://bake.local/'); pg.wait_for_function('() => window.ready', timeout=20000)
    for m in models.split(','):
        m = pathlib.Path(m).name; r = pg.evaluate('([u, o]) => window.run(u, o)', [f'http://bake.local/{m}', [x for x in only.split(',') if x]])
        (tmp / 'clips.json').write_text(json.dumps(r)); f = ROOT / 'assets/models' / m
        # (the writer runs from where its libraries are; node looks for them beside the script, so it is copied there)
        s = pathlib.Path(libs) / 'add-clips.mjs'; s.write_text((HERE / 'add-clips.mjs').read_text())
        before = f.stat().st_size; subprocess.run(['node', str(s), str(f), str(tmp / 'clips.json'), str(tmp / 'out.glb')], cwd=libs, check=True, stdout=subprocess.DEVNULL)
        f.write_bytes((tmp / 'out.glb').read_bytes()); print(m, before // 1024, 'KB ->', f.stat().st_size // 1024, 'KB', ', '.join(r))
    b.close()
