#!/usr/bin/env python3
"""(2.85.0) The Shadowdancer's second and third Q (sim/veilwork.js GLASS) from her own kunai's painting: three in a fan, and four round a point, the star. python3 tools/art/kunaisteps.py"""
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
import numpy as np, os
R = os.path.join(os.path.dirname(__file__), '../../assets/icons/')
k = Image.open(R + 'kunai.webp').convert('RGB'); N = k.width
back = ImageEnhance.Brightness(k.filter(ImageFilter.GaussianBlur(N / 14))).enhance(0.62)
def blade(deg, scale, dx, dy):
    """The kunai alone (what is brighter than its ground), turned, over black."""
    a = np.asarray(k).astype(np.float32); g = np.asarray(back).astype(np.float32)
    m = np.clip((np.abs(a - g).max(2) - 26) / 60, 0, 1); yy, xx = np.mgrid[0:N, 0:N] / N; d = np.abs((xx - yy)) ; m *= np.clip((0.3 - d) / 0.08, 0, 1)
    im = Image.fromarray(np.dstack([a, m * 255]).astype(np.uint8), 'RGBA').resize((int(N * scale),) * 2, Image.LANCZOS).rotate(deg, resample=Image.BICUBIC, expand=False)
    o = Image.new('RGBA', (N, N)); o.paste(im, (int((N - im.width) / 2 + dx * N), int((N - im.height) / 2 + dy * N))); return o
def put(name, parts):
    im = back.convert('RGBA')
    for p in parts: im.alpha_composite(blade(*p))
    im.convert('RGB').save(R + name + '.webp', quality=88, method=6)
from math import cos, sin, radians
fan = lambda t: (t, .64, -.24 + .32 * cos(radians(45 - t)), -.24 + .32 * sin(radians(45 - t)))   # turned about the ring at its head
put('kunai_2', [fan(27), fan(-27), fan(0)])
put('kunai_3', [(r, .62, .2 * x, .2 * y) for r, x, y in ((0, 1, 1), (90, 1, -1), (180, -1, -1), (270, -1, 1))])
