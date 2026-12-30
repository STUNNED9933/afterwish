# A painted effect on black -> a picture with its own transparency (assets/fx). python3 -I tools/art/fxcut.py <out dir> <longest side> <in.png=name[+]>...   (+: a solid thing, whose dark parts are its own; without it, light and wind: the darker, the thinner)
import sys
from PIL import Image
import numpy as np
out, side, *jobs = sys.argv[1:]
for j in jobs:
    src, name = j.rsplit('=', 1); solid = name.endswith('+'); name = name.rstrip('+'); im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float32); m = a.max(2)
    al = np.clip((m - 14) / 92, 0, 1) ** 0.8 if solid else np.clip((m - 10) / 205, 0, 1) ** 0.85
    h, w = al.shape; e = np.minimum(np.minimum(np.arange(w)[None, :], np.arange(w)[::-1][None, :]) / (w * 0.03), np.minimum(np.arange(h)[:, None], np.arange(h)[::-1][:, None]) / (h * 0.03)); al *= np.clip(e, 0, 1)  # (nothing is cut off square at the edge)
    rgb = np.clip(a / np.maximum(al, 0.35)[..., None] ** 0.45, 0, 255) if solid else np.clip(a * (235 / np.maximum(m, 30))[..., None] * 0.75 + a * 0.25, 0, 255); q = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA'); k = int(side) / max(q.size); q = q.resize((round(q.width * k), round(q.height * k)), Image.LANCZOS); q.save(f'{out}/{name}.webp', quality=84, method=6); print(name, q.size)
