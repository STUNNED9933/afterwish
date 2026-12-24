"""(23 Dec) The heroes' shared bodies, modelled from nothing by Claude Opus 5.6 with Blender as a Python module.
    python3 tools/models/kit/hero.py [f] [head] [m] [headm] [hair3 ...]      replaces those parts of assets/models/avatars.bin (all it knows, by default)
Until now the bodies were a Tripo hero's outfit cut into flat pieces, with a 664-triangle face (tools/avatars/sculpt.py).
Here every garment is a surface written as a function: the mesh samples it every 8 mm or so, and the colour and normal
maps sample the same function (folds, seams, stitches, trims) at about one pixel a millimetre, so what is too fine for the
mesh is still lit. The left side is the right side mirrored and shares its part of the maps.
Space: X right, Y up, Z forward, millimetres, the Head bone at the origin (as sculpt.js reads them). Bones: those of the old body, evened left and right."""
import json, struct, sys, os, io, math
import numpy as np
from numpy import sin, cos, pi, sqrt, exp, clip
from PIL import Image
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
PACK = os.path.join(ROOT, 'assets/models/avatars.bin')

# ---------------------------------------------------------------- small maths, on whole arrays
def sm(a, b, x): t = clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def ga(x, w): return exp(-(x/w)**2)
def key(ts, x):
    """a smooth curve (monotone cubic) through [(x, value or tuple)]"""
    from scipy.interpolate import PchipInterpolator
    X = np.array([t[0] for t in ts], float); Y = np.array([t[1] for t in ts], float); s = 1 if X[-1] > X[0] else -1
    r = PchipInterpolator(X*s, Y)(clip(np.asarray(x, float)*s, (X*s)[0], (X*s)[-1])); return r if Y.ndim == 1 else np.moveaxis(r, -1, 0)
def _h(i, j, k): n = (i*374761393+j*668265263+k*2147483647*31) & 0xffffffff; n = ((n ^ (n >> 13))*1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
def noise(x, y, z=0.):
    """smooth noise, -1 to 1"""
    x, y, z = np.broadcast_arrays(*(np.asarray(a, float) for a in (x, y, z))); i, j, k = (np.floor(a).astype(np.int64) for a in (x, y, z)); u, v, w = x-i, y-j, z-k; u, v, w = (t*t*t*(t*(t*6-15)+10) for t in (u, v, w)); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o+_h(i+a, j+b, k+c)*(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)
    return o*2-1
def fbm(x, y, z=0., n=3): return sum(noise(x*2**i, y*2**i, np.asarray(z)*2**i+i*7.7)*.5**i for i in range(n))/(2-.5**(n-1))
def ridge(p, sharp=1.6): """a row of soft folds: round on top, pinched between"""; return 1-2*np.abs(sin(p))**(1/sharp)
def hx(h): c = np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)]); return np.where(c > .04045, ((c+.055)/1.055)**2.4, c/12.92)
def mix(a, b, t): a = np.asarray(a, float); b = np.asarray(b, float); t = np.asarray(t)[..., None]; return a*(1-t)+b*t
def norm(a): return a/np.maximum(1e-9, np.linalg.norm(a, axis=-1, keepdims=True))
def srgb(c): c = clip(c, 0, 1); return np.where(c > .0031308, 1.055*c**(1/2.4)-.055, c*12.92)

# what a thing is made of, as the shader reads it from the blue of the second map: dyed cloth, plain cloth, leather, metal
DYED, CLOTH, LEATHER, METAL = 0., .33, .66, 1.
STEEL = hx('a9b2be')
IVORY, GOLD, HIDE, DARK, BROWN = hx('e6dcc6'), hx('d9a94e'), hx('3d2a25'), hx('343848'), hx('6b4630')

class Patch:
    """one surface, fn(U, V) -> points; paint(U, V, P) -> dict(rgb, kind, h): colour (for dyed cloth: how light), stuff, height in mm"""
    def __init__(s, name, fn, nu, nv, w, h, paint, weights, closed=False, mirror=True, us=None, vs=None, under=0., density=1., relief=1.):
        s.__dict__.update(locals()); s.us = np.linspace(0, 1, nu+1) if us is None else np.asarray(us, float); s.vs = np.linspace(0, 1, nv+1) if vs is None else np.asarray(vs, float); s.nu, s.nv = len(s.us)-1, len(s.vs)-1
class Part:
    """patches, loose meshes (hands) and what binds them; build() makes the arrays the game reads"""
    def __init__(s, bones): s.P = []; s.loose = []; s.bones = bones; s.ix = {n: i for i, (n, _) in enumerate(bones)}
    def add(s, *a, **k): s.P.append(Patch(*a, **k))

def pack_rects(sizes, W):
    """shelves: tallest first; returns places and the height used"""
    o = sorted(range(len(sizes)), key=lambda i: -sizes[i][1]); x = y = shelf = 0; at = [None]*len(sizes)
    for i in o:
        w, h = sizes[i]
        if x+w > W: x = 0; y += shelf; shelf = 0
        at[i] = (x, y); x += w; shelf = max(shelf, h)
    return at, y+shelf
def fit_atlas(P, W, pad=4):
    lo, hi = .1, 6.
    for _ in range(30):
        d = (lo+hi)/2; sz = [(max(8, int(p.w*d*p.density))+2*pad, max(8, int(p.h*d*p.density))+2*pad) for p in P]
        if max(a for a, _ in sz) <= W and pack_rects(sz, W)[1] <= W: lo = d
        else: hi = d
    sz = [(max(8, int(p.w*lo*p.density))+2*pad, max(8, int(p.h*lo*p.density))+2*pad) for p in P]; return lo, sz, pack_rects(sz, W)[0]

def bilinear(G, us, vs, U, V):
    """values on the mesh's own grid, read between its points as the triangles do"""
    i = clip(np.searchsorted(us, U, 'right')-1, 0, len(us)-2); j = clip(np.searchsorted(vs, V, 'right')-1, 0, len(vs)-2); a = ((U-us[i])/(us[i+1]-us[i]))[..., None]; b = ((V-vs[j])/(vs[j+1]-vs[j]))[..., None]
    return (G[j, i]*(1-a)+G[j, i+1]*a)*(1-b)+(G[j+1, i]*(1-a)+G[j+1, i+1]*a)*b

def assemble(part, W=1024, ssaa=2, detail=1., keys=None, ao_with=None, ao=1.):
    """-> dict of arrays: xyz, uv, kind (region), shade (ambient dark), tri, weights, seams; and the two maps"""
    pad = 4; d, sizes, at = fit_atlas(part.P, W, pad); print('texels a mm %.2f' % d); xyz, uv, wt, tri, seams, zone, side = [], [], [], [], [], [], []; n0 = 0
    col = np.zeros((W, W, 3)); col[:] = .05; dat = np.zeros((W, W, 3)); dat[:, :, :2] = .5; low = []
    for p, (w, h), (x, y) in zip(part.P, sizes, at):
        U, V = np.meshgrid(p.us, p.vs); G = p.fn(U, V); m, n = G.shape[:2]; idx = np.arange(m*n).reshape(m, n)
        q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); T = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        g = G.reshape(-1, 3); a, b, c = g[T[:, 0]], g[T[:, 1]], g[T[:, 2]]; f0 = np.cross(b-a, c-a); o = g.mean(0) if p.closed else np.array([0, g[:, 1].mean()-p.under, 0]); out = ((a+b+c)/3-o)*f0
        if out.sum() < 0: T = T[:, ::-1]
        a, b, c = g[T[:, 0]], g[T[:, 1]], g[T[:, 2]]; T = T[np.linalg.norm(np.cross(b-a, c-a), axis=1) > 1e-4]
        N = np.zeros_like(g); a, b, c = g[T[:, 0]], g[T[:, 1]], g[T[:, 2]]; fn = np.cross(b-a, c-a); [np.add.at(N, T[:, k], fn) for k in range(3)]; N = N.reshape(G.shape)
        if p.closed: t = N[:, 0]+N[:, -1]; N[:, 0] = N[:, -1] = t; seams += [(n0+idx[j, 0], n0+idx[j, -1]) for j in range(m)]
        N = norm(N); low.append((p, G, N, idx+n0)); tx = (x+pad+U*(w-2*pad))/W; ty = (y+pad+V*(h-2*pad))/W
        ws = part_weights(part, p.weights(g, U.ravel(), V.ravel())); off = part.zone if hasattr(part, 'zone') else 5
        xyz.append(g); uv.append(np.stack([tx, ty], -1).reshape(-1, 2)); wt.append(ws); tri.append(T+n0); zone.append(np.full(len(g), off)); side.append(np.zeros(len(g))); r0 = n0; n0 += len(g)
        if p.mirror:
            xyz.append(g*[-1, 1, 1]); uv.append(uv[-1]); wt.append(ws[:, part.swap]); tri.append(T[:, ::-1]+n0); zone.append(zone[-1]); side.append(np.ones(len(g))); seams += [(a+n0-r0, b+n0-r0) for a, b in seams if a >= r0 and a < r0+len(g)]
            on = np.where(np.abs(g[:, 0]) < .02)[0]; seams += [(r0+i, n0+i) for i in on]; n0 += len(g)
        # the maps: the same function on a fine grid, its slope against the mesh's own
        s = ssaa; tw, th = w*s, h*s; u = clip(((np.arange(tw)+.5)/s-pad)/(w-2*pad), 0, 1); v = clip(((np.arange(th)+.5)/s-pad)/(h-2*pad), 0, 1); UU, VV = np.meshgrid(u, v)
        F = p.fn(UU, VV); k = p.paint(UU, VV, F); k.setdefault('kind', 0.); H = np.asarray(k.get('h', 0.))*detail; Nl = norm(bilinear(N, p.us, p.vs, UU, VV)); F2 = F+Nl*np.broadcast_to(H, UU.shape)[..., None]
        e = 1e-3; du = (p.fn(clip(UU+e, 0, 1), VV)-p.fn(clip(UU-e, 0, 1), VV)); gu = np.gradient(F2, axis=1); gv = np.gradient(F2, axis=0); edge = (UU <= 0) | (UU >= 1) | (VV <= 0) | (VV >= 1)
        Nh = norm(np.cross(gu, gv)); Nh = np.where((Nh*Nl).sum(-1, keepdims=True) < 0, -Nh, Nh); Tn = du-Nl*(du*Nl).sum(-1, keepdims=True); Tn = norm(Tn); dv = (p.fn(UU, clip(VV+e, 0, 1))-p.fn(UU, clip(VV-e, 0, 1))); B = np.cross(Nl, Tn); B = np.where((B*dv).sum(-1, keepdims=True) < 0, -B, B)
        nx, ny = (Nh*Tn).sum(-1), (Nh*B).sum(-1); bad = edge | ~np.isfinite(nx+ny); nx = np.where(bad, 0, nx); ny = np.where(bad, 0, ny)
        # painted light and dark: what stands proud of its surroundings is lighter, the bottoms of folds darker and cooler
        from scipy.ndimage import gaussian_filter
        cav = 0
        for r_, a_ in ((14, .55), (5, .8)): sg = r_*d*p.density*s; cav = cav+a_*np.tanh(((F2-np.stack([gaussian_filter(F2[..., q], sg, mode=('nearest', 'wrap') if p.closed else 'nearest') for q in range(3)], -1))*Nl).sum(-1)/(r_*.13))
        rgb = np.broadcast_to(np.asarray(k['rgb'], float), UU.shape+(3,)); cav = np.where(edge, 0, cav)*p.relief; rgb = rgb*np.stack([1+.40*cav, 1+.38*cav, 1+.33*cav], -1); kind = np.broadcast_to(np.asarray(k['kind'], float), UU.shape)
        ds = lambda a: a.reshape(h, s, w, s, -1).mean((1, 3)); col[y:y+h, x:x+w] = ds(rgb); dat[y:y+h, x:x+w] = np.concatenate([ds(clip(nx, -.95, .95)*.5+.5), ds(clip(ny, -.95, .95)*.5+.5), ds(kind)], -1) if 'amounts' not in k else ds(np.stack([np.broadcast_to(a, UU.shape) for a in k['amounts']], -1))
    for L in part.loose:   # (points, triangles, shade, weights, zone)
        g, T, w_, z, mir = L['xyz'], L['tri'], part_weights(part, L['w']), L['zone'], L.get('mirror', True)
        for k in range(2 if mir else 1):
            xyz.append(g*[-1, 1, 1] if k else g); uv.append(L.get('uv', np.zeros((len(g), 2)))); wt.append(w_[:, part.swap] if k else w_); tri.append((T[:, ::-1] if k else T)+n0); zone.append(np.full(len(g), z)); side.append(np.full(len(g), k)); n0 += len(g)
    X = np.concatenate(xyz); T = np.concatenate(tri); out = dict(xyz=X, uv=np.concatenate(uv), w=np.concatenate(wt), tri=T, zone=np.concatenate(zone), seams=np.array(seams or [[0, 0]]), col=col, dat=dat, texels=d)
    N = normals(X, T, out['seams']); out['n'] = N; out['shade'] = occlusion(X, N, T, ao_with)**ao
    print('points', len(X), 'triangles', len(T)); return out
def normals(X, T, seams):
    N = np.zeros_like(X); f = np.cross(X[T[:, 1]]-X[T[:, 0]], X[T[:, 2]]-X[T[:, 0]]); [np.add.at(N, T[:, k], f) for k in range(3)]
    for _ in range(2): t = N[seams[:, 0]]+N[seams[:, 1]]; N[seams[:, 0]] = t; N[seams[:, 1]] = t
    return norm(N)
def occlusion(X, N, T, extra=None, dist=130., rays=40):
    """how much of the sky each point sees (Blender's ray tree)"""
    vs, fs = X, T
    if extra is not None: vs = np.concatenate([X, extra[0]]); fs = np.concatenate([T, extra[1]+len(X)])
    t = BVHTree.FromPolygons([Vector(v) for v in vs], fs.tolist()); i = np.arange(rays); z = sqrt((i+.5)/rays); a = i*2.39996; q = sqrt(1-z*z); D = np.stack([q*cos(a), q*sin(a), z], 1); out = np.zeros(len(X))
    for k in range(len(X)):
        n = N[k]; r = np.array([0, 1, 0]) if abs(n[1]) < .9 else np.array([1, 0, 0]); u = np.cross(r, n); u /= np.linalg.norm(u)+1e-9; v = np.cross(n, u); o = Vector(X[k]+n*1.2); h = 0.
        for d in D@np.stack([u, v, n]):
            c = t.ray_cast(o, Vector(d), dist)
            if c[0] is not None: h += 1-c[3]/dist*.75
        out[k] = 1-h/rays
    return out
def part_weights(part, w):
    """dict bone -> amounts, to a table that sums to one with at most four a point"""
    n = len(next(v for v in w.values() if np.ndim(v))); W = np.zeros((n, len(part.bones)))
    for b, a in w.items(): W[:, part.ix[b]] += np.maximum(0, a)
    keep = np.argsort(-W, 1)[:, :4]; M = np.zeros_like(W); np.put_along_axis(M, keep, np.take_along_axis(W, keep, 1), 1); M[M < .012] = 0; return M/M.sum(1, keepdims=True)

# ---------------------------------------------------------------- the file the game reads
def read_pack():
    raw = open(PACK, 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; return json.loads(raw[4:4+n]), raw[4+n:]
SIZES = lambda p: dict(pos=6*p['n'], colors=4*p['n'], index=2*p['count'], surface=6*p['n'], weights=8*p['n'])
def write_pack(meta, raw, new):
    """the parts not made here are carried over byte for byte"""
    data = bytearray(); out = {}
    def put(b):
        while len(data) % 4: data.append(0)
        o = len(data); data.extend(b); return o
    for name, p in meta.items():
        if name in new:
            r = dict(new[name]); blobs = r.pop('blobs')
            for k, b in blobs.items(): r[k] = put(b)
            r['keys'] = {k: [put(b), c] for k, (b, c) in r['keys'].items()}
            for k in ('atlas', 'data'):
                if k in r: r[k] = [put(r[k]), len(r[k])]
            if 'seams' in r: s = r['seams']; r['seams'] = [put(s), len(s)//4]
            out[name] = r; continue
        r = dict(p)
        for k, size in SIZES(p).items():
            if k in p: r[k] = put(raw[p[k]:p[k]+size])
        r['keys'] = {k: [put(raw[o:o+c*8]), c] for k, (o, c) in p['keys'].items()}
        for k in ('atlas', 'data'):
            if k in p: r[k] = [put(raw[p[k][0]:p[k][0]+p[k][1]]), p[k][1]]
        if 'seams' in p: r['seams'] = [put(raw[p['seams'][0]:p['seams'][0]+p['seams'][1]*4]), p['seams'][1]]
        out[name] = r
    head = json.dumps(out, separators=(',', ':')).encode(); head += b' '*((-len(head)) % 4); open(PACK, 'wb').write(struct.pack('<I', len(head))+head+data); print('wrote', PACK, (len(head)+len(data))//1024, 'KB')
def webp(a, q): b = io.BytesIO(); Image.fromarray(np.rint(clip(a, 0, 1)*255).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6, exact=True, use_sharp_yuv=True); return b.getvalue()
def rgba(rgb, dye): return np.column_stack([np.rint(sqrt(clip(rgb, 0, 1))*255), dye]).astype('u1').tobytes()
def pack_part(m, bones=None, fingers=None, keys=None, q=(84, 88), rgb=None, dye=None, maps=True):
    # (sculpt.js lays a point out as front, up, right: a mirror image, so every triangle is turned over here to face outwards there)
    n = len(m['xyz']); assert n < 65536; s = m['shade']; rgb = np.stack([s**1.12, s**1.04, s**.9], 1) if rgb is None else rgb; dye = np.zeros(n) if dye is None else dye
    b = dict(pos=np.rint(m['xyz']*16).astype('<i2').tobytes(), colors=rgba(rgb, dye), index=m['tri'][:, ::-1].astype('<u2').tobytes(), surface=np.rint(np.column_stack([m['uv']*65535, m['zone']])).astype('<u2').tobytes())
    r = dict(n=n, count=m['tri'].size, blobs=b, keys={}, seams=np.asarray(m['seams']).astype('<u2').tobytes())
    if bones is not None:
        k = np.argsort(-m['w'], 1)[:, :4]; w = np.rint(np.take_along_axis(m['w'], k, 1)*255); b['weights'] = np.concatenate([k, w], 1).astype('u1').tobytes(); r['bones'] = bones
    if fingers: r['fingers'] = fingers
    if maps: r['atlas'] = webp(srgb(m['col']), q[0]); r['data'] = webp(m['dat'], q[1]); print('maps KB', len(r['atlas'])//1024, len(r['data'])//1024)
    for name, d in (keys or {}).items():
        d = np.rint(d*32); on = np.flatnonzero(d.any(1)); r['keys'][name] = (np.column_stack([on.astype(np.uint16).astype(np.int16), d[on]]).astype('<i2').tobytes(), len(on))
    return r

def loose_tints(part, m):
    """the painted shade of the loose meshes, times the dark in their hollows"""
    n = len(m['xyz']); t = np.ones((n, 3)); i = n
    for L in part.loose[::-1]:
        for _ in range(2 if L.get('mirror', True) else 1): k = len(L['xyz']); t[i-k:i] = L.get('tint', 1.); i -= k
    s = (m['shade']**4+.5**4)**.25/(1+.5**4)**.25   # (never black: what a sleeve hides at rest is seen when the arm goes up)
    return t*np.where((m['zone'] == 5)[:, None], np.stack([s**1.12, s**1.04, s**.9], 1), np.stack([s**.8, s**1.05, s**1.1], 1))
if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.modules['hero'] = sys.modules['__main__']
    want = [a for a in sys.argv[1:]] or ['f', 'head', 'm', 'headm']+['hair%d' % i for i in range(1, 10)]; meta, raw = read_pack(); new = {}; draft = os.environ.get('DRAFT'); W = 512 if draft else 1024; bpy.ops.wm.read_factory_settings(use_empty=True)
    for sex in 'fm':
        if sex not in want: continue
        import importlib; H = importlib.import_module('hero_'+sex); b = meta[sex]['bones']; part, J = H.build(b, meta[sex]['fingers']); m = assemble(part, W, 1 if draft else 2); rgb = loose_tints(part, m); X = m['xyz']; hip = J['Hip'][1]
        x, y, z = X.T; bl = sm(hip, hip+320, y)*sm(560, 260, np.abs(x)); mi = ga(y-hip-115, 116)*sm(320, 190, np.abs(x)); keys = dict(build=np.stack([bl*x*.135, 0*x, bl*z*.13], 1), waist=np.stack([mi*x*.18, 0*x, mi*z*.12], 1))
        c = part.P[0]; new[sex] = pack_part(m, part.bones, meta[sex]['fingers'], keys, rgb=rgb, dye=np.where(m['zone'] == 8, 1, np.where(m['zone'] == 7, 3, 0))); new[sex]['skirt'] = [0, 2*(c.nu+1)*(c.nv+1)]
        if os.path.isdir('/tmp/work/body'): Image.fromarray((srgb(m['col'])*255).astype('u1')).save(f'/tmp/work/body/{sex}_col.png')
    if 'headm' in want: import hero_m; new['VisageM'] = hero_m.head(W, draft)
    if 'head' in want and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hero_face.py')): import hero_face; new['VisageF'] = hero_face.build(W, draft)
    if 'own' in want: import hero_own; new['VisageF'] = hero_own.build('f2'); new['VisageM'] = hero_own.build('m1'); meta = {k: v for k, v in meta.items() if not k.startswith('hair')}   # the spare heads, for when one's own cannot be fetched; the nine loose hairstyles are no longer worn
    for k in want:
        if k.startswith('hair') and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hero_hair.py')): import hero_hair; new[k] = hero_hair.build(int(k[4:]))
    write_pack(meta, raw, new)
