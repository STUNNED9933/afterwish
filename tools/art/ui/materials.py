# (2.109.0) What the game's windows are made of: leather, planks, stone, paper, velvet and linen, each in its own dark colour (src/style.css, the end).
# Made here from noise, all our own; every tile meets itself at its edges.  python3 tools/art/ui/materials.py
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as G
OUT = 'assets/art/ui/'; N = 640; R = np.random.default_rng(2109)
Y, X = np.mgrid[0:N, 0:N]
def noise(beta=2.0, ax=1.0, ay=1.0, lo=0, seed=None):  # noise that repeats: ax, ay stretch it along x and y
    r = np.random.default_rng(seed) if seed else R; f = np.fft.fft2(r.standard_normal((N, N))); fy = np.fft.fftfreq(N)[:, None] * N * ay; fx = np.fft.fftfreq(N)[None] * N * ax
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1; a = k ** (-beta / 1.0); a[k < lo] = 0; a[0, 0] = 0; z = np.fft.ifft2(f * a).real; return z / z.std()
def cells(n, seed):
    p = np.random.default_rng(seed).random((n, 2)) * N; d, i = cKDTree(p, boxsize=N).query(np.stack([Y.ravel(), X.ravel()], 1).astype(float) % N, k=2); return (d[:, 1] - d[:, 0]).reshape(N, N), i[:, 0].reshape(N, N)
def light(h, k=1.0):  # a height, lit from the top left: lighter and darker than the colour under it
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); return -(gx + gy * 1.3) * k
def save(name, v, rgb, most=0.6, q=56):  # v: below 0 darker, above 0 lighter
    v = np.clip(v, -most, most)[..., None]; c = np.array(rgb, float); im = np.where(v > 0, c + (np.array([255, 236, 205]) - c) * v, c * (1 + v)); Image.fromarray(im.clip(0, 255).astype(np.uint8)).save(OUT + name + '.webp', quality=q, method=6)
wrap = lambda z, s: G(z, s, mode='wrap')
# leather: small creased cells, bigger folds, worn patches
e, _ = cells(5200, 3); h = np.minimum(e, 4.5) / 4.5; h = wrap(h, 0.7); e2, _ = cells(420, 4); fold = np.minimum(e2 + noise(1.6) * 2.2, 9) / 9
save('leather', light(h, 0.1) + (h - 0.8) * 0.12 + light(wrap(fold, 1.8), 0.34) + noise(2.0) * 0.03, (44, 29, 20))
# planks: five boards, each with its own tone, grain and end joints
v = np.zeros((N, N)); H = N // 5; grain = noise(1.05, 16, 1.0); big = noise(1.9, 5, 1.0)
for b in range(5):
    y0 = b * H; row = slice(y0, y0 + H); s = R.integers(0, N); g = np.roll(grain, s, 1)[row]; w = np.roll(big, s, 1)[row]; yy = np.arange(H)[:, None]
    ring = np.sin((yy * 0.22 + w * 2.6 + R.random() * 9)) * 0.045; v[row] = g * 0.075 + ring + R.uniform(-0.09, 0.05)
    v[y0:y0 + 2] = -0.55; v[y0 + 2:y0 + 4] += 0.12; v[y0 + H - 3:y0 + H] -= 0.14
    jx = int(R.integers(60, N - 60)); v[y0:y0 + H, jx:jx + 2] = -0.45; v[y0:y0 + H, jx + 2:jx + 3] += 0.1
    for nx in (jx - 12, jx + 14):
        for ny in (y0 + 22, y0 + H - 22): d = np.hypot(X - nx, Y - ny); v = np.where(d < 3.2, -0.5, v); v = np.where((d >= 2) & (d < 3.4) & (Y < ny) & (X < nx), 0.28, v)
save('planks', v * 0.85, (46, 31, 21))
# stone: worn slabs with chipped edges
e, i = cells(16, 11); e = e + noise(1.7) * 2.6; tone = np.random.default_rng(5).uniform(-0.08, 0.06, 16)[i]; h = np.clip(e / 7, 0, 1); r = noise(1.5)
save('stone', tone + light(wrap(h, 2.2), 0.26) + np.clip(1 - h * 4, 0, 1) * -0.2 + light(wrap(r, 0.8), 0.11) + r * 0.03, (37, 38, 41))
# paper: fibres and old stains
f = noise(0.9, 0.5, 1.0); st = noise(2.3); ring = np.clip(1 - np.abs(st - 0.7) * 9, 0, 1)
save('paper', f * 0.035 + st * 0.05 - ring * 0.07 + (noise(0.4) > 2.9) * -0.14, (52, 41, 29))
# velvet: an ornament of our own, pressed into the pile (a leaf cross that repeats every 160)
P = 160; u = ((X + (Y // P % 2) * 80) % P - 80) / 80; w = (Y % P - 80) / 80; r = np.hypot(u, w); t = np.arctan2(w, u)
petal = np.abs(np.cos(2 * t)) ** 0.7 * 0.62; m = 1 / (1 + np.exp((r - petal) * 34)); m2 = 1 / (1 + np.exp((np.abs(r - 0.78) - 0.018) * 90)); core = 1 / (1 + np.exp((r - 0.11) * 60)); vein = np.exp(-((np.sin(2 * t)) ** 2) * 60) * (r < 0.5)
o = np.clip(m - core * 1.4 - vein * 0.6 + m2 * 0.7, -0.4, 1)
save('velvet', wrap(o, 0.8) * 0.085 + noise(0.3, 1, 0.3) * 0.022 + noise(2.2) * 0.02, (54, 20, 29))
# linen: threads over and under
a = (np.sin(X * 2 * np.pi / 4) * (Y // 2 % 2 * 2 - 1)) * 0.05; save('linen', a + noise(1.0, 1, 0.06) * 0.03 + noise(1.0, 0.06, 1) * 0.03 + noise(2.2) * 0.03, (47, 41, 29))
# ---- the painted heads: a strip of one of the game's own paintings, dimmed for the words on it, melting into the window below
def head(name, src, box, dim=0.47):  # box: left, top, right, bottom as shares of the painting
    im = Image.open(f'assets/art/{src}.webp').convert('RGB'); w, h = im.size; im = im.crop([int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)]); im = im.resize((1280, round(1280 * im.size[1] / im.size[0])), Image.LANCZOS)
    a = np.asarray(im).astype(float) * dim; hh = a.shape[0]; y = np.linspace(0, 1, hh)[:, None]; al = np.clip((1 - y) / 0.9, 0, 1) ** 1.35 * np.ones((1, 1280)); o = np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8); Image.fromarray(o).save(OUT + 'head_' + name + '.webp', quality=62, alpha_quality=60, method=6)
HEADS = {
    'market': ('land_sunmere_hr', (0.0, 0.28, 1.0, 0.88)), 'forge': ('npc_bram', (0.0, 0.1, 1.0, 0.74)), 'stars': ('land_starwell', (0.0, 0.0, 1.0, 0.6)), 'sky': ('land_palekeep', (0.0, 0.05, 1.0, 0.65)), 'wood': ('land_greenwood_hr', (0.0, 0.08, 1.0, 0.68)),
    'library': ('land_archive', (0.0, 0.1, 1.0, 0.7)), 'road': ('npc_merchant', (0.0, 0.06, 1.0, 0.66)), 'camp': ('land_wishkeep', (0.0, 0.3, 1.0, 0.9)), 'lanterns': ('land_haven_frost_hr', (0.0, 0.05, 1.0, 0.65)), 'map': ('npc_sorrel', (0.0, 0.3, 1.0, 0.9)),
    'moon': ('land_hollow', (0.0, 0.0, 1.0, 0.6)), 'peaks': ('land_frost', (0.0, 0.05, 1.0, 0.65)), 'ledgers': ('land_answers', (0.0, 0.2, 1.0, 0.8)), 'hills': ('land_brightwater', (0.0, 0.1, 1.0, 0.7)), 'fire': ('heroes_four', (0.0, 0.2, 1.0, 0.8)), 'dusk': ('dark_tear', (0.0, 0.1, 1.0, 0.7)),
}
for n, (s, b) in HEADS.items(): head(n, s, b)
