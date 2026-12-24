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
HEADS = {
 'mage_p': dict(sex='f', mid=-18.5, chin=27, mouth=57, nose=80, eye=(39.5, 118.5, 16.0, 7.6, 7.2, 8.6), brow=140, top=182, lips=(15.5, 58.5), scale=.95, drop=-34, back=0, hair='cool', tail=-78, hairlow=-330, skin=(20, 40, 95, 110), cut=62),
 'spec_windrunner_p': dict(sex='m', mid=-13.5, chin=41, mouth=80, nose=101, eye=(37.5, 145, 14.0, 5.4, 5.4, 7.0), brow=161, top=205, lips=(20.5, 80.5), scale=1.0, drop=-50, back=0, hair='dark', hairlow=20, skin=(8, 25, 105, 125), cut=78),
}
FACE, PX = 1024, 5.6      # the face's own sheet, and its pixels a millimetre (seen from the front)
def lin(c): return (np.asarray(c, float)/255)**2.2
def build(n, W=2048):
    c = HEADS[n]; V, F, UV, im = get(n, 1, .1); V = V-[c['mid'], 0, 0]; T = V[F]; m = T.mean(1); col = np.mean([im[np.clip((q[:, 1]*1023).astype(int), 0, 1023), np.clip((q[:, 0]*1023).astype(int), 0, 1023)] for q in (UV.mean(1), UV[:, 0]*.6+UV[:, 1]*.2+UV[:, 2]*.2, UV[:, 1]*.6+UV[:, 0]*.2+UV[:, 2]*.2, UV[:, 2]*.6+UV[:, 1]*.2+UV[:, 0]*.2)], 0)/255
    r_, g_, b_ = col.T; L = col@[.3, .59, .11]; sat = (r_-b_)/np.maximum(.05, r_); x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]
    if c['hair'] == 'cool': sk = (r_-b_ > .035) & (L > .34) & (sat > .06); hr = (sat < .06) & (sat > -.16) & (L > .40)
    else: sk = (sat > .20) & (L > .20); hr = ~sk & np.where(y > c['cut']+6, True, (L < .42) & (y > c['chin']-6))
    tie = (c['hair'] == 'cool') & (z < -40) & (y > c['mouth']) & (np.hypot(x, z+60) < 95); hr |= tie & ~sk; tail = (z < c.get('tail', -999)) & (x < 150); hr &= (y > c['chin']-10) | tail   # the band that ties a tail; how far down hair may hang
    fn = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True)+1e-9; x, y, z = np.abs(m[:, 0]), m[:, 1], m[:, 2]; rad = np.hypot(m[:, 0], m[:, 2]+12)
    face = (x < 66) & (y > c['chin']-6) & (z > 18) & (y < c['top']+20)
    neck = sk & (y < c['cut']) & (rad < 58) & (z < 34+.9*np.maximum(0, y-c['chin'])) & (fn[:, 1] > -.75); low = y < c['chin']-8
    keep = ((sk & ~neck & ~low) | (face & ~neck & ~low) | (hr & (y > c.get('hairlow', c['chin']-40)))) & ~((y < c['cut']) & ~sk & (z > -45) & (x < 100) & ~face & ~(hr & (c['hair'] == 'dark') & (y > c['chin']-2)))
    # loose crumbs left by the cut
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    K = F[keep]; e = np.concatenate([K[:, [0, 1]], K[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),)*2), directed=False); cnt = np.bincount(lab[K[:, 0]], minlength=lab.max()+1); big = cnt[lab[K[:, 0]]] > 60; F, UV, m, sk, fn = K[big], UV[keep][big], m[keep][big], sk[keep][big], fn[keep][big]
    # the face gets a sheet of its own, as seen from the front, so eyes and lips can be drawn sharp
    fr = (np.abs(m[:, 0]) < 74) & (m[:, 1] < c['top']+14) & (m[:, 1] > c['chin']-14) & (m[:, 2] > 8) & (fn[:, 2] > .12); fr &= sk | ((np.abs(np.abs(m[:, 0])-c['eye'][0]) < 24) & (np.abs(m[:, 1]-c['eye'][1]) < 26) & (m[:, 2] > 40) & (m[:, 2] < 112))
    x0, y1 = -FACE/2/PX, c['top']+16; C, Z, _ = raster(V, F[fr], UV[fr], im, x0, x0+FACE/PX, y1-FACE/PX, y1, PX); C = C[:FACE, :FACE]; ok = (Z > -1e8)[:FACE, :FACE]; i = distance_transform_edt(~ok, return_distances=False, return_indices=True); C = C[i[0], i[1]]
    gx, gy = np.meshgrid(x0+(np.arange(FACE)+.5)/PX, y1-(np.arange(FACE)+.5)/PX); ax = np.abs(gx)
    sx0, sx1, sy0, sy1 = c['skin']; ref = np.median(lin(C[(ax > sx0) & (ax < sx1) & (gy > sy0) & (gy < sy1) & ok]), 0); print(n, 'skin', (ref**(1/2.2)*255).round(), 'triangles', len(F), 'front', fr.sum())
    def split(rgb, facey=None):
        """paint -> (tint, how much of it is hair)"""
        q = rgb/255.; Lq = q@[.3, .59, .11]; rb = q[..., 0]-q[..., 2]
        st = rb/np.maximum(.05, q[..., 0]); h = sm(.085, .045, st)*sm(.30, .42, Lq) if c['hair'] == 'cool' else sm(.25, .17, st)*sm(.70, .58, Lq)
        if facey is not None: h = h*facey
        h = gaussian_filter(h, 1.); return h
    ex, ey, ew, eu, ed, ir = c['eye']; e = (ax-ex)/ew; s = clip(np.abs(e), 0, 1)
    open_u = ey+eu*(1-s**2.2)**.85+1.2*clip(e, -1, 1.4); open_l = ey-ed*(1-s**2.4)**.9+1.2*clip(e, -1, 1.4); inside = sm(-.35, .35, open_u-gy)*sm(-.35, .35, gy-open_l)*(np.abs(e) < 1)
    around = (np.abs(e) < 1.7) & (gy > ey-ed-9) & (gy < c['brow']-7)
    hF = split(C, facey=1-ga(np.maximum(0, np.abs(gx)-52), .1)*(gy < c['top']-26)*(np.abs(gx) < 56)*1.); hF = np.where(around, 0, hF); brow = (np.abs(gy-c['brow']) < 13) & (ax < 66) & ~around
    tint = lin(C)/ref
    if 'lips' in c:   # her painted mouth is a few blurred dots: the skin is drawn across it and the lips are painted again
        lw, ly = c['lips']; gone = sm(1.25, .95, np.hypot(gx/(27 if c['sex'] == 'f' else 34), (gy-ly+1)/(13.5 if c['sex'] == 'f' else 12))); hole = (1-(gone > .02))[..., None]*1.; a_, b_2 = tint*hole, hole
        soft = sum(gaussian_filter(a_, (q, q, 0))/np.maximum(gaussian_filter(b_2, (q, q, 0)), 1e-6)*w for q, w in ((26, .5), (44, .5))); tint = tint*(1-gone[..., None])+soft*gone[..., None]
        t = clip(ax/lw, 0, 1); up_ = ly+5.0-4.4*t**1.7-1.5*ga(ax, 3.2)+.6*ga(ax-5.5, 3.6); dn_ = ly-6.6*sqrt(1-clip(ax/(lw-1.3), 0, 1)**2.2); md = ly+.3+1.5*t**2-.6*ga(ax, 5); lp = sm(up_+.7, up_-.7, gy)*sm(dn_-1, dn_+1, gy)*(ax < lw+.5)
        k = ((.78 if c['sex'] == 'f' else .62)*lp)[..., None]; tint = tint*(1-k)+tint*np.array([.86, .42, .44] if c['sex'] == 'f' else [.80, .50, .46])*k; tint = tint*(1+.22*lp*ga(gy-(ly-3.0), 1.5)*ga(ax-3, 6)-.10*lp*(gy > md))[..., None]; k = (.80*ga(gy-md, .75)*sm(lw+1.6, lw-2.5, ax))[..., None]; tint = tint*(1-k)+np.array([.26, .09, .09])*k; tint = tint*(1-.16*ga(gy-(ly-9.6), 2.2)*ga(ax, 8))[..., None]
    # the socket: the painted lashes stay, the painted eye goes; the line of the lid is drawn again, sharp
    lid = ga(np.maximum(0, gy-open_u), 1.5+1.0*sm(-.2, 1, e))*(gy > open_u-.9)*sm(-1.02, -.6, e)*sm(1.24, 1.0, e); wing = ga(gy-(ey+1.6+eu*.10+.42*(ax-ex-ew*.86)), 1.0*sm(1.55, 1.0, e)+.05)*(e > .82)*(e < 1.5)*(c['sex'] == 'f'); lowl = .55*ga(np.maximum(0, open_l-gy), .8)*(gy < open_l+.5)*sm(-.8, .3, e)*sm(1.1, .9, e); dk = clip(np.maximum(np.maximum(lid, wing), lowl)*1.1, 0, 1)
    near = (np.abs(e) < 1.12) & (gy < open_u+3) & (gy > open_l-3); out = around & ~near; flat = np.where((inside > .01)[..., None], np.array([.80, .70, .66]), tint)
    white = np.stack([.60+0*gx, .575+0*gx, .57+0*gx], -1)*(1-.80*ga(np.minimum(0, gy-open_u), 4.2)-.25*sm(.4, 1, np.abs(e)))[..., None]
    tint = flat*(1-inside[..., None])+white*inside[..., None]; tint = tint*(1-dk[..., None])+np.array([.055, .034, .034])*dk[..., None]
    plain = np.maximum(inside, dk)
    # hair: light and dark about its own middle
    A = np.asarray(im, float); mask = split(A); hv = hr if False else None; Lh = lin(A)@[.3, .59, .11]; hp = mask > .5
    uvh = UV[~fr]; from PIL import ImageDraw as ID; M_ = Image.new('L', (1024, 1024)); dr = ID.Draw(M_); [dr.polygon([tuple(p*1024) for p in t], fill=255, outline=255) for t in uvh]; used = gaussian_filter((np.asarray(M_) > 0).astype(float), 2) > .02
    hmid = np.percentile(Lh[hp & used], 55); print('hair mid', round(float(hmid), 3))
    def hairtone(rgb): q = lin(rgb)@[.3, .59, .11]/hmid; return np.clip(.62*q**(.80 if c['hair'] == 'cool' else .72), .02, 1.0)
    ta = lin(A)/ref; ta = ta*(1-mask[..., None])+hairtone(A)[..., None]*mask[..., None]; ta = np.where(used[..., None], ta, .3); hm = np.maximum(hF, brow*sm(.62, .36, (lin(C)/ref)@[.3, .59, .11])*.9)*(1-plain); tf = tint*(1-hm[..., None])+np.where((hF > .3)[..., None], hairtone(C)[..., None], np.clip(tint@[.3, .59, .11], 0, .5)[..., None])*hm[..., None]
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
    r = pack_part(md, None, None, keys, q=(90, 88), rgb=np.stack([shade**.75, shade, shade**1.05], 1)); r['source'] = n+'.glb'; r['own'] = 1; r['eye'] = [ex*c['scale'], float(Y(ey))+32, ir*c['scale'], 1]; return r
