"""(23 Dec) Worn armour, family 1 "Wayfarer's steel" (tiers 10, 30, 50), fitted to both bodies with fit.py, by Claude Opus 5.6.
  nice python3 armour.py <out folder> [family]      writes armour<family>.bin (read by src/render/armour.js)
A piece is one or more groups: which slot, for which classes, from which detail (0 every tier, 1 from tier 30, 2 from 50 or
a boss's piece). Channels say what a point is made of; the game paints them by tier and rarity: 0 plate, 1 trim, 2 stone,
3 leather, 4 cloth."""
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from fit import *
CAP = float(__import__('os').environ.get('CAP', .65))
PLATE, TRIM, GEM, HIDE, CLOTH = range(5)
class Smith:
    def __init__(s, body): s.b = body; s.G = []; s.cur = None; s.skin = '.'; s.rigid = 0; s.kds = {}; s.held = {}
    def group(s, slot, cls, lv=0): s.cur = dict(slot=slot, cls=cls, lv=lv, v=[], f=[], ch=[], sh=[], w=[], sk=[], ang=58); s.G.append(s.cur); return s.cur
    def add(s, vs, fs, ch, shade=1., bone=None, ang=None):
        g = s.cur; o = len(g['v']); g['v'] += [V(p) for p in vs]; g['f'] += [tuple(o+k for k in f) for f in fs]
        g['ch'] += [ch(i) if callable(ch) else ch for i in range(len(vs))]; g['sh'] += [shade(V(p)) if callable(shade) else shade for p in vs]; g['w'] += [bone]*len(vs); g['sk'] += [(s.skin, s.rigid)]*len(vs)
    def bead(s, P, N, w, h, ch=TRIM, closed=False, bone=None, sink=.004, shade=1.):
        P = [V(p) for p in P]; N = [V(n).normalized() for n in N]; n = len(P); vs = []; fs = []
        for k in range(n):
            t = (P[(k+1) % n]-P[k-1]) if closed else (P[min(k+1, n-1)]-P[max(k-1, 0)]); t = t.normalized() if t.length > 1e-9 else V((0, 0, 1)); b = N[k].cross(t).normalized(); ww = w[k] if hasattr(w, '__len__') else w
            vs += [P[k]-b*ww/2-N[k]*sink, P[k]-b*ww*.34+N[k]*h, P[k]+b*ww*.34+N[k]*h, P[k]+b*ww/2-N[k]*sink]
        for k in range(n if closed else n-1):
            q = (k+1) % n
            for i in range(3): fs.append((k*4+i, k*4+i+1, q*4+i+1, q*4+i))
        s.add(vs, [f[::-1] for f in fs] if s.inward(vs, fs, N) else fs, ch, shade, bone)
    def inward(s, vs, fs, N):
        """do these faces look away from the outside (N, a normal by strip or one for all)?"""
        q = 0
        for k, f in enumerate(fs): n = (vs[f[1]]-vs[f[0]]).cross(vs[f[2]]-vs[f[0]]); q += n.dot(N[min(len(N)-1, f[0]*len(N)//len(vs))])
        return q < 0
    def outside(s, g, bone):
        """which side of a grid of points is out: away from the skin (or the skull) under it"""
        q = 0
        for j in range(len(g)-1):
            for i in range(len(g[0])-1):
                n = (g[j][i+1]-g[j][i]).cross(g[j+1][i]-g[j][i]); c = (g[j][i]+g[j+1][i+1])/2; o = c-V((0, .006, .085)) if bone else c-s.b.kd.find(c)[0]; q += n.dot(o)
        return q < 0
    def shell(s, fn, nu, nv, ch, th=.007, trim=0, sides='lrtb', closed=False, bone=None, shade=1., out=None, bh=.0035, tch=TRIM, flip=False):
        """a plate fn(u, v); its edge folded inward by th, and a raised border of width trim on the sides named (l r: u ends, t b: v ends)"""
        nu = max(4, round(nu*getattr(s, 'res', 1)))
        U = [i/nu for i in range(nu+1)]; W = [j/nv for j in range(nv+1)]; g = [[V(fn(u, v)) for u in U] for v in W]; flip = s.outside(g, bone) if out is None else out
        def nrm(i, j):
            a = g[j][min(i+1, nu)]-g[j][max(i-1, 0)] if not closed else g[j][(i+1) % nu]-g[j][(i-1) % nu]; b = g[min(j+1, nv)][i]-g[max(j-1, 0)][i]; n = a.cross(b); n = n.normalized() if n.length > 1e-12 else V((0, 0, 1))
            return -n if flip else n
        N = [[nrm(i, j) for i in range(nu+1)] for j in range(nv+1)]; vs = [p for r in g for p in r]; k = nu+1; fs = [((j*k+i, j*k+i+1, (j+1)*k+i+1, (j+1)*k+i) if not flip else (j*k+i, (j+1)*k+i, (j+1)*k+i+1, j*k+i+1)) for j in range(nv) for i in range(nu)]
        s.add(vs, fs, ch, shade, bone)
        for side in ('b', 't') if closed else ('l', 'r', 't', 'b'):
            ij = {'b': [(i, 0) for i in range(k)], 't': [(i, nv) for i in range(k)], 'l': [(0, j) for j in range(nv+1)], 'r': [(nu, j) for j in range(nv+1)]}[side]
            if side == 'b' or side == 'r': pass
            P = [g[j][i] for i, j in ij]; M = [N[j][i] for i, j in ij]
            s.add([p for p in P]+[p-n*th for p, n in zip(P, M)], [(q, q+1, len(P)+q+1, len(P)+q) for q in range(len(P)-1)], tch if trim and side in sides else ch, .55, bone)
            if trim and side in sides:
                inn = {'b': (0, 1), 't': (0, -1), 'l': (1, 0), 'r': (-1, 0)}[side]; Q = []
                for (i, j), p in zip(ij, P): d = g[min(nv, max(0, j+inn[1]))][min(nu, max(0, i+inn[0]))]-p; Q.append(p+(d.normalized() if d.length > 1e-9 else d)*trim*.5)
                s.bead(Q, M, trim, bh, tch, bone=bone, shade=1.05)
        return g, N
    def stone(s, c, n, r, h, up=(0, 0, 1), bone=None, ch=GEM, sides=4, stretch=1.4, setting=True):
        """a cut stone in a raised setting"""
        c, n = V(c), V(n).normalized(); x = V(up).cross(n).normalized(); y = n.cross(x); ring = lambda q, z: [c+(x*cos(2*pi*i/sides)*q+y*sin(2*pi*i/sides)*q*stretch)+n*z for i in range(sides)]
        if setting: a, b, d = ring(r*1.55, -.006), ring(r*1.4, h*.55), ring(r*1.0, h*.45); s.add(a+b+d, [(i, (i+1) % sides, sides+(i+1) % sides, sides+i) for i in range(sides)]+[(sides+i, sides+(i+1) % sides, 2*sides+(i+1) % sides, 2*sides+i) for i in range(sides)], TRIM, 1.1, bone)
        a, b = ring(r, h*.4), ring(r*.55, h*1.1); s.add(a+b, [(i, (i+1) % sides, sides+(i+1) % sides, sides+i) for i in range(sides)]+[tuple(sides+i for i in range(sides))], ch, lambda p: .8+.9*max(0, (p-c).dot(y)/(r*stretch+1e-6)), bone)
    def leaf(s, root, d, n, L, w, th=.004, ch=TRIM, bone=None, curl=0., seg=5, ridge=.35):
        """a tapering blade (a fin, a feather, a wing plate) with a raised midrib"""
        root, d, n = V(root), V(d).normalized(), V(n).normalized(); b = d.cross(n).normalized(); vs = []; fs = []
        for k in range(seg+1):
            t = k/seg; ww = w*(.55+.9*t if t < .4 else .91*(1-((t-.4)/.6)**1.6))+.0008; c = root+d*(L*t)+n*(curl*L*t*t); vs += [c-b*ww, c+n*(th+ww*ridge*.35), c+b*ww, c-n*th]
        for k in range(seg):
            for i in range(4): q = (i+1) % 4; fs.append((k*4+i, k*4+q, k*4+4+q, k*4+4+i))
        vol = sum((vs[f[0]]-root).dot((vs[f[1]]-root).cross(vs[f[2]]-root))+(vs[f[0]]-root).dot((vs[f[2]]-root).cross(vs[f[3]]-root)) for f in fs)
        if vol < 0: fs = [f[::-1] for f in fs]
        s.add(vs, fs, ch, lambda p: .8+.35*min(1, (p-root).length/L), bone)
    def on(s, skin, rigid=False):
        """what follows hangs from the skin moved by these bones; rigid: it moves as one stiff piece, not bent with the skin (a name: with every other piece of that name)"""
        s.skin = skin; s.count = getattr(s, 'count', 0)+1; s.rigid = rigid if isinstance(rigid, str) else s.count if rigid else 0
    def near(s, skin):
        if skin not in s.kds:
            import re; ok = [i for i, d in enumerate(s.b.dom) if re.search(skin, d)]; t = KDTree(len(ok)); [t.insert(s.b.pv[i], i) for i in ok]; t.balance(); s.kds[skin] = t
        return s.kds[skin]
    def ring(s, name, p):
        """plates over a limb: at each step along it, the mean of the skin's weights all round, so a plate turns with the arm or shin under it and keeps its shape"""
        s.rings = getattr(s, 'rings', {})
        if name not in s.rings:
            kind, k = name[:-1], name[-1]; ax, rx, lo, hi, rad = {'cap': (0, 'Upperarm|Clavicle', 'Upperarm', 'Forearm', .10), 'fore': (0, 'Forearm|Hand', 'Forearm', 'Hand', .09), 'calf': (2, 'Calf|Foot|Thigh', 'Calf', 'Foot', .13)}[kind]
            import re; B = s.b.B; a, b = B[f'{k}_{lo}'], B[f'{k}_{hi}']; ids = [i for i, d in enumerate(s.b.dom) if d.startswith(k+'_') and re.search(rx, d)]; P = s.b.P[ids]; T = []
            t_ = (P[:, ax]-a[ax])/(b[ax]-a[ax]); up = (P[:, 2] > a.z-.02) & ~((s.b.W0[ids][:, s.b.names.index(k+'_Clavicle')] > .9) & (abs(P[:, 0]) > .11)) if kind == 'cap' else np.ones(len(ids), bool)   # (not the costume's stiff cape)
            for q in range(25):
                c = -.3+1.5*q/24; g_ = np.exp(-((t_-c)/.075)**2)*up; T.append((g_[:, None]*s.b.W0[ids]).sum(0)/max(1e-6, g_.sum()))
            s.rings[name] = (ax, a[ax], b[ax]-a[ax], np.array(T))
        ax, a, d, T = s.rings[name]; x = min(23.999, max(0, (min((p[ax]-a)/d, .84 if name[:4] == 'fore' else 9)+.3)/1.5*24)); j = int(x); w = T[j]*(1-x+j)+T[j+1]*(x-j)
        if name[:3] == 'cap': c = sm(-.20, .16, (p[ax]-a)/d); w = w*c; w[s.b.names.index(name[-1]+'_Clavicle')] += 1-c   # (all collarbone, in by the neck)
        return {s.b.names[i]: float(w[i]) for i in np.where(w > .02)[0]}
    def finish(s, g):
        """points split where an edge is sharp, dark in the hollows, the weights and the nearest skin point of each"""
        P = g['v']; F = [f for f in g['f'] if len(set((round(P[i].x, 5), round(P[i].y, 5), round(P[i].z, 5)) for i in f)) > 2]; own = BVHTree.FromPolygons(P, F); allb = s.b.tree('all'); hd = s.b.trees['head']
        fn = []
        for f in F: n = V((0, 0, 0)); c = P[f[0]]; [n.__iadd__((P[f[k]]-c).cross(P[f[k+1]]-c)) for k in range(1, len(f)-1)]; fn.append(n.normalized() if n.length > 0 else V((0, 0, 1)))
        at = {}; ids = [at.setdefault((round(p.x, 5), round(p.y, 5), round(p.z, 5), g['ch'][i]), len(at)) for i, p in enumerate(P)]; inc = {}
        for q, f in enumerate(F):
            for i in f: inc.setdefault(ids[i], []).append(q)
        out = {}; V_ = []; tri = []; ca = math.cos(math.radians(g['ang']))
        for q, f in enumerate(F):
            c = []
            for i in f:
                n = V((0, 0, 0)); [n.__iadd__(fn[r]) for r in inc[ids[i]] if fn[r].dot(fn[q]) > ca]; n = n.normalized() if n.length else fn[q]; k = (ids[i], round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if k not in out: out[k] = len(V_); V_.append((i, n))
                c.append(out[k])
            for k in range(1, len(c)-1): tri.append((c[0], c[k], c[k+1]))
        D = [(sqrt(1-((i+.5)/28))*cos(i*2.39996), sqrt(1-((i+.5)/28))*sin(i*2.39996), sqrt((i+.5)/28)) for i in range(28)]; res = []; memo = {}; stiff = {}
        def pull(p, skin, k):
            w = {}
            for _, j, dist in s.near(skin).find_n(p, k):
                for a in np.where(s.b.W[j] > .02)[0]: w[s.b.names[a]] = w.get(s.b.names[a], 0)+s.b.W[j][a]/(dist+.012)
            t = sum(w.values()); return {a: x/t for a, x in w.items()}
        RING = ('capL', 'capR', 'foreL', 'foreR', 'calfL', 'calfR')
        def nape(p, bone):
            """the low back rim of a helm or hood eases onto the neck"""
            k = .95*(1-sm(-.03, .075, p.z)); k *= sm(-.11, -.01, p.y)
            if bone != 'Head' or g['slot'] != 'helm' or k < .02: return {bone: 1.}
            w = {a: x*k for a, x in pull(p, 'Clavicle|Spine|Neck', 24).items()}; w['Head'] = w.get('Head', 0)+1-k; return w
        for k in 'LR': s.held.setdefault('cap'+k, {f'{k}_Clavicle': CAP, f'{k}_UpperarmTwist01': 1-CAP})   # a shoulder cap rides between the collar and the arm
        for i, (skin, rg) in enumerate(g['sk']):
            if rg and not g['w'][i]: stiff.setdefault(rg, []).append(i)
        for rg, ii in stiff.items():
            if rg in s.held: stiff[rg] = s.held[rg]; continue
            tot = {}
            for i in ii[::max(1, len(ii)//60)]:
                for a, x in pull(P[i], g['sk'][i][0], 6).items(): tot[a] = tot.get(a, 0)+x
            stiff[rg] = tot
            if isinstance(rg, str): s.held[rg] = tot
        for i, n in V_:
            p = P[i]; t = n.orthogonal().normalized(); b = n.cross(t); hit = 0
            for x, y, z in D:
                d = t*x+b*y+n*z; o = p+n*.002
                for T in (own, allb, hd):
                    h = T.ray_cast(o, d, .09)
                    if h[0] is not None: hit += 1-h[3]/.09*.7; break
            sh = g['sh'][i]*(1-.62*min(1, hit/28))*(1+.10*noise.noise(p*34)+.07*noise.noise(p*90))
            if i not in memo:
                bone = g['w'][i]; skin, rg = g['sk'][i]; near = s.near(skin).find(p)[1]
                w = nape(p, bone) if bone else s.ring(rg, p) if rg in RING else stiff[rg] if rg else pull(p, skin, 24)
                w = sorted(w.items(), key=lambda q: -q[1])[:3]; tot = sum(q[1] for q in w); memo[i] = (near, [(a, x/tot) for a, x in w])
            res.append((p, n, g['ch'][i], sh, *memo[i]))
        return res, tri
def pins(b, res, tri, out, chest, cape=False):
    """the skin and cloth a piece covers moves as the piece does (no sleeve or collar comes up through a plate): each covered point takes the weights of the plate over it, less and less towards the plate's edge"""
    T = None if cape else BVHTree.FromPolygons([q[0] for q in res], tri); ids = {}; N = {}
    for i, q in enumerate(b.pv): ids.setdefault((round(q.x, 4), round(q.y, 4), round(q.z, 4)), []).append(i)
    key = {i: k for k, v in ids.items() for i in v}
    for t in b.T: n = (b.pv[t[1]]-b.pv[t[0]]).cross(b.pv[t[2]]-b.pv[t[0]]); [N.__setitem__(key[i], N.get(key[i], V((0, 0, 0)))+n) for i in t]
    new = []
    for k, group in ids.items():
        n = N.get(k); i0 = group[0]; row = lambda W: {b.names[a]: float(W[i0][a]) for a in np.where(W[i0] > .01)[0]}; w = old = row(b.W0)
        own = abs(b.W[i0]-b.W0[i0]).max() > .01   # (the cape: a list of its own, the same under every chest piece)
        if cape: w = row(b.W) if own else old
        elif chest and own: continue
        elif not chest and b.dom[i0][:5] == 'Skirt': continue
        elif n is not None and n.length > 1e-12 and T.find_nearest(b.pv[i0], .08)[0] is not None:
            n = n.normalized(); p = b.pv[i0]; h = T.ray_cast(p-n*.010, n, .075)
            if h[0] is None: n = -n; h = T.ray_cast(p-n*.010, n, .052)   # (the underside of a lip looks away from the plate over it)
            if h[0] is not None:
                x = n.orthogonal().normalized(); y = n.cross(x); c = sm(.45, 1., sum(T.ray_cast(p-n*.010+(x*cos(a)+y*sin(a))*q, n, .085)[0] is not None for a in [2*pi*j/6 for j in range(6)] for q in (.010, .020))/12); w = {}
                for j in tri[h[2]]:
                    d = 1/((res[j][0]-h[0]).length+.002)
                    for a, v in res[j][5]: w[a] = w.get(a, 0)+v*d
                t = sum(w.values()); w = {a: w.get(a, 0)/t*c+old.get(a, 0)*(1-c) for a in {*w, *old}}
        if sum(abs(w.get(a, 0)-old.get(a, 0)) for a in {*w, *old}) < .11: continue
        w = sorted(w.items(), key=lambda q: -q[1])[:3]; t = sum(q[1] for q in w); w += [(w[0][0], 0.)]*(3-len(w)); new += [(i, w, t) for i in group]
    for i, w, t in sorted(new, key=lambda q: q[0]): out['pi'].append(i); out['pb'] += [b.names.index(a) for a, _ in w]; out['pw'] += [round(v/t*31)*8 for _, v in w]
def forge(sex, fam=1):
    b = Body(sex); S = Smith(b); b.W0 = b.W.copy()
    for k in 'LR':   # the costume's stiff little cape is all collarbone, out over the arm: under armour its edge gives with the shoulder, as the plates on it do
        a = b.names.index(k+'_Clavicle')
        for i in np.where(b.W0[:, a] > .9)[0]:
            c = sm(.10, .175, abs(b.pv[i].x))
            if c > 0: b.W[i] *= 1-c; [b.W[i].__setitem__(b.names.index(n), b.W[i][b.names.index(n)]+v*c) for n, v in S.ring('cap'+k, b.pv[i]+V(((.035 if k == 'L' else -.035)*c, 0, 0))).items()]
    B = b.B; f = sex == 'f'; X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
    # ---- the body, wrapped
    trunk = Field(b, 'torso', lambda z: V((0, .012 if not f else -.012, z)), X, -Y, -.66, -.135, 48, 26, wide=2, blur=2)
    hips = Field(b, 'torso', lambda z: V((0, .012 if not f else -.012, z)), X, -Y, -.80, -.42, 48, 16, wide=2, blur=2)
    def centre(kind, bones, lo, hi, ax):
        """the middle of a limb, slice by slice, by its own skin"""
        P = np.array([b.P[i] for i in range(len(b.P)) if b.dom[i] in bones]); K = []
        for k in range(9):
            t = lo+(hi-lo)*k/8; q = P[abs(P[:, ax]-t) < abs(hi-lo)/9]; K.append((t, V(((np.quantile(q, .03, 0)+np.quantile(q, .97, 0))/2).tolist()) if len(q) > 8 else None))
        K = [(t, c) for t, c in K if c]
        def at(t): c = V([lin([(x, y[i]) for x, y in (K if K[0][0] < K[-1][0] else K[::-1])], t) for i in range(3)]); c[ax] = t; return c
        return at
    arm = {}; leg = {}; foot = {}
    for s, k in ((1, 'L'), (-1, 'R')):
        up = [f'{k}_Upperarm', f'{k}_UpperarmTwist01', f'{k}_UpperarmTwist02', f'{k}_Clavicle']; fo = [f'{k}_Forearm', f'{k}_ForearmTwist01', f'{k}_ForearmTwist02']
        a0, a1, a2 = B[f'{k}_Upperarm'].x, B[f'{k}_Forearm'].x, B[f'{k}_Hand'].x
        c = centre('u', up, a0+s*.03, a1, 0); ax = lambda t, c=c, a0=a0, s=s: V((a0+s*t, *(c(a0+s*max(t, .03)).yz)))
        arm[k] = Field(b, 'arm'+k, ax, -Y, Z, -.05, .19, 28, 14, far=.2, wide=2, blur=2), s
        c2 = centre('f', fo, a1, a2, 0); arm[k+'f'] = Field(b, 'arm'+k, lambda t, c=c2, a1=a1, a2=a2: c(a1+(a2-a1)*t), -Y, Z, .1, .92, 24, 10, far=.18, wide=1, blur=1), s
        kz, fz = B[f'{k}_Calf'].z, B[f'{k}_Foot'].z; ca = [f'{k}_Calf', f'{k}_CalfTwist01', f'{k}_CalfTwist02', f'{k}_ThighTwist02']; c3 = centre('l', ca, kz+.1, fz+.12, 2)
        leg[k] = Field(b, 'leg'+k, lambda t, c=c3, kz=kz, fz=fz: c(kz+(fz-kz)*t), X*s, -Y, -.2, .86, 28, 16, far=.22, wide=1, blur=2), s
        c4 = centre('t', [f'{k}_Foot', f'{k}_ToeBase'], .02, -.17, 1); foot[k] = Field(b, 'leg'+k, lambda t, c=c4: c(-t), X*s, Z, .03, .15, 20, 8, far=.14, wide=1, blur=1), s
    wrap = lambda F, u0, u1, v0, v1, off: (lambda u, v: F.at(u0+(u1-u0)*u, (v0(u) if callable(v0) else v0)+((v1(u) if callable(v1) else v1)-(v0(u) if callable(v0) else v0))*v, off(u, v) if callable(off) else off))
    # the neck and shoulders seen from above: how high the collar lies at a bearing and a distance
    allt = b.tree('trunk')
    def top(a, q): h = allt.ray_cast(V((sin(a)*q, .01-cos(a)*q, .2)), V((0, 0, -1)), .6); return h[0].z if h[0] is not None else None
    RQ = [.085+.012*i for i in range(16)]; HM = np.array([[top(2*pi*i/40, q) if top(2*pi*i/40, q) is not None else np.nan for i in range(40)] for q in RQ])
    for j in range(len(RQ)):
        for i in range(40):
            if np.isnan(HM[j, i]): HM[j, i] = HM[j-1, i]-.02 if j else -.05
    for _ in range(2): HM = np.maximum.reduce([HM, np.roll(HM, 1, 1), np.roll(HM, -1, 1)])
    for _ in range(4): HM = (HM*2+np.roll(HM, 1, 1)+np.roll(HM, -1, 1)+np.vstack([HM[:1], HM[:-1]])+np.vstack([HM[1:], HM[-1:]]))/6
    def lay(a, q, off):
        x = (a/(2*pi) % 1)*40; y = min(len(RQ)-1.001, max(0, (q-RQ[0])/.012)); i, j = int(x) % 40, int(y); u, v = x-int(x), y-j; k = (i+1) % 40
        return V((sin(a)*q, .01-cos(a)*q, (HM[j, i]*(1-u)+HM[j, k]*u)*(1-v)+(HM[j+1, i]*(1-u)+HM[j+1, k]*u)*v+off))
    def mantle(q0, q1, ch, off=.012, trim=.012, lift=.0, nv=5, gap=0, a0=0, dip=None):
        S.on('Clavicle|Spine|Neck'); fn = lambda u, v: (lambda a: lay(a, q0+((q1(a) if callable(q1) else q1)-q0)*v, off+lift*v-(dip(a)*v*v if dip else 0)))(-pi+gap+(2*pi-2*gap)*u+a0+pi*0)
        return S.shell(fn, 40, nv, ch, trim=trim, sides='tb' if not gap else 'lrtb', closed=not gap, flip=True)
    # ================================================================ shoulders and arms
    def pauldron(k, t0, t1, h0, h1, ch, off=.012, flare=.010, trim=.010, fr=.23, bk=.23, rise=0.):
        S.on('Upperarm|Clavicle', 'cap'+k); F, s = arm[k]; fn = lambda u, v: (lambda uu, t: F.at(uu, t, off+flare*v**2+rise*(1-v)*ga(uu, .12)))((-bk+(fr+bk)*u)*(1-.10*(1-v)), t0+(t1-t0)*v+(.018*(1-v))*abs(2*u-1)**2)
        return S.shell(fn, 12, 4, ch, trim=trim, sides='tlr', flip=s > 0)
    def bracer(k, ch, plate=True, a=.30, z=.86):
        S.on('Forearm', 'fore'+k)
        F, s = arm[k+'f']; S.shell(lambda u, v: F.at(-.5+u, a+(z-a)*v, .009+.004*v), 18, 5, HIDE if plate else ch, closed=True, flip=s < 0, trim=.010, sides='tb', tch=TRIM if not plate else HIDE)
        if plate: S.shell(lambda u, v: F.at((-.19+.38*u)*(1-.35*v**2), a+.02+(z-a-.05)*v, .017+.003*(1-abs(2*u-1))), 8, 6, ch, trim=.008, flip=s < 0)
    # ---- the Warrior: breast and back, lames, two shoulders
    def cuirass(ch, lo=-.425, hi=-.145, keel=.012, off=.013, trim=.013, fr=.225, seam=True):
        S.on('Pelvis|Hip|Waist|Spine|Thigh')
        for c, half, kl in ((0, fr, keel), (.5, .5-fr-.035, .004)):
            fn = wrap(trunk, c-half, c+half, lambda u, c=c: lo-(.030 if c == 0 else .012)*ga(2*u-1, .5), lambda u, c=c: hi-.030*(1-abs(2*u-1))**1.0*(c == 0)-.004, lambda u, v, kl=kl: off+kl*ga(2*u-1, .22)*sin(pi*min(1, .25+.7*v))); S.shell(fn, 22, 9, ch, trim=trim)
        for sg in (1, -1):
            for z in (-.215, -.33): S.bead([trunk.at(sg*u, z, .010) for u in (fr-.03, fr, fr+.018, fr+.035, fr+.065)], [trunk.dir(sg*u) for u in (fr-.03, fr, fr+.018, fr+.035, fr+.065)], .022, .004, HIDE)
    def lames(ch, n, z0=-.405, dz=.052, trim=.009, fr=.5):
        S.on('Pelvis|Hip|Waist|Spine|Thigh')
        for k in range(n): a = z0-dz*k; S.shell(lambda u, v, a=a, k=k: hips.at(-.5+u, a-(dz+.012)*v-(.012*ga((u-.5)*2, .25)), 0.006+.004*k+.004*v), 40, 2, ch, closed=True, trim=trim, sides='t', flip=True)
    def tasset(c, half, z0, z1, ch, off=.013, trim=.010): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v: hips.at(c+half*(2*u-1)*(1-.30*v**3), z0+(z1-z0)*v*(1-.16*(2*u-1)**2), off+.004*v+.005*(1-(2*u-1)**2)), 8, 6, ch, trim=trim, sides='lrt', flip=True)
    def buckle(z=-.47, off=.03, r=.017): S.on('Pelvis|Hip|Waist|Spine', True); S.stone(hips.at(0, z, off), -Y, r, .012, sides=8, stretch=1.0, ch=TRIM)
    def belt(z=-.445, w=.030, off=.014, F=hips, ch=HIDE): S.on('Pelvis|Hip|Waist|Spine'); S.bead([F.at(i/40, z, off) for i in range(40)], [F.dir(i/40) for i in range(40)], w, .006, ch, closed=True)
    W, A, R, M = ('warrior',), ('archer',), ('rogue',), ('mage',)
    # ================================================================ boots
    def greave(k, ch, hi=.02, lo=.80, half=.27, off=.010, trim=.011):
        S.on('Calf', 'calf'+k); F, s = leg[k]; S.shell(lambda u, v: F.at((-half+2*half*u)*(1-.22*v**1.5), hi+(lo-hi)*v-(.055*(1-abs(2*u-1))*(1-v)), off+.012*ga((u-.5)*2, .16)*sin(pi*min(1, .15+v))+.008*(1-v)**4), 12, 9, ch, trim=trim, flip=s < 0)
    def cuff(k, v, w, ch, off=.008): S.on('Calf', 'calf'+k); F, s = leg[k]; S.bead([F.at(i/28, v, off) for i in range(28)], [F.dir(i/28) for i in range(28)], w, .005, ch, closed=True)
    def cop(k, ch, r=.052):
        S.on('Calf|Thigh', True)
        F, s = leg[k]; c = F.at(0, -.03, -.016); n = -Y
        S.shell(lambda u, v: c+V((cos(2*pi*u)*sin(v*1.35)*r*1.0, -cos(v*1.35)*r*.85+.012, sin(2*pi*u)*sin(v*1.35)*r*1.25)), 12, 4, ch, closed=True, trim=.008, sides='t', flip=True); S.stone(c+V((0, -r*.85+.012, 0)), n, .010, .008, sides=4)
    def toe(k, ch):
        S.on('Foot|Toe')
        F, s = foot[k]
        for t0, t1, o in ((.040, .080, .013), (.070, .112, .010), (.102, .146, .007)): S.shell(lambda u, v: F.at(-.24+.48*u, t0+(t1-t0)*v, o+.002*v), 8, 2, ch, trim=.006, sides='t', flip=s > 0)
    # ================================================================ heads (0 the jaw's hinge; brow .13, crown .20)
    C = V((0, .006, .085)); hx, hy, hz = .121, .137, .132
    def dome(a, e, k=1., off=0.): """bearing a (0 front), elevation e"""; return C+V((sin(a)*cos(e)*(hx*k+off), -cos(a)*cos(e)*(hy*k+off), sin(e)*(hz*k+off)))
    H = 'Head'
    def ringband(e, w, h, ch, off=.004, n=40, a0=-pi, a1=pi, tilt=None): 
        P = [dome(a0+(a1-a0)*i/n, e(a0+(a1-a0)*i/n) if callable(e) else e, 1, off) for i in range(n if a1-a0 > 6.2 else n+1)]; S.bead(P, [(p-C) for p in P], w, h, ch, closed=a1-a0 > 6.2, bone=H)
    # ---- more shapes, for the later families
    def tabard(half, z1, ch, back=True, off=.022, trim=.012, point=.05, z0=-.46):
        for c in ((0, .5) if back else (0,)): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, c=c: hips.at(c+half*(2*u-1)*(1+.12*v), z0+(z1-z0)*v-point*(1-abs(2*u-1))*v**2, off+.004*sin(v*7)+.004*sin(u*9)*v), 8, 12, ch, trim=trim, sides='lrt')
    def lappets(n, q0, q1, w, ch, off=.016, a0=0, drop=.0, trim=.006, skip=.0):
        """pointed tongues laid out round the shoulders"""
        S.on('Clavicle|Spine|Neck')
        for k in range(n):
            a = a0+2*pi*(k+.5)/n
            if abs((a+pi) % (2*pi)-pi) < skip: continue
            S.shell(lambda u, v, a=a: lay(a+w*(2*u-1)*(1-v**2.2)+.0, q0+(q1-q0)*v*(1+.12*abs(sin(a))), off+.006*sin(pi*v)-drop*v*v), 4, 5, ch, trim=trim, sides='lrt')
    def collar(h, ch, gap=.9, q=.108, flare=.035, trim=.009): S.on('Spine|Neck|Clavicle'); S.shell(lambda u, v: (lambda a: lay(a, q, .004)+V((sin(a)*flare*v, -cos(a)*flare*v, h*v*(.45+.55*sm(.5, 2.6, abs(a))))))((-pi+gap)*-1+(2*pi-2*gap)*u if False else gap+(2*pi-2*gap)*u), 26, 4, ch, trim=trim, sides='lrt')
    def feathers(k, n, L, ch, t=.02, spread=.16, out=.75, w=.016, rows=1, back=0.):
        """a folded wing of blades lapped down a shoulder"""
        F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k)
        for j in range(rows):
            for i in range(n): q = (-1+2*(i+.5*(j % 2))/(n-1))*spread; S.leaf(F.at(q, t+.030*j, .016-.003*j), F.dir(q)*(.30-.12*j)+X*s*out+Y*back+V((0, 0, .05)), F.dir(q), L*(1-.30*abs(q)/spread)*(1-.1*j), w, ch=ch, curl=-.10, seg=3 if rows > 1 else 4)
    def horn(P, r0, ch, bone=None, n=7, m=12, shade=1.):
        """a tapering round horn or tine along a curve"""
        P = [V(p) for p in P]; Q = []; vs = []; fs = []
        for k in range(m+1):
            x = k/m*(len(P)-1); i = min(len(P)-2, int(x)); t = x-i; a, b, c, d = P[max(0, i-1)], P[i], P[i+1], P[min(len(P)-1, i+2)]; Q.append((b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3)*.5)
        ref = V((0, 0, 1)) if abs((Q[1]-Q[0]).normalized().z) < .8 else V((1, 0, 0))
        for k, q in enumerate(Q): t = (Q[min(m, k+1)]-Q[max(0, k-1)]).normalized(); x = t.cross(ref).normalized(); y = t.cross(x); rr = r0*(1-(k/m)**1.4)+.0012; rr *= 1+.07*(k % 2); vs += [q+x*cos(2*pi*i/n)*rr+y*sin(2*pi*i/n)*rr for i in range(n)]
        fs = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(m) for i in range(n)]
        if sum((vs[f[1]]-vs[f[0]]).cross(vs[f[2]]-vs[f[0]]).dot(vs[f[0]]-Q[f[0]//n]) for f in fs) < 0: fs = [f[::-1] for f in fs]
        S.add(vs, fs, ch, lambda p: shade, bone)
    def bell(k, ch, flare=.045, a=.35, trim=.010): F, s = arm[k+'f']; S.on('Forearm', 'fore'+k); S.shell(lambda u, v: F.at(-.5+u, a+(.93-a)*v, .008+flare*v**2*(.35+.65*sm(-.2, 1, -cos(2*pi*(u-.5))))), 22, 6, ch, closed=True, trim=trim, sides='tb')
    def visor(ch): S.shell(lambda u, v: C+V(((2*u-1)*(hx*.72-.010*v), -hy*(1.0-.30*(2*u-1)**2)-.004, .040-.085*v-.018*(1-abs(2*u-1))*v)), 10, 5, ch, bone='Head', trim=.007, sides='lrtb')
    if fam == 1:
        S.group('chest', W); cuirass(PLATE); lames(PLATE, 2); mantle(.098, .150, PLATE, trim=.011, lift=.004)
        for k in 'LR': pauldron(k, .022, .100, 0, 0, PLATE, off=.017, rise=.006); pauldron(k, .070, .125, 0, 0, PLATE, off=.009, flare=.007, fr=.21, bk=.21); bracer(k, PLATE)
        belt(-.425, .026, .018); S.on('Spine', True); S.stone(trunk.at(0, -.215, .024), trunk.dir(0), .017, .012)
        S.group('chest', W, 1)
        for s in (1, -1): tasset(s*.225, .078, -.485, -.635, PLATE)
        for k in 'LR': pauldron(k, .112, .160, 0, 0, PLATE, off=.007, flare=.005, fr=.19, bk=.19, trim=.008)
        S.group('chest', W, 2)
        for k in 'LR':
            S.on('Upperarm|Clavicle', 'cap'+k); F, s = arm[k]
            for q, L in ((-.075, .062), (.0, .078), (.075, .062)): S.leaf(F.at(q, .015, .018), F.dir(q)*.8-X*s*.55, F.dir(q+.25), L, .013, ch=TRIM)
        # ---- the Archer: a laced leather jerkin, one plated shoulder on the bow arm, a strap across
        S.group('chest', A); cuirass(HIDE, lo=-.52 if not f else -.47, keel=.004, off=.009, trim=.010, fr=.23)
        S.on('Pelvis|Hip|Waist|Spine')
        for k in range(6): z = -.20-.045*k; S.bead([trunk.at(u, z+(.018 if u > 0 else -.018)*1, .014) for u in (-.055, 0, .055)], [trunk.dir(u) for u in (-.055, 0, .055)], .006, .003, TRIM); S.bead([trunk.at(u, z-(.018 if u > 0 else -.018)*1, .0145) for u in (-.055, 0, .055)], [trunk.dir(u) for u in (-.055, 0, .055)], .006, .003, TRIM)
        st = [trunk.at(.20-.40*k/16 if False else (.17-.36*k/16), -.155-.27*k/16, .019) for k in range(17)]; S.bead(st, [trunk.dir(.17-.36*k/16) for k in range(17)], .030, .005, CLOTH)
        mantle(.098, lambda a: .150, HIDE, trim=.010); belt(-.445, .030, .016); buckle(-.445, .024)
        pauldron('L', .022, .102, 0, 0, PLATE, off=.017, rise=.006); pauldron('L', .075, .130, 0, 0, PLATE, off=.009, flare=.006, fr=.21, bk=.21); pauldron('R', .022, .080, 0, 0, HIDE, off=.012, flare=.005)
        bracer('L', PLATE); bracer('R', HIDE, plate=False, a=.3)
        S.group('chest', A, 1); pauldron('L', .118, .172, 0, 0, PLATE, off=.007, flare=.005, fr=.19, bk=.19, trim=.008); S.on('Spine|Waist', True); S.stone(trunk.at(-.02, -.30, .026), trunk.dir(-.02), .013, .010, sides=6, stretch=1)
        for s in (1, -1): tasset(s*.19, .075, -.47, -.60, HIDE)
        S.group('chest', A, 2); S.on('Upperarm|Clavicle', 'capL'); F, s = arm['L']
        for q, L in ((-.10, .070), (-.035, .088), (.035, .088), (.10, .070)): S.leaf(F.at(q, .012, .018), F.dir(q)*.55-X*s*.85, F.dir(q+.25), L, .012, ch=TRIM)
        # ---- the Rogue: dark leather in lapped bands, two crossed belts, light caps on the shoulders
        S.group('chest', R); cuirass(HIDE, lo=-.43, keel=.003, off=.008, trim=.009, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
        for k in range(3):
            z = -.215-.065*k; S.shell(lambda u, v, z=z, k=k: trunk.at((-.20+.40*u)*(1-.12*k), z-.052*v-.020*(1-abs(2*u-1)), .013+.004*v), 16, 2, HIDE, trim=.008, sides='t', flip=True, shade=.86, tch=PLATE)
        for sg, off in ((1, .021), (-1, .024)): S.bead([hips.at(i/40, -.47+sg*.030*sin(2*pi*i/40), off-.004) for i in range(40)], [hips.dir(i/40) for i in range(40)], .024, .005, HIDE, closed=True, shade=1.15)
        buckle(-.47, .030, .014); mantle(.098, .138, CLOTH, trim=.009)
        for k in 'LR': pauldron(k, .022, .090, 0, 0, HIDE, off=.013, flare=.006, trim=.009); pauldron(k, .070, .130, 0, 0, HIDE, off=.007, flare=.006, trim=.008, fr=.20, bk=.20); bracer(k, PLATE)
        S.group('chest', R, 1); S.on('Pelvis|Hip|Waist|Thigh')
        for s in (1, -1): S.leaf(hips.at(s*.20, -.50, .020), V((s*.12, -.05, -1)), hips.dir(s*.20), .13, .022, ch=PLATE); S.leaf(hips.at(s*.145, -.50, .024), V((s*.05, -.1, -1)), hips.dir(s*.145), .105, .019, ch=PLATE)
        S.group('chest', R, 2)
        for k in 'LR':
            S.on('Upperarm|Clavicle', 'cap'+k); F, s = arm[k]
            for q in (-.09, .0, .09): S.leaf(F.at(q, .045, .016), F.dir(q)*.75+X*s*.65, F.dir(q+.25), .050, .010, ch=PLATE)
        # ---- the Mage: a cloth mantle with a deep hem, a bodice, two bands of the stole
        S.group('chest', M); big = lambda a: .175+.030*abs(sin(a))**1.5
        mantle(.095, big, CLOTH, off=.014, trim=.014, lift=.003, nv=7, gap=.10); S.on('Pelvis|Hip|Waist|Spine'); S.shell(lambda u, v: trunk.at(-.5+u, -.43+(.115-.03*ga((u-.5)*2, .2))*v, .011), 40, 4, CLOTH, closed=True, trim=.010, sides='tb')
        for s in (1, -1): S.shell(lambda u, v, s=s: (trunk if v < .62 else hips).at(s*(.028+.075*u), -.165-.47*v-.022*(1-abs(2*u-1))*(v > .99), .017+.004*v), 4, 14, CLOTH, trim=.009, flip=s > 0, sides='lrt')
        S.on('Spine|Clavicle|Neck', True); S.stone(lay(0, .150, .026)+V((0, -.022, -.030)), (0, -1, .25), .020, .014)
        for k in 'LR': pauldron(k, .010, .105, 0, 0, CLOTH, off=.013, flare=.010, trim=.010, fr=.24, bk=.24); bracer(k, CLOTH, plate=False, a=.35)
        S.group('chest', M, 1); belt(-.425, .024, .020, ch=TRIM); buckle(-.425, .026, .018)
        for k in 'LR': pauldron(k, .010, .062, 0, 0, PLATE, off=.022, flare=.004, trim=.009, fr=.19, bk=.19)
        S.group('chest', M, 2); S.on('Clavicle|Spine|Neck')
        for s in (1, -1):
            for a, L in ((.55, .055), (.95, .065), (1.35, .055)): p = lay(s*a, .118, .023); S.leaf(p, lay(s*a, .178, .025)-p, V((s*sin(a)*.5, -cos(a)*.5, 1)), L, .012, ch=TRIM)
        S.group('boots', W)
        for k in 'LR': greave(k, PLATE); cuff(k, .02, .024, HIDE); cuff(k, .45, .020, HIDE); cuff(k, .72, .018, HIDE); cop(k, PLATE); toe(k, PLATE)
        S.group('boots', W, 1)
        for k in 'LR':
            S.on('Calf|Thigh', True); F, s = leg[k]
            for q in (-1, 1): S.leaf(F.at(q*.13, -.045, .016), F.dir(q*.25)*.9+Z*.55+Y*.4, F.dir(q*.13), .062, .015, ch=TRIM)
        L_ = ('archer', 'rogue', 'mage'); S.group('boots', L_)
        for k in 'LR': S.on('Calf|Thigh', 'calf'+k); F, s = leg[k]; S.shell(lambda u, v, F=F: F.at(-.5+u, -.035+.80*v+(.035*cos(2*pi*(u-.5))*(1-v)**3)*-1, .007+.012*(1-v)**5), 24, 9, HIDE, closed=True, trim=.013, sides='b', flip=s < 0); greave(k, PLATE, hi=.13, lo=.70, half=.15, off=.015, trim=.008); cuff(k, .30, .016, HIDE, .012); cuff(k, .56, .016, HIDE, .012)
        S.group('boots', L_, 1)
        for k in 'LR': toe(k, HIDE); S.on('Calf|Thigh', True); F, s = leg[k]; S.stone(F.at(0, .035, .022), F.dir(0), .011, .009)
        for c in (W, L_):
            S.group('boots', c, 2)
            for k in 'LR':
                S.on('Calf', 'calf'+k); F, s = leg[k]
                for h, L in ((.10, .066), (.19, .054)): S.leaf(F.at(.25, h, .010), F.dir(.27)*.75+Z*.75+Y*.25, F.dir(.02), L, .013, ch=TRIM)
        # Warrior: an open helm, brow band, cheeks, a ridge from brow to nape
        S.group('helm', W); rim = lambda a: lin([(0, .30), (.55, .26), (.95, -.02), (1.3, -.30), (2.0, -.50), (pi, -.58)], abs(a))
        S.shell(lambda u, v: dome(-pi+2*pi*u, rim(-pi+2*pi*u)+(pi/2-.02-rim(-pi+2*pi*u))*v, 1, .006*ga(1-v, .12)), 40, 10, PLATE, closed=True, bone=H, trim=.013, sides='b')
        P = [dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .006) for e in [.34+(pi-.34+.48)*i/18 for i in range(19)]]; S.bead(P, [(p-C) for p in P], [.022+.006*sin(pi*i/18) for i in range(19)], .013, TRIM, bone=H)
        for s in (1, -1): S.shell(lambda u, v, s=s: C+V((s*(hx-.001-.024*v**1.6), -hy*(.18+.50*u*(1-.15*v)),   .012-.078*v)), 5, 6, PLATE, bone=H, trim=.009, sides='lrt', flip=s > 0)
        S.shell(lambda u, v: dome(pi-.95+1.9*u, -.50-.15*v, 1.0, .004+.020*v), 14, 3, PLATE, bone=H, trim=.009, sides='tlr', flip=False)
        S.stone(dome(0, .36, 1, .010), V((0, -1, .35)), .014, .012, bone=H)
        S.group('helm', W, 1)
        for s in (1, -1):
            for k, (L, d) in enumerate(((.085, .10), (.068, -.35))): S.leaf(dome(s*1.35, .10-.16*k, 1, .004), V((s*.35, .75, .75+d)), V((s, 0, 0)), L, .017, ch=TRIM, bone=H, curl=.12)
        S.group('helm', W, 2)
        for k in range(12): e = .62+.19*k; q = dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .012); n = (q-C).normalized(); S.leaf(q, n*.62+V((0, .80, .12)), X, .082-.0035*abs(k-4), .030, ch=CLOTH, bone=H, curl=0., th=.010)
        # Archer: a leather cap with a long peak, the sides turned up, a feather
        S.group('helm', A); rm = lambda a: lin([(0, .40), (.9, .20), (1.6, -.08), (pi, -.34)], abs(a))
        S.shell(lambda u, v: (lambda q: V((q.x, q.y+.020*sm(.12, .22, q.z), q.z-.022*sm(.12, .23, q.z)+.012*ga(q.x, .035)*sm(.12, .2, q.z))))(dome(-pi+2*pi*u, rm(-pi+2*pi*u)+(pi/2-.02-rm(-pi+2*pi*u))*v, 1, .004+.016*v*(1-v))), 40, 9, HIDE, closed=True, bone=H)
        P = [(lambda q: V((q.x, q.y+.020*sm(.12, .22, q.z), q.z-.022*sm(.12, .23, q.z)+.012*sm(.12, .2, q.z))))(dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .007)) for e in [.55+(pi-.55-.15)*i/14 for i in range(15)]]; S.bead(P, [(p-C) for p in P], .012, .006, HIDE, bone=H, shade=.8)
        def brim(a, v): out = lin([(0, .078), (.5, .055), (1.1, .030), (1.7, .026), (pi, .040)], abs(a)); up = lin([(0, .08), (.6, .25), (1.3, 1.15), (2.2, 1.0), (pi, .55)], abs(a)); p = dome(a, rm(a), 1, .003); d = V((sin(a), -cos(a), 0)); return p+d*out*v*cos(up)+Z*(out*v*sin(up)+.008*v*v)
        S.shell(lambda u, v: brim(-pi+2*pi*u, v), 40, 3, HIDE, closed=True, bone=H, trim=.008, sides='t', shade=.88, flip=True); ringband(lambda a: rm(a)+.09, .018, .004, CLOTH, off=.006)
        S.leaf(dome(-1.75, .25, 1, .012), V((-.25, .80, .62)), V((-1, 0, .1)), .20, .021, ch=TRIM, bone=H, curl=-.06, seg=8)
        S.group('helm', A, 1); S.stone(dome(-1.62, .20, 1, .016), V((-1, 0, .1)), .013, .010, bone=H, sides=6, stretch=1); S.leaf(dome(-1.85, .18, 1, .012), V((-.35, .90, .36)), V((-1, 0, .1)), .155, .018, ch=CLOTH, bone=H, curl=-.05, seg=7)
        S.group('helm', A, 2)
        for a, L in ((0, .075), (.32, .055), (-.32, .055)): S.leaf(dome(a, .37, 1, .008), V((sin(a)*.6, -.15, 1)), V((sin(a), -cos(a), .2)), L, .014, ch=PLATE, bone=H)
        # Rogue: a deep hood, a steel brow
        S.group('helm', R); rh = lambda v: 1+.05*sin(pi*v)
        def hood(u, v):
            a = (2*u-1)*lin([(0, 2.05), (.3, 2.20), (.56, 2.30), (.70, 2.62), (.79, pi)], v); e = -.95+(pi/2+.95)*v; w = pi+a; p = dome(w, e, 1, .008+.010*sin(pi*v)); back = max(0, -cos(w))*(1-sm(.80, 1, v)**2) ; p.y += .060*ga(v-.74, .16)*back**2+.007*sin(a*5)*back*ga(v-.35, .3); p.z += .012*ga(v-.95, .2); 
            if v < .25: p.x *= 1+.22*(1-v/.25); p.y += .02*(1-v/.25)*back
            return p
        S.shell(hood, 32, 12, CLOTH, bone=H, trim=.013, sides='lr', shade=lambda p: 1-.12*ga(p.x, .02)*(p.y > .05))
        P = [hood(.5, v)+V((0, .001, .001)) for v in [.12+.84*i/14 for i in range(15)]]; S.bead(P, [(p-C) for p in P], .010, .004, HIDE, bone=H)
        ringband(.33, .030, .006, PLATE, off=.001, n=14, a0=-.98, a1=.98); S.stone(dome(0, .33, 1, .008), V((0, -1, .3)), .012, .011, bone=H)
        S.group('helm', R, 1)
        for s in (1, -1): S.shell(lambda u, v, s=s: C+V((s*(hx-.004-.020*v), -hy*(.30+.42*u), -.006-.052*v*(1-.35*(1-u)))), 5, 4, PLATE, bone=H, trim=.007, sides='lrt', flip=s > 0)
        S.group('helm', R, 2)
        for s in (1, -1): S.leaf(dome(s*.62, .36, 1, .006), V((s*.55, .35, .85)), V((s*.6, -.6, 0)), .070, .013, ch=PLATE, bone=H); S.leaf(dome(s*.36, .38, 1, .006), V((s*.25, .1, 1)), V((s*.3, -1, 0)), .052, .011, ch=PLATE, bone=H)
        # Mage: a wide hat, its point bent back
        S.group('helm', M); be = .20
        def cone(a, v): r = (1-v)**.80*(1-.10*sin(pi*v)); top_ = V((.010+.030*v**3, .02+.150*v**2.3, .075+.265*v-.030*v**4)); k = 1+.035*sin(a*3+v*9)*v; return V((0, .010, .047+.018*cos(a)*(1-v)))+top_+V((sin(a)*.128*r*k, -cos(a)*.142*r*k, 0))
        S.shell(lambda u, v: cone(-pi+2*pi*u, v*.985), 32, 14, CLOTH, closed=True, bone=H, shade=lambda p: 1-.10*sin(p.z*70))
        def hb(a, v): r = 1+(.78+.05*sin(2*a+.6))*v; return V((sin(a)*.126*r, .010-cos(a)*(.140*r-.018*v*(cos(a) > 0)*cos(a)), .124+.018*cos(a)+.006*sin(3*a)*v+v*v*(.022*cos(a)-.014)+.018*v**3*sin(a)**2))
        S.shell(lambda u, v: hb(-pi+2*pi*u, v), 44, 4, CLOTH, closed=True, bone=H, trim=.012, sides='t', shade=.92, flip=True)
        P = [cone(2*pi*i/36, .085)+V((sin(2*pi*i/36), -cos(2*pi*i/36), 0))*.003 for i in range(36)]; S.bead(P, [V((sin(2*pi*i/36), -cos(2*pi*i/36), .2)) for i in range(36)], .028, .005, HIDE, closed=True, bone=H); S.stone(cone(0, .085)+V((0, -.010, 0)), V((0, -1, .2)), .016, .012, bone=H, sides=6, stretch=1.1)
        S.group('helm', M, 1); t = cone(0, .985); t = V((.040, .172, .345)); S.stone(cone(1.0, .32)+V((0, 0, 0)), V((sin(1.0), -cos(1.0), .35)), .010, .007, bone=H, setting=False, ch=TRIM); S.stone(cone(-1.2, .42), V((sin(-1.2), -cos(-1.2), .35)), .009, .007, bone=H, setting=False, ch=TRIM); S.stone(cone(2.4, .30), V((sin(2.4), -cos(2.4), .35)), .010, .007, bone=H, setting=False, ch=TRIM)
        S.leaf(cone(.9, .10)+V((.004, 0, 0)), V((.55, .30, .80)), V((.8, -.5, 0)), .125, .016, ch=TRIM, bone=H, curl=.08, seg=6)
        S.group('helm', M, 2); P = [cone(2*pi*i/30, .52)+V((sin(2*pi*i/30), -cos(2*pi*i/30), 0))*.002 for i in range(30)]; S.bead(P, [V((sin(2*pi*i/30), -cos(2*pi*i/30), .4)) for i in range(30)], .014, .004, TRIM, closed=True, bone=H)
        for a, L in ((0, .070), (.42, .052), (-.42, .052)): S.leaf(cone(a, .12)+V((sin(a), -cos(a), 0))*.012, V((sin(a)*.5, -.2, 1)), V((sin(a), -cos(a), .2)), L, .013, ch=TRIM, bone=H)
    if fam > 2: S.res = .82   # (busier suits, a little coarser round, to stay as light as the first)
    if fam > 1: DESIGNS[fam](type('Forge', (), locals()))
    # ---- pack
    names = b.names; out = dict(pos=[], ch=[], sh=[], bi=[], bw=[], near=[], tri=[], pi=[], pb=[], pw=[]); groups = []; tuck = {}
    pins(b, None, None, out, True, cape=True); groups.append(dict(slot='chest', cls=['warrior', 'archer', 'rogue', 'mage'] if fam < 5 else ['whalesinger', 'soulstitcher', 'dawnwing'], lv=0, v=[0, 0], t=[0, 0], p=[0, len(out['pi'])]))
    for g in S.G:
        res, tri = S.finish(g); v0 = len(out['ch']); t0 = len(out['tri'])
        for p, n, ch, sh, near, w in res:
            out['pos'] += [round(-p.x*16000), round(p.z*16000), round(-p.y*16000)]; out['ch'].append(ch); out['sh'].append(max(0, min(255, round(sh*160)))); w = w+[(names[0], 0)]*(3-len(w)); ws = [round(x*255) for _, x in w]; ws[0] += 255-sum(ws); out['bi'] += [names.index(a) for a, _ in w]; out['bw'] += ws; out['near'].append(near)
        for t in tri: out['tri'] += [t[0], t[1], t[2]]
        p0 = len(out['pi']); g['slot'] != 'helm' and g['lv'] == 0 and pins(b, res, tri, out, g['slot'] == 'chest')
        groups.append(dict(slot=g['slot'], cls=list(g['cls']), lv=g['lv'], v=[v0, len(res)], t=[t0, len(tri)*3], p=[p0, len(out['pi'])-p0])); print(sex, g['slot'], g['cls'], g['lv'], len(res), 'points', len(tri), 'triangles', flush=True)
        if g['slot'] == 'helm' and g['lv'] == 0:    # how far out from the skull each bearing is covered, so hair under it can be tucked in
            T = BVHTree.FromPolygons(g['v'], g['f']); O = V((0, .006, .085)); grid = []
            for j in range(13):
                e = -pi/2+pi*j/12
                for i in range(32): a = 2*pi*i/32; h = T.ray_cast(O, V((sin(a)*cos(e), -cos(a)*cos(e), sin(e))), .5); d = h[3] if h[0] is not None else 0; d = d or (.118+.012*abs(cos(a)) if (g['cls'][0] == 'rogue' or fam == 4 and g['cls'][0] == 'archer') and e > (.4 if fam < 4 else .1) else 0); grid.append(round(d*1000))   # (a fringe is held down under the hood's brow band too)
            tuck[g['cls'][0]] = grid
    return out, groups, names, tuck
def warden(g):
    """family 2, "Runewarden" (tiers 70, 90, 100): pointed, longer, marked with bright runes; hair free under circlets for two"""
    S, W, A, R, M, X, Y, Z, C, trunk, hips, arm, leg, dome, lay = g.S, g.W, g.A, g.R, g.M, g.X, g.Y, g.Z, g.C, g.trunk, g.hips, g.arm, g.leg, g.dome, g.lay; H = 'Head'; L_ = ('archer', 'rogue', 'mage')
    def rune(F, u, z, w, h, off, ch=GEM):       # a mark cut in the plate and lit: a stave with two arms
        S.bead([F.at(u, z+h*t, off) for t in (-.5, 0, .5)], [F.dir(u)]*3, .006, .003, ch); [S.bead([F.at(u, z+h*.12*q, off), F.at(u+w*sg, z+h*(.12*q+.20), off)], [F.dir(u)]*2, .005, .003, ch) for sg in (1, -1) for q in (-1, 1.6)]
    # ---- Warrior: a knight in long lames, a cloth tabard, a barred helm with swept wings
    S.group('chest', W); g.cuirass(PLATE, keel=.020, off=.014, trim=.012); g.lames(PLATE, 1); g.mantle(.098, .152, PLATE, trim=.012, lift=.006); g.collar(.050, PLATE, gap=1.15); g.tabard(.075, -.74, CLOTH, point=.07); g.belt(-.430, .034, .024); g.buckle(-.430, .036, .020)
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Spine'); S.bead([trunk.at(sg*u, z, .020+.014*ga(2*u/.45, .3)) for u, z in ((.01, -.36), (.06, -.27), (.12, -.215), (.17, -.19))], [trunk.dir(sg*u) for u in (.01, .06, .12, .17)], .012, .004)
    for k in 'LR': g.pauldron(k, .022, .108, 0, 0, PLATE, off=.018, rise=.020, trim=.012); g.pauldron(k, .078, .140, 0, 0, PLATE, off=.011, flare=.009, fr=.22, bk=.22); g.pauldron(k, .118, .178, 0, 0, PLATE, off=.008, flare=.007, fr=.19, bk=.19); g.bracer(k, PLATE)
    S.on('Spine', True); S.stone(trunk.at(0, -.225, .034), trunk.dir(0), .022, .016)
    S.group('chest', W, 1)
    for s in (1, -1): g.tasset(s*.240, .066, -.475, -.665, PLATE, off=.010)
    for k in 'LR': F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k); rune(type('Q', (), dict(at=staticmethod(lambda u, z, o, F=F: F.at(u, .060+z, o)), dir=F.dir)), 0, 0, .05, .045, .033)
    S.group('chest', W, 2)
    for k in 'LR': F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k); [S.leaf(F.at(q, .030, .026), F.dir(q)*.95+X*s*.35, X*s, L, .024, ch=PLATE, ridge=.5) for q, L in ((-.085, .070), (0, .100), (.085, .070))]
    S.group('helm', W); rim = lambda a: lin([(0, .24), (.6, .22), (1.0, -.10), (1.4, -.40), (2.1, -.55), (pi, -.60)], abs(a))
    S.shell(lambda u, v: (lambda a: dome(a, rim(a)+(pi/2-.02-rim(a))*v, 1, .008*ga(abs(cos(a))-1, .1)*(cos(a) > 0)*(1-v)))(-pi+2*pi*u), 40, 10, PLATE, closed=True, bone=H, trim=.013, sides='b')
    for sg in (1, -1):
        S.shell(lambda u, v, sg=sg: C+V((sg*(hxy(u)[0]-.018*v**1.5), hxy(u)[1], .030-.112*v*(.72+.28*u))), 7, 6, PLATE, bone=H, trim=.009, sides='lrt')
        for j, (L, up_) in enumerate(((.165, .50), (.135, .18), (.105, -.12))): S.leaf(dome(sg*1.30, .22-.13*j, 1, .006), V((sg*.30, .85, up_)), V((sg, 0, .1)), L, .024-.002*j, ch=TRIM, bone=H, curl=.10, seg=7)
    P = [dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .006) for e in [.26+(pi-.26+.50)*i/18 for i in range(19)]]; S.bead(P, [p-C for p in P], .020, .015, TRIM, bone=H); S.bead([C+V((0, -.142, .040)), C+V((0, -.150, .010)), C+V((0, -.140, -.022))], [(0, -1, 0)]*3, .016, .007, TRIM, bone=H); S.stone(dome(0, .34, 1, .014), V((0, -1, .35)), .017, .014, bone=H)
    S.group('helm', W, 1); [S.leaf(dome(sg*1.15, .46, 1, .004), V((sg*.42, .70, .72)), V((sg, 0, .1)), .120, .018, ch=TRIM, bone=H, curl=.10, seg=6) for sg in (1, -1)]
    S.group('helm', W, 2); [S.leaf(dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .014), V((0, .55 if e < 2 else .9, 1-.35*e)), X, .10-.012*i, .026, ch=CLOTH, bone=H, th=.010) for i, e in enumerate((.70, .95, 1.2, 1.45, 1.7, 1.95, 2.2))]
    # ---- Archer: scale over leather, a collar of feathers, a winged circlet that leaves the hair free
    S.group('chest', A); g.cuirass(HIDE, lo=-.50 if g.sex == 'm' else -.46, keel=.004, off=.009, trim=.011, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
    for j in range(5):
        for i in range(7-(j % 2)): u = (i-(6-(j % 2))/2)*.052; z = -.195-.042*j; S.leaf(trunk.at(u, z, .013), V((0, 0, -1))+trunk.dir(u)*.16, trunk.dir(u), .058, .021, ch=PLATE, ridge=.25, th=.003, seg=3)
    g.mantle(.098, .150, HIDE, trim=.011); g.lappets(16, .110, .205, .17, CLOTH, off=.020, drop=.045, skip=.35); g.belt(-.445, .032, .018); g.buckle(-.445, .028, .016)
    g.pauldron('L', .022, .108, 0, 0, PLATE, off=.026, rise=.010, trim=.011); g.pauldron('L', .080, .142, 0, 0, PLATE, off=.012, flare=.008, fr=.21, bk=.21); g.bracer('L', PLATE); g.bracer('R', HIDE, plate=False, a=.3)
    S.group('chest', A, 1); g.pauldron('L', .122, .182, 0, 0, PLATE, off=.009, flare=.006, fr=.19, bk=.19); [g.tasset(s*.240, .066, -.475, -.64, HIDE, off=.010) for s in (1, -1)]; S.on('Spine|Clavicle|Neck', True); S.stone(lay(0, .150, .030)+V((0, -.020, -.020)), (0, -1, .25), .018, .013, sides=6, stretch=1.1)
    S.group('chest', A, 2); g.feathers('L', 6, .120, TRIM, t=.030, spread=.17, out=.85, w=.017)
    S.group('helm', A); band = lambda a: .34+.20*ga(a, .6)-.26*(1-cos(a))/2
    g.ringband(band, .024, .007, TRIM, off=.012, n=44); S.leaf(dome(0, .56, 1, .014), V((0, -.05, 1)), V((0, -1, .3)), .070, .020, ch=TRIM, bone=H); S.stone(dome(0, .55, 1, .022), V((0, -1, .3)), .015, .012, bone=H)
    for sg in (1, -1):
        for j, (L, up_, w) in enumerate(((.175, .72, .022), (.165, .42, .021), (.145, .14, .019), (.115, -.12, .016))): S.leaf(dome(sg*1.50, .22-.035*j, 1, .017+.002*j), V((sg*.22, .85, up_)), V((sg, 0, .1)), L, w, ch=PLATE if j % 2 else TRIM, bone=H, curl=.05, seg=7)
    S.group('helm', A, 1); [S.leaf(dome(sg*.34, .53, 1, .014), V((sg*.22, .0, 1)), V((sg*.3, -1, .2)), .050, .014, ch=TRIM, bone=H) for sg in (1, -1)]
    S.group('helm', A, 2); [S.leaf(dome(sg*1.38, .28, 1, .020), V((sg*.30, .62, .95)), V((sg, 0, .1)), .165, .017, ch=CLOTH, bone=H, curl=.05, seg=7) for sg in (1, -1)]
    # ---- Rogue: a cowl and half-mask, lamellar bands, a long split sash
    S.group('chest', R); g.cuirass(HIDE, lo=-.44, keel=.003, off=.008, trim=.010, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
    for sg, off in ((1, .017), (-1, .022)): st = [trunk.at(sg*(.18-.38*k/18), -.165-.26*k/18, off) for k in range(19)]; S.bead(st, [trunk.dir(sg*(.18-.38*k/18)) for k in range(19)], .036, .006, HIDE, shade=1.2); [S.stone(st[k]+trunk.dir(sg*(.18-.38*k/18))*.006, trunk.dir(sg*(.18-.38*k/18)), .007, .006, sides=6, stretch=1, setting=False, ch=TRIM) for k in (3, 6, 12, 15)]
    S.on('Spine', True); S.stone(trunk.at(-.01, -.292, .034), trunk.dir(0), .017, .012, sides=8, stretch=1); g.mantle(.098, .142, CLOTH, trim=.010); g.collar(.055, CLOTH, gap=.75, flare=.030); g.belt(-.440, .044, .018, ch=CLOTH); g.belt(-.440, .016, .026)
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(sg*(.115+.050*(2*u-1)*(1-.15*v)), -.455-.27*v-.030*u*v, .020+.004*sin(v*6)), 4, 9, CLOTH, trim=.010, sides='lrt')
    for k in 'LR': g.pauldron(k, .022, .104, 0, 0, PLATE, off=.014, flare=.010, trim=.009); g.pauldron(k, .078, .140, 0, 0, HIDE, off=.009, flare=.008, fr=.21, bk=.21); g.bracer(k, PLATE)
    S.group('chest', R, 1)
    for k in 'LR': g.pauldron(k, .120, .178, 0, 0, HIDE, off=.007, flare=.007, fr=.19, bk=.19)
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); [S.leaf(hips.at(sg*(.20+.055*j), -.475, .020), V((sg*.10, 0, -1)), hips.dir(sg*(.20+.055*j)), .115-.012*j, .020, ch=PLATE) for j in range(3)]
    S.group('chest', R, 2); [g.feathers(k, 4, .085, PLATE, t=.050, spread=.12, out=1.0, w=.013) for k in 'LR']
    S.group('helm', R)
    def hood(u, v):
        a = (2*u-1)*lin([(0, 2.15), (.3, 2.10), (.56, 2.20), (.70, 2.58), (.79, pi)], v); w = pi+a; p = dome(w, -.95+(pi/2+.95)*v, 1, .010+.012*sin(pi*v)); back = max(0, -cos(w))*(1-sm(.80, 1, v)**2); p.y += .085*ga(v-.72, .15)*back**3; p.z += .020*ga(v-.86, .16)*back
        if v < .25: p.x *= 1+.24*(1-v/.25)
        return p
    S.shell(hood, 32, 12, CLOTH, bone=H, trim=.014, sides='lr'); S.shell(lambda u, v: C+V((sin((2*u-1)*1.32)*(.104-.012*v), -cos((2*u-1)*1.32)*(.132-.020*v)-.006*ga(2*u-1, .15)*(1-v), -.018-.064*v+.022*abs(2*u-1)**1.5)), 18, 5, PLATE, bone=H, trim=.007, sides='bt', th=.004); g.ringband(.34, .020, .006, TRIM, off=.004, n=14, a0=-.95, a1=.95)
    S.group('helm', R, 1); S.stone(dome(0, .35, 1, .012), V((0, -1, .3)), .015, .012, bone=H); [S.leaf(C+V((sg*.092, -.075, -.030)), V((sg*.45, .80, .30)), V((sg, -.3, 0)), .075, .015, ch=PLATE, bone=H) for sg in (1, -1)]
    S.group('helm', R, 2); [S.leaf(dome(sg*.50, .40, 1, .010), V((sg*.45, .50, .85)), V((sg*.7, -.5, 0)), .105, .017, ch=TRIM, bone=H, curl=.10, seg=6) for sg in (1, -1)]
    # ---- Mage: a crescent standing behind the head, a high collar, a mantle of pointed tongues
    S.group('chest', M); g.mantle(.095, lambda a: .150, CLOTH, off=.014, trim=.010, nv=5); g.lappets(12, .118, .222, .235, CLOTH, off=.022, drop=.050, trim=.009); g.collar(.085, CLOTH, gap=1.0, flare=.060, trim=.011); S.on('Pelvis|Hip|Waist|Spine'); S.shell(lambda u, v: trunk.at(-.5+u, -.43+(.150-.045*ga((u-.5)*2, .2))*v, .011), 40, 4, CLOTH, closed=True, trim=.010, sides='tb'); g.tabard(.060, -.77, CLOTH, back=False, off=.020, point=.06); g.belt(-.428, .026, .022, ch=TRIM); g.buckle(-.428, .030, .020)
    S.on('Spine|Clavicle|Neck', True); S.stone(lay(0, .150, .030)+V((0, -.026, -.030)), (0, -1, .25), .024, .016); [g.bracer(k, CLOTH, plate=False, a=.35) for k in 'LR']
    S.group('chest', M, 1); [g.pauldron(k, .030, .090, 0, 0, PLATE, off=.024, flare=.008, trim=.010, fr=.21, bk=.21) for k in 'LR']
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(sg*(.215+.075*(2*u-1)), -.45-.23*v-.030*(1-abs(2*u-1))*v, .016+.006*v), 5, 8, CLOTH, trim=.010, sides='lrt')
    S.group('chest', M, 2); [g.pauldron(k, .075, .128, 0, 0, PLATE, off=.013, flare=.008, trim=.008, fr=.18, bk=.18) for k in 'LR']; S.on('Clavicle|Spine|Neck'); [S.stone(lay(sg*a, .160, .030), V((sin(sg*a)*.6, -cos(a)*.6, .8)), .010, .008) for sg in (1, -1) for a in (.52, 1.05)]
    S.group('helm', M); g.ringband(lambda a: .34+.20*ga(a, .6)-.26*(1-cos(a))/2, .020, .007, TRIM, off=.012, n=44); S.stone(dome(0, .55, 1, .022), V((0, -1, .4)), .019, .014, bone=H)
    arc = lambda t, r0: C+V((sin(t)*r0, .118+.015*cos(t), .080+cos(t)*r0))
    def moon(u, v): t = -1.95+3.9*u; w = .040*max(.02, cos(t*.76))**.8; return arc(t, .150+(v-.5)*2*w*.5+w*.5)
    S.shell(moon, 40, 2, TRIM, bone=H, th=.008, out=True); S.shell(lambda u, v: moon(u, v)+V((0, .009, 0)), 40, 2, PLATE, bone=H, th=.002, out=False); [S.stone(arc(t, .175)+V((0, -.006, 0)), (0, -1, 0), .009+.004*(t == 0), .008, bone=H) for t in (-.8, 0, .8)]
    S.group('helm', M, 1); [S.leaf(arc(t, .190), V((sin(t), .15, cos(t))), V((0, -1, 0)), .055+.020*(abs(t) < .1), .013, ch=TRIM, bone=H) for t in (-1.2, -.6, 0, .6, 1.2)]
    S.group('helm', M, 2); [S.leaf(dome(sg*.42, .52, 1, .014), V((sg*.25, -.05, 1)), V((sg*.4, -1, .2)), .060, .013, ch=PLATE, bone=H) for sg in (1, -1)]; [S.leaf(arc(t, .185), V((sin(t), .15, cos(t))), V((0, -1, 0)), .045, .010, ch=PLATE, bone=H) for t in (-1.5, -.9, -.3, .3, .9, 1.5)]
    # ---- boots
    S.group('boots', W)
    for k in 'LR':
        g.greave(k, PLATE, half=.29, trim=.012); g.cuff(k, .02, .024, HIDE); g.cuff(k, .45, .020, HIDE); g.cuff(k, .72, .018, HIDE); g.cop(k, PLATE, .056); g.toe(k, PLATE); F, s = leg[k]; S.on('Calf|Thigh', True); S.leaf(F.at(0, -.02, .040), V((0, -.25, 1)), -Y, .085, .030, ch=PLATE, ridge=.5); S.on('Calf', 'calf'+k); S.bead([F.at(0, t, .026) for t in (.10, .30, .50, .70)], [F.dir(0)]*4, .012, .006, TRIM)
    S.group('boots', L_)
    for k in 'LR': F, s = leg[k]; S.on('Calf|Thigh', 'calf'+k); S.shell(lambda u, v, F=F: F.at(-.5+u, -.060+.83*v-.050*cos(2*pi*(u-.5))*(1-v)**3, .007+.014*(1-v)**5), 24, 9, HIDE, closed=True, trim=.014, sides='b'); g.greave(k, PLATE, hi=.10, lo=.72, half=.17, off=.016, trim=.009); [g.cuff(k, t, .016, HIDE, .012) for t in (.28, .42, .56)]
    for c in (W, L_):
        S.group('boots', c, 1)
        for k in 'LR':
            F, s = leg[k]; S.on('Calf', 'calf'+k); [S.leaf(F.at(.27, h, .010), F.dir(.27)*.55+Z*.85+Y*.35, F.dir(.02), L, .015, ch=TRIM) for h, L in ((.12, .095), (.21, .075), (.30, .055))]
            if c is L_: g.toe(k, HIDE)
    for c in (W, L_): S.group('boots', c, 2); [(S.on('Calf', 'calf'+k), S.stone(leg[k][0].at(0, .20, .030), leg[k][0].dir(0), .013, .011)) for k in 'LR']
def crown(g, n, L, ch=TRIM, e=.50, spread=pi, w=.018, back=0., gemmed=True, curl=0.):
    """a band above the brow with blades standing on it, hair free"""
    S, dome, H = g.S, g.dome, 'Head'; band = lambda a: .34+.20*ga(a, .6)-.26*(1-cos(a))/2; g.ringband(band, .024, .008, TRIM, off=.012, n=44)
    for k in range(n): a = -spread+2*spread*k/(n-1) if n > 1 else 0; x = abs(a)/spread; S.leaf(dome(a, band(a)+.05, 1, .014), V((sin(a)*.35, -cos(a)*.20+back, 1)), V((sin(a), -cos(a), .2)), L(x) if callable(L) else L, w, ch=ch if k % 2 == 0 else PLATE, bone=H, curl=curl, seg=6)
    if gemmed: S.stone(dome(0, .55, 1, .022), V((0, -1, .4)), .018, .014, bone=H)
def deep_hood(g, ch, peak=.085, point=.0, width=2.15):
    S, dome, C, H = g.S, g.dome, g.C, 'Head'
    def f(u, v):
        a = (2*u-1)*lin([(0, width), (.3, width-.02), (.56, width+.06), (.70, width+.42), (.79, pi)], v); w = pi+a; p = dome(w, -.95+(pi/2+.95)*v, 1, .010+.012*sin(pi*v)); back = max(0, -cos(w))*(1-sm(.80, 1, v)**2); p.y += peak*ga(v-.72, .15)*back**3-point*ga(v-.86, .12)*(1-back); p.z += .020*ga(v-.86, .16)*back
        if v < .25: p.x *= 1+.24*(1-v/.25)
        return p
    S.shell(f, 32, 12, ch, bone=H, trim=.014, sides='lr'); return f
def dawn(g):
    """family 3, "Dawnfeather" (tiers 120, 140): round bright plates, folded wings on the shoulders, tines and tall crowns"""
    S, W, A, R, M, X, Y, Z, C, trunk, hips, arm, leg, dome, lay = g.S, g.W, g.A, g.R, g.M, g.X, g.Y, g.Z, g.C, g.trunk, g.hips, g.arm, g.leg, g.dome, g.lay; H = 'Head'; L_ = ('archer', 'rogue', 'mage')
    def sun(F, z, off, r=.020, n=10, L=.045):          # a rayed clasp
        S.on('Spine|Waist', True); c = F.at(0, z, off); [S.leaf(c+V((sin(2*pi*k/n), 0, cos(2*pi*k/n)))*r*.8, V((sin(2*pi*k/n), 0, cos(2*pi*k/n))), F.dir(0), L*(1 if k % 2 == 0 else .65), .008, ch=TRIM, seg=3) for k in range(n)]; S.stone(c+F.dir(0)*.004, F.dir(0), r, .014, sides=8, stretch=1)
    S.group('chest', W); g.cuirass(PLATE, keel=.016, off=.016, trim=.014); g.lames(PLATE, 2, dz=.056); g.mantle(.098, .154, PLATE, trim=.013, lift=.008); g.collar(.060, PLATE, gap=1.1, flare=.045); g.tabard(.070, -.70, CLOTH, back=False, point=.05); g.belt(-.426, .030, .022); sun(trunk, -.235, .030)
    for k in 'LR': g.pauldron(k, .022, .110, 0, 0, PLATE, off=.020, rise=.014, trim=.013); g.pauldron(k, .082, .146, 0, 0, PLATE, off=.011, flare=.009, fr=.22, bk=.22); g.bracer(k, PLATE); g.feathers(k, 7, .125, TRIM, t=.036, spread=.19, out=.70, w=.018)
    S.group('chest', W, 2); [g.tasset(s*.240, .066, -.52, -.675, PLATE, off=.010) for s in (1, -1)]; [g.feathers(k, 6, .100, PLATE, t=.064, spread=.17, out=.95, w=.017, rows=2) for k in 'LR']; [g.pauldron(k, .120, .182, 0, 0, PLATE, off=.008, flare=.007, fr=.19, bk=.19) for k in 'LR']
    S.group('helm', W); rim = lambda a: lin([(0, .32), (.6, .26), (1.0, -.06), (1.4, -.36), (2.1, -.52), (pi, -.60)], abs(a))
    S.shell(lambda u, v: (lambda a: dome(a, rim(a)+(pi/2-.02-rim(a))*v))(-pi+2*pi*u), 32, 8, PLATE, closed=True, bone=H, trim=.014, sides='b')
    for sg in (1, -1):
        S.shell(lambda u, v, sg=sg: C+V((sg*(hxy(u)[0]-.016*v**1.5), hxy(u)[1], .020-.095*v*(.80+.20*u))), 7, 6, PLATE, bone=H, trim=.009, sides='lrt')
        for j in range(5): S.leaf(dome(sg*1.42, .30-.10*j, 1, .006+.002*j), V((sg*.28, .50+.10*j, 1.0-.22*j)), V((sg, 0, .1)), .175-.022*j, .024, ch=TRIM if j % 2 == 0 else PLATE, bone=H, curl=.10, seg=4)
    [S.leaf(dome(a, .40, 1, .008), V((sin(a)*.4, -.05, 1)), V((sin(a), -cos(a), .2)), L, .018, ch=TRIM, bone=H) for a, L in ((0, .115), (.36, .080), (-.36, .080), (.70, .055), (-.70, .055))]; S.stone(dome(0, .42, 1, .016), V((0, -1, .35)), .017, .014, bone=H)
    S.group('helm', W, 2); [S.leaf(dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .006), V((0, .60 if e < 2 else .9, 1-.35*e)), X, .118-.015*i, .031, ch=CLOTH, bone=H, th=.010, seg=4) for i, e in enumerate((.95, 1.25, 1.55, 1.85, 2.15))]
    S.group('chest', A); g.cuirass(HIDE, lo=-.50 if g.sex == 'm' else -.46, keel=.006, off=.010, trim=.012, fr=.235); g.mantle(.098, .150, CLOTH, trim=.011); g.lappets(14, .108, .200, .20, CLOTH, off=.020, drop=.040, skip=.30); g.lappets(14, .104, .165, .18, PLATE, off=.032, drop=.030, a0=.22, skip=.30, trim=.005); sun(trunk, -.255, .022, r=.016, n=8, L=.036); g.belt(-.445, .034, .018); g.tabard(.055, -.66, CLOTH, off=.020, point=.05)
    S.on('Pelvis|Hip|Waist|Spine'); [S.bead([trunk.at(sg*u, z, .014) for u, z in ((.03, -.41), (.09, -.33), (.17, -.28), (.23, -.27))], [trunk.dir(sg*u) for u in (.03, .09, .17, .23)], .012, .004) for sg in (1, -1)]
    g.pauldron('L', .022, .108, 0, 0, PLATE, off=.024, rise=.012, trim=.012); g.pauldron('L', .080, .146, 0, 0, PLATE, off=.012, flare=.009, fr=.21, bk=.21); g.pauldron('R', .030, .092, 0, 0, HIDE, off=.016, flare=.006); g.feathers('L', 8, .150, TRIM, t=.034, spread=.20, out=.80, w=.018, back=.15); g.bracer('L', PLATE); g.bracer('R', HIDE, plate=False, a=.3)
    S.group('chest', A, 2); g.feathers('L', 7, .120, PLATE, t=.062, spread=.18, out=1.0, w=.017, rows=2, back=.15); [g.tasset(s*.240, .066, -.475, -.64, HIDE, off=.010) for s in (1, -1)]
    S.group('helm', A); crown(g, 1, .075)
    for sg in (1, -1):
        p = dome(sg*.62, .62, 1, .010); Q = [p, p+V((sg*.045, .020, .050)), p+V((sg*.105, .070, .105)), p+V((sg*.120, .130, .185))]; g.horn(Q, .0125, TRIM, bone=H)
        for t, d, L in ((1, (sg*.2, -.55, .8), .060), (2, (sg*.75, -.15, .65), .065), (2, (-sg*.2, .3, 1), .055)): q = Q[t]; g.horn([q, q+V(d).normalized()*L*.5+V((0, 0, .006)), q+V(d).normalized()*L+V((0, 0, .020))], .0085, TRIM, bone=H, m=6)
        S.leaf(dome(sg*1.35, .20, 1, .016), V((sg*.15, .92, .10)), V((sg, 0, .1)), .110, .020, ch=PLATE, bone=H, curl=.04)
    S.group('helm', A, 2); [S.leaf(dome(sg*a, .50, 1, .014), V((sg*.2, 0, 1)), V((sin(sg*a), -cos(a), .2)), L, .014, ch=PLATE, bone=H) for sg in (1, -1) for a, L in ((.30, .055), (.95, .050))]
    S.group('chest', R); g.cuirass(HIDE, lo=-.44, keel=.004, off=.009, trim=.011, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
    for j in range(3): S.shell(lambda u, v, j=j: trunk.at((-.21+.42*u)*(1-.10*j), -.205-.066*j-.060*v*(1-abs(2*u-1))-.012*v, .015+.003*j), 14, 3, PLATE, trim=.007, sides='t')
    g.mantle(.095, lambda a: .165+.050*max(0, -cos(a))+.018*abs(sin(a)), CLOTH, off=.016, trim=.013, nv=6); g.collar(.060, CLOTH, gap=.80, flare=.034); g.belt(-.440, .050, .018, ch=CLOTH); g.belt(-.440, .018, .027, ch=TRIM); g.buckle(-.440, .036, .018)
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(.5+sg*(.085+.050*(2*u-1)*(1-.1*v)), -.455-.30*v-.040*u*v, .018+.010*v+.004*sin(v*6)), 4, 9, CLOTH, trim=.010, sides='lrt')
    for k in 'LR': g.pauldron(k, .034, .112, 0, 0, PLATE, off=.020, flare=.010, trim=.010); g.pauldron(k, .086, .148, 0, 0, HIDE, off=.010, flare=.008, fr=.21, bk=.21); g.bracer(k, PLATE)
    S.group('chest', R, 2); [g.feathers(k, 5, .105, TRIM, t=.048, spread=.14, out=1.05, w=.014) for k in 'LR']; [g.tasset(s*.240, .066, -.475, -.60, PLATE, off=.010) for s in (1, -1)]
    S.group('helm', R); deep_hood(g, CLOTH, peak=.105); g.ringband(.36, .022, .007, TRIM, off=.004, n=14, a0=-.95, a1=.95); [S.leaf(dome(a, .37, 1, .010), V((sin(a)*.5, -.10, 1)), V((sin(a), -cos(a), .2)), L, .015, ch=TRIM, bone=H) for a, L in ((0, .080), (.34, .055), (-.34, .055))]; S.stone(dome(0, .36, 1, .014), V((0, -1, .3)), .014, .012, bone=H)
    S.group('helm', R, 2); [S.leaf(dome(sg*1.25, .42-.18*j, 1, .020), V((sg*.30, .78, .62-.2*j)), V((sg, 0, .1)), .125-.02*j, .019, ch=PLATE, bone=H, curl=.08, seg=6) for sg in (1, -1) for j in range(3)]
    S.group('chest', M); g.mantle(.095, lambda a: .185+.030*abs(sin(a)), CLOTH, off=.015, trim=.015, nv=7); g.lappets(10, .105, .190, .27, PLATE, off=.030, drop=.038, trim=.008); g.collar(.120, CLOTH, gap=.90, flare=.060, trim=.012); S.on('Pelvis|Hip|Waist|Spine'); S.shell(lambda u, v: trunk.at(-.5+u, -.43+(.16-.05*ga((u-.5)*2, .2))*v, .012), 40, 4, CLOTH, closed=True, trim=.011, sides='tb'); g.tabard(.075, -.78, CLOTH, off=.020, point=.05); g.belt(-.428, .030, .022, ch=TRIM); sun(trunk, -.235, .030, r=.018, n=12, L=.040); [g.bell(k, CLOTH) for k in 'LR']
    S.group('chest', M, 2); [g.feathers(k, 6, .095, TRIM, t=.040, spread=.18, out=.85, w=.016) for k in 'LR']
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(sg*(.235+.085*(2*u-1)), -.45-.26*v-.030*(1-abs(2*u-1))*v, .016+.010*v), 5, 8, CLOTH, trim=.011, sides='lrt')
    S.group('helm', M); crown(g, 13, lambda x: .070+.110*x**1.5, w=.021, back=.12, curl=-.05)
    S.group('helm', M, 2); b0 = dome(0, .56, 1, .016); q = b0+V((0, -.012, .135)); g.horn([b0, b0+V((0, -.010, .06)), q], .008, TRIM, bone=H, m=6); S.stone(q, (0, -1, .1), .020, .016, bone=H, setting=False); S.stone(q, (0, 1, .1), .020, .016, bone=H, setting=False); [S.leaf(q+V((sin(a), 0, cos(a)))*.026, V((sin(a), 0, cos(a))), -Y, .032, .008, ch=TRIM, bone=H) for a in [2*pi*k/8 for k in range(8)]]
    S.group('boots', W)
    for k in 'LR': g.greave(k, PLATE, half=.30, trim=.013); g.cuff(k, .02, .024, HIDE); g.cuff(k, .45, .020, HIDE); g.cuff(k, .72, .018, HIDE); g.cop(k, PLATE, .056); g.toe(k, PLATE); F, s = leg[k]; S.on('Calf', 'calf'+k); [S.leaf(F.at(.26, .08+.09*j, .010), F.dir(.27)*.50+Z*.9+Y*.45, F.dir(.02), .120-.022*j, .018, ch=TRIM, curl=-.05) for j in range(3)]
    S.group('boots', L_)
    for k in 'LR': F, s = leg[k]; S.on('Calf|Thigh', 'calf'+k); S.shell(lambda u, v, F=F: F.at(-.5+u, -.070+.84*v-.055*cos(2*pi*(u-.5))*(1-v)**3, .007+.016*(1-v)**5), 24, 9, HIDE, closed=True, trim=.015, sides='b'); g.greave(k, PLATE, hi=.08, lo=.74, half=.18, off=.016, trim=.010); [g.cuff(k, t, .016, HIDE, .012) for t in (.30, .45, .60)]; S.on('Calf', 'calf'+k); [S.leaf(F.at(.27, .14+.08*j, .012), F.dir(.27)*.5+Z*.85+Y*.5, F.dir(.02), .095-.02*j, .016, ch=TRIM) for j in range(2)]
    for c in (W, L_): S.group('boots', c, 2); [(S.on('Calf', 'calf'+k), S.stone(leg[k][0].at(0, .18, .032), leg[k][0].dir(0), .014, .012)) for k in 'LR']
def ember(g):
    """family 4, "Emberthrone" (tiers 160, 180, 200): dark weight, horns and flames; the last look an ordinary piece can have"""
    S, W, A, R, M, X, Y, Z, C, trunk, hips, arm, leg, dome, lay = g.S, g.W, g.A, g.R, g.M, g.X, g.Y, g.Z, g.C, g.trunk, g.hips, g.arm, g.leg, g.dome, g.lay; H = 'Head'; L_ = ('archer', 'rogue', 'mage')
    def spikes(k, n, L, r=.013, t=.06, spread=.15, up=.9):
        F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k)
        for i in range(n): q = (-1+2*i/(n-1))*spread if n > 1 else 0; p = F.at(q, t, .026); d = F.dir(q)*up+X*s*.55; l = L*(1-.35*abs(q)/spread if n > 1 else 1); g.horn([p, p+d*l*.5, p+d*l*.85+Z*l*.35], r, TRIM, n=6, m=5)
    def flames(P, D, N, L, w, ch=TRIM, bone=None): [S.leaf(p, d, n, L*(1 if i % 2 == 0 else .62), w, ch=ch if i % 2 == 0 else GEM, bone=bone, curl=.08, seg=6) for i, (p, d, n) in enumerate(zip(P, D, N))]
    S.group('chest', W); g.cuirass(PLATE, keel=.024, off=.018, trim=.015); g.lames(PLATE, 3, dz=.056, trim=.010); g.mantle(.098, .158, PLATE, trim=.014, lift=.010); g.collar(.048, PLATE, gap=1.1, flare=.055, trim=.011); g.belt(-.426, .032, .026); S.on('Spine', True); S.stone(trunk.at(0, -.228, .042), trunk.dir(0), .026, .018)
    S.on('Pelvis|Hip|Waist|Spine'); [S.bead([trunk.at(sg*u, z, .024+.014*ga(2*u/.45, .3)) for u, z in ((.015, y0), (.07, y0+.030), (.13, y0+.045), (.18, y0+.050))], [trunk.dir(sg*u) for u in (.015, .07, .13, .18)], .012, .005) for sg in (1, -1) for y0 in (-.375, -.325, -.275)]
    for k in 'LR': g.pauldron(k, .020, .116, 0, 0, PLATE, off=.024, rise=.022, trim=.014); g.pauldron(k, .086, .152, 0, 0, PLATE, off=.014, flare=.010, fr=.22, bk=.22); g.bracer(k, PLATE); spikes(k, 3, .110)
    S.on('Spine|Waist|Hip|Pelvis|Thigh'); S.shell(lambda u, v: (trunk if v < .60 else hips).at(.5+.155*(2*u-1)*(1-.10*v), -.165-.60*v-.030*(1-abs(2*u-1))*v**3, .030+.022*sin(pi*min(1, v*1.1))+.010*v+.005*sin(u*14)*v), 10, 14, CLOTH, trim=.014, sides='lrt')
    S.group('chest', W, 1); [g.tasset(s*.240, .066, -.50, -.69, PLATE, off=.010) for s in (1, -1)]
    S.group('chest', W, 2); [spikes(k, 5, .085, r=.010, t=.098, spread=.18, up=.6) for k in 'LR']
    S.group('helm', W); rim = lambda a: lin([(0, .26), (.6, .22), (1.0, -.14), (1.4, -.42), (2.1, -.50), (pi, -.54)], abs(a))
    S.shell(lambda u, v: (lambda a: dome(a, rim(a)+(pi/2-.02-rim(a))*v, 1, .003))(-pi+2*pi*u), 32, 8, PLATE, closed=True, bone=H, trim=.015, sides='b')
    for sg in (1, -1):
        S.shell(lambda u, v, sg=sg: C+V((sg*(hxy(u)[0]-.020*v**1.4), hxy(u)[1]-.004, .030-.118*v*(.66+.34*u))), 7, 6, PLATE, bone=H, trim=.010, sides='lrt'); p = dome(sg*1.22, .36, 1, .0); g.horn([p, p+V((sg*.070, .010, .020)), p+V((sg*.125, -.010, .085)), p+V((sg*.115, -.060, .175))], .026, TRIM, bone=H, n=9, m=16)
    P = [dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .008) for e in [.28+(pi-.28+.50)*i/18 for i in range(19)]]; S.bead(P, [p-C for p in P], .024, .014, TRIM, bone=H); S.stone(dome(0, .38, 1, .018), V((0, -1, .35)), .021, .016, bone=H)
    S.group('helm', W, 1); [S.leaf(dome(0 if e < pi/2 else pi, e if e < pi/2 else pi-e, 1, .014), V((0, .62 if e < 2 else .9, 1-.35*e)), X, .128-.016*i, .034, ch=CLOTH, bone=H, th=.012, seg=4) for i, e in enumerate((.90, 1.25, 1.60, 1.95, 2.30))]
    S.group('helm', W, 2); [g.horn([dome(sg*a, .46, 1, .0), dome(sg*a, .60, 1, .040), dome(sg*a, .72, 1, .085)], .010, TRIM, bone=H, m=7) for sg in (1, -1) for a in (.45, .85)]
    S.group('chest', A); g.cuirass(HIDE, lo=-.50 if g.sex == 'm' else -.46, keel=.006, off=.010, trim=.012, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
    for j in range(6):
        for i in range(8-(j % 2)): u = (i-(7-(j % 2))/2)*.050; z = -.185-.040*j; S.leaf(trunk.at(u, z, .014), V((0, 0, -1))+trunk.dir(u)*.20, trunk.dir(u), .060, .023, ch=PLATE, ridge=.45, th=.003, seg=2)
    g.mantle(.098, .150, HIDE, trim=.012); g.belt(-.445, .036, .020); g.buckle(-.445, .032, .019); S.on('Clavicle|Spine|Neck')
    for j, (q, L) in enumerate(((.112, .072), (.140, .078))): [S.leaf(lay(a, q, .022-.004*j), V((sin(a), -cos(a), -.10-.22*j)), V((0, 0, 1)), L, .022, ch=PLATE, ridge=.45, seg=4) for a in [2*pi*(k+.5*j)/18 for k in range(18)] if abs((a+pi) % (2*pi)-pi) > .30]
    for k in 'LR': g.pauldron(k, .034, .112, 0, 0, PLATE, off=.026 if k == 'L' else .020, rise=.012, trim=.012); g.pauldron(k, .086, .150, 0, 0, PLATE, off=.013, flare=.009, fr=.21, bk=.21); g.bracer(k, PLATE)
    spikes('L', 3, .105)
    S.group('chest', A, 1); [g.tasset(s*.240, .066, -.475, -.66, HIDE, off=.010) for s in (1, -1)]; g.pauldron('L', .128, .188, 0, 0, PLATE, off=.009, flare=.007, fr=.19, bk=.19); g.tabard(.055, -.68, CLOTH, off=.022)
    S.group('chest', A, 2); spikes('R', 3, .080); spikes('L', 4, .070, r=.009, t=.100, spread=.17, up=.6)
    S.group('helm', A); f = deep_hood(g, HIDE, peak=.070, width=2.05)
    for j in range(6): v = .30+.115*j; [S.leaf(f(.5+du, v), V((du*1.5, .85-.10*j, -.35+.22*j)), (f(.5+du, v)-C), .058, .024, ch=PLATE, bone=H, ridge=.45, seg=4) for du in ((-.16, -.05, .05, .16) if j % 2 else (-.10, 0, .10))]
    for sg in (1, -1): p = dome(sg*.80, .72, 1, .010); g.horn([p, p+V((sg*.030, .050, .045)), p+V((sg*.045, .125, .070)), p+V((sg*.035, .200, .110))], .017, TRIM, bone=H, n=8, m=14)
    g.ringband(.40, .022, .008, TRIM, off=.004, n=14, a0=-.95, a1=.95); S.stone(dome(0, .40, 1, .014), V((0, -1, .3)), .016, .013, bone=H)
    S.group('helm', A, 1); [g.horn([dome(sg*1.35, .30, 1, .012), dome(sg*1.35, .30, 1, .02)+V((sg*.030, .060, .010)), dome(sg*1.35, .30, 1, .02)+V((sg*.035, .125, .035))], .012, TRIM, bone=H, m=8) for sg in (1, -1)]
    S.group('helm', A, 2); flames([dome(a, .44, 1, .008) for a in (-.50, -.25, 0, .25, .50)], [V((sin(a)*.4, 0, 1)) for a in (-.50, -.25, 0, .25, .50)], [V((sin(a), -cos(a), .2)) for a in (-.50, -.25, 0, .25, .50)], .075, .014, bone=H)
    S.group('chest', R); g.cuirass(HIDE, lo=-.44, keel=.004, off=.009, trim=.011, fr=.235); S.on('Pelvis|Hip|Waist|Spine')
    for sg in (1, -1): [S.shell(lambda u, v, sg=sg, j=j: trunk.at(sg*(.018+.19*u), -.190-.062*j-.055*v-.045*u, .014+.003*v+.002*j), 8, 3, PLATE if j % 2 == 0 else HIDE, trim=.008, sides='tl') for j in range(4)]
    S.on('Spine', True); S.stone(trunk.at(0, -.215, .032), trunk.dir(0), .020, .015); g.mantle(.098, .146, CLOTH, trim=.012); g.collar(.080, CLOTH, gap=.75, flare=.042, trim=.011); g.belt(-.440, .046, .018, ch=CLOTH); g.belt(-.440, .018, .027, ch=TRIM); g.buckle(-.440, .036, .020)
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(sg*(.120+.060*(2*u-1)*(1-.1*v)), -.455-.30*v-.050*u*v, .020+.006*v+.004*sin(v*6)), 5, 10, CLOTH, trim=.012, sides='lrt')
    for k in 'LR': g.pauldron(k, .022, .110, 0, 0, PLATE, off=.017, flare=.012, trim=.011, rise=.008); g.pauldron(k, .082, .146, 0, 0, PLATE, off=.010, flare=.009, fr=.21, bk=.21); g.bracer(k, PLATE); F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k); [S.leaf(F.at(q, .072, .040), F.dir(q)*.45+X*s*.9, F.dir(q), .115*(1-1.6*abs(q)), .020, ch=TRIM, ridge=.5, curl=.12, seg=6) for q in (-.10, 0, .10)]
    S.group('chest', R, 1); [g.pauldron(k, .126, .186, 0, 0, HIDE, off=.008, flare=.008, fr=.19, bk=.19) for k in 'LR']; [g.tasset(s*.240, .066, -.475, -.62, PLATE, off=.010) for s in (1, -1)]
    S.group('chest', R, 2); [spikes(k, 3, .070, r=.009, t=.050, spread=.12, up=1.0) for k in 'LR']
    S.group('helm', R); f = deep_hood(g, CLOTH, peak=.095); S.shell(lambda u, v: C+V((sin((2*u-1)*1.32)*(.106-.014*v), -cos((2*u-1)*1.32)*(.134-.022*v)-.012*ga(2*u-1, .12)*(1-v*.5), -.012-.074*v+.022*abs(2*u-1)**1.5)), 18, 5, PLATE, bone=H, trim=.008, sides='bt', th=.004); g.ringband(.36, .022, .007, TRIM, off=.004, n=14, a0=-.95, a1=.95); S.stone(dome(0, .37, 1, .014), V((0, -1, .3)), .016, .013, bone=H)
    [S.leaf(f(.5, v), V((0, .75, .75-.9*(1-v))), X, .095-.05*abs(v-.72), .026, ch=TRIM, bone=H, ridge=.4) for v in (.45, .56, .67, .78, .88)]
    S.group('helm', R, 1); [g.horn([dome(sg*.60, .52, 1, .012), dome(sg*.60, .52, 1, .012)+V((sg*.020, .020, .050)), dome(sg*.60, .52, 1, .012)+V((sg*.015, .070, .115))], .013, TRIM, bone=H, m=8) for sg in (1, -1)]
    S.group('helm', R, 2); [S.leaf(C+V((sg*.096, -.070, -.030-.022*j)), V((sg*.55, .75, .30-.3*j)), V((sg, -.3, 0)), .095-.02*j, .015, ch=TRIM, bone=H) for sg in (1, -1) for j in range(2)]
    S.group('chest', M); g.mantle(.095, lambda a: .190+.030*abs(sin(a)), CLOTH, off=.016, trim=.016, nv=7); g.collar(.130, CLOTH, gap=.95, flare=.065, trim=.013); S.on('Clavicle|Spine|Neck'); AA = [2*pi*(k+.5)/16 for k in range(16)]; AA = [a for a in AA if abs((a+pi) % (2*pi)-pi) > .3]; flames([lay(a, .128, .027) for a in AA], [lay(a, .200, .034)-lay(a, .128, .027) for a in AA], [V((sin(a)*.6, -cos(a)*.6, 1)) for a in AA], .085, .019)
    S.on('Pelvis|Hip|Waist|Spine'); S.shell(lambda u, v: trunk.at(-.5+u, -.43+(.17-.06*ga((u-.5)*2, .2))*v, .012), 40, 4, CLOTH, closed=True, trim=.012, sides='tb'); g.tabard(.080, -.78, CLOTH, off=.021, point=.07, trim=.014); g.belt(-.428, .034, .023, ch=TRIM); g.buckle(-.428, .034, .024); S.on('Spine|Clavicle|Neck', True); S.stone(lay(0, .150, .032)+V((0, -.028, -.036)), (0, -1, .25), .028, .018); [g.bell(k, CLOTH, flare=.055, trim=.013) for k in 'LR']
    S.group('chest', M, 1); [g.pauldron(k, .032, .098, 0, 0, PLATE, off=.026, flare=.010, trim=.011, fr=.21, bk=.21) for k in 'LR']
    for sg in (1, -1): S.on('Pelvis|Hip|Waist|Thigh'); S.shell(lambda u, v, sg=sg: hips.at(sg*(.235+.085*(2*u-1)), -.45-.28*v-.030*(1-abs(2*u-1))*v, .016+.010*v), 5, 8, CLOTH, trim=.012, sides='lrt')
    S.group('chest', M, 2); [spikes(k, 3, .085, r=.010, t=.055) for k in 'LR']
    S.group('helm', M); band = lambda a: .34+.20*ga(a, .6)-.26*(1-cos(a))/2; g.ringband(band, .030, .009, TRIM, off=.012, n=44); S.stone(dome(0, .56, 1, .024), V((0, -1, .4)), .023, .017, bone=H); AA = [-pi+2*pi*k/18 for k in range(18)]
    for i, a in enumerate(AA): x = abs(a)/pi; S.leaf(dome(a, band(a)+.05, 1, .016), V((sin(a)*.45, -cos(a)*.35+.10, 1)), V((sin(a), -cos(a), .2)), (.085+.075*x)*(1 if i % 2 == 0 else .62), .020, ch=TRIM if i % 2 == 0 else GEM, bone=H, curl=-.16, seg=7)
    S.group('helm', M, 1)
    for sg in (1, -1): p = dome(sg*1.15, .40, 1, .012); g.horn([p, p+V((sg*.060, .010, .025)), p+V((sg*.105, .020, .090)), p+V((sg*.085, .010, .180))], .016, TRIM, bone=H, n=8, m=14)
    S.group('helm', M, 2); b0 = dome(0, .56, 1, .016); q = b0+V((0, -.012, .135)); g.horn([b0, b0+V((0, -.010, .06)), q], .008, TRIM, bone=H, m=6); [S.stone(q, (0, d, .1), .022, .020, bone=H, setting=False) for d in (-1, 1)]; flames([q+V((sin(a), 0, cos(a)))*.026 for a in [2*pi*k/10 for k in range(10)]], [V((sin(a), 0, cos(a))) for a in [2*pi*k/10 for k in range(10)]], [V((0, -1, 0))]*10, .042, .010, bone=H)
    S.group('boots', W)
    for k in 'LR': g.greave(k, PLATE, half=.30, trim=.014, off=.013); g.cuff(k, .02, .024, HIDE); g.cuff(k, .72, .018, HIDE); g.cop(k, PLATE, .058); g.toe(k, PLATE); F, s = leg[k]; S.on('Calf|Thigh', True); p = F.at(0, -.03, .034); g.horn([p, p+V((0, -.030, .030)), p+V((0, -.040, .085))], .013, TRIM, m=7); S.on('Calf', 'calf'+k); S.bead([F.at(0, t, .030) for t in (.10, .30, .50, .70)], [F.dir(0)]*4, .014, .007, TRIM)
    S.group('boots', L_)
    for k in 'LR': F, s = leg[k]; S.on('Calf|Thigh', 'calf'+k); S.shell(lambda u, v, F=F: F.at(-.5+u, -.080+.85*v-.060*cos(2*pi*(u-.5))*(1-v)**3, .007+.018*(1-v)**5), 24, 9, HIDE, closed=True, trim=.016, sides='b'); g.greave(k, PLATE, hi=.06, lo=.76, half=.19, off=.017, trim=.011); [g.cuff(k, t, .016, HIDE, .012) for t in (.30, .45, .60)]
    for c in (W, L_):
        S.group('boots', c, 1)
        for k in 'LR': F, s = leg[k]; S.on('Calf', 'calf'+k); [g.horn([F.at(.27, t, .008), F.at(.27, t, .035)+Z*.02+Y*.01, F.at(.27, t, .055)+Z*.075+Y*.03], .011, TRIM, m=7) for t in (.10, .22)]; c is L_ and g.toe(k, HIDE)
        S.group('boots', c, 2); [(S.on('Calf', 'calf'+k), S.stone(leg[k][0].at(0, .17, .034), leg[k][0].dir(0), .016, .013)) for k in 'LR']
def hxy(u): a = .62+1.05*u; return (sin(a)*.121, -cos(a)*.137)
def signature(g): import menderforms; menderforms.build(g)   # (28 Dec) family 5: what each of the Mender's three wears as her form
DESIGNS = {2: warden, 3: dawn, 4: ember, 5: signature}
def squeeze(a, k):
    """neighbours differ little: each number less the one before it (k at a time), low bytes then high, for deflate"""
    a = a.astype(np.int64).reshape(-1, k); d = np.diff(a, axis=0, prepend=np.zeros((1, k), np.int64)); u = (d & 0xffff).astype('<u2').T.reshape(-1); return (u & 255).astype('u1').tobytes()+(u >> 8).astype('u1').tobytes()
if __name__ == '__main__':
    import zlib; fam = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    J = {}; blob = b''; helm = None
    for sex in 'mf':
        o, groups, names, tuck = forge(sex, fam); at = {}
        for k, n in (('pos', 3), ('ch', 1), ('sh', 1), ('bi', 3), ('bw', 3), ('near', 1), ('tri', 3), ('pi', 1), ('pb', 3), ('pw', 3)): b = squeeze(np.array(o[k]), n); at[k] = [len(blob), len(o[k]), n]; blob += b
        J[sex] = dict(at=at, groups=groups, bones=names, tuck=tuck)
    h = json.dumps(J, separators=(',', ':')).encode(); raw = struct.pack('<I', len(h))+h+blob; c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw)+c.flush(); f = sys.argv[1]+f'/armour{fam}.bin'; open(f, 'wb').write(z); print(f, len(raw)//1024, 'KB, packed', len(z)//1024, 'KB')
