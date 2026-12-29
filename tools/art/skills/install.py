# Puts the painted skill pictures in the game: python3 -I tools/art/skills/install.py <folder of pictures> [name ...]
# The folder holds <name>.png, one for each line of prompts.txt that was chosen (tools/art/skills/picks.json says which painting of each); map.json says which icon of the game each one is.
# Every picture becomes assets/icons/<icon>.webp at 256 px, a little brighter in the middle tones, because the bar shows it at 44 px on a dark plate.
import json, pathlib, sys
from PIL import Image, ImageEnhance, ImageFilter
here = pathlib.Path(__file__).resolve().parent; out = here.parents[2] / 'assets/icons'
src, only = pathlib.Path(sys.argv[1]), set(sys.argv[2:]); M = json.loads((here / 'map.json').read_text()); n = size = 0
for name, icon in M.items():
    f = src / f'{name}.png'
    if (only and name not in only) or not f.exists(): continue
    im = Image.open(f).convert('RGB'); w = im.width; cut = round(w * 0.03) if w > 300 else 0 # (the ones brought over as small tiles are cut already)
    im = im.crop((cut, cut, w - cut, w - cut)).resize((256, 256), Image.LANCZOS)
    im = im.point([round(255 * (v / 255) ** 0.88) for v in range(256)] * 3); im = ImageEnhance.Color(im).enhance(1.08).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    im.save(out / f'{icon}.webp', 'WEBP', quality=84, method=6); n += 1; size += (out / f'{icon}.webp').stat().st_size
print(n, 'pictures', size // 1024, 'KB')
