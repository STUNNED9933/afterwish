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
 'f2': H('f', 'mage_p', ((-58, 118.5), (21, 118.5)), (16, 7.6, 7.2, 8.6), 27, 58.5, 80, 140, 182, 'grey', (.085, .045), hairlow=-330, tail=-78, tie=1, trim=-205, crumb=420, hairbox=((-96, 96, -1e4, 68, -82, 1e4),)),
 'f3': H('f', 'spec_shadowdancer_p', ((-57, 152), (19, 152)), (15, 7.6, 6.8, 8.4), 45, 82, 105, 170, 205, 'grey', (.045, .005), hairlow=66, cutbox=((-1e4, 1e4, -1e4, 175, -1e4, -116), (62, 1e4, -1e4, 117, -1e4, -14), (-1e4, -62, -1e4, 117, -1e4, -14), (-1e4, -60, -1e4, 100, -1e4, -45), (76, 1e4, -1e4, 104, -1e4, -10), (-1e4, 1e4, -1e4, 100, -1e4, -96),), lit=.42),
 'f4': H('f', 'r_wayfarer_grovekeeper', ((-37, 146), (54, 146)), (20, 10.5, 9.2, 10.4), 21, 73, 97, 180, 232, 'vivid', (.66, .76), hairlow=-120, tail=-58, clear=66, green=1, trim=-26, brows=.75, mw=42, neckz=16, hairbox=((-1e4, 1e4, -1e4, 74, -20, 1e4),), cutbox=((-1e4, -98, -1e4, 118, -1e4, -28), (98, 1e4, -1e4, 118, -1e4, 1e4), (-1e4, -128, -1e4, 118, -1e4, 1e4))),   # (26 Dec) was the Grovekeeper's: thorns in her hair, and hair in her eyes
 'f5': H('f', 'form_samurai_p', ((-37, 154), (36, 154.5)), (16, 7.6, 7.0, 8.6), 69, 95, 110, 167, 207, 'grey', (.055, .025), pitch=9, neckz=12, hairlow=-150, sides=1, tail=-58, clear=64, draw=1, hairbox=((-80, 78, -1e4, 98, -75, 1e4), (-1e4, 1e4, -1e4, 48, -40, 1e4)), cutbox=((-1e4, -88, -1e4, 54, -1e4, 1e4), (88, 1e4, -1e4, 54, -1e4, 1e4)), trim=-60),
 'f6': H('f', 'spec_pyromancer', ((-50, 126), (30, 126)), (16, 7.6, 6.6, 8.6), 14, 55, 72, 143, 206, 'grey', (.38, .31), hairlow=-60, sides=1, trim=-14, slant=-.10, clear=48, cutbox=((-1e4, -60, -1e4, 14, -1e4, -20),), force=((-1e4, -78, 110, 1e4, -1e4, 60), (-1e4, 1e4, 205, 1e4, -1e4, 1e4))),
 'f7': H('f', 'form_bulwark_p', ((-50, 133), (29, 135)), (16.5, 7.8, 7, 8.8), 34, 74, 92, 151, 205, 'grey', (.29, .21), hairlow=44, clear=54, tail=-40, wipe=(0, 188, 62, 34), draw=1, hairbox=((-80, 72, -1e4, 72, -80, 1e4), (-1e4, 1e4, -1e4, 74, -1e4, -60)), cutbox=((-1e4, 1e4, -1e4, 60, -90, -20),)),
 'f8': H('f', 'r_traveller_mage', ((-57, 148), (24, 148)), (16.5, 8.4, 7.4, 9.0), 29, 79, 100, 168, 224, 'grey', (.24, .16), hairlow=-330, trim=-150, clear=52, cutbox=((-1e4, -78, -1e4, 72, -70, 1e4), (78, 1e4, -1e4, 72, -70, 1e4)), tail=-60),
 'f9': H('f', 'spec_bulwark_p', ((-53, 130), (23, 130)), (15, 7.2, 6.6, 8.2), 27, 65, 90, 144, 197, 'dim', (.60, .53), hairlow=62, clear=46, cutbox=((-34, 34, -1e4, 84, -1e4, -20),), side=152, force=((-1e4, 1e4, 84, 1e4, -1e4, -46),), skinbox=((38, 1e4, -1e4, 150, -27, 68), (-1e4, -38, -1e4, 150, -27, 68), (30, 58, -1e4, 146, 40, 1e4), (-58, -30, -1e4, 146, 40, 1e4), (64, 1e4, -1e4, 166, -32, 6), (-1e4, -64, -1e4, 166, -32, 6), (-1e4, 1e4, -1e4, 94, -66, -26))),
 # (2.74.0) heads made as heads (Tripo, head only; src/frombust.py): Ko Ko, 27 Dec 2026: "use tripo purely for generation of body parts". `fine`: her own paint is good enough to keep (lips, lids, lashes)
 'f10': H('f', 'mender_whale', ((-43, 163.5), (43, 163.5)), (18, 8.6, 9.6, 11.5), 58.5, 95, 117, 187, 240, 'cool', (.02, .12), hairlow=-330, tail=-30, sides=1, up=0, fine=1),
 'f11': H('f', 'mender_soulstitcher', ((-47, 120.5), (35.5, 120.5)), (19.7, 5.2, 7.7, 9.6), 1.5, 44.5, 67, 144, 208, 'wine', (.40, .30), hairlow=60, sides=1, up=0, fine=1, lash=(1.85, 15), skinbox=((80, 125, 70, 132, -28, 14), (-125, -80, 70, 132, -28, 14))),
 'f12': H('f', 'mender_dawnwing', ((-30, 181), (45.5, 181)), (18.5, 5.6, 8.4, 9.2), 65, 105, 124, 200, 259, 'gold', (.42, .54), hairlow=-330, tail=-30, sides=1, up=0, fine=1, lash=(1.6, 13)),
 'm1': H('m', 'spec_windrunner_p', ((-51, 145), (24, 145)), (14, 5.4, 5.4, 7.0), 41, 80.5, 101, 161, 205, 'dark2', (.25, .17), hairlow=80, cutbox=((-1e4, 1e4, -1e4, 86, -1e4, -70), (-1e4, -84, -1e4, 86, -1e4, 0), (84, 1e4, -1e4, 86, -1e4, 0))),
 'm2': H('m', 'spec_samurai_p', ((-40, 145), (32, 146)), (14.5, 5.6, 5.4, 7.0), 53, 84, 103, 157, 196, 'dark', (.36, .26), hairlow=-240, cutbox=((-1e4, -70, -1e4, 60, -1e4, 1e4), (62, 1e4, -1e4, 60, -1e4, 1e4)), tail=-62),
 'm3': H('m', 'spec_frostbinder_p', ((-44, 131), (18, 132)), (13, 5.2, 4.8, 6.6), 30, 69, 90, 145, 182, 'grey', (.05, .00), hairlow=104, cutbox=((-1e4, 1e4, -1e4, 146, -1e4, -108), (96, 1e4, -1e4, 146, -1e4, 1e4), (-1e4, -96, -1e4, 146, -1e4, 1e4), (84, 1e4, -1e4, 134, -1e4, -10), (-1e4, -84, -1e4, 134, -1e4, -10)), ex=33.5),
 'm4': H('m', 'form_windrunner_p', ((-53, 156), (20, 155)), (14.5, 5.8, 5.4, 7.2), 60, 92, 113, 170, 222, 'grey', (.09, .03), hairlow=50, clear=48, tail=-40, sides=1, trim=66, hairbox=((-64, 64, -1e4, 84, -70, 1e4),), cutbox=((-1e4, 1e4, -1e4, 84, -1e4, -96), (-1e4, -92, -1e4, 78, -1e4, 1e4), (92, 1e4, -1e4, 78, -1e4, 1e4))),
 'm5': H('m', 'l_dace', ((-53, 142), (30, 141)), (15.5, 5.8, 5.4, 7.4), 21, 63, 88, 154, 212, 'blond', (0, 1), hairlow=100, clear=58, soft=.7, side=172, solid=1, skinbox=((44, 1e4, -1e4, 168, 4, 1e4), (-1e4, -44, -1e4, 168, 4, 1e4), (66, 1e4, -1e4, 158, -26, 8), (-1e4, -66, -1e4, 158, -26, 8))),
 'm6': H('m', 'r_traveller_rogue', ((-31, 151), (39, 157.5)), (14.5, 5.8, 5.2, 7.0), 40, 84, 112, 172, 205, 'dark', (.36, .27), hairlow=112),
 'm7': H('m', 'warrior_p', ((-52, 140), (25, 140)), (14, 5.4, 5.2, 7.0), 37, 73, 93, 152, 196, 'dark', (.36, .27), hairlow=90),
 'm8': H('m', 'rogue_p', ((-53, 155), (22, 155)), (14.5, 5.6, 5.2, 7.0), 52, 90, 112, 169, 192, 'dark', (.32, .23), hairlow=112, clear=40, soft=.65, solid=1, tone=(.24, .40)),
 'm9': H('m', 'spec_assassin', ((-38, 162), (28, 162)), (14.5, 5.6, 5.2, 7.0), 48, 90, 115, 173, 216, 'dark', (.40, .30), hairlow=118),
 # (2.77.0) five more made as heads, from the pictures Ko Ko was shown on 27 Dec 2026 (Man A3, B3, C1, D1, Woman A1)
 'f13': H('f', 'hero_hime', ((-42.5, 174), (41, 174)), (19, 7.0, 7.4, 9.0), 47, 92, 116, 197, 245, 'dark', (.40, .30), hairlow=-330, tail=-30, sides=1, up=0, fine=1, lash=(1.7, 14)),
 'm10': H('m', 'hero_fringe', ((-40, 167.5), (41, 167.5)), (19.5, 6.6, 6.8, 8.2), 23, 79, 107, 188, 248, 'dark', (.40, .30), hairlow=40, sides=1, up=0, fine=1, dots=((-8, 222, 5),)),
 'm11': H('m', 'hero_wolf', ((-36, 171), (42, 171)), (17.5, 5.6, 6.6, 7.7), 34, 84, 109, 188, 240, 'grey', (.20, .10), hairlow=-330, tail=-30, sides=1, up=0, fine=1),
 'm12': H('m', 'hero_tail', ((-37.5, 149), (36, 149)), (17, 5.2, 5.6, 7.4), 18, 66, 91, 167, 215, 'dark', (.40, .30), hairlow=-330, tail=-30, sides=1, up=0, fine=1, skinbox=((-70, 72, 154, 178, 20, 1e4),)),
 'm13': H('m', 'hero_swept', ((-35, 167.5), (42.5, 167.5)), (17.8, 6.0, 6.6, 7.8), 20, 76, 105, 188, 252, 'dark', (.36, .26), hairlow=110, up=0, fine=1, skinbox=((-73, -8, 177, 193, 20, 1e4), (10, 78, 176, 200, 20, 1e4)), dots=((39, 229, 7),)),
}
FACE, PX = 1024, 5.6      # the face's own sheet, and its pixels a millimetre (seen from the front)
def lin(c): return (np.asarray(c, float)/255)**2.2
def hairness(q, c):
    """0 skin, 1 hair, by its colour (0 to 1)"""
    a, b = c['lim']; Lq = q@[.3, .59, .11]; st = (q[..., 0]-q[..., 2])/np.maximum(.05, q[..., 0]); u = c['hue']
    if u == 'grey': return sm(a, b, st)*sm(c.get('lit', .30)-.12, c.get('lit', .30), Lq)
    if u == 'vivid': return sm(a, b, st)
    if u == 'wine': return np.maximum(sm(.47, .37, Lq), sm(.40, .52, st)*sm(.62, .5, Lq))   # dark red: its lights are redder than any skin
    if u == 'gold': return sm(a, b, (q[..., 1]-q[..., 2])/np.maximum(.04, q[..., 0]-q[..., 2]))*sm(.05, .10, st)
    if u == 'cool': return np.maximum(sm(a, b, (q[..., 2]-q[..., 0])/np.maximum(.05, q.max(-1))), sm(.085, .04, np.abs(st))*sm(.42, .5, Lq))   # blue or green hair, and a white lock in it
    if u == 'yellow': return sm(a, b, q[..., 1]/np.maximum(.05, q[..., 0]))
    if u == 'blond': return np.maximum(sm(.77, .84, q[..., 1]/np.maximum(.05, q[..., 0])), sm(.52, .62, st))
    if u == 'dark2': return sm(a, b, st)*sm(.70, .58, Lq)
    return np.maximum(sm(a, b, Lq), sm(.10, .03, st)*sm(.62, .5, Lq)*(u == 'dark'))
def build(n, W=2048):
    c = dict(HEADS[n]); PX = min(5.6, 1016/(c['top']+16-(c['chin']-18))); V, F, UV, im = get(c['src'], c.get('up', 1), .1); im4 = im; im = np.asarray(Image.fromarray(im).resize((1024, 1024), Image.LANCZOS)) if im.shape[0] > 1024 else im; pc, ps = cos(math.radians(c.get('pitch', 0))), sin(math.radians(c.get('pitch', 0))); V = np.stack([V[:, 0], V[:, 1]*pc+V[:, 2]*ps, V[:, 2]*pc-V[:, 1]*ps], 1); (lx, ly), (rx, ry) = c['eyes']; ro = math.atan2(ry-ly, rx-lx); c['mid'] = (lx+rx)/2; V = V-[c['mid'], (ly+ry)/2, 0]; V = V@np.array([[cos(ro), -sin(ro), 0], [sin(ro), cos(ro), 0], [0, 0, 1]]); V = V+[0, (ly+ry)/2, 0]
    ex0 = c.get('ex') or np.hypot(rx-lx, ry-ly)/2; c['eye'] = (ex0, (ly+ry)/2)+tuple(c['eye4']); want = (37.5, 88.) if c['sex'] == 'f' else (37., 103.); c['scale'] = sc = .5*want[0]/ex0+.5*want[1]/(c['eye'][1]-c['chin']); c['drop'] = -8.5-c['chin']*sc; c['back'] = 0; c['cut'] = c['chin']+36; c['skin'] = c['skin'][:2]+(c['eye'][1]+c['skin'][2], c['eye'][1]+c['skin'][3]); c['lips'] = (15.5/.95*1.0 if c['sex'] == 'f' else 20.5/sc, c['mouth']); c.get('fine') and c.pop('lips'); print(n, c['src'], 'scale %.2f' % sc)
    T = V[F]; m = T.mean(1); S4 = [UV.mean(1), UV[:, 0]*.6+UV[:, 1]*.2+UV[:, 2]*.2, UV[:, 1]*.6+UV[:, 0]*.2+UV[:, 2]*.2, UV[:, 2]*.6+UV[:, 1]*.2+UV[:, 0]*.2]; cs = [im[np.clip((q[:, 1]*1023).astype(int), 0, 1023), np.clip((q[:, 0]*1023).astype(int), 0, 1023)]/255. for q in S4]
    col = np.mean(cs, 0); hq = np.mean([hairness(q, c) for q in cs], 0); L = col@[.3, .59, .11]; r_, g_, b_ = col.T; sat = (r_-b_)/np.maximum(.05, r_); x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]; hr = hq > .5; sk = ~hr & (r_ > g_*.98) & (g_ > b_*.93) & (L > .17)
    if c.get('lash'): la_ = (np.hypot((np.abs(m[:, 0])-c['eye'][0])/(c['eye'][2]*c['lash'][0]), (m[:, 1]-c['eye'][1])/c['lash'][1]) < 1) & (m[:, 2] > 30); hr &= ~la_; sk |= la_   # her lashes are dark, and hers
    inface = lambda X, Y: np.hypot(X/c.get('clear', 0.1), (Y-(c['chin']+4+c['brow']+8)/2)/(.5*(c['brow']+4-c['chin']))) < 1
    if c.get('clear'): f_ = inface(m[:, 0], y) & (z > 0); f_ &= (y > c['chin']+14) | sk; hr &= ~f_; sk |= f_
    mid_ = (x < 33) & (y < c['eye'][1]-9) & (y > c['chin']-2) & (z > 35); low_ = (y < c['cut']) & (x < 52) & (z > -40) & (sat > .12); hr &= ~mid_ & ~low_; sk |= mid_ | (low_ & (L > .12))   # lips and the shade under a nose or a jaw are never hair
    box = lambda key, X, Y, Z: np.any([(X > b[0]) & (X < b[1]) & (Y > b[2]) & (Y < b[3]) & (Z > b[4]) & (Z < b[5]) for b in c.get(key, ())] or [np.zeros(np.shape(X), bool)], 0)
    fo = box('force', m[:, 0], y, z); hr |= fo; sk &= ~fo; cb = box('cutbox', m[:, 0], y, z); hr &= ~cb; sk &= ~cb; hr &= ~box('hairbox', m[:, 0], y, z)
    kb = box('skinbox', m[:, 0], y, z); hr &= ~kb; sk |= kb & (L > .1)
    if c.get('green'): hr &= r_ > g_*1.12; sk &= r_ > g_*1.12
    if c.get('gold'): au = (y > c['gold']) & (g_/np.maximum(.05, r_) > .50) & (L > .22); hr &= ~au; sk &= ~au
    if c.get('tie'): hr |= (z < -40) & (y > c['mouth']) & (np.hypot(x, z+60) < 95) & ~sk
    tail = (z < c.get('tail', -9999)) & (x < 150); hr &= (y > max(c['chin']+(12 if c.get('tail') else 0), c['hairlow'])) | (tail & (y > c['hairlow'])) | ((x > 55) & (y > c['hairlow']) & bool(c.get('sides')))
    fn = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True)+1e-9; x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]; rad = np.hypot(m[:, 0], m[:, 2]+12)
    face = (x < 60) & (sk | (y > c['cut'])) & (y > c['chin']-6) & (z > 18) & (y < c['top']+20)
    neck = sk & (y < c['cut']) & (rad < 58) & (z < c.get('neckz', 34)+.9*np.maximum(0, y-c['chin'])) & (fn[:, 1] > -.75); low = y < c['chin']-8
    keep = ((sk & ~neck & ~low) | (face & ~neck & ~low) | hr) & ~(sk & ~face & (y < c['chin']+8)) & ~(sk & (z < -48) & (y < c['eye'][1]+10)) & ~((y < c['cut']) & hr & (rad < 60) & (z < 30))
    # loose crumbs left by the cut
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    K = F[keep]; e = np.concatenate([K[:, [0, 1]], K[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),)*2), directed=False); cnt = np.bincount(lab[K[:, 0]], minlength=lab.max()+1); big = cnt[lab[K[:, 0]]] > 60; F, UV, m, sk, fn = K[big], UV[keep][big], m[keep][big], sk[keep][big], fn[keep][big]; fo = fo[keep][big]
    if c.get('trim') is not None:   # hair that ran on over a cloak: cut in one soft line, not where the cloak was
        line_ = c['trim']+c.get('slant', 0)*np.abs(V[:, 0])+5*sin(V[:, 0]*.11)+4*sin(V[:, 0]*.043+1); hv_ = np.zeros(len(V), bool); hv_[F[~sk].ravel()] = True; under_ = hv_ & (V[:, 1] < line_); gone_ = under_[F].all(1); V[under_, 1] = line_[under_]; F, UV, m, sk, fn, fo = (q[~gone_] for q in (F, UV, m, sk, fn, fo))
    for _ in range(4):   # slivers: a triangle held on by one side only
        e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); _, ie, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); fr1 = (cnt[ie.ravel()] == 1).reshape(3, -1).sum(0); ok1 = fr1 < 2; F, UV, m, sk, fn, fo = (q[ok1] for q in (F, UV, m, sk, fn, fo))
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),)*2), directed=False); cnt = np.bincount(lab[F[:, 0]], minlength=lab.max()+1); big = cnt[lab[F[:, 0]]] > c.get('crumb', 90); F, UV, m, sk, fn, fo = (q[big] for q in (F, UV, m, sk, fn, fo))
    # the ends of the hair: finer there, the cut's steps smoothed away, and a long tail ending in locks
    def finer(w):
        nonlocal V, F, UV, sk, fn, fo
        if not w.any(): return
        w = w.copy(); E_ = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1).reshape(-1, 2), 1); _, ei = np.unique(E_, axis=0, return_inverse=True); ei = ei.reshape(-1, 3)
        while True:   # (whoever shares two halved sides is halved too; one, and it is cut in two: no gap opens between fine and coarse)
            hf = np.zeros(ei.max()+1, bool); hf[ei[w].ravel()] = True; n1 = hf[ei].sum(1); more = ~w & (n1 > 1)
            if not more.any(): break
            w |= more
        one = np.where(~w & (n1 == 1))[0]; two = [(t, int(np.argmax(hf[ei[t]]))) for t in one]
        a, b, d = F[w].T; k = len(V); n_ = int(w.sum()); ab, bd, da = [np.arange(n_)+k+n_*i for i in range(3)]; V = np.concatenate([V, (V[a]+V[b])/2, (V[b]+V[d])/2, (V[d]+V[a])/2]); q = UV[w]; u0, u1, u2 = q[:, 0], q[:, 1], q[:, 2]; m0, m1, m2 = (u0+u1)/2, (u1+u2)/2, (u2+u0)/2
        NF = np.concatenate([np.stack(t, 1) for t in ((a, ab, da), (ab, b, bd), (da, bd, d), (ab, bd, da))]); NU = np.concatenate([np.stack(t, 1) for t in ((u0, m0, m2), (m0, u1, m1), (m2, m1, u2), (m0, m1, m2))]); four = lambda q: np.concatenate([q[kp]]+[q[w]]*4+([q[one]]*2 if len(one) else [])); kp = ~w; kp[one] = False
        if len(one):
            k2 = len(V); t_, j_ = np.array(two).T; A_, B_, D_ = F[t_, j_], F[t_, (j_+1) % 3], F[t_, (j_+2) % 3]; UA, UB, UD = UV[t_, j_], UV[t_, (j_+1) % 3], UV[t_, (j_+2) % 3]; V = np.concatenate([V, (V[A_]+V[B_])/2]); M_ = np.arange(len(t_))+k2; UM = (UA+UB)/2
            NF = np.concatenate([NF, np.stack([A_, M_, D_], 1), np.stack([M_, B_, D_], 1)]); NU = np.concatenate([NU, np.stack([UA, UM, UD], 1), np.stack([UM, UB, UD], 1)])
        F, UV, sk, fn, fo = np.concatenate([F[kp], NF]), np.concatenate([UV[kp], NU]), four(sk), four(fn), four(fo); _, g_ = np.unique(np.round(V*20).astype(np.int64), axis=0, return_inverse=True); f_ = np.full(g_.max()+1, len(V)); np.minimum.at(f_, g_.ravel(), np.arange(len(V))); F = f_[g_.ravel()][F]
    def rim():
        e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); _, ie, ct = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); return e[ct[ie.ravel()] == 1]
    if c.get('trim') is not None:
        for _ in range(2): finer(~sk & (V[F][..., 1].min(1) < c['trim']+c.get('lock', 46)*1.3) & (np.ptp(V[F], axis=1).max(1) > 6))
        al = V[:, 0]+.55*V[:, 2]; hv_ = np.zeros(len(V), bool); hv_[F[~sk].ravel()] = True; ln_ = c['trim']+c.get('slant', 0)*np.abs(V[:, 0])+c.get('lock', 46)*(np.abs(sin(al*.062+.4*sin(al*.031)))**.8*(.72+.28*sin(al*.047+2)))
        gone_ = (hv_ & (V[:, 1] < ln_))[F].all(1); q_ = np.unique(F[~gone_ & ~sk]); un_ = q_[V[q_, 1] < ln_[q_]]; V[un_, 1] = ln_[un_]; F, UV, sk, fn, fo = (q[~gone_] for q in (F, UV, sk, fn, fo))
    e = rim(); bv = np.zeros(len(V), bool); bv[e.ravel()] = True; finer(~sk & (bv[F].sum(1) > 1) & (np.ptp(V[F], axis=1).max(1) > 6)); skv = np.zeros(len(V), bool); skv[F[sk].ravel()] = True
    for _ in range(7):
        e = rim(); s_ = np.zeros_like(V); n_ = np.zeros(len(V)); np.add.at(s_, e[:, 0], V[e[:, 1]]); np.add.at(s_, e[:, 1], V[e[:, 0]]); np.add.at(n_, e.ravel(), 1); ok_ = (n_ == 2) & ~skv; V = V.copy(); V[ok_] = V[ok_]*.5+.5*s_[ok_]/2 if c.get('trim') is None else V[ok_]*.6+.4*s_[ok_]/2
        if c.get('trim') is not None and _ > 1: break
    if c.get('fine'):   # her cheeks are few and large, and her hair and lashes grow out of them: finer there, so the crease between them stays a crease
        for lim_ in (9., 6.5): q_ = V[F]; mq = q_.mean(1); finer(sk & (np.abs(mq[:, 0]) < 74) & (mq[:, 1] > c['chin']+4) & (mq[:, 1] < c['brow']+6) & (mq[:, 2] > 30) & (np.ptp(q_, axis=1).max(1) > lim_))
        for _ in range(4):   # (the new points lie flat on the old faces: eased into one curve, but for the eyes, the nose and the mouth)
            sv = np.unique(F[sk]); ed_ = np.unique(np.sort(np.concatenate([F[sk][:, [0, 1]], F[sk][:, [1, 2]], F[sk][:, [2, 0]]]), 1), axis=0); s_ = np.zeros_like(V); n_ = np.zeros(len(V)); np.add.at(s_, ed_[:, 0], V[ed_[:, 1]]); np.add.at(s_, ed_[:, 1], V[ed_[:, 0]]); np.add.at(n_, ed_.ravel(), 1); X_ = np.abs(V[:, 0]); E_ = np.hypot((X_-c['eye'][0])/(c['eye'][2]*1.35), (V[:, 1]-c['eye'][1])/(c['eye'][4]*2.0))
            w_ = np.zeros(len(V)); w_[sv] = 1; hv_ = np.zeros(len(V), bool); hv_[F[~sk].ravel()] = True; w_[hv_] = 0; w_ *= sm(1., 1.25, E_)*np.maximum(sm(15, 23, X_), sm(c['mouth']-11, c['mouth']-17, V[:, 1]))*(V[:, 2] > 28)*(n_ > 3)*(V[:, 1] < c['brow'])*(V[:, 1] > c['chin']+2)*.5; V = V*(1-w_[:, None])+w_[:, None]*s_/np.maximum(n_, 1)[:, None]
        skv = np.zeros(len(V), bool); skv[F[sk].ravel()] = True
    # a small hole in the hair is closed (the hem and the hairline are long: they stay)
    e = rim(); nx = {int(a): int(b) for a, b in e}; seen = set()
    for a0 in list(nx):
        if a0 in seen: continue
        lp, q_ = [a0], nx[a0]
        while q_ in nx and q_ != a0 and q_ not in seen and len(lp) < 60: lp.append(q_); q_ = nx[q_]
        seen.update(lp)
        if q_ != a0 or len(lp) < 3 or skv[lp].any() or np.linalg.norm(V[lp]-V[np.roll(lp, -1)], axis=1).sum() > c.get('holes', 170): continue
        w_ = [np.where((F == i) & ~sk[:, None]) for i in lp]; uvl = [UV[t[0][0], t[1][0]] if len(t[0]) else None for t in w_]
        if any(u is None for u in uvl): continue
        k_ = len(V); V = np.concatenate([V, V[lp].mean(0)[None]]); n_ = len(lp); cu = uvl[0]; F = np.concatenate([F, [[lp[(i+1) % n_], lp[i], k_] for i in range(n_)]]); UV = np.concatenate([UV, [[cu, cu, cu]]*n_]); sk = np.concatenate([sk, [False]*n_]); fo = np.concatenate([fo, [False]*n_]); fn = np.concatenate([fn, [[0, 0, -1.]]*n_]); skv = np.append(skv, False); print('closed a hole of', n_)
    m = V[F].mean(1)
    hrv_ = lambda m, F, UV: np.mean([hairness(im[np.clip((q[:, 1]*1023).astype(int), 0, 1023), np.clip((q[:, 0]*1023).astype(int), 0, 1023)]/255., c) for q in (UV.mean(1), UV[:, 0]*.6+UV[:, 1]*.2+UV[:, 2]*.2, UV[:, 1]*.6+UV[:, 0]*.2+UV[:, 2]*.2, UV[:, 2]*.6+UV[:, 1]*.2+UV[:, 0]*.2)], 0)*(np.hypot((np.abs(m[:, 0])-c['eye'][0])/(c['eye'][2]*c.get('lash', (1.0,))[0]), (m[:, 1]-c['eye'][1])/(c['lash'][1] if c.get('lash') else c['eye'][4]*1.05)) > 1)*(np.hypot(m[:, 0]/33, (m[:, 1]-c['mouth'])/17) > 1)*(np.hypot(m[:, 0]/22, (m[:, 1]-c['nose']-4)/14) > 1) > .5
    # the face gets a sheet of its own, as seen from the front, so eyes and lips can be drawn sharp
    fr = (np.abs(m[:, 0]) < 74) & (m[:, 1] < c['top']+14) & (m[:, 1] > c['chin']-14) & (m[:, 2] > 8) & (fn[:, 2] > .12); fr &= sk | ((np.abs(np.abs(m[:, 0])-c['eye'][0]) < 24) & (np.abs(m[:, 1]-c['eye'][1]) < 26) & (m[:, 2] > 40) & (m[:, 2] < (999 if c.get('fine') else 112))); fr &= ~(hrv_(m, F, UV) if c.get('fine') else np.zeros(len(F), bool))
    x0, y1 = -FACE/2/PX, c['top']+16; C, Z, _ = raster(V, F[fr], UV[fr], np.asarray(Image.fromarray(im4).resize((2048, 2048), Image.LANCZOS)) if im4.shape[0] > 2048 else im4, x0, x0+(FACE+1.01)/PX, y1-(FACE+1.01)/PX, y1, PX); C = C[:FACE, :FACE]; ok = (Z > -1e8)[:FACE, :FACE]; i = distance_transform_edt(~ok, return_distances=False, return_indices=True); C = C[i[0], i[1]]
    gx, gy = np.meshgrid(x0+(np.arange(FACE)+.5)/PX, y1-(np.arange(FACE)+.5)/PX); ax = np.abs(gx)
    sx0, sx1, sy0, sy1 = c['skin']; skinpx = lin(C[(ax < 52) & (gy > c['chin']+8) & (gy < c['brow']-4) & ok]); skl = skinpx@[.3, .59, .11]; ref = np.median(skinpx[(skl > np.percentile(skl, 72)) & (skl < np.percentile(skl, 94))], 0)*1.04; print(n, 'skin', (ref**(1/2.2)*255).round(), 'triangles', len(F), 'front', fr.sum())
    if c.get('fine'): hz_ = hairness(C/255., c); hz_ = gaussian_filter(hz_, 1.5); w_ = (hz_ < .08)*ok*(np.hypot(gx/33, (gy-c['mouth'])/17) > 1)*1.; bl_ = [gaussian_filter(C*w_[..., None], (q, q, 0))/np.maximum(gaussian_filter(w_, q), 1e-5)[..., None] for q in (6, 22)]; tr_ = np.clip(gaussian_filter(w_, 6)*4, 0, 1)[..., None]; fill = bl_[0]*tr_+bl_[1]*(1-tr_); mo_ = sm(1., 1.3, np.hypot(gx/33, (gy-c['mouth'])/17))*sm(1., 1.25, np.hypot(gx/20, (gy-c['nose']-4)/12)); g_h = (sm(.10, .4, hz_)*(gy < c['brow']-9)*(gy > c['chin'])*mo_)[..., None]; C = C*(1-g_h)+fill*g_h   # (hair painted on the face under the hair itself: skin again)
    for dx_, dy_, dr_ in c.get('dots', ()): g_h = sm(1.3, .9, np.hypot(gx-dx_, gy-dy_)/dr_)[..., None]; C = C*(1-g_h)+fill*g_h   # (2.77.0) a dark speck at a seam of her paint, which read as a mole
    def split(rgb, facey=None):
        """paint -> (tint, how much of it is hair)"""
        h = hairness(rgb/255., c)
        if facey is not None: h = h*facey
        h = gaussian_filter(h, 1.); return h
    ex, ey, ew, eu, ed, ir = c['eye']; ew, eu, ed, ir = (np.array([ew, eu, ed, ir])*(ex0/39.5 if c['sex'] == 'f' else ex0/37.5)*1.).tolist(); e = (ax-ex)/ew; s = clip(np.abs(e), 0, 1)
    open_u = ey+eu*(1-s**2.2)**.85+1.2*clip(e, -1, 1.4); open_l = ey-ed*(1-s**2.4)**.9+1.2*clip(e, -1, 1.4); inside = sm(-.35, .35, open_u-gy)*sm(-.35, .35, gy-open_l)*(np.abs(e) < 1)
    around = (np.abs(e) < 1.7) & (gy > ey-ed-9) & (gy < c['brow']-7)
    hF = split(C, facey=1-ga(np.maximum(0, np.abs(gx)-52), .1)*(gy < c['top']-26)*(np.abs(gx) < 56)*1.); hF = np.where((gy < c['chin']+16) & (np.abs(gx) < 56), 0, hF); hF = np.where(around | ((inface(gx, gy) if c.get('clear') else around*0) > 0), 0, hF); hF = np.where((ax > 40) & (gy < c.get('side', -1e4)), 0, sm(.3, .7, hF)); brow = (np.abs(gy-c['brow']) < 13) & (ax < 66) & ~around
    if c.get('fine') and c['hue'] in ('wine', 'dark'): hF = hF*(1-sm(14, 10, np.abs(gy-c['brow']-1))*sm(80, 72, np.abs(gx)))   # (her brows are brows, as dark as they are)
    tint = lin(C)/ref; cheek = ok & (ax > 14) & (ax < 40) & (gy > c['mouth']+4) & (gy < c['eye'][1]-14); lum_ = np.median(np.clip(tint[cheek], 0, 1)@[.3, .59, .11]); even = .84/lum_; tint = np.clip(tint*even, 0, 1.15)**c.get('soft', 1.)
    if c.get('wipe'):   # something worn on the brow, painted over with the skin round it
        wx, wy, wa, wb = c['wipe']; g0 = sm(1.15, .9, np.hypot((gx-wx)/wa, (gy-wy)/wb))*(1-(hF > .4)); h0 = ((1-(g0 > .02))*(hF < .2)*ok*np.clip(tint@[.3, .59, .11], .02, 1)**3)[..., None]; s0 = sum(gaussian_filter(tint*h0, (q, q, 0))*w for q, w in ((40, 1), (110, .02)))/np.maximum(sum(gaussian_filter(h0, (q, q, 0))*w for q, w in ((40, 1), (110, .02))), 1e-9); tint = tint*(1-g0[..., None])+s0*g0[..., None]
    if 'lips' in c:   # her painted mouth is a few blurred dots: the skin is drawn across it and the lips are painted again
        lw, ly = c['lips']; ln = c.get('lx', 0.); gx0, ax0 = gx, ax; gx = gx-ln; ax = np.abs(gx); gone = sm(1.25, .95, np.hypot(gx/c.get('mw', 27 if c['sex'] == 'f' else 34), np.where(gy > ly, (gy-ly)/min(12.5, .62*(c['nose']-ly)), (gy-ly)/(16. if c['sex'] == 'f' else 17.)))); hole = ((1-(gone > .02))*np.clip(tint@[.3, .59, .11], .02, 1)**3)[..., None]; a_, b_2 = tint*hole, hole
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
    A = np.asarray(im, float); mask = sm(.34, .66, split(A)); from PIL import ImageDraw as ID
    def sheet(t): q = Image.new('L', (1024, 1024)); d_ = ID.Draw(q); [d_.polygon([tuple(p*1024) for p in k], fill=255, outline=255) for k in t]; return np.asarray(q) > 0
    if c.get('solid'): mask = np.maximum(mask, sheet(UV[~sk & (m[:, 2] < 34)])*1.)
    if fo.any(): mask = np.maximum(mask, sheet(UV[fo])*1.)
    if True: mask = mask*(1-gaussian_filter(sheet(UV[sk & box('skinbox', m[:, 0], m[:, 1], m[:, 2]) | sk & (m[:, 1] < (c['brow'] if c.get('clear') else c['eye'][1]-12)) & (np.abs(m[:, 0]) < 78) & (m[:, 2] > -30)])*1., 1.))
    hv = hr if False else None; Lh = lin(A)@[.3, .59, .11]; hp = mask > .5
    uvh = UV[~fr]; M_ = Image.new('L', (1024, 1024)); dr = ID.Draw(M_); [dr.polygon([tuple(p*1024) for p in t], fill=255, outline=255) for t in uvh]; used = gaussian_filter((np.asarray(M_) > 0).astype(float), 2) > .02
    hmid = np.percentile(Lh[hp & used], 55); print('hair mid', round(float(hmid), 3))
    def hairtone(rgb): q = lin(rgb)@[.3, .59, .11]/hmid; tn = c.get('tone'); return np.clip(.62*q**(tn[0] if tn else .80 if c['hue'] == 'grey' else .42 if hmid < .02 else .62), tn[1] if tn else .02, 1.0)
    ta = np.clip(lin(A)/ref*even, 0, 1.15)**c.get('soft', 1.); ta = ta*(1-mask[..., None])+hairtone(A)[..., None]*mask[..., None]; ta = np.where(used[..., None], ta, .3); bw = brow*1.
    if c.get('fine') and c['sex'] == 'm': bw = sm(15, 11, np.abs(gy-c['brow']-1))*sm(76, 66, ax)*(1-around)   # (2.77.0) their brows run further out than 66, and ended there in a straight cut
    if c.get('draw'):   # brows drawn again: hers were a smear, or white on white
        q0 = (ax-(ex-ew*1.12))/(ew*2.5); by = c['brow']-3.4+7.4*np.sin(clip(q0, 0, 1)**.85*pi*.62)-1.6*clip(q0, 0, 1); th_ = (2.5 if c['sex'] == 'f' else 3.4)*(1-.72*clip(q0, 0, 1)**1.6); dr_ = sm(th_+.9, th_-.5, np.abs(gy-by))*sm(-.02, .07, q0)*sm(1.02, .9, q0)*(.80+.20*sin(gx*1.9+gy*.9)); wb_ = sm(1.2, .95, np.abs(gy-c['brow'])/12)*(ax < 66)*(1-(hF > .4)); h0 = ((1-(wb_ > .02))*(hF < .2)*ok*np.clip(tint@[.3, .59, .11], .02, 1)**3)[..., None]; s0 = sum(gaussian_filter(tint*h0, (q, q, 0))*w for q, w in ((30, 1), (90, .02)))/np.maximum(sum(gaussian_filter(h0, (q, q, 0))*w for q, w in ((30, 1), (90, .02))), 1e-9); keep_ = np.maximum(gone_e, plain)[..., None]; k = wb_[..., None]*(1-keep_); tint = tint*(1-k)+s0*k; bw = 0*bw; hF = np.maximum(hF, dr_*.82)
    hm = np.maximum(hF, bw*sm(*((.40, .22) if c.get('fine') and c['sex'] == 'm' else (.62, .36)), (lin(C)/ref)@[.3, .59, .11])*c.get('brows', .9))*(1-plain); tf = tint*(1-hm[..., None])+np.where((hF > .3)[..., None], (np.where(dr_ > .02, .34, hairtone(C)) if c.get('draw') else hairtone(C))[..., None], np.clip(tint@[.3, .59, .11], 0, .5)[..., None])*hm[..., None]
    colr = np.concatenate([ta, tf], 1); dat = np.concatenate([np.stack([mask*used, 0*mask, 0*mask], -1), np.stack([hm, inside*(1-dk)*(np.abs(e) < .985), plain], -1)], 1)
    # where every corner is on the sheet
    P0 = V[F]; u2 = np.stack([(P0[..., 0]-x0)*PX, (y1-P0[..., 1])*PX], -1); uv = np.where(fr[:, None, None], (u2+[1024, 0])/[2048, 1024], UV*[.5, 1]); flat_ = np.concatenate([F.reshape(-1, 1).astype(float), (uv.reshape(-1, 2)*8192).round()], 1); _, first, inv = np.unique(flat_, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); src = F.reshape(-1)[first]; X = V[src]; uvs = uv.reshape(-1, 2)[first]; tri = inv.reshape(-1, 3)
    X = X*c['scale']+[0, c['drop'], c['back']]; Y = lambda q: q*c['scale']+c['drop']
    # (26 Dec) a head under the hair: from the nape to the crown, just inside whatever is over it, hair to where the hair ends and skin below that. The hair was a shell, and
    # wherever it had a gap one looked through it at the back of a face
    hairV = np.zeros(len(X), bool); hairV[tri[~sk].ravel()] = True; HX = X[hairV]; cz = -12.; NC, NR, NS = 49, 27, 9; ph = np.linspace(-1.92, 1.92, NC); y_lo, y_hi = Y(c['chin'])+14, Y(c['top'])+22*c['scale']
    hp_ = np.arctan2(HX[:, 0], -(HX[:, 2]-cz)); hr_ = np.hypot(HX[:, 0], HX[:, 2]-cz); low = np.array([np.percentile(HX[np.abs(hp_-a) < .10, 1], 5) if (np.abs(hp_-a) < .10).sum() > 4 else np.nan for a in ph]); ec = Y(c['eye'][1])+14
    low = np.where(np.isnan(low), np.interp(ph, ph[~np.isnan(low)], low[~np.isnan(low)]), low); low = np.array([np.sort(low[max(0, j-4):j+5])[3] for j in range(NC)]); bk = np.abs(ph) < 1.0; low[bk] = np.minimum(low[bk], np.percentile(low[bk], 35)); low = gaussian_filter(low, 1.6, mode='nearest')+3; low = np.clip(low, y_lo+(26*c['scale'] if c['hairlow'] > 60 else 3), ec+10)
    ys = np.concatenate([y_lo+(low[None]-y_lo)*np.linspace(0, 1, NS)[:, None], low[None]+(y_hi-low[None])*np.linspace(0, 1, NR-NS+1)[1:, None]]); PH = np.tile(ph, (NR, 1)); YS = ys
    t_ = np.where(YS > ec, (YS-ec)/(y_hi+16-ec), (ec-YS)/((ec-y_lo)*1.32)); wide_, deep_ = 70*sqrt(np.maximum(0, 1-t_**2.2)), 84*sqrt(np.maximum(0, 1-t_**2.2)); ell = 1/sqrt((sin(PH)/np.maximum(1, wide_))**2+(cos(PH)/np.maximum(1, deep_))**2)
    kn = sm(Y(c['chin'])+66*c['scale'], Y(c['chin'])+22*c['scale'], YS); ell = ell*(1-kn)+np.minimum(ell, 48.-6*sm(Y(c['chin'])+30*c['scale'], y_lo, YS))*kn; near_r = np.full(YS.shape, np.nan)
    for i_ in range(NR):
        for j, a_h in enumerate(ph):
            q_ = (np.abs(hp_-a_h) < .20) & (np.abs(HX[:, 1]-YS[i_, j]) < 13)
            if q_.sum() > 2: near_r[i_, j] = np.percentile(hr_[q_], 4)-c.get('under', 5.)
    has = ~np.isnan(near_r); fill_ = gaussian_filter(np.where(has, near_r, 0.), (1.2, 2.6))/np.maximum(gaussian_filter(has*1., (1.2, 2.6)), 1e-6); hem = gaussian_filter(has*1., (1.2, 2.6)); rr = np.where(has, np.minimum(ell, near_r), np.where(hem > .22, np.minimum(fill_-1, 96), ell)); rr = np.minimum(rr, gaussian_filter(rr, 1.)); rr[:NS] = np.minimum(rr[:NS], ell[:NS]*.96)
    CX = np.stack([rr*sin(PH), YS, cz-rr*cos(PH)], -1).reshape(-1, 3); nc = len(CX)
    hx_, hy_ = np.where((gaussian_filter(mask*used, 4) > .97)); from scipy.ndimage import distance_transform_edt as edt_; dd_ = edt_(np.pad(mask*used > .9, 1))[1:-1, 1:-1]; lum_h = colr[:, :1024].mean(2); mid_l = np.percentile(lum_h[hx_, hy_], 60); flat_l = np.abs(gaussian_filter(lum_h, 6)-mid_l); pj = np.unravel_index(np.argmax(np.minimum(dd_, 40)-90*flat_l*(dd_ > 4)-1e3*(dd_ <= 4)), dd_.shape); pr = min(dd_[pj], 40)*.6
    tj, ti = np.meshgrid(np.linspace(-1, 1, NC), np.linspace(-1, 1, NR)); hsg = np.stack([(pj[1]+tj.ravel()*pr+.5)/2048, (pj[0]-ti.ravel()*pr+.5)/1024], 1); print('strand patch', round(float(pr))); k0c = len(X); ii = np.arange(nc).reshape(NR, NC); q = np.stack([ii[:-1, :-1], ii[:-1, 1:], ii[1:, 1:], ii[1:, :-1]], -1); rowh = np.repeat(np.arange(NR-1) >= NS-1, NC-1); q = q.reshape(-1, 4)+nc*rowh[:, None]; tc = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); CX = np.concatenate([CX, CX]); ishair = np.arange(2*nc) >= nc; hsg = np.concatenate([hsg, hsg])
    f_c = np.cross(CX[tc[:, 1]]-CX[tc[:, 0]], CX[tc[:, 2]]-CX[tc[:, 0]]); tc = tc[:, ::-1] if (f_c*(CX[tc].mean(1)-[0, 0, cz])*[1, 0, 1]).sum() < 0 else tc
    # the shared neck, in the same skin
    un, vn = np.linspace(0, 1, 17), np.linspace(0, 1, 13); U_, V_ = np.meshgrid(un, vn); N1 = (own('hero_m').G if c['sex'] == 'm' else G).neck(U_, V_).reshape(-1, 3); idx = np.arange(17*13).reshape(13, 17); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); t1 = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); N2 = N1*[-1, 1, 1]
    fnn = np.cross(N1[t1[:, 1]]-N1[t1[:, 0]], N1[t1[:, 2]]-N1[t1[:, 0]]); t1 = t1[:, ::-1] if (fnn*(N1[t1].mean(1)*[1, 0, 1])).sum() < 0 else t1
    spot = np.array([(1024+(12-x0)*PX), (y1-(c['brow']+14))*PX]); spot = np.array([1024+(sx0+sx1)/2*PX-x0*PX, (y1-(sy0+sy1)/2)*PX]); X = np.concatenate([X, CX]); uvs = np.concatenate([uvs, np.where(ishair[:, None], hsg, spot/[2048, 1024])]); tri = np.concatenate([tri, tc+k0c]); k0 = len(X); nuv = np.tile(spot/[2048, 1024], (len(N1), 1)); X = np.concatenate([X, N1, N2]); uvs = np.concatenate([uvs, nuv, nuv]); tri = np.concatenate([tri, t1+k0, t1[:, ::-1]+k0+len(N1)]); vv = V_.ravel(); aa = pi*U_.ravel(); ns = 1-.40*sm(.50, .10, vv)*sm(2.6, .4, aa)-.10*sm(.7, 1, vv); shade = np.concatenate([np.ones(k0c), np.where(ishair, .84, .76), ns, ns])
    P = np.round(X*50).astype(int); _, g = np.unique(P, axis=0, return_inverse=True); g = g.ravel(); o = np.argsort(g, kind='stable'); same = g[o][1:] == g[o][:-1]; seams = np.stack([o[:-1][same], o[1:][same]], 1)
    if c.get('fine'): hv2 = np.zeros(len(X), bool); hv2[:len(hairV)] = hairV; fs2 = uvs[:, 0] > .5; seams = seams[(hv2 & ~fs2)[seams[:, 0]] == (hv2 & ~fs2)[seams[:, 1]]]   # (hair lies on skin: the light does not run from one into the other)
    nk = len(N1)*2; tagn = np.arange(len(X)) >= k0c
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
