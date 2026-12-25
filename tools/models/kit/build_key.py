"""(26 Dec, Claude Opus 5.6) What the Build and Waist sliders do to the shared bodies: `body_keys` (used by hero.py), and, run by itself, those two put into
assets/models/avatars.bin again without making the bodies (needs only numpy).
    python3 tools/models/kit/build_key.py
Ko Ko: "the build slider is not great, it breaks the arm especially at the elbow". Build pushed every point outwards by a share of how far out it was, fading between the shoulder
and the elbow: so along an arm it slid the sleeve down towards an elbow that had not moved, and made it no thicker. Now the trunk widens, the shoulders with it (faded out along
the top half of the upper arm), and an arm grows round its own bone, most at its muscle, the same way all round, down to the wrist."""
import json, os, struct
import numpy as np
from numpy import clip, exp
def sm(a, b, x): t = clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def ga(x, w): return exp(-(x/w)**2)

def body_keys(X, bones, sex):
    """X: points in mm from the Head (right, up, front); bones: [[name, [front, up, right] in metres]]. Returns how far +50 of each slider moves them."""
    at = {n: np.array(p[::-1])*1000 for n, p in bones}; H = at['Head']; at = {n: p-H for n, p in at.items()}
    x, y, z = X.T; ax = np.abs(x); s = np.where(x < 0, -1, 1); hip = at['Hip'][1]; tall = sm(hip, hip+320, y)
    U, F, W = (at['R_'+n] for n in ('Upperarm', 'Forearm', 'Hand')); wide = .155 if sex == 'm' else .125
    # the bone under each point of the arm
    P = np.array([[U[0]-60, U[1]+4, U[2]], U, F, W, W+(W-F)*.8]); cy, cz = np.interp(ax, P[:, 0], P[:, 1]), np.interp(ax, P[:, 0], P[:, 2])
    arm = sm(U[0]-18, U[0]+42, ax)*sm(-430, -330, y)   # 0 in the trunk, 1 along the arm
    L1 = F[0]-U[0]; u = (ax-U[0])/L1; f = (ax-F[0])/(W[0]-F[0])
    grow = (.17 if sex == 'm' else .115)*(.52+.48*ga(u-.38, .36)*(u < 1)+.26*ga(f-.26, .26)*(u >= .9))*sm(1.02, .84, f)
    d = np.zeros_like(X)
    shoulder = sm(U[0]+L1*.55, U[0]-10, ax)
    d[:, 0] = s*np.minimum(ax, U[0]+10)*wide*tall*shoulder
    d[:, 1] = arm*grow*(y-cy)
    d[:, 2] = arm*grow*(z-cz)+(1-arm)*z*.13*tall
    mi = ga(y-hip-115, 116)*sm(320, 190, ax)
    return dict(build=d, waist=np.stack([mi*x*.18, 0*x, mi*z*.12], 1))

if __name__ == '__main__':
    PACK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/avatars.bin'); raw = open(PACK, 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; meta, data = json.loads(raw[4:4+n]), bytearray(raw[4+n:])
    for sex in 'fm':
        p = meta[sex]; X = np.frombuffer(data, '<i2', p['n']*3, p['pos']).reshape(-1, 3)/16
        for name, d in body_keys(X, p['bones'], sex).items():
            q = np.rint(d*32); on = np.flatnonzero(q.any(1)); b = np.column_stack([on.astype(np.uint16).astype(np.int16), q[on]]).astype('<i2').tobytes(); o, c = p['keys'][name]
            if len(b) > c*8:
                while len(data) % 4: data.append(0)
                o = len(data); data.extend(b)
            else: data[o:o+len(b)] = b
            p['keys'][name] = [o, len(on)]; print(sex, name, len(on), 'points, most', round(float(np.abs(d).max()), 1), 'mm')
    head = json.dumps(meta, separators=(',', ':')).encode(); head += b' '*((-len(head)) % 4); open(PACK, 'wb').write(struct.pack('<I', len(head))+head+data)
