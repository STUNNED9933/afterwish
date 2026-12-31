# (2.110.0) The two pictures for her plants (icons elder, call_spirit), from the painting they were modelled on (tools/models/concepts/grove_*.jpg), laid on the grove's own dark green and brushed as her other icons are.
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import uniform_filter as U, gaussian_filter as G, binary_fill_holes, label
def kuwahara(a, r):  # flat strokes: each point takes the calmest of the four squares it is a corner of
    a = a.astype(float); L = a.mean(2); s = 2 * r + 1; best = None; o = None
    for dy, dx in ((-r, -r), (-r, r), (r, -r), (r, r)):
        m = np.dstack([np.roll(U(a[..., c], s), (dy, dx), (0, 1)) for c in range(3)]); v = np.roll(U(L * L, s) - U(L, s) ** 2, (dy, dx), (0, 1))
        if best is None: best, o = v.copy(), m
        else: k = v < best; best[k] = v[k]; o[k] = m[k]
    return o
def make(src, box, out, glow, flip=False):
    im = Image.open(f'tools/models/concepts/{src}.jpg').convert('RGB').crop(box).resize((560, 560), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.asarray(im).astype(float); bg = np.array([196, 195, 195.]); d = np.abs(a - bg).max(2); al = np.clip((d - 16) / 26, 0, 1); al = np.clip(G(al, 0.8) * 1.1, 0, 1)[..., None]
    R = np.random.default_rng(7); n = sum(G(R.standard_normal((560, 560)), s) * s for s in (6, 14, 40)); n /= n.std(); y, x = np.mgrid[0:560, 0:560] / 560
    base = np.array([24, 38, 32.]) + n[..., None] * np.array([7, 12, 9]) ; g = np.exp(-(((x - glow[0]) ** 2 + (y - glow[1]) ** 2) / 0.09))[..., None]; base = base + g * np.array([54, 108, 30.])
    o = base * (1 - al) + (a * np.array([1.0, 1.08, 0.82]) * 1.06) * al; o = kuwahara(o, 3); o = np.clip((o - 128) * 1.12 + 124, 0, 255); Image.fromarray(o.astype(np.uint8)).resize((280, 280), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 70, 2)).save(out, quality=88)
make('grove_elder', (232, 30, 752, 550), 'assets/icons/elder.webp', (0.5, 0.45))
make('grove_spitter', (205, 20, 805, 620), 'assets/icons/call_spirit.webp', (0.35, 0.35), True)
