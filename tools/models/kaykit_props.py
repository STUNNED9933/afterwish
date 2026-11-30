#!/usr/bin/env python3
"""(1.5.1) KayKit's medieval props (Kay Lousberg, CC0), merged into one assets/models/kk_props.glb: one node per prop,
named by its id, every one sharing the pack's single texture (embedded once). No dependencies.

  git clone --depth 1 https://github.com/KayKit-Game-Assets/kaykit-medieval-hexagon-pack-1.0 <pack>
  python3 tools/models/kaykit_props.py <pack>/addons/kaykit_medieval_hexagon_pack/Assets/gltf assets/models/kk_props.glb
"""
import json, struct, sys, os

PROPS = {
    'barrel': 'decoration/props/barrel', 'bucket': 'decoration/props/bucket_water', 'arrows': 'decoration/props/bucket_arrows',
    'crate': 'decoration/props/crate_A_big', 'crate_s': 'decoration/props/crate_A_small', 'crate_b': 'decoration/props/crate_B_big',
    'crate_long': 'decoration/props/crate_long_A', 'crate_open': 'decoration/props/crate_open', 'sack': 'decoration/props/sack',
    'flag_red': 'decoration/props/flag_red', 'flag_blue': 'decoration/props/flag_blue', 'ladder': 'decoration/props/ladder',
    'pallet': 'decoration/props/pallet', 'lumber': 'decoration/props/resource_lumber', 'stone': 'decoration/props/resource_stone',
    'target': 'decoration/props/target', 'tent': 'decoration/props/tent', 'rack': 'decoration/props/weaponrack',
    'barrow': 'decoration/props/wheelbarrow', 'rock_a': 'decoration/nature/rock_single_A', 'rock_b': 'decoration/nature/rock_single_B',
    'lily': 'decoration/nature/waterlily_A',
    'flag_yellow': 'decoration/props/flag_yellow', 'flag_green': 'decoration/props/flag_green', 'crate_bs': 'decoration/props/crate_B_small', # (1.8) each town its banners
}

src, out = sys.argv[1], sys.argv[2]
G = {'asset': {'version': '2.0', 'generator': 'afterwish kaykit_props.py'}, 'scene': 0, 'scenes': [{'name': 'props', 'nodes': []}],
     'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [], 'buffers': []}
blob = bytearray()
def pad4(b):
    while len(b) % 4: b.append(0)
image_done = False
for pid, rel in PROPS.items():
    path = os.path.join(src, rel + '.gltf')
    j = json.load(open(path))
    binb = open(os.path.join(os.path.dirname(path), j['buffers'][0]['uri']), 'rb').read()
    pad4(blob)
    base = len(blob)
    blob += binb
    bv0, ac0 = len(G['bufferViews']), len(G['accessors'])
    for bv in j['bufferViews']:
        bv = dict(bv); bv['buffer'] = 0; bv['byteOffset'] = base + bv.get('byteOffset', 0); G['bufferViews'].append(bv)
    for a in j['accessors']:
        a = dict(a); a['bufferView'] += bv0; G['accessors'].append(a)
    if not image_done:
        # the shared texture, once (every prop uses the same atlas and the same material)
        png = open(os.path.join(os.path.dirname(path), j['images'][0]['uri']), 'rb').read()
        pad4(blob)
        G['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(png)})
        blob += png
        G['images'].append({'name': 'hexagons_medieval', 'mimeType': 'image/png', 'bufferView': len(G['bufferViews']) - 1})
        G['samplers'] = j.get('samplers') or [{}]
        G['textures'].append({'sampler': 0, 'source': 0})
        m = j['materials'][0]; G['materials'].append(m)
        image_done = True
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        mesh = j['meshes'][nd['mesh']]
        prims = []
        for p in mesh['primitives']:
            p = dict(p); p['attributes'] = {k: v + ac0 for k, v in p['attributes'].items()}
            if 'indices' in p: p['indices'] += ac0
            p['material'] = 0
            prims.append(p)
        G['meshes'].append({'name': pid, 'primitives': prims})
        node = {'name': pid, 'mesh': len(G['meshes']) - 1}
        for k in ('translation', 'rotation', 'scale'):
            if k in nd: node[k] = nd[k]
        G['nodes'].append(node)
        G['scenes'][0]['nodes'].append(len(G['nodes']) - 1)
        break  # one mesh per prop
pad4(blob)
G['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(G, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)
open(out, 'wb').write(glb)
print(out, len(glb), 'bytes,', len(G['nodes']), 'props')
