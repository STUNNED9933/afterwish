# (2.88.0) The Pyromancer's new keys' pictures, from paintings the game has: python3 tools/art/embericons.py [volcano.png]
#   firebrand 1 to 3  the Mage's firebolts, on her red ground     fire_whirl  the eye of the storm, on fire      fire_torrent  the open hand, on her red ground
#   living_flame      the running figure, on fire                 blast_jump  her boots, thrown up by a burst    volcano       the mountain itself (a picture of the model), painted over
import os, sys
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageEnhance
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'icons') + os.sep
get = lambda n: Image.open(D + n + '.webp').convert('RGB'); arr = lambda im: np.asarray(im).astype(np.float32) / 255; img = lambda a: Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)); save = lambda im, n: im.save(D + n + '.webp', quality=90, method=6)
STOPS = [(0, (0.07, 0.02, 0.02)), (0.25, (0.33, 0.05, 0.03)), (0.5, (0.86, 0.2, 0.04)), (0.72, (1.0, 0.55, 0.12)), (0.9, (1.0, 0.88, 0.45)), (1, (1.0, 0.98, 0.82))]
def fire(l): x = [s for s, _ in STOPS]; return np.stack([np.interp(l, x, [c[i] for _, c in STOPS]) for i in range(3)], 2)
def redden(im):  # whatever is blue in it becomes her red ground, as dark and as light as it was
    a = arr(im); r, g, b = a[..., 0], a[..., 1], a[..., 2]; w = np.clip((b - np.maximum(r, g * 0.8)) * 5 + 0.25, 0, 1); w = arr(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))); l = a.max(2) * 0.95; red = np.stack([l * 0.85, l * 0.2, l * 0.13], 2); return img(a * (1 - w[..., None]) + red * w[..., None])
for i, n in enumerate(('firebolt', 'firebolt_2', 'firebolt_3')): save(redden(get(n)), 'firebrand' + ('' if not i else f'_{i + 1}'))
save(redden(get('flame_fan')), 'fire_torrent')
w = arr(get('eye_of_the_storm').convert('L')); w = (w - w.min()) / (w.max() - w.min()); save(img(fire(np.clip(w * 1.12, 0, 1) ** 0.95)), 'fire_whirl')
r0 = get('pv_windrunner_p1'); n = r0.width; r0 = r0.crop((0, int(n * 0.1), int(n * 0.72), int(n * 0.82))).resize((n, n), Image.LANCZOS); r = arr(r0.convert('L')); r = (r - r.min()) / (r.max() - r.min()); f = arr(get('meteor').transpose(Image.ROTATE_90)); f = np.clip((f[..., 0] - f[..., 2]) * 1.5, 0, 1); save(img(np.maximum(fire(np.clip(r * 1.15, 0, 1) ** 1.1), fire(f * 0.92))), 'living_flame')
b = get('cinder_bloom'); low = Image.new('RGB', (n, n)); low.paste(ImageEnhance.Brightness(b.resize((n, n))).enhance(0.5).filter(ImageFilter.GaussianBlur(n * 0.05))); big = b.resize((int(n * 1.25),) * 2, Image.LANCZOS); M0 = np.clip((np.mgrid[0:n, 0:n][0] / n - 0.34) / 0.3, 0, 1); low.paste(big.crop((int(n * 0.12), int(n * 0.0), int(n * 0.12) + n, n)).transform((n, n), Image.AFFINE, (1, 0, 0, 0, 1, -n * 0.24)), (0, 0), Image.fromarray((M0 * 255).astype(np.uint8)))
s = get('flamestep').rotate(-24, Image.BICUBIC); yy, xx = np.mgrid[0:n, 0:n] / n; m = np.clip((0.42 - np.hypot(xx - 0.42, yy - 0.46)) / 0.16, 0, 1); k = int(n * 0.86); low.paste(s.resize((k, k), Image.LANCZOS), (int(n * 0.12), int(-n * 0.05)), Image.fromarray((m * 255).astype(np.uint8)).resize((k, k))); save(ImageEnhance.Contrast(low).enhance(1.1), 'blast_jump')
if len(sys.argv) > 1:  # (a picture of the model, 640 by 360, the mountain at its right: cut out, painted over, stood on her red ground)
    import cv2
    a = cv2.imread(sys.argv[1]); a = a[20:340, 320:640]; mk = np.full(a.shape[:2], cv2.GC_PR_BGD, np.uint8); cv2.fillPoly(mk, [np.array([[190, 60], [262, 70], [320, 190], [320, 320], [40, 320], [20, 190], [70, 130]])], cv2.GC_PR_FGD); cv2.fillPoly(mk, [np.array([[195, 110], [250, 110], [290, 300], [70, 280]])], cv2.GC_FGD); mk[:120, :60] = cv2.GC_BGD; cv2.grabCut(a, mk, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    m = np.isin(mk, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.float32); m = cv2.GaussianBlur(m, (5, 5), 0); im = Image.fromarray(cv2.cvtColor(cv2.pyrMeanShiftFiltering(a, 7, 16), cv2.COLOR_BGR2RGB)); k = int(n * 1.02); im = im.resize((k, k), Image.LANCZOS); M = Image.fromarray((m * 255).astype(np.uint8)).resize((k, k), Image.LANCZOS)
    bg = get('fire_seed').transpose(Image.FLIP_LEFT_RIGHT); bg = Image.blend(bg.resize((int(n * 1.5),) * 2).crop((int(n * 0.25), 0, int(n * 0.25) + n, n)), bg, 0.0); bg.paste(im, (int(-n * 0.03), int(n * 0.12)), M); save(ImageEnhance.Contrast(ImageEnhance.Color(bg).enhance(1.15)).enhance(1.1), 'volcano')
