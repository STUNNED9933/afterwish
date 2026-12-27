# (2.77.2) Hair that lies over the collar, not through it. Ko Ko, 28 December 2026: "The hair is also clipping into the shirt/ collar."
# Each head is modelled bare; on the body its hair met the standing collar from inside and came out again below. Every hair vertex near the collar is
# moved out along its own direction until it lies on the cloth, easing in over the three centimetres above the rim, layers kept in their order.
#   python3 -I tools/models/headfix.py assets/models assets/models/heads/m11.bin [...]      (in place; run once on a head as it was made)
import io, json, struct, sys
import numpy as np
from PIL import Image

def unpack(path):
    b = bytearray(open(path, 'rb').read()); base = 4 + struct.unpack_from('<I', b)[0]
    return b, base, json.loads(bytes(b[4:base]))
def arr(b, at, n, t): return np.frombuffer(bytes(b[at:at + n * np.dtype(t).itemsize]), t).copy()

def collar(models, sex):
    """The outermost cloth round the neck: radius by angle (72) and height (4 mm), from the body without its arms."""
    b, base, items = unpack(f'{models}/avatars.bin'); p = items[sex]; n = p['n']
    x = arr(b, base + p['pos'], n * 3, '<i2').reshape(-1, 3) / 16000
    names = [q[0] for q in p['bones']]; L = arr(b, base + p['weights'], n * 8, 'u1').reshape(-1, 8)
    main = np.array([names[i] for i in L[np.arange(n), L[:, 4:].argmax(1)]])
    keep = np.array([not any(k in m for k in ('arm', 'Hand', 'Clav', 'inger', 'Thumb')) for m in main])
    tri = arr(b, base + p['index'], p['count'], '<u2').reshape(-1, 3); tri = tri[keep[tri].all(1)]
    # points all over each triangle, so no strand slips between two vertices
    A, B, C = (x[tri[:, i]] for i in range(3)); P = [A, B, C]
    for u, v in ((.33, .33), (.5, 0), (0, .5), (.5, .5), (.16, .16), (.66, .16), (.16, .66)): P.append(A + (B - A) * u + (C - A) * v)
    P = np.concatenate(P); P = P[(P[:, 1] > -.34) & (P[:, 1] < TOP)]
    return P
TOP = .06
AX = np.array([0.0, -0.012])  # the neck's axis: right, front

def table(P, step=.004, na=72):
    H = int((.34 + TOP) / step) + 1; R = np.zeros((na, H))
    d = P[:, [0, 2]] - AX; r = np.hypot(*d.T); a = np.floor((np.arctan2(d[:, 0], d[:, 1]) / (2 * np.pi) % 1) * na).astype(int) % na; h = np.floor((TOP - P[:, 1]) / step).astype(int)
    np.maximum.at(R, (a, h), r)
    for _ in range(2): R = np.maximum(R, np.maximum(np.roll(R, 1, 0), np.roll(R, -1, 0)))
    return R, step, na

def fix(models, path):
    b, base, items = unpack(path); p = items['head']; n = p['n']; sex = path.split('/')[-1][0]
    x = arr(b, base + p['pos'], n * 3, '<i2').reshape(-1, 3) / 16000
    uv = arr(b, base + p['surface'], n * 3, '<u2').reshape(-1, 3)[:, :2] / 65535
    D = np.asarray(Image.open(io.BytesIO(bytes(b[base + p['data'][0]:base + sum(p['data'])]))).convert('RGB')); h, w = D.shape[:2]
    hair = D[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), 0] > 110
    P = collar(models, sex); R, step, na = table(P)
    # the rim: the highest cloth at each angle
    rim = np.array([TOP - (np.nonzero(R[a])[0][0]) * step if R[a].any() else -.34 for a in range(na)])
    d = x[:, [0, 2]] - AX; r = np.hypot(*d.T); ang = np.arctan2(d[:, 0], d[:, 1]) / (2 * np.pi) % 1 * na; a = np.floor(ang).astype(int) % na
    y = x[:, 1]; H = R.shape[1]; want = np.zeros(n); ease = np.ones(n)
    row = np.clip(((TOP - y) / step).astype(int), 0, H - 1)
    for i in np.nonzero(hair)[0]:
        top = rim[a[i]]
        if y[i] > top + .035 or y[i] < -.33: continue
        if y[i] > top: k = max(0, 1 - (y[i] - top) / .035); ease[i] = k * k * (3 - 2 * k); q = int(round((TOP - top) / step)); want[i] = R[a[i], q:q + 3].max()
        else: want[i] = R[a[i], max(0, row[i] - 2):row[i] + 3].max()
    back = d[:, 1] < .035  # (behind the ears; what falls in front of them is the face's)
    go = hair & (want > 0) & back & (r > .03)
    to = want + .0035 + .28 * np.clip(r - (want - .045), 0, .045)
    new = np.where(go & (r < to), r + (to - r) * ease, r)
    moved = new > r + 1e-5; k = np.where(moved, new / np.maximum(r, 1e-6), 1)
    x[:, 0] = AX[0] + d[:, 0] * k; x[:, 2] = AX[1] + d[:, 1] * k
    q = np.round(np.clip(x, -2.04, 2.04) * 16000).astype('<i2').tobytes(); b[base + p['pos']:base + p['pos'] + len(q)] = q
    open(path, 'wb').write(b); print(path.split('/')[-1], int(hair.sum()), 'hair,', int(moved.sum()), 'moved, most', round(float((new - r).max()) * 1000, 1), 'mm; rim', rim.round(3)[[0, 18, 36, 54]])
if __name__ == '__main__':
    for f in sys.argv[2:]: fix(sys.argv[1], f)
