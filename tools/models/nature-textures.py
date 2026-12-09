# (1.64) The nature kit's pictures, made tintable: python3 -I nature-textures.py <pack's glTF folder> <out folder>
# The game colours every plant and stone itself, by land (biomes.js), so the pictures carry only what paint cannot:
# the grain of bark and stone as light and dark (no colour of their own), and the cut-out shapes of leaves as white.
import sys
from PIL import Image, ImageStat, ImageFilter
src, out = sys.argv[1], sys.argv[2]
def grey(name, to, size, mean=205):
    im = Image.open(f'{src}/{name}').convert('RGBA')
    a = im.getchannel('A')
    L = im.convert('L').resize((size, size), Image.LANCZOS)
    m = ImageStat.Stat(L, a.resize((size, size)).point(lambda v: 255 if v > 40 else 0)).mean[0] or 1
    L = L.point(lambda v: max(0, min(255, round(v * mean / m))))
    if ImageStat.Stat(a).extrema[0][0] < 250:  # cut-outs: keep the shape
        Image.merge('RGBA', (L, L, L, a.resize((size, size), Image.LANCZOS))).save(f'{out}/{to}.webp', lossless=True)
    else:
        L.convert('RGB').save(f'{out}/{to}.webp', quality=88)
def shape(name, to, size):
    a = Image.open(f'{src}/{name}').convert('RGBA').getchannel('A').resize((size, size), Image.LANCZOS)
    w = Image.new('L', (size, size), 255)
    Image.merge('RGBA', (w, w, w, a)).save(f'{out}/{to}.webp', lossless=True)
def colour(name, to, size):
    im = Image.open(f'{src}/{name}').convert('RGBA').resize((size, size), Image.LANCZOS)
    im.save(f'{out}/{to}.webp', lossless=True) if ImageStat.Stat(im.getchannel('A')).extrema[0][0] < 250 else im.convert('RGB').save(f'{out}/{to}.webp', quality=88)
grey('Bark_NormalTree.png', 'bark_normal', 512)
grey('Bark_DeadTree.png', 'bark_dead', 512)
grey('Bark_TwistedTree.png', 'bark_twisted', 512)
grey('Rocks_Diffuse.png', 'rocks', 1024)
grey('Leaves.png', 'plants', 1024)
shape('Leaves_NormalTree.png', 'leaf_normal', 512)
shape('Leaf_Pine_C.png', 'leaf_pine', 512)
shape('Leaves_TwistedTree_C.png', 'leaf_twisted', 512)
colour('Flowers.png', 'flowers', 512)
colour('Mushrooms.png', 'mushrooms', 512)
shape('Grass.png', 'grass', 512)  # (1.68) tall grass, for the reeds
