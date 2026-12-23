"""(23 Dec) The man's body (part `m`) and head (`VisageM`): a war coat in the player's dye wrapped across the chest over a linen shirt, steel lames on the
shoulders, steel over leather on forearms and shins, a broad belt with a sash, thigh-long skirts that leave the knees free. Broader and squarer than the
woman's and cut differently; the ways of making cloth, boots and hands are hers (hero_f.py), laid out on his bones. See hero.py."""
from hero import *
import importlib.util
def own(name):   # a copy of a module whose numbers can be changed without changing hers
    q = importlib.util.spec_from_file_location(name+'_his', os.path.join(os.path.dirname(os.path.abspath(__file__)), name+'.py')); m = importlib.util.module_from_spec(q); q.loader.exec_module(m); return m
F = own('hero_f'); interp = np.interp
F.RING = [(12, (60, -8, 57, 16, -60)), (-8, (64, -32, 60, 4, -66)), (-26, (90, -58, 72, -10, -82)), (-44, (138, -84, 95, -34, -101)), (-60, (178, -112, 112, -66, -114)), (-95, (191, -146, 119, -108, -121)), (-150, (184, -192, 122, -158, -124)),
          (-220, (168, -234, 121, -224, -117)), (-300, (147, -306, 106, -302, -103)), (-390, (129, -392, 96, -392, -91)), (-440, (128, -441, 96, -441, -91)), (-486, (137, -486, 101, -486, -100)), (-560, (155, -560, 105, -560, -117)), (-660, (170, -660, 104, -660, -120))]
F.ZC = -9.; F.CREASE = 1.; F.WAIST, F.HEM = -482., -930.
F.COLLARBONE = (-190, -95)
F.LAPEL = lambda t: sm(.0, .05, t)
F.bust = lambda x, y, z: (z > 0)*(5.5*ga(y+180, 52)*sm(150, 70, np.abs(x))*(1-.35*ga(x, 20)))+(z < 0)*0.
F.SKIRT = dict(w=[(0, 150), (.16, 176), (.4, 205), (.7, 238), (1, 268)], f=[(0, 112), (.16, 126), (.45, 138), (1, 160)], b=[(0, -112), (.16, -141), (.45, -170), (1, -208)])
F.COAT_S = [(0, -22), (.10, -62), (.26, -150), (.58, -482.), (.66, -556), (1, -930.)]
F.EDGE = [(-20, .62), (-60, .56), (-130, .40), (-200, .16), (-240, .0), (-474, .0), (-484, .16), (-500, .24), (-640, .30), (-940, .42)]
AX, AF = [80, 110, 199, 470, 688, 760], [70, 104, 167, 430, 677, 752]
F.XM = lambda x: interp(x, AF, AX); F.XI = lambda x: interp(x, AX, AF)
F.AXIS = [(104, (-47, -17, 68, 67)), (135, (-51, -18, 74, 71)), (170, (-55, -17, 73, 71)), (215, (-67, -15, 66, 65)), (300, (-94, -12, 58, 60)), (400, (-122, -8, 52, 55)), (430, (-129, -6, 52, 55)), (520, (-140, -8, 52, 53)), (600, (-147, -10, 45, 47)), (668, (-152, -10, 39, 42))]
YM, YF = [-1720, -1644, -930, -590, -481, -264, -75, 40], [-1720, -1644, -850, -521, -427, -239, -75, 40]
F.YW = lambda g: np.stack([g[:, 0]*.84, interp(g[:, 1], YM, YF), g[:, 2]+12], 1)
def his_leg(P, foot=1.10, wide=1.14):
    """her leg, longer in the thigh, thicker, and set where his bones are"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; lo = y < -1130; cx, cz, _, _, _ = key(F.LEG, np.maximum(y, -1130)); q = key(F.SHIN, np.clip(y, -1572, -1068)); cx, cz = np.where(lo, q[0], cx), np.where(lo, q[1], cz); k = np.where(y < -1560, foot, wide)-.02*sm(-1500, -1560, y)
    dx = interp(-y, [430, 560, 1043, 1572, 1700], [9, 10, -14, -30, -30]); dz = interp(-y, [430, 560, 800, 1043, 1300, 1700], [-10, -14, -26, -40, -50, -50]); return np.stack([np.maximum(.3, cx+(x-cx)*k+dx), interp(y, [-1700, -1644, -1043, -522, -446, -400], [-1696, -1640, -1132, -592, -482, -436]), cz+(z-cz)*k+dz], -1)
STEELY = lambda P, V, base=1.: STEEL*(base*(.80+.20*fbm(P[..., 0]*.03, P[..., 1]*.03, P[..., 2]*.03)+.05*noise(P[..., 0]*.6, P[..., 1]*.08, P[..., 2]*.6)))[..., None]
def rivets(d, al, at, step, r=3.): q = np.hypot((al % step)-step/2, d-at); return q < r, 1.7*sqrt(clip(1-(q/(r+.2))**2, 0, 1))
def plate_paint(e, al, P, V, extra=0., rim=7., tone=1.):
    """steel: a raised bronze rim, rivets inside it, fine scratches"""
    rgb = STEELY(P, V, tone); h = np.asarray(extra)+.25*noise(P[..., 0]*.12, P[..., 1]*.12, P[..., 2]*.12); m = e < rim; rgb = np.where(m[..., None], GOLD*.72, rgb); h = np.where(m, 1.7*sqrt(clip(1-((e-rim*.42)/(rim*.6))**2, 0, 1)), h); g = (e > rim) & (e < rim+2); rgb = np.where(g[..., None], rgb*.45, rgb); b, bh = rivets(e, al, rim+8, 34.); return dict(rgb=np.where(b[..., None], GOLD*.8, rgb), kind=1., h=np.where(b, bh, h-1.*g))
def trim(e, al, P, U, V, base, dark=.60):
    """his edges: a plain corded border and one line of thread, no scrolls"""
    sh = F.cloth(P, U, V, base); rgb = np.repeat(sh[..., None], 3, -1); k = np.zeros(U.shape); h = F.WEAVE(P); band = (e > 4) & (e < 20); rgb = np.where(band[..., None], rgb*dark, rgb); q = np.abs(((al+0*e) % 24)-12); v = ga(np.abs(e-12)-(5.2-q*.55).clip(0), 1.)*band; rgb = mix(rgb, GOLD*.60, v*.85); k = np.where(v > .5, CLOTH, k); h = h+.7*v+.6*band; pipe = e < 4; rgb = np.where(pipe[..., None], GOLD*(.74+.14*sin(al*.9))[..., None], rgb); k = np.where(pipe, 1., k); return rgb, k, np.where(pipe, 1.5*sqrt(clip(1-((e-2)/2.2)**2, 0, 1)), h)
def coat_paint(U, V, P):
    s = F.coat_s(V); L = F.coat_len(s)*1.12; y = P[..., 1]; t = clip((s-F.WAIST)/(F.HEM-F.WAIST), 0, 1); low = s < F.WAIST+20; d = U*L+300*(~low); b = (1-U)*L+400*(~low); e = np.minimum(np.minimum(d, b+4), (1-V)*535+1); al = np.where(np.minimum(d, b) < (1-V)*535, y, U*L); rgb, k, h = trim(e, al, P, U, V, .80); rgb = rgb*(1.05-.12*t)[..., None]
    for at in (.36, .72): q = (U-at)*L; on = e > 20; h = h+on*(F.stitch(q, y, 0)+F.stitch(-q, y, 2)); rgb = rgb*(1-.32*ga(q, 1.8)*on)[..., None]
    q = (1-U)*L; h = h+(~low)*F.stitch(q, y, 0); rgb = rgb*(1-.32*ga(q, 1.8)*(~low))[..., None]; return dict(rgb=rgb, kind=k, h=h)
def edge(s): return key([(-24, .56), (-70, .42), (-130, .20), (-200, -.06), (-300, -.42), (-410, -.80), (-482, -1.0)], s)
def wrap(U, V):
    """the coat's one side folded over the other: from by his neck down to the far hip"""
    s = -26-458*V; a = edge(s); th = a+(-1.62-a)*U; P = F.trunk(th, s, 0); n = norm(np.stack([sin(th), 0*th, cos(th)], -1)); roll = clip(1-U/.03, 0, 1)**2+clip(1-(1-U)/.04, 0, 1)**2; f = 2.0*ga(U-.4, .32)*F.ridge((P[..., 1]+P[..., 0]*.75)/21+1.3*noise(th*2, s*.012, 5))*sm(-470, -300, s)*sm(-60, -170, s)+2.*ga(s+482, 60)*sin(th*24); return P+n*(10.6+5.4*(1-sm(.30, .75, U))+f*(1-.6*sm(.4, .8, U))-6*roll*(U < .5)-1.5*roll*(U > .5))[..., None]
def wrap_paint(U, V, P):
    L = (edge(-26-458*V)+1.62)*128; d = U*L; rgb, k, h = trim(d+4, V*480, P, U, V, .86)
    # bound in leather, stitched down, with a line of thread beside it
    n = fbm(P[..., 0]*.04, P[..., 1]*.04, P[..., 2]*.04); b = d < 17; e = np.minimum(d, 17-d); st = ga(np.abs(d-8.5)-5.2, .8)*(sin(V*480*1.1) > -.1); rgb = np.where(b[..., None], mix(hx('5a3b2a')*(1+.3*n+.4*ga(e-1, 1.5))[..., None], hx('c0a070'), st*.7), rgb); q = np.abs((((V*480) % 26)-13)); v = ga(np.abs(d-27)-(6-q*.5).clip(0), 1.1)*(d > 19); rgb = mix(rgb, GOLD*.5, v*.8)
    return dict(rgb=rgb, kind=np.where(b, LEATHER, np.where(v > .5, CLOTH, k*(d > 19))), h=np.where(b, 1.6*sqrt(clip(1-((d-8.5)/9)**2, 0, 1))+.3*n+.5*st, h*(d > 19)+.8*v))
def baldric(U, V):
    """a strap from the far shoulder to the near hip, front and back, over everything on his chest"""
    th = -.95+(2*pi)*U*.0+(.95+1.30)*U; c = interp(U, [0, .28, .62, 1], [-52, -150, -330, -470]); s = c+(V-.5)*46*(.75+.25*U); q = clip(np.minimum(V, 1-V)/.14, 0, 1); P = F.trunk(th+(V-.5)*.22, s, 0); n = norm(np.stack([sin(th), 0*th, cos(th)], -1)); return P+n*(np.where(th < edge(s)+.06, 1., 1.)*(20.5-3.5*sm(.12, 0, U))+2*q-7*(1-q)**2)[..., None]
def baldric_back(U, V):
    th = -.93-(2*pi-.93-1.28)*U; s = interp(U, [0, .12, .5, .85, 1], [-50, -78, -250, -440, -470])+(.5-V)*46; q = clip(np.minimum(V, 1-V)/.14, 0, 1); P = F.trunk(np.angle(exp(1j*th)), s, 0); n = norm(np.stack([sin(th), 0*th, cos(th)], -1)); return P+n*(17.+2*q-6*(1-q)**2)[..., None]
def baldric_paint(U, V, P):
    e = np.minimum(V, 1-V)*46; al = U*520; n = fbm(P[..., 0]*.05, P[..., 1]*.05, P[..., 2]*.05); rgb = hx('4d3326')*(1+.3*n+.35*ga(e-1.5, 2))[..., None]; st = ga(e-6.5, .9)*(sin(al*1.1) > -.1); rgb = mix(rgb, hx('b89868'), st*.6); q = np.maximum(np.abs(al-215)/24, np.abs(V-.5)*46/19); b = (q < 1) & (q > .66) | (np.abs(al-215) < 2.4) & (q < 1); b2, bh = rivets(np.abs(V-.5)*46, al, 0, 40., 3.4); b2 = b2 & (np.abs(al-215) > 40); return dict(rgb=np.where((b | b2)[..., None], STEEL*.85, rgb), kind=np.where(b | b2, 1., LEATHER), h=np.where(b, 2.6, np.where(b2, bh, .4*n+.4*st)))
def shirt(U, V): s = key([(0, 14), (.12, -10), (.3, -50), (1, -300)], V); return F.trunk(U*(.70+.25*sm(-75, -30, s)), s, 2.+3*ga(s+4, 9))
def shirt_paint(U, V, P):
    x, y = P[..., 0], P[..., 1]; pl = F.ridge(x/7+.8*noise(x*.05, y*.02), 1.3)*.8*(y < -45); rgb = hx('d8ccb2')*(F.cloth(P, U, V, .92, .08))[..., None]; slit = x < 2.2; rgb = np.where((slit & (y < -44))[..., None], rgb*.35, rgb); lace = np.minimum(1, ga(((y+x*1.3) % 22)-11, 1.7)+ga(((y-x*1.3) % 22)-11, 1.7))*(x < 11)*(y < -50); rgb = mix(rgb, hx('5a3b28'), lace); return dict(rgb=rgb, kind=np.where(lace > .5, LEATHER, CLOTH), h=pl+F.WEAVE(P)+1.6*lace-1.*slit)
def collar(U, V):
    a = .56; th = a+(pi-a)*U; B = F.trunk(th, -24+0*U, 10.); hg = key([(0, 34), (.15, 36), (.5, 37), (1, 40)], U); out = 5+9*V+3*sin(V*pi); roll = 5*clip(1-(1-V)/.08, 0, 1)**2+4*clip(1-U/.03, 0, 1)**2; return B+np.stack([sin(th)*(out-roll), hg*V, cos(th)*(out-roll)*.9-6*V*np.maximum(0, cos(th))], -1)
def collar_paint(U, V, P): rgb, k, h = trim(np.minimum((1-V)*38-1, U*250), U*250, P, U, V, .74); return dict(rgb=rgb, kind=k, h=h)
def lame(a0, x0, x1, off, flare, point):
    """a curved plate over the shoulder, longer on top"""
    def f(U, V): a = -a0+2*a0*U; n = 1-np.abs(2*U-1)**2.4; x = x0+(x1-x0+point*n)*V; roll = clip(1-(1-V)/.07, 0, 1)**2+clip(1-U/.035, 0, 1)**2+clip(1-(1-U)/.035, 0, 1)**2; return F.arm(a, x, off+flare*V**2+3.5*ga(a, .16)*sm(0, .5, V)-6*roll, 0)
    def p(U, V, P): L = (x1-x0+point*.6); w = 2*a0*82; e = np.minimum(np.minimum((1-V)*L-1, U*w), (1-U)*w); return plate_paint(e, np.where((1-V)*L < np.minimum(U, 1-U)*w, (U-.5)*w+17, V*L), P, V)
    return f, p
def shoulder_w(g): return {b: v*(.76 if b != 'R_Clavicle' else 1)+(.24 if b == 'R_Clavicle' else 0) for b, v in F.arm_w(g).items()}
def guard(U, V):
    """leather round the forearm with a steel plate riveted along the back of it"""
    x = 508+148*V; th = pi+2*pi*U; q = np.abs(np.angle(exp(1j*(th-.25)))); on = sm(1.22, 1.12, q)*sm(0, .05, V)*sm(1, .95, V); return F.arm(th, x, key([(0, 1), (.03, 9), (.5, 8), (.97, 7), (1, 0)], V)+on*(5.5+3.5*ga(q, .25)*1.), 0)
def guard_paint(U, V, P):
    th = pi+2*pi*U; q = np.abs(np.angle(exp(1j*(th-.25)))); al = U*330; n = fbm(P[..., 0]*.04, P[..., 1]*.04, P[..., 2]*.04); e = np.minimum(np.minimum((1.17-q)*52, V*148-7), (1-V)*148-7); lea = hx('57392a')*(1+.28*n)[..., None]; hl = .4*n; st = (np.abs(((V*148) % 37)-18.5) < 6) & (e < 0); lea = np.where(st[..., None], lea*1.35, lea); hl = hl+1.6*st; pl = plate_paint(np.maximum(e, 0), V*148, P, V); on = e > 0
    return dict(rgb=np.where(on[..., None], pl['rgb'], lea), kind=np.where(on, 1., LEATHER), h=np.where(on, pl['h'], hl))
def belt_paint(U, V, P): e = np.minimum(V, 1-V)*58; al = U*440; n = fbm(P[..., 0]*.05, P[..., 1]*.08, P[..., 2]*.05); rgb = hx('5d3d2b')*(1+.28*n+.35*ga(e-1.5, 2))[..., None]; st = ga(e-7, .9)*(sin(al*1.1) > -.1); rgb = mix(rgb, hx('b89868'), st*.6); q = np.maximum(np.abs((al % 62)-31)/11, np.abs(V-.5)*58/14); b = (q < 1); rgb = np.where(b[..., None], STEEL*.8*(1-.4*(q > .72))[..., None], rgb); return dict(rgb=rgb, kind=np.where(b, 1., LEATHER), h=np.where(b, 1.8+.8*(q < .72), .5*n+st*.4))
def buckle(U, V): a = pi*U; e = .32; x = 35*V*np.sign(sin(a))*np.abs(sin(a))**e; y = 34*V*np.sign(cos(a))*np.abs(cos(a))**e; return np.stack([np.maximum(0, x), F.WAIST-6+y, F.ZC+96+29+5*(1-V**3)-6*(V > .98)-x*x*.006], -1)
def buckle_paint(U, V, P): h = 2.2*ga(V-.84, .10)+1.5*ga(V-.30, .16)-1.2*ga(V-.60, .08); return dict(rgb=np.where((V > .66)[..., None], GOLD*.8, STEEL*.85)*(.7+.3*clip(h, 0, 1.4))[..., None], kind=1., h=h)
def tasset(U, V):
    """hanging plates of leather over the hip, bound in steel"""
    a = .74+.86*U; s = F.WAIST-14-150*V*(1-.16*np.abs(2*U-1)**2.5); t = clip((s-F.WAIST)/(F.HEM-F.WAIST), 0, 1); w = key(F.SKIRT['w'], t)+15; zf = key(F.SKIRT['f'], t)+20; zb = -key(F.SKIRT['b'], t)+15; c, q = cos(a), sin(a); r = 1+(5*np.abs(sin(V*pi*3))-5*(clip(1-(1-V)/.05, 0, 1)**2+clip(1-U/.05, 0, 1)**2+clip(1-(1-U)/.05, 0, 1)**2))/200; return np.stack([w*np.abs(q)**.9*r, s, np.where(c > 0, zf, zb)*np.sign(c)*np.abs(c)**.9*r+F.ZC], -1)
def tasset_paint(U, V, P):
    n = fbm(P[..., 0]*.04, P[..., 1]*.04, P[..., 2]*.04); e = np.minimum(np.minimum(U, 1-U)*170, (1-V)*140); al = np.where((1-V)*140 < np.minimum(U, 1-U)*170, U*170, V*140); rgb = hx('5a3a2a')*(1+.28*n)[..., None]; j = (V*3) % 1; g = ga(j-.0, .05)+ga(j-1., .05); rgb = rgb*(1-.55*g)[..., None]; h = .4*n-1.3*g; m = e < 7; rgb = np.where(m[..., None], STEELY(P, V, .85), rgb); h = np.where(m, 1.6, h); b, bh = rivets(e, al, 15, 28., 2.8); return dict(rgb=np.where(b[..., None], STEEL*.9, rgb), kind=np.where(m | b, 1., LEATHER), h=np.where(b, bh, h))
def sash(U, V):
    """two tails of the sash at his left hip"""
    w = 34+10*V; k = 2*U-1; a = -.52-.03*V; s = F.WAIST-10-320*V-26*(1-np.abs(((U*2) % 1)*2-1))*V; t = clip((s-F.WAIST)/(F.HEM-F.WAIST), 0, 1); W = key(F.SKIRT['w'], t)+24; Z = key(F.SKIRT['f'], t)+30; b = a+k*w/np.maximum(100, W); f = 6*cos(k*6+2*V)*(.4+V)+5*sin(V*7)*V; return np.stack([W*np.sign(sin(b))*np.abs(sin(b))**.9, s, Z*np.abs(cos(b))**.9+F.ZC+f], -1)
def sash_paint(U, V, P): e = np.minimum(np.minimum(U, 1-U)*80, (1-V)*330); rgb, k, h = trim(e+ (e > 4)*20, V*330, P, U, V, .50); mid = np.abs(U-.5)*80 < 2; end = ((1-V)*330 > 12) & ((1-V)*330 < 20); rgb = np.where(mid[..., None], rgb*.35, rgb); rgb = np.where(end[..., None], GOLD*.6, rgb); return dict(rgb=rgb, kind=np.where(end, CLOTH, k), h=h-1.5*mid)
# legs
fleg = lambda U, V: F.leg(U, V); leg = lambda U, V: his_leg(F.leg(U, V)); boot = lambda U, V: his_leg(F.boot(U, V))
def leg_paint(U, V, P): d = F.leg_paint(U, V, P); d['rgb'] = d['rgb']*np.array([1.0, .80, .60]); return d
def boot_paint(U, V, P):
    d = F.boot_paint(U, V, P); front = np.minimum(U, 1-U)*340 < 27; cover = front & (V < .56); base = hx('453128')*(1+.28*fbm(P[..., 0]*.03, P[..., 1]*.02, P[..., 2]*.03))[..., None]; d['rgb'] = np.where(cover[..., None], base, d['rgb']*.95); d['kind'] = np.where(cover, LEATHER, d['kind']); d['h'] = np.where(cover, 0., d['h']); return d
def shin(U, V):
    """a greave of steel over the front of the boot, a round cop at the knee"""
    a = (-1.12+2.24*U)*(1-.22*V)*(1+.1*(V < 0)); v = .012+.455*V; q = np.minimum(np.minimum(U, 1-U)/.05, np.minimum(V, 1-V)/.03); P = F.boot((a/(2*pi)) % 1, v, 9+7*ga(a, .22)+16*sm(.38, .24, V)-6*(1-clip(q, 0, 1))**2); return his_leg(P)
def shin_paint(U, V, P): e = np.minimum(np.minimum(U, 1-U)*138, np.minimum(V, 1-V)*420); j = ga(V-.23, .006)+ga(V-.25, .006); d = plate_paint(e, np.where(np.minimum(U, 1-U)*138 < np.minimum(V, 1-V)*420, V*420, U*138), P, V, -1.6*j); d['rgb'] = d['rgb']*(1-.5*j)[..., None]; return d
def cuffpaint(U, V, P): n = fbm(P[..., 0]*.04, P[..., 1]*.03, P[..., 2]*.04); e = np.minimum(V, 1-V)*125; return dict(rgb=hx('5e402e')*(1+.28*n+.3*ga(e-2, 2.5))[..., None], kind=LEATHER, h=.5*n+.5*ga(e-8, .8)*(sin(U*420*1.2) > 0))
def build(old, fingers):
    bones, J = F.even(old); part = Part(bones); names = [b for b, _ in bones]; part.swap = [names.index(('R_' if n[0] == 'L' else 'L_')+n[2:]) if n[:2] in ('L_', 'R_') else i for i, n in enumerate(names)]; A = part.add; T = lambda f: (lambda g, u, v: f(g)); hers = lambda f: (lambda g, u, v: F.leg_w(f(u, v).reshape(-1, 3)))
    A('coat', F.coat, 0, 0, 500, 960, coat_paint, T(F.skirt_w), us=np.concatenate([[0, .005, .013, .03, .055], np.linspace(.085, .975, 34), [.990, 1]]), vs=np.concatenate([np.linspace(0, .58, 25)[:-1], np.linspace(.58, .982, 22), [.992, 1]]))
    A('wrap', wrap, 0, 24, 270, 480, wrap_paint, T(F.torso_w), us=[0, .012, .03, .08, .16, .26, .36, .46, .56, .66, .76, .86, .95, 1], mirror=False); A('baldric', baldric, 30, 0, 540, 46, baldric_paint, T(F.torso_w), vs=[0, .06, .14, .5, .86, .94, 1], mirror=False); A('strapback', baldric_back, 36, 0, 520, 46, baldric_paint, T(F.torso_w), vs=[0, .06, .14, .5, .86, .94, 1], mirror=False, density=.7); A('shirt', shirt, 9, 14, 75, 240, shirt_paint, T(F.torso_w)); A('collar', collar, 0, 0, 260, 44, collar_paint, T(F.torso_w), us=np.concatenate([[0, .03], np.linspace(.08, 1, 18)]), vs=[0, .25, .55, .82, .93, 1])
    A('sleeve', F.sleeve, 26, 0, 340, 510, F.sleeve_paint, T(F.arm_w), closed=True, vs=np.concatenate([np.linspace(0, .5, 13)[:-1], np.linspace(.5, .82, 14)[:-1], np.linspace(.82, 1, 5)]))
    for a0, x0, x1, o, fl, pt in ((1.30, 176, 226, 5, 10, 34), (1.38, 98, 158, 11, 13, 38)): f, p = lame(a0, x0, x1, o, fl, pt); A('lame', f, 0, 0, 220, 95, p, T(shoulder_w), us=np.concatenate([[0, .035], np.linspace(.09, .91, 15), [.965, 1]]), vs=[0, .15, .32, .5, .68, .84, .93, .97, 1])
    A('guard', guard, 32, 0, 340, 150, guard_paint, T(F.arm_w), closed=True, vs=[0, .03, .06, .2, .4, .6, .8, .93, .97, 1]); bl = lambda U, V: F.belt(U, V, F.WAIST-36, F.WAIST+22, 19.5, 2.4)
    A('belt', bl, 40, 0, 450, 62, belt_paint, T(F.torso_w), vs=[0, .05, .12, .5, .88, .95, 1]); A('buckle', buckle, 20, 0, 70, 44, buckle_paint, T(F.torso_w), vs=[0, .3, .6, .82, .97, 1]); hang = lambda k: (lambda g, u, v: {b: a*(1-k*v)+0*u for b, a in F.torso_w(g).items()} | {'R_ThighTwist01': k*v})
    A('tasset', tasset, 0, 0, 175, 145, tasset_paint, lambda g, u, v: F.skirt_w(g), us=np.concatenate([[0, .05], np.linspace(.14, .86, 8), [.95, 1]]), vs=np.concatenate([np.linspace(0, .94, 13), [1]])); sw = lambda g, u, v: {('L_'+b[2:] if b[:2] == 'R_' else b): a for b, a in F.skirt_w(g*[-1, 1, 1]).items()}
    A('sash', sash, 16, 20, 90, 330, sash_paint, sw, mirror=False, density=.8); pc = lambda U, V: (lambda P: np.stack([-(-P[..., 0]+14), P[..., 1]-42, P[..., 2]-34], -1))(F.pouch(U, V)); A('pouch', lambda U, V: pc(U, V)*[-1, 1, 1], 24, 14, 190, 90, F.pouch_paint, lambda g, u, v: dict(Waist=.62+0*u, R_ThighTwist01=.38+0*u), closed=True, mirror=False, density=.7)
    A('leg', leg, 28, 0, 470, 740, leg_paint, hers(F.leg), closed=True, vs=np.concatenate([np.linspace(0, .75, 20)[:-1], np.linspace(.75, 1, 14)]), density=.8)
    A('boot', boot, 26, 0, 370, 740, boot_paint, hers(F.boot), closed=True, vs=np.concatenate([[0, .012], np.linspace(.05, .44, 11), np.linspace(.46, .56, 7), np.linspace(.585, .74, 7), np.linspace(.775, .94, 7), [.965, .985, 1]])); A('topcuff', lambda U, V: his_leg(F.topcuff(U, V)), 28, 0, 420, 130, cuffpaint, hers(F.topcuff), closed=True, vs=[0, .02, .06, .25, .5, .75, .94, .98, 1], density=.7)
    sf = lambda U, V: F.boot(((-1.08+2.16*U)*(1-.20*V)/(2*pi)) % 1, .012+.455*V); A('shin', shin, 0, 0, 145, 420, shin_paint, hers(sf), us=[0, .05, .12, .22, .32, .42, .5, .58, .68, .78, .88, .95, 1], vs=np.concatenate([[0, .03], np.linspace(.07, .93, 18), [.97, 1]]))
    for a, b in ((.485, .52), (.54, .575)): st = F.band(a, b, 5.5); A('strap', (lambda U, V, st=st: his_leg(st(U, V))), 24, 0, 320, 28, F.strap_paint, hers(st), closed=True, vs=[0, .08, .18, .5, .82, .92, 1])
    A('sole', lambda U, V: his_leg(F.sole(U, V)), 36, 0, 600, 60, F.sole_paint, hers(F.sole), closed=True, vs=[0, .12, .3, .55, .62, 1], density=.7)
    F.hand(part, J); h = part.loose[-1]; wr = J['R_Hand']; h['xyz'] = (h['xyz']-wr)*[1., 1.16, 1.07]+wr; return part, J

# ---------------------------------------------------------------- his head
G = own('hero_head'); G.MAN = True; G.HX, G.UP, G.LO, G.IR, G.NECK, G.EARX = 77.6, 7.2, 4.9, 8.2, 13., 3.; G.EYE_UP = .7; G.EX, G.EY, G.EW = 34.4, 81.5, 18.2
G.K = [(0, (192, 192, 192, 1.5, -10, -14)), (1, (189, 189, 189, 27, 20, -46)), (2, (176, 176, 176, 52, 53, -79)), (3, (154, 154, 154, 69, 80, -100)), (4, (128, 128, 128, 77.5, 94, -110)), (5, (102, 102, 103, 79.5, 98.5, -110)), (6, (81, 81, 83, 77.5, 95.5, -104)), (7, (60, 60, 64, 71, 94, -93)), (8, (38, 38, 47, 64.5, 92.5, -79)),   # (24 Dec, 2.35.0) a cut jaw: in from the corner to a narrower chin
       (9, (17, 18, 34, 55, 90.5, -67)), (10, (-1, 3, 25, 44.5, 88.5, -59)), (11, (-14, -7, 20, 33.5, 85, -53)), (12, (-21, -11, 18, 28, 75, -49)), (13, (-21, -11, 18, 28, 56, -46)), (14, (-15, -7, 21, 28, 36, -42)), (15, (-6, 0, 25, 26, 16, -36))]
G.KY = [k[1][0] for k in G.K[:12]]; G.KK = [k[0] for k in G.K[:12]]
def features(P):
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = sm(8, 48, z); d = -8.6*ga(x-34, 20)*ga(y-84, 12.5)-1.8*ga(x-18, 7)*ga(y-86, 9)+6.2*ga(y-99, 7.5)*ga(x-31, 27)+2.6*ga(x, 14)*ga(y-101, 8)
    h = key([(112, 0), (100, 4.2), (90, 5.8), (76, 9.4), (62, 13.4), (52, 16.4), (47, 16.6), (43, 13.8), (39, 9.5), (35.5, 2.6), (31, 0)], y); w = key([(112, 11), (90, 6.6), (74, 7.2), (58, 7.8), (47, 8.8), (40, 8.4), (31, 9)], y); d = d+h*exp(-(x/w)**2.1)+3.4*ga(x-10.4, 4)*ga(y-44.5, 4.8)-1.1*ga(x-17, 3)*ga(y-45, 7)+2.4*ga(x, 27)*ga(y-20, 20)-1.0*ga(x, 3.2)*ga(y-29.5, 4)
    y = y-2.6; t = clip(x/19., 0, 1); d = d+2.8*(1-t**2.2)*ga(y-21.6+1.2*t, 3.0)+3.9*(1-clip(x/17., 0, 1)**2.1)*ga(y-13.4, 4.0)-2.4*sqrt(1-t**3)*ga(y-(18.2+1.2*t**2-.4*ga(x, 7)), 1.4)-1.5*ga(x-20.5, 3)*ga(y-19, 3.4)-2.6*ga(x, 18)*ga(y-3.5, 4.4); y = y+2.6
    return (d+5.4*ga(x, 18)*ga(y+12, 11)+3.2*ga(x-50, 15)*ga(y-63, 14)-3.2*ga(x-46, 14)*ga(y-32, 17)+2.2*ga(x-46, 14)*ga(y-2, 10))*f
G.features = features
def head(W, draft): r = G.build(W, draft); r['source'] = 'hero_m.py'; return r
