"""(2.66.0) The buttons' skins. Ko Ko picked "gilded night" (26 Dec 2026) and asked for more detail, and "not all the buttons have the same details": so one night-and-gilt family, and a
shape for each kind of deed. Each is a small picture cut in nine by border-image (its corners keep their size, whatever the button's), with its ornaments (`om-*`) laid on the rim apart.
  go     the main thing: cut corners, a second hairline inside, a gilt stud on either side
  quest  taking and handing in: a banner, both ends drawn to a point
  trade  buying and selling: a ticket, its corners bitten out, a bead in each bite
  forge  the anvil, the workshops: iron, a rivet in each corner, embers under it
  wish   wishes, prisms, skills: round ends and small stars, violet under the gilt
  by     all the rest: steel, stepped corners      quiet  close, back, goodbye: a hairline
  bad    what cannot be undone: garnet, thorned corners      off  not now
Writes the block between the two marks in src/style.css.   python3 tools/buttonskin.py"""
import urllib.parse, pathlib
W, H = 80, 48
def st(s): return ''.join(f"<stop offset='{o}' stop-color='{c}'" + (f" stop-opacity='{a}'" if a < 1 else '') + '/>' for o, c, a in s)
two = lambda a, b: ((0, a, 1), (1, b, 1))
def cut(i, c=10): return f'M{c+i*.42} {i}H{W-c-i*.42}L{W-i} {c+i*.42}V{H-c-i*.42}L{W-c-i*.42} {H-i}H{c+i*.42}L{i} {H-c-i*.42}V{c+i*.42}z'
def step(i, c=8, d=4): # a corner in two steps
    a, b = c, d
    return f'M{a+i} {i}H{W-a-i}V{b+i}H{W-b-i}V{a+i}H{W-i}V{H-a-i}H{W-b-i}V{H-b-i}H{W-a-i}V{H-i}H{a+i}V{H-b-i}H{b+i}V{H-a-i}H{i}V{a+i}H{b+i}V{b+i}H{a+i}z'
def bite(i, r=9): # corners bitten out
    q = r + i * .2
    return f'M{q+i} {i}H{W-q-i}A{q} {q} 0 0 0 {W-i} {q+i}V{H-q-i}A{q} {q} 0 0 0 {W-q-i} {H-i}H{q+i}A{q} {q} 0 0 0 {i} {H-q-i}V{q+i}A{q} {q} 0 0 0 {q+i} {i}z'
def soft(i, r=15): q = max(1, r - i); return f'M{q+i} {i}H{W-q-i}A{q} {q} 0 0 1 {W-i} {q+i}V{H-q-i}A{q} {q} 0 0 1 {W-q-i} {H-i}H{q+i}A{q} {q} 0 0 1 {i} {H-q-i}V{q+i}A{q} {q} 0 0 1 {q+i} {i}z'
def ends(i, p=13): m = H / 2; k = i * 1.12; return f'M{p+i*.6} {i}H{W-p-i*.6}L{W-k} {m}L{W-p-i*.6} {H-i}H{p+i*.6}L{k} {m}z'
def thorn(i, c=9): # cut inward, a barb left at each corner
    return f'M{i} {i}L{c+2+i*.3} {i+2.2}H{W-c-2-i*.3}L{W-i} {i}L{W-2.2-i} {c+2+i*.3}V{H-c-2-i*.3}L{W-i} {H-i}L{W-c-2-i*.3} {H-2.2-i}H{c+2+i*.3}L{i} {H-i}L{i+2.2} {H-c-2-i*.3}V{c+2+i*.3}z'
def pic(shape, rim, fill, glow=None, hair=None, extra='', t=1.6, w=W, h=H):
    d = f"<linearGradient id='r' x2='0' y2='1'>{st(rim)}</linearGradient><linearGradient id='f' x2='0' y2='1'>{st(fill)}</linearGradient>"
    if glow: d += f"<radialGradient id='g' cx='.5' cy='{glow[0]}' r='.8'>{st(glow[1])}</radialGradient>"
    s = f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}'><defs>{d}</defs><path d='{shape(0)}' fill='#05070d' fill-opacity='.55'/><path d='{shape(.5)}' fill='url(#r)'/><path d='{shape(.5+t)}' fill='url(#f)'/>"
    if glow: s += f"<path d='{shape(.5+t)}' fill='url(#g)'/>"
    if hair: s += f"<path d='{shape(4.6)}' fill='none' stroke='{hair[0]}' stroke-opacity='{hair[1]}' stroke-width='.9'/>"
    return url(s + extra + '</svg>')
def url(s): return 'url("data:image/svg+xml,' + urllib.parse.quote(s, safe=" '/=:.()") + '")'
def four(f): return ''.join(f(x, y) for x in (0, 1) for y in (0, 1))
def at(x, y, dx, dy): return (dx if not x else W - dx, dy if not y else H - dy)
def rivet(x, y): cx, cy = at(x, y, 8, 8); return f"<circle cx='{cx}' cy='{cy}' r='2.6' fill='#120d0b'/><circle cx='{cx}' cy='{cy}' r='2' fill='#b98a4c'/><circle cx='{cx-.6}' cy='{cy-.7}' r='.8' fill='#ffe9bd'/>"
def bead(x, y): cx, cy = at(x, y, 3.4, 3.4); return f"<circle cx='{cx}' cy='{cy}' r='2.2' fill='#0b0d16'/><circle cx='{cx}' cy='{cy}' r='1.7' fill='#e9bf72'/>"
def tick(c, o): return lambda x, y: (lambda p, q, r: f"<path d='M{p[0]} {p[1]}L{q[0]} {q[1]}L{r[0]} {r[1]}' fill='none' stroke='{c}' stroke-opacity='{o}'/>")(at(x, y, 14, 7.5), at(x, y, 7.5, 7.5), at(x, y, 7.5, 14))
def star4(cx, cy, r, c, o=1): k = r * .26; return f"<path d='M{cx} {cy-r}L{cx+k} {cy-k}L{cx+r} {cy}L{cx+k} {cy+k}L{cx} {cy+r}L{cx-k} {cy+k}L{cx-r} {cy}L{cx-k} {cy-k}z' fill='{c}' fill-opacity='{o}'/>"
GILT, GILT2 = ((0, '#ffeebf', 1), (.45, '#dcae62', 1), (.7, '#b98840', 1), (1, '#8a6128', 1)), two('#fffbe8', '#f0c46f')
amber = lambda a: (1.1, ((0, '#f0b456', a), (.55, '#d58a34', a * .42), (1, '#d58a34', 0)))
ember = lambda a: (1.12, ((0, '#ff8a3a', a), (.5, '#c8481c', a * .5), (1, '#c8481c', 0)))
violet = lambda a: (1.1, ((0, '#c79bff', a), (.55, '#7a4be0', a * .45), (1, '#7a4be0', 0)))
teal = lambda a: (1.1, ((0, '#7fe0c0', a), (.55, '#2f9c86', a * .42), (1, '#2f9c86', 0)))
stars = lambda o: star4(11, 11, 3.2, '#fff', o) + star4(W-11, H-11, 3.6, '#fff', o) + star4(W-10, 11, 2, '#e6d2ff', o * .8) + star4(10, H-10, 2, '#e6d2ff', o * .8)
S = {
    'go': pic(cut, GILT, two('#2c2536', '#33261d'), amber(.55), ('#f3cf8a', .34)),
    'go-on': pic(cut, GILT2, two('#40334a', '#523a20'), amber(.95), ('#ffe9b8', .6)),
    'quest': pic(ends, GILT, two('#22304a', '#2a2a32'), amber(.5), ('#f3cf8a', .3)),
    'quest-on': pic(ends, GILT2, two('#324a70', '#4a3b2c'), amber(.9), ('#ffe9b8', .55)),
    'trade': pic(bite, GILT, two('#1c3036', '#1f2a26'), teal(.34), ('#f3cf8a', .26), four(bead)),
    'trade-on': pic(bite, GILT2, two('#28484f', '#2c4038'), teal(.62), ('#ffe9b8', .5), four(bead)),
    'forge': pic(lambda i: cut(i, 5), ((0, '#cfa77a', 1), (.5, '#8c6a4a', 1), (1, '#5d432e', 1)), two('#2b2725', '#2a1d18'), ember(.6), None, four(rivet), 2),
    'forge-on': pic(lambda i: cut(i, 5), two('#ffd9a4', '#c98a4c'), two('#3a322e', '#43261a'), ember(1), None, four(rivet), 2),
    'wish': pic(soft, GILT, two('#2a2350', '#241c3c'), violet(.55), ('#dcc4ff', .24), stars(.75)),
    'wish-on': pic(soft, GILT2, two('#3e3376', '#382a5c'), violet(.95), ('#efe2ff', .5), stars(1)),
    'by': pic(step, two('#94a2ca', '#535e86'), two('#232c48', '#181e33'), None, ('#aebce6', .16)),
    'by-on': pic(step, two('#eaf0ff', '#a3b4e0'), two('#33406a', '#252f4f'), (1.1, ((0, '#9fb8ff', .4), (1, '#9fb8ff', 0))), ('#dfe8ff', .34)),
    'quiet': pic(lambda i: cut(i, 7), two('#5d6789', '#454e6e'), two('#1a2034', '#151a2b'), None, None, '', 1.1),
    'quiet-on': pic(lambda i: cut(i, 7), two('#c9d4f4', '#8c9ac4'), two('#2a3452', '#20283f'), None, None, '', 1.3),
    'set': pic(step, GILT, two('#3b3042', '#2a2433'), amber(.4), ('#f3cf8a', .28)),
    'sea': pic(bite, two('#8fd6e0', '#3f7f96'), two('#1b3644', '#152634'), (1.1, ((0, '#5fd0e6', .3), (1, '#5fd0e6', 0))), ('#aeeaf4', .16)),
    'sea-on': pic(bite, two('#d9fbff', '#7fcfe0'), two('#28526a', '#1d3a50'), (1.1, ((0, '#7fe4f6', .55), (1, '#7fe4f6', 0))), ('#d9fbff', .34)),
    'bad': pic(thorn, two('#ec8693', '#8a2f3f'), two('#461a26', '#2a0e17'), (1.1, ((0, '#ff4a5e', .32), (1, '#ff4a5e', 0))), None),
    'bad-on': pic(thorn, two('#ffd0d6', '#e8687a'), two('#74243a', '#4a1524'), (1.1, ((0, '#ff5a6c', .7), (1, '#ff5a6c', 0))), None),
    'off': pic(lambda i: cut(i, 7), two('#474e63', '#343a4d'), two('#1b202d', '#161a25'), None, None, '', 1.1),
}
def stud(c1, c2): return url(f"<svg xmlns='http://www.w3.org/2000/svg' width='12' height='14' viewBox='0 0 12 14'><path d='M6 .4L11.4 7 6 13.600.6 7z' fill='#14100c'/><path d='M6 2L10 7 6 12 2 7z' fill='{c1}'/><path d='M6 2L6 12 2 7z' fill='{c2}'/></svg>".replace('13.600.6', '13.6 .6'))
def curl(flip): # a filigree tail, running in from the stud
    g = "<g fill='none' stroke='#e8bd70' stroke-linecap='round'><path d='M2 9H30' stroke-opacity='.8'/><path d='M8 9C12 3 18 2.500 19 6S14 9 13 7' stroke-opacity='.7'/><path d='M8 9C12 15 18 15.500 19 12S14 9 13 11' stroke-opacity='.7'/></g><path d='M34 6l3 3-3 3-3-3z' fill='#ffe3a6'/>"
    return url(f"<svg xmlns='http://www.w3.org/2000/svg' width='38' height='18' viewBox='0 0 38 18'><g{' transform=\"translate(38 0) scale(-1 1)\"' if flip else ''}>{g}</g></svg>".replace('"', "'"))
crest = url("<svg xmlns='http://www.w3.org/2000/svg' width='34' height='12' viewBox='0 0 34 12'><path d='M17 .3L22 6l-5 5.700L12 6z' fill='#14100c'/><path d='M17 2L20.500 6 17 10 13.500 6z' fill='#ffe3a6'/><path d='M17 2V10L13.500 6z' fill='#d39a49'/><path d='M11 6H2M23 6H32' stroke='#ffe3a6' stroke-linecap='round'/><circle cx='1.600' cy='6' r='1.300' fill='#ffe3a6'/><circle cx='32.400' cy='6' r='1.300' fill='#ffe3a6'/></svg>")
O = {'stud': stud('#ffe7b0', '#cf9648'), 'curl-l': curl(False), 'curl-r': curl(True), 'crest': crest}
css = ':root {\n' + ''.join(f'  --bt-{k}: {v};\n' for k, v in S.items()) + ''.join(f'  --om-{k}: {v};\n' for k, v in O.items()) + '}\n'
p = pathlib.Path(__file__).parent.parent / 'src/style.css'
s = p.read_text(); A, B = '/* buttonskin: made by tools/buttonskin.py */\n', '/* end buttonskin */\n'
if A in s: s = s[:s.index(A)] + A + css + B + s[s.index(B) + len(B):]
else: s = s.rstrip('\n') + '\n\n' + A + css + B
p.write_text(s)
