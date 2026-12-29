# (2.87.0) Three keys' pictures for the archers' new skills, from paintings the game has: python3 tools/art/archericons.py [elder.png]
#   four_winds   the running archer (pv_windrunner_p1), four times over, each fainter behind the last      slipstream   the arrow of wind, along its road of air
#   elder        the old tree himself, from his own model (a render with a clear ground), painted over with a brush filter onto the grove's green
import os, sys
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageEnhance, ImageChops
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'icons') + os.sep
get = lambda n: Image.open(D + n + '.webp').convert('RGB'); save = lambda im, n: im.save(D + n + '.webp', quality=90, method=6)
def kuwahara(im, r=3):
    a = np.asarray(im).astype(np.float32); g = a.mean(2); P = np.pad(a, ((r, r), (r, r), (0, 0)), 'edge'); G = np.pad(g, r, 'edge'); best = None; out = a.copy()
    for oy in (0, r):
        for ox in (0, r):
            m = np.zeros_like(a); s = np.zeros_like(g); q = np.zeros_like(g); n = (r + 1) ** 2
            for y in range(r + 1):
                for x in range(r + 1): c = P[oy + y:oy + y + a.shape[0], ox + x:ox + x + a.shape[1]]; k = G[oy + y:oy + y + a.shape[0], ox + x:ox + x + a.shape[1]]; m += c; s += k; q += k * k
            v = q / n - (s / n) ** 2; m /= n; w = v < best if best is not None else np.ones_like(v, bool); best = np.where(w, v, best) if best is not None else v; out[w] = m[w]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))
run = ImageOps.mirror(get('pv_windrunner_p1')); n = run.width; W = get('gale_hop').filter(ImageFilter.GaussianBlur(n * 0.02)); base = ImageEnhance.Brightness(ImageOps.mirror(W)).enhance(0.62)
def ghost(k, dx, dy, a):
    global base
    s = int(n * k); g = run.resize((s, s), Image.LANCZOS); L = np.asarray(g.convert('L')).astype(np.float32) / 255; yy, xx = np.mgrid[0:s, 0:s] / s; d = np.hypot(xx - 0.5, yy - 0.5); m = np.clip((0.5 - d) / 0.16, 0, 1) * a; M = Image.new('L', (n, n)); M.paste(Image.fromarray((m * 255).astype(np.uint8)), (int(dx * n), int(dy * n))); C = Image.new('RGB', (n, n)); C.paste(g, (int(dx * n), int(dy * n))); base = Image.composite(C, base, M)
for k, dx, dy, a in ((0.42, 0.56, 0.02, 0.6), (0.5, 0.38, 0.1, 0.72), (0.6, 0.2, 0.2, 0.86), (0.78, -0.06, 0.24, 1.0)): ghost(k, dx, dy, a)
save(ImageEnhance.Contrast(base).enhance(1.12), 'four_winds')
a = get('gale_arrow'); road = get('gale_hop').transpose(Image.ROTATE_90); m = np.asarray(a.convert('L')).astype(np.float32) / 255; m = np.clip((m - 0.28) / 0.3, 0, 1); M = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)); road = ImageOps.mirror(get('gale_crossing')); save(ImageEnhance.Contrast(Image.composite(ImageEnhance.Brightness(ImageOps.mirror(a)).enhance(1.15), ImageEnhance.Brightness(road).enhance(0.8), ImageOps.mirror(M))).enhance(1.05), 'slipstream')
if len(sys.argv) > 1:
    e = Image.open(sys.argv[1]).convert('RGBA'); e = e.crop(e.getbbox()); k = n * 1.3 / max(e.size); e = e.resize((int(e.width * k), int(e.height * k)), Image.LANCZOS); bg = ImageEnhance.Brightness(get('root_stride')).enhance(0.8); L = Image.new('RGBA', (n, n)); L.paste(e, (int((n - e.width) * 0.5), int(n * 0.1)))
    halo = L.split()[3].filter(ImageFilter.GaussianBlur(n * 0.035)); bg = Image.composite(Image.new('RGB', (n, n), (190, 255, 90)), bg, halo.point(lambda v: int(v * 0.55))); bg.paste(L.convert('RGB'), (0, 0), L.split()[3]); save(ImageEnhance.Contrast(ImageEnhance.Color(kuwahara(bg, 1)).enhance(1.15)).enhance(1.12), 'elder')
