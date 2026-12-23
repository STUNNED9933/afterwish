"""(23 Dec) Worn armour, family 1 "Wayfarer's steel" (tiers 10, 30, 50), fitted to both bodies with fit.py, by Claude Opus 5.6.
  nice python3 armour.py <out folder>      writes armour1.bin (read by src/render/armour.js)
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
        s.add(vs, fs, ch, lambda p: .8+.35*min(1, (p-root).length/L), bone)
    def on(s, skin, rigid=False):
        """what follows hangs from the skin moved by these bones; rigid: it moves as one stiff piece, not bent with the skin (a name: with every other piece of that name)"""
        s.skin = skin; s.count = getattr(s, 'count', 0)+1; s.rigid = rigid if isinstance(rigid, str) else s.count if rigid else 0
    def near(s, skin):
        if skin not in s.kds:
            import re; ok = [i for i, d in enumerate(s.b.dom) if re.search(skin, d)]; t = KDTree(len(ok)); [t.insert(s.b.pv[i], i) for i in ok]; t.balance(); s.kds[skin] = t
        return s.kds[skin]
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
                w = {bone: 1.} if bone else stiff[rg] if rg else pull(p, skin, 24)
                w = sorted(w.items(), key=lambda q: -q[1])[:3]; tot = sum(q[1] for q in w); memo[i] = (near, [(a, x/tot) for a, x in w])
            res.append((p, n, g['ch'][i], sh, *memo[i]))
        return res, tri
def forge(sex):
    b = Body(sex); S = Smith(b); B = b.B; f = sex == 'f'; X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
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
        S.on('Clavicle|Spine|Neck|Upperarm'); fn = lambda u, v: (lambda a: lay(a, q0+((q1(a) if callable(q1) else q1)-q0)*v, off+lift*v-(dip(a)*v*v if dip else 0)))(-pi+gap+(2*pi-2*gap)*u+a0+pi*0)
        return S.shell(fn, 40, nv, ch, trim=trim, sides='tb' if not gap else 'lrtb', closed=not gap, flip=True)
    # ================================================================ shoulders and arms
    def pauldron(k, t0, t1, h0, h1, ch, off=.012, flare=.010, trim=.010, fr=.23, bk=.23, rise=0.):
        S.on('Upperarm|Clavicle', 'cap'+k if t0 < .03 else True); F, s = arm[k]; fn = lambda u, v: (lambda uu, t: F.at(uu, t, off+flare*v**2+rise*(1-v)*ga(uu, .12)))((-bk+(fr+bk)*u)*(1-.10*(1-v)), t0+(t1-t0)*v+(.018*(1-v))*abs(2*u-1)**2)
        return S.shell(fn, 12, 4, ch, trim=trim, sides='tlr', flip=s > 0)
    def bracer(k, ch, plate=True, a=.30, z=.86):
        S.on('Forearm')
        F, s = arm[k+'f']; S.shell(lambda u, v: F.at(-.5+u, a+(z-a)*v, .009+.004*v), 18, 5, HIDE if plate else ch, closed=True, flip=s < 0, trim=.010, sides='tb', tch=TRIM if not plate else HIDE)
        if plate: S.shell(lambda u, v: F.at((-.19+.38*u)*(1-.35*v**2), a+.02+(z-a-.05)*v, .017+.003*(1-abs(2*u-1))), 8, 6, ch, trim=.008, flip=s < 0)
    # ---- the Warrior: breast and back, lames, two shoulders
    def cuirass(ch, lo=-.425, hi=-.145, keel=.012, off=.013, trim=.013, fr=.225, seam=True):
        S.on('Pelvis|Hip|Waist|Spine')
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
    mantle(.095, big, CLOTH, off=.014, trim=.014, lift=.003, nv=7, gap=.10); S.on('Pelvis|Hip|Waist|Spine'); S.shell(lambda u, v: trunk.at(-.5+u, -.43+(.115-.03*ga((u-.5)*2, .2))*v, .011), 40, 4, HIDE, closed=True, trim=.010, sides='tb')
    for s in (1, -1): S.shell(lambda u, v, s=s: (trunk if v < .62 else hips).at(s*(.028+.075*u), -.165-.47*v-.022*(1-abs(2*u-1))*(v > .99), .017+.004*v), 4, 14, CLOTH, trim=.009, flip=s > 0, sides='lrt')
    S.on('Spine|Clavicle|Neck', True); S.stone(lay(0, .150, .026)+V((0, -.022, -.030)), (0, -1, .25), .020, .014)
    for k in 'LR': pauldron(k, .010, .105, 0, 0, CLOTH, off=.013, flare=.010, trim=.010, fr=.24, bk=.24); bracer(k, CLOTH, plate=False, a=.35)
    S.group('chest', M, 1); belt(-.425, .024, .020, ch=TRIM); buckle(-.425, .026, .018)
    for k in 'LR': pauldron(k, .010, .062, 0, 0, PLATE, off=.022, flare=.004, trim=.009, fr=.19, bk=.19)
    S.group('chest', M, 2); S.on('Clavicle|Spine|Neck|Upperarm')
    for s in (1, -1):
        for a, L in ((.55, .055), (.95, .065), (1.35, .055)): S.leaf(lay(s*a, .165, .018), V((s*sin(a), -cos(a), .55)), V((0, 0, 1)), L, .012, ch=TRIM)
    # ================================================================ boots
    def greave(k, ch, hi=.02, lo=.80, half=.27, off=.010, trim=.011):
        S.on('Calf', True); F, s = leg[k]; S.shell(lambda u, v: F.at((-half+2*half*u)*(1-.22*v**1.5), hi+(lo-hi)*v-(.055*(1-abs(2*u-1))*(1-v)), off+.012*ga((u-.5)*2, .16)*sin(pi*min(1, .15+v))+.008*(1-v)**4), 12, 9, ch, trim=trim, flip=s < 0)
    def cuff(k, v, w, ch, off=.008): S.on('Calf'); F, s = leg[k]; S.bead([F.at(i/28, v, off) for i in range(28)], [F.dir(i/28) for i in range(28)], w, .005, ch, closed=True)
    def cop(k, ch, r=.052):
        S.on('Calf|Thigh', True)
        F, s = leg[k]; c = F.at(0, -.03, -.016); n = -Y
        S.shell(lambda u, v: c+V((cos(2*pi*u)*sin(v*1.35)*r*1.0, -cos(v*1.35)*r*.85+.012, sin(2*pi*u)*sin(v*1.35)*r*1.25)), 12, 4, ch, closed=True, trim=.008, sides='t', flip=True); S.stone(c+V((0, -r*.85+.012, 0)), n, .010, .008, sides=4)
    def toe(k, ch):
        S.on('Foot|Toe')
        F, s = foot[k]
        for t0, t1, o in ((.040, .080, .013), (.070, .112, .010), (.102, .146, .007)): S.shell(lambda u, v: F.at(-.24+.48*u, t0+(t1-t0)*v, o+.002*v), 8, 2, ch, trim=.006, sides='t', flip=s > 0)
    S.group('boots', W)
    for k in 'LR': greave(k, PLATE); cuff(k, .02, .024, HIDE); cuff(k, .45, .020, HIDE); cuff(k, .72, .018, HIDE); cop(k, PLATE); toe(k, PLATE)
    S.group('boots', W, 1)
    for k in 'LR':
        S.on('Calf|Thigh', True); F, s = leg[k]
        for q in (-1, 1): S.leaf(F.at(q*.13, -.045, .016), F.dir(q*.25)*.9+Z*.55+Y*.4, F.dir(q*.13), .062, .015, ch=TRIM)
    L_ = ('archer', 'rogue', 'mage'); S.group('boots', L_)
    for k in 'LR': S.on('Calf|Thigh'); F, s = leg[k]; S.shell(lambda u, v, F=F: F.at(-.5+u, -.035+.80*v+(.035*cos(2*pi*(u-.5))*(1-v)**3)*-1, .007+.012*(1-v)**5), 24, 9, HIDE, closed=True, trim=.013, sides='b', flip=s < 0); greave(k, PLATE, hi=.13, lo=.70, half=.15, off=.015, trim=.008); cuff(k, .30, .016, HIDE, .012); cuff(k, .56, .016, HIDE, .012)
    S.group('boots', L_, 1)
    for k in 'LR': toe(k, HIDE); S.on('Calf|Thigh', True); F, s = leg[k]; S.stone(F.at(0, .035, .022), F.dir(0), .011, .009)
    for c in (W, L_):
        S.group('boots', c, 2)
        for k in 'LR':
            S.on('Calf', True); F, s = leg[k]
            for h, L in ((.10, .066), (.19, .054)): S.leaf(F.at(.25, h, .010), F.dir(.27)*.75+Z*.75+Y*.25, F.dir(.02), L, .013, ch=TRIM)
    # ================================================================ heads (0 the jaw's hinge; brow .13, crown .20)
    C = V((0, .006, .085)); hx, hy, hz = .121, .137, .132
    def dome(a, e, k=1., off=0.): """bearing a (0 front), elevation e"""; return C+V((sin(a)*cos(e)*(hx*k+off), -cos(a)*cos(e)*(hy*k+off), sin(e)*(hz*k+off)))
    H = 'Head'
    def ringband(e, w, h, ch, off=.004, n=40, a0=-pi, a1=pi, tilt=None): 
        P = [dome(a0+(a1-a0)*i/n, e(a0+(a1-a0)*i/n) if callable(e) else e, 1, off) for i in range(n if a1-a0 > 6.2 else n+1)]; S.bead(P, [(p-C) for p in P], w, h, ch, closed=a1-a0 > 6.2, bone=H)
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
        a = (2*u-1)*lin([(0, 2.05), (.3, 2.22), (.62, 2.36), (.85, 2.75), (1, pi)], v); e = -.95+(pi/2+.95)*v; w = pi+a; p = dome(w, e, 1, .008+.010*sin(pi*v)); back = max(0, -cos(w)) ; p.y += .060*ga(v-.74, .16)*back**2+.007*sin(a*5)*back*ga(v-.35, .3); p.z += .012*ga(v-.95, .2); 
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
    # ---- pack
    names = b.names; out = dict(pos=[], ch=[], sh=[], bi=[], bw=[], near=[], tri=[]); groups = []; tuck = {}
    for g in S.G:
        res, tri = S.finish(g); v0 = len(out['ch']); t0 = len(out['tri'])
        for p, n, ch, sh, near, w in res:
            out['pos'] += [round(-p.x*16000), round(p.z*16000), round(-p.y*16000)]; out['ch'].append(ch); out['sh'].append(max(0, min(255, round(sh*160)))); w = w+[(names[0], 0)]*(3-len(w)); ws = [round(x*255) for _, x in w]; ws[0] += 255-sum(ws); out['bi'] += [names.index(a) for a, _ in w]; out['bw'] += ws; out['near'].append(near)
        for t in tri: out['tri'] += [t[0], t[1], t[2]]
        groups.append(dict(slot=g['slot'], cls=list(g['cls']), lv=g['lv'], v=[v0, len(res)], t=[t0, len(tri)*3])); print(sex, g['slot'], g['cls'], g['lv'], len(res), 'points', len(tri), 'triangles', flush=True)
        if g['slot'] == 'helm' and g['lv'] == 0:    # how far out from the skull each bearing is covered, so hair under it can be tucked in
            T = BVHTree.FromPolygons(g['v'], g['f']); O = V((0, .006, .085)); grid = []
            for j in range(13):
                e = -pi/2+pi*j/12
                for i in range(32): a = 2*pi*i/32; h = T.ray_cast(O, V((sin(a)*cos(e), -cos(a)*cos(e), sin(e))), .5); d = h[3] if h[0] is not None else 0; d = d or (.118+.012*abs(cos(a)) if g['cls'][0] == 'rogue' and e > .4 else 0); grid.append(round(d*1000))   # (a fringe is held down under the hood's brow band too)
            tuck[g['cls'][0]] = grid
    return out, groups, names, tuck
def squeeze(a, k):
    """neighbours differ little: each number less the one before it (k at a time), low bytes then high, for deflate"""
    a = a.astype(np.int64).reshape(-1, k); d = np.diff(a, axis=0, prepend=np.zeros((1, k), np.int64)); u = (d & 0xffff).astype('<u2').T.reshape(-1); return (u & 255).astype('u1').tobytes()+(u >> 8).astype('u1').tobytes()
if __name__ == '__main__':
    import zlib
    J = {}; blob = b''; helm = None
    for sex in 'mf':
        o, groups, names, tuck = forge(sex); at = {}
        for k, n in (('pos', 3), ('ch', 1), ('sh', 1), ('bi', 3), ('bw', 3), ('near', 1), ('tri', 3)): b = squeeze(np.array(o[k]), n); at[k] = [len(blob), len(o[k]), n]; blob += b
        J[sex] = dict(at=at, groups=groups, bones=names, tuck=tuck)
    h = json.dumps(J, separators=(',', ':')).encode(); raw = struct.pack('<I', len(h))+h+blob; c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw)+c.flush(); f = sys.argv[1]+'/armour1.bin'; open(f, 'wb').write(z); print(f, len(raw)//1024, 'KB, packed', len(z)//1024, 'KB')
