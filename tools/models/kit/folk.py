"""(23 Dec) Townsfolk built with the mesh kit (common.py), by Claude Opus 5.6: a grown body, a face, hair, clothes and what
they carry, from a short description each (PEOPLE at the end). Our own designs.
  python3 folk.py <out folder> [names]     writes <name>.json (mesh, colours, weights) for tools/models/rig-folk.mjs
Blender axes: faces -Y, Z up, metres, 1.76 m tall, arms a little out from the sides."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import noise as NZ
OUT = sys.argv[1]; ONLY = sys.argv[2:]
WIDE = 1.15
bl = lambda a, b, t: {a: 1-t, b: t}
SH, EL, WR = V((.165, 0, 1.385)), V((.262, .012, 1.130)), V((.330, -.030, .905))
def wtorso(p):
    if p.z < 1.06: return bl('hips', 'spine', sm(.97, 1.08, p.z))
    if p.z < 1.42: return bl('spine', 'chest', sm(1.12, 1.25, p.z))
    return bl('chest', 'neck', sm(1.45, 1.50, p.z))
def warm(p):
    S = '.L' if p.x > 0 else '.R'; q = V((abs(p.x), p.y, p.z)); a = (EL-SH).normalized(); b = (WR-EL).normalized()
    c = sm(-.05, .05, (q-SH).dot(a)); e = sm(-.045, .045, (q-EL).dot((a+b).normalized())); h = sm(-.02, .025, (q-WR).dot(b))
    return {'chest': 1-c, 'upperarm'+S: c*(1-e), 'forearm'+S: c*e*(1-h), 'hand'+S: c*e*h}
def wleg(p):
    S = '.L' if p.x > 0 else '.R'; c = sm(.96, .84, p.z); k = sm(.54, .44, p.z); f = sm(.125, .075, p.z)
    return {'hips': 1-c, 'thigh'+S: c*(1-k), 'shin'+S: c*k*(1-f), 'foot'+S: c*k*f}
def wskirt(p):
    k = sm(1.0, .60, p.z)*.88; l = .14+.72*sm(-.17, .17, p.x); d = sm(.52, .28, p.z)*.35   # both legs share the cloth between them, or a stride pulls it flat
    return {'hips': 1-k, 'thigh.L': k*l*(1-d), 'thigh.R': k*(1-l)*(1-d), 'shin.L': k*l*d, 'shin.R': k*(1-l)*d}
HEAD = {'head': 1}
def person(name, f=True, build=1.0, tall=1.0, age=.2, skin='e8b896', hair='6a4426', style='bun', eye='5a4a2a', top='7a3a4a', under='efe4cf', skirt='4a3a5a', apron=None, trim='c8a860',
           legs='3a3228', boots='4a3222', belt='5a3a22', sleeves='long', kind='dress', hat=None, beard=None, shawl=None, props=(), seed=1, belly=0, gloves=None, nose=1.0, nosew=1.0, eyes=1.0, smile=.5, brow=1.0, round_=.4, chin=1.0):
    K = start(); R = random.Random(seed); N = np.random.RandomState(seed)
    M = dict(skin=K.mat('skin', rough=.65), cloth=K.mat('cloth', rough=.9), lea=K.mat('leather', rough=.65), hair=K.mat('hair', rough=.6), eye=K.mat('eye', rough=.3), met=K.mat('metal', metal=.3, rough=.4))
    SK = C(skin)
    # cloth is never one flat colour: a soft worn mottling, warmer where light, bluer where dark
    def weave(c, p, k=.05):
        q = V((p[0]*9+seed, p[1]*9, p[2]*7)); n = NZ.noise(q)*.6+NZ.noise(q*2.7)*.4; w = 1+k*sin(p[0]*230+p[2]*31)*sin(p[2]*260+p[1]*40)+.26*n; return C(c)*.86*w*np.array([1+.05*n, 1, 1-.07*n])
    # ------------------------------------------------ head
    HZ, HH, HY = 1.492, .243, -.012; jw = (.92 if f else 1.06)*(1+.10*round_)*chin; chub = 1+.10*belly+.09*round_+.05*age; ck = 1+.05*round_
    hp = [(0, (.018*jw, .078, .000)), (.035, (.030*jw, .083, .012)), (.09, (.042*jw, .084, .028)), (.18, (.055*jw*chub, .083, .050)), (.30, (.065*(.96 if f else 1)*chub, .083, .074)), (.45, (.072*ck, .083, .092)), (.58, (.0745*(ck+1)/2, .086, .099)), (.70, (.0735, .084, .099)), (.80, (.067, .074, .091)), (.89, (.053, .055, .072)), (.96, (.031, .032, .044)), (1, (.004, .004, .006))]
    ns = (1.0 if f else 1.30)*nose; W_ = nosew*(1.12 if f else 1.3); br = .3 if f else 1
    def disp(x, h):
        ax = abs(x); d = 0; nz = (.0025+.0155*ns*sm(.55, .355, h))*sm(.302, .345, h)*sm(.62, .54, h); d += nz*ga(x, (.0066+.0046*sm(.46, .35, h))*W_)+.0030*nosew*ga(x, .0095*W_)*ga(h-.342, .020)
        d += .0040*ns*ga(ax-.0105*W_, .0065)*ga(h-.330, .022) - .0066*ga(ax-.032, .021)*ga(h-.485, .060) + .0040*br*ga(ax-.030, .028)*ga(h-.575, .035)
        d += (.0042 if f else .0035)*ga(ax-.045, .022)*ga(h-.37, .07) - ((.0004 if f else .0014)+.0035*age)*ga(ax-.045, .014)*ga(h-.22, .07)
        lp = (1.15 if f else 1)*(1-.55*max(0, age-.4)); sm_ = .021*smile*min(1.6, ax/.02)**2; d += .0056*lp*ga(x, .022+.004*smile)*ga(h-.226-sm_, .016)+.0066*lp*ga(x, .018+.004*smile)*ga(h-.176-sm_, .017)-.0036*ga(x, .026)*ga(h-.202-sm_, .007)-.0035*ga(x, .024)*ga(h-.128, .022)+(.0035 if f else .0055)*ga(x, .020)*ga(h-.055, .04)
        d += (.0022+.0030*round_)*(1-.3*age)*ga(ax-.042, .022)*ga(h-.360-.02*smile, .065) + .0065*age*ga(ax-.044, .017)*ga(h-.135, .05) - .0045*age*ga(ax-.050, .013)*ga(h-.27, .05) + .0028*age*ga(ax-.031, .014)*ga(h-.405, .016)   # apple cheeks; an old face's jowls, hollows and bags
        d -= .0038*age*ga(ax-.036-.02*(.33-h), .005)*ga(h-.27, .06)          # the lines beside the mouth
        return d
    def hs(a, h, off=0):
        w, fr, b = key(hp, h); c, s = cos(a), sin(a); x = w*math.copysign(abs(s)**.92, s); y = -(fr if c > 0 else b)*math.copysign(abs(c)**(.80 if c > 0 else 1), c)
        if c > 0: y -= disp(x, h)
        p = V((x, y+HY, HZ+HH*h))
        if off: n = V((s/max(w, .02), -c/max(fr if c > 0 else b, .02), 0)).normalized()*(1-sm(.70, 1, h)); n.z = sm(.6, 1, h)*1.1; p += n.normalized()*off
        return p
    def face(x, h, off=0):
        lo, hi = -1.5, 1.5
        for _ in range(22):
            m = (lo+hi)/2
            if hs(m, h).x < x: lo = m
            else: hi = m
        p = hs((lo+hi)/2, h); p.y -= off; return p
    fc = [0, .05, .10, .155, .215, .28, .35, .425, .51, .61, .73, .87, 1.04, 1.25, 1.5, 1.85, 2.25, 2.7]; cols = [-a for a in fc[:0:-1]]+fc+[pi]
    rows = [0, .03, .06, .095, .128, .155, .172, .188, .202, .214, .228, .245, .27, .30, .318, .334, .352, .38, .415, .45, .48, .51, .54, .575, .61, .66, .73, .80, .87, .93, .975, 1]
    lipc = SK*np.array([.92, .52, .50])*(1-.12*age) if f else SK*np.array([.80, .58, .54])
    def skc(a, h):
        x = hs(a, h).x; ax = abs(x); c = SK*(.90+.12*sm(.2, .7, h))
        if cos(a) > 0:
            sml = .021*smile*min(1.6, ax/.02)**2; lip = min(1, 1.25*ga(x, .0205+.005*smile)*(ga(h-.224-sml, .012 if age > .6 else .014)+ga(h-.178-sml, .013 if age > .6 else .016)))*(.95 if f else .75); c = c*(1-lip)+lipc*lip; c = c*(1-.6*ga(x, .023+.005*smile)*ga(h-.2015-sml, .0065))
            b = min(.8, (.52 if f else .40)*ga(ax-.046, .021)*ga(h-.355, .07)+(.30+.2*age)*ga(x, .013*W_)*ga(h-.345, .032)+.14*ga(x, .03)*ga(h-.05, .05)); c = c*(1-b)+SK*np.array([1.02, .56, .46])*b; n = NZ.noise(V((x*38+seed, h*9, 0))); c = c*(1+.07*n)
            c = c*(1-(.34*ga(ax-.030, .020)*ga(h-.525, .030)+.30*ga(x, .012)*ga(h-.300, .016)+.12*ga(x, .02)*ga(h-.13, .02))*np.array([.55, .8, .75]))
            fold = ga(ax-.031-.055*max(0, .345-h), .0042)*sm(.36, .32, h)*sm(.13, .20, h); bag = ga(ax-.033, .015)*ga(h-.418+.012*(ax/.03-1)**2, .007); brow_ = ga(x, .034)*(ga(h-.665-.004*sin(x*160), .006)+ga(h-.705+.004*sin(x*130), .006)+.8*ga(h-.745, .006))
            foot = ga(ax-.063, .009)*(ga(h-.500, .006)+ga(h-.478, .005)+ga(h-.455, .005)); lipl = ga(ax-.024-.004*smile, .004)*ga(h-.19+.02*(1-smile), .03)
            c = c*(1-np.array([.62, .92, .95])*min(1, (.10+.50*age**1.3)*fold+(.05+.45*age**1.5)*bag+.55*max(0, age-.3)**1.2*brow_+.50*max(0, age-.25)*foot+.45*max(0, age-.3)*lipl+.10*smile*fold))
        return c*(1-.30*sm(.12, 0, h))
    K.bone = HEAD; K.aok = .75
    K.loft([[hs(a, h) for a in cols] for h in rows], [skc(a, h) for h in rows for a in cols], M['skin'])
    for s in (1, -1):
        e = V((s*.0735, HY+.010, HZ+HH*.43)); er = .92+.16*age; K.loft([[e+V((s*k*.016*er, .017*er*r*cos(2*pi*i/10)+.006*k+.004*sin(2*pi*i/10), .031*er*r*sin(2*pi*i/10))) for i in range(10)] for k, r in ((-.4, .7), (.5, .95), (1, 1), (1.05, .8), (.6, .5))], [SK*np.array([.8, .6, .55]), SK*np.array([.96, .87, .84]), SK*np.array([.98, .87, .83]), SK*np.array([.92, .62, .56]), SK*np.array([.62, .36, .32])], M['skin'])
    # eyes, a little larger than life: they must read from afar
    K.face = (0, -1, 0); K.aok = .2; HD, HL = mix(hair, '120c0a', .45), mix(hair, 'ffffff', .28)
    for s in (1, -1):
        cx, ch, hw = .0335, .480, (.0236 if f else .0214)*eyes; op = 1-.34*age; X = lambda u: s*(cx+hw*u)
        top_ = lambda u: ch+0.0040+.050*op*(max(0, 1-abs(u)**2.1))**.75+.010*u; bot = lambda u: ch+.0040-.030*op*(max(0, 1-abs(u)**2.4))**.9+.010*u
        nu, nv = 10, 4; K.add([face(X(-1+2*i/nu), bot(-1+2*i/nu)+(top_(-1+2*i/nu)-bot(-1+2*i/nu))*j/nv, .0012) for j in range(nv+1) for i in range(nu+1)], [(j*(nu+1)+i, j*(nu+1)+i+1, (j+1)*(nu+1)+i+1, (j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)], [mix('e8e2d8', '8f8d94', max(0, j/nv-.40)*1.7) for j in range(nv+1) for i in range(nu+1)], M['eye'])
        n = 14; rr = [0, .45, .47, .86, 1.0]; vs = []; cc = []
        for r in rr:
            for i in range(n):
                a = 2*pi*i/n; u = (.0137*eyes*r*cos(a))/hw-.03; h = ch+.0085+(.0137*eyes*1.10*r*sin(a))/HH; h = min(top_(u)-.001, max(bot(u)+.0015, h)); vs.append(face(X(u), h, .0019)); cc.append(C('140d0a') if r < .46 else mix(mix(eye, 'ffffff', .28), mix(eye, '000000', .35), .5+.6*sin(a)) if r < .9 else mix(eye, '000000', .6))
        K.add(vs, [(q*n+i, q*n+(i+1) % n, (q+1)*n+(i+1) % n, (q+1)*n+i) for q in range(4) for i in range(n)], cc, M['eye'])
        K.add([face(X(-.20*s)+dx, ch+.0205+dz, .0025) for dx, dz in ((-.0021, 0), (0, -.0085), (.0021, 0), (0, .0085))], [(0, 1, 2, 3)], 'ffffff', M['eye'])
        def band(us, lo, hi, off, col):
            v = [face(X(u), lo(u), off) for u in us]+[face(X(u), hi(u), off+.0006) for u in us]; k = len(us); K.add(v, [(i, i+1, k+i+1, k+i) for i in range(k-1)], col, M['eye'])
        us = [-1.04+2.20*i/11 for i in range(12)]; cl = lambda u: max(-1, min(1, u))
        band(us, lambda u: top_(cl(u))-.004, lambda u: top_(cl(u))+(.004 if f else .002)+(.010*(1-.6*age) if f else .004)*sm(-1, .5, u)*sm(1.17, .7, u), .0024, mix('3a2418', '0c0806', .6 if f else .3))
        band(us[1:-1], lambda u: top_(cl(u))+.022-.010*age, lambda u: top_(cl(u))+.0275-.010*age, .0012, SK*np.array([.66, .48, .44]))
        band(us[1:-1], lambda u: bot(cl(u))-.004, lambda u: bot(cl(u))+.0015, .0020, SK*np.array([.62, .45, .42]))
        ub = [-1.12+2.55*i/9 for i in range(10)]; t = (.0105 if f else .0185)*brow; bh = lambda u: .598+.012*sm(-1.1, .1, u)-.030*sm(.2, 1.45, u)
        band(ub, lambda u: bh(u)-t*sm(1.5, -.4, u), lambda u: bh(u)+t*sm(1.55, -.2, u)*sm(-1.35, -.9, u), .0036, mix(hair, '1a100a', .35))
    K.face = None; K.aok = 1
    K.bone = lambda p: bl('neck', 'head', sm(1.50, 1.56, p.z)) if p.z > 1.47 else bl('chest', 'neck', sm(1.42, 1.47, p.z)); nk = .92 if f else 1.12
    K.loft([[V((w*nk*cos(2*pi*i/16), y+d*nk*sin(2*pi*i/16), z)) for i in range(16)] for z, w, d, y in ((1.40, .085, .068, .010), (1.44, .062, .058, .010), (1.47, .051, .053, .010), (1.50, .049, .052, .008), (1.53, .050, .054, .010), (1.56, .050, .056, .014))], [SK*.80, SK*.80, SK*.78, SK*.74, SK*.70, SK*.6], M['skin'])
    # ------------------------------------------------ hair
    K.bone = HEAD; hm = M['hair']
    hl = lambda a: key([(0, .83), (.5, .81), (.85, .72), (1.05, .54), (1.3, .46), (1.65, .40), (2.0, .20), (2.5, .10), (pi, .08)], abs(a))
    def cap(off=.013, lo=None, col=None):
        ca = [2*pi*i/30-pi for i in range(30)]; L_ = lo or hl; ts_ = (0, .1, .25, .45, .65, .82, .94, 1)
        K.loft([[hs(a, L_(a)+(1-L_(a))*t, .0015+off*sm(0, .25, t)) for a in ca] for t in ts_], [(mix(HD, hair, .3+.6*t)*(1+.10*sin(a*13+t*3))) if col is None else C(col)*(.8+.2*t) for t in ts_ for a in ca], hm if col is None else M['cloth'])
    def lock(P, w, th, seg=7, shade=1):
        Q = [hs(*p) if not isinstance(p, V) else p for p in P]; S = [V(q) for q in spline(Q, seg)]; ctr = V((0, HY+.01, HZ+HH*.55)); RR = []; cs = []; sec = [(1, 0), (.45, .8), (-.45, .8), (-1, 0), (-.4, -.6), (.4, -.6)]
        for k, p in enumerate(S):
            t = k/seg; d = (S[min(k+1, seg)]-S[max(k-1, 0)]).normalized(); o = p-ctr; o = (o-d*o.dot(d)).normalized(); b = d.cross(o); ww = w*(.42+.58*sm(0, .35, t))*(1-sm(.55, 1.0, t)**1.3)+.0008; tt = th*(.6+.4*sm(0, .3, t))*(1-sm(.6, 1, t))+.0006
            RR.append([p+b*(x*ww)+o*(y*tt) for x, y in sec])
            for x, y in sec: cs.append(mix(mix(HD, hair, sm(0, .4, t+.15)), HL, .25*(y > .5)+.30*sm(.5, 1, t))*shade*(1 if y >= 0 else .6)*(1.08 if x > .3 else .94))
        K.loft(RR, cs, hm)
    J = lambda x: R.uniform(-x, x); covered = hat and hat[0] in ('scarf', 'hood', 'cap', 'veil', 'straw')
    def dome(x, ph, off):
        ph = math.radians(ph); k = sqrt(max(.02, 1-(x/.078)**2)); n = V((x/.078, -cos(ph)*k, sin(ph)*k)).normalized(); return V((x, HY+.006-.092*cos(ph)*k, HZ+HH*.60+.098*sin(ph)*k))+n*off
    def swept(part=.0, low=.40, wide=.022, lift=.016):       # from a parting over to the sides and back
        for s in (1, -1):
            for j, (p0, h1, a1) in enumerate(((40, .60, 1.05), (52, .56, 1.30), (66, .52, 1.60), (82, .50, 1.95), (100, .50, 2.30), (120, .46, 2.65), (140, .44, 2.95))):
                a = s*a1; lock([dome(part+s*.004, p0, .006), dome(part+s*.034, p0+3, lift+.004), hs(a*.93, .78, lift), hs(a, (h1+.72)/2, lift*.9), hs(a*1.03, max(low, h1-.10), lift*.6)], wide, .009, seg=7, shade=.96+J(.09))
    def bunch(c, r, k=9, sq=.85):                      # a coiled bun
        K.loft([[V(c)+V((r*cos(2*pi*i/12)*cos(q), r*sq*sin(2*pi*i/12)*cos(q), r*sq*sin(q))) for i in range(12)] for q in [(-.5+j/6)*pi*.96 for j in range(7)]], [mix(HD, hair, .3+.1*j) for j in range(7)], hm)
        for i in range(k):
            a = i*2*pi/k; lock([V(c)+V((cos(a)*r*.9, sin(a)*r*.7, -r*.6)), V(c)+V((cos(a+.6)*r*1.08, sin(a+.6)*r*.92, 0)), V(c)+V((cos(a+1.3)*r*.7, sin(a+1.3)*r*.6, r*.75)), V(c)+V((cos(a+2)*r*.2, sin(a+2)*r*.2, r*.95))], r*.36, r*.22, seg=6, shade=.95+J(.12))
    if covered and style in ('bun', 'nape', 'braid', 'braids', 'long'):       # under a hat only the front, the temples and the nape show
        cap(.008)
        for s in (1, -1):
            for j, (h0, a1, h1, w) in enumerate(((.86, .70, .73, .030), (.88, .98, .62, .030), (.84, 1.18, .46, .026), (.78, 1.42, .30, .024))): lock([hs(s*.02, h0+.02, .006), hs(s*a1*.5, h0, .015), hs(s*a1, h1+.04, .015), hs(s*(a1+.14), h1-.12, .006)], w, .008, seg=8, shade=.98+.03*j)
        if hat[0] in ('cap', 'veil', 'straw'):
            for i in range(9): a = pi-1.5+3*i/8; lock([hs(a, .62, .012), hs(a, .38, .018), hs(a, .12, .014)], .026, .010, shade=.95+J(.08))
    elif style in ('bun', 'nape', 'braid', 'braids', 'long', 'topknot'):
        cap(); swept(part=.012 if style != 'topknot' else 0)
        if not covered:
         for s in (1, -1): lock([dome(s*.02, 48, .012), hs(s*.62, .74, .018), hs(s*.98, .52, .016), hs(s*1.12, .30 if style != 'nape' else .38, .010)], .012, .007, shade=1.06)
    if style == 'bun': bunch((0, HY+.075, HZ+HH*1.02), .046)
    if style == 'topknot': bunch((0, HY+.02, HZ+HH*1.10), .038)
    if style == 'nape': bunch((0, HY+.118, HZ+HH*.30), .044)
    def plait(P, r, n=9):
        S = spline(P, n); K.bone = lambda p: bl('head', 'chest', sm(1.52, 1.40, p.z))
        for k in range(n):
            a, b = V(S[k]), V(S[k+1]); d = (b-a).normalized(); o = V((0, 0, 1)).cross(d) if abs(d.z) < .9 else V((1, 0, 0)); o = (o-d*o.dot(d)).normalized(); q = d.cross(o); rr = r*(1-.40*k/n); s = 1 if k % 2 else -1
            for s, w in ((s, 1), (-s, .92)): lock([a+o*s*rr*.75-d*rr*.75, a+o*s*rr*.85+q*rr*.25+d*rr*.1, a+o*s*rr*.15+q*rr*.55+d*rr*.95, a-o*s*rr*.55+q*rr*.10+d*rr*1.75], rr*.80*w, rr*.62, seg=6, shade=.90+.14*(k % 2)+J(.05))
        K.crystal(V(S[n]), d, .05, r*.45, HD, HL, hm, n=6, root=.8, shoulder=.35, rnd=R, mid=hair, edge=hair); K.loft([[V(S[n])+o*(r*.55*cos(2*pi*i/8))+q*(r*.55*sin(2*pi*i/8))+d*t for i in range(8)] for t in (-.008, .008)], [trim, trim], M['cloth']); K.bone = HEAD
    if style == 'braid': plait([V((0, HY+.10, HZ+HH*.30)), V((.03, HY+.125, 1.47)), V((.085, .02, 1.42)), V((.092, -.105, 1.33)), V((.082, -.142, 1.20))], .027, 14)
    if style == 'braids':
        for s in (1, -1): plait([V((s*.066, HY+.045, HZ+HH*.30)), V((s*.088, HY+.02, 1.47)), V((s*.098, -.070, 1.40)), V((s*.092, -.130, 1.28))], .023, 11)
    if style == 'long':
        K.bone = lambda p: bl('head', 'chest', sm(1.50, 1.36, p.z))
        for i in range(13):
            a = pi-1.45+2.9*i/12; lock([hs(a, .75, .016), hs(a, .45, .022), V((.090*sin(a), .02-.085*cos(a)*1.0, 1.50)), V((.110*sin(a)*(1+J(.1)), .035-.105*cos(a), 1.40)), V((.10*sin(a)+J(.012), .045-.105*cos(a), 1.27+J(.03)))], .028, .011, seg=8, shade=.94+J(.1))
        K.bone = HEAD
    if style == 'short':
        cap(.014)
        for x, p0, dx, p1, w, l in ((-.052, 60, -.014, 150, .022, .020), (-.026, 52, -.016, 160, .024, .026), (.002, 48, -.006, 165, .024, .028), (.030, 50, .012, 160, .024, .026), (.054, 58, .012, 150, .022, .020), (.016, 72, -.010, 185, .026, .030), (-.016, 74, -.012, 185, .026, .029), (-.044, 80, -.012, 180, .024, .022), (.046, 80, .012, 180, .024, .022)):
            q = lambda t: max(-.076, min(.076, x+dx*t)); lock([dome(x, p0, .003), dome(q(.3), p0+(p1-p0)*.3, l*.9), dome(q(.7), p0+(p1-p0)*.7, l), dome(q(1), p1, l*.6)], w, .009, seg=7, shade=1+J(.12))
        for x0, a1, h1 in ((-.01, -.35, .66), (-.03, -.72, .58), (.012, .28, .67), (.034, .62, .60)): lock([dome(x0, 58, .012), hs(a1*.8, .82, .024), hs(a1, .74, .020), hs(a1*1.05, h1, .010)], .017, .009, shade=1.05+J(.07))
        for s in (1, -1):
            for a0, h1 in ((1.15, .34), (1.45, .32), (1.8, .24), (2.2, .14), (2.6, .08), (3.0, .05)): lock([hs(s*a0*.96, .80, .014), hs(s*a0, .55, .016), hs(s*a0*1.02, h1, .006)], .024, .008, seg=6, shade=.93+J(.08))
    if style == 'bald':
        lo = lambda a: key([(0, .99), (.9, .90), (1.15, .60), (1.4, .50), (1.7, .42), (2.1, .2), (pi, .10)], abs(a)); hi_ = lambda a: key([(0, .995), (1.0, .93), (1.3, .72), (pi, .70)], abs(a)); K.sheet(lambda u, v: hs(pi+(2*u-1)*1.80, lo(pi-abs(2*u-1)*1.80)+(max(lo(pi-abs(2*u-1)*1.80)+.02, hi_(pi-abs(2*u-1)*1.80)-.25*abs(2*u-1)**5)-lo(pi-abs(2*u-1)*1.80))*v, .001+.013*sin(pi*min(.95, v+.05))*(1-abs(2*u-1)**4)), 26, 5, .004, lambda u, v: mix(HD, hair, .4+.5*v)*(1+.12*sin(u*70)), lambda u, v: C(hair)*.5, hm)
        for s in (1, -1):
            for a0 in (1.62, 1.9, 2.2, 2.6, 3.0): lock([hs(s*a0*.99, .56, .010), hs(s*a0, .42, .017), hs(s*a0*1.03, .24 if a0 < 2 else .10, .008)], .022, .008, seg=6, shade=.95+J(.1))
    if beard:
        L_ = {'full': .15, 'short': .045, 'long': .26}.get(beard, .1)
        K.loft([[hs(a, h, o) for a in [(-1.35+2.7*i/16) for i in range(17)]]+[hs(a, h, .001) for a in [(1.35-2.7*i/16) for i in range(17)]] for h, o in ((.02, .012), (.08, .015), (.145, .012))], [mix(HD, hair, .5+.2*j) for j in range(3)], hm)
        for i in range(15 if beard != 'short' else 13):
            a = -1.32+2.64*i/(14 if beard != 'short' else 12); u = 1-(abs(a)/1.4)**2; h0 = .15+.20*(abs(a)/1.32)**2.2; p = hs(a, .04, .012); lock([hs(a, h0, .005), hs(a, h0*.55, .017), p, p+V((-sin(a)*L_*.18*u, -.008*u, -L_*(.35+.65*u)))], .017, .011, seg=7, shade=.96+J(.1))
        for s in (1, -1): lock([face(s*.002, .275, .004), face(s*.017, .262, .009), face(s*.032, .205, .008), face(s*.036, .15, .010)], .0085, .006, seg=6, shade=1.06)
    # ------------------------------------------------ torso
    wd = (.90 if f else 1.06)*(.93+.07*build)+.06*(build-1); B = belly
    tp = [(.84, (.158 if f else .148, .100, .112)), (.92, (.170 if f else .160, .106, .122)), (1.0, (.150 if f else .150, .100+.05*B, .102)), (1.07, (.124 if f else .142, .094+.07*B, .088)), (1.17, (.136 if f else .152, .108+.05*B, .094)), (1.26, (.154 if f else .168, .138 if f else .122, .108)), (1.30, (.156 if f else .170, .134 if f else .120, .110)), (1.36, (.150 if f else .166, .104 if f else .112, .106)), (1.41, (.120 if f else .130, .082, .088)), (1.45, (.072, .062, .068)), (1.475, (.058, .058, .062))]
    def ts(a, z, off=0):
        w, fr, b = key(tp, z); w = w*wd*(1+.10*B*ga(z-1.02, .12)); c, s = cos(a), sin(a); d = b if c > 0 else fr; bust = .014*ga(abs(s)-.45, .28)*ga(z-1.265, .05) if f and c < 0 else 0
        return V(((w+off)*math.copysign(abs(s)**.9, s), (d+off+bust)*math.copysign(abs(c)**.9, c)+.004, z))
    K.bone = wtorso; zz = [.86, .92, .97, 1.02, 1.07, 1.12, 1.17, 1.21, 1.25, 1.29, 1.33, 1.37, 1.40, 1.43, 1.452]; nk0 = 1.395 if f else 1.42
    K.loft([[ts(2*pi*i/32, z, .004*sin(i*2.1+z*22)*sm(1.28, 1.0, z)) for i in range(32)] for z in zz], [weave(under, ts(2*pi*i/32, z))*(1+.10*sin(i*1.7+z*40)*sm(1.3, 1.44, z)-.25*sm(1.40, 1.46, z)) for z in zz for i in range(32)], M['cloth'])
    bod = kind in ('dress', 'bodice')
    def edge(a):                    # how high the bodice or the tunic comes, round the body (a: 0 the back, pi the front)
        q = abs((a+pi) % (2*pi)-pi); fr = pi-q
        if bod: return key([(0, 1.300), (.25, 1.303), (.50, 1.325), (.66, 1.395), (.80, 1.425), (1.0, 1.375), (1.35, 1.345), (1.9, 1.360), (2.5, 1.400), (pi, 1.395)], fr)
        return key([(0, 1.335 if kind != 'robe' else 1.365), (.18, 1.385), (.42, 1.440), (.7, 1.452), (pi, 1.455)], fr)
    lo_ = 1.0
    def shell(u, v): a = 2*pi*u; e = edge(a); z = lo_+(e-lo_)*v; return ts(a, z, .0095+.0035*sin(a*7+z*18)*sm(1.30, 1.04, z)+.003*sin(a*3-z*34)*ga(z-1.10, .07))
    def shc(u, v): a = 2*pi*u; p = shell(u, v); return weave(mix(top, '100c14', .20*sm(1.25, .98, p.z)), p)*(1+.16*sin(a*7+p.z*18)*sm(1.32, 1.02, p.z)+.09*sin(a*3-p.z*34)*ga(p.z-1.10, .07))
    K.sheet(shell, 48, 11, .006, shc, lambda u, v: C(top)*.35, M['cloth'])
    P = [shell(i/48, 1) for i in range(49)]; K.strip(P, [V((p.x, p.y, .25)) for p in P], .011, .0045, [mix(trim, top, .35)]*49, M['cloth'], sink=.004)
    for q in (.55, -.55):            # seams down the front
        P = [ts(pi+q*(1+.5*k/6), 1.06+(edge(pi+q)-1.075)*k/6, .0125) for k in range(7)]; K.strip(P, [V((p.x, p.y, 0)) for p in P], .006, .002, mix(top, '000000', .28), M['cloth'])
    # the shirt's collar, and the lacing or buttons down the front
    K.bone = lambda p: bl('chest', 'neck', .5*sm(1.44, 1.52, p.z))
    K.sheet(lambda u, v: V(((.064+.016*v)*nk*sin((2*u-1)*2.75), (.064+.014*v)*nk*cos((2*u-1)*2.75)+.008, 1.440+.030*v+.010*cos((2*u-1)*2.75)*v)), 18, 2, .006, lambda u, v: mix(under, 'ffffff', .1*v), lambda u, v: C(under)*.7, M['cloth'])
    K.bone = wtorso
    if kind in ('dress', 'bodice'):
        for z in (1.09, 1.13, 1.17, 1.21, 1.25):
            for s in (1, -1): a, b = ts(pi-s*.16, z, .0135), ts(pi+s*.16, z+.03, .0135); K.tube([a, (a+b)/2+V((0, -.004, 0)), b], .0028, trim, M['cloth'], n=5)
        for s in (1, -1): K.strip([ts(pi+s*.20, z, .0115) for z in (1.06, 1.12, 1.18, 1.24, 1.292)], [(0, -1, 0)]*5, .010, .004, mix(top, '000000', .25), M['cloth'])
    elif kind in ('tunic', 'coat', 'robe'):
        for z in (1.11, 1.165, 1.22, 1.275): p = ts(pi, z, .014); K.crystal(p+V((0, .006, 0)), (0, -1, 0), .012, .008, trim, mix(trim, 'ffffff', .4), M['met'], n=8, shoulder=.5, rnd=R, mid=trim, edge=trim)
        K.strip([ts(pi+.10, z, .0115) for z in (1.04, 1.12, 1.20, 1.28, 1.33)], [(0, -1, 0)]*5, .012, .003, mix(top, '000000', .3), M['cloth'])
    # ------------------------------------------------ sleeves and hands
    K.bone = warm; full = 1.0 if kind != 'coat' else 1.12
    path = [(.080, .002, 1.392), (.125, .002, 1.396), (.160, .002, 1.382), (.186, .003, 1.345), (.205, .005, 1.290), (.226, .008, 1.232), (.245, .011, 1.178), (.258, .012, 1.142), (.268, .010, 1.112), (.283, .001, 1.062), (.300, -.010, 1.004), (.314, -.019, .960), (.323, -.025, .930)]
    puff = 1.12 if f and sleeves != 'long' else 1.0
    rad = [.050, .060, .063, .061, .057, .053, .050, .049, .048, .046, .044, .042, .044]; rad = [r*(.90 if f else 1.04)*(.90+.10*build)*full*(puff if j < 6 else 1) for j, r in enumerate(rad)]
    cut = {'long': 99, 'rolled': 8, 'short': 5}[sleeves]
    for s in (1, -1):
        mv = lambda p: V((s*p[0]*(wd if p[0] < .19 else 1)+s*(.165*(wd-1) if p[0] >= .19 else 0), p[1], p[2]))
        SC = under if kind in ('dress', 'bodice') or sleeves != 'long' else top; n = min(cut+1, len(path)); r2 = [(r*(1.06+.07*sin(j*2.4+s)), r*(1.06+.07*cos(j*2.1))) for j, r in enumerate(rad)]
        K.tube([mv(p) for p in path[:n]], r2[:n], [weave(C(SC)*(1+.17*sin(j*2.4+i*.9)-.10*(i > 9)), (i*.02+s*3, 0, j*.05)) for j in range(n) for i in range(16)], M['cloth'], n=16, side=(0, 1, 0))
        if cut < 99:
            K.tube([mv(p) for p in path[n-2:]], [(r*.80, r*.76) for r in rad[n-2:]], [SK*.9 if j else SK*.72 for j in range(len(path)-n+2)], M['skin'], n=14, side=(0, 1, 0))
            a, b = mv(path[n-1]), mv(path[n-2]); d = (b-a).normalized(); r = rad[n-1]; K.tube([a-d*.006, a, a+d*.014, a+d*.030, a+d*.034], [(r*.9,)*2, (r*1.10,)*2, (r*1.18,)*2, (r*1.10,)*2, (r*.95,)*2], [mix(SC, '000000', .25), SC, mix(SC, 'ffffff', .12), SC, mix(SC, '000000', .2)], M['cloth'], n=14, side=(0, 1, 0))
        else:
            a, b = mv(path[-1]), mv(path[-2]); d = (b-a).normalized(); r = rad[-1]; K.tube([a-d*.004, a+d*.002, a+d*.026, a+d*.030], [(r*.86,)*2, (r*1.10,)*2, (r*1.12,)*2, (r*.96,)*2], [trim, trim, mix(trim, '000000', .2), mix(trim, '000000', .35)], M['cloth'], n=14, side=(0, 1, 0))
        # hand: relaxed, fingers half curled
        d = (WR-EL).normalized(); fw = V((0, -1, 0)); dd = V((s*d.x, d.y, d.z)); fw = (fw-dd*fw.dot(dd)).normalized(); pn = V((-s, 0, 0)); pn = (pn-dd*pn.dot(dd)-fw*pn.dot(fw)).normalized(); o = mv(WR); g = 1.0 if f else 1.16
        G = lambda a, b, c: o+dd*a*g+fw*b*g+pn*c*g; HC = C(gloves) if gloves else SK; hm_ = M['lea'] if gloves else M['skin']
        pr = [(-.045, .027, .024, 0), (-.012, .025, .021, 0), (.008, .029, .019, 0), (.030, .037, .018, .002), (.055, .042, .017, .003), (.078, .041, .015, .004), (.094, .037, .011, .005)]
        K.loft([[G(a, w*math.copysign(abs(cos(q))**.8, cos(q)), y+t*math.copysign(abs(sin(q))**.9, sin(q))) for q in (2*pi*i/12 for i in range(12))] for a, w, t, y in pr], [HC*.86, HC*.92, HC*.96, HC, HC, HC*.96, HC*.92], hm_)
        for b, L, r, a0, sp in ((.0300, .070, .0100, .082, .06), (.0100, .078, .0105, .086, .01), (-.0100, .073, .0100, .084, -.03), (-.0290, .058, .0090, .076, -.08)):
            P = [G(a0-.012+L*t*(1-.35*t), b+sp*L*t, .003+.62*L*t*t) for t in (0, .2, .42, .62, .82, 1.0, 1.12)]; K.tube(P, [r*.95, r*1.02, r*.95, r*.93, r*.86, r*.70, r*.25], [HC*.94, HC, HC*.96, HC, HC*.95, HC*1.02, HC*1.04], hm_, n=6, side=fw)
        P = [G(.004, .018, .006), G(.022, .034, .012), G(.040, .046, .020), G(.056, .052, .028), G(.070, .054, .036), G(.078, .054, .041)]; K.tube(P, [.013, .0145, .0125, .0115, .0090, .003], [HC*.9, HC*.95, HC, HC*.96, HC, HC], hm_, n=6, side=fw)
    # ------------------------------------------------ legs and boots
    K.bone = wleg
    for s in (1, -1):
        g = (1.05 if not f else .96)*(.66 if kind in ('dress', 'robe') else 1)     # (slim under a long skirt, so no knee comes through it)
        lp = [(.955, .070, .004, .072, .096), (.90, .082, .004, .084, .101), (.84, .088, .002, .086, .098), (.74, .091, -.002, .081, .090), (.64, .094, -.005, .074, .081), (.56, .097, -.007, .068, .072), (.50, .099, -.007, .065, .068), (.44, .100, -.001, .064, .067), (.38, .102, .007, .064, .067), (.30, .104, .012, .060, .064)]
        K.loft([[V((s*x+w*g*cos(2*pi*i/14)*(1+.03*sin(z*40+i)), y+dp*g*sin(2*pi*i/14), z)) for i in range(14)] for z, x, y, w, dp in lp], [weave(C(legs)*(1+.10*sin(z*46+i*1.3)), (i*.03, 0, z)) for z, *_ in lp for i in range(14)], M['cloth'])
        bp = [(.372, .102, .008, .060, .064), (.376, .102, .008, .071, .076), (.366, .102, .008, .074, .079), (.335, .103, .010, .073, .078), (.325, .104, .011, .066, .072), (.27, .105, .013, .061, .067), (.19, .107, .014, .052, .058), (.135, .108, .014, .049, .055), (.105, .108, .012, .049, .057), (.075, .109, .008, .049, .062), (.04, .109, .006, .048, .062)]
        K.loft([[V((s*x+w*cos(2*pi*i/16), y+dp*sin(2*pi*i/16), z)) for i in range(16)] for z, x, y, w, dp in bp], [mix(boots, c, k) for c, k in (('000000', .4), ('ffffff', .16), ('ffffff', .12), ('ffffff', .06), ('000000', .25), ('000000', 0), ('ffffff', .05), ('000000', .12), ('ffffff', .04), ('000000', 0), ('000000', .2))], M['lea'])
        P = [(.082, .032, .050), (.070, .043, .078), (.035, .048, .098), (-.005, .049, .108), (-.045, .051, .092), (-.085, .055, .070), (-.120, .056, .058), (-.150, .050, .050), (-.172, .037, .040), (-.186, .016, .027)]; ang = s*.14; rings = []
        for y, w, h in P:
            r = []
            for i in range(14):
                q = 2*pi*i/14; x = w*math.copysign(abs(cos(q))**.75, cos(q)); zc = sin(q); z = .014+h*.42+h*.58*zc if zc > 0 else .014+h*.42*(1-abs(zc)**.5); r.append(V((s*.109+x*cos(ang)-y*sin(ang), y*cos(ang)+x*sin(ang), z)))
            rings.append(r)
        K.loft(rings, [mix(boots, 'ffffff', k) for k in (0, 0, .03, .05, .08, .10, .14, .12, .06, 0)], M['lea'])
        ol = [(-w, y) for y, w, h in P]+[(w, y) for y, w, h in P[::-1]]; T = lambda x, y, z: V((s*.109+x*1.06*cos(ang)-y*1.03*sin(ang), y*1.03*cos(ang)+x*sin(ang), z)); K.loft([[T(x, y, z) for x, y in ol] for z in (0, .018)], [mix(boots, '000000', .7), mix(boots, '000000', .5)], M['lea'])
    # ------------------------------------------------ skirts, coat tails, aprons
    K.bone = wskirt
    def around(a0, a1, zt, zb, r0, r1, cA, cB, hem=None, amp=.017, folds=9, nu=24, nv=9, curve=.7, lining=None, off=0, tr=None, ph=0):
        def fn(u, v):
            a = a0+(a1-a0)*u; z = zt+(zb-zt)*v; w, fr, b = key(tp, max(.92, z)); w = w*wd; c, q = cos(a), sin(a); k = curve*sm(0, 1, v)+(1-curve)*v; d = b if c > 0 else fr; g = amp*sm(.05, 1, v)*sin((a*folds)+ph+.6*sin(a*3))
            return V(((w+r0+.006+r1*k+g+off)*math.copysign(abs(q)**.93, q), (d+r0+.006+r1*k*.92+g+off)*math.copysign(abs(c)**.93, c)+.004, z))
        def co(u, v):
            a = a0+(a1-a0)*u; g = sin(a*folds+ph+.6*sin(a*3)); c = weave(mix(cA, cB, sm(.3, 1.05, v)), fn(u, v))*(1+.24*g*sm(.03, .6, v))*(1-.22*sm(.8, 1, v)); return C(tr) if tr is not None and v > .93 else c
        K.sheet(fn, nu, nv, .007, co, lambda u, v: C(cA if lining is None else lining)*.42, M['cloth']); return fn
    wr = 2*pi
    if kind == 'dress':
        around(-pi, pi*1.0001, 1.035, .19, .012, .112, skirt, mix(skirt, '0a0810', .30), folds=11, nu=44, nv=10, tr=mix(skirt, trim, .5))
    if kind == 'bodice':
        around(-pi, pi*1.0001, 1.035, .44, .010, .120, skirt, mix(skirt, '0a0810', .30), folds=9, nu=40, nv=8, tr=trim)
    if kind == 'tunic': around(-pi, pi*1.0001, 1.035, .66, .010, .055, top, mix(top, '0a0810', .28), folds=7, nu=36, nv=6, amp=.009, tr=mix(top, trim, .55))
    if kind == 'coat':
        for s in (1, -1): around(s*.05 if s > 0 else -2.86, 2.86 if s > 0 else -.05, 1.035, .42, .014, .100, top, mix(top, '0a0810', .3), folds=6, nu=20, nv=7, amp=.010, tr=trim, lining=mix(top, 'ffffff', .25))
    if kind == 'robe':
        around(-pi, pi*1.0001, 1.035, .14, .010, .120, top, mix(top, '0a0810', .3), folds=9, nu=44, nv=10, tr=trim)
        fn = around(pi-.34, pi+.34, 1.05, .22, .020, .125, mix(top, 'ffffff', .1), mix(top, '000000', .1), folds=0, amp=0, nu=5, nv=9, tr=trim)
    if apron is not None:
        zb = .34 if kind == 'dress' else .56
        around(pi-1.02, pi+1.02, 1.045, zb, .026, .116 if kind == 'dress' else .075, apron, mix(apron, '6a5a48', .28), folds=11 if kind == 'dress' else 7, amp=.012, nu=16, nv=8, tr=mix(apron, '6a5a48', .35))
        if kind != 'dress' or age < .1 or True:
            K.bone = wtorso; K.sheet(lambda u, v: ts(pi-.62+1.24*u, 1.05+.215*v, .0175), 8, 5, .005, lambda u, v: weave(C(apron)*(1-.1*(1-v)), ts(pi+u, 1.05+.24*v)), lambda u, v: C(apron)*.5, M['cloth'])
            for s in (1, -1): P = [ts(pi-s*.58, 1.262, .019), ts(pi-s*.68, 1.34, .018), V((s*.098, -.066, 1.437)), V((s*.088, .02, 1.470)), V((s*.060, .085, 1.455))]; K.tube(spline(P, 9), (.010, .0035), mix(apron, '6a5a48', .15), M['cloth'], n=6)
            P = [ts(pi-.24, 1.0, .040), ts(pi+.24, 1.0, .040)]
            K.bone = wskirt; pk = lambda u, v: V((-.055+.11*u, ts(pi, .92).y-.040-.022*(1-v)-.012*sin(pi*u), .80+.10*v)); K.sheet(pk, 6, 3, .006, lambda u, v: mix(apron, '6a5a48', .12+.25*(v > .8)), lambda u, v: C(apron)*.4, M['cloth'])
    K.bone = wtorso
    if belt:
        K.loft([[ts(2*pi*i/28, z, o) for i in range(28)] for z, o in ((1.018, .014), (1.018, .031), (1.040, .036), (1.062, .031), (1.062, .014))]+[[ts(2*pi*i/28, 1.018, .014) for i in range(28)]], [mix(belt, '000000', .4), belt, mix(belt, 'ffffff', .14), belt, mix(belt, '000000', .4), mix(belt, '000000', .4)], M['lea'], caps=(False, False))
        if not apron:
            c = ts(pi, 1.040, .038); q = [(-.026, .020), (.026, .020), (.026, -.020), (-.026, -.020)]; K.strip([c+V((x, -.002, z)) for x, z in q], [(0, -1, 0)]*4, .009, .006, 'd8b45a', M['met'], closed=True)
    # ------------------------------------------------ shawl, hats, things carried
    if shawl:
        K.bone = lambda p: {'chest': 1-.5*sm(.13, .25, abs(p.x)), ('upperarm.L' if p.x > 0 else 'upperarm.R'): .5*sm(.13, .25, abs(p.x))}
        def sf(u, v):
            a = (2*u-1)*(pi-.10); s_, c = sin(a), cos(a); r = .082+(.166 if f else .178)*v**.75; lat = abs(s_); fall = (.012+.12*v**2)*(1-lat)+.145*v**1.7*lat; L_ = 1+.35*sm(.4, 1, c)*v; return V((r*1.02*s_, (.070+(.112+.02*(c < 0))*v**.7*L_)*c+.006, 1.490-fall*L_+.004*sin(a*9)*v))
        K.sheet(sf, 30, 6, .008, lambda u, v: weave(mix(shawl, trim if v > .88 else shawl, .8 if v > .88 else 0), sf(u, v), .08)*(1+.12*sin(u*60)*v), lambda u, v: C(shawl)*.5, M['cloth']); K.bone = {'chest': 1}
        K.crystal(V((0, -.118, 1.425)), (0, -1, .2), .016, .014, trim, mix(trim, 'ffffff', .5), M['met'], n=8, shoulder=.4, rnd=R, mid=trim, edge=trim)
    K.bone = HEAD; cz = HZ+HH*.86
    def disc(prof, col, m, wob=0, n=28, sx=1, tilt=0):
        return K.loft([[V((0, HY+.008, cz))+V((r*sx*cos(2*pi*i/n)*(1+wob*sin(3*2*pi*i/n)), r*sin(2*pi*i/n)*1.1, z+wob*.5*r*sin(2*2*pi*i/n+1)+tilt*r*sin(2*pi*i/n))) for i in range(n)] for r, z in prof], col, m)
    if hat and hat[0] == 'straw':
        c = hat[1]; pr = [(.070, -.022), (.196, -.034), (.202, -.029), (.196, -.023), (.110, -.004), (.100, .010), (.098, .040), (.088, .078), (.060, .092), (.010, .095)]
        disc(pr, [mix(c, k, t)*(1+.09*((i+j) % 2)) for j, (k, t) in enumerate((('3a2a10', .5), ('3a2a10', .3), ('ffffff', .2), ('ffffff', .1), ('000000', .05), ('000000', .25), ('ffffff', .05), ('ffffff', .12), ('ffffff', .2), ('ffffff', .2))) for i in range(28)], M['cloth'], wob=.03, tilt=-.20); disc([(.104, .004), (.1065, .008), (.104, .030), (.098, .030)], [hat[2]]*4, M['cloth'], tilt=-.20)
    if hat and hat[0] == 'veil':       # a beekeeper's hat, its veil thrown back over the brim
        c = hat[1]; disc([(.070, -.018), (.190, -.026), (.196, -.021), (.190, -.015), (.108, .004), (.098, .018), (.096, .050), (.084, .084), (.050, .096), (.008, .098)], [mix(c, 'ffffff', .05+.03*j) for j in range(10)], M['cloth'], wob=.02, tilt=-.20); disc([(.102, .010), (.1045, .014), (.102, .034), (.096, .034)], [hat[2]]*4, M['cloth'], tilt=-.20)
        K.bone = lambda p: bl('head', 'chest', sm(1.60, 1.42, p.z)); K.sheet(lambda u, v: V((.178*sin((2*u-1)*1.9)*(1-.10*v), HY+.02+.190*cos((2*u-1)*1.9)*(1-.16*v), cz-.030-.038*cos((2*u-1)*1.9)-.28*v-.02*sin(u*24)*v)), 26, 7, .004, lambda u, v: weave(mix('e8e0cc', 'c8bca0', v), (u, v, v*2), .16), lambda u, v: C('b8ac90')*.8, M['cloth']); K.bone = HEAD
    if hat and hat[0] == 'scarf':      # a kerchief tied at the nape
        lo = lambda a: key([(0, .80), (.6, .78), (1.0, .60), (1.4, .50), (1.9, .30), (2.6, .16), (pi, .14)], abs(a)); ca = [2*pi*i/32-pi for i in range(32)]; ts_ = (0, .06, .2, .4, .62, .82, .95, 1)
        K.loft([[hs(a, lo(a)+(1-lo(a))*t, .024+.012*sm(0, .2, t)+.003*sin(a*9)) for a in ca] for t in ts_], [weave(mix(hat[1], hat[2] if j == 1 else hat[1], .8 if j == 1 else 0)*(.8+.25*t)*(1+.10*sin(a*9)), (a*.12, 0, t*.2)) for j, t in enumerate(ts_) for a in ca], M['cloth'])
        for s in (1, -1): K.tube([V((s*.004, HY+.120, HZ+HH*.24)), V((s*.030, HY+.140, HZ+HH*.12)), V((s*.044, HY+.142, HZ-.03)), V((s*.050, HY+.150, HZ-.075))], [(.012, .008), (.020, .006), (.024, .005), (.004, .003)], [hat[1], hat[1], mix(hat[1], 'ffffff', .1), hat[2]], M['cloth'], n=8, side=(1, 0, 0))
        K.crystal((0, HY+.116, HZ+HH*.24), (0, 1, -.2), .022, .016, hat[1], hat[1], M['cloth'], n=8, shoulder=.5, rnd=R, mid=hat[1], edge=hat[1])
    if hat and hat[0] == 'cap':        # a flat wool cap with a short peak
        c = hat[1]; disc([(.080, -.026), (.092, -.020), (.112, .010), (.116, .026), (.100, .046), (.060, .058), (.010, .060)], [mix(c, 'ffffff', .03*j)*(1+.07*((i*2+j) % 3)) for j in range(7) for i in range(28)], M['cloth'], wob=.02, tilt=.02)
        K.sheet(lambda u, v: V((.078*sin((2*u-1)*1.25)*(1+.18*v), HY-.082*cos((2*u-1)*1.25)-.052*v*cos((2*u-1)*1.2), cz-.026-.018*v)), 10, 3, .006, lambda u, v: C(c)*(.85+.1*v), lambda u, v: C(c)*.5, M['cloth'])
    if hat and hat[0] == 'hood':
        c = hat[1]; K.bone = lambda p: bl('head', 'chest', sm(1.53, 1.44, p.z))
        ha = [(-2.35+4.7*i/26) for i in range(27)]; hd = lambda u, v: hs(pi+(2*u-1)*2.30, .14+.80*v+.10*v*(1-abs(2*u-1)), .030+.016*sin(pi*v)) if v < .999 else V((0, HY+.05*(1-0)-.09*abs(2*u-1)*0, HZ+HH*1.10))
        K.sheet(lambda u, v: hs(pi+(2*u-1)*(2.45-.95*v**3), .02+.98*v, .030+.012*sin(pi*v)), 28, 10, .009, lambda u, v: weave(mix(c, trim, .8 if abs(2*u-1) > .93 else 0), (u, v, v), .06)*(.85+.2*v), lambda u, v: C(c)*.35, M['cloth'])
        K.bone = lambda p: {'chest': .8, 'neck': .2}; K.sheet(lambda u, v: V(((.090+.105*v)*sin((2*u-1)*2.9), (.082+.075*v)*cos((2*u-1)*2.9)+.010, 1.505-.055*v-.055*v*v*abs(sin((2*u-1)*2.9)))), 28, 5, .008, lambda u, v: weave(mix(c, trim, .8 if v > .86 else 0), (u, v, v), .06), lambda u, v: C(c)*.4, M['cloth'])
    hand = lambda s: V((s*(WR.x+.012+.165*(wd-1)), WR.y-.020, WR.z-.085))
    for pr in props:
        if pr[0] == 'basket':
            s = 1; o   # (the left hand: they greet you with the right)
            o = hand(s)+V((s*.035, -.02, -.02)); K.bone = {'hand.L': 1}; w = pr[1] if len(pr) > 1 else 'a87a42'; n = 18; bz = [(-.225, .085), (-.215, .100), (-.16, .118), (-.10, .130), (-.095, .137), (-.085, .137), (-.088, .118), (-.18, .10)]
            K.loft([[o+V((r*1.25*cos(2*pi*i/n)*(1+.03*((i+j) % 2)), r*.95*sin(2*pi*i/n)*(1+.03*((i+j) % 2)), z)) for i in range(n)] for j, (z, r) in enumerate(bz)], [mix(w, '2a1808', .15+.35*((i+j) % 2)) for j in range(len(bz)) for i in range(n)], M['lea'])
            K.tube([o+V((0, .125*cos(a), -.09+.115*sin(a))) for a in [pi*i/12 for i in range(13)]], .0085, mix(w, '2a1808', .2), M['lea'], n=6)
            for i in range(11): a = i*2.4; q = .085*sqrt((i+.5)/11); c = pr[2][i % len(pr[2])]; K.crystal(o+V((q*1.2*cos(a), q*.9*sin(a), -.125)), (J(.3), J(.3), 1), .062, .030, mix(c, '000000', .3), mix(c, 'ffffff', .3), M['cloth'], n=7, shoulder=.45, back=.4, root=.8, rnd=R, mid=c, edge=c)
        if pr[0] == 'staff':
            K.bone = {'hand.L': 1}; o = hand(1); K.tube(spline([o+V((-.012, -.018, -.80)), o+V((-.002, -.020, -.35)), o+V((0, -.018, 0)), o+V((.004, -.016, .28)), o+V((-.004, -.018, .55))], 14), [.014+.002*sin(i*1.7) for i in range(15)], [mix(pr[1], '1a1008', .3+.2*sin(i*2.2)) for i in range(15)], M['lea'], n=8)
        if pr[0] == 'rod':
            K.bone = {'hand.L': 1}; o = hand(1); K.tube([o+V((-.05, .16, -.34)), o+V((0, 0, 0)), o+V((.20, -.20, .62)), o+V((.50, -.42, 1.22))], [.012, .011, .007, .0025], [mix(pr[1], '000000', .35), pr[1], mix(pr[1], 'ffffff', .1), mix(pr[1], 'ffffff', .3)], M['lea'], n=7)
        if pr[0] == 'lantern':
            K.bone = {'hand.L': 1}; o = hand(1)+V((-.01, -.02, -.03)); lit = K.mat('light', rough=.4)
            K.tube([o+V((.040*cos(a), 0, -.05+.048*sin(a))) for a in [pi*i/10 for i in range(11)]], .004, 'b08a3a', M['met'], n=5)
            K.loft([[o+V((r_*cos(2*pi*i/6), r_*sin(2*pi*i/6), z)) for i in range(6)] for z, r_ in ((-.040, .008), (-.052, .030), (-.072, .056), (-.080, .056))], ['6a4e20', 'd8b058', 'b08a3a', '6a4e20'], M['met'], smooth=False)
            K.loft([[o+V((.040*cos(2*pi*i/6), .040*sin(2*pi*i/6), z)) for i in range(6)] for z in (-.080, -.125, -.175)], ['ffd070', 'fff2b8', 'ffb848'], lit, smooth=False)
            for i in range(6): a = 2*pi*i/6; K.tube([o+V((.046*cos(a), .046*sin(a), -.080)), o+V((.046*cos(a), .046*sin(a), -.178))], .0042, 'a07c34', M['met'], n=4)
            K.loft([[o+V((r_*cos(2*pi*i/6), r_*sin(2*pi*i/6), z)) for i in range(6)] for z, r_ in ((-.195, .046), (-.188, .056), (-.175, .054))], ['6a4e20', 'd8b058', 'b08a3a'], M['met'], smooth=False)
        if pr[0] == 'keys':
            K.bone = wskirt; o = ts(pi-.75, 1.02, .04); K.tube([o+V((.018*cos(a), 0, .018*sin(a)-.02)) for a in [2*pi*i/12 for i in range(13)]], .003, 'c8a24a', M['met'], n=5)
            for k in (-1, 0, 1): K.tube([o+V((.004*k, -.004*k, -.036)), o+V((.014*k, -.006, -.095))], .0038, 'd8b45a', M['met'], n=5); K.tube([o+V((.014*k, -.006, -.085)), o+V((.014*k+.012, -.006, -.085))], .003, 'd8b45a', M['met'], n=5)
        if pr[0] == 'pouch':
            K.bone = wskirt; o = ts(pi+pr[2] if len(pr) > 2 else pi-1.0, 1.0, .045); K.loft([[o+V((r*cos(2*pi*i/12), r*.7*sin(2*pi*i/12), z)) for i in range(12)] for z, r in ((-.115, .012), (-.105, .042), (-.07, .054), (-.03, .046), (-.008, .026), (.010, .034))], [mix(pr[1], '000000', .3), pr[1], mix(pr[1], 'ffffff', .1), pr[1], mix(pr[1], '000000', .3), pr[1]], M['lea'])
        if pr[0] == 'book':
            K.bone = {'hand.L': 1}; o = hand(1)+V((.045, -.005, -.03)); X, Y, Z = V((.030, 0, 0)), V((0, .085, 0)), V((0, .02, .115)); 
            for k, c, g in ((1, pr[1], 0), (.78, 'efe4c8', -.004)): K.loft([[o+X*k*x+(Y+V((0, g, 0)))*y+Z*z*(1 if k == 1 else 1.0)*(1 if k == 1 else .96) for x, y in ((-1, -1), (1, -1), (1, 1 if k == 1 else 1.05), (-1, 1 if k == 1 else 1.05))] for z in (-1, 1)], [c, c], M['lea'], smooth=False)
        if pr[0] == 'cord':     # beads of glass on a cord
            K.bone = {'chest': 1}; 
            for i in range(15): a = -1.5+3*i/14; c = pr[1][i % len(pr[1])]; p = V((.080*sin(a), -.085-.040*cos(a), 1.445-.075*cos(a)**2)); K.crystal(p-V((0, .008, 0)), (0, -1, 0), .018, .0095, mix(c, '000000', .2), mix(c, 'ffffff', .4), M['eye'], n=6, shoulder=.5, rnd=R, mid=c, edge=c)
    # ------------------------------------------------ the head a little larger, as the rest of the town's; stature
    for i, w in enumerate(K.w):
        k = (w or {}).get('head', 0)*.40
        if K.v[i].z > 1.30 and k: c = V((0, 0, 1.50)); K.v[i] += (K.v[i]-c)*k
        q = 1+(WIDE-1)*(1-.65*(w or {}).get('head', 0)); K.v[i].x *= q; K.v[i].y *= q    # sturdier than life, as the rest of the town's people are drawn
    ob = K.build(name, ao=.62, dist=.10, angle=50, arm=True); me = ob.data
    # out: per corner, so a sharp edge keeps its two normals
    me.calc_loop_triangles(); col = me.color_attributes['Col'].data; gn = {g.index: g.name for g in ob.vertex_groups}; mats = [m.name for m in me.materials]; nor = me.corner_normals
    prims = {}; bones = ['hips', 'spine', 'chest', 'neck', 'head']+[b+s for s in ('.L', '.R') for b in ('upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot')]
    for t in me.loop_triangles:
        P = prims.setdefault(mats[t.material_index], dict(p=[], n=[], c=[], j=[], w=[], i=[], k={}))
        for li in t.loops:
            v = me.vertices[me.loops[li].vertex_index]; c = [round(x, 3) for x in col[li].color[:3]]; n = [round(x, 2) for x in nor[li].vector]; kk = (v.index, tuple(c), tuple(n))
            if kk not in P['k']:
                P['k'][kk] = len(P['p'])//3; P['p'] += [round(x, 5) for x in v.co]; P['n'] += [round(x, 3) for x in nor[li].vector]; P['c'] += c; g = sorted(((x.group, x.weight) for x in v.groups), key=lambda q: -q[1])[:4]; tw = sum(x for _, x in g) or 1; g += [(None, 0)]*(4-len(g)); P['j'] += [bones.index(gn[a]) if a is not None else 0 for a, _ in g]; P['w'] += [round(x/tw, 3) for _, x in g]
            P['i'].append(P['k'][kk])
    for P in prims.values(): del P['k']
    json.dump(dict(name=name, wide=WIDE, bones=bones, height=max(v.co.z for v in me.vertices), mats=[dict(name=n, metal=k.get('metal', 0), rough=k.get('rough', .7)) for n, k in K.mats], prims=prims), open(f'{OUT}/{name}.json', 'w')); print('wrote', name)
PEOPLE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'folk.json')))
for n, k in PEOPLE.items():
    if not ONLY or n in ONLY: person(n, **{a: b for a, b in k.items() if a not in ('donor', 'note')})
