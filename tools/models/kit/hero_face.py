"""(24 Dec) The woman's head on real bones. The shape (cheekbones, jaw, chin, nose, profile) is that of the game's own scholar, `keep_mage_f.glb`,
taken as a radius round the head's axis, mirrored and filled in under her hood (faces.npz); the lids, lashes, ears, neck, sliders, expressions and
paint are those of hero_head.py, laid on it. Old heights are hero_head's own; M carries them to where the features sit on her."""
from hero import *
import importlib.util, sys as _s
from scipy.ndimage import map_coordinates, gaussian_filter
def own(name):
    sp = importlib.util.spec_from_file_location(name+'_face', os.path.join(os.path.dirname(os.path.abspath(__file__)), name+'.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
G = own('hero_head'); _d = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'faces.npz')); R0, ZC = _d['f'].astype(float), float(_d['fz']); YG = np.arange(len(R0))-60.
# heights: chin, mouth, nose, cheek, eye, brow, hairline, crown; ours before, hers
MO = [-60, -11.5, 4, 20.8, 42, 47.5, 60, 80, 92, 105, 120, 140, 230]; MN = [-72, -24, -6.5, 11.5, 36.5, 44, 62.5, 85.5, 97, 103.5, 119, 140, 230]
M = lambda y: np.interp(y, MO, MN); Mi = lambda y: np.interp(y, MN, MO)
G.EX, G.EY, G.EW = 36.4, 80., 18.6; G.HX, G.UP, G.LO, G.IR, G.NECK, G.EARX = 74.6, 9.0, 5.2, 10.0, 0., 0.; G.EYE_UP = .8; MOUTH = .84
# the whole way round: hers to the ear, the shared skull behind
F180 = np.arange(181.); KH = np.interp(-Mi(YG), [-a for a in G.KY], G.KK); KH = np.where(Mi(YG) < -1, 11.5, KH); _, _, _, w_, zf_, zb_ = key(G.K, KH); p_ = np.radians(F180)[None]
RB = 1/np.sqrt((np.sin(p_)/w_[:, None])**2+(np.cos(p_)/(np.abs(zb_)[:, None]+ZC))**2); k_ = sm(78, 112, F180)[None]; R0 = gaussian_filter(R0, (1.2, 0)); RF = np.concatenate([R0, np.repeat(R0[:, -1:], 181-R0.shape[1], 1)], 1)*(1-k_)+RB*k_
S = np.linspace(0, 1, 121); XT = RF[:, :120]*np.sin(np.radians(np.arange(120)))[None]; FW = XT.argmax(1).astype(float); FW = np.convolve(np.pad(FW, 6, mode='edge'), np.ones(13)/13, 'valid'); WT = XT.max(1)
PT = np.stack([np.interp(S*WT[i], np.maximum.accumulate(XT[i, :int(FW[i])+1])+np.arange(int(FW[i])+1)*1e-6, np.arange(int(FW[i])+1)) for i in range(len(YG))])
def rad(f, y): return map_coordinates(RF, [np.clip(y+60, 0, len(YG)-1), np.clip(f, 0, 180)], order=1, mode='nearest')
def turn(t, y):
    s = clip(sin(t), 0, 1); f = map_coordinates(PT, [np.clip(y+60, 0, len(YG)-1), s*120], order=1, mode='nearest'); fw = np.interp(y, YG, FW); return np.where(t <= pi/2, np.minimum(f, fw), fw+(180-fw)*(t-pi/2)/(pi/2))
# below the cheek the rows run down her profile, by its length, round the edge of the jaw and in under it
Y1 = float(M(G.rows(np.array([[.2]]), np.array([[.53999]]))[0, 0])); NS = 160; _ys = np.linspace(Y1, -44, 420); _r = np.stack([np.interp(_ys, YG, RF[:, i]) for i in range(181)])   # [turn, height]
PROF = np.zeros((181, NS, 2))
for i in range(181):
    r = _r[i]; top = np.interp(25, YG, RF[:, i]); low = (_ys < 24) & (r < .60*top); e = int(np.argmax(low)) if low.any() else len(_ys)-1; a = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r[:e+1]), np.diff(_ys[:e+1])))]); q = np.linspace(0, a[-1], NS); PROF[i] = np.stack([np.interp(q, a, r[:e+1]), np.interp(q, a, _ys[:e+1])], 1)
from scipy.ndimage import gaussian_filter1d; PROF = gaussian_filter1d(np.concatenate([PROF[:0:-1], PROF]), 2.2, axis=0)[180:]
def bare(U, V):
    """her head without lids: the point, and the turn round the axis"""
    t = G.theta(U); yo = G.rows(U, V); y = M(yo); f = turn(t, y); r = rad(f, y); a = np.radians(f); P = np.stack([r*sin(a), y, r*cos(a)+ZC], -1)
    old, k = G.ring(U, V); h = sm(112, 132, y)[..., None]; P = P*(1-h)+np.stack([old[..., 0], M(old[..., 1]), old[..., 2]], -1)*h
    f1 = turn(t, np.full(U.shape, Y1)+0*V); v = clip((V-.54)/.36, 0, 1); lo = [map_coordinates(PROF[..., j], [np.clip(f1, 0, 180), v*(NS-1)], order=1, mode='nearest') for j in (0, 1)]; a1 = np.radians(f1); u = sm(.90, 1, V)
    r1 = lo[0]*(1-.62*u); D = np.stack([r1*sin(a1), lo[1]+16*u*(1-.4*cos(a1)), r1*cos(a1)+ZC], -1); return np.where((V > .54)[..., None], D, P), t
def features(P):
    """what is too fine for her model's few triangles: the parting of the lips, the wings of the nose"""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = sm(20, 50, z); x = x*MOUTH; y = y-2.6; t = clip(x/16.4, 0, 1); d = 2.0*(1-t**2.2)*ga(y-21.6+1.2*t, 3.0)+2.6*(1-clip(x/14., 0, 1)**2.1)*ga(y-13.4, 4.2)-2.6*sqrt(1-t**3)*ga(y-(18.2+1.6*t**2-.5*ga(x, 7)), 1.5)-1.0*ga(x-17.6, 3)*ga(y-19, 3.4)-1.0*ga(x, 14)*ga(y-5.0, 4)
    x = x/MOUTH; y = y+2.6; return (d+1.6*ga(x-9.4, 3.4)*ga(y-46., 4.)-.7*ga(x-15.4, 2.8)*ga(y-47, 5.5))*f
def before(P): return np.stack([P[..., 0], Mi(P[..., 1]), P[..., 2]], -1)
G.features = features
def face(U, V):
    P, t = bare(U, V); d = features(before(P)); Q = P+np.stack([.30*sin(t), 0*t, .95+0*t], -1)*d[..., None]; x, y = P[..., 0], Mi(P[..., 1]); yu, yl, e, q = G.lids(np.abs(x)); f = (t < pi/2)*sm(1.22, 1.0, np.abs(e))
    eye = -2.6+4.6*(1-clip(e, -1.2, 1.2)**2)-(y-G.EY)**2/52.; ri = (V >= .381) & (V <= .4615); up = sm(.330, .374, V)*(V < .381); dn = (1-sm(.470, .515, V))*(V > .4615); L = np.where(ri, 1., up+dn)*f
    off = np.where(ri, eye+(1.9+2.4*np.maximum(0, np.abs(e)-.96))*sm(.95, 1.05, np.abs(e)), eye+1.9+1.0*(V < .381)*sm(1.10, .88, np.abs(e))); Q[..., 2] = Q[..., 2]*(1-L)+(P[..., 2]+off)*L-1.3*ga(V-.341, .008)*sm(1.2, .8, np.abs(e))*(t < pi/2); return Q
paint0 = G.face_paint
def face_paint(U, V, P):
    """the shared paint, and over it what a painter would put there: shade in the sockets and beside the nose, under the lip and the cheekbone; warmth where blood is near"""
    B = before(P); o = paint0(U, V, B); c = o['rgb']; x, y, z = np.abs(B[..., 0]), B[..., 1], B[..., 2]; f = sm(15, 50, z); inn = o['amounts'][1]; keep = (1-np.clip(o['amounts'][2]+inn, 0, 1))*(1-o['amounts'][0]); yu, yl, e, q = G.lids(np.abs(P[..., 0]))
    def t(c, k, col): k = np.clip(k, 0, 1)*keep*f; return c*(1-k[..., None])+c*np.array(col)*k[..., None]
    a = np.abs(e); c = t(c, .62*ga(np.maximum(0, y-yu), 5.5)*sm(1.5, .8, a)*(y > yu-1), (.74, .56, .56)); c = t(c, .34*ga(np.maximum(0, yl-y), 5)*sm(1.35, .7, a)*(y < yl+1), (.86, .68, .68)); c = t(c, .40*sm(.35, 1.25, e)*sm(1.9, 1.25, e)*ga(y-yu+1, 6), (.66, .50, .53))
    c = t(c, .34*ga(x-15, 5)*ga(y-84, 13), (.84, .70, .67)); c = t(c, .20*ga(x-11.5, 3.4)*ga(y-62, 16), (.90, .78, .74)); c = t(c, .42*ga(x, 9)*ga(y-40.5, 2.6), (.72, .54, .50)); c = t(c, .30*ga(x, 13)*ga(y-5.4, 2.6), (.80, .66, .62)); c = t(c, .30*ga(x, 4)*ga(y-31, 5), (.90, .78, .75))
    c = t(c, .50*ga(x-39, 14)*ga(y-51, 9), (1.05, .80, .78)); c = t(c, .26*ga(x-58, 13)*ga(y-34+.35*(x-58), 15), (.84, .70, .66)); c = c*(1+.10*keep*f*(ga(x, 5)*ga(y-62, 22)+.8*ga(x-30, 11)*ga(y-60, 7)+.7*ga(x, 9)*ga(y+1, 6)+.6*ga(x, 26)*ga(y-120, 12)))[..., None]
    return dict(o, rgb=c)
G.face, G.face_paint = face, face_paint
keys0 = G.keys_for
def keys_for(X, tag):
    ear = tag == 2; O = np.where(ear[:, None], X, before(X)); K = keys0(O, tag); return {n: (d if n == 'ears' else np.stack([d[:, 0], np.where(ear, d[:, 1], M(O[:, 1]+d[:, 1])-M(O[:, 1])), d[:, 2]], 1)) for n, d in K.items()}
G.keys_for = keys_for
_l = G.lashes
def build(W=1024, draft=None):
    r = G.build(W, draft); r['source'] = 'hero_face.py'; r['eye'] = [G.EX-.5, float(M(G.EY+G.EYE_UP))+32, G.IR]; return r
