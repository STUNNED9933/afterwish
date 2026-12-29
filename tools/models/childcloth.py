#!/usr/bin/env python3
"""(2.101.0) The village child's smock was the yellow of the child's hair, and the recolouring (src/render/rehue.js) leaves the warm band alone (skin, hair, leather): every child in the game was the same child.
The smock (what is warm, clear and between the neck and the ankles; found through the mesh, since hair and cloth are the same colour) is turned to blue once, here, and `hue` in creatures.js or a dream's BODY gives each child their own.
  python3 tools/models/childcloth.py assets/models/v_child.glb 0.46 (the turn of the wheel) geometry.json"""
import sys, json, struct
from io import BytesIO
import numpy as np
from PIL import Image, ImageFilter
F = sys.argv[1]; TURN = float(sys.argv[2]) if len(sys.argv) > 2 else 0.46
b = open(F, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
if J['images'][0].get('extras', {}).get('smock'): sys.exit('done already')
G = json.load(open(sys.argv[3])); P, U, I = np.array(G['P']), np.array(G['U']), np.array(G['I']).reshape(-1, 3) # (its geometry is packed: read with gltf-transform into json, tools/models/calib.mjs shows how: { P, U, I, T })
P = P / np.abs(P[:, 1]).max()
iv = J['bufferViews'][J['images'][0]['bufferView']]; im = Image.open(BytesIO(B[iv.get('byteOffset', 0):iv.get('byteOffset', 0) + iv['byteLength']])).convert('RGB'); S = im.width
T = G['T']
if T: U = U * np.array(T.get('scale', [1, 1])) + np.array(T.get('offset', [0, 0]))
Y = np.full((S, S), np.nan)
for t in I:
    q = U[t] * S; y = P[t, 1]; x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1; x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(S - 1, x1), min(S - 1, y1)
    if x1 < x0 or y1 < y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
    if abs(d) < 1e-9: continue
    a = ((q[1, 1] - q[2, 1]) * (gx - q[2, 0]) + (q[2, 0] - q[1, 0]) * (gy - q[2, 1])) / d; c = ((q[2, 1] - q[0, 1]) * (gx - q[2, 0]) + (q[0, 0] - q[2, 0]) * (gy - q[2, 1])) / d; e = 1 - a - c; ok = (a > -.12) & (c > -.12) & (e > -.12)
    sub = Y[y0:y1 + 1, x0:x1 + 1]; sub[ok] = (a * y[0] + c * y[1] + e * y[2])[ok]
from scipy.ndimage import distance_transform_edt, median_filter
di, (ix, iy) = distance_transform_edt(np.isnan(Y), return_indices=True); Y = np.where(di < 14, Y[ix, iy], np.nan) # (the gutters round each piece too, or their yellow shows along every seam from afar)
H, Sa, V = [np.asarray(x).astype(float) / 255 for x in im.convert('HSV').split()]
NECK, FOOT = 0.60, -0.90; cloth = (Y < NECK) & (Y > FOOT) & (H > 0.086) & (H < 0.22) & (Sa > 0.4) & (V > 0.22); cloth = median_filter(cloth, 5)
k = np.asarray(Image.fromarray((cloth * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255
print('smock', round(cloth.mean(), 3), 'of the sheet; heights', round(np.nanmin(Y), 2), round(np.nanmax(Y), 2))
A = np.asarray(im).astype(float); h2 = Image.merge('HSV', [Image.fromarray(np.uint8(((H + TURN) % 1) * 255)), Image.fromarray(np.uint8(np.clip(Sa * 0.62, 0, 1) * 255)), Image.fromarray(np.uint8(np.clip(V * 0.92, 0, 1) * 255))]).convert('RGB')
out = Image.fromarray(np.uint8(np.clip(A * (1 - k[..., None]) + np.asarray(h2).astype(float) * k[..., None], 0, 255))); buf = BytesIO(); out.save(buf, 'WEBP', quality=88, method=6); D = buf.getvalue()
# put back in its place: every other view keeps its bytes
o, l = iv.get('byteOffset', 0), iv['byteLength']; pad = lambda x: x + b'\0' * (-len(x) % 4); new = pad(D); old = l + (-l % 4); tail = B[o + old:] if o + old <= len(B) else b''; diff = len(new) - old
for v in J['bufferViews']:
    for w in [v] + [x for x in v.get('extensions', {}).values() if 'byteOffset' in x or 'byteLength' in x]: # (a packed view says where its packed bytes are in its extension; its own place is in a buffer that is not there)
        if w.get('buffer', 0) == iv.get('buffer', 0) and w.get('byteOffset', 0) > o: w['byteOffset'] += diff
iv['byteLength'] = len(D); body = pad(B[:o] + new + tail); J['buffers'][0]['byteLength'] = len(body); J['images'][0]['extras'] = {'smock': 'blue'}
js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(F, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(body)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(body)) + b'BIN\0' + body); out.resize((700, 700)).save('/tmp/shots/child_new.jpg')
