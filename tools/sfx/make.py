"""(2.38.0) The sounds of weapons and skills. Ko Ko, 24 Dec: "the sound effects are not right to match the weapon nor are there more diversity in
hit effects". Each is layers: recordings (CC0, OpenGameArt: ASSETS.md) cut to their onset, pitched, filtered and shaped, and a little synthesis for
what no pack has (a bowstring, a low body under a blow, ley light). Written to assets/sfx/<name>.mp3, mono, evened in loudness.
  python3 -I tools/sfx/make.py <folder of the unpacked packs> [name ...]
"""
import sys, os, glob, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sfx'); ONLY = sys.argv[2:]
rng = np.random.default_rng(7)
FILES = {os.path.basename(f): f for f in glob.glob(SRC + '/**/*', recursive=True) if f.lower().endswith(('.wav', '.ogg', '.flac', '.mp3')) and '/._' not in f}
for f in glob.glob(OUT + '/*.mp3'): FILES.setdefault('own/' + os.path.basename(f), f)
cache = {}
def load(n):
    if n not in cache:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', FILES[n], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
        x = np.frombuffer(r, np.float32).astype(np.float64); e = np.abs(x); on = max(0, int(np.argmax(e > e.max() * .06)) - 60); x = x[on:]; cache[n] = x / (np.abs(x).max() + 1e-9)
    return cache[n]
def filt(x, hp=0, lp=0, o=2):
    if hp: x = sosfilt(butter(o, hp, 'hp', fs=SR, output='sos'), x)
    if lp: x = sosfilt(butter(o, lp, 'lp', fs=SR, output='sos'), x)
    return x
def rate(x, r):
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def shape(x, dur=0, att=0, dec=0):
    if dur: x = x[:int(dur * SR)].copy(); k = min(len(x), int(.25 * dur * SR)); x[-k:] *= np.linspace(1, 0, k) ** 1.5
    if att: k = min(len(x), int(att * SR)); x = x.copy(); x[:k] *= np.linspace(0, 1, k)
    if dec: x = x * np.exp(-np.arange(len(x)) / SR / dec)
    k = min(len(x), 400); x = x.copy(); x[-k:] *= np.linspace(1, 0, k)  # (no click where a layer stops)
    return x
# --- what is made
def t(d): return np.arange(int(d * SR)) / SR
def thump(f0=130, f1=48, d=.22, dec=.07): x = t(d); f = f1 + (f0 - f1) * np.exp(-x / .025); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / dec)
def pluck(f=150, d=.35, bright=.5, dec=.996):          # a string let go (Karplus and Strong), with the snap of the hand
    N = int(SR / f); b = filt(rng.uniform(-1, 1, N), lp=2500 + 9000 * bright); n = int(d * SR); y = np.zeros(n); buf = b.copy()
    for i in range(n): y[i] = buf[i % N]; buf[i % N] = dec * .5 * (buf[i % N] + buf[(i + 1) % N])
    y = shape(y)
    return y / (np.abs(y).max() + 1e-9)
def air(d=.3, f0=600, f1=2600, peak=.4, q=1.2, dec=0):  # moving air: noise through a band that slides
    n = int(d * SR); w = rng.standard_normal(n); f = f0 + (f1 - f0) * np.linspace(0, 1, n) ** 1.3; y = np.zeros(n); lo = bp = 0.
    F = 2 * np.sin(np.pi * np.minimum(f, SR / 6.5) / SR)
    for i in range(n): lo += F[i] * bp; hi = w[i] - lo - bp / q; bp += F[i] * hi; y[i] = bp
    k = np.linspace(0, 1, n); e = np.where(k < peak, (k / peak) ** 1.6, ((1 - k) / (1 - peak)) ** 1.8); y *= e; return y / (np.abs(y).max() + 1e-9)
def ring(fs, d=1.0, dec=.35, det=.002):                # struck glass or metal: partials that die at their own pace
    x = t(d); y = sum(a * np.sin(2 * np.pi * f * (1 + det * rng.uniform(-1, 1)) * x + rng.uniform(0, 6)) * np.exp(-x / (dec * (fs[0][0] / f) ** .5)) for f, a in fs); y = shape(y); return y / (np.abs(y).max() + 1e-9)
def crackle(d=.6, n=40, hp=1800):
    y = np.zeros(int(d * SR));
    for _ in range(n): i = int(rng.beta(1.3, 2) * (len(y) - 400)); k = int(rng.uniform(40, 320)); y[i:i + k] += rng.standard_normal(k) * np.exp(-np.arange(k) / (k / 5)) * rng.uniform(.2, 1)
    return filt(y, hp=hp)
def room(x, wet=.18, d=.5):
    n = int(d * SR); ir = filt(rng.standard_normal(n) * np.exp(-np.arange(n) / SR / (d / 5)), lp=5200, hp=250); y = np.convolve(x, ir)[:len(x) + n]; y /= np.abs(y).max() + 1e-9; out = np.zeros(len(y)); out[:len(x)] = x; return out + wet * y
def mix(*L):
    n = max(int(dl * SR) + len(x) for x, g, dl in L); y = np.zeros(n)
    for x, g, dl in L: i = int(dl * SR); y[i:i + len(x)] += x * g
    return y
def S(n, r=1., dur=0, hp=0, lp=0, dec=0, att=0): return shape(filt(rate(load(n), r), hp, lp), dur, att, dec)
LEY = [(523, 1), (784, .7), (1046, .5), (1568, .35), (2093, .2)]; STAR = [(1870, 1), (2794, .8), (4186, .5), (5600, .3)]; KATANA = [(2650, 1), (3980, .8), (5310, .55), (7100, .35)]; BELL = [(392, 1), (784, .8), (1175, .6), (1568, .5), (2349, .3)]
B = 'bfh1_'; j = lambda v, s=.05: 1 + s * (v - 1)
# --- blows: what the weapon sounds like in what it strikes (three takes each)
HITS = {
  'h_sword': lambda v: mix((S(f'sword_clash.{[4, 8, 1][v]}.ogg', .82 * j(v), .28, lp=7500), .42, 0), (S(f'impact.{[6, 8, 9][v]}.ogg', .95, .2), .8, 0), (thump(150, 55, .16, .05), .6, 0)),
  'h_axe': lambda v: mix((S(B + f'hit_0{[7, 2, 6][v]}.ogg', .85 * j(v), .3), .9, 0), (S(B + f'metal_hit_0{[5, 2, 4][v]}.ogg', .7, .3), .55, .006), (S(f'impact.{[10, 5, 4][v]}.ogg', .75, .25), .8, 0), (thump(120, 40, .26, .09), .95, 0)),
  'h_shield': lambda v: mix((S(f'impact.{[8, 9, 5][v]}.ogg', .82, .25), .9, 0), (S('bong1.wav', 1.05 * j(v, .08), .5, dec=.16), .45, 0), (S(B + 'metal_hit_05.ogg', .9, .3), .6, 0), (thump(140, 50, .2, .07), .7, 0)),
  'h_katana': lambda v: mix((S(f'blade_0{v + 1}.ogg', 1.05 * j(v), .22, hp=900), .75, 0), (ring(KATANA, .5, .11), .13, .004), (S(f'sword.{[6, 8, 5][v]}.ogg', 1.12, .3, hp=1800), .4, 0), (S(f'impact.{[2, 7, 3][v]}.ogg', 1.15, .14), .55, .004)),
  'h_dagger': lambda v: mix((S(f'blade_0{[2, 1, 3][v]}.ogg', 1.35 * j(v), .13, hp=1500), .7, 0), (S(f'impact.{[2, 7, 1][v]}.ogg', 1.3, .12), .8, .002), (thump(190, 80, .09, .03), .4, 0)),
  'h_star': lambda v: mix((S(f'sword.{[2, 4, 1][v]}.ogg', 1.4 * j(v), .16, hp=2400), .5, 0), (ring(STAR, .35, .07), .16, 0), (S(f'impact.{[7, 2, 3][v]}.ogg', 1.4, .1), .6, .002)),
  'h_arrow': lambda v: mix((S(f'wood_0{[3, 5, 2][v]}.ogg', .95 * j(v), .16), .8, 0), (S(B + f'wood_hit_0{v + 1}.ogg', 1.05, .18), .8, 0), (S(f'arrow-feathers-0{v + 1}.wav', 1.2, .12, hp=2500), .28, .012), (thump(170, 70, .11, .035), .5, 0)),
  'h_wind': lambda v: mix((air(.16, 2600, 900, .12, 1.0), .5, 0), (S(f'wood_0{[2, 5, 3][v]}.ogg', 1.25 * j(v), .1), .55, 0), (S(f'arrow-feathers-0{v + 1}.wav', 1.35, .1, hp=2500), .3, .006), (S(f'impact.{[2, 7, 1][v]}.ogg', 1.3, .1), .45, 0)),
  'h_thorn': lambda v: mix((S(B + f'wood_breaking_0{[2, 1, 4][v]}.ogg', 1.05 * j(v), .2), .75, 0), (S(f'rustle{["03", "08", "12"][v]}.flac', 1.2, .22, hp=900), .32, 0), (S(f'wood_0{[5, 3, 2][v]}.ogg', .85, .14), .6, 0), (thump(150, 60, .12, .04), .45, 0)),
  'h_shot': lambda v: mix((S(f'impact.{[1, 6, 7][v]}.ogg', 1.1 * j(v), .14), .9, 0), (S(B + f'hit_{["09", "11", "05"][v]}.ogg', 1.0, .16), .5, .003), (S(f'clink{v + 1}_0.wav' if f'clink{v + 1}_0.wav' in FILES else 'bing1.wav', 1.6 * j(v), .2, dec=.05), .18, .01), (thump(180, 60, .12, .04), .6, 0)),
  'h_fire': lambda v: mix((S('spell_fire_07.ogg', 1.15 * j(v, .08), .32), .85, 0), (S(f'spell_fire_0{[6, 2, 1][v]}.ogg', 1.4, .24), .4, 0), (crackle(.3, 16), .22, .02), (thump(120, 50, .2, .06), .75, 0)),
  'h_ice': lambda v: mix((S(['LedasLuzta2.ogg', 'LedasLuzta.ogg', 'LedasLuzta4.ogg'][v], 1.12 * j(v), .28, hp=700), .7, 0), (S(B + f'glass_hit_0{1 + v % 2}.ogg', 1.1, .16), .32, 0), (S(f'impact.{[2, 3, 7][v]}.ogg', 1.05, .14), .6, 0), (thump(160, 70, .12, .04), .4, 0)),
  'h_ley': lambda v: mix((ring([(f * j(v, .06), a) for f, a in LEY], .45, .1), .4, 0), (S('spell_02.ogg', 1.15 * j(v), .24), .4, 0), (S(f'impact.{[8, 6, 9][v]}.ogg', 1.1, .14), .65, 0), (thump(130, 58, .18, .06), .6, 0)),
  'h_spark': lambda v: mix((S('electricspell.ogg', 1.4 * j(v), .18) if 'electricspell.ogg' in FILES else crackle(.16, 30, 2500), .35, 0), (S('spell_01.ogg', 1.3 * j(v), .2), .5, 0), (S(f'impact.{[7, 2, 6][v]}.ogg', 1.15, .13), .65, 0), (thump(170, 70, .12, .04), .5, 0)),
}
# a heavy blow of each family, over the hit
CRITS = {
  'c_steel': lambda v: mix((S(f'sword_clash.{[9, 1][v]}.ogg', .72, .5, lp=8000), .5, 0), (S(B + 'hit_02.ogg', .8, .4), .9, 0), (thump(110, 36, .34, .12), 1, 0)),
  'c_blade': lambda v: mix((S(f'sword.{[10, 9][v]}.ogg', 1.1, .4, hp=1200), .6, 0), (ring(KATANA, .7, .2), .16, 0), (S('impact.5.ogg', .85, .22), .8, .01), (thump(130, 45, .26, .08), .8, .01)),
  'c_arrow': lambda v: mix((S(B + 'wood_breaking_04.ogg', .85, .3), .6, 0), (S(B + 'hit_06.ogg', .9, .3), .9, 0), (air(.2, 3200, 700, .1), .35, 0), (thump(120, 40, .3, .1), .95, 0)),
  'c_magic': lambda v: mix((ring(BELL, .9, .25), .35, 0), (S(B + 'hit_07.ogg', .8, .34), .9, 0), (S('magical_5.ogg', 1.5, .5), .25, 0), (thump(100, 36, .36, .13), 1, 0)),
}
# --- skills as they go off (one or two takes) and as they burst
def bow(f, br, d=.42): return mix((pluck(f, .3, br), .62, 0), (S('seax-unsheathe-02.wav', 1.6, .06), .35, 0), (air(d, 3000, 700, .12, 1.4), .5, .015), (thump(200, 90, .08, .025), .35, 0))
CAST = {
  's_greatswing': lambda v: mix((air(.42, 260, 1500, .42, .9), .95, 0), (S(f'swosh-{["08", "20"][v]}.flac', .62, .4), .5, .02), (S('metal_02.ogg', .7, .3), .18, .05)),
  's_swing': lambda v: mix((air(.28, 500, 2400, .4, 1.1), .8, 0), (S(f'swosh-{["05", "12"][v]}.flac', .95, .3), .55, 0), (S('metal_03.ogg', 1.0, .22), .14, .03)),
  's_katana': lambda v: mix((S(f'sword.{[7, 3][v]}.ogg', 1.12, .42, hp=1000), .8, 0), (air(.22, 1200, 5200, .35, 1.6), .45, .02), (ring(KATANA, .7, .22), .12, .09)),
  's_sheath': lambda v: mix((S('knife-sheathe-02.wav', .95, .4), .8, 0), (S('lock_02.ogg', 1.3, .12), .5, .30), (ring(KATANA, .5, .14), .1, .31)),
  's_knife': lambda v: mix((S(f'blade_0{[1, 3][v]}.ogg', 1.3, .2, hp=1200), .7, 0), (air(.16, 1800, 5200, .3, 1.5), .6, 0)),
  's_knives': lambda v: mix(*[(S(f'blade_0{1 + i % 3}.ogg', 1.2 + .07 * i, .18, hp=1300), .55, .05 * i) for i in range(5)], (air(.34, 1200, 4600, .3), .5, 0)),
  's_bow': lambda v: bow([148, 164][v], .55),
  's_bowheavy': lambda v: mix((bow(98, .35, .6), 1, 0), (S(B + 'wood_hit_02.ogg', .8, .25), .5, 0), (thump(130, 45, .26, .09), .8, 0), (air(.5, 5200, 500, .06), .5, .02)),
  's_bowmany': lambda v: mix(*[(bow(150 + 9 * i, .6, .24), .7, .062 * i) for i in range(5)]),
  's_gun': lambda v: mix((S(['22_Magnum.wav', 'Black_Powder.wav'][v], 1.0, .7), .95, 0), (thump(150, 42, .22, .07), .9, 0), (S('lock_01.ogg', 1.4, .1), .2, .16)),
  's_cannon': lambda v: mix((S('cannon_fire_0.ogg', 1.05, .9), 1, 0), (S('Black_Powder.wav', .62, 1.0), .7, 0), (thump(95, 30, .6, .2), 1, 0)),
  's_fire': lambda v: mix((S(f'spell_fire_0{[2, 6][v]}.ogg', 1.05, .55), .8, 0), (air(.45, 260, 1100, .25, .8), .7, 0), (crackle(.5, 26), .22, .05)),
  's_fireburst': lambda v: mix((S('spell_fire_03.ogg', .8, 1.1), .75, 0), (S(B + 'hit_02.ogg', .7, .5), .9, 0), (air(.8, 700, 180, .06, .7), .8, 0), (crackle(1.0, 60), .3, .08), (thump(95, 32, .5, .18), 1, 0)),
  's_ice': lambda v: mix((S(['ice.wav', 'coldsnap.wav'][v], 1.1, .5, hp=500), .7, 0), (ring(STAR, .7, .2), .14, .02), (air(.35, 3500, 7500, .3, 1.2), .35, 0)),
  's_iceburst': lambda v: mix((S('LedasLuzta33.ogg', .85, .9), .85, 0), (S(B + 'glass_breaking_04.ogg', .8, .6), .45, .02), (S(B + 'hit_06.ogg', .8, .3), .7, 0), (thump(120, 42, .34, .11), .8, 0)),
  's_ley': lambda v: mix((ring(LEY if v == 0 else [(f * 1.122, a) for f, a in LEY], .9, .22), .5, 0), (S('magical_5.ogg', 1.25, .6), .5, 0), (air(.4, 900, 3400, .3, 1.6), .3, 0)),
  's_leyburst': lambda v: mix((ring([(f / 2, a) for f, a in LEY] + LEY, 1.4, .42), .5, 0), (S('magical_7_0.ogg', 1.6, .8), .45, 0), (S(B + 'hit_07.ogg', .75, .4), .8, .02), (thump(90, 34, .5, .18), .95, .02)),
  's_wind': lambda v: mix((air([.36, .3][v], 700, 3600, .22, 1.3), .9, 0), (S(f'swosh-{["17", "31"][v]}.flac', 1.05, .35), .45, 0), (S(f'arrow-feathers-0{v + 1}.wav', 1.2, .16, hp=2500), .2, .03)),
  's_windburst': lambda v: mix((air(.75, 2600, 260, .07, .8), 1, 0), (air(.5, 500, 3000, .3, 1.4), .5, .03), (thump(120, 46, .34, .12), .75, 0)),
  's_twister': lambda v: mix(*[(air(.55, 380 + 60 * i, 1500 + 120 * i, .5, 1.6), .62, .24 * i) for i in range(6)], (air(1.8, 220, 500, .4, .8), .8, 0)),
  's_leaf': lambda v: mix((S(f'rustle{["05", "14"][v]}.flac', 1.15, .4, hp=500), .8, 0), (S('swosh-23.flac', 1.1, .3), .45, 0), (S('wood_02.ogg', 1.2, .1), .3, 0)),
  's_roots': lambda v: mix((S(B + 'wood_breaking_03.ogg', .75, .5), .8, 0), (S(B + 'breaking_01.ogg', .8, .6), .5, .03), (S('rustle09.flac', .9, .5), .45, 0), (thump(100, 40, .3, .1), .7, 0)),
  's_holy': lambda v: mix((ring(BELL, 1.2, .35), .5, 0), (S('magical_2.ogg', 1.3, .7), .35, 0), (air(.4, 800, 3200, .3), .3, 0)),
  's_holyburst': lambda v: mix((ring([(f / 2, a) for f, a in BELL] + BELL, 1.8, .6), .6, 0), (S('impact.4.ogg', .7, .3), .9, 0), (S('bong1.wav', .8, 1.0), .4, 0), (thump(90, 34, .5, .18), .95, 0)),
  's_shadow': lambda v: mix((S(['magical_1_0.ogg', 'magical_3.ogg'][v], 1.35, .5, lp=3500), .7, 0), (air(.42, 2600, 300, .5, 1.2), .6, 0), (S('blade_02.ogg', .8, .25), .2, .06)),
  's_shadowburst': lambda v: mix((S('teleport.wav', .8, .8), .8, 0), (S('magical_3.ogg', .8, .9, lp=3000), .5, 0), (S('sword.9.ogg', .85, .6, hp=900), .35, .02), (thump(85, 32, .5, .18), .95, 0)),
  's_ground': lambda v: mix((S(B + 'rock_breaking_01.ogg', .8, .8), .9, 0), (S('stones_03.ogg', .9, .7), .5, .05), (thump(90, 34, .4, .14), .95, 0)),
  's_groundburst': lambda v: mix((S(B + 'rock_breaking_02.ogg', .65, 1.0), .9, 0), (S('cannon_fire_0.ogg', 1.2, .6), .6, 0), (S('stones_02.ogg', .8, .8), .5, .1), (thump(80, 28, .6, .22), 1, 0)),
  's_chain': lambda v: mix((S(f'chain_0{[1, 3][v]}.ogg', 1.0, .55), .8, 0), (S('swosh-08.flac', .9, .3), .45, 0)),
  's_rope': lambda v: mix((pluck(120, .22, .4), .45, 0), (S('swosh-31.flac', 1.1, .3), .55, 0), (S('seax-unsheathe-01.wav', 1.2, .25), .35, .04)),
  's_roar': lambda v: mix((S('creature_roar_02.ogg', .8, 1.0), .8, 0), (S(B + 'hit_02.ogg', .7, .4), .6, 0), (thump(85, 34, .5, .18), .8, 0)),
  's_dash': lambda v: mix((air(.28, 3600, 500, .16, 1.0), .85, 0), (S(f'swosh-{["11", "25"][v]}.flac', 1.2, .25), .45, 0)),
  's_blink': lambda v: mix((S('teleport.wav', 1.7, .35), .5, 0), (air(.18, 900, 6000, .7, 1.6), .5, 0), (air(.2, 4200, 500, .1, 1.2), .6, .15)),
  's_shieldtoss': lambda v: mix((S('swosh-20.flac', .8, .4), .6, 0), (S('bong1.wav', 1.3, .4, dec=.1), .35, 0), (air(.4, 500, 1700, .5, 2.4), .5, 0)),
  's_guard': lambda v: mix((S('bong1.wav', .7, .8), .55, 0), (S('impact.9.ogg', .8, .25), .9, 0), (S('metal_01.ogg', .8, .4), .35, 0)),
  's_dice': lambda v: mix(*[(S(f'wood_0{1 + i % 5}.ogg', 1.7 + .1 * i, .07), .5, [0, .07, .13, .22, .34][i]) for i in range(5)], (S('item_coins_03.ogg', 1.1, .4), .4, .34)),
  's_flare': lambda v: mix((S('ignition.flac', 1.2, .6), .7, 0), (air(.6, 900, 4600, .5, 2.0), .45, .05)),
  's_heart': lambda v: mix((ring([(330, 1), (494, .8), (659, .6), (988, .3)], 1.1, .35), .45, 0), (S('rustle17.flac', 1.1, .5, hp=800), .35, 0), (S('magical_2.ogg', 1.1, .7), .3, 0)),
  's_breath': lambda v: mix((air(.55, 500, 1500, .55, .9), .7, 0), (pluck(82, .3, .2), .2, .3)),
}
def loud(x):                                            # the ear's measure, near enough: the loudest 60 ms above 200 Hz and what is under
    y = filt(x, hp=180); n = int(.06 * SR); e = np.sqrt(np.convolve(y * y, np.ones(n) / n, 'same')); return e.max() + 1e-9
def write(name, x, level):
    x = np.concatenate([x, np.zeros(200)]); x = x * (level / loud(x)); x = np.tanh(x * 1.05) / 1.05; pk = np.abs(x).max(); x = x / max(1, pk / .97); e = np.convolve(np.abs(x), np.ones(400) / 400, 'same'); end = len(e) - int(np.argmax(e[::-1] > .0016)); x = x[:min(len(x), end + 800)]; x[-300:] *= np.linspace(1, 0, 300)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', f'{OUT}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    return len(x) / SR
if __name__ == '__main__':
    tot = 0
    for tab, n, lv, wet in ((HITS, 3, .34, .05), (CRITS, 2, .40, .12), (CAST, 2, .30, .14)):
        for k, f in tab.items():
            if ONLY and k not in ONLY: continue
            one = tab is CAST and k in ('s_sheath', 's_knives', 's_bowheavy', 's_bowmany', 's_cannon', 's_fireburst', 's_iceburst', 's_leyburst', 's_windburst', 's_twister', 's_roots', 's_holy', 's_holyburst', 's_shadowburst', 's_ground', 's_groundburst', 's_rope', 's_roar', 's_blink', 's_shieldtoss', 's_guard', 's_dice', 's_flare', 's_heart', 's_breath')
            for v in range(1 if one else n): d = write(f'{k}{v + 1}', room(f(v), wet, .35 if tab is HITS else .6), lv); tot += 1
    print(tot, 'written')
