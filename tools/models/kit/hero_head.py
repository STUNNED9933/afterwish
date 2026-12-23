"""(23 Dec) The woman's head (part `VisageF`): lids that close over real eyes, lashes, a nose, lips, ears and a neck. See hero.py.
The rows of the face's mesh run along the edges of the lids, so an eye is cut as cleanly as it is drawn."""
from hero import *
# rings from the crown to under the chin: height in front, at the side, behind; half width; depth in front, behind
K = [(0, (191, 191, 191, 1.5, -10, -14)), (1, (188, 188, 188, 26, 20, -44)), (2, (175, 175, 175, 50, 53, -76)), (3, (153, 153, 153, 67, 80, -97)), (4, (127, 127, 127, 75.5, 94, -107)), (5, (102, 102, 103, 77, 98, -107)), (6, (81, 81, 83, 74, 95, -101)),
     # (24 Dec, 2.35.0) from the cheekbone down she narrows to a fine chin, a little lower than it was
     (7, (60, 61, 64, 68.5, 93.5, -90)), (8, (40, 42, 49, 61.5, 92.5, -77)), (9, (20, 26, 38, 49.5, 90, -65)), (10, (5, 15, 32, 37.5, 87, -57)), (11, (-5, 8, 28, 27, 82, -51)), (12, (-11, 5, 26, 23, 71, -47)), (13, (-11.5, 4, 26, 23, 54, -44)), (14, (-10, 5, 27, 24.5, 34, -40)), (15, (-1, 9, 30, 22, 14, -34))]
EX, EY, EW = 35.4, 79.5, 21.0
HX, UP, LO, IR, NECK, EARX = 74.6, 10.8, 7.0, 10.9, 0., 0.
EYE_UP = 1.0   # the middle of the iris, above the middle of the opening
WHITE = .80
MAN = False; TILT = 1.7   # how far the outer corner of an eye is above the inner
BROW = (105.8, 7.4, 8.6, 2.5)
def theta(U): return pi*(.50*U+.50*U**2.4)
def lids(x):
    e = (x-EX)/EW; q = clip(np.abs(e), 0, 1); c = EY+TILT*clip(e, -1.25, 1.9); s = clip(e+.10*(1-e*e)*(np.abs(e) < 1), -1, 1)
    up = UP*(1-np.abs(s)**2.7)**.8; lo = LO*(1-np.abs(clip(e-.12*(1-e*e)*(np.abs(e) < 1), -1, 1))**2.3)**.9; o = 3.4*sm(1.0, 1.55, np.abs(e)); return c+.35+up+1.0*o, c-.35-lo-1.0*o, e, q
CV = [0, .10, .20, .27, .315, .345, .375, .388, .455, .468, .50, .54]
def rows(U, V):
    """each point's height on the middle line, before the lids are followed; and how far it is an eyelid or an eye"""
    x = HX*sin(theta(U)); f = sm(82, 66, x)*(theta(U) < pi/2); yu, yl, e, q = lids(x); flat = [191, 172, 135, 109, 98, 91, 84.2, 83.2, 78.6, 77.6, 70, 60]; eye = [191, 172, 135, 110, 101, yu+4.2, yu, yu-.7, yl+.7, yl, yl-5.0, 58]; y = np.zeros(np.broadcast(U, V).shape)
    for i in range(len(CV)-1):
        a = flat[i]*(1-f)+eye[i]*f; b = flat[i+1]*(1-f)+eye[i+1]*f; on = (V >= CV[i]) & (V <= CV[i+1] if i == len(CV)-2 else V < CV[i+1]); t = (V-CV[i])/(CV[i+1]-CV[i]); y = np.where(on, a+(b-a)*t, y)
    return y
KY = [k[1][0] for k in K[:12]]; KK = [k[0] for k in K[:12]]
def ring(U, V):
    y = rows(U, V); k = np.where(V < .54, np.interp(-y, [-a for a in KY], KK), key([(.54, np.interp(-60, [-a for a in KY], KK)), (.62, 8.2), (.70, 9.4), (.78, 10.5), (.86, 11.6), (.93, 13), (1, 15)], V))
    yf, ys, yb, w, zf, zb = key(K, k); t = theta(U); c, s = cos(t), sin(t); yy = ys+(yf-ys)*np.maximum(0, c)**1.5+(yb-ys)*np.maximum(0, -c)**1.5; mid = -8*sm(5, 0, k); return np.stack([w*s, yy, np.where(c > 0, mid+(zf-mid)*c, mid-(zb-mid)*c)], -1), k
def features_f(P):
    """how far the face stands out from the plain egg at a place"""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = sm(8, 48, z); d = -5.6*ga(x-34, 21)*ga(y-84, 13.5)-2.0*ga(x-18, 7)*ga(y-86, 9)+1.2*ga(y-104, 9)*ga(x-34, 26)+1.2*ga(x, 20)*ga(y-108, 14)
    h = key([(112, 0), (100, 1.2), (88, 1.9), (76, 3.7), (64, 6.3), (55, 9.6), (50.5, 11.6), (47, 11.2), (43, 6.6), (38.5, 2.2), (34, 0)], y); w = key([(112, 12), (88, 6.4), (72, 6.2), (58, 6.5), (50, 6.9), (44, 7.4), (34, 10)], y); d = d+h*exp(-(x/w)**1.75)
    d = d+2.2*ga(x-7.8, 3.3)*ga(y-46.5, 4.4)-.5*ga(x-13.6, 3)*ga(y-47, 6.5)+2.8*ga(x, 27)*ga(y-20, 21)-1.0*ga(x, 3.0)*ga(y-29.5, 4)
    y = y-2.6; lw = 16.4; t = clip(x/lw, 0, 1); lip = (1-t**2.2); d = d+3.8*lip*ga(y-22.0+1.2*t, 3.3)+4.9*(1-clip(x/14.0, 0, 1)**2.1)*ga(y-13.2, 4.3)-3.0*sqrt(1-t**3)*ga(y-(18.2+1.8*t**2-.5*ga(x, 7)), 1.4)-1.6*ga(x-17.4, 3)*ga(y-19, 3.4)-2.6*ga(x, 17)*ga(y-4.5, 4.2)
    y = y+2.6; d = d+3.0*ga(x, 12)*ga(y-1, 9)+2.8*ga(x-40, 22)*ga(y-47, 20); return d*f
features = features_f
def face(U, V):
    P, k = ring(U, V); d = features(P); t = theta(U); dirz = np.stack([.30*sin(t), 0*t, .95+0*t], -1); Q = P+dirz*d[..., None]; x, y = Q[..., 0], Q[..., 1]; yu, yl, e, q = lids(HX*sin(t)); f = (t < pi/2)*sm(1.22, 1.0, np.abs(e))
    eye = -3.6+5.4*(1-clip(e, -1.2, 1.2)**2)-(y-EY)**2/52.; ri = (V >= .381) & (V <= .4615)                                # the eye itself: a shallow ball set in
    up = sm(.330, .374, V)*(V < .381); dn = (1-sm(.470, .515, V))*(V > .4615); L = np.where(ri, 1., up+dn)*f; off = np.where(ri, eye+(1.9+2.4*np.maximum(0, np.abs(e)-.96))*sm(.95, 1.05, np.abs(e)), eye+1.9+1.0*(V < .381)*sm(1.10, .88, np.abs(e))); crease = -1.5*ga(V-.341, .008)*sm(1.2, .8, np.abs(e))*(t < pi/2); z0 = P[..., 2]-1.7
    Q[..., 2] = Q[..., 2]*(1-L)+(z0+off)*L+crease; return Q
def eye_uv(P): return (np.abs(P[..., 0])-EX+.4, P[..., 1]-EY-1.5)
def hairline(P):
    """over 0: scalp under hair"""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; line = np.where(z > 20, 143-14*sm(30, 62, x)-sm(58, 74, x)*32, 95-50*sm(20, -20, z)); side = (z < 18)*(y > 20); return np.maximum((y-line)/7, np.where(side > 0, (18-z)/9, -9))
def face_paint(U, V, P):
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = sm(20, 55, z); n = fbm(x*.05, y*.05, z*.05); c = np.stack([.985+.012*n, .955+.018*n, .930+.02*n], -1); yu, yl, e, q = lids(HX*sin(theta(U)))
    def tint(c, k, t): return c*(1-k[..., None])+c*np.array(t)*k[..., None]
    c = tint(c, (.12 if MAN else .50)*ga(x-41, 15)*ga(y-54, 10)*f, (1.06, .80, .79)); c = tint(c, .45*ga(x, 9)*ga(y-44, 8)*f, (1.02, .78, .75)); c = tint(c, .30*ga(x, 13)*ga(y+7, 8)*f, (1.0, .84, .82)); c = tint(c, .4*ga(x-34, 22)*ga(y-93, 7)*f, (.93, .78, .77)); c = tint(c, .30*sm(20, -8, y)*sm(75, 30, z), (.84, .72, .69)); c = tint(c, .3*ga(x-13, 5)*ga(y-76, 14)*f, (.94, .84, .81))
    y0 = y; y = y-2.6; LP = 19. if MAN else 16.4; t = clip(x/LP, 0, 1); top = (22.6 if MAN else 23.9)-4.6*t**1.7-1.5*ga(x, 3.4)+.6*ga(x-6, 4); bot = 18.4-(8.2 if MAN else 10.4)*sqrt(1-clip(x/(LP-1.5), 0, 1)**2.2); mid = 18.2+1.8*t**2-.5*ga(x, 7); lips = sm(top+.9, top-.9, y)*sm(bot-1.2, bot+1.2, y)*(x < LP)*f; c = tint(c, (.62 if MAN else .90)*lips, (.90, .55, .52) if MAN else (.96, .47, .50)); c = c*(1+.20*lips*ga(y-13.2, 1.9)*ga(x-4, 8))[..., None]; c = tint(c, .85*ga(y-mid, .9)*sm(LP+1.1, LP-2.4, x)*f, (.55, .27, .27)); c = tint(c, .30*ga(y-5.2, 3)*ga(x, 11)*f, (.88, .76, .73)); y = y0
    c = tint(c, .6*ga(np.hypot((x-5.2)/1.3, (y-41.6)), 1.9)*(z > 80), (.60, .38, .35)); c = tint(c, .5*ga(np.hypot(x-14.0, (y-44.5)/1.7), 2.)*f, (.78, .60, .56))
    if MAN: jaw = np.maximum(sm(24, 8, y)*sm(-20, 25, z), ga(y-29, 4)*ga(x, 20)*f)*(1-lips); c = tint(c, .30*ga(x-46, 17)*ga(y-32+.35*(x-46), 16)*f, (.86, .78, .75)); c = tint(c, .35*ga(x-26+.5*(y-34), 3.5)*ga(y-34, 9)*f, (.82, .72, .69)); c = tint(c, .68*jaw*(1+.25*noise(x*1.3, y*1.3, z)), (.84, .80, .80))
    # lids: a crease, the line of the lashes, wings at the corners
    ie = (np.abs(e) < 1.02)*(V > .3)*(V < .53)*(theta(U) < pi/2); c = tint(c, .75*ga(V-.341, .0042)*sm(1.25, .7, np.abs(e))*(theta(U) < pi/2), (.60, .40, .37)); lash = np.maximum(ga(np.minimum(0, y-yu-.2)*0+np.maximum(0, y-yu-.4), .9+(.5 if MAN else 1.1)*sm(-.4, 1, e))*(V < .388), 0)*sm(-1.0, -.70, e)*sm(1.30, 1.02, e)*(V > .33)
    wing = ga(y-(EY+2.8+.62*(x-EX-EW+2)), 1.5*sm(1.62, 1.0, e)+.05)*(e > .9)*(e < 1.6); lowl = (.62*ga(np.maximum(0, yl-y), .70)*(V > .4615)*(V < .5)+.55*ga(V-.4615, .0035)*(V <= .4615))*sm(-1.0, .2, e)*sm(1.10, .92, e); dk = clip(np.maximum(np.maximum(lash, wing*f*(not MAN)), lowl)*1.25, 0, 1)
    # the eye: white shaded by the lid, a deep iris lit from below, a pupil, two lights
    u, v = eye_uv(P); inn = ((V > .381) & (V < .4615) & (np.abs(e) < 1.0))*1.; soft = sm(1.0, .93, np.abs(e)); w = np.stack([WHITE+0*u, .97*WHITE+0*u, .965*WHITE+0*u], -1)*(1-(.62 if MAN else .78)*ga(np.minimum(0, y-yu)*1., 4.6 if MAN else 5.4)-.22*sm(.35, 1., np.abs(e))-.10*ga(yl-y, 2.))[..., None]; w = w*np.stack([1+0*u, 1-.13*sm(.55, 1, np.abs(e)), 1-.12*sm(.55, 1, np.abs(e))], -1)   # white, in the shade of the lid, pinker to its corners; the iris is the shader's (surface.js)
    c = np.where((inn > 0)[..., None], w, c); c = mix(c, np.array([.060, .036, .036]), dk*(.93 if not MAN else .90))
    # brows and the roots of the hair
    bx = clip((x-12)/47, -.2, 1.2); by = 96.4+6.8*bx-7.4*np.maximum(0, bx)**2.8 if MAN else BROW[0]+BROW[1]*bx-BROW[2]*np.maximum(0, bx)**BROW[3]; bt = key([(0, 2.4), (.3, 3.3), (.65, 2.7), (1, .7)] if MAN else [(0, 1.3), (.25, 1.9), (.6, 1.6), (1, .4)], clip(bx, 0, 1)); st = noise((x-y*.75)*.95, y*.22, 3); brow = sm(bt+1.2, bt-.8, np.abs(y-by)+(.8 if MAN else .4)*st)*sm(.0 if MAN else -.09, .14 if MAN else .06, bx+.05*st)*sm(1.08, .97, bx)*f; hl = clip(hairline(P)+.55*noise(x*.5+z*.5, y*.08), 0, 1); hair = np.maximum(brow*.90, hl); c = mix(c, np.array([.34, .33, .34])*(1+.35*st+.35*hl)[..., None], hair)
    plain = clip(np.maximum(inn, dk), 0, 1); return dict(rgb=c, amounts=(clip(hair, 0, 1), inn*soft*(1-dk), plain), h=0.)
def lashes(U, V):
    e = -.86+1.98*U; x = EX+EW*e; th = np.arcsin(clip(x/HX, 0, 1)); u = np.interp(th, theta(np.linspace(0, 1, 400)), np.linspace(0, 1, 400)); R = face(u, .3745+0*u); L = (1.6+4.0*sm(-.7, 1., e)**1.3)*(.88+.12*np.abs(cos(U*pi*9)))*sm(1.14, 1.02, e); w = sm(1.0, 1.12, e)
    return R+np.stack([V*L*(.15+.55*clip(e, 0, 1.2)), V*L*(.42+.35*V+.12*clip(e, 0, 1.)), .25+V*L*(.80-.42*V)*(1-.35*clip(e, 0, 1))], -1)
def ear(U, V):
    a = 2*pi*U; r = V; oy = 30*(np.abs(sin(a))**1.0)*np.sign(sin(a)); oz = 17.5*cos(a)*(1+.18*sin(a)); lob = 1-.30*ga(np.angle(exp(1j*(a+pi/2))), .7); y = 74+oy*r*lob; z = -9+oz*r*lob-.20*oy*r; helix = 6.5*ga(r-.86, .13)*(1-.75*ga(np.angle(exp(1j*(a-.0))), .8)); anti = 3.6*ga(r-.58, .12)*sm(-.8, .2, sin(a)*.4-cos(a)); bowl = -5.5*ga(r-.12, .34); lift = 9.5*sm(.05, 1, r)*(.45-.75*cos(a)); x = 71+EARX+lift+helix+anti+bowl-8*sm(.93, 1.0, r); return np.stack([x, y, z], -1)
def ear_paint(U, V, P): c = np.array([.99, .93, .90])*(1-.42*ga(V-.2, .24)-.25*ga(V-.72, .05))[..., None]; c = c*np.stack([1+0*V, 1-.14*ga(V-.9, .15), 1-.15*ga(V-.9, .15)], -1); return dict(rgb=c, amounts=(0., 0., 0.))
def neck(U, V):
    a = pi*U; y = 26-106*V; r = key([(0, 38), (.3, 37.5), (.6, 39.5), (.85, 47), (1, 58)], V)+NECK; z = key([(0, -16), (.5, -12), (1, -6)], V); s = 2.6*ga(np.abs(a-(.42+.75*V)), .16)*sm(0, .3, V); return np.stack([(r+s)*sin(a), y+5*V*cos(a)*-1, z+(r*1.02+s)*cos(a)], -1)
def neck_paint(U, V, P): return dict(rgb=np.array([.97, .93, .90])*(1-.42*sm(.42, .08, V)*sm(.75, .2, U)-.10*ga(U-.12, .05))[..., None], amounts=(sm(.55, .68, U)*sm(.55, .25, V), 0., 0.))
def keys_for(X, tag):
    """the player's sliders and the expressions, as moves of each point"""
    x, y, z = X.T; ax = np.abs(x); sd = np.sign(x); f = sm(29, 60, z); o = lambda a=0, b=0, c=0: np.stack([a+0*x, b+0*x, c+0*x], 1); dx, dy = ax-EX, y-EY-1; eye = ga(dx, 24)*ga(dy, 14)*f; nose = ga(x, 14)*ga(y-50, 24)*f; lip = ga(x, 28)*ga(y-18, 13)*f; man = ga(y-6, 36)*sm(8, 40, ax)*sm(-35, 45, z); arch = ga(ax-32, 27)*ga(y-103, 9)*f; ears = tag == 2
    face_ = tag != 2; k = dict(jaw=o(x*.155*man*face_), eyeSize=o(sd*dx*.26*eye, dy*.40*eye, .8*eye), eyeGap=o(sd*4.6*eye), brow=o(0, (dx*.30+2)*arch, arch), nose=o(x*.16*nose, 0, 7*nose), mouth=o(x*.34*lip, 0, lip), ears=o(sd*13*sm(78, 104, y)*ears, 17*sm(70, 104, y)*ears, -5*sm(78, 104, y)*ears))
    yu, yl, e, q = lids(ax); top = tag == 4; lid = tag == 1; band = sm(yu+7, yu+.6, y)*(y > yl-1)*sm(1.06, .97, np.abs(e))*f                                                          # the upper lid comes down to the lower
    up = np.isin(tag, (1, 3)); bl = np.where(top, -np.maximum(0, y-yl)*.97, np.where(tag == 3, -(yu-yl)*.94, -(yu-yl)*.96*band))*(up | top)*sm(1.10, .99, np.abs(e)); corner = ga(ax-17, 10)*ga(y-20.5, 9)*f; ch = ga(ax-40, 20)*ga(y-56, 14)*f
    over = np.maximum(0, (y-EY)**2-(y+bl-EY)**2)/52.   # (24 Dec, 2.35.0) a lid coming down rides over the ball, or a wide eye shows through it
    k.update(blink=o(0, bl, np.where(up & (np.abs(bl) > .01), 2.3+over, 0)), smile=o(sd*2.8*corner, 4.2*corner+1.8*ch, .8*ch), speak=o(0, -4.6*ga(y-4, 13)*sm(17, 45, z)*(y < 20.8)), scowl=o(-sd*1.5*arch*ga(ax-16, 14), -5.5*arch*ga(ax-18, 17), 0)); return k
def build(W=1024, draft=None):
    part = Part([['Head', [0, 0, 0]]]); part.swap = [0]; part.zone = 6; H = lambda g, u, v: dict(Head=np.ones(len(g))); A = part.add
    us = np.interp(np.linspace(0, 1, 61), [0, .66, 1], [0, .60, 1]); vs = np.concatenate([np.linspace(0, .20, 9)[:-1], np.linspace(.20, .315, 9)[:-1], [.315, .323, .331, .336, .341, .347, .354, .361, .368, .3745, .3795, .3825, .395, .41, .425, .44, .455, .4605, .4635, .468, .476, .486, .50, .52], np.linspace(.54, .70, 27)[:-1], np.linspace(.70, .86, 19)[:-1], np.linspace(.86, 1, 9)])
    A('face', face, 0, 0, 200, 260, face_paint, H, us=us, vs=vs, relief=0); MAN or A('lash', lashes, 44, 2, 40, 8, lambda U, V, P: dict(rgb=np.array([.05, .032, .034]), amounts=(0., 0., 1.)), H, density=.5, relief=0); A('ear', ear, 28, 0, 55, 28, ear_paint, H, closed=True, vs=[0, .15, .3, .45, .56, .64, .74, .82, .90, .96, 1], relief=.4); A('neck', neck, 20, 12, 80, 60, neck_paint, H, density=.5, relief=0)
    m = assemble(part, W, 1 if draft else 2, ao=.8); tag = np.zeros(len(m['xyz'])); i = 0; X = m['xyz']
    for p in part.P:
        n = (p.nu+1)*(p.nv+1); U, V = np.meshgrid(p.us, p.vs); t = np.zeros(n) if p.name == 'neck' else np.where((V <= .381) & (V > .3) & (theta(U) < pi/2), 1, np.where((V > .381) & (V < .40) & (theta(U) < pi/2), 4, 0)).ravel() if p.name == 'face' else np.full(n, 3 if p.name == 'lash' else 2); tag[i:i+n] = tag[i+n:i+2*n] = t; i += 2*n
    if os.path.isdir('/tmp/work/body'): Image.fromarray((srgb(m['col'])*255).astype('u1')).save('/tmp/work/body/h_col.png')
    s = m['shade']; r = pack_part(m, None, None, {k: np.where(tag[:, None] < 0, 0, d) for k, d in keys_for(X, tag).items()}, q=(86, 80), rgb=np.stack([s**.75, s**1.0, s**1.05], 1)); r['source'] = 'hero_head.py'; r['eye'] = [EX-.5, EY+EYE_UP+32, IR]; return r
