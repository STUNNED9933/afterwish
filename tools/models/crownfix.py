# (2.77.2) The skin-coloured patch on top of Topknot's tail is hair: the picture had it down as skin.   python3 -I tools/models/crownfix.py assets/models/heads/m12.bin
import importlib.util, io, json, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
S = importlib.util.spec_from_file_location('hf', pathlib.Path(__file__).with_name('headfix.py')); H = importlib.util.module_from_spec(S); S.loader.exec_module(H)
path = sys.argv[1]; b, base, items = H.unpack(path); p = items['head']; n = p['n']
x = H.arr(b, base + p['pos'], n * 3, '<i2').reshape(-1, 3) / 16000; uv = H.arr(b, base + p['surface'], n * 3, '<u2').reshape(-1, 3)[:, :2] / 65535; tri = H.arr(b, base + p['index'], p['count'], '<u2').reshape(-1, 3)
pic = lambda k: np.asarray(Image.open(io.BytesIO(bytes(b[base + p[k][0]:base + sum(p[k])]))).convert('RGB')).copy()
A, D = pic('atlas'), pic('data'); h, w = D.shape[:2]; mid = x[tri].mean(1); px = uv * [w, h]; m = Image.new('L', (w, h)); dr = ImageDraw.Draw(m)
for k in np.nonzero((mid[:, 1] > .225) | ((mid[:, 2] < -.10) & (mid[:, 1] > -.2)))[0]: dr.polygon([tuple(q) for q in px[tri[k]]], fill=255, outline=255)
t = np.asarray(m, bool) & (D[..., 0] < 200) & (np.arange(w)[None, :] < w // 2 + 40); g = A.mean(2, keepdims=True) * .72
A = np.where(t[..., None], g, A).astype('u1'); D[..., 0] = np.where(t, 255, D[..., 0]); print('crown:', int(t.sum()))
at0, sm = p['atlas'][0], p['seams']; assert at0 < p['data'][0] < sm[0]
seams = bytes(b[base + sm[0]:base + sm[0] + sm[1] * 4]); b = b[:base + at0]
for key, im in (('atlas', A), ('data', D)):
    f = io.BytesIO(); Image.fromarray(im).save(f, 'WEBP', quality=88, method=6); raw = f.getvalue(); p[key] = [len(b) - base, len(raw)]; b += raw + b'\0' * (-len(raw) % 2)
p['seams'] = [len(b) - base, sm[1]]; b += seams; head = json.dumps(items, separators=(',', ':')).encode(); head += b' ' * (-(4 + len(head)) % 4)
open(path, 'wb').write(struct.pack('<I', len(head)) + head + bytes(b[base:]))
