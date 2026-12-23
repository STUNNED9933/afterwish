"""The few letters the stickers use, as outlines (so the rebuild needs no font): Lilita One (Juan Montoreano, SIL OFL 1.1),
the game's own damage-number face.   python3 -I tools/stickers/glyphs.py <LilitaOne-Regular.ttf>   writes src/ui/chibi/glyphs.js"""
import sys, json, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cm = f.getBestCmap(); out = {'em': f['head'].unitsPerEm, 'cap': f['OS/2'].sCapHeight or 700, 'g': {}}
for ch in sorted(set('ABCDEFGHIJKLMNOPQRSTUVWXYZz!?.')):
    p = SVGPathPen(gs, ntos=lambda v: str(round(v))); gs[cm[ord(ch)]].draw(p); out['g'][ch] = {'w': gs[cm[ord(ch)]].width, 'd': p.getCommands()}
head = "// (made by tools/stickers/glyphs.py) the letters the chibi stickers use, as outlines: Lilita One by Juan Montoreano, SIL OFL 1.1\n"
(pathlib.Path(__file__).resolve().parents[2] / 'src/ui/chibi/glyphs.js').write_text(head + 'export default ' + json.dumps(out, separators=(',', ':')) + ';\n')
