# (2.90.0) The Ley Mage's Upfall: the Windrunner's updraft, painted over in her violet. python3 tools/art/staricons.py
# (Event Horizon has the black hole that was the Tether's; Ley Tether has the chain; both were painted for her)
import os
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'icons') + os.sep
im = Image.open(D + 'updraft.webp').convert('RGB'); l = np.asarray(im.convert('L')).astype(np.float32) / 255; l = np.clip((l - l.min()) / (l.max() - l.min()) * 1.05, 0, 1)
S = [(0, (0.06, 0.03, 0.11)), (0.3, (0.27, 0.13, 0.45)), (0.6, (0.56, 0.3, 0.92)), (0.85, (0.86, 0.72, 1.0)), (1, (1, 0.97, 1))]; x = [s for s, _ in S]
a = np.stack([np.interp(l, x, [c[i] for _, c in S]) for i in range(3)], 2)
Image.fromarray((a * 255).astype(np.uint8)).save(D + 'upfall.webp', quality=90, method=6)

# (2.91.0) the Phoenix's Q, its second and third blows: the first's picture turned round, and the Phoenix's own, nearer and brighter
from PIL import ImageOps, ImageEnhance
ImageOps.mirror(Image.open(D + 'sunfeathers.webp').convert('RGB')).save(D + 'sunfeathers_2.webp', quality=90, method=6); p = Image.open(D + 'phoenix.webp').convert('RGB'); n = p.width; c = int(n * 0.1)
ImageEnhance.Brightness(ImageEnhance.Contrast(ImageOps.mirror(p.crop((c, 0, n - c, n - 2 * c)).resize((n, n), Image.LANCZOS))).enhance(1.15)).enhance(1.25).save(D + 'sunfeathers_3.webp', quality=90, method=6)
