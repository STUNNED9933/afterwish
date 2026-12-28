"""(28 Dec) Family 5: the Mender's three forms, made in-house after her portraits (concepts/portrait_<path>.jpg) and laid on the player's own body, man or woman, by Claude Opus 5.6.
Ko Ko, 27 Dec 2026: bodies are made here, so that a hero stays the hero the player made. Built by `nice python3 armour.py <out> 5`; worn by appearance.js while the form lasts.
What a point is made of is told by its channel, and each form has colours of its own for the five (armour.js PAINT 201 to 203)."""
from fit import *
PLATE, TRIM, GEM, HIDE, CLOTH = range(5)
def build(g):
    S, X, Y, Z, C, trunk, hips, arm, leg, dome, lay = g.S, g.X, g.Y, g.Z, g.C, g.trunk, g.hips, g.arm, g.leg, g.dome, g.lay; H = 'Head'; S.res = 1.
    def fall(c, half, z0, z1, ch, off=.020, flare=.12, trim=.014, wave=.008, waves=3., point=.05, taper=0., nu=8, nv=16, sides='lrt'):
        """a panel of a coat or a gown: from the hip down, out from the legs as it falls, in soft folds, its hem in a point (point < 0: cut away)"""
        S.on('Pelvis|Hip|Waist|Thigh')
        def f(u, v):
            q = c+half*(2*u-1)*(1-taper*v); z = z0+(z1-z0)*v; p = hips.at(q, max(z, -.70), off+flare*v**1.5+wave*sin(2*pi*waves*u+c*9)*v); p.z = z-point*(1-abs(2*u-1))*v**2; return p
        return S.shell(f, nu, nv, ch, trim=trim, sides=sides, out=(f(.6, .5)-f(.4, .5)).cross(f(.5, .6)-f(.5, .4)).dot(hips.dir(c)) < 0)   # (told which way is out: a wide hem is nearer another leg than its own)
    def stitch(F, u, z0, z1, n, off, w=.017, r=.0052):
        """crossed stitches down a seam"""
        for k in range(n):
            z = z0+(z1-z0)*(k+.5)/n; h = abs(z1-z0)/n*.42
            for a in (1, -1): P = [F.at(u+q*w/.32, z+a*q*h*1.0, off+.004*(1-abs(q))) for q in (-1, 0, 1)]; S.bead(P, [F.dir(u)]*3, r, .0035, TRIM)
    def sleeve(k, ch, a, z, flare, off=.010, trim=.011, drop=.0):
        F, s = arm[k+'f']; S.on('Forearm', 'fore'+k); S.shell(lambda u, v: F.at(-.5+u, a+(z-a)*v, off+flare*v**1.7*(.55+.45*sm(-1., 1., -cos(2*pi*(u-.5))))+.003*sin(u*2*pi*7)*v)-Z*drop*v**2, 26, 7, ch, closed=True, trim=trim, sides='tb')
    def cap(k, t0, t1, ch, **o): g.pauldron(k, t0, t1, 0, 0, ch, **o)
    def boots(cls, ch, top=-.06, trim=.013):
        S.group('boots', cls)
        for k in 'LR': F, s = leg[k]; S.on('Calf|Thigh', 'calf'+k); S.shell(lambda u, v, F=F: F.at(-.5+u, top+(.80-top)*v-.045*cos(2*pi*(u-.5))*(1-v)**3, .008+.014*(1-v)**5), 24, 9, ch, closed=True, trim=trim, sides='b')
    # ================================================================ the Whalesinger, the Tide: a sea captain's coat, and fins of light
    w = ('whalesinger',); S.group('chest', w)
    g.cuirass(CLOTH, lo=-.455, keel=.0, off=.012, trim=.009, fr=.235); g.mantle(.098, lambda a: .152+.010*abs(sin(a)), CLOTH, off=.014, trim=.010)
    for s in (1, -1):    # lapels turned back, silver at the edge, and a row of buttons
        S.on('Pelvis|Hip|Waist|Spine|Clavicle'); S.shell(lambda u, v, s=s: trunk.at(s*(.030+.012*v+(.085-.055*v**1.4)*u), -.150-.255*v+.020*u*(1-v), .021+.010*sin(pi*u)*(1-v*.6)), 5, 12, HIDE, trim=.010, sides='lrt')
        for k in range(5): S.on('Pelvis|Hip|Waist|Spine', True); z = -.215-.050*k; S.stone(trunk.at(s*(.150-.012*k), z, .019), trunk.dir(s*(.150-.012*k)), .0085, .008, sides=8, stretch=1, ch=TRIM, setting=False)
    for j in range(4):   # the cravat
        S.on('Spine|Clavicle|Neck'); S.shell(lambda u, v, j=j: trunk.at((2*u-1)*(.026+.012*v+.004*j), -.150-.040*j-.052*v, .030-.004*j+.014*v+.006*cos(u*pi*6)*v), 14, 3, PLATE, trim=0, th=.003)
    S.on('Spine', True); S.stone(trunk.at(0, -.150, .046), trunk.dir(0), .017, .014)
    g.collar(.075, PLATE, gap=.55, q=.098, flare=.020, trim=.005); g.collar(.125, CLOTH, gap=.95, q=.112, flare=.060, trim=.012)
    g.belt(-.440, .036, .019); g.buckle(-.440, .032, .019)
    for k in 'LR':
        cap(k, .018, .104, CLOTH, off=.018, rise=.008, flare=.012, trim=.014); F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k)
        [S.leaf(F.at(q, .106, .024), X*s*.55-Z*.8+F.dir(q)*.25, F.dir(q), .060, .0065, ch=TRIM, seg=3) for q in [-.21+.42*i/12 for i in range(13)]]   # the fringe
        [S.leaf(F.at(q, .030, .022), F.dir(q)*.55+X*s*.25+Y*.55, F.dir(q+.25), L, .026, ch=GEM, curl=-.12, seg=6, ridge=.25, th=.002) for q, L in ((.10, .13), (.03, .165), (-.05, .13))]   # and a fin of light over it
        sleeve(k, PLATE, .62, .97, .034, off=.012, trim=0); sleeve(k, CLOTH, .34, .84, .036, off=.014, trim=.014)
        F, s = arm[k+'f']; S.on('Forearm', 'fore'+k); [S.leaf(F.at(-.02+.0*t, t, .026), Z*.75-X*s*.75+Y*.2, F.dir(.25), L, .022, ch=GEM, seg=5, th=.002, curl=.10) for t, L in ((.42, .105), (.58, .085), (.72, .065))]
    fall(.5-.115, .112, -.445, -1.30, CLOTH, flare=.30, off=.018, wave=.014, trim=.017, point=.07, nu=9); fall(.5+.115, .112, -.445, -1.30, CLOTH, flare=.30, off=.018, wave=.014, trim=.017, point=.07, nu=9)
    for s in (1, -1): fall(s*.225, .080, -.445, -1.12, CLOTH, flare=.20, off=.022, wave=.010, trim=.017, point=.05); fall(s*.128, .045, -.445, -.80, HIDE, flare=.07, off=.026, trim=.011, point=.06, nu=5)
    S.group('helm', w); band = lambda a: .30+.16*ga(a, .5)-.30*(1-cos(a))/2; g.ringband(band, .015, .006, TRIM, off=.012, n=44); S.stone(dome(0, .52, 1, .020), V((0, -1, .35)), .017, .014, bone=H)
    for s in (1, -1):
        [S.leaf(dome(s*(1.38+.05*j), .22-.17*j, 1, .012), V((s*(.50-.06*j), .72, .62-.42*j)), V((s*.25, 0, 1)) if j > 1 else V((s, 0, .1)), .190-.028*j, .026, ch=GEM, bone=H, curl=.12, seg=7, th=.002, ridge=.25) for j in range(4)]
        [S.leaf(dome(s*a, band(a)+.04, 1, .014), V((s*sin(a)*.5, -.05, 1)), V((s*sin(a), -cos(a), .2)), L, .010, ch=TRIM, bone=H, curl=-.05) for a, L in ((.22, .062), (.44, .046), (.66, .034))]
    boots(w, HIDE)
    # ================================================================ the Soulstitcher, the Weaver: a black gown sewn together in red, and needles for a crown
    n = ('soulstitcher',); S.group('chest', n)
    g.cuirass(HIDE, lo=-.465, keel=.004, off=.009, trim=.006, fr=.238); S.on('Pelvis|Hip|Waist|Spine'); stitch(trunk, 0, -.175, -.440, 8, .016)
    for s in (1, -1): stitch(trunk, s*.120, -.215, -.440, 8, .013, w=.013); stitch(trunk, .5+s*.055, -.17, -.44, 8, .012, w=.013)
    g.mantle(.096, .142, HIDE, off=.010, trim=.008); g.collar(.110, HIDE, gap=.42, q=.100, flare=.018, trim=.008); g.belt(-.452, .026, .015, ch=HIDE); g.belt(-.446, .008, .021, ch=TRIM); g.belt(-.460, .008, .021, ch=TRIM)
    S.on('Spine', True); S.stone(trunk.at(0, -.158, .020), trunk.dir(0), .012, .012)
    for k in 'LR':
        cap(k, .010, .088, CLOTH, off=.020, rise=.016, flare=.002, trim=.008, fr=.25, bk=.25); F, s = arm[k]; S.on('Upperarm|Clavicle', 'cap'+k); [g.horn([F.at(q, .030, .010), F.at(q, .030, .010)+(F.dir(q)*.8+X*s*.45+Y*.35).normalized()*L*.5, F.at(q, .030, .010)+(F.dir(q)*.8+X*s*.45+Y*.35).normalized()*L], .0052, PLATE, n=6, m=5) for q, L in ((-.12, .155), (-.02, .20), (.08, .155))]
        sleeve(k, CLOTH, .22, 1.0, .100, off=.010, trim=.013, drop=.030); F, s = arm[k+'f']; S.on('Forearm', 'fore'+k); [S.bead([F.at(i/18, t, .013) for i in range(18)], [F.dir(i/18) for i in range(18)], .006, .004, TRIM, closed=True) for t in (.24, .32, .40)]
    fall(0, .060, -.455, -1.16, CLOTH, flare=.13, off=.020, trim=.011, point=.10, wave=.004, nu=6)
    for s in (1, -1): fall(s*.180, .085, -.455, -1.22, CLOTH, flare=.20, off=.016, trim=.011, point=.06, wave=.014, nu=8); S.on('Pelvis|Hip|Waist|Thigh'); stitch(hips, s*.080, -.475, -.700, 6, .026, w=.013)
    fall(.5-.115, .118, -.455, -1.36, CLOTH, flare=.36, off=.014, trim=.013, point=.05, wave=.020, nu=11, waves=2.5); fall(.5+.115, .118, -.455, -1.36, CLOTH, flare=.36, off=.014, trim=.013, point=.05, wave=.020, nu=11, waves=2.5)
    S.group('helm', n); tips = []
    for i in range(9):
        a = -1.25+2.5*i/8; d = V((sin(a), .30, cos(a))).normalized(); q = C+V((0, .115, .020))+d*.085; L = .255-.035*abs(a); g.horn([q, q+d*L*.5, q+d*L], .0056, PLATE, bone=H, n=6, m=5); e = q+d*L*.18; tips.append(q+d*L*.80); S.stone(e, V((0, 1, 0)), .0085, .007, bone=H, setting=False, sides=6, stretch=1.5); S.stone(e, V((0, -1, 0)), .0085, .007, bone=H, setting=False, sides=6, stretch=1.5)
    for p, q in zip(tips, tips[1:]): m = (p+q)/2-(q-p).cross(Y).normalized()*0; m = m+(C+V((0, .13, .02))-m)*.16; P = [p, (p+m)/2+(m-C)*.0, m, (q+m)/2, q]; S.bead(P, [V((0, 1, 0))]*5, .0040, .003, TRIM, bone=H); S.bead(P, [V((0, -1, 0))]*5, .0040, .003, TRIM, bone=H)
    boots(n, HIDE, trim=.010)
    # ================================================================ the Dawnwing, the Morning: gold over dark, and white feathers
    d_ = ('dawnwing',); S.group('chest', d_)
    g.cuirass(PLATE, keel=.018, off=.016, trim=.014); g.lames(PLATE, 2, dz=.050, trim=.009); g.mantle(.098, .148, PLATE, trim=.012, lift=.006); g.collar(.070, PLATE, gap=1.0, flare=.040); S.on('Spine', True); S.stone(trunk.at(0, -.215, .042), trunk.dir(0), .024, .018)
    [S.leaf(trunk.at(0, -.215, .034), V((s*sin(a), -.10, cos(a))), trunk.dir(0), L, .010, ch=TRIM, seg=4) for s in (1, -1) for a, L in ((.35, .055), (.95, .075), (1.45, .095), (1.95, .070), (2.6, .055))]
    S.on('Clavicle|Spine|Neck')
    for j, (q, L, up) in enumerate(((.120, .125, .10), (.104, .110, .55))): [S.leaf(lay(a, q, .026+.010*j), V((sin(a), -cos(a), up-.28*(1-j))), V((0, 0, 1)), L*(1+.25*max(0, -cos(a))), .021, ch=CLOTH, ridge=.4, seg=5, curl=-.10 if j == 0 else -.25) for a in [2*pi*(k+.5*j)/22 for k in range(22)] if abs((a+pi) % (2*pi)-pi) > (.40 if j == 0 else .75)]
    for k in 'LR':
        cap(k, .022, .108, PLATE, off=.022, rise=.012, trim=.012); cap(k, .082, .146, PLATE, off=.013, flare=.009, fr=.22, bk=.22); cap(k, .124, .186, PLATE, off=.009, flare=.008, fr=.20, bk=.20); g.bracer(k, PLATE); g.feathers(k, 6, .120, CLOTH, t=.050, spread=.17, out=.85, w=.019)
        F, s = arm[k+'f']; S.on('Forearm', 'fore'+k); [S.leaf(F.at(.25*0+q, .30, .018), -X*s*.85+F.dir(q)*.42, F.dir(q), .100, .015, ch=TRIM, seg=5) for q in (.16, .25, .34)]
    g.belt(-.430, .032, .024, ch=HIDE); g.buckle(-.430, .038, .022)
    S.on('Pelvis|Hip|Waist|Thigh')
    for j, (z, L, m, w_) in enumerate(((-.500, .330, 24, .034), (-.470, .200, 24, .030))): [S.leaf(hips.at(u, z, .012+.010*j), -Z+hips.dir(u)*(.26+.10*j), hips.dir(u), L*(1+.55*sm(.28, .5, min(u, 1-u))), w_, ch=CLOTH if (k+j) % 4 else TRIM, ridge=.35, seg=6, curl=.05) for k, u in enumerate([(k+.5*j)/m for k in range(m)]) if min(u % 1, 1-u % 1) > .075]
    g.tabard(.050, -.72, CLOTH, back=False, off=.034, point=.07, trim=.012)
    S.group('helm', d_); band = lambda a: .32+.18*ga(a, .6)-.24*(1-cos(a))/2; g.ringband(band, .020, .008, TRIM, off=.012, n=44); S.stone(dome(0, .53, 1, .022), V((0, -1, .35)), .018, .015, bone=H)
    for s in (1, -1):
        [S.leaf(dome(s*(1.20+.09*j), .34-.10*j, 1, .012), V((s*(.34+.05*j), .52+.12*j, 1.0-.24*j)), V((s, -.1, .1)), .235-.030*j, .023, ch=CLOTH if j % 2 else TRIM, bone=H, curl=.12, seg=6) for j in range(5)]
        [S.leaf(dome(s*a, band(a)+.05, 1, .014), V((s*sin(a)*.6, -.08, 1)), V((s*sin(a), -cos(a), .2)), L, .010, ch=TRIM, bone=H) for a, L in ((.26, .070), (.52, .052))]
    S.leaf(dome(0, .60, 1, .016), V((0, -.10, 1)), V((0, -1, .2)), .095, .012, ch=TRIM, bone=H)
    S.group('boots', d_)
    for k in 'LR': g.greave(k, PLATE, half=.30, trim=.013, off=.013); g.cuff(k, .02, .024, HIDE); g.cuff(k, .72, .018, HIDE); g.cop(k, PLATE, .056); g.toe(k, PLATE); F, s = leg[k]; S.on('Calf', 'calf'+k); [S.leaf(F.at(.26, .10+.10*j, .010), F.dir(.27)*.55+Z*.85+Y*.50, F.dir(.02), .130-.024*j, .019, ch=CLOTH if j % 2 else TRIM, curl=-.05) for j in range(3)]
