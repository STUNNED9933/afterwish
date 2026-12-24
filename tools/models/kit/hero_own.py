"""(24 Dec) The heroes' first heads back, made to be changed. Each is the head (face and hair) of one of the game's own hero models, cut clean at the jaw and
set on the shared neck. Its paint is split into what the player colours: skin, hair and eyes are kept as light and dark only (surface.js region 6 colours
them), the whites are painted new and the iris is the live one. Sliders and expressions are those of hero_head.py, carried to where her features are.
Unpack the models first: src/unpack note in src/head.py (json + webp in RAW)."""
from hero import *
import sys as _s; HERE = os.path.dirname(os.path.abspath(__file__)); _s.path.insert(0, os.path.join(HERE, 'src')); RAW = os.environ.get('RAW', '/tmp/work/graft')
from scipy.ndimage import gaussian_filter, distance_transform_edt
from hero_face import own
for _k in ('ras', 'head'): _s.modules.pop(_k, None)
from ras import get, raster
G = own('hero_head')
# places on each head, in its own millimetres (src/lm.py draws the grid): middle, chin, mouth, nose, eye (out, up, half width, up, down, iris), brow, hairline; then how it is set on the shared neck
# eyes: (viewer's left x, y), (right x, y), half width, up, down, iris. Hair is told from skin by `hue`: 'grey' (no colour in it), 'dark', 'vivid' (more colour than skin), 'yellow', each with the two limits it turns between.
H = lambda sex, n, eyes, eye, chin, mouth, nose, brow, top, hue, lim, skin=(20, 40, -24, -9), **k: dict(sex=sex, eyes=eyes, eye4=eye, chin=chin, mouth=mouth, nose=nose, brow=brow, top=top, hue=hue, lim=lim, skin=skin, src=n, **k)
HEADS = {
 # the slots are those of the nine hairstyles a save already holds, each filled by the head nearest to it
 'f1': H('f', 'archer_p', ((-70, 132), (20, 133)), (17, 7.2, 6.4, 8.8), 33, 70, 90, 155, 198, 'dark', (.40, .30), hairlow=62, soft=.8, cutbox=((106, 1e4, -1e4, 192, -1e4, 1e4),)),
 'f2': H('f', 'mage_p', ((-58, 118.5), (21, 118.5)), (16, 7.6, 7.2, 8.6), 27, 58.5, 80, 140, 182, 'grey', (.085, .045), hairlow=-330, tail=-78, tie=1),
 'f3': H('f', 'spec_shadowdancer_p', ((-57, 152), (19, 152)), (15, 7.6, 6.8, 8.4), 45, 82, 105, 170, 205, 'grey', (.045, .005), hairlow=66, cutbox=((-1e4, 1e4, -1e4, 175, -1e4, -116), (62, 1e4, -1e4, 117, -1e4, -14), (-1e4, -62, -1e4, 117, -1e4, -14), (-1e4, -60, -1e4, 100, -1e4, -45), (76, 1e4, -1e4, 104, -1e4, -10), (-1e4, 1e4, -1e4, 100, -1e4, -96),), lit=.42),
 'f4': H('f', 'spec_grovekeeper_p', ((-57, 152), (20, 152)), (15.5, 7.2, 6.6, 8.4), 47, 85, 110, 170, 212, 'dark', (.42, .32), hairlow=-30, sides=1, soft=.75, cutbox=((95, 1e4, -1e4, 70, -1e4, 1e4), (-1e4, -110, -1e4, 60, -1e4, 1e4))),
 'f5': H('f', 'r_traveller_archer', ((-73, 157), (18, 157)), (16.5, 8, 7, 8.8), 33, 78, 104, 174, 228, 'vivid', (.62, .72), hairlow=-120, clear=62, cutbox=((-1e4, -104, -1e4, 240, -1e4, 1e4), (100, 1e4, -1e4, 60, -1e4, 1e4)), tail=-60),
 'f6': H('f', 'spec_pyromancer', ((-50, 126), (30, 126)), (16, 7.6, 6.6, 8.6), 14, 55, 72, 143, 206, 'grey', (.38, .31), hairlow=-60, sides=1, clear=48, cutbox=((-1e4, -60, -1e4, 14, -1e4, -20),), force=((-1e4, -78, 110, 1e4, -1e4, 60), (-1e4, 1e4, 205, 1e4, -1e4, 1e4))),
 'f7': H('f', 'spec_sharpshooter', ((-88, 158), (-5, 160)), (16, 7.6, 6.8, 8.6), 43, 87, 112, 175, 228, 'vivid', (.56, .66), hairlow=70, clear=64, soft=.65, cutbox=((-1e4, -96, -1e4, 120, -1e4, 1e4), (96, 1e4, -1e4, 120, -1e4, 1e4), (-1e4, -116, -1e4, 260, -1e4, 1e4))),
 'f8': H('f', 'r_traveller_mage', ((-57, 148), (24, 148)), (16.5, 8.4, 7.4, 9.0), 29, 79, 100, 168, 224, 'grey', (.24, .16), hairlow=-330, clear=52, cutbox=((-1e4, -78, -1e4, 72, -70, 1e4), (78, 1e4, -1e4, 72, -70, 1e4)), tail=-60),
 'f9': H('f', 'spec_bulwark_p', ((-53, 130), (23, 130)), (15, 7.2, 6.6, 8.2), 27, 65, 90, 144, 197, 'dim', (.60, .53), hairlow=62, clear=46, cutbox=((-34, 34, -1e4, 84, -1e4, -20),), force=((-1e4, 1e4, 62, 1e4, -1e4, -34), (62, 1e4, -1e4, 128, -1e4, 1e4), (-1e4, -78, -1e4, 128, -1e4, 1e4))),
 'm1': H('m', 'spec_windrunner_p', ((-51, 145), (24, 145)), (14, 5.4, 5.4, 7.0), 41, 80.5, 101, 161, 205, 'dark2', (.25, .17), hairlow=80, cutbox=((-1e4, 1e4, -1e4, 86, -1e4, -70), (-1e4, -84, -1e4, 86, -1e4, 0), (84, 1e4, -1e4, 86, -1e4, 0))),
 'm2': H('m', 'spec_samurai_p', ((-40, 145), (32, 146)), (14.5, 5.6, 5.4, 7.0), 53, 84, 103, 157, 196, 'dark', (.36, .26), hairlow=-240, cutbox=((-1e4, -70, -1e4, 60, -1e4, 1e4), (62, 1e4, -1e4, 60, -1e4, 1e4)), tail=-62),
 'm3': H('m', 'spec_frostbinder_p', ((-44, 131), (18, 132)), (13, 5.2, 4.8, 6.6), 30, 69, 90, 145, 182, 'grey', (.05, .00), hairlow=104, cutbox=((-1e4, 1e4, -1e4, 146, -1e4, -108), (96, 1e4, -1e4, 146, -1e4, 1e4), (-1e4, -96, -1e4, 146, -1e4, 1e4), (84, 1e4, -1e4, 134, -1e4, -10), (-1e4, -84, -1e4, 134, -1e4, -10)), ex=33.5),
 'm4': H('m', 'spec_berserker_p', ((-55, 155), (18, 155)), (14, 5.2, 5.0, 6.8), 49, 88, 110, 166, 210, 'dark', (.27, .20), hairlow=-20, sides=1, clear=44, soft=.55),
 'm5': H('m', 'l_dace', ((-53, 142), (30, 141)), (15.5, 5.8, 5.4, 7.4), 21, 63, 88, 154, 212, 'blond', (0, 1), hairlow=100, clear=58),
 'm6': H('m', 'r_traveller_rogue', ((-31, 151), (39, 157.5)), (14.5, 5.8, 5.2, 7.0), 40, 84, 112, 172, 205, 'dark', (.36, .27), hairlow=112),
 'm7': H('m', 'warrior_p', ((-52, 140), (25, 140)), (14, 5.4, 5.2, 7.0), 37, 73, 93, 152, 196, 'dark', (.36, .27), hairlow=90),
 'm8': H('m', 'rogue_p', ((-53, 155), (22, 155)), (14.5, 5.6, 5.2, 7.0), 52, 90, 112, 169, 192, 'dark', (.32, .23), hairlow=112, clear=40, soft=.65),
 'm9': H('m', 'spec_assassin', ((-38, 162), (28, 162)), (14.5, 5.6, 5.2, 7.0), 48, 90, 115, 173, 216, 'dark', (.40, .30), hairlow=118),
}
FACE, PX = 1024, 5.6      # the face's own sheet, and its pixels a millimetre (seen from the front)
def lin(c): return (np.asarray(c, float)/255)**2.2
def hairness(q, c):
    """0 skin, 1 hair, by its colour (0 to 1)"""
    a, b = c['lim']; Lq = q@[.3, .59, .11]; st = (q[..., 0]-q[..., 2])/np.maximum(.05, q[..., 0]); u = c['hue']
    if u == 'grey': return sm(a, b, st)*sm(c.get('lit', .30)-.12, c.get('lit', .30), Lq)
    if u == 'vivid': return sm(a, b, st)
    if u == 'yellow': return sm(a, b, q[..., 1]/np.maximum(.05, q[..., 0]))
    if u == 'blond': return np.maximum(sm(.77, .84, q[..., 1]/np.maximum(.05, q[..., 0])), sm(.52, .62, st))
    if u == 'dark2': return sm(a, b, st)*sm(.70, .58, Lq)
    return np.maximum(sm(a, b, Lq), sm(.10, .03, st)*sm(.62, .5, Lq)*(u == 'dark'))
def build(n, W=2048):
    c = dict(HEADS[n]); PX = min(5.6, 1016/(c['top']+16-(c['chin']-18))); V, F, UV, im = get(c['src'], 1, .1); (lx, ly), (rx, ry) = c['eyes']; ro = math.atan2(ry-ly, rx-lx); c['mid'] = (lx+rx)/2; V = V-[c['mid'], (ly+ry)/2, 0]; V = V@np.array([[cos(ro), -sin(ro), 0], [sin(ro), cos(ro), 0], [0, 0, 1]]); V = V+[0, (ly+ry)/2, 0]
    ex0 = c.get('ex') or np.hypot(rx-lx, ry-ly)/2; c['eye'] = (ex0, (ly+ry)/2)+tuple(c['eye4']); want = (37.5, 88.) if c['sex'] == 'f' else (37., 103.); c['scale'] = sc = .5*want[0]/ex0+.5*want[1]/(c['eye'][1]-c['chin']); c['drop'] = -8.5-c['chin']*sc; c['back'] = 0; c['cut'] = c['chin']+36; c['skin'] = c['skin'][:2]+(c['eye'][1]+c['skin'][2], c['eye'][1]+c['skin'][3]); c['lips'] = (15.5/.95*1.0 if c['sex'] == 'f' else 20.5/sc, c['mouth']); print(n, c['src'], 'scale %.2f' % sc)
    T = V[F]; m = T.mean(1); S4 = [UV.mean(1), UV[:, 0]*.6+UV[:, 1]*.2+UV[:, 2]*.2, UV[:, 1]*.6+UV[:, 0]*.2+UV[:, 2]*.2, UV[:, 2]*.6+UV[:, 1]*.2+UV[:, 0]*.2]; cs = [im[np.clip((q[:, 1]*1023).astype(int), 0, 1023), np.clip((q[:, 0]*1023).astype(int), 0, 1023)]/255. for q in S4]
    col = np.mean(cs, 0); hq = np.mean([hairness(q, c) for q in cs], 0); L = col@[.3, .59, .11]; r_, g_, b_ = col.T; sat = (r_-b_)/np.maximum(.05, r_); x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]; hr = hq > .5; sk = ~hr & (r_ > g_*.98) & (g_ > b_*.93) & (L > .17)
    inface = lambda X, Y: np.hypot(X/c.get('clear', 0.1), (Y-(c['chin']+4+c['brow']+8)/2)/(.5*(c['brow']+4-c['chin']))) < 1
    if c.get('clear'): f_ = inface(m[:, 0], y) & (z > 0); f_ &= (y > c['chin']+14) | sk; hr &= ~f_; sk |= f_
    mid_ = (x < 33) & (y < c['eye'][1]-9) & (y > c['chin']-2) & (z > 35); low_ = (y < c['cut']) & (x < 52) & (z > -40) & (sat > .12); hr &= ~mid_ & ~low_; sk |= mid_ | (low_ & (L > .12))   # lips and the shade under a nose or a jaw are never hair
    box = lambda key, X, Y, Z: np.any([(X > b[0]) & (X < b[1]) & (Y > b[2]) & (Y < b[3]) & (Z > b[4]) & (Z < b[5]) for b in c.get(key, ())] or [np.zeros(np.shape(X), bool)], 0)
    fo = box('force', m[:, 0], y, z); hr |= fo; sk &= ~fo; cb = box('cutbox', m[:, 0], y, z); hr &= ~cb; sk &= ~cb
    if c.get('tie'): hr |= (z < -40) & (y > c['mouth']) & (np.hypot(x, z+60) < 95) & ~sk
    tail = (z < c.get('tail', -9999)) & (x < 150); hr &= (y > max(c['chin']+(12 if c.get('tail') else 0), c['hairlow'])) | (tail & (y > c['hairlow'])) | ((x > 55) & (y > c['hairlow']) & bool(c.get('sides')))
    fn = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True)+1e-9; x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]; rad = np.hypot(m[:, 0], m[:, 2]+12)
    face = (x < 60) & (sk | (y > c['cut'])) & (y > c['chin']-6) & (z > 18) & (y < c['top']+20)
    neck = sk & (y < c['cut']) & (rad < 58) & (z < 34+.9*np.maximum(0, y-c['chin'])) & (fn[:, 1] > -.75); low = y < c['chin']-8
    keep = ((sk & ~neck & ~low) | (face & ~neck & ~low) | hr) & ~(sk & ~face & (y < c['chin']+8)) & ~((y < c['cut']) & hr & (rad < 60) & (z < 30))
    # loose crumbs left by the cut
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    K = F[keep]; e = np.concatenate([K[:, [0, 1]], K[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),)*2), directed=False); cnt = np.bincount(lab[K[:, 0]], minlength=lab.max()+1); big = cnt[lab[K[:, 0]]] > 60; F, UV, m, sk, fn = K[big], UV[keep][big], m[keep][big], sk[keep][big], fn[keep][big]; fo = fo[keep][big]
    # the face gets a sheet of its own, as seen from the front, so eyes and lips can be drawn sharp
    fr = (np.abs(m[:, 0]) < 74) & (m[:, 1] < c['top']+14) & (m[:, 1] > c['chin']-14) & (m[:, 2] > 8) & (fn[:, 2] > .12); fr &= sk | ((np.abs(np.abs(m[:, 0])-c['eye'][0]) < 24) & (np.abs(m[:, 1]-c['eye'][1]) < 26) & (m[:, 2] > 40) & (m[:, 2] < 112))
    x0, y1 = -FACE/2/PX, c['top']+16; C, Z, _ = raster(V, F[fr], UV[fr], im, x0, x0+(FACE+1.01)/PX, y1-(FACE+1.01)/PX, y1, PX); C = C[:FACE, :FACE]; ok = (Z > -1e8)[:FACE, :FACE]; i = distance_transform_edt(~ok, return_distances=False, return_indices=True); C = C[i[0], i[1]]
    gx, gy = np.meshgrid(x0+(np.arange(FACE)+.5)/PX, y1-(np.arange(FACE)+.5)/PX); ax = np.abs(gx)
    sx0, sx1, sy0, sy1 = c['skin']; skinpx = lin(C[(ax < 52) & (gy > c['chin']+8) & (gy < c['brow']-4) & ok]); skl = skinpx@[.3, .59, .11]; ref = np.median(skinpx[(skl > np.percentile(skl, 72)) & (skl < np.percentile(skl, 94))], 0)*1.04; print(n, 'skin', (ref**(1/2.2)*255).round(), 'triangles', len(F), 'front', fr.sum())
    def split(rgb, facey=None):
        """paint -> (tint, how much of it is hair)"""
        h = hairness(rgb/255., c)
        if facey is not None: h = h*facey
        h = gaussian_filter(h, 1.); return h
    ex, ey, ew, eu, ed, ir = c['eye']; ew, eu, ed, ir = (np.array([ew, eu, ed, ir])*(ex0/39.5 if c['sex'] == 'f' else ex0/37.5)*1.).tolist(); e = (ax-ex)/ew; s = clip(np.abs(e), 0, 1)
    open_u = ey+eu*(1-s**2.2)**.85+1.2*clip(e, -1, 1.4); open_l = ey-ed*(1-s**2.4)**.9+1.2*clip(e, -1, 1.4); inside = sm(-.35, .35, open_u-gy)*sm(-.35, .35, gy-open_l)*(np.abs(e) < 1)
    around = (np.abs(e) < 1.7) & (gy > ey-ed-9) & (gy < c['brow']-7)
    hF = split(C, facey=1-ga(np.maximum(0, np.abs(gx)-52), .1)*(gy < c['top']-26)*(np.abs(gx) < 56)*1.); hF = np.where((gy < c['chin']+16) & (np.abs(gx) < 56), 0, hF); hF = np.where(around | ((inface(gx, gy) if c.get('clear') else around*0) > 0), 0, hF); brow = (np.abs(gy-c['brow']) < 13) & (ax < 66) & ~around
    tint = lin(C)/ref; cheek = ok & (ax > 14) & (ax < 40) & (gy > c['mouth']+4) & (gy < c['eye'][1]-14); lum_ = np.median(np.clip(tint[cheek], 0, 1)@[.3, .59, .11]); even = .84/lum_; tint = np.clip(tint*even, 0, 1.15)**c.get('soft', 1.)
    if 'lips' in c:   # her painted mouth is a few blurred dots: the skin is drawn across it and the lips are painted again
        lw, ly = c['lips']; ln = c.get('lx', 0.); gx0, ax0 = gx, ax; gx = gx-ln; ax = np.abs(gx); gone = sm(1.25, .95, np.hypot(gx/(27 if c['sex'] == 'f' else 34), np.where(gy > ly, (gy-ly)/min(12.5, .62*(c['nose']-ly)), (gy-ly)/(16. if c['sex'] == 'f' else 17.)))); hole = ((1-(gone > .02))*np.clip(tint@[.3, .59, .11], .02, 1)**3)[..., None]; a_, b_2 = tint*hole, hole
        soft = .95*sum(gaussian_filter(a_, (q, q, 0))/np.maximum(gaussian_filter(b_2, (q, q, 0)), 1e-6)*w for q, w in ((26, .5), (44, .5))); tint = tint*(1-gone[..., None])+soft*gone[..., None]
        t = clip(ax/lw, 0, 1); up_ = ly+5.0-4.4*t**1.7-1.5*ga(ax, 3.2)+.6*ga(ax-5.5, 3.6); dn_ = ly-6.6*sqrt(1-clip(ax/(lw-1.3), 0, 1)**2.2); md = ly+.3+1.5*t**2-.6*ga(ax, 5); lp = sm(up_+.7, up_-.7, gy)*sm(dn_-1, dn_+1, gy)*(ax < lw+.5)
        k = ((.78 if c['sex'] == 'f' else .62)*lp)[..., None]; tint = tint*(1-k)+tint*np.array([.86, .42, .44] if c['sex'] == 'f' else [.80, .50, .46])*k; tint = tint*(1+.22*lp*ga(gy-(ly-3.0), 1.5)*ga(ax-3, 6)-.10*lp*(gy > md))[..., None]; k = (.80*ga(gy-md, .75)*sm(lw+1.6, lw-2.5, ax))[..., None]; tint = tint*(1-k)+np.array([.26, .09, .09])*k; tint = tint*(1-.16*ga(gy-(ly-9.6), 2.2)*ga(ax, 8))[..., None]; gx, ax = gx0, ax0
    # the socket: the painted lashes stay, the painted eye goes; the line of the lid is drawn again, sharp
    lid = ga(np.maximum(0, gy-open_u), 1.5+1.0*sm(-.2, 1, e))*(gy > open_u-.9)*sm(-1.02, -.6, e)*sm(1.24, 1.0, e); wing = ga(gy-(ey+1.6+eu*.10+.42*(ax-ex-ew*.86)), 1.0*sm(1.55, 1.0, e)+.05)*(e > .82)*(e < 1.5)*(c['sex'] == 'f'); lowl = .55*ga(np.maximum(0, open_l-gy), .8)*(gy < open_l+.5)*sm(-.8, .3, e)*sm(1.1, .9, e); dk = clip(np.maximum(np.maximum(lid, wing), lowl)*1.1, 0, 1)
    gone_e = sm(1.32, 1.08, np.abs(e))*sm(open_u+4.5, open_u+1.0, gy)*sm(open_l-8.5, open_l-3.5, gy); under = np.array([.84, .70, .66])*(1-.22*ga(gy-open_u-2, 4)-.10*ga(gy-open_l+3, 3))[..., None]; flat = tint*(1-gone_e[..., None])+under*gone_e[..., None]
    white = np.stack([.60+0*gx, .575+0*gx, .57+0*gx], -1)*(1-.80*ga(np.minimum(0, gy-open_u), 4.2)-.25*sm(.4, 1, np.abs(e)))[..., None]
    tint = flat*(1-inside[..., None])+white*inside[..., None]; tint = tint*(1-dk[..., None])+np.array([.055, .034, .034])*dk[..., None]
    plain = np.maximum(inside, dk)
    # hair: light and dark about its own middle
    A = np.asarray(im, float); mask = split(A); from PIL import ImageDraw as ID
    def sheet(t): q = Image.new('L', (1024, 1024)); d_ = ID.Draw(q); [d_.polygon([tuple(p*1024) for p in k], fill=255, outline=255) for k in t]; return np.asarray(q) > 0
    if fo.any(): mask = np.maximum(mask, sheet(UV[fo])*1.)
    if True: mask = mask*(1-gaussian_filter(sheet(UV[sk & (m[:, 1] < (c['brow'] if c.get('clear') else c['eye'][1]-12)) & (np.abs(m[:, 0]) < 78) & (m[:, 2] > -30)])*1., 1.))
    hv = hr if False else None; Lh = lin(A)@[.3, .59, .11]; hp = mask > .5
    uvh = UV[~fr]; M_ = Image.new('L', (1024, 1024)); dr = ID.Draw(M_); [dr.polygon([tuple(p*1024) for p in t], fill=255, outline=255) for t in uvh]; used = gaussian_filter((np.asarray(M_) > 0).astype(float), 2) > .02
    hmid = np.percentile(Lh[hp & used], 55); print('hair mid', round(float(hmid), 3))
    def hairtone(rgb): q = lin(rgb)@[.3, .59, .11]/hmid; return np.clip(.62*q**(.80 if c['hue'] == 'grey' else .42 if hmid < .02 else .62), .02, 1.0)
    ta = np.clip(lin(A)/ref*even, 0, 1.15)**c.get('soft', 1.); ta = ta*(1-mask[..., None])+hairtone(A)[..., None]*mask[..., None]; ta = np.where(used[..., None], ta, .3); hm = np.maximum(hF, brow*sm(.62, .36, (lin(C)/ref)@[.3, .59, .11])*.9)*(1-plain); tf = tint*(1-hm[..., None])+np.where((hF > .3)[..., None], hairtone(C)[..., None], np.clip(tint@[.3, .59, .11], 0, .5)[..., None])*hm[..., None]
    colr = np.concatenate([ta, tf], 1); dat = np.concatenate([np.stack([mask*used, 0*mask, 0*mask], -1), np.stack([hm, inside*(1-dk)*(np.abs(e) < .985), plain], -1)], 1)
    # where every corner is on the sheet
    P0 = V[F]; u2 = np.stack([(P0[..., 0]-x0)*PX, (y1-P0[..., 1])*PX], -1); uv = np.where(fr[:, None, None], (u2+[1024, 0])/[2048, 1024], UV*[.5, 1]); flat_ = np.concatenate([F.reshape(-1, 1).astype(float), (uv.reshape(-1, 2)*8192).round()], 1); _, first, inv = np.unique(flat_, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); src = F.reshape(-1)[first]; X = V[src]; uvs = uv.reshape(-1, 2)[first]; tri = inv.reshape(-1, 3)
    X = X*c['scale']+[0, c['drop'], c['back']]; Y = lambda q: q*c['scale']+c['drop']
    # the shared neck, in the same skin
    un, vn = np.linspace(0, 1, 17), np.linspace(0, 1, 13); U_, V_ = np.meshgrid(un, vn); N1 = (own('hero_m').G if c['sex'] == 'm' else G).neck(U_, V_).reshape(-1, 3); idx = np.arange(17*13).reshape(13, 17); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); t1 = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); N2 = N1*[-1, 1, 1]
    fnn = np.cross(N1[t1[:, 1]]-N1[t1[:, 0]], N1[t1[:, 2]]-N1[t1[:, 0]]); t1 = t1[:, ::-1] if (fnn*(N1[t1].mean(1)*[1, 0, 1])).sum() < 0 else t1
    spot = np.array([(1024+(12-x0)*PX), (y1-(c['brow']+14))*PX]); spot = np.array([1024+(sx0+sx1)/2*PX-x0*PX, (y1-(sy0+sy1)/2)*PX]); k0 = len(X); nuv = np.tile(spot/[2048, 1024], (len(N1), 1)); X = np.concatenate([X, N1, N2]); uvs = np.concatenate([uvs, nuv, nuv]); tri = np.concatenate([tri, t1+k0, t1[:, ::-1]+k0+len(N1)]); vv = V_.ravel(); aa = pi*U_.ravel(); ns = 1-.40*sm(.50, .10, vv)*sm(2.6, .4, aa)-.10*sm(.7, 1, vv); shade = np.concatenate([np.ones(k0), ns, ns])
    P = np.round(X*50).astype(int); _, g = np.unique(P, axis=0, return_inverse=True); g = g.ravel(); o = np.argsort(g, kind='stable'); same = g[o][1:] == g[o][:-1]; seams = np.stack([o[:-1][same], o[1:][same]], 1)
    nk = len(N1)*2; tagn = np.arange(len(X)) >= k0
    mo = [-60, -11.5, 20.8, 45, 80, 104, 140, 230]; mn = [-90, Y(c['chin']), Y(c['mouth']), Y(c['nose']), Y(c['eye'][1]), Y(c['brow']), Y(c['top']), 260]; B = X.copy(); B[:, 1] = np.interp(X[:, 1], mn, mo); G.EX = ex*c['scale']; G.EW = ew*c['scale']; ears = (np.abs(X[:, 0]) > 58*c['scale']) & (X[:, 2] < 22) & (X[:, 2] > -45) & (np.abs(X[:, 1]-Y(c['eye'][1])+8) < 34) & (np.abs(X[:, 0]) < 105)
    keys = G.keys_for(B, np.zeros(len(X))); fwd = lambda a: np.interp(a, mo, mn); keys = {k: np.stack([d[:, 0], fwd(B[:, 1]+d[:, 1])-fwd(B[:, 1]), d[:, 2]], 1)*(~tagn)[:, None] for k, d in keys.items()}; sd = np.sign(X[:, 0]); yy = X[:, 1]-Y(c['eye'][1]); w = ears*sm(-30, 26, yy); keys['ears'] = np.stack([sd*11*w, 13*w, -4*w], 1); keys['blink'] = np.zeros_like(X)
    md = dict(xyz=X, shade=shade, tri=tri, uv=uvs, zone=np.full(len(X), 6), seams=seams, col=np.clip(colr, 0, 1), dat=np.clip(dat, 0, 1)); os.path.isdir('/tmp/work/body') and Image.fromarray((srgb(md['col'])*255).astype('u1')).save(f'/tmp/work/graft/own_{n}.png')
    r = pack_part(md, None, None, keys, q=(90, 88), rgb=np.stack([shade**.75, shade, shade**1.05], 1)); r['source'] = c['src']+'.glb'; r['own'] = 1; r['eye'] = [ex*c['scale'], float(Y(ey))+32, ir*c['scale'], 1]; return r

def write(n, path):
    """one head in a file of its own, laid out as avatars.bin is"""
    r = build(n); data = bytearray(); blobs = r.pop('blobs')
    def put(b):
        while len(data) % 4: data.append(0)
        o = len(data); data.extend(b); return o
    for k, b in blobs.items(): r[k] = put(b)
    r['keys'] = {k: [put(b), q] for k, (b, q) in r['keys'].items() if q}; r['atlas'] = [put(r['atlas']), len(r['atlas'])]; r['data'] = [put(r['data']), len(r['data'])]; q = r['seams']; r['seams'] = [put(q), len(q)//4]
    h = json.dumps({'head': r}, separators=(',', ':')).encode(); h += b' '*(-(len(h)) % 4); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(struct.pack('<I', len(h))+h+bytes(data)); print('  ', os.path.getsize(path)//1024, 'KB')
if __name__ == '__main__':
    for n in _s.argv[1:] or HEADS: write(n, os.path.join(HERE, '../../../assets/models/heads', n+'.bin'))
