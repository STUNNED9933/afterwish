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
E_ = json.loads(os.environ.get('FACE', '{}')); SHORT, TAPER, EWW, EUP, EIR, MW = (E_.get(k, d) for k, d in (('short', .88), ('taper', .05), ('ew', 17.6), ('up', 9.6), ('ir', 10.2), ('mw', .94)))
TILT, NOSE, MILD, SMILE = E_.get('tilt', 2.2), E_.get('nose', .92), E_.get('mild', .5), E_.get('smile', 1.3)
# (Ko Ko, 24 Dec: "the face are too long") from the eyes down everything is drawn up by SHORT, and in towards the chin by TAPER
M0 = lambda y: np.interp(y, MO, MN); Mi0 = lambda y: np.interp(y, MN, MO); up = lambda y: np.where(y < 85.5, 85.5-(85.5-y)*SHORT, y); down = lambda y: np.where(y < 85.5, 85.5-(85.5-y)/SHORT, y)
M = lambda y: up(M0(y)); Mi = lambda y: Mi0(down(np.asarray(y, float)))
G.EX, G.EY, G.EW = 37.2, 80., EWW; G.HX, G.UP, G.LO, G.IR, G.NECK, G.EARX = 74.6, EUP, 5.8, EIR, 0., 0.; G.EYE_UP = .8; MOUTH = MW; G.TILT = TILT; G.WHITE = .66; G.BROW = E_.get('brow', (103.2, 6.5, 6.5, 2.6))
# the whole way round: hers to the ear, the shared skull behind
F180 = np.arange(181.); KH = np.interp(-Mi0(YG), [-a for a in G.KY], G.KK); KH = np.where(Mi0(YG) < -1, 11.5, KH); _, _, _, w_, zf_, zb_ = key(G.K, KH); p_ = np.radians(F180)[None]
RB = 1/np.sqrt((np.sin(p_)/w_[:, None])**2+(np.cos(p_)/(np.abs(zb_)[:, None]+ZC))**2); k_ = sm(78, 112, F180)[None]; R0 = gaussian_filter(R0, (1.2, 0)); RF = np.concatenate([R0, np.repeat(R0[:, -1:], 181-R0.shape[1], 1)], 1)*(1-k_)+RB*k_
S = np.linspace(0, 1, 121); XT = RF[:, :120]*np.sin(np.radians(np.arange(120)))[None]; FW = XT.argmax(1).astype(float); FW = np.convolve(np.pad(FW, 6, mode='edge'), np.ones(13)/13, 'valid'); WT = XT.max(1)
PT = np.stack([np.interp(S*WT[i], np.maximum.accumulate(XT[i, :int(FW[i])+1])+np.arange(int(FW[i])+1)*1e-6, np.arange(int(FW[i])+1)) for i in range(len(YG))])
def rad(f, y): return map_coordinates(RF, [np.clip(y+60, 0, len(YG)-1), np.clip(f, 0, 180)], order=1, mode='nearest')
def turn(t, y):
    s = clip(sin(t), 0, 1); f = map_coordinates(PT, [np.clip(y+60, 0, len(YG)-1), s*120], order=1, mode='nearest'); fw = np.interp(y, YG, FW); return np.where(t <= pi/2, np.minimum(f, fw), fw+(180-fw)*(t-pi/2)/(pi/2))
# below the cheek the rows run down her profile, by its length, round the edge of the jaw and in under it
Y1 = float(M0(G.rows(np.array([[.2]]), np.array([[.53999]]))[0, 0])); NS = 160; _ys = np.linspace(Y1, -44, 420); _r = np.stack([np.interp(_ys, YG, RF[:, i]) for i in range(181)])   # [turn, height]
PROF = np.zeros((181, NS, 2))
for i in range(181):
    r = _r[i]; top = np.interp(25, YG, RF[:, i]); low = (_ys < 24) & (r < .60*top); e = int(np.argmax(low)) if low.any() else len(_ys)-1; a = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r[:e+1]), np.diff(_ys[:e+1])))]); q = np.linspace(0, a[-1], NS); PROF[i] = np.stack([np.interp(q, a, r[:e+1]), np.interp(q, a, _ys[:e+1])], 1)
from scipy.ndimage import gaussian_filter1d; PROF = gaussian_filter1d(np.concatenate([PROF[:0:-1], PROF]), 2.2, axis=0)[180:]
def bare(U, V):
    """her head without lids: the point, and the turn round the axis"""
    t = G.theta(U); yo = G.rows(U, V); y = M0(yo); f = turn(t, y); r = rad(f, y); a = np.radians(f); P = np.stack([r*sin(a), y, r*cos(a)+ZC], -1)
    old, k = G.ring(U, V); h = sm(112, 132, y)[..., None]; P = P*(1-h)+np.stack([old[..., 0], M0(old[..., 1]), old[..., 2]], -1)*h
    f1 = turn(t, np.full(U.shape, Y1)+0*V); v = clip((V-.54)/.36, 0, 1); lo = [map_coordinates(PROF[..., j], [np.clip(f1, 0, 180), v*(NS-1)], order=1, mode='nearest') for j in (0, 1)]; a1 = np.radians(f1); u = sm(.90, 1, V)
    r1 = lo[0]*(1-.62*u); D = np.stack([r1*sin(a1), lo[1]+16*u*(1-.4*cos(a1)), r1*cos(a1)+ZC], -1); P = np.where((V > .54)[..., None], D, P); y = P[..., 1]; bare.at = (np.degrees(np.arctan2(np.abs(P[..., 0]), P[..., 2]-ZC)), y+0); k = sm(78, -14, y)*sm(-40, 10, P[..., 2]); k = k+E_.get('point', .3)*sm(20, -20, y)*sm(10, 50, P[..., 2]); P[..., 0] *= 1-TAPER*k; P[..., 0] *= 1-(1-NOSE)*ga(P[..., 0], 15)*ga(y-44, 22)*(P[..., 2] > 40); P[..., 2] -= E_.get('tip', .0)*np.maximum(0, P[..., 2]-88)*sm(66, 50, y)*sm(30, 42, y); P[..., 1] = up(y); return P, t
def features(P):
    """what is too fine for her model's few triangles: the parting of the lips, the wings of the nose"""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = sm(20, 50, z); x = x*MOUTH; y = y-2.6; t = clip(x/16.4, 0, 1); d = 2.0*(1-t**2.2)*ga(y-21.6+1.2*t, 3.0)+2.6*(1-clip(x/14., 0, 1)**2.1)*ga(y-13.4, 4.2)-2.6*sqrt(1-t**3)*ga(y-(18.2+1.6*t**2-.5*ga(x, 7)), 1.5)-1.0*ga(x-17.6, 3)*ga(y-19, 3.4)-1.0*ga(x, 14)*ga(y-5.0, 4)
    x = x/MOUTH; y = y+2.6; return (d+1.6*ga(x-9.4, 3.4)*ga(y-46., 4.)-.7*ga(x-15.4, 2.8)*ga(y-47, 5.5))*f
def before(P): return np.stack([P[..., 0], Mi(P[..., 1]), P[..., 2]], -1)
G.features = features
def face(U, V):
    P, t = bare(U, V); b_ = Mi(P[..., 1]); P[..., 1] += SMILE*ga(np.abs(P[..., 0])-15, 7)*ga(b_-21, 8)*(P[..., 2] > 30); d = features(before(P)); Q = P+np.stack([.30*sin(t), 0*t, .95+0*t], -1)*d[..., None]; x, y = P[..., 0], Mi(P[..., 1]); yu, yl, e, q = G.lids(np.abs(x)); f = (t < pi/2)*sm(1.22, 1.0, np.abs(e))
    eye = -2.6+4.6*(1-clip(e, -1.2, 1.2)**2)-(y-G.EY)**2/52.; ri = (V >= .381) & (V <= .4615); up = sm(.330, .374, V)*(V < .381); dn = (1-sm(.470, .515, V))*(V > .4615); L = np.where(ri, 1., up+dn)*f
    off = np.where(ri, eye+(1.9+2.4*np.maximum(0, np.abs(e)-.96))*sm(.95, 1.05, np.abs(e)), eye+1.9+1.0*(V < .381)*sm(1.10, .88, np.abs(e))); Q[..., 2] = Q[..., 2]*(1-L)+(P[..., 2]+off)*L-1.3*ga(V-.341, .008)*sm(1.2, .8, np.abs(e))*(t < pi/2); return Q
paint0 = G.face_paint
TINT = _d['ft'].astype(float)
def face_paint(U, V, P):
    """under everything, how she was painted: the turn of the cheek, the shade beside the nose and under the lip, as a tint of her own skin (faces.npz). Over it, sharp: lids, lashes, brows, lips"""
    B = before(P); o = paint0(U, V, B); x, y, z = np.abs(B[..., 0]), B[..., 1], B[..., 2]; f = sm(15, 50, z); inn = o['amounts'][1]; keep = (1-np.clip(o['amounts'][2]+inn, 0, 1))*(1-o['amounts'][0]); yu, yl, e, q = G.lids(np.abs(P[..., 0])); a = np.abs(e)
    bare(U, V); ph, yy = bare.at; T = np.stack([map_coordinates(TINT[..., k], [np.clip(yy+60, 0, 199), np.clip(ph, 0, 109)], order=1, mode='nearest') for k in range(3)], -1); T = T/T.max(-1, keepdims=True)*np.clip(T.max(-1, keepdims=True), 0, 1.1); T = T**E_.get('t', .8); c = o['rgb']; c = c*(1-keep[..., None])+c*T*np.array(E_.get('tone', (1.0, 1.0, 1.03)))*keep[..., None]
    def t(c, k, col): k = np.clip(k, 0, 1)*keep*f; return c*(1-k[..., None])+c*np.array(col)*k[..., None]
    c = t(c, .80*ga(np.maximum(0, y-yu), 4.6)*sm(1.45, .75, a)*(y > yu-1), (.50, .32, .31)); c = t(c, .55*sm(.2, 1.15, e)*sm(1.85, 1.2, e)*ga(y-yu+.5, 5.5), (.45, .30, .30)); c = t(c, .42*ga(np.maximum(0, yl-y), 3.6)*sm(1.3, .6, a)*(y < yl+1), (.72, .50, .47)); c = t(c, .35*ga(x-39, 13)*ga(y-51, 9), (1.05, .82, .80))
    return dict(o, rgb=c)
G.face, G.face_paint = face, face_paint
keys0 = G.keys_for
def keys_for(X, tag):
    ear = tag == 2; O = np.where(ear[:, None], X, before(X)); K = keys0(O, tag); return {n: (d if n == 'ears' else np.stack([d[:, 0], np.where(ear, d[:, 1], M(O[:, 1]+d[:, 1])-M(O[:, 1])), d[:, 2]], 1)) for n, d in K.items()}
G.keys_for = keys_for
_l = G.lashes
def build(W=1024, draft=None):
    r = G.build(W, draft); r['source'] = 'hero_face.py'; r['eye'] = [G.EX-.5, float(M(G.EY+G.EYE_UP))+32, G.IR]; return r
