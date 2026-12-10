# (1.71.7) Join pieces of Quaternius's CC0 kits (the Fantasy Props MegaKit, 1.71.8: and the Medieval Village MegaKit)
# into ONE mesh with ONE material on one atlas of the kits' texture sheets, so the game's prop loader (render/props.js:
# one mesh, one material) can draw it. Reads the kits' files as data only: run it with python3 -I, each kit in a folder
# of its own (fetched by .github/workflows/assets.yml), holding its glTF exports and textures under their own names
# (Dummy.gltf, T_Trim_Cloth_Normal.png, T_WoodTrim_BaseColor.png).
#
#   python3 -I tools/assets/compose.py <kit folder>[:<kit folder>...] <out folder> <name> '<pieces JSON>' [--grid]
#   then: npx @gltf-transform/cli@4 optimize <out>/<name>.gltf assets/models/<name>.glb --compress meshopt
#         --texture-compress webp --texture-size 1024 (512 for small things) --simplify false --join false
#         --instance false --flatten false
#
# A piece: {"n": name, "t": [x, y, z], "s": size, "sv": [sx, sy, sz] (an uneven stretch), "rx", "ry", "rz" (turns in
# radians: about x, then z, then y)}.
#
# The atlas (1.71.8): each texture sheet a band across its whole width, one under another, so a piece's texture can
# still repeat sideways as the kits' trim sheets do (a floor's planks run past the sheet's edge); only up and down is
# kept inside the band. --grid: the 1.71.7 layout (four sheets in a 2x2 grid, both ways kept inside), which made
#   q_dummy      '[{"n":"Dummy"}]'
#   q_herbstall  '[{"n":"Stall_Empty"},{"n":"FarmCrate_Carrot","t":[-0.45,0.86,0.06],"s":0.85},{"n":"Potion_2","t":[0.12,0.86,0.12]},
#                  {"n":"Potion_1","t":[0.28,0.86,0.2]},{"n":"Bottle_1","t":[0.42,0.86,0.02],"s":0.8},{"n":"SmallBottles_1","t":[0.66,0.86,0.18],"ry":0.3},
#                  {"n":"Pot_1","t":[0.66,0.86,-0.12],"s":0.7},{"n":"Bag","t":[-0.8,0,0.5],"s":0.62,"ry":0.4},{"n":"FarmCrate_Apple","t":[0.55,0,0.52],"s":0.8,"ry":-0.15}]'
#   q_bench      '[{"n":"Bench","sv":[0.575,0.87,0.87]}]'   (1.71.8: the Wishkeep plaza's 1.6 m benches)
# The pieces of later models are in tools/assets/composed.json.
import json, struct, math, sys, pathlib
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
GRID = '--grid' in sys.argv
DIRS = [pathlib.Path(d) for d in args[0].split(':')]
OUT = pathlib.Path(args[1]); name = args[2]; spec = json.loads(args[3])
PAD = 0.008
CT = {5126: ('f', 4, None), 5123: ('H', 2, 65535.0), 5121: ('B', 1, 255.0), 5125: ('I', 4, None)}
GRID_TILE = {'T_Trim_Furniture': (0, 0), 'T_Trim_Metal': (1, 0), 'T_Trim_Cloth': (0, 1), 'T_Trim_Props': (1, 1)}


def read(g, data, ai):
    a = g['accessors'][ai]; bv = g['bufferViews'][a['bufferView']]
    fmt, sz, norm = CT[a['componentType']]; comp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    stride = bv.get('byteStride', sz * comp); off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = []
    for i in range(a['count']):
        v = struct.unpack_from('<%d%s' % (comp, fmt), data, off + i * stride)
        if norm and a.get('normalized', False): v = tuple(x / norm for x in v)
        out.append(v)
    return out


def find(n):
    for d in DIRS:
        if (d / (n + '.gltf')).exists(): return d
    raise SystemExit('no piece ' + n)


def rot(v, rx, ry, rz):
    x, y, z = v
    c, s = math.cos(rx), math.sin(rx); y, z = y * c - z * s, y * s + z * c  # about x
    c, s = math.cos(rz), math.sin(rz); x, y = x * c - y * s, x * s + y * c  # about z
    c, s = math.cos(ry), math.sin(ry); x, z = x * c + z * s, -x * s + z * c  # about y
    return x, y, z


SETS = []  # (folder, base name), in the order first used
prims = []  # (positions, normals, uvs, colours, indices, set index)
for piece in spec:
    d = find(piece['n'])
    g = json.load(open(d / (piece['n'] + '.gltf')))
    data = open(d / g['buffers'][0]['uri'], 'rb').read()
    for nd in g['nodes']:
        assert not any(k in nd for k in ('translation', 'rotation', 'scale', 'matrix')), 'node transform'
    s = piece.get('s', 1.0); tx, ty, tz = piece.get('t', [0, 0, 0]); kx, ky, kz = piece.get('sv', [1, 1, 1])
    rx, ry, rz = piece.get('rx', 0.0), piece.get('ry', 0.0), piece.get('rz', 0.0)
    for me in g['meshes']:
        for pr in me['primitives']:
            assert pr.get('mode', 4) == 4
            mat = g['materials'][pr['material']]; pb = mat.get('pbrMetallicRoughness', {})
            if 'baseColorTexture' not in pb: continue  # (a window's glass: left out)
            bc = g['images'][g['textures'][pb['baseColorTexture']['index']]['source']]['uri']
            key = (d, bc.replace('_BaseColor.png', ''))
            if key not in SETS: SETS.append(key)
            pos = read(g, data, pr['attributes']['POSITION']); nor = read(g, data, pr['attributes']['NORMAL'])
            uv = read(g, data, pr['attributes']['TEXCOORD_0'])
            col = read(g, data, pr['attributes']['COLOR_0']) if 'COLOR_0' in pr['attributes'] else [(1, 1, 1)] * len(pos)
            P, N = [], []
            for (x, y, z), (nx, ny, nz) in zip(pos, nor):
                x, y, z = rot((x * kx, y * ky, z * kz), rx, ry, rz)
                P.append((x * s + tx, y * s + ty, z * s + tz))
                nx, ny, nz = nx / kx, ny / ky, nz / kz
                nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
                N.append(rot((nx / nl, ny / nl, nz / nl), rx, ry, rz))
            prims.append((P, N, uv, [tuple(c[:3]) for c in col], [i[0] for i in read(g, data, pr['indices'])], SETS.index(key)))

k = len(SETS)
P, N, UV, C, IDX = [], [], [], [], []
for pos, nor, uv, col, idx, si in prims:
    base = len(P)
    P += pos; N += nor; C += col; IDX += [base + i for i in idx]
    for u, v in uv:
        v = min(1, max(0, v))
        if GRID:
            ox, oy = GRID_TILE[SETS[si][1]]
            u = min(1, max(0, u))
            UV.append((0.5 * (ox + PAD + u * (1 - 2 * PAD)), 0.5 * (oy + PAD + v * (1 - 2 * PAD))))
        else:
            UV.append((u, (si + PAD + v * (1 - 2 * PAD)) / k))


def sheet(d, b, kind):
    f = d / f'{b}_{kind}.png'
    if not f.exists(): return Image.new('RGB', (1024, 1024), (128, 128, 255) if kind == 'Normal' else (200, 200, 200))
    im = Image.open(f).convert('RGB')
    if kind == 'BaseColor' and b == 'T_Trim_Metal': im = im.point(lambda c: int(c * 0.42))  # dark iron: the kit's metal relies on metalness, which our props turn off
    return im


for kind in ('BaseColor', 'Normal'):
    at = Image.new('RGB', (2048, 2048))
    if GRID:
        for d, b in SETS: at.paste(sheet(d, b, kind).resize((1024, 1024), Image.LANCZOS), (GRID_TILE[b][0] * 1024, GRID_TILE[b][1] * 1024))
    else:
        hb = 2048 // k
        for i, (d, b) in enumerate(SETS): at.paste(sheet(d, b, kind).resize((2048, hb), Image.LANCZOS), (0, i * hb))
    at.save(OUT / f'{name}_{kind}.png')

buf = bytearray(); views, accs = [], []


def acc(vals, fmt, typ, ct, target, minmax=False):
    off = len(buf)
    for v in vals: buf.extend(struct.pack('<' + fmt, *v) if isinstance(v, tuple) else struct.pack('<' + fmt, v))
    while len(buf) % 4: buf.append(0)
    views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(buf) - off, 'target': target})
    a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(vals), 'type': typ}
    if minmax: a['min'] = [min(v[i] for v in vals) for i in range(3)]; a['max'] = [max(v[i] for v in vals) for i in range(3)]
    accs.append(a); return len(accs) - 1


ap = acc(P, '3f', 'VEC3', 5126, 34962, True); an = acc(N, '3f', 'VEC3', 5126, 34962); au = acc(UV, '2f', 'VEC2', 5126, 34962)
ac = acc(C, '3f', 'VEC3', 5126, 34962); ai = acc(IDX, 'I', 'SCALAR', 5125, 34963)
open(OUT / f'{name}.bin', 'wb').write(buf)
gl = {'asset': {'version': '2.0', 'generator': 'afterwish tools/assets/compose.py (Quaternius kits, CC0)'},
      'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
      'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': ap, 'NORMAL': an, 'TEXCOORD_0': au, 'COLOR_0': ac}, 'indices': ai, 'material': 0}]}],
      'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.85}, 'normalTexture': {'index': 1}}],
      'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}],
      'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071 if GRID else 10497, 'wrapT': 33071}],
      'images': [{'uri': f'{name}_BaseColor.png'}, {'uri': f'{name}_Normal.png'}],
      'buffers': [{'uri': f'{name}.bin', 'byteLength': len(buf)}], 'bufferViews': views, 'accessors': accs}
json.dump(gl, open(OUT / f'{name}.gltf', 'w'))
print(name, 'verts', len(P), 'tris', len(IDX) // 3, 'sheets', [b for _, b in SETS])
