#!/usr/bin/env python3
"""(2.84.5) Ko Ko: "it is odd that all the samurai skill icons are red but his slashes are blue and calm colored". The Samurai's own paintings, their red ground turned to the
deep blue of his cuts; the steel, the gold of the guards and the pale petals stay as painted. Run once over assets/icons (a blue one has no red left to turn, so again does nothing)."""
import sys, numpy as np
from PIL import Image
NAMES = 'iai iai_whirl swift_step way_sword flash_draw one_breath paired_crescents falling_petals thread_the_needle pv_samurai_p1 pv_samurai_p2 pv_samurai_p3 riposte hundred_blossoms horizon_cut thousand_cuts field_blades heaven_splitter'.split()
def turn(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); c = mx - mn; s = np.where(mx > 0, c / np.maximum(mx, 1e-6), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / np.maximum(c, 1e-6)) % 6, np.where(mx == g, (b - r) / np.maximum(c, 1e-6) + 2, (r - g) / np.maximum(c, 1e-6) + 4)) * 60
    d = np.abs((h + 180) % 360 - 180)                       # how far from red
    reach = np.where(mx < 0.5, 58, 34)                      # (a dark brown is the same red in shade; a bright gold is a guard)
    w = np.clip((reach - d) / 12, 0, 1) * np.clip((s - 0.2) / 0.2, 0, 1)
    # a red of that weight becomes a blue of the same painting: light kept, a little deeper and calmer
    lum = 0.3 * r + 0.59 * g + 0.11 * b; v = mx * 0.5 + lum * 0.62
    blue = np.stack([v * 0.2, v * 0.5, v * 0.98], 2) + (mn * 0.55)[..., None]
    out = a * (1 - w[..., None]) + np.clip(blue, 0, 1) * w[..., None]
    pale = np.clip((0.3 - s) / 0.2, 0, 1) * np.clip((r - b) * 6, 0, 1); out[..., 0] -= pale * (r - b) * 0.8; out[..., 2] += pale * (r - b) * 0.5  # steel lit by a red room, now by the moon
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    for n in NAMES: turn(Image.open(f'{src}/{n}.webp')).save(f'{dst}/{n}.webp', quality=88, method=6)
    from PIL import ImageOps, ImageChops
    ImageOps.mirror(Image.open(f'{dst}/iai.webp').convert('RGB')).save(f'{dst}/iai_2.webp', quality=88, method=6)   # the second draw, back the other way
    f = Image.open(f'{dst}/flash_draw.webp').convert('RGB'); ImageChops.lighter(f, ImageOps.mirror(f)).save(f'{dst}/iai_3.webp', quality=88, method=6)  # the third: the crossing cuts
