# (2.112.1) What a glimmer stands as: the thing its words describe. Ko Ko, 31 December 2026: "the glimmer models is not accurate" (every one of them was the same crystal, whatever it said it was).
# Most are joined from Quaternius's CC0 kits (Fantasy Props, Medieval Village) by tools/assets/compose.py; the few those kits have not (a sheet of paper, a bell, an oar, footprints, a rib) are shaped here.
#   python3 -I tools/models/glimmerprops.py <folder with fantasy-props/ and village-kit/, names stripped> [name,name]     writes assets/models/g_*.glb
import json, math, pathlib, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
KIT = pathlib.Path(sys.argv[1]); ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
ROOT = pathlib.Path(__file__).resolve().parents[2]; OWN = KIT / 'own'; OUT = KIT / 'out'; OWN.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
R = np.random.default_rng(7)
def noise(n, cells):  # soft noise 0..1
    im = Image.fromarray((R.random((cells, cells)) * 255).astype('uint8')).resize((n, n), Image.BICUBIC); return np.asarray(im).astype(float) / 255
def tex(name, base, *layers, edge=0, lines=False):
    n = 256; a = np.ones((n, n, 3)) * np.array(base, float)
    for cells, k in layers: a *= (1 - k + 2 * k * noise(n, cells))[..., None]
    y, x = np.mgrid[0:n, 0:n] / (n - 1)
    if edge: d = np.minimum.reduce([x, 1 - x, y, 1 - y]); a *= (1 - edge * np.clip(1 - d / 0.12, 0, 1) ** 1.6 * (0.6 + 0.8 * noise(n, 24)))[..., None]
    if lines:  # a hand's lines: broken strokes, no letters
        ink = np.zeros((n, n))
        for r in range(9):
            yy = 40 + r * 20; xx = 34; end = 222 if r < 8 else 120
            while xx < end: w = int(R.integers(8, 26)); ink[yy:yy + 3, xx:min(end, xx + w)] = 1; ink[yy - int(R.integers(2, 6)):yy + 3, xx + w // 2:xx + w // 2 + 2] = 1; xx += w + 7
        ink = np.asarray(Image.fromarray((ink * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))) / 255; a = a * (1 - 0.72 * ink[..., None])
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(OWN / f'T_{name}_BaseColor.png')
def write(name, tx, P, N, UV, I):
    P, N, UV, I = np.array(P, 'f4'), np.array(N, 'f4'), np.array(UV, 'f4'), np.array(I, 'u4').ravel(); buf = b''; bv = []; ac = []
    for A, t, c in ((P, 'VEC3', 5126), (N, 'VEC3', 5126), (UV, 'VEC2', 5126), (I, 'SCALAR', 5125)):
        bv.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': A.nbytes}); q = {'bufferView': len(bv) - 1, 'componentType': c, 'count': len(A), 'type': t}
        if t == 'VEC3': q['min'] = [float(v) for v in A.min(0)]; q['max'] = [float(v) for v in A.max(0)]
        ac.append(q); buf += A.tobytes()
    (OWN / f'{name}.bin').write_bytes(buf)
    (OWN / f'{name}.gltf').write_text(json.dumps({'asset': {'version': '2.0'}, 'buffers': [{'uri': f'{name}.bin', 'byteLength': len(buf)}], 'bufferViews': bv, 'accessors': ac, 'images': [{'uri': f'T_{tx}_BaseColor.png'}], 'textures': [{'source': 0}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}}}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}], 'nodes': [{'mesh': 0}], 'scenes': [{'nodes': [0]}], 'scene': 0}))
def shape(name, tx, f, nu, nv, two=False):  # f(u, v) -> (x, y, z); normals from the shape itself
    U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); X = np.array([[f(u, v) for u in U[0]] for v in V[:, 0]]); du = np.gradient(X, axis=1); dv = np.gradient(X, axis=0); n = np.cross(du, dv); n /= np.maximum(1e-9, np.linalg.norm(n, axis=2, keepdims=True))
    P = X.reshape(-1, 3); N = n.reshape(-1, 3); UV = np.stack([U.ravel(), 1 - V.ravel()], 1); I = []
    for j in range(nv - 1):
        for i in range(nu - 1): a = j * nu + i; I += [[a, a + 1, a + nu], [a + 1, a + nu + 1, a + nu]]
    I = np.array(I)
    if two: k = len(P); I = np.concatenate([I, I[:, ::-1] + k]); P = np.concatenate([P, P]); N = np.concatenate([N, -N]); UV = np.concatenate([UV, UV])
    write(name, tx, P, N, UV, I)
tex('Paper', (226, 204, 158), (6, 0.1), (60, 0.05), edge=0.5, lines=True); tex('Bronze', (150, 112, 62), (5, 0.28), (40, 0.16), edge=0.1); tex('Bone', (222, 208, 180), (8, 0.14), (70, 0.08)); tex('Oar', (134, 104, 74), (4, 0.16), (90, 0.12)); tex('Wet', (58, 46, 38), (9, 0.2), (60, 0.12)); tex('Rag', (206, 196, 178), (7, 0.16), (110, 0.1), edge=0.35)
shape('Sheet', 'Paper', lambda u, v: ((u - 0.5) * 0.5, v * 0.66, 0.05 * (1 - v) ** 3 * 1.5 + 0.03 * math.sin(u * 3.1) + 0.05 * max(0, u - 0.75) * (1 - v) * 4), 9, 11, True)
def tallies():
    n = 256; a = np.ones((n, n, 3)) * np.array((150, 108, 66), float); a *= (0.8 + 0.4 * noise(n, 5))[..., None]; y, x = np.mgrid[0:n, 0:n]; a *= (0.86 + 0.28 * np.asarray(Image.fromarray((R.random((n, 6)) * 255).astype('uint8')).resize((n, n), Image.BICUBIC)).astype(float) / 255)[..., None]; a[(y % 64) < 3] *= 0.45; cut = np.zeros((n, n))
    for r in range(4):
        for g in range(5):
            x0 = 14 + g * 47; y0 = 14 + r * 64; m = 4 if (r, g) != (3, 4) else 2
            for k in range(m): cut[y0:y0 + 36, x0 + k * 8:x0 + k * 8 + 3] = 1
            if m == 4:
                for t in range(38): cut[y0 + 32 - int(t * 0.75):y0 + 35 - int(t * 0.75), min(n - 1, x0 - 6 + t)] = 1
    cut = np.asarray(Image.fromarray((cut * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))) / 255; a *= (1 - 0.75 * cut)[..., None]; Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(OWN / 'T_Tally_BaseColor.png')
tallies(); shape('Marks', 'Tally', lambda u, v: ((u - 0.5), v, 0.0), 2, 2)
shape('Rag', 'Rag', lambda u, v: ((u - 0.5) * 0.2 * (1 + 0.25 * math.sin(v * 7)), v * 0.6, 0.05 * math.sin(v * 6.5 + u)), 4, 12, True)
BELL = [(0, 1), (0.1, 0.99), (0.2, 0.94), (0.25, 0.82), (0.27, 0.6), (0.31, 0.38), (0.4, 0.18), (0.52, 0.04), (0.55, 0), (0.5, 0), (0.42, 0.12), (0.27, 0.36), (0.22, 0.6), (0.18, 0.85), (0, 0.92)]
def lathe(L):
    def f(u, v): t = v * (len(L) - 1); i = min(len(L) - 2, int(t)); k = t - i; r = L[i][0] * (1 - k) + L[i + 1][0] * k; y = L[i][1] * (1 - k) + L[i + 1][1] * k; a = u * 2 * math.pi; return (r * math.cos(a), y, r * math.sin(a))
    return f
shape('Bell', 'Bronze', lathe(BELL), 25, 43)
def oar(u, v): a = u * 2 * math.pi; y = v * 2.1; w, t = (0.032, 0.032) if y > 0.75 else (0.032 + 0.085 * math.sin(min(1, (0.75 - y) / 0.35) * math.pi / 2) * (1 if y > 0.08 else 0.7 + y * 3.7), 0.032 - 0.018 * min(1, (0.75 - y) / 0.3)); return (w * math.cos(a), y, t * math.sin(a))
shape('Oar', 'Oar', oar, 13, 36)
def rib(u, v): a = v * 2.5; r = 0.075 * (1 - 0.72 * v) * (1.35 if v < 0.06 else 1); c = u * 2 * math.pi; R0 = 0.8; x = R0 * (1 - math.cos(a)) + r * math.cos(c) * math.cos(a); y = R0 * math.sin(a) + r * math.cos(c) * -math.sin(a) + 0.0; return (x, y + 0.35 * v, r * math.sin(c))
shape('Rib', 'Bone', rib, 10, 26)
P, N, UV, I = [], [], [], []  # footprints: a line of soles going away, each pressed dark into the ground
for s in range(6):
    side = 1 if s % 2 else -1; cx = side * 0.13; cz = 0.95 - s * 0.38; b = len(P)
    for part, (oz, rx, rz) in enumerate([(-0.07, 0.062, 0.11), (0.095, 0.046, 0.055)]):
        b = len(P); P.append((cx, 0.022, cz + oz)); N.append((0, 1, 0)); UV.append((0.5, 0.5))
        for k in range(16): a = k / 16 * 2 * math.pi; P.append((cx + rx * math.cos(a) * (1 + 0.12 * side * math.sin(a)), 0.012, cz + oz + rz * math.sin(a))); N.append((0, 1, 0)); UV.append((0.5 + 0.45 * math.cos(a), 0.5 + 0.45 * math.sin(a)))
        for k in range(16): I.append([b, b + 1 + (k + 1) % 16, b + 1 + k])
write('Prints', 'Wet', P, N, UV, I)
def beam(x, h, z=0, w=0.6): return {'n': 'HoleCover_Straight', 'sv': [h / 2, w, w], 'rz': 1.5708, 't': [x, h / 2, w]} | {'t': [x, h / 2, w * 1.0 + z]}
def board(w, h, y, z=0.09, back=True): return [{'n': 'Floor_WoodLight', 'sv': [w / 2, 1, h / 2], 'rx': 1.5708, 't': [0, y, z]}] + ([{'n': 'Floor_WoodLight', 'sv': [w / 2, 1, h / 2], 'rx': -1.5708, 't': [0, y, z - 0.05]}] if back else [])
F = 'fantasy-props'; V = 'village-kit'
M = {
  'post': [beam(0, 1.75), *board(1.15, 0.62, 1.32, 0.1), {'n': 'Sheet', 's': 0.62, 't': [-0.26, 1.13, 0.12], 'rz': 0.05}, {'n': 'Sheet', 's': 0.55, 't': [0.24, 1.17, 0.12], 'rz': -0.07}],
  'note': [beam(0, 1.7), {'n': 'Sheet', 's': 1.0, 't': [0, 0.86, 0.09], 'rz': 0.04}],
  'tally': [beam(-0.36, 1.5), beam(0.36, 1.5), *board(0.95, 0.95, 0.95, 0.1), {'n': 'Marks', 'sv': [0.93, 0.93, 1], 't': [0, 0.485, 0.115]}],
  'signs': [beam(0, 1.9), {'n': 'Floor_WoodLight', 'sv': [0.55, 1, 0.13], 'rx': 1.5708, 'rz': 0.05, 't': [0.2, 1.6, 0.11]}, {'n': 'Floor_WoodLight', 'sv': [0.5, 1, 0.12], 'rx': 1.5708, 'rz': -0.06, 't': [-0.2, 1.25, 0.11]}],
  'book': [{'n': 'BookStand'}, {'n': 'Book_7', 's': 1.5, 't': [0, 1.33, 0.05], 'rx': 0.62}],
  'letter': [{'n': 'Prop_Crate', 's': 0.62}, {'n': 'Sheet', 's': 0.72, 'rx': -1.35, 'ry': 0.25, 't': [0.02, 0.68, 0.22]}, {'n': 'Candle_1', 's': 1.3, 't': [-0.2, 0.66, -0.12]}],
  'cup': [{'n': 'Stool'}, {'n': 'Mug', 's': 1.5, 't': [0.02, 0.57, 0.02], 'ry': 0.6}],
  'chalice': [{'n': 'Stool'}, {'n': 'Chalice', 's': 1.5, 't': [0, 0.57, 0]}],
  'pails': [{'n': 'Bucket_Metal', 's': 1.35, 't': [-0.27, 0, 0]}, {'n': 'Bucket_Metal', 's': 1.35, 't': [0.27, 0, 0.1], 'ry': 0.8}],
  'pail': [{'n': 'Bucket_Wooden_1', 's': 1.7}, {'n': 'Rope_1', 's': 1.1, 't': [0.5, 0.02, 0.18]}],
  'jars': [{'n': 'Pot_1', 's': 1.1, 't': [-0.2, 0, 0]}, {'n': 'SmallBottles_1', 's': 1.6, 't': [0.32, 0, 0.12]}],
  'door': [{'n': 'Door_2_Flat', 't': [-0.52, 0, 0]}, beam(-0.66, 2.3, -0.02), beam(0.66, 2.3, -0.02), {'n': 'HoleCover_Straight', 'sv': [0.8, 0.6, 0.6], 't': [0, 2.3, 0.58]}],
  'bed': [{'n': 'Bed_Twin1', 's': 0.62}],
  'chair': [{'n': 'Chair_1', 's': 1.1}],
  'chairs': [{'n': 'Chair_1', 't': [math.sin(k * 1.047) * 0.95, 0, -math.cos(k * 1.047) * 0.95], 'ry': -k * 1.047} for k in range(6)],
  'coins': [{'n': 'Coin_Pile_2', 's': 3.4}, {'n': 'Coin_Pile', 's': 3, 't': [0.55, 0, 0.2]}, {'n': 'Chalice', 's': 1.6, 't': [-0.55, 0, 0.12]}],
  'cage': [{'n': 'Stool'}, {'n': 'Cage_Small', 's': 0.8, 't': [0, 0.6, 0]}],
  'bell': [beam(-0.55, 1.6), beam(0.55, 1.6), {'n': 'HoleCover_Straight', 'sv': [0.72, 0.55, 0.55], 't': [0, 1.6, 0.53]}, {'n': 'Bell', 's': 0.68, 't': [0, 0.82, 0]}],
  'bellsand': [{'n': 'Bell', 's': 0.85, 'rz': 0.55, 't': [0.1, -0.12, 0]}, {'n': 'Rope_1', 's': 0.9, 't': [0.6, 0.02, 0.3]}],
  'pick': [{'n': 'WeaponStand'}, {'n': 'Pickaxe_Bronze', 's': 1.05, 't': [0, 0.72, 0.2]}],
  'shield': [{'n': 'Shield_Wooden', 's': 1.7, 'rx': -1.2, 't': [0, 0.12, 0]}, {'n': 'Sword_Bronze', 'rx': 1.5708, 'ry': 0.7, 't': [0.55, 0.05, 0.2]}],
  'wagon': [{'n': 'Prop_Wagon', 's': 0.72}],
  'crates': [{'n': 'Prop_Crate', 's': 0.7, 't': [-0.35, 0, 0]}, {'n': 'Barrel', 's': 0.85, 't': [0.5, 0, 0]}, {'n': 'Sheet', 's': 0.6, 't': [-0.35, 0.18, 0.4]}],
  'picnic': [{'n': 'Table_Plate', 's': 1.5, 't': [x, 0.02, z]} for x in (-0.45, 0.45) for z in (-0.35, 0.35)] + [{'n': 'Mug', 's': 1.2, 't': [x + 0.3, 0.02, z]} for x in (-0.45, 0.45) for z in (-0.35, 0.35)],
  'map': [{'n': 'Table_Large', 's': 0.62}, {'n': 'Sheet', 's': 1.3, 'rx': -1.5, 'rz': 0, 't': [0, 0.52, 0.4]}, {'n': 'CandleStick', 's': 0.9, 't': [0.6, 0.5, -0.1]}],
  'anvil': [{'n': 'Anvil_Log'}],
  'flag': [beam(0, 2.6, 0, 0.35), {'n': 'Banner_2', 's': 0.85, 't': [0.04, 1.75, 0.04]}],
  'rags': [beam(0, 1.6), {'n': 'Rag', 't': [-0.1, 0.75, 0.13], 'rz': 0.12}, {'n': 'Rag', 't': [0.08, 0.9, 0.14], 'rz': -0.1, 's': 0.9}, {'n': 'Rag', 't': [0.02, 0.4, 0.13], 's': 0.8}],
  'rope': [beam(0, 1.5), {'n': 'Rope_1', 's': 1.05, 'rx': 1.35, 't': [0, 0.85, 0.22]}, {'n': 'Rope_3', 't': [0.45, 0.03, 0.35]}],
  'oar': [{'n': 'Oar', 'rx': -0.22, 'rz': 0.12, 't': [0, -0.12, 0.2]}],
  'plank': [*[{'n': 'Floor_WoodLight', 'sv': [0.95, 1, 0.13], 'rx': 1.32, 'rz': 0.06 * k - 0.05, 't': [0.05 * k, 0.24 + 0.25 * k, -0.06 * k]} for k in range(4)], *[{'n': 'Floor_WoodLight', 'sv': [0.95, 1, 0.13], 'rx': -1.82, 'rz': 0.06 * k - 0.05, 't': [0.05 * k, 0.24 + 0.25 * k, -0.06 * k - 0.02]} for k in range(4)]],
  'bones': [{'n': 'Rib', 't': [-0.75 , 0, 0.35 - 0.45 * k], 's': 1 - 0.08 * k} for k in range(3)] + [{'n': 'Rib', 's': 0.45, 'rx': 1.5, 't': [0.5, 0.05, 0.5], 'ry': 1}],
  'prints': [{'n': 'Prints'}],
  'fence': [{'n': 'Prop_WoodenFence_Single'}, {'n': 'Sheet', 's': 0.6, 't': [0.02, 0.3, 0.08], 'rz': -0.05}],
  'shelf': [{'n': 'Nightstand_Shelf'}, {'n': 'Book_Stack_1', 't': [0, 1.2, 0]}, {'n': 'BookGroup_Small_1', 't': [0, 0.6, 0.02], 's': 0.9}],
  'candles': [{'n': 'CandleStick_Stand'}],
  'stew': [{'n': 'Cauldron'}],
}
for name, P in M.items():
    if ONLY and name not in ONLY: continue
    subprocess.run([sys.executable, '-I', str(ROOT / 'tools/assets/compose.py'), f'{KIT/F}:{KIT/V}:{OWN}', str(OUT), 'g_' + name, json.dumps(P)], check=True, stdout=subprocess.DEVNULL)
    if name == 'coins':  # gold: the kit's metal is painted dark for iron
        for f in OUT.glob('g_coins*BaseColor*'): a = np.asarray(Image.open(f).convert('L')).astype(float); a = (a - a.min()) / max(1, np.percentile(a, 98) - a.min()); Image.fromarray(np.clip((0.45 + 0.7 * a)[..., None] * np.array([236, 178, 62]), 0, 255).astype('uint8')).save(f)
        g = json.loads((OUT / 'g_coins.gltf').read_text()); [q['attributes'].pop('COLOR_0', None) for m in g['meshes'] for q in m['primitives']]; (OUT / 'g_coins.gltf').write_text(json.dumps(g))
    subprocess.run(['npx', '--yes', '@gltf-transform/cli@4', 'optimize', str(OUT / f'g_{name}.gltf'), str(ROOT / f'assets/models/g_{name}.glb'), '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '512', '--simplify', 'false', '--join', 'false', '--instance', 'false', '--flatten', 'false'], check=True, stdout=subprocess.DEVNULL, cwd=str(ROOT))
    print(name, (ROOT / f'assets/models/g_{name}.glb').stat().st_size // 1024, 'KB', flush=True)
