"""A painting on black made into a picture of light with a see-through ground (straight alpha, webp): how the game's painted effects are cut.
  python3 -I tools/fx/cutblack.py <in.png> <out.webp> [longest side, 512] [floor 0-255, 14] [quality, 82] [ceiling 0-255, 200: lower for a dark thing that should stay solid]
The alpha is how bright the paint is (its strongest channel), the colour is what is left when that is taken out, and a soft edge goes round the frame so nothing is cut square."""
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; side = int(sys.argv[3]) if len(sys.argv) > 3 else 512; floor = float(sys.argv[4]) if len(sys.argv) > 4 else 14; q = int(sys.argv[5]) if len(sys.argv) > 5 else 82
hi = float(sys.argv[6]) if len(sys.argv) > 6 else 200
im = Image.open(src).convert('RGB'); k = side / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
a = np.asarray(im).astype(np.float32); m = a.max(2); al = np.clip((m - floor) / (hi - floor), 0, 1) ** 0.85
h, w = m.shape; e = max(6, side // 28); fx = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / e, 0, 1); fy = np.clip(np.minimum(np.arange(h), h - 1 - np.arange(h)) / e, 0, 1); al *= np.outer(fy, fx)
col = np.clip(a / np.maximum(al, 0.08)[..., None], 0, 255) * (al[..., None] > 0); col = np.where(al[..., None] > 0.02, np.minimum(col, a * 3 + 20), a)
Image.fromarray(np.dstack([col, al * 255]).round().astype(np.uint8), 'RGBA').save(out, quality=q, method=6)
