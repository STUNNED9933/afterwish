"""(23 Dec) The woman's body (part `f`): a fitted long coat in the player's dye, open over a shirt and a laced waistcoat; belt, trousers, tall boots, bare hands. See hero.py."""
from hero import *

def even(bones):
    """the old joints, left and right made alike"""
    b = {n: np.array(p) for n, p in bones}; h = b['Head'].copy(); q = {n: (p-h)[[2, 1, 0]]*1000 for n, p in b.items()}; o = {}
    for n, p in q.items():
        if n[:2] in ('L_', 'R_'): m = q[('R_' if n[0] == 'L' else 'L_')+n[2:]]*[-1, 1, 1]; o[n] = (p+m)/2
        else: o[n] = p*[0, 1, 1]
    return [[n, [float(x)/1000 for x in o[n][[2, 1, 0]]]] for n, _ in bones], {n: o[n] for n in o}

# ---- the trunk: rings from the neck down: height at the side, half width, height and depth in front, height and depth behind
RING = [(12, (47, -10, 46, 16, -49)), (-8, (49, -34, 48, 2, -53)), (-26, (63, -60, 57, -14, -64)), (-44, (92, -86, 70, -40, -78)), (-60, (118, -112, 80, -72, -88)), (-92, (131, -142, 86, -108, -94)), (-140, (129, -178, 88, -150, -95)),
        (-200, (121, -214, 88, -204, -91)), (-270, (107, -276, 80, -272, -80)), (-350, (92, -352, 72, -352, -70)), (-400, (93, -401, 74, -401, -73)), (-450, (112, -450, 84, -450, -90)), (-520, (144, -520, 96, -520, -115)), (-600, (164, -600, 96, -600, -118))]
ZC = 4.
CREASE = .22   # how deep the coat creases over her ribs (any deeper reads as muscle)
SKIRT = dict(w=[(0, 137), (.14, 163), (.35, 196), (.65, 243), (1, 296)], f=[(0, 106), (.14, 122), (.4, 138), (1, 176)], b=[(0, -108), (.14, -134), (.4, -166), (1, -222)])
XM = XI = lambda x: x          # along the arm: her places to his, and back
LAPEL = lambda t: 1.               # where the coat's front edge is turned under
COLLARBONE = (-235, -120)      # how far down the chest it carries
YW = lambda g: g               # his points put where hers would be, to ask what moves them
LW = lambda P: P               # her legs and boots to his
COAT_S = [(0, -22), (.10, -62), (.24, -140), (.52, -446.), (.60, -520), (1, -985.)]
EDGE = [(-20, .66), (-60, .62), (-140, .54), (-215, .50), (-300, .40), (-400, .30), (-446, .29), (-560, .33), (-760, .36), (-990, .40)]
def bust(x, y, z):
    """(24 Dec) under a fitted waistcoat: two soft forms, easing in from the collarbone and turning under above the ribs, the cloth drawn across between them"""
    t = np.where(y > -214, ga(y+214, 52), ga(y+214, 31)); return (z > 0)*t*(34*ga(np.abs(x)-50, 33)+17*ga(x, 26))
def trunk(th, s, off=0.):
    w, yf, zf, yb, zb = key(RING, s); c, q = cos(th), sin(th); e = .88; cc = np.sign(c)*np.abs(c)**e; x = w*np.abs(q)**e*np.sign(q); f = np.maximum(0, c)**1.35; b = np.maximum(0, -c)**1.35
    y = s+(yf-s)*f+(yb-s)*b; z = np.where(c > 0, zf*cc, -zb*cc)+ZC; z = z+bust(x, y, z)-(c < 0)*7*ga(x, 24)*sm(-60, -180, y)*sm(-520, -420, y)
    n = np.stack([q/np.maximum(20, w), 0*q, c/np.maximum(20, np.where(c > 0, zf, -zb))], -1); n = norm(n); up = sm(-95, -40, s)*(1-sm(-26, -8, s)); n = norm(n*(1-.62*up[..., None])+np.stack([0*q, up*.9, 0*q], -1))
    return np.stack([x, y, z], -1)+n*np.broadcast_to(np.asarray(off, float), x.shape)[..., None]
def offs(fn, U, V, d, e=2e-3):
    """a surface d mm off another; out from its middle"""
    P = fn(U, V); a = fn(clip(U+e, 0, 1), V)-fn(clip(U-e, 0, 1), V); b = fn(U, clip(V+e, 0, 1))-fn(U, clip(V-e, 0, 1)); return P, norm(np.cross(a, b))
WAIST, HEM = -446., -985.
def coat_edge(s): return key(EDGE, s)
def coat_s(V): return key(COAT_S, V)
def coat(U, V, off=10.):
    s = coat_s(V); a = coat_edge(s); t = clip((s-WAIST)/(HEM-WAIST), 0, 1); th = a+(pi-.035*sm(.03, .15, t)-a)*U**.94
    top = trunk(th, np.maximum(s, -600), off+2.5*ga(s+300, 60))
    # the skirts: wider and wider rings, pleated from the belt
    w = key(SKIRT['w'], t); zf = key(SKIRT['f'], t); zb = key(SKIRT['b'], t); c, q = cos(th), sin(th)
    W = th*8.5+.7*noise(th*2.2, 3, t*1.2)+.35*t; pl = (sin(W)+.36*sin(2*W+1.3)+.5*sin(th*4.1+1.)+.08*sin(5*W+4*noise(th*3, t*2)))*(3.5+20*t**1.1)*sm(0, .05, t)*(1-.55*ga(U, .05))
    r = 1+(pl+(2.5+9*t)*sm(0, .06, t))/210; cc = np.sign(c)*np.abs(c)**.9; hem = (-56*ga(U, .20)-34*ga(U-1, .16)+16*ga(U-.45, .3)+5*sin(W+1.2))*t**2
    zf = zf+13*ga(t-.16, .16); w = w+5*ga(t-.16, .16); low = np.stack([w*np.abs(q)**.9*r, s+hem, np.where(c > 0, zf*cc, -zb*cc)*r+ZC], -1); k = sm(0, .16, t)[..., None]; P = top*(1-k)+low*k
    # pulled in under the belt, and small creases that fan from it
    n = norm(np.stack([q, 0*q, c], -1)); cr = ga(s-WAIST, 60)*(1.9*sin(th*27+3*noise(th*3, s*.01))+1.6*sin(th*15))*np.where(s > WAIST, .7, 1); side = np.maximum(0, ga(th-1.5, .55))*CREASE*3.0*ridge((s+q*55)/24+1.6*noise(th*1.7, s*.012, 3))*sm(-420, -370, s)*sm(-120, -190, s); chest = side-CREASE*2.6*ga(ridge((s+205+70*q*(th < 1.5))/19+1.5*noise(th*2, s*.02))-1, 1.3)*ga(th-1.25, .5)*sm(-330, -260, s)*sm(-120, -170, s)
    P = P+n*(cr-5*ga(s-WAIST, 24)+chest)[..., None]; roll = clip(1-U/.012, 0, 1)**2*LAPEL(t)+clip(1-(1-U)/.010, 0, 1)**2*sm(.05, .15, t); bot = clip(1-(1-V)/.010, 0, 1)**2; return P-n*(5*roll+6*bot)[..., None]
def coat_len(s): return key([(-20, 150), (-60, 260), (-140, 350), (-300, 300), (-446, 290), (-600, 410), (-990, 640)], s)
def stitch(d, along, at, h=.5): return -1.1*ga(d-at, 1.3)+h*ga(d-at-3.2, .8)*(sin(along*1.4) > -.2)
def cloth(P, U, V, base=.80, big=.13):
    """woven cloth, painted: broad strokes of light and dark, a fine weave"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; st = fbm(x*.016+z*.01, y*.006, z*.016); fine = noise(x*.09+y*.05, y*.03, z*.09); return base*(1+big*st+.05*fine)
WEAVE = lambda P: .10*sin((P[..., 0]+P[..., 2])*2.6)*sin(P[..., 1]*2.6)
def braid(d, along, w=17., step=30.):
    """a scrolling vine of gold thread along an edge, d from it"""
    a = along*2*pi/step; x = (d-w/2)/(w/2); m = np.maximum(ga(x-.52*sin(a), .23), .8*ga(np.hypot(x+.40*sin(a), .8*cos(a)), .20)); return clip(m*1.5-.45, 0, 1)*(np.abs(x) < 1.05)
def coat_paint(U, V, P):
    s = coat_s(V); L = coat_len(s); d = U*L; b = (1-U)*L+400*(s > WAIST-22); y = P[..., 1]; hd = (1-V)*560; t = clip((s-WAIST)/(HEM-WAIST), 0, 1); sh = cloth(P, U, V); sh = sh*(1+.16*sm(.5, 1, t)*sm(1, .2, np.abs(U-.5)*2)*0)*(1.06-.26*t*.5)
    k = np.zeros(U.shape)+DYED; h = WEAVE(P); rgb = np.repeat(sh[..., None], 3, -1); e = np.minimum(np.minimum(d, b+4), hd+1.5)            # nearest hem
    dark = ((e > 4.5) & (e < 6.5)) | ((e > 24) & (e < 26)); rgb = np.where(dark[..., None], rgb*.5, rgb); band = (e > 6.5) & (e < 24); rgb = np.where(band[..., None], rgb*.62, rgb)
    al = np.where(d <= np.minimum(b, hd), y, np.where(hd < b, (U*L), y)); v = np.where(band, braid(e-7, al, 16, 36), 0); rgb = mix(rgb, GOLD*.62, v*.85); k = np.where(v > .5, CLOTH, k); h = h+v*.8-1.2*dark
    pipe = e < 4.; rgb = np.where(pipe[..., None], GOLD*(.86+.25*sin(al*.9))[..., None], rgb); k = np.where(pipe, METAL, k); h = np.where(pipe, 1.5*sqrt(clip(1-((e-2.25)/2.25)**2, 0, 1))+.35*sin(al*.9+e), h)
    for at in (.40, .74):  # the seams that shape it
        q = (U-at-.03*sin(s*.008))*L; h = h+(1-band)*(stitch(q, y, 0)+stitch(-q, y, 2))*(t < .97); rgb = rgb*(1-.32*ga(q, 1.8)*(1-band))[..., None]
    q = (1-U)*L; tor = s > WAIST-22; h = h+tor*stitch(q, y, 0); rgb = rgb*(1-.32*ga(q, 1.8)*tor)[..., None]
    return dict(rgb=rgb, kind=k, h=h)

def along(P, y): return P[:, 1]
def torso_w(g, arm=0.):
    g = YW(g); x, y, z = np.abs(g[:, 0]), g[:, 1], g[:, 2]; neck = sm(-60, -5, y); s2 = sm(-300, -200, y)*(1-neck); s1 = (1-sm(-300, -200, y))*sm(-440, -340, y); wa = 1-sm(-440, -340, y); cl = sm(58, 135, x)*sm(*COLLARBONE, y)*.80
    return dict(NeckTwist01=neck*(1-cl), Spine02=s2*(1-cl), Spine01=s1*(1-cl), Waist=wa, R_Clavicle=cl*(1-wa))
def skirt_w(g, th=None):
    """the skirts go with the thigh on their side, more the lower they hang and the nearer the front"""
    w = torso_w(g); g = YW(g); x, y, z = g[:, 0], g[:, 1], g[:, 2]; f = sm(-70, 30, z); k = sm(0, 1, (-448-y)/(312-150*f))*(.84+.16*sm(-150, -50, z)); lo = sm(-640, -860, y); o = {b: a*(1-k) for b, a in w.items()}; o['R_ThighTwist01'] = k*(1-lo*.8); o['R_ThighTwist02'] = k*lo*.8; return o

# ---- arm
AXIS = [(84, (-50, -8, 46, 50)), (115, (-52, -10, 47, 50)), (155, (-57, -11, 46, 48)), (205, (-67, -12, 41, 43)), (300, (-85, -11, 36, 38)), (400, (-108, -8, 34.5, 37)), (430, (-115, -6, 35, 37)), (520, (-133, 6, 35, 36)), (600, (-150, 17, 33, 33)), (668, (-163, 24, 30, 31))]
SL = np.array([.970, -.24, .05])
def arm(th, x, off=0., fold=1.):
    y, z, ry, rz = key(AXIS, x); c, s = cos(th), sin(th)   # th 0 on top, a quarter turn to the front
    f = 0.
    if fold: a = x-430; f = .42*fold*(5.2*ga(a, 78)*ridge(a/13+1.6*s+1.1*noise(x*.02, th*1.3))*(.55+.45*s)+3.4*ga(x-262, 85)*ridge((x-250)/21+th*1.0+noise(x*.012, th))*(.5-.5*c)+4.0*ga(x-545, 60)*ridge(x/9.5+.8*sin(th+1)+.8*noise(x*.03, th*1.5, 4)))
    r = off+f; k = np.maximum(ry, 1); return np.stack([XM(x)+(ry+r)*c*.235*sm(140, 240, x), y+(ry+r)*c*.97, z+(rz+r)*s], -1)
def arm_w(g, *_):
    x = XI(g[:, 0]); y = g[:, 1]; cl = 1-sm(118, 212, x+(y+52)*.25); fo = sm(385, 475, x); ha = sm(640, 690, x); u2 = sm(240, 360, x)*(1-fo); f2 = sm(500, 610, x); up = (1-cl)*(1-fo)
    return dict(R_Clavicle=cl, R_UpperarmTwist01=up*(1-u2), R_UpperarmTwist02=up*u2, R_ForearmTwist01=fo*(1-f2), R_ForearmTwist02=fo*f2*(1-ha), R_Hand=fo*f2*ha)
def sleeve(U, V): return arm(pi+2*pi*U, 86+(600-86)*V)
def sleeve_paint(U, V, P):
    sh = cloth(P, U, V, .82); x = 104+496*V; th = 2*pi*U; h = WEAVE(P); q = (U-.5)*2*pi*45+18*sin(x*.006); h = h+stitch(q, x, 0); sh = sh*(1-.3*ga(q, 1.8)); r = x-150
    return dict(rgb=np.repeat(sh[..., None], 3, -1), kind=DYED, h=h)
def cuff(U, V):
    x = 536+122*V; g_ = key([(0, 6), (.03, 17), (.3, 13), (.8, 7), (.97, 7.5), (1, 1)], V); th = pi+2*pi*U; pt = 20*ga(np.angle(exp(1j*(th-.9))), .55)*(1-V); return arm(th, x-pt, g_, 0)
def cuff_paint(U, V, P):
    d = V*122; e = np.minimum(d-3, 122-d-3); al = U*2*pi*50; sh = cloth(P, U, V, .60); h = WEAVE(P); rgb = np.repeat(sh[..., None], 3, -1); k = np.zeros(U.shape)
    v = braid(e-9, al, 21, 2*pi*50/9)*((e > 9) & (e < 30)); rgb = mix(rgb, GOLD*.62, v*.85); k = np.where(v > .5, CLOTH, k); h = h+v*.8; pipe = e < 6; rgb = np.where(pipe[..., None], GOLD*(.86+.18*sin(al*.9))[..., None], rgb); k = np.where(pipe, 1., k); h = np.where(pipe, 1.6*sqrt(clip(1-((e-2.5)/3.5)**2, 0, 1)), h); return dict(rgb=rgb, kind=k, h=h)
def flap(U, V):
    a = -1.32+2.64*U; n = 1-np.abs(2*U-1)**2.2; x = 98+(74+24*n)*V; P = arm(a, x, 3+3*(1-V)*sm(0, .2, V)+9*V**2, 0); roll = clip(1-(1-V)/.05, 0, 1)**2+clip(1-U/.03, 0, 1)**2+clip(1-(1-U)/.03, 0, 1)**2; P[..., 1] -= 7*roll*cos(a); P[..., 2] -= 7*roll*sin(a); return P
def flap_paint(U, V, P):
    n = 1-np.abs(2*U-1)**2.2; L = 100+34*n; e = np.minimum(np.minimum((1-V)*L*1.02-1, U*165), (1-U)*165); al = (U-.5)*165; sh = cloth(P, U, V, .84); rgb = np.repeat(sh[..., None], 3, -1); k = np.zeros(U.shape); h = WEAVE(P)
    band = (e > 8) & (e < 25); rgb = np.where(band[..., None], rgb*.62, rgb); v = braid(e-8, np.where((1-V)*L < np.minimum(U, 1-U)*165, al, V*L), 17, 30)*band; rgb = mix(rgb, GOLD*.62, v*.85); k = np.where(v > .5, CLOTH, k); h = h+v*.8
    pipe = e < 6; rgb = np.where(pipe[..., None], GOLD*.88, rgb); k = np.where(pipe, 1., k); h = np.where(pipe, 1.6*sqrt(clip(1-((e-2.5)/3.5)**2, 0, 1)), h); return dict(rgb=rgb, kind=k, h=h)

# ---- neck
def collar(U, V):
    a = .64; th = a+(pi-a)*U; B = trunk(th, -24+0*U, 8.5); hgt = key([(0, 50), (.12, 50), (.4, 48), (.75, 50), (1, 52)], U)+10*ga(U, .10); out = 4+20*V**1.6+3*sin(V*pi); P = B+np.stack([sin(th)*out, hgt*V, cos(th)*out*.9], -1); P[..., 2] -= 8*V*np.maximum(0, cos(th)); roll = clip(1-(1-V)/.06, 0, 1)**2*5+clip(1-U/.02, 0, 1)**2*4; return P-np.stack([sin(th)*roll, 0*roll, cos(th)*roll], -1)
def edge_trim(e, al, P, base, U, V, w=17, step=30, dark=.62):
    sh = cloth(P, U, V, base); rgb = np.repeat(sh[..., None], 3, -1); k = np.zeros(U.shape); h = WEAVE(P); band = (e > 7) & (e < 7+w); rgb = np.where(band[..., None], rgb*dark, rgb); v = braid(e-7, al, w, step)*band; rgb = mix(rgb, GOLD*.62, v*.85); k = np.where(v > .5, CLOTH, k); h = h+v*.8
    pipe = e < 5.5; rgb = np.where(pipe[..., None], GOLD*(.86+.18*sin(al*.9))[..., None], rgb); k = np.where(pipe, 1., k); return dict(rgb=rgb, kind=k, h=np.where(pipe, 1.6*sqrt(clip(1-((e-2.5)/3.)**2, 0, 1)), h))
def collar_paint(U, V, P): return edge_trim(np.minimum((1-V)*54-1.5, U*220), U*220, P, .72, U, V, 16, 26)
def lapel(U, V):
    """turned back from the coat's edge, wide at the collarbone and gone at the bust"""
    v = .015+.305*V; e = coat_edge(coat_s(v)); wd = key([(0, .10), (.22, .235), (.5, .19), (1, .012)], V); P = coat(np.maximum(.013, .002+wd*U), v, 14+6*sin(U*pi*.8)*(1-V*.6)); roll = clip(1-(1-U)/.10, 0, 1)**2; n = norm(np.stack([sin(e+.4), 0*e, cos(e+.4)], -1)); return P-n*(7*roll)[..., None]
def lapel_paint(U, V, P):
    wd = key([(0, .10), (.22, .235), (.5, .19), (1, .012)], V)*310; return edge_trim(np.minimum(np.minimum((1-U)*wd, 60), V*170+3), V*200, P, .95, U, V, 0, 26)
def front(U, V):
    s = key([(0, 13), (.06, -8), (.14, -40), (.3, -110), (.6, -260), (1, -462)], V); th = U*(coat_edge(s)+.15+.5*sm(-75, -30, s)); x = trunk(th, s, 1.5+0*U); vee = x[..., 1] < -66-150*(1-clip(np.abs(x[..., 0])/88, 0, 1)); f = np.where(s > -10, 3*ga(s+2, 10), 0); x[..., 2] += f+2.6*sm(-3, 6, -66-150*(1-clip(np.abs(x[..., 0])/88, 0, 1))-x[..., 1]); return x
def front_paint(U, V, P):
    x, y = P[..., 0], P[..., 1]; line = -66-150*(1-clip(x/88, 0, 1)); d = line-y; vest = d > 0; pl = ridge(x/5.2+.6*noise(x*.05, y*.02), 1.3)*.9*(y < -40); sh = cloth(P, U, V, .93, .07); rgb = IVORY*sh[..., None]; rgb = rgb*(1-.10*(pl < -.5))[..., None]; k = np.zeros(U.shape)+CLOTH; h = pl+WEAVE(P)
    v = cloth(P, U, V, 1., .16)[..., None]*hx('463a4c'); q = np.abs(x-50+.06*(y+300)); v = v*(1-.45*ga(q, 1.6))[..., None]; hv = stitch(x-50+.06*(y+300), y, 0)+.25*noise(x*.5, y*.5, 1)
    hv = hv+.5*ga(((x+y*.6)/15 % 1-.5)*15, .8)*-1+.5*ga(((x-y*.6)/15 % 1-.5)*15, .8)*-1   # quilted
    rgb = np.where(vest[..., None], v, rgb); k = np.where(vest, .45, k); h = np.where(vest, hv, h); pipe = (d > -1) & (d < 5); rgb = np.where(pipe[..., None], GOLD, rgb); k = np.where(pipe, 1., k); h = np.where(pipe, 1.3*sqrt(clip(1-((d-2)/3)**2, 0, 1)), h)
    pl2 = vest & (x < 9) & (d > 5); rgb = np.where(pl2[..., None], rgb*.8, rgb); h = h-1.2*ga(x-9, 1.1)*vest; bd = np.hypot(x, (y+228) % 34-17); b = (bd < 6.2) & (y < -226) & vest; rgb = np.where(b[..., None], GOLD*1.1, rgb); k = np.where(b, 1., k); h = np.where(b, 2.4*sqrt(clip(1-(bd/6.4)**2, 0, 1)), h); return dict(rgb=rgb, kind=k, h=h)
def cravat(U, V):
    """a soft fall of cloth under the chin, in three folds"""
    w = key([(0, 13), (.10, 17), (.45, 31), (.85, 38), (1, 34)], V); y = -44-118*V-9*(1-U)*V+6*cos(U*7)*V; x = w*U; base = 5+trunk(U*.35, np.minimum(-24, y+26), 0)[..., 2]; z = base+9*sin(pi*clip(V*1.1, 0, 1))+(5+8*V)*np.abs(cos(U*6.5+.8*V))*(1-.4*U)-16*U**3; return np.stack([x, y, z], -1)
def cravat_paint(U, V, P): f = np.abs(cos(U*6.5+.8*V)); rgb = IVORY*(cloth(P, U, V, .82, .06)+.16*f)[..., None]; e = (1-V)*110 < 5; return dict(rgb=np.where(e[..., None], IVORY*.75, rgb), kind=CLOTH, h=WEAVE(P)*.6)
def dome(c, rx, ry, rz, tilt=0.):
    """half a boss on the middle line, facing forward"""
    def f(U, V): a = pi*U; r = sin(V*pi/2); return np.stack([c[0]+rx*r*sin(a), c[1]+ry*r*cos(a)+tilt*cos(V*pi/2)*rz, c[2]+rz*cos(V*pi/2)], -1)
    return f
def flat(rgb, kind, h=None): return lambda U, V, P: dict(rgb=np.broadcast_to(rgb, U.shape+(3,)), kind=kind, h=0. if h is None else h(U, V, P))

# ---- belts
def belt(U, V, lo=-468., hi=-428., off=16.5, bulge=2.4):
    th = pi*U; s = hi+(lo-hi)*V; q = clip(np.minimum(V, 1-V)/.12, 0, 1); return trunk(th, WAIST+(s-WAIST)*.25, 0)*[1, 0, 1]+np.stack([0*s, s+3*cos(th), 0*s], -1)+np.stack([sin(th), 0*s, cos(th)], -1)*(off-5*(1-q)**2+bulge*q)[..., None]
def belt_paint(U, V, P): e = np.minimum(V, 1-V)*40; al = U*400; n = fbm(P[..., 0]*.05, P[..., 1]*.1, P[..., 2]*.05); rgb = BROWN*(1+.25*n+.35*ga(e-1.5, 2))[..., None]; st = ga(e-6.5, .9)*(sin(al*1.1) > -.1); dot = np.hypot((al % 26)-13, (V-.5)*40); s = dot < 3.6; rgb = mix(rgb, hx('c9a878'), st*.7); return dict(rgb=np.where(s[..., None], GOLD, rgb), kind=np.where(s, 1., LEATHER), h=np.where(s, 1.8*sqrt(clip(1-(dot/3.7)**2, 0, 1)), .5*n+st*.4))
def sling(U, V):
    th = 2*pi*U; s = WAIST-28-22*sin(th+.5)-24*V-10; q = clip(np.minimum(V, 1-V)/.2, 0, 1); w = 150; t = clip((s-WAIST)/(HEM-WAIST), 0, 1); wx = key(SKIRT['w'], t); zf = key(SKIRT['f'], t); zb = -key(SKIRT['b'], t); c = cos(th); return np.stack([(wx+10+3*q)*np.sign(sin(th))*np.abs(sin(th))**.9, s, np.where(c > 0, zf+10+3*q, zb+10+3*q)*np.sign(c)*np.abs(c)**.9+ZC], -1)
def buckle(U, V):
    """a pointed plate of gold with a stone, half of it"""
    a = pi*U; r = V; w = 33*r*(np.abs(sin(a))**.8); y = -448+38*r*np.sign(cos(a))*np.abs(cos(a))**1.25; z = 94+4+27+7*(1-r**2.2)-6*(r > .985); return np.stack([w, y, z-w*w*.006], -1)
def buckle_paint(U, V, P): d = V; h = 1.6*ga(d-.86, .06)+1.2*ga(d-.62, .05)+.9*(np.abs(sin(6*pi*U)))*ga(d-.74, .07); return dict(rgb=GOLD*(.75+.35*clip(h, 0, 1.6))[..., None], kind=1., h=h*1.3)
def pouch(U, V):
    a = 2*pi*U; e = .55; r = np.minimum(1, sin(V*pi)**.42); y = -508+42*np.sign(cos(V*pi))*np.abs(cos(V*pi))**.55; c, s = cos(a), sin(a); x = 36*r*np.sign(s)*np.abs(s)**e; z = 21*r*np.sign(c)*np.abs(c)**e+4*(V > .4); t = 1.92; return np.stack([-(184*sin(t))-(x*cos(t)+z*sin(t))*1., y, 128*cos(t)-14+(z*cos(t)-x*sin(t))], -1)
def pouch_paint(U, V, P): n = fbm(P[..., 0]*.05, P[..., 1]*.05, P[..., 2]*.05); f = V < .46; e = np.abs(V-.46)*90; rgb = hx('5a3b28')*(1+.3*n+.18*f)[..., None]*(1-.6*ga(e, 2))[..., None]; c = np.hypot((np.abs(U-.0) if 0 else np.minimum(U, 1-U))*150, (V-.44)*90); b = c < 7; return dict(rgb=np.where(b[..., None], GOLD, rgb), kind=np.where(b, 1., LEATHER), h=np.where(b, 3*sqrt(clip(1-(c/7.2)**2, 0, 1)), 2.0*f+.4*n))

# ---- legs
LEG = [(-430, (52, 2, 53, 80, 76)), (-500, (66, 0, 67, 88, 97)), (-560, (79, -4, 77, 91, 105)), (-640, (99, -3, 80, 90, 99)), (-800, (146, 1, 73, 80, 84)), (-950, (184, 1, 60, 67, 66)), (-1043, (205, -5, 55, 62, 58)), (-1130, (222, -16, 53, 54, 56))]
def leg(U, V):
    y = -430-700*V; x, z, rx, zf, zb = key(LEG, y); th = pi+2*pi*U; c, s = cos(th), sin(th); k = y+1043
    f = 5.0*ga(k-22, 66)*ridge(k/15+1.2*c+noise(y*.02, th))*(.5-.5*c)+4.8*ga(y+1085, 44)*ridge(y/11+.7*sin(th*2)+noise(y*.03, th, 2))+4.6*ga(y+650, 100)*ridge((y+s*60)/23+.7*noise(y*.012, th*1.2, 5))*(.45+.55*np.maximum(0, -s))+2.6*noise(th*1.4, y*.006, 9)
    P = np.stack([x+(rx+f)*s, y+0*s, z+np.where(c > 0, zf, zb)*np.sign(c)*np.abs(c)**.95+f*c], -1); P[..., 0] = np.where(P[..., 0] < 1.5, 1.5-.02*(1.5-P[..., 0]), P[..., 0]); return P
def leg_paint(U, V, P): sh = cloth(P, U, V, 1., .16); th = 2*pi*U; q = (U-.75)*420; h = WEAVE(P)*.8+stitch(q, P[..., 1], 0); rgb = hx('474d68')*sh[..., None]*(1-.35*ga(q, 1.8))[..., None]; return dict(rgb=rgb, kind=CLOTH, h=h)
def leg_w(g, *_):
    x, y = g[:, 0], g[:, 1]; hip = sm(0, 1, (y+np.maximum(0, 60-x)*.35+598+140*(1-sm(-70, 30, g[:, 2])))/(146+140*(1-sm(-70, 30, g[:, 2])))); ca = sm(-985, -1100, y); t2 = sm(-640, -880, y); c2 = sm(-1180, -1390, y); ft = np.maximum(sm(-1590, -1672, y)*.8, sm(30, 135, g[:, 2])*(y < -1540)); up = (1-hip)*(1-ca); lo = ca*(1-ft); toe = sm(20, 80, g[:, 2])
    return dict(Waist=hip, R_ThighTwist01=up*(1-t2), R_ThighTwist02=up*t2, R_CalfTwist01=lo*(1-c2), R_CalfTwist02=lo*c2, R_Foot=ft*(1-toe), R_ToeBase=ft*toe)

# ---- boots: rings down the shin, a fan of them round the heel, then forward to the toe
SHIN = [(-1068, (212, -13, 60, 62, 64)), (-1130, (223, -20, 59, 58, 66)), (-1210, (239, -29, 56, 54, 65)), (-1330, (260, -28, 47, 48, 54)), (-1450, (279, -25, 40.5, 43, 45)), (-1530, (291, -22, 39, 43, 44)), (-1572, (298, -21, 39, 43, 45))]
def boot(U, V, off=0.):
    th = 2*pi*U; c, s = cos(th), sin(th); A, B = .56, .74   # u 0 in front, the seam there hidden under laces
    y = -1068-504*np.minimum(V, A)/A; x, z, rx, zf, zb = key(SHIN, y); k = 1-V/A; peak = 34*ga(np.angle(exp(1j*th)), .75)*sm(.86, 1, k); fold = 2.6*ga(y+1515, 48)*ridge(y/10.5+.8*cos(th)+.5*noise(y*.03, th*1.4))+1.2*noise(th*1.3, y*.01, 3)
    P1 = np.stack([x+(rx+off+fold)*s, y+peak, z+np.where(c > 0, zf, zb)*c+(off+fold)*c], -1)
    p = clip((V-A)/(B-A), 0, 1)*pi/2; zq = 22+162*clip((V-B)/(1-B), 0, 1)**.92; Lb = key([(0, 88), (.44, 101), (.785, 117), (1.05, 97), (1.22, 90), (pi/2, 84)], p); wd = key([(0, 39), (.8, 35), (pi/2, 39)], p); fy = key([(22, -1572), (60, -1584), (100, -1603), (140, -1618), (166, -1630), (184, -1650)], zq); by = key([(22, -1656), (100, -1662), (150, -1662), (184, -1655)], zq); wd = np.where(V > B, key([(22, 39), (60, 43), (100, 46), (135, 43), (160, 34), (176, 22), (184, 6)], zq), wd)
    F = np.stack([298+0*zq, np.where(V > B, fy, -1572.), np.where(V > B, zq, 22.)], -1); K = np.where((V > B)[..., None], np.stack([298+0*zq, by, zq], -1), np.stack([298+0*zq, -1572-Lb*sin(p), 22-Lb*cos(p)], -1)); C = (F+K)/2; D = (F-K)/2; e = np.where(c > 0, .95, .95-.42*sm(.4, 1.3, p)); cc = np.sign(c)*np.abs(c)**e; ss = np.sign(s)*np.abs(s)**np.where(c > 0, 1., 1-.45*sm(.4, 1.3, p)); nD = norm(D)
    fo = 2.2*ga(p-.3, .5)*ridge(p*9+.6*c)*np.maximum(0, c); P2 = C+D*cc[..., None]+nD*((off+fo)*cc)[..., None]; P2[..., 0] += (wd+off)*ss; P2[..., 0] += .13*(np.maximum(0, P2[..., 2]-20))-.0*zq
    return np.where((V <= A)[..., None], P1, P2)
def boot_paint(U, V, P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n = fbm(x*.03, y*.02, z*.03); fine = noise(x*.35, y*.35, z*.35); base = hx('4a3429'); d = U*340; d = np.minimum(d, 340-d); sh = 1+.28*n+.05*fine; h = .35*fine+.4*n; rgb = base*sh[..., None]
    b = np.abs(U-.5)*340; h = h+stitch(b, y, 0); rgb = rgb*(1-.4*ga(b, 2))[..., None]; toe = (V > .885); td = (V-.885)*600; rgb = np.where(toe[..., None], rgb*.72, rgb); h = h+1.2*toe+.5*ga(td-4, .8)*(sin(d*1.2) > -.1)-1.*ga(td, 1.2)
    sh_ = V < .56; lace = sh_ & (V > .06) & (d < 21); yy = V/.56*504; cr = np.minimum(ga(((yy+d*.7) % 27-13.5), 2.3)+ga(((yy-d*.7) % 27-13.5), 2.3), 1)*(d < 17); rgb = np.where(lace[..., None], base*.45, rgb); h = np.where(lace, -1.5, h); rgb = mix(rgb, hx('c8a878'), cr*lace); h = h+3*cr*lace; ey = np.hypot(d-21, (yy % 27)-13.5); er = lace_ = (ey < 4) & sh_ & (V > .06) & (V < .54); rgb = np.where(er[..., None], GOLD, rgb); k = np.where(er, 1., LEATHER); h = np.where(er, 1.4, h); top = V*504/.56 < 7; rgb = np.where(top[..., None], GOLD, rgb); k = np.where(top, 1., k); return dict(rgb=rgb, kind=k, h=h)
def band(v0, v1, off):
    """a strap over the boot"""
    return lambda U, V: boot(U, v0+(v1-v0)*V, off-6*(1-clip(np.minimum(V, 1-V)/.18, 0, 1))**2)
def topcuff(U, V):
    q = clip(np.minimum(V, 1-V)/.06, 0, 1); P = boot(U, .002+.135*V, 9+9*(1-V)-7*(1-q)**2); th = 2*pi*U; P[..., 1] -= 30*V*ga(np.angle(exp(1j*th)), .55)-10*V*ga(np.angle(exp(1j*(th-pi))), .7); return P
def topcuff_paint(U, V, P): e = np.minimum(V, 1-V)*125; al = U*380; n = fbm(P[..., 0]*.04, P[..., 1]*.03, P[..., 2]*.04); rgb = hx('6a4631')*(1+.28*n)[..., None]; pipe = e < 6; v = braid(e-12, al, 20, 380/12)*((e > 12) & (e < 32)); rgb = mix(rgb*(1-.25*((e > 10) & (e < 34)))[..., None], GOLD*.62, v*.85); k = np.where(pipe, 1., np.where(v > .5, CLOTH, LEATHER)); return dict(rgb=np.where(pipe[..., None], GOLD, rgb), kind=k, h=np.where(pipe, 1.5*sqrt(clip(1-((e-3)/3.2)**2, 0, 1)), .5*n+v*.9))
def strap_paint(U, V, P): e = np.minimum(V, 1-V)*24; d = U*300; n = noise(d*.1, V*5); rgb = hx('6a4631')*(1+.2*n+.3*ga(e-1, 1.5))[..., None]; q = np.maximum(np.abs(d-62)/15, np.abs(V-.5)*24/11.5); b = (q < 1) & (q > .62) | (np.abs(d-62) < 1.6) & (q < 1); rgb = np.where(b[..., None], GOLD*1.05, rgb); return dict(rgb=rgb, kind=np.where(b, 1., LEATHER), h=np.where(b, 1.8, .3*n+.4*ga(e-4, .8)*(sin(d*1.2) > 0)))
def sole(U, V):
    a = 2*pi*U; t = .5-.5*cos(a); side = np.sign(sin(a)); z = -70+255*t; w = key([(-70, 5), (-61, 22), (-40, 32), (0, 34), (50, 41), (100, 46), (140, 43), (165, 32), (178, 19), (185, 5)], z); e = 3.*sm(0, .15, V); heel = 1-sm(-22, -12, z)
    y = key([(0, -1652), (.12, -1657), (.55, -1675), (.62, -1675), (1, -1675)], V)+(1-heel)*0; arch = 7*ga(z+2, 26)*sm(.5, .62, V)*0; k = 1-sm(.60, 1, V)*.985; zz = 57+(z-57)*(1+e/125*1.)*np.where(V > .6, k, 1); x = 298+side*(w+e)*np.where(V > .6, k, 1)+.13*np.maximum(0, zz-20); return np.stack([x, y+arch, zz], -1)
def sole_paint(U, V, P): y = P[..., 1]; rgb = hx('2a1d18')*(1+.5*ga(V-.1, .06)+.2*noise(U*90, V*6))[..., None]; return dict(rgb=rgb, kind=LEATHER, h=-1.2*ga(y+1666, 1.2))

# ---- hands: a solid of soft-joined capsules, turned into a mesh and thinned by Blender
FING = [(16, 24, 71, 11.2, .83), (19, 76, 77, 9.3, .10), (-1, 79, 84, 9.5, .01), (-21, 76, 78, 9.0, -.07), (-40, 70, 63, 8.0, -.16)]
def finger(f, t): o, st, L, r, sp = FING[f]; return np.stack([st+L*t*cos(sp), -3-(9 if f == 0 else 3)*t+0*t, o+L*t*sin(sp)], -1)   # (along, up, forward) from the wrist
def smin(a, b, k): h = clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def hand_field(p):
    def cap(a, b, ra, rb, sq=(1, 1)): ab = b-a; t = clip(((p-a)@ab)/(ab@ab), 0, 1); d = p-a-t[..., None]*ab; return np.sqrt((d[..., 0])**2+(d[..., 1]*sq[0])**2+(d[..., 2]*sq[1])**2)-(ra+(rb-ra)*t), t
    q = p-np.array([44, -1, -11]); q = q-np.stack([0*q[..., 0], -.0016*(q[..., 2]**2)-.03*q[..., 0], 0*q[..., 0]], -1); b = np.abs(q)-np.array([30, 3, 24+.05*q[..., 0].clip(-40, 40)[..., None][..., 0]*0+0]) if 0 else np.abs(q)-np.array([30, 3, 25]); pal = np.linalg.norm(np.maximum(b, 0), axis=-1)+np.minimum(b.max(-1), 0)-11.5
    w, _ = cap(np.array([-90., 6, -4]), np.array([12., -1, -8]), 22.5, 24, (1.28, 1)); d = smin(pal, w, 22); th, _ = cap(np.array([14., -9, 8]), np.array([46., -10, 21]), 15, 12.5); d = smin(d, th, 14); hy, _ = cap(np.array([14., -8, -30]), np.array([56., -6, -34]), 11, 10); d = smin(d, hy, 12); own = np.zeros(p.shape[:-1])-1; tt = np.zeros(p.shape[:-1]); best = d+2.0
    for f in range(5):
        r = FING[f][3]; e = None
        for t0, t1, ra, rb in ((-.12, .43, 1.02, .93), (.43, .74, .94, .84), (.74, .955, .85, .70)):
            c, t = cap(finger(f, np.array(t0)), finger(f, np.array(t1)), r*ra, r*rb, (1.06, 1)); bulge = 0; e = c if e is None else smin(e, c, 1.5)
        for kn, g_ in ((.43, .10), (.74, .07)): c = np.linalg.norm(p-finger(f, np.array(kn))-np.array([0, 1.4, 0]), axis=-1)-r*(.93+g_*.25); e = smin(e, c, 3)
        ab = finger(f, np.array(1.))-finger(f, np.array(0.)); t = ((p-finger(f, np.array(0.)))@ab)/(ab@ab); on = e < best; own = np.where(on, f, own); tt = np.where(on, t, tt); best = np.minimum(best, e); d = smin(d, e, 9 if f == 0 else 2.2)
    return d, own, tt
def hand(part, joints, n=1900):
    from skimage.measure import marching_cubes
    st = 1.7; lo = np.array([-76., -34, -66]); hi = np.array([178., 30, 82]); ax = [np.arange(a, b, st) for a, b in zip(lo, hi)]; p = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d, _, _ = hand_field(p); d = np.maximum(d, -70-p[..., 0])
    v, f, _, _ = marching_cubes(d, 0., spacing=(st,)*3); v += lo; me = bpy.data.meshes.new('hand'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('hand', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 3; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n*2/len(f)); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); v = np.array([q.co[:] for q in ev.vertices]); f = np.array([t.vertices[:] for t in ev.loop_triangles])
    keep = ~(v[f][:, :, 0] < -67).all(1); f = f[keep]; use = np.unique(f); re = -np.ones(len(v), int); re[use] = np.arange(len(use)); v = v[use]; f = re[f]
    a = v[f]; vol = (np.cross(a[:, 0], a[:, 1])*a[:, 2]).sum(); f = f if vol > 0 else f[:, ::-1]
    _, own, t = hand_field(v); w = {'R_Hand': np.zeros(len(v))}; S = lambda a, b: sm(a, b, t)
    for k in range(5):
        on = own == k; base = sm(-.10, .10, t); i, j = sm(.34, .52, t), sm(.66, .82, t); w[f'R_Digit{k}_0'] = on*base*(1-i); w[f'R_Digit{k}_1'] = on*base*(i-j); w[f'R_Digit{k}_2'] = on*base*j; w['R_Hand'] = w['R_Hand']+on*(1-base)
    w['R_Hand'] = w['R_Hand']+(own < 0); fo = 1-sm(-26, 4, v[:, 0]); w['R_ForearmTwist02'] = fo*w['R_Hand']; w['R_Hand'] = w['R_Hand']*(1-fo)
    # soft edges between neighbours' weights
    E = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); deg = np.bincount(E[:, 0], minlength=len(v)).clip(1)
    for b in w:
        for _ in range(2): s = np.bincount(E[:, 0], w[b][E[:, 1]], minlength=len(v))/deg; w[b] = .5*w[b]+.5*s
    tip = (own >= 0)*sm(.78, .84, t)*sm(1.04, .98, t); wr = joints['R_Hand']; c = np.zeros((len(v), 3)); top = np.zeros(len(v)); lat = np.zeros(len(v))
    for k in range(5): q = finger(k, clip(t, 0, 1)); on = own == k; r = FING[k][3]; top = np.where(on, (v[:, 1]-q[:, 1])/r, top); lat = np.where(on, np.abs(v[:, 2]-q[:, 2])/r, lat)
    nail = tip*sm(.42, .62, top); tint = np.ones((len(v), 3))*.86; knu = sum(ga(t-a, .05) for a in (.0, .43, .74))*(own >= 0)*sm(.2, .7, top); tint = tint*(1-np.outer(knu*.12+.10*sm(.6, 1.0, t)*(own >= 0), [.2, 1, .9])); tint = tint*(1-nail[:, None])+np.array([1.0, .84, .82])*nail[:, None]
    part.loose.append(dict(xyz=v+wr, tri=f, w=w, zone=8, tint=tint)); print('hand', len(v), len(f))

def build(old_bones, fingers):
    bones, J = even(old_bones); part = Part(bones); names = [b for b, _ in bones]; part.swap = [names.index(('R_' if n[0] == 'L' else 'L_')+n[2:]) if n[:2] in ('L_', 'R_') else i for i, n in enumerate(names)]; A = part.add; L = lambda n: np.linspace(0, 1, n+1)
    W = lambda f: (lambda g, u, v: f(g)); mid = lambda **k: (lambda g, u, v: {b: np.full(len(g), a) for b, a in k.items()})
    A('coat', coat, 0, 0, 470, 1010, coat_paint, W(skirt_w), us=np.concatenate([[0, .005, .013, .03, .055], np.linspace(.085, .975, 36), [.990, 1]]), vs=np.concatenate([np.linspace(0, .52, 25)[:-1], np.linspace(.52, .982, 27), [.992, 1]]))
    A('sleeve', sleeve, 26, 0, 285, 510, sleeve_paint, W(arm_w), closed=True, vs=np.concatenate([np.linspace(0, .5, 13)[:-1], np.linspace(.5, .8, 15)[:-1], np.linspace(.8, 1, 9)]))
    A('cuff', cuff, 28, 0, 330, 125, cuff_paint, W(arm_w), closed=True, vs=[0, .03, .08, .3, .6, .9, .97, 1]); A('flap', flap, 0, 0, 170, 135, flap_paint, W(lambda g: {b: v*(.78 if b != 'R_Clavicle' else 1)+(.22 if b == 'R_Clavicle' else 0) for b, v in arm_w(g).items()}), us=np.concatenate([[0, .03], np.linspace(.09, .91, 15), [.97, 1]]), vs=[0, .12, .25, .4, .55, .7, .85, .95, 1])
    A('collar', collar, 0, 0, 240, 62, collar_paint, W(torso_w), us=np.concatenate([[0, .02], np.linspace(.06, 1, 21)]), vs=[0, .2, .45, .7, .88, .95, 1]); A('lapel', lapel, 0, 20, 85, 215, lapel_paint, W(torso_w), us=[0, .15, .35, .55, .75, .9, 1])
    A('front', front, 14, 0, 125, 490, front_paint, W(torso_w), vs=np.concatenate([[0, .02, .04, .06, .09], np.linspace(.13, 1, 24)])); A('cravat', cravat, 14, 12, 40, 118, cravat_paint, W(torso_w)); A('brooch', dome((0, -50, 67), 13, 13, 11), 10, 5, 34, 24, flat(GOLD, 1., lambda U, V, P: 1.5*ga(V-.8, .1)), W(torso_w), density=.8)
    A('belt', belt, 40, 0, 440, 46, belt_paint, W(torso_w), vs=[0, .06, .14, .5, .86, .94, 1]); A('sling', sling, 64, 4, 480, 26, belt_paint, lambda g, u, v: dict(Waist=1+0*u), closed=True, mirror=False, density=.7); A('buckle', buckle, 16, 0, 60, 40, buckle_paint, W(torso_w), vs=[0, .3, .6, .85, .98, 1])
    A('pouch', pouch, 24, 14, 190, 90, pouch_paint, mid(Waist=.62, L_ThighTwist01=.38), closed=True, mirror=False, density=.8)
    A('leg', leg, 28, 0, 420, 700, leg_paint, W(leg_w), closed=True, vs=np.concatenate([np.linspace(0, .75, 20)[:-1], np.linspace(.75, 1, 14)]), density=.8)
    A('boot', boot, 26, 0, 340, 760, boot_paint, W(leg_w), closed=True, vs=np.concatenate([[0, .012], np.linspace(.05, .44, 11), np.linspace(.46, .56, 7), np.linspace(.585, .74, 7), np.linspace(.775, .94, 7), [.965, .985, 1]])); A('topcuff', topcuff, 28, 0, 400, 130, topcuff_paint, W(leg_w), closed=True, vs=[0, .02, .06, .25, .5, .75, .94, .98, 1])
    for a, b in ((.40, .436), (.535, .572)): A('strap', band(a, b, 5.5), 24, 0, 300, 28, strap_paint, W(leg_w), closed=True, vs=[0, .08, .18, .5, .82, .92, 1])
    A('sole', sole, 36, 0, 560, 60, sole_paint, lambda g, u, v: leg_w(g*[1, 1, 1]), closed=True, vs=[0, .12, .3, .55, .62, 1], density=.7)
    for c, r, d in (((0, -47, 86), 8.5, 17), ((0, -448, 126), 10, 14)):
        f = dome(c, r, r*1.1, d); u, v = np.meshgrid(L(9), L(5)); P = f(u, v); m, n = u.shape; i = np.arange(m*n).reshape(m, n); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); g = P.reshape(-1, 3); part.loose.append(dict(xyz=g, tri=np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])[:, ::-1], w=torso_w(g), zone=7, tint=np.repeat((.55+.75*clip((P[..., 1]-c[1])/r*.5+.5, 0, 1)).reshape(-1, 1), 3, 1)))
    hand(part, J); return part, J
