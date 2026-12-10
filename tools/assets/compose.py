# (1.71.7) Compose pieces of the CC0 Fantasy Props MegaKit (Quaternius) into one mesh with one material on a 2x2 atlas of
# its trim sheets, so the game's prop loader (render/props.js: one mesh, one material) can draw it. Reads the pack's files
# as data only (run it with python3 -I, the pack in a folder of its own, fetched by .github/workflows/assets.yml).
#   python3 -I tools/assets/compose.py <pack folder> <out folder> <name> '<pieces JSON>'
#   then: npx @gltf-transform/cli@4 optimize <out>/<name>.gltf assets/models/<name>.glb --compress meshopt
#         --texture-compress webp --texture-size 1024 --simplify false --join false --instance false --flatten false
# The pack folder holds the glTF exports and the trim textures with their own names (Dummy.gltf, T_Trim_Cloth_Normal.png).
# What 1.71.7 made:
#   q_dummy      '[{"n":"Dummy"}]'
#   q_herbstall  '[{"n":"Stall_Empty"},{"n":"FarmCrate_Carrot","t":[-0.45,0.86,0.06],"s":0.85},{"n":"Potion_2","t":[0.12,0.86,0.12]},
#                  {"n":"Potion_1","t":[0.28,0.86,0.2]},{"n":"Bottle_1","t":[0.42,0.86,0.02],"s":0.8},{"n":"SmallBottles_1","t":[0.66,0.86,0.18],"ry":0.3},
#                  {"n":"Pot_1","t":[0.66,0.86,-0.12],"s":0.7},{"n":"Bag","t":[-0.8,0,0.5],"s":0.62,"ry":0.4},{"n":"FarmCrate_Apple","t":[0.55,0,0.52],"s":0.8,"ry":-0.15}]'
import json, struct, math, sys, pathlib
from PIL import Image
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(sys.argv[2]); name = sys.argv[3]; spec = json.loads(sys.argv[4])
TILE = {'Furniture': (0, 0), 'Metal': (1, 0), 'Cloth': (0, 1), 'Banner': (0, 1), 'Props_Vertex': (1, 1), 'Props': (1, 1)}
PAD = 0.008
CT = {5126: ('f', 4, False), 5123: ('H', 2, 65535.0), 5121: ('B', 1, 255.0), 5125: ('I', 4, False)}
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
P, N, UV, C, IDX = [], [], [], [], []
for piece in spec:
    g = json.load(open(SRC / (piece['n'] + '.gltf')))
    data = open(SRC / g['buffers'][0]['uri'], 'rb').read()
    for nd in g['nodes']:
        assert not any(k in nd for k in ('translation', 'rotation', 'scale', 'matrix')), 'node transform'
    s = piece.get('s', 1.0); ry = piece.get('ry', 0.0); tx, ty, tz = piece.get('t', [0, 0, 0])
    cr, sr = math.cos(ry), math.sin(ry)
    for me in g['meshes']:
        for pr in me['primitives']:
            assert pr.get('mode', 4) == 4
            mat = g['materials'][pr['material']]['name'].replace('MI_Trim_', '').replace('MI_', '')
            ox, oy = TILE[mat]
            pos = read(g, data, pr['attributes']['POSITION']); nor = read(g, data, pr['attributes']['NORMAL'])
            uv = read(g, data, pr['attributes']['TEXCOORD_0'])
            col = read(g, data, pr['attributes']['COLOR_0']) if 'COLOR_0' in pr['attributes'] else [(1, 1, 1)] * len(pos)
            idx = read(g, data, pr['indices'])
            base = len(P)
            for (x, y, z), (nx, ny, nz), (u, v), c in zip(pos, nor, uv, col):
                X, Z = x * cr + z * sr, -x * sr + z * cr  # about y
                P.append((X * s + tx, y * s + ty, Z * s + tz))
                N.append((nx * cr + nz * sr, ny, -nx * sr + nz * cr))
                u = min(1, max(0, u)); v = min(1, max(0, v))
                UV.append((0.5 * (ox + PAD + u * (1 - 2 * PAD)), 0.5 * (oy + PAD + v * (1 - 2 * PAD))))
                C.append(tuple(c[:3]))
            IDX += [base + i[0] for i in idx]
# the atlases
for kind in ('BaseColor', 'Normal'):
    at = Image.new('RGB', (2048, 2048))
    for mat, (ox, oy) in (('Furniture', (0, 0)), ('Metal', (1, 0)), ('Cloth', (0, 1)), ('Props', (1, 1))):
        im = Image.open(SRC / f'T_Trim_{mat}_{kind}.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
        if kind == 'BaseColor' and mat == 'Metal': im = im.point(lambda c: int(c * 0.42))  # dark iron: the pack's metal relies on metalness, which our props turn off
        at.paste(im, (ox * 1024, oy * 1024))
    at.save(OUT / f'{name}_{kind}.png')
buf = bytearray()
def put(vals, fmt):
    off = len(buf)
    for v in vals: buf.extend(struct.pack('<' + fmt, *v) if isinstance(v, tuple) else struct.pack('<' + fmt, v))
    while len(buf) % 4: buf.append(0)
    return off, len(buf) - off
views, accs = [], []
def acc(vals, fmt, typ, ct, target, minmax=False):
    off, ln = put(vals, fmt); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': ln, 'target': target})
    a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(vals), 'type': typ}
    if minmax: a['min'] = [min(v[i] for v in vals) for i in range(3)]; a['max'] = [max(v[i] for v in vals) for i in range(3)]
    accs.append(a); return len(accs) - 1
ap = acc(P, '3f', 'VEC3', 5126, 34962, True); an = acc(N, '3f', 'VEC3', 5126, 34962); au = acc(UV, '2f', 'VEC2', 5126, 34962)
ac = acc(C, '3f', 'VEC3', 5126, 34962); ai = acc(IDX, 'I', 'SCALAR', 5125, 34963)
open(OUT / f'{name}.bin', 'wb').write(buf)
gl = {'asset': {'version': '2.0', 'generator': 'afterwish compose.py (Quaternius Fantasy Props MegaKit, CC0)'},
      'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
      'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': ap, 'NORMAL': an, 'TEXCOORD_0': au, 'COLOR_0': ac}, 'indices': ai, 'material': 0}]}],
      'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.85}, 'normalTexture': {'index': 1}}],
      'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
      'images': [{'uri': f'{name}_BaseColor.png'}, {'uri': f'{name}_Normal.png'}],
      'buffers': [{'uri': f'{name}.bin', 'byteLength': len(buf)}], 'bufferViews': views, 'accessors': accs}
json.dump(gl, open(OUT / f'{name}.gltf', 'w'))
print(name, 'verts', len(P), 'tris', len(IDX) // 3)
