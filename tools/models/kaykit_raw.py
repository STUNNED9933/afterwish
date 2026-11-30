#!/usr/bin/env python3
"""(1.8) More of KayKit's buildings (Kay Lousberg, CC0), each packed as assets/models/kk_<id>.glb: the pack's glTF,
its .bin and its texture in one binary file. No dependencies (and no meshopt: these are a little larger than the
ones tools/models/kaykit.mjs made, which needs @gltf-transform).

  git clone --depth 1 https://github.com/KayKit-Game-Assets/kaykit-medieval-hexagon-pack-1.0 <pack>
  python3 tools/models/kaykit_raw.py <pack>/addons/kaykit_medieval_hexagon_pack/Assets/gltf assets/models
"""
import json, os, struct, sys

# id -> path under gltf/ (each town its own colours: Sunmere gold, Haven red, the Wishkeep blue)
RAW = {
    'home_a_yellow': 'buildings/yellow/building_home_A_yellow',
    'church_yellow': 'buildings/yellow/building_church_yellow',
    'barracks_yellow': 'buildings/yellow/building_barracks_yellow',
    'blacksmith_yellow': 'buildings/yellow/building_blacksmith_yellow',
    'tower_b_yellow': 'buildings/yellow/building_tower_B_yellow',
    'church_red': 'buildings/red/building_church_red',
    'well_red': 'buildings/red/building_well_red',
    'tavern_blue': 'buildings/blue/building_tavern_blue',
    'windmill_blue': 'buildings/blue/building_windmill_blue',
    'lumbermill_blue': 'buildings/blue/building_lumbermill_blue',
    'market_blue': 'buildings/blue/building_market_blue',
}


def pad4(b, fill=b'\0'):
    while len(b) % 4:
        b += fill
    return b


def pack(src, rel, out):
    base = os.path.join(src, rel)
    j = json.load(open(base + '.gltf'))
    folder = os.path.dirname(base)
    blob = bytearray(open(os.path.join(folder, j['buffers'][0]['uri']), 'rb').read())
    pad4(blob)
    for img in j.get('images', []):
        data = open(os.path.join(folder, img.pop('uri')), 'rb').read()
        j.setdefault('bufferViews', []).append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
        img['bufferView'] = len(j['bufferViews']) - 1
        img.setdefault('mimeType', 'image/png')
        blob += data
        pad4(blob)
    j['buffers'] = [{'byteLength': len(blob)}]
    js = pad4(bytearray(json.dumps(j, separators=(',', ':')).encode()), b' ')
    total = 12 + 8 + len(js) + 8 + len(blob)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
    return total


if __name__ == '__main__':
    src, outdir = sys.argv[1], sys.argv[2]
    tot = 0
    for bid, rel in RAW.items():
        n = pack(src, rel, os.path.join(outdir, f'kk_{bid}.glb'))
        tot += n
        print(bid, f'{n // 1024} KB')
    print('total', f'{tot // 1024} KB')
