"""(23 Dec) The nine haircuts, grown lock by lock over the new skull: broad overlapping locks with a lens-shaped section, a few
loose strands, and a scalp under them. They fit both heads. Each lock carries its own flow for the shader (st: across, along). See hero.py."""
from hero import *
C, R = np.array([0, 100., -6]), np.array([80., 94., 104.])
class Hair:
    def __init__(s, seed): s.v, s.f, s.uv, s.c, s.z = [], [], [], [], []; s.n = 0; s.r = np.random.default_rng(seed)
    def put(s, v, f, uv, c, z=9): s.v.append(v); s.f.append(f+s.n); s.uv.append(uv); s.c.append(np.broadcast_to(np.asarray(c, float).reshape(-1, 1) if np.ndim(c) == 1 else c, (len(v), 3))); s.z.append(np.full(len(v), z)); s.n += len(v)
    def lock(s, P, W, tip=1.6, light=1., th=.34, m=16, out=None, root=.62, k=9, blunt=0., curl=0., front=None):
        """a lock along the smooth curve through P (points), W wide at its widest"""
        from scipy.interpolate import CubicSpline
        P = np.asarray(P, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, 1, m+1); t = 1-(1-t)**1.12; X = CubicSpline(d/d[-1], P)(t); T = norm(np.gradient(X, axis=0)); N = X-(C if out is None else np.asarray(out, float)); N[:, 1] *= .55; N = norm(N-T*(N*T).sum(1, keepdims=True)); B = np.cross(T, N)
        if curl: a = curl*t[:, None]; B, N = B*cos(a)+N*sin(a), N*cos(a)-B*sin(a)
        w = W/2*(root+(1-root)*sm(0, .32, t))*np.maximum(blunt*(t < .999)+.0, (1-np.maximum(0, (t-.45)/.55)**tip)); w = np.maximum(w, .15); a = np.linspace(-1, 1, k); up = (1-a**2)*(1+.10*cos(a*9+s.r.uniform(0, 6))); V = X[:, None]+B[:, None]*(w[:, None]*a)[..., None]+N[:, None]*((up*th-.12*a*a)*w[:, None])[..., None]; U = X[:, None]+B[:, None]*(w[:, None]*a[1:-1][::-1])[..., None]-N[:, None]*(.16*(1-a[1:-1]**2)*w[:, None])[..., None]
        G = np.concatenate([V, U], 1); n = G.shape[1]; i = np.arange((m+1)*n).reshape(m+1, n); j = np.roll(i, -1, 1); q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); u = np.concatenate([(a+1)/2, (a[1:-1][::-1]+1)/2])
        g = G.reshape(-1, 3); e = g[F]; vol = (np.cross(e[:, 0]-X.mean(0), e[:, 1]-X.mean(0))*(e[:, 2]-X.mean(0))).sum(); F = F if vol > 0 else F[:, ::-1]; r = s.r.uniform(0, 1); under = np.concatenate([np.ones(k), np.full(k-2, .55)]); root = max(root, .62); sh = (light*s.r.uniform(.88, 1.1)*(.86+.14*np.concatenate([1-a**4, np.ones(k-2)]))*under)[None]*(.72+.32*sm(0, .5, t))[:, None]
        s.put(g, F, np.stack([np.broadcast_to((u*.8+r*3) % 4/4*0+u*.18+r*.8, G.shape[:2]).ravel(), np.broadcast_to(t[:, None], G.shape[:2]).ravel()], 1), sh.ravel())
    def on(s, az, el, off=0.): return C+(R+off)*np.array([sin(az)*cos(el), sin(el), cos(az)*cos(el)])
    def arc(s, a, b, off0, off1, n=5):
        """points over the skull from one (bearing, height) to another"""
        u = lambda q: np.array([sin(q[0])*cos(q[1]), sin(q[1]), cos(q[0])*cos(q[1])]); A, B = u(a), u(b); w = np.arccos(clip(A@B, -1, 1)); o = []
        for t in np.linspace(0, 1, n): d = (A*sin((1-t)*w)+B*sin(t*w))/max(1e-6, sin(w)); o.append(C+(R+off0+(off1-off0)*sin(t*pi/2))*d)
        return o
    def scalp(s, low=None, off=5.5, light=.80):
        """the hair close to the head, down to the hairline"""
        nu, nv = 72, 22; low = low or (lambda a: key([(0, .42), (.55, .36), (.95, .02), (1.25, -.12), (1.6, -.05), (2.0, -.62), (pi, -.78)], np.abs(a))); a = np.linspace(-pi, pi, nu+1); lo = low(a)+.025*sin(a*23)+.02*sin(a*41+1); v = np.linspace(0, 1, nv+1)[:, None]; el = pi/2-(pi/2-lo)[None]*v; o = off*(1-v**6*.9)+7*(1-sm(.14, .42, v)); p = C+(R+o[..., None])*np.stack([sin(a)*cos(el), sin(el), cos(a)*cos(el)], -1); p[..., 1] = np.where(el < 0, p[..., 1], p[..., 1])
        i = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); s.put(p.reshape(-1, 3), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.stack([np.broadcast_to((a+pi)/2.2, el.shape).ravel(), np.broadcast_to(v, el.shape).ravel()], 1), np.broadcast_to(light, el.size).copy()); s.seam = np.stack([i[:, 0], i[:, -1]], 1)
    def ball(s, c, r, col, z=9, n=14):
        u, v = np.meshgrid(np.linspace(0, 2*pi, n+1), np.linspace(0, pi, n//2+1)); r = np.asarray(r)*np.ones(3); g = np.asarray(c)+np.stack([sin(u)*sin(v), cos(v), cos(u)*sin(v)], -1)*r; i = np.arange(u.size).reshape(u.shape); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); s.put(g.reshape(-1, 3), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.zeros((u.size, 2)), np.broadcast_to(np.asarray(col, float), (u.size, 3)), z)
    def fall(s, az, start, end, W, off=6., bell=8., tuck=14., light=1., n=4, sweep=0., **k):
        """from the parting over the skull, then hanging free to a height, swelling and drawn in at the end"""
        P = s.arc(start, (az, .02), off*.6, off+3, n+1); e = P[-1]; h = np.array([sin(az+sweep*.5), 0, cos(az+sweep*.5)]); L = e[1]-end
        for t in (.38, .72, 1.): b = bell*sin(min(1, t*1.25)*pi/1.6)-tuck*max(0, (t-.55)/.45)**1.5; q = C+(R+off+b)*np.array([sin(az+sweep*t), 0, cos(az+sweep*t)]); q[1] = e[1]-L*t; P.append(q)
        s.lock(P, W, light=light, **k)
    def fringe(s, az, start, y, W, off=8., lift=3., light=1., **k):
        e = np.arcsin(clip((y-C[1])/R[1], -1, 1)); P = s.arc(start, (az, e), off*.7, off+lift, 5); P[-1] = P[-1]+np.array([0, 0, 1.5]); s.lock(P, W, light=light, **k)
def style(n):
    h = Hair(n*7+3); r = h.r; j = lambda a, b=None: r.uniform(-a, a) if b is None else r.uniform(a, b); part = (.35, 1.12)
    if n == 1:      # Windswept: a deep side parting, a long fringe blown across, ends flicked at the shoulder
        h.scalp()
        for lay, (off, m, W, lo) in enumerate(((7, 17, 42, 22), (14, 15, 41, 34))):
            for a in np.linspace(1.02, 2*pi-1.0, m): b = (a+pi) % (2*pi)-pi; h.fall(b, (part[0] if b > 0 else -.1, 1.15), lo+j(9)-22*sm(1.9, 3., abs(b)), W+j(4), off, 10, -8-10*r.random(), .92+.1*lay, sweep=.16, tip=2.2)
        for i, a in enumerate(np.linspace(.25, -1.10, 9)): h.fringe(a, (.62, .92), 112-26*(i/8)**1.4+j(4), 32-1.2*i, 13+2*(i % 3), 7, tip=1.9)
        for a, y in ((-1.18, 34), (-1.05, 16), (1.12, 42), (.98, 20)): h.fall(a, (part[0], 1.1), y, 20, 11, 6, 8, 1.05, tip=1.5)
        for a in (.75, .95): h.fringe(a, (.45, 1.05), 86+j(5), 22, 8, 5)
    elif n == 2:    # High knot: drawn up smooth to a coil, two loose tresses at the temples
        h.scalp(off=5, light=.75); K_ = C+(R+16)*norm(np.array([0, 1., -.42]))
        for a in np.linspace(0, 2*pi, 27)[:-1]:
            b = (a+pi) % (2*pi)-pi; e = float(key([(0, .47), (.6, .42), (1.0, .06), (1.5, -.02), (2.1, -.60), (pi, -.74)], abs(b))); P = h.arc((b, e+j(.02)), (b*.4+pi*(abs(b) > 1.9)*0, 1.35), 2.5, 9, 5); P[-1] = K_*.8+P[-1]*.2; h.lock(P, 27+j(3), tip=5, th=.26, root=.75, light=1+j(.06))
        for i in range(15): a = i*2.4; e = -.55+1.35*i/14; q = lambda t: K_+np.array([0, 20, -4])+np.array([sin(a+t)*cos(e), sin(e)*.92, cos(a+t)*cos(e)])*(27+j(1.5)); h.lock([q(-1.1), q(-.4), q(.4), q(1.2)], 21, out=K_+np.array([0, 20, -4]), tip=3, th=.42, root=.3)
        h.ball(K_+np.array([0, -2, 1]), (24, 5.5, 24), (.78, .52, .20), 0)
        for sg in (1, -1):
            for i, (a, y, W) in enumerate(((.98, 20, 13), (1.10, -2, 11), (.86, 50, 9))): h.fringe(sg*a, (sg*.25, 1.0), 96, W, 5, 3) if 0 else h.fall(sg*a, (sg*.55, .55), y+j(6), W, 7, 5, 6, 1.05, tip=1.5)
        for a in (-.42, -.15, .2, .48): h.fringe(a, (a*.6, .95), 118+j(5), 15, 7, 3, tip=1.4)
    elif n == 3:    # Silken bob: a soft side parting, a swept fringe, ends turned in under the jaw
        h.scalp()
        for lay, (off, m, W, lo) in enumerate(((8, 19, 43, -10), (15, 17, 42, -3))):
            for i, a in enumerate(np.linspace(1.10, 2*pi-1.10, m)): b = (a+pi) % (2*pi)-pi; h.fall(b, (.28 if b > 0 else -.15, 1.22), lo+j(4)+(10+8*lay)*sm(1.7, 3., abs(b)), W+j(4), off, 15, 22, .90+.12*lay, blunt=.42, tip=2.6)
        for a, y, W in ((1.06, -20, 25), (.95, -4, 19), (-1.07, -20, 25), (-.97, -8, 20), (-.88, 22, 14)): h.fall(a, (.3 if a > 0 else -.05, 1.12), y, W, 14, 12, 12, 1.04, tip=1.9)
        for i, a in enumerate(np.linspace(-.80, .52, 9)): h.fringe(a, (.34, 1.08), 101+9*ga(a-.30, .30)-5*sm(.3, .8, -a)+j(2.5), 29+j(3), 13+2.5*(i % 2), 5, tip=2.3, light=1.02)
        for a in (.68, .80): h.fringe(a, (.38, 1.08), 88-22*(a > .7), 18, 9, 5, tip=1.7)
    elif n == 4:    # Long waves: parted in the middle, falling in slow waves past the shoulder blades
        h.scalp()
        def wave(az, y, W, off, ph, front=0, light=1.):
            P = h.arc((.18*np.sign(az), 1.2), (az, .02), off*.6, off+3, 5); a0 = P[-1][1]; n_ = 6
            for i in range(1, n_+1): t = i/n_; w = 13*sin(t*8.5+ph)*(.4+.6*t); b = 10*sin(min(1, t*2)*pi/2)+(30*t if front else 26*t*max(0, -cos(az))+22*sm(.25, .6, t)); q = C+(R+off+b)*np.array([sin(az), 0, cos(az)])+np.array([cos(az), 0, -sin(az)])*w; q[1] = a0+(y-a0)*t; q[2] -= (0 if front else 34*sm(.2, .6, t)*(1-abs(sin(az))*.2)); P.append(q)
            h.lock(P, W, m=26, light=light, tip=2.4, th=.36)
        for lay, (off, m, W) in enumerate(((7, 15, 47), (14, 13, 45))):
            for a in np.linspace(1.35, 2*pi-1.35, m): b = (a+pi) % (2*pi)-pi; wave(b, -205+j(26)+80*sm(2.3, 1.4, abs(b)), W+j(5), off, abs(b)*2.2+lay*.8, 0, .90+.12*lay)
        for sg in (1, -1):
            for a, y, W, ph in ((1.20, -96, 30, .4), (1.05, -72, 25, 1.), (.92, -34, 18, 1.8)): wave(sg*a, y, W+3, 15, ph, 1, 1.03)
            for i, a in enumerate((.72, .52, .34)): h.fringe(sg*a, (sg*.10, 1.12), 74+16*i+j(3), 24-2*i, 13+2*i, 7, tip=1.8)
    elif n == 5:    # Cropped: short all round, lifted off the brow
        h.scalp(light=.72)
        for e0, m, L in ((-.40, 19, .40), (-.05, 21, .46), (.32, 19, .52), (.70, 15, .55)):
            for a in np.linspace(.95 if e0 < .3 else .0, 2*pi-(.95 if e0 < .3 else .33), m): b = (a+pi) % (2*pi)-pi+j(.05); b0 = b; lo = e0-(.10 if abs(b) > 2 else 0); P = h.arc((b*.96, min(1.35, lo+L+.12)), (b+.06*np.sign(b), lo+j(.05)), 3, 9, 4); P[-1] = P[-1]+j(1.5); h.lock(P, 27+j(4), m=8, tip=1.8, th=.36, light=.95+.1*(e0 > 0))
        for i, a in enumerate(np.linspace(-.85, .85, 9)): P = h.arc((a*.45+.2, 1.25), (a, .50), 9, 24-8*abs(a), 4); P.append(P[-1]+np.array([13*a+7, -13+j(4), 6])); h.lock(P, 29+j(3), m=12, tip=1.8, th=.42)
    elif n == 6:    # Twin tails: high ribbons of hair at either side, a straight fringe
        h.scalp(off=5, light=.75)
        for sg in (1, -1):
            K_ = np.array([sg*88, 150, -48.])
            for a in np.linspace(.35, pi-.03, 12): e = float(key([(0, .5), (.9, .10), (1.3, .0), (2.1, -.58), (pi, -.74)], a)); P = h.arc((sg*a, e+j(.02)), (sg*1.85, .52), 3, 8, 5); P[-1] = K_*[.94, 1, 1]; h.lock(P, 27, tip=5, th=.24, root=.8, m=10)
            for i in range(5): P = h.arc((sg*.03, 1.0+.0*i), (sg*1.85, .52), 7, 9, 5); P[0] = h.on(sg*.02 if i < 3 else sg*pi*.98, .75+.2*i if i < 3 else 1.3-.45*(i-3), 6); P[-1] = K_*[.94, 1, 1]; h.lock(P, 29, tip=5, th=.24, root=.8, m=10)
            h.ball(K_+np.array([sg*4, 0, 0]), (12, 15, 15), (.78, .52, .20), 0); h.ball(K_+np.array([sg*8, 2, 13]), (5, 6, 5), (.9, .9, .9), 7)
            for i in range(13):
                a = i*2*pi/6.5+.3; q = np.array([cos(a), 0, sin(a)])*(8 if i < 6 else 17); d = r.uniform(.8, 1.12); P = [K_+np.array([sg*8, 2, 0]), K_+np.array([sg*34, 22, -10])+q, K_+np.array([sg*58, -22, -18])+q*1.35, K_+np.array([sg*(54+9*sin(i)), -100*d, -20])+q*1.2, K_+np.array([sg*(66+8*cos(i)), -168*d, -30])+q*.7, K_+np.array([sg*(50+13*sin(i*2)), -226*d, -20])+q*.2]; h.lock(P, 31, m=22, out=K_+np.array([sg*45, -80, -18]), tip=2.2, th=.42)
        for i, a in enumerate(np.linspace(-.74, .74, 9)): h.fringe(a, (a*.35, 1.15), 101+j(2.5)-6*(abs(a) > .6), 26, 11+2.5*(i % 2), 5, tip=2.6, blunt=.2)
        for sg in (1, -1): h.fall(sg*.98, (sg*.4, 1.0), 8, 19, 9, 6, 6, 1.04, tip=1.7); h.fall(sg*.86, (sg*.4, 1.0), 46, 14, 9, 6, 6, 1.04, tip=1.5)
    else:           # the short cuts: close at the sides and nape, long on top; what the top does tells them apart
        h.scalp(light=.72)
        for e0, m, L in ((-.50, 21, .34), (-.22, 23, .38), (.06, 23, .42)):
            for a in np.linspace(1.24 if e0 < 0 else 1.12, 2*pi-(1.24 if e0 < 0 else 1.12), m): b = (a+pi) % (2*pi)-pi+j(.04); lo = e0-(.05 if abs(b) > 2 else -.10*(abs(b) < 1.35)); s_ = np.sign(b); fr = abs(b) < 1.5; P = h.arc((b-.16*s_, lo+L), (b+.14*s_, max(-.72, lo)+j(.05)), 2.5, (2.5 if fr else 5)+j(1), 4); h.lock(P, (15 if fr else 21)+j(3), m=7, tip=1.7, th=.32, light=.90)
        up = lambda p, *d: np.asarray(p)+np.array(d, float)
        for i, a in enumerate(np.linspace(1.25, 2*pi-1.25, 17)): b = (a+pi) % (2*pi)-pi; h.lock(h.arc((b*.85, 1.38), (b+j(.12), .30+j(.10)), 8, 15+j(3), 5), 28+j(5), m=11, tip=1.7, th=.44)
        if n == 7:      # Textured crop: thrown forward and to one side in uneven points
            for row, (e0, e1, lift) in enumerate(((1.42, .80, 22), (1.25, .62, 24), (1.02, .50, 20))):
                for i, a in enumerate(np.linspace(-1.12, 1.12, 8+row)):
                    b = a+j(.10); P = h.arc((b*.7-.10, e0), (b, e1+j(.06)), 9, lift+j(4), 4); q = P[-1]; P += [up(q, 9+j(5), -13+j(5), 7+j(3)), up(q, 17+j(6), -30-7*(row == 2)+j(8), 4-6*abs(b))]; h.lock(P, 27+j(6), m=14, tip=1.45, th=.42)
            for a, y in ((-.62, 92), (-.22, 100), (.30, 94)): h.fringe(a+.1, (a*.6-.1, 1.05), y, 19, 15, 6, tip=1.4)
        elif n == 8:    # Side part: swept across the brow from a parting on his right, lifted at the root
            for i, a in enumerate(np.linspace(-.42, 1.38, 14)): P = h.arc((-.62, 1.02+.02*(i % 3)), (a, .56-.40*sm(.5, 1.4, a)+j(.03)), 9, 19+j(3), 5); P[1] = up(P[1], 0, 13, 5); P[2] = up(P[2], 3, 11, 5); q = P[-1]; P.append(up(q, 12*cos(a), -15+j(4), 3-12*sin(max(0, a)))); h.lock(P, 31+j(4), m=16, tip=1.6, th=.42)
            for a, y in ((.05, 104), (.34, 96), (.62, 84)): h.fringe(a, (-.5, 1.0), y+j(3), 20, 17, 6, tip=1.4)
            for i, a in enumerate(np.linspace(-.72, -1.35, 5)): h.lock(h.arc((-.66, 1.02), (a, .22-.04*i+j(.04)), 7, 11+j(2), 5), 25, m=10, tip=1.7, th=.36)
        else:           # Brush back: off the brow and over the crown, long at the nape
            for row, (e0, off) in enumerate(((.50, 7), (.72, 13), (.98, 14))):
                for i, a in enumerate(np.linspace(-1.12, 1.12, 11-row)): b = a+j(.04); z = pi*np.sign(b+.001); P = [h.on(b, e0, 3), h.on(b*.96, e0+.26, off+15-5*abs(a)), h.on(b*.8, min(1.45, e0+.60), off+13), h.on(z-b*.60, 1.15-.12*row, off+9), h.on(z-b*.72, .56-.30*row+j(.08), off+6)]; h.lock(P, 27+j(4), m=17, tip=1.7, th=.40, root=.62)
            for i, a in enumerate(np.linspace(2.05, 2*pi-2.05, 11)): b = (a+pi) % (2*pi)-pi; P = h.arc((b, .75), (b, -.45+j(.08)), 7, 11, 5); P.append(up(P[-1], 3*sin(b), -22+j(6), 9*cos(b))); h.lock(P, 26, m=12, tip=1.6, th=.36)
            for sg in (1, -1): h.fringe(sg*.50, (sg*.25, 1.0), 104-10*(sg > 0), 13, 13, 9, tip=1.3)
    # the crown, closed where the partings meet
    if n in (1, 3, 4): h.ball(h.on({1: .2, 3: .1, 4: 0.}[n], {1: 1.16, 3: 1.2, 4: 1.24}[n], 8 if n != 1 else 7), (17, 7, 21), (.95,)*3)
    return h
def build(n):
    h = style(n); X = np.concatenate(h.v); T = np.concatenate(h.f); z = np.concatenate(h.z); col = np.concatenate(h.c); print('hair', n, len(X), 'points', len(T), 'triangles'); import hero_head
    U, V = np.meshgrid(np.linspace(0, 1, 30), np.linspace(0, 1, 50)); g = hero_head.face(U, V).reshape(-1, 3); i = np.arange(1500).reshape(50, 30); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); hd = (np.concatenate([g, g*[-1, 1, 1]]), np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]], q[:, [2, 1, 0]]+1500, q[:, [3, 2, 0]]+1500]))
    N = normals(X, T, h.seam); s = occlusion(X, N, T, hd, dist=60., rays=26); s = np.maximum(.30+.70*s, .86*sm(168, 186, X[:, 1])); a = np.where((z == 9)[:, None], col*np.stack([s, s**1.05, s**1.0], 1)*.92, col*s[:, None]); uv = np.concatenate(h.uv); uv[:, 0] = uv[:, 0] % 4 / 4.001 if uv[:, 0].max() > 1 else uv[:, 0]
    return pack_part(dict(xyz=X, tri=T, uv=clip(uv, 0, 1), zone=z, shade=s, seams=h.seam), rgb=a, dye=np.where(z == 9, 2, np.where(z == 7, 3, 0)), maps=False)
