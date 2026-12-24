"""(23 Dec) Clothes and armour fitted to the heroes' two shared bodies (assets/models/avatars.bin, the costume meshes `m` and
`f`), by Claude Opus 5.6. Everything is built over the body's own surface in its rest pose, takes the skin weights of the
body under it (so it bends as the body bends) and remembers the body's nearest point (so it follows the build and waist
sliders). Space: X the hero's left, -Y his front, Z up, the Head bone at the origin, metres of the model."""
import json, math, struct, os
import numpy as np
from math import sin, cos, pi, sqrt
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mathutils import noise
AV = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/avatars.bin')
def sm(a, b, x): t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def ga(x, w): return math.exp(-(x/w)**2)
def lin(ts, x):
    """values at x through [(x, value), ...], eased between"""
    if x <= ts[0][0]: return ts[0][1]
    for (a, p), (b, q) in zip(ts, ts[1:]):
        if x <= b: t = (x-a)/(b-a); return p+(q-p)*t*t*(3-2*t)
    return ts[-1][1]
class Body:
    def __init__(s, sex):
        raw = open(AV, 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; J = json.loads(raw[4:4+n]); base = 4+n; p = J[sex]; s.sex = sex; s.J = J; s.raw = raw; s.base = base
        c = np.frombuffer(raw, '<i2', p['n']*3, base+p['pos']).reshape(-1, 3)/16000.; s.P = np.stack([-c[:, 0], -c[:, 2], c[:, 1]], 1)
        s.T = np.frombuffer(raw, '<u2', p['count'], base+p['index']).reshape(-1, 3).astype(int); L = np.frombuffer(raw, 'u1', p['n']*8, base+p['weights']).reshape(-1, 8); s.names = [b[0] for b in p['bones']]
        head = dict((a, q) for a, q in p['bones'])['Head']; s.B = {a: V((-(q[2]-head[2]), -(q[0]-head[0]), q[1]-head[1])) for a, q in p['bones']}
        s.W = np.zeros((len(s.P), len(s.names))); w = L[:, 4:]/L[:, 4:].sum(1, keepdims=True)
        for k in range(4): np.add.at(s.W, (np.arange(len(s.P)), L[:, k]), w[:, k])
        s.dom = [s.names[i] for i in s.W.argmax(1)]
        # (23 Dec) a coat's skirts hang from the thighs but are not legs: a greave is not laid over the hem
        for i in range(*p.get('skirt', (0, 0))): s.dom[i] = 'Skirt_Waist' if 'Thigh' in s.dom[i] else s.dom[i]
        s.kd = KDTree(len(s.P))
        for i, q in enumerate(s.P): s.kd.insert(V(q), i)
        s.kd.balance(); s.pv = [V(q) for q in s.P]; s.trees = {}
        # (24 Dec) the bare skull the helms were made for (skull.npz): the heads worn now bring their own hair, which is tucked in under a helm (armour.js)
        k_ = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skull.npz')); h = k_[sex+'p']/16000.; s.H = np.stack([-h[:, 0], -h[:, 2], h[:, 1]], 1); ht = k_[sex+'t']
        s.trees['head'] = BVHTree.FromPolygons([V(q) for q in s.H], ht.tolist())
    def tree(s, kind):
        """the body's skin that hangs mostly from some bones: 'torso', 'arm', 'leg', 'all'"""
        if kind not in s.trees:
            import re
            R = {'torso': r'Pelvis|Hip|Waist|Spine|Neck|Clavicle|Head|Thigh', 'trunk': r'Pelvis|Hip|Waist|Spine|Neck|Clavicle|Head|Upperarm', 'armL': r'L_(Upper|Fore|Clav)', 'armR': r'R_(Upper|Fore|Clav)', 'legL': r'L_(Calf|Foot|Toe|Thigh)', 'legR': r'R_(Calf|Foot|Toe|Thigh)', 'all': '.'}[kind]
            ok = np.array([bool(re.search(R, n)) for n in s.dom]); s.trees[kind] = BVHTree.FromPolygons(s.pv, s.T[ok[s.T].all(1)].tolist())
        return s.trees[kind]
    def reach(s, kind, o, d, far=.6):
        """how far the outermost skin is from o along d (0: none)"""
        t = s.tree(kind); h = t.ray_cast(V(o)+V(d)*far, -V(d), far); return far-h[3] if h[0] is not None else 0.
class Field:
    """a smooth wrap round a stretch of the body: r(u, v), u once round, v along; lumps and flaps bridged, never cut into"""
    def __init__(s, body, kind, axis, side, front, v0, v1, nu=48, nv=24, far=.5, wide=1, blur=1, us=None):
        s.axis, s.side, s.front, s.v0, s.v1, s.nu, s.nv = axis, side, front, v0, v1, nu, nv
        g = np.zeros((nv+1, nu))
        for j in range(nv+1):
            o = axis(v0+(v1-v0)*j/nv)
            for i in range(nu): g[j, i] = body.reach(kind, o, s.dir(i/nu), far)
        for j in range(nv+1):   # gaps take their neighbours' reach
            if (g[j] == 0).any() and (g[j] > 0).any():
                k = np.where(g[j] > 0)[0]; g[j] = np.interp(np.arange(nu), np.concatenate([k-nu, k, k+nu]), np.tile(g[j][k], 3))
        m = g.copy()
        for _ in range(wide): m = np.maximum.reduce([m, np.roll(m, 1, 1), np.roll(m, -1, 1), np.vstack([m[:1], m[:-1]]), np.vstack([m[1:], m[-1:]])])
        for _ in range(wide+blur): m = (m*2+np.roll(m, 1, 1)+np.roll(m, -1, 1)+np.vstack([m[:1], m[:-1]])+np.vstack([m[1:], m[-1:]]))/6
        s.g = np.maximum(m, g*.0)
    def dir(s, u): a = 2*pi*u; return s.front*cos(a)+s.side*sin(a)      # u: 0 the front, .25 its side, .5 behind
    def r(s, u, v):
        y = min(s.nv-1e-6, max(0, (v-s.v0)/(s.v1-s.v0)*s.nv)); x = (u % 1)*s.nu; i, j = int(x), int(y); a, b = x-i, y-j; k = (i+1) % s.nu; i %= s.nu
        return (s.g[j, i]*(1-a)+s.g[j, k]*a)*(1-b)+(s.g[j+1, i]*(1-a)+s.g[j+1, k]*a)*b
    def at(s, u, v, off=0): return V(s.axis(v))+s.dir(u)*(s.r(u, v)+off)
