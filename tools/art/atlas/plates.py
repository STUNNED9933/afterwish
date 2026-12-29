# (2.86.0) Ko Ko, 29 December 2026: "lacuna label in the map could be better to match the region, same for caelum rather than a plain box".
# The name plates of the three places beyond the mountain road, cut from their own paintings: Caelum's name on a bank of cloud, Lacuna's on a torn piece of its night sky, the Deep's on its stone.
#   python3 tools/art/atlas/plates.py      -> assets/art/atlas/plate_{caelum,lacuna,deep}.webp
import os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'art', 'atlas'); W, H, S = 440, 176, 3
rng = np.random.default_rng(7)
def crop(n, box): return Image.open(os.path.join(A, n + '.webp')).convert('RGB').crop(box).resize((W, H), Image.LANCZOS)
def finish(rgb, mask, rim, glow, name, dark=0.0):
    m = np.asarray(mask.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255; c = np.asarray(rgb).astype(np.float32) * (1 - dark)
    inner = np.asarray(mask.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255; edge = np.clip((m - inner) * 3.2, 0, 1)[..., None]
    c = c * (1 - edge) + np.array(rim, np.float32) * edge; g = np.asarray(mask.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7))).astype(np.float32) / 255 * glow[3]
    al = m + g * (1 - m); out = np.where(al[..., None] > 1e-4, (c * m[..., None] + np.array(glow[:3], np.float32) * (g * (1 - m))[..., None]) / np.maximum(al[..., None], 1e-4), 0)
    Image.fromarray(np.dstack([np.clip(out, 0, 255), al * 255]).astype(np.uint8), 'RGBA').save(os.path.join(A, f'plate_{name}.webp'), quality=88, method=6)
# Lacuna: a jagged tear, longer than it is high, its edge lit like the crack it is reached by
pts = []; n = 30
for i in range(n):
    t = i / (n - 1); x = 10 + t * (W - 20); h = 0.40 * np.sin(np.pi * t) ** 0.42 * H; pts.append((x, H / 2 - h * rng.uniform(0.8, 1.12)))
for i in range(n - 1, -1, -1):
    t = i / (n - 1); x = 10 + t * (W - 20) + rng.uniform(-5, 5); h = 0.40 * np.sin(np.pi * t) ** 0.42 * H; pts.append((x, H / 2 + h * rng.uniform(0.8, 1.12)))
m = Image.new('L', (W * S, H * S)); ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in pts], fill=255)
sky = np.asarray(crop('lacuna', (1010, 20, 1210, 100)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32); sky = sky * 1.5 + 6
for _ in range(150):
    x, y, b = rng.integers(2, W - 2), rng.integers(2, H - 2), rng.uniform(0.3, 1) ** 2; sky[y, x] = np.maximum(sky[y, x], 255 * b)
    if b > 0.72: sky[y - 1:y + 2, x] = np.maximum(sky[y - 1:y + 2, x], 150 * b); sky[y, x - 1:x + 2] = np.maximum(sky[y, x - 1:x + 2], 150 * b)
finish(Image.fromarray(sky.clip(0, 255).astype(np.uint8)), m, (236, 226, 255), (176, 140, 255, 0.85), 'lacuna', 0)
# Caelum: a bank of cloud. Balls of it, lit from the upper left, gold where the sun catches the top
img = np.zeros((H * 2, W * 2, 3), np.float32); al = np.zeros((H * 2, W * 2), np.float32); yy, xx = np.mgrid[0:H * 2, 0:W * 2].astype(np.float32); balls = []
for i in range(120):
    t = rng.uniform(0, 1); x = (0.12 + 0.76 * t) * W * 2; k = np.sin(np.pi * t) ** 0.5; y = H * (1 + rng.uniform(-0.46, 0.46) * k); balls.append((y, x, rng.uniform(26, 52) * (0.65 + 0.5 * k)))
for y, x, r in sorted(balls):
    d2 = ((xx - x) ** 2 + (yy - y) ** 2) / (r * r); q = d2 < 1; nz = np.sqrt(np.clip(1 - d2, 0, 1)); l = np.clip(0.5 + 0.5 * (-(xx - x) / r * 0.42 - (yy - y) / r * 0.62 + nz * 0.66), 0, 1); a = np.clip((1 - np.sqrt(d2)) * r / 1.6, 0, 1)[..., None] * q[..., None]
    col = np.array([150, 176, 222], np.float32) * (1 - l[..., None]) + np.array([255, 253, 246], np.float32) * l[..., None]; img = img * (1 - a) + col * a; al = np.maximum(al, a[..., 0])
top = Image.fromarray(np.dstack([img, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS); sh = Image.new('RGBA', (W, H)); s = top.split()[3].filter(ImageFilter.GaussianBlur(6)); sh.putalpha(s.point(lambda v: int(v * 0.4))); sh = Image.composite(Image.new('RGBA', (W, H), (30, 60, 110, 255)), Image.new('RGBA', (W, H)), sh.split()[3]); sh.putalpha(s.point(lambda v: int(v * 0.4))); base = Image.new('RGBA', (W, H)); base.alpha_composite(sh, (0, 5)); base.alpha_composite(top); base.save(os.path.join(A, 'plate_caelum.webp'), quality=90, method=6)
# the Deep: a slab of its rock, chipped at the edges, lit from below by what burns there
pts = []; 
for i in range(40):
    t = i / 40 * 2 * np.pi; cx, cy = np.cos(t), np.sin(t); r = 1 / max(abs(cx) / 0.86, abs(cy) / 0.62) if True else 1; r *= rng.uniform(0.92, 1.03); pts.append((W / 2 + cx * r * W / 2 * 0.98, H / 2 + cy * r * H / 2 * 0.98))
m = Image.new('L', (W * S, H * S)); ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in pts], fill=255); finish(crop('deep', (120, 40, 460, 176)), m, (148, 150, 214), (255, 120, 40, 0.6), 'deep', 0.1)
