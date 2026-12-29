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
