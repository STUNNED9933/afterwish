"""(23 Dec) The Archer's seven bows, the Corsair's cutlass and her flintlock, built with the mesh kit (common.py), by Claude Opus 5.6.
  python3 bows.py <out folder> [names]    writes <name>.glb (vertex colours, no pictures); then tools/models/pack-kit.mjs
A bow: X towards the target, Z up, the grip at the origin, the string's ends at (-0.19, 0, +-0.62), as makeBow draws it."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
OUT = sys.argv[1]; ONLY = sys.argv[2:]
NOCK = (-.19, 0, .62)
def limb(K, m, s, P, W, T, cols, n=22, seg=10):
    """one limb: P points (x, z) from the riser out, W half widths across, T half depths, s +1 up / -1 down"""
    Q = spline([(x, 0, z * s) for x, z in P], n); k = len(Q) - 1
    # a flattened, softly squared section: broad across the limb, thin front to back
    sh = [(cos(2*pi*i/seg)*(1 if abs(cos(2*pi*i/seg)) > .4 else .95), sin(2*pi*i/seg)) for i in range(seg)]
    K.tube(Q, [(key(W, j/k), key(T, j/k)) for j in range(k+1)], [cols(j/k, i) for j in range(k+1) for i in range(seg)], m, n=seg, side=(0, 1, 0), shape=sh)
    return Q
def grip(K, m, r, h, c0, c1, n=9, turns=7):
    prof = [(-1, .82), (-.9, 1), (-.45, .92), (0, 1.02), (.45, .92), (.9, 1), (1, .82)]
    K.loft([[V((r*1.15*k*cos(2*pi*i/n), r*.92*k*sin(2*pi*i/n), h*t)) for i in range(n)] for t, k in prof], [c0]*len(prof), m)
    pts = [V((r*1.17*cos(a), r*.96*sin(a), -h*.9 + 1.8*h*a/(turns*2*pi))) for a in [i*2*pi/10 for i in range(turns*10+1)]]
    K.tube(pts, (.0075, .0026), c1, m, n=4, side=(0, 0, 1))
def ring(K, m, x, z, rx, ry, h, c, n=10, s=1):
    prof = [(-.5, .8), (-.35, 1), (0, 1.14), (.35, 1), (.5, .8)]
    K.loft([[V((x+rx*k*cos(2*pi*i/n), ry*k*sin(2*pi*i/n), (z+h*t)*s)) for i in range(n)] for t, k in prof], [mix('201810', c, .45), c, mix(c, 'ffffff', .3), c, mix('201810', c, .45)], m)
def nock(K, m, s, c):
    """a horn tip the string loops over"""
    K.tube(spline([(-.192, 0, .585*s), (-.196, 0, .622*s), (-.176, 0, .655*s), (-.146, 0, .672*s)], 6), [(.0125, .0125), (.0135, .0135), (.011, .011), (.0085, .0085), (.006, .006), (.0035, .0035), (.0015, .0015)], c, m, n=7, side=(0, 1, 0))
def gem(K, m, c, h, r, col, light, d=(0, 0, 1), n=6): K.crystal(V(c)-V(d).normalized()*h*.3, d, h*.7, r, col, light, m, n=n, shoulder=.25, back=.45, root=.9, rnd=random.Random(3), mid=col)
SHAPE = [(0, .06), (.012, .15), (.004, .27), (-.045, .40), (-.125, .51), (-.192, .59)]   # a recurve
def bow(name, wood, trim, wrap, W=None, T=None, extra=None, shape=SHAPE, metal=.0, rough=.5, horn='d8c9a4', grain=.12):
    K = start(); m = K.mat('limb', metal=metal, rough=rough); g = K.mat('grip', rough=.85); t = K.mat('trim', metal=.35, rough=.34); R = random.Random(name)
    W = W or [(0, .023), (.25, .030), (.6, .025), (1, .013)]; T = T or [(0, .019), (.25, .0155), (.7, .012), (1, .0095)]
    for s in (1, -1):
        def cols(u, i, s=s):
            c = mix(wood[0], wood[1], sm(.0, .9, u)); a = i/10*2*pi
            back = max(0, -sin(a)); c = mix(c, wood[2], .55*back + grain*sin(u*46 + i*2.1))   # the belly and the back of the limb differ, with a little grain
            return c
        Q = limb(K, m, s, shape, W, T, cols)
        ring(K, t, .008, .115, .026, .029, .026, trim, s=s); ring(K, t, -.17, .565, .016, .019, .016, trim, s=s)
        nock(K, t if metal else m, s, horn)
    grip(K, g, .024, .098, wrap[0], wrap[1])
    if extra: extra(K, m, g, t, R)
    K.build(name, ao=.5, dist=.05, angle=45); export(f'{OUT}/{name}.glb')
def along(shape, s, u):
    Q = spline([(x, 0, z*s) for x, z in shape], 40); i = min(39, int(u*40)); p = V(Q[i]); d = (V(Q[i+1])-p).normalized(); return p, d, V((d.z*s, 0, -d.x*s))  # point, along, outward (towards the target)
# --- each bow
def plain(K, m, g, t, R):
    for s in (1, -1):
        for u in (.3, .36): 
            p, d, o = along(SHAPE, s, u); K.tube([p-d*.006, p+d*.006], [(.029, .0155)]*2, 'cdbb94', g, n=8, side=(0, 1, 0))
    gem(K, t, (.03, 0, 0), .03, .009, 'a8804a', 'e0c088', (1, 0, 0))
def fine(K, m, g, t, R):
    core = K.mat('gem', rough=.15)
    for s in (1, -1):
        for j, u in enumerate((.14, .24, .34, .44)):   # silver leaves laid along the front
            p, d, o = along(SHAPE, s, u); L = .06-.008*j
            for y in (-1, 1): K.plate([p+o*.012+d*L, p+o*.016+V((0, y*.026, 0)), p+o*.010-d*L*.5, p+o*.017], p+o*.017+V((0, y*.008, 0))+d*L*.2, o, .005, mix('8f9bb0', 'eef4ff', .35+.15*j), t)
        gem(K, core, (.030, 0, .115*s), .034, .010, '2b7fe0', 'bfe8ff', (0, 0, 1))
def ancient(K, m, g, t, R):
    core = K.mat('gem', rough=.2)
    for s in (1, -1):
        for y in (-1, 1):       # two swept wings off the riser, feather by feather
            for j in range(5):
                p, d, o = along(SHAPE, s, .16+.075*j); a = p+o*.008+V((0, y*.012, 0)); L = .115-.013*j
                e = a+o*(L*.62)+d*L*.75+V((0, y*.030, 0)); mid = (a+e)/2+o*.012
                K.plate([a-d*.016, mid-d*.014, e, mid+d*.012, a+d*.016], mid, (0, y, 0), .006, mix('8a6a34', 'f0d48c', .25+.14*j), t)
        for u in (.62, .74, .85):   # studs, as stars
            p, d, o = along(SHAPE, s, u); K.plate([p+o*.011+(d*cos(a)+V((0, sin(a), 0)))*(.017 if k % 2 == 0 else .007) for k, a in enumerate([i*pi/4 for i in range(8)])], p+o*.013, o, .006, 'f4dc98', t)
    gem(K, core, (.032, 0, 0), .05, .014, 'c8702a', 'ffd08a', (0, 0, 1))
def immortal(K, m, g, t, R):
    core = K.mat('gem', rough=.12)
    for s in (1, -1):
        for j, (u, L) in enumerate([(.16, .15), (.27, .125), (.38, .10), (.50, .08), (.62, .06)]):   # rays of starglass swept along the limb
            p, d, o = along(SHAPE, s, u); K.crystal(p+o*.004, o*.62+d*1.0, L, .016-.0015*j, 'e8a93a', 'fff6d8', t, n=4, shoulder=.3, root=.7, side=(0, 1, 0), flat=.55, rnd=R, mid='ffd87a', edge='fffbe8')
        for y in (-1, 1): K.crystal(V((-.17, y*.01, .56*s)), (-.35, y*.75, .55*s), .055, .009, 'e8a93a', 'fff6d8', t, n=4, shoulder=.3, rnd=R, mid='ffd87a')
    for a in range(8):            # a star on the riser, facing the target
        d = V((.25, cos(a*pi/4), sin(a*pi/4))); K.crystal((.024, 0, 0), d, .075 if a % 2 == 0 else .042, .009, 'f0b440', 'fffbe0', t, n=4, shoulder=.25, rnd=R, mid='ffe08a')
    gem(K, core, (.040, 0, 0), .035, .013, 'fff0b8', 'ffffff', (1, 0, 0))
def dragon(K, m, g, t, R):
    ember = K.mat('ember', rough=.3)
    for s in (1, -1):
        for j in range(9):        # scales lapped along the front, then horns
            u = .10+.075*j; p, d, o = along(SHAPE, s, u); w = .030-.0018*j; L = .050-.0025*j
            K.plate([p+o*.010-d*L*.35, p+o*.011+V((0, w, 0)), p+o*.019+d*L, p+o*.011-V((0, w, 0))], p+o*.021+d*L*.1, o, .003, mix('5a0f0c', 'c8321c', .25+.5*(j % 2)), m)
        for j, (u, L) in enumerate([(.2, .085), (.36, .068), (.52, .052), (.67, .04)]):
            p, d, o = along(SHAPE, s, u); P = spline([p+o*.006, p+o*(L*.55)+d*L*.15, p+o*(L*.75)+d*L*.75, p+o*(L*.62)+d*L*1.2], 6)
            K.tube(P, [.011-.0004*j, .010, .0085, .0065, .0045, .0025, .0008], ['3a2418', '5a3a22', '8a6238', 'b89058', 'dcbc84', 'f0dcb0', 'fff4d8'], t, n=6, side=(0, 1, 0))
        gem(K, ember, (.030, 0, .115*s), .036, .011, 'ff5a14', 'ffe08a', (0, 0, 1))
    gem(K, ember, (.034, 0, 0), .05, .015, 'ff4a10', 'ffd870', (0, 0, 1))
def wind(K, m, g, t, R):
    core = K.mat('gem', rough=.12)
    for s in (1, -1):
        for y in (-1, 1):
            for j in range(6):       # long pale feathers trailing back off each limb
                p, d, o = along(SHAPE, s, .20+.085*j); a = p+V((0, y*.016, 0)); L = .155-.014*j
                e = a-o*(L*.42)+d*L*.85+V((0, y*.035, 0)); mid = a+(e-a)*.55+V((0, y*.010, 0)); w = .016-.001*j; q = (e-a).normalized(); b = q.cross(V((0, y, 0))).normalized()
                K.plate([a-b*w*.4, mid-b*w, e, mid+b*w, a+b*w*.4], mid+V((0, y*.003, 0)), (0, y, 0), .003, (lambda c0: (lambda v: mix(c0, '4a9ae8', .75*sm(.4, 1, (V(v)-a).length/L))))(mix('dfeaf8', 'ffffff', R.random())), m)
        gem(K, core, (.030, 0, .115*s), .040, .010, '4ab0f0', 'e8fbff', (0, 0, 1))
    gem(K, core, (.034, 0, 0), .055, .013, '3aa4f0', 'f0fdff', (0, 0, 1))
def grove(K, m, g, t, R):
    leaf = K.mat('leaf', rough=.6)
    for s in (1, -1):
        for ph in (0, pi):      # two vines wound round the limb
            pts = []
            for i in range(61):
                u = .08+.86*i/60; p, d, o = along(SHAPE, s, u); a = ph+u*19; r = .024-.010*u; pts.append(p+(o*cos(a)*.62+V((0, sin(a), 0)))*r)
            K.tube(pts, [.0078-.0045*i/60 for i in range(61)], [mix('4a3a1c', '6f9a34', i/60) for i in range(61)], m, n=5)
        for j in range(9):
            u = .14+.09*j; p, d, o = along(SHAPE, s, u); a = j*2.4; q = (o*(.35+.65*abs(cos(a)))+V((0, sin(a), 0))).normalized(); L = .062-.003*j; f = (q*.75+d*.8).normalized(); b = f.cross(q).normalized(); a0 = p+q*.012
            K.plate([a0, a0+f*L*.35+b*L*.27, a0+f*L*.7+b*L*.2, a0+f*L+q*.006, a0+f*L*.7-b*L*.2, a0+f*L*.35-b*L*.27], a0+f*L*.5+q*.006, q, .002, mix('3f7a22', 'a4dc4a', R.random()), leaf)
        p, d, o = along(SHAPE, s, .12)
        for k in range(5):
            a = k*2*pi/5; f = (d*cos(a)+V((0, sin(a), 0))); c = p+o*.022; K.plate([c, c+f*.016+o*.004+f.cross(o)*.008, c+f*.024+o*.008, c+f*.016+o*.004-f.cross(o)*.008], c+f*.013+o*.007, o, .002, mix('fff0f6', 'f7b8d4', .3+.4*(k % 2)), leaf)
        gem(K, t, p+o*.026, .012, .006, 'f0c040', 'fff0a0', o)
def cutlass(name='w_cutlass'):
    """the Corsair's: a short broad curved blade, a brass basket, teal cord; no scabbard. Lies in XZ, tip up +Z, the edge to -X, 0.6 long, grip at the origin"""
    K = start(); st = K.mat('steel', metal=.35, rough=.3); br = K.mat('brass', metal=.4, rough=.34); wd = K.mat('grip', rough=.8)
    # blade: a curved spine, widening before the point, a bevelled edge and a fuller
    zs = [.075+.425*i/22 for i in range(23)]; R = []; C_ = []
    for i, z in enumerate(zs):
        u = i/22; bend = -.055*u**2.0+.012*u; w = key([(0, .036), (.35, .036), (.68, .046), (.85, .042), (.95, .022), (1, .002)], u); th = key([(0, .0065), (.7, .005), (1, .001)], u)
        back = bend+.016*(1 if u < .82 else 1-((u-.82)/.18)**1.5*.6); edge = back-w
        R.append([V((back, 0, z)), V((back-.002, th, z)), V((back-w*.34, th*.62, z)), V((back-w*.62, th*.95, z)), V((edge, 0, z)), V((back-w*.62, -th*.95, z)), V((back-w*.34, -th*.62, z)), V((back-.002, -th, z))])
        a = mix('8c97a6', 'c4ced8', u); C_ += [a, a, mix('6f7a88', '9fabb8', u), mix('a9b4c0', 'd8e0e8', u), 'f2f7fb', mix('a9b4c0', 'd8e0e8', u), mix('6f7a88', '9fabb8', u), a]
    K.loft(R, C_, st, smooth=False)
    # collar, guard and basket
    K.loft([[V((-.002+.026*k*cos(2*pi*i/12), .016*k*sin(2*pi*i/12), z)) for i in range(12)] for z, k in [(.05, .8), (.056, 1.1), (.066, 1.15), (.078, .95), (.088, .72)]], ['7a5a1e', 'e0b850', 'f8dc84', 'd0a040', '8a6824'], br)
    K.tube(spline([(.050, 0, .072), (.030, 0, .058), (0, 0, .055), (-.030, 0, .055), (-.056, 0, .046)], 10), [(.010, .006)]*11, 'e2bc58', br, n=7, side=(0, 1, 0))
    K.crystal((.050, 0, .072), (.6, 0, .8), .022, .008, 'c89a3c', 'ffe9a0', br, n=6, shoulder=.4, rnd=random.Random(1), mid='e8c060')
    for y, r in ((0, .0062), (.022, .0048), (-.022, .0048)):    # the bows of the basket, knuckles to pommel
        K.tube(spline([(-.050, y*.4, .048), (-.068, y, .020), (-.069, y*1.25, -.015), (-.056, y, -.052), (-.018, y*.3, -.078)], 14), [(r*1.5, r)]*15, lambda p: mix('b8872c', 'f6d678', .5+.5*sin(p.z*60)), br, n=6, side=(0, 1, 0))
    for z, x in ((.018, -.067), (-.030, -.065)):
        K.tube(spline([(x+.006, .026, z), (x-.004, .013, z), (x-.006, 0, z), (x-.004, -.013, z), (x+.006, -.026, z)], 8), [(.0055, .004)]*9, 'e8c464', br, n=5, side=(0, 0, 1))
    # grip in teal cord, brass pommel
    K.loft([[V((.017*k*cos(2*pi*i/10), .0135*k*sin(2*pi*i/10), z)) for i in range(10)] for z, k in [(.055, 1), (.02, .92), (-.02, 1.03), (-.055, .95), (-.072, 1.05)]], ['3a2214']*5, wd)
    K.tube([V((.0175*cos(a), .0142*sin(a), .048-.115*a/(8*2*pi))) for a in [i*2*pi/10 for i in range(81)]], (.0062, .0026), lambda p: mix('0f7f78', '35c0ae', .5+.5*sin(p.z*300)), wd, n=4, side=(0, 0, 1))
    K.loft([[V((.004+.024*k*cos(2*pi*i/10), .020*k*sin(2*pi*i/10), z)) for i in range(10)] for z, k in [(-.066, .55), (-.074, .9), (-.086, 1.05), (-.097, .8), (-.102, .3)]], ['7a5a1e', 'd8ae48', 'f8dc84', 'c89a3c', '7a5a1e'], br)
    K.build(name, ao=.5, dist=.05, angle=40); export(f'{OUT}/{name}.glb')
def pistol(name='w_pistol'):
    """the Corsair's flintlock, for her other hand: the barrel along +Z above the fist, the butt curling down to -X, the grip at the origin; 0.42 long"""
    K = start(); st = K.mat('steel', metal=.35, rough=.32); br = K.mat('brass', metal=.4, rough=.34); wd = K.mat('wood', rough=.62); X0 = .034; C = lambda u: mix('4a2814', '8a5230', .5+.5*sin(u))
    ring_ = lambda x, z, rx, ry, n=10, tilt=0.: [V((x+rx*cos(2*pi*i/n), ry*sin(2*pi*i/n), z+tilt*rx*cos(2*pi*i/n))) for i in range(n)]
    # stock: from under the barrel back through the fist, curling down into the butt
    S = [(X0-.010, .235, .012, .012, 0), (X0-.012, .150, .016, .0145, 0), (X0-.012, .070, .021, .017, -.05), (.012, .022, .024, .0175, -.7), (-.010, -.012, .022, .0165, -.9), (-.038, -.036, .0205, .0165, -1.1), (-.066, -.048, .022, .0185, -1.4)]
    K.loft([ring_(*q[:4], tilt=q[4]) for q in S], [C(i*2.1) for i in range(len(S))], wd)
    # butt cap, a brass ball with a rim
    K.loft([ring_(x, z, rx, ry, tilt=-1.6) for x, z, rx, ry in [(-.062, -.046, .023, .020), (-.071, -.050, .0265, .024), (-.084, -.056, .025, .0235), (-.095, -.061, .017, .016), (-.100, -.063, .005, .005)]], ['8a6824', 'f8dc84', 'e0b850', 'c89a3c', '8a6824'], br)
    # barrel: eight-sided at the breech, a flared brass muzzle with a dark bore
    P = [(.030, .0165), (.040, .0175), (.150, .0145), (.158, .0165), (.166, .0145), (.290, .0125), (.300, .0125)]
    K.loft([ring_(X0+.012, z, r, r, n=8) for z, r in P], ['5a6472', '9aa6b4', '8c97a6', 'c4ced8', '8c97a6', '9fabb8', '7a8694'], st, smooth=False)
    K.loft([ring_(X0+.012, z, r, r, n=12) for z, r in [(.288, .0140), (.296, .0165), (.312, .0160), (.338, .0205), (.350, .0255), (.356, .0240), (.352, .0165), (.330, .0100)]], ['8a6824', 'f8dc84', 'd0a040', 'e0b850', 'ffe9a0', 'c89a3c', '3a2a12', '120c08'], br)
    for z in (.105, .205): K.loft([ring_(X0-.002, z+d, .0265*k-.004*(z > .2), .0195*k-.003*(z > .2), n=12) for d, k in ((-.008, .9), (-.004, 1.06), (.004, 1.06), (.008, .9))], ['8a6824', 'f0cc68', 'f0cc68', '8a6824'], br)
    # lock: a plate on the side, the cock with its flint, the frizzen, the pan
    K.loft([[V((X0+.002+.013*a, -.0165-.004*k, z+.0*a)) for a, k in ((-1, 0), (-1, 1), (1, 1), (1, 0))] for z in (.022, .050, .092)], 'c4ced8', st, smooth=False)
    K.tube(spline([(X0+.004, -.022, .036), (X0+.026, -.021, .030), (X0+.040, -.015, .036), (X0+.044, -.010, .052)], 8), [(.0058, .0048)]*9, 'd8b04c', br, n=6, side=(0, 1, 0))
    K.crystal((X0+.043, -.009, .050), (-.25, .1, 1), .020, .0055, '3a3a42', '9a9aa8', st, n=5, shoulder=.5, rnd=random.Random(4), mid='5a5a66')
    K.tube(spline([(X0+.014, -.019, .088), (X0+.030, -.015, .084), (X0+.043, -.012, .090)], 6), [(.0070, .0030)]*7, 'c4ced8', st, n=6, side=(0, 1, 0))
    # guard and trigger
    K.tube(spline([(X0-.032, 0, .088), (X0-.052, 0, .070), (X0-.056, 0, .046), (X0-.044, 0, .024), (X0-.034, 0, .016)], 12), [(.0055, .0028)]*13, 'e2bc58', br, n=6, side=(0, 1, 0))
    K.tube(spline([(X0-.028, 0, .056), (X0-.040, 0, .050), (X0-.047, 0, .053)], 5), [(.0028, .0028)]*6, 'c4ced8', st, n=5, side=(0, 1, 0))
    # teal cord round the wrist of it, as on her cutlass
    for z, x in ((.030, .018), (.022, .010), (.014, .003)): K.tube([V((x+.0255*cos(a), .0195*sin(a), z-.8*.0255*cos(a))) for a in [2*pi*i/14 for i in range(15)]], (.0036, .0030), '1f9f94', wd, n=5, side=(0, 0, 1))
    K.build(name, ao=.5, dist=.04, angle=40); export(f'{OUT}/{name}.glb')
BOWS = {
  'w_bow': lambda: bow('w_bow', ('7a4a26', '9c6a3a', 'c89a62'), 'b89a68', ('3a2416', '6a452a'), extra=plain),
  'w_bow_fine': lambda: bow('w_bow_fine', ('2a2028', '4a3a48', '6a5a70'), 'c8d2e2', ('1c2a48', '4a6aa0'), extra=fine, horn='dfe8f4', grain=.06),
  'w_bow_ancient': lambda: bow('w_bow_ancient', ('6a4a22', 'a88444', 'd8b872'), 'e8cc84', ('4a2414', '8a5230'), extra=ancient, metal=.25, rough=.42, horn='f4e0a8', grain=.08),
  'w_bow_immortal': lambda: bow('w_bow_immortal', ('f4ead4', 'fffaf0', 'ffd870'), 'ffd25a', ('8a5a30', 'c89a60'), extra=immortal, metal=.15, rough=.35, horn='ffe08a', grain=.05),
  'w_bow_dragon': lambda: bow('w_bow_dragon', ('3a0c0c', '7a1a14', '2a0808'), 'c88a3a', ('1c1210', '4a2a20'), extra=dragon, rough=.45, horn='f0dcb0', grain=.08),
  'w_bow_wind': lambda: bow('w_bow_wind', ('d4e2f4', 'f6faff', '9cc4ee'), 'b8d4f0', ('3a5a8a', '8ab4e0'), extra=wind, rough=.4, horn='ffffff', grain=.05),
  'w_bow_grove': lambda: bow('w_bow_grove', ('5a4020', '7a6a30', '9a8a4a'), 'c8a850', ('2f4a1c', '6a9a3a'), extra=grove, rough=.7, horn='b8d870', grain=.2),
  'w_cutlass': cutlass, 'w_pistol': pistol }
for n, f in BOWS.items():
    if not ONLY or n in ONLY: f()
