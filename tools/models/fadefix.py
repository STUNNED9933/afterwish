# (2.77.2) Swept back's fade, run out down the nape. Ko Ko, 28 December 2026: "Swept back also has a weird bald spot near his neck please fix this." The clipped back of his
# hair stopped at a straight line, with bare, paler skin from there to the collar. Below that line the picture now goes from clipped hair to skin over four centimetres,
# as short hairs thinning out, and the skin of the nape is the colour of the side of his neck.   python3 -I tools/models/fadefix.py assets/models/heads/m13.bin
import importlib.util, io, json, pathlib, struct, sys
import numpy as np
from PIL import Image
S = importlib.util.spec_from_file_location('hf', pathlib.Path(__file__).with_name('headfix.py')); H = importlib.util.module_from_spec(S); S.loader.exec_module(H)
path = sys.argv[1]; b, base, items = H.unpack(path); p = items['head']; n = p['n']
x = H.arr(b, base + p['pos'], n * 3, '<i2').reshape(-1, 3) / 16000; uv = H.arr(b, base + p['surface'], n * 3, '<u2').reshape(-1, 3)[:, :2] / 65535; tri = H.arr(b, base + p['index'], p['count'], '<u2').reshape(-1, 3)
pic = lambda k: np.asarray(Image.open(io.BytesIO(bytes(b[base + p[k][0]:base + sum(p[k])]))).convert('RGB')).copy()
A, D = pic('atlas'), pic('data'); h, w = D.shape[:2]
# the neck under his hair is the one every head shares: all of it one point of the picture. It gets a piece of the picture's unused middle, seen from behind.
flat = np.array([.806, .436]); neck = np.abs(uv - flat).max(1) < .002
hp = D[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), 0] > 110
bk = hp & (x[:, 2] < -.03) & (x[:, 1] < .11) & (x[:, 1] > .056); k = np.linspace(-.055, .055, 23)  # the lowest clipped hair, across the back
line = np.array([np.percentile(x[bk & (abs(x[:, 0] - q) < .006), 1], 3) if (bk & (abs(x[:, 0] - q) < .006)).sum() > 3 else np.nan for q in k]); g = ~np.isnan(line); line = np.interp(k, k[g], line[g])
W, T = 220, 200; X0, X1, Y0, Y1 = -.062, .062, .100, -.012  # its size in the picture (pixels), and its place on him (metres)
from PIL import ImageDraw
im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im); px = uv * [w, h]
for t in tri[~neck[tri].any(1)]: dr.polygon([tuple(q) for q in px[t]], fill=1, outline=1)
sat = np.pad(np.asarray(im, float).cumsum(0).cumsum(1), ((1, 0), (1, 0))); a, c = T + 12, W + 12; free = np.argwhere(sat[a:, c:] - sat[:-a, c:] - sat[a:, :-c] + sat[:-a, :-c] < .5); assert len(free), 'no room in the picture'
V0, U0 = free[len(free) // 2] + 6
gx = np.linspace(X0, X1, W)[None, :]; gy = np.linspace(Y0, Y1, T)[:, None]; below = np.interp(gx, k, line) - gy + .004
rng = np.random.default_rng(7); thin = np.repeat(np.cumsum(rng.normal(size=(1, W)), 1), T, 0) * 0 + rng.random((1, W)); wob = np.array([[thin[0, int(np.clip(c + 3 * np.sin(r / 19 + c / 7), 0, W - 1))] for c in range(W)] for r in range(T)])
fade = np.clip(1 - np.clip(below, 0, None) / .040, 0, 1); fade = fade * fade * (3 - 2 * fade) * np.clip((.055 - abs(gx)) / .012, .25, 1)
s = np.clip(fade * (.86 + .3 * wob) + (rng.random((T, W)) - .5) * .16 * fade, 0, 1)[..., None]
skin = A[int(flat[1] * h), int(flat[0] * w)].astype(float); q = bk & (x[:, 1] < np.interp(x[:, 0], k, line) + .014); q = (x[:, 2] < -.05) & (x[:, 1] > .056) & (x[:, 1] < .12); strands = A[np.clip((uv[q, 1] * h).astype(int), 0, h - 1), np.clip((uv[q, 0] * w).astype(int), 0, w - 1)]; strands = np.median(strands[strands[:, 0] < 180], 0)  # the clipped hair's own shade
A[V0 - 4:V0 + T + 4, U0 - 4:U0 + W + 4] = skin; D[V0 - 4:V0 + T + 4, U0 - 4:U0 + W + 4] = D[int(flat[1] * h), int(flat[0] * w)]
A[V0:V0 + T, U0:U0 + W] = np.clip(skin * (1 - s) + strands * (.8 + .35 * wob[..., None]) * s, 0, 255); D[V0:V0 + T, U0:U0 + W, 0] = (s[..., 0] * 255).astype('u1')
at = np.stack([U0 + 2 + np.clip((x[neck, 0] - X0) / (X1 - X0), 0, 1) * (W - 5), V0 + 2 + np.clip((x[neck, 1] - Y0) / (Y1 - Y0), 0, 1) * (T - 5)], 1) / [w, h]
sf = H.arr(b, base + p['surface'], n * 3, '<u2').reshape(-1, 3); sf[neck, :2] = np.round(at * 65535).astype('<u2'); r = sf.astype('<u2').tobytes(); b[base + p['surface']:base + p['surface'] + len(r)] = r
# and at the temples, where the clipped hair was one flat white with a cut edge: its own shade, with short strands in it
m2 = Image.new('L', (w, h)); dr = ImageDraw.Draw(m2); mid = x[tri].mean(1); col = A[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype(float).min(1)
out = np.hypot(mid[:, 0], mid[:, 2] + .012)
for k in np.nonzero((abs(mid[:, 0]) > .044) & (mid[:, 1] > .045) & (mid[:, 1] < .142) & (mid[:, 2] > -.045) & (mid[:, 2] < .085))[0]: dr.polygon([tuple(q) for q in px[tri[k]]], fill=255, outline=255)
grain = np.asarray(Image.fromarray((rng.random((h // 2, w // 5)) * 255).astype('u1')).resize((w, h), Image.BICUBIC), float) / 255
t = np.asarray(m2, bool)[..., None] & (D[..., :1] > 40) & (A.min(2) > 172)[..., None]
A = np.where(t, np.clip(strands * (.86 + .5 * grain[..., None]), 0, 255), A).astype('u1'); print('temples:', int(t.sum()))
def webp(im, q): f = io.BytesIO(); Image.fromarray(im).save(f, 'WEBP', quality=q, method=6); return f.getvalue()
# both pictures where the old ones were (they and the seams are the end of the file)
at0, sm = p['atlas'][0], p['seams']; assert at0 < p['data'][0] < sm[0] and sm[0] + sm[1] * 4 >= len(b) - base - 8
seams = bytes(b[base + sm[0]:base + sm[0] + sm[1] * 4]); b = b[:base + at0]
for key, im, q in (('atlas', A, 88), ('data', D, 88)): raw = webp(im, q); p[key] = [len(b) - base, len(raw)]; b += raw + b'\0' * (-len(raw) % 2)
p['seams'] = [len(b) - base, sm[1]]; b += seams
head = json.dumps(items, separators=(',', ':')).encode(); head += b' ' * (-(4 + len(head)) % 4)
open(path, 'wb').write(struct.pack('<I', len(head)) + head + bytes(b[base:])); print('nape:', int(neck.sum()), 'points, line at', line.round(3)[[2, 11, 20]], 'skin', skin, 'hair', strands)
