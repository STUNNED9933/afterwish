#!/usr/bin/env python3
"""(2.74.0) The sound of choosing each path on the creation page: assets/sfx/pick_<path>.mp3.

Ko Ko, 27 Dec 2026: "the select sound for the shadowdancer and assassin is off and lacks the necessary edginess that rogue players love"; "the sounds are also quite bad for all classes when you
select them in character creation". The ones of 2.68.0 were little scenes on a harp and a music box, in one channel, with nothing above 3 kHz and nothing below 100 Hz. These are blows: a breath
in, the path's own weapon, a drop you feel, and a dark hall after it. Two channels, made here (the cuts, the drops, the hall) round the recordings the game already has (ASSETS.md).
Still true from 26 Dec: no metal drawn along metal ("kind of painful"): nothing rings above 5 kHz for longer than a tenth of a second. Usage: python3 tools/sound/pathpicks.py [paths]"""
import subprocess, sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2]; SR = 44100; RNG = np.random.default_rng(11); LEN = 2.6
n_ = lambda s: int(s * SR); tt = lambda s: np.arange(n_(s)) / SR
def filt(a, lo=0, hi=0, n=2):
    S = np.fft.rfft(a, len(a) * 2); f = np.fft.rfftfreq(len(a) * 2, 1 / SR) + 1e-9
    if hi: S = S / np.sqrt(1 + (f / hi) ** (2 * n))
    if lo: S = S / np.sqrt(1 + (lo / f) ** (2 * n))
    return np.fft.irfft(S)[:len(a)]
sat = lambda a, k: np.tanh(a * k) / np.tanh(k)
norm = lambda a: a / (np.abs(a).max() + 1e-9)
def smooth(k): k = np.clip(k, 0, 1); return k * k * (3 - 2 * k)

class Mix:
    def __init__(s): s.x = np.zeros((2, n_(LEN))); s.wet = np.zeros((2, n_(LEN)))
    def put(s, a, at=0, vol=1, pan=0, wet=.25, to=None):
        """pan: -1 left to 1 right; `to`: where it has flown to by its end"""
        i = n_(at); e = min(s.x.shape[1], i + len(a)); a = a[:e - i] * vol; p = np.full(len(a), pan) if to is None else np.linspace(pan, to, len(a)); th = (p + 1) * np.pi / 4; q = np.stack([np.cos(th) * a, np.sin(th) * a]) * 1.2
        s.x[:, i:e] += q; s.wet[:, i:e] += q * wet; return s

# --- what they are made of
def rec(name, rate=1, lo=0, hi=0, rev=False, dur=0):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', '0', '-i', str(R / f'assets/sfx/{name}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, 'f4').astype(float)
    a = a[max(0, np.argmax(np.abs(a) > np.abs(a).max() * .03) - 40):]
    if rate != 1: a = np.interp(np.arange(0, len(a) - 1, rate), np.arange(len(a)), a)
    if lo or hi: a = filt(a, lo, hi)
    if dur: a = a[:n_(dur)] * (1 - smooth(np.linspace(-1, 1, len(a[:n_(dur)]))))
    return norm(a[::-1] if rev else a)
def drop(f0=150, f1=36, dur=.9, fall=16, grit=1.6):
    """the blow under it: a fall in pitch into the floor"""
    t = tt(dur); f = f1 + (f0 - f1) * np.exp(-t * fall); a = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2 / dur) * smooth(t / .003); return norm(sat(a, grit))
def cut(dur=.13, f0=900, f1=6500, q=.55, edge=.35):
    """a blade through air, close: a band of noise that races up and shuts, with a hard front"""
    t = np.linspace(0, 1, n_(dur)); w = RNG.standard_normal(len(t)); f = f0 * (f1 / f0) ** smooth(t * 1.15); ph = 2 * np.pi * np.cumsum(f) / SR
    lo = filt(w, 0, f0 * q); a = lo * np.cos(ph) * 1.6 + filt(RNG.standard_normal(len(t)), f0 * 2, 9000) * edge; return norm(a * np.sin(np.pi * t ** .62) ** 1.7)
def crack(dur=.05, lo=1500, hi=9000, fall=90): t = tt(dur); return norm(filt(RNG.standard_normal(len(t)), lo, hi) * np.exp(-t * fall))
def suck(dur=.3, lo=300, hi=5200, p=2.6):
    """a breath in"""
    t = np.linspace(0, 1, n_(dur)); a = RNG.standard_normal(len(t)); return norm((filt(a, lo, hi * .4) * (1 - t) + filt(a, lo, hi) * t) * t ** p * (1 - smooth((t - .97) / .03)))
def wind(dur, f=700, wob=3., width=.5, seed=0):
    t = tt(dur); k = np.linspace(0, 1, len(t)); c = f * (1 + .55 * np.sin(2 * np.pi * wob * t + seed)); ph = 2 * np.pi * np.cumsum(c) / SR; a = filt(RNG.standard_normal(len(t)), 0, f * width) * np.cos(ph) + .25 * filt(RNG.standard_normal(len(t)), 200, 3000); return norm(a * np.sin(np.pi * k ** .7) ** 1.3)
def growl(f=41, dur=.9, bright=900, grit=5, bend=0, fall=3.2):
    """a bass with teeth"""
    t = tt(dur); a = 0
    for d in (-.35, 0, .4): ph = np.cumsum(f * (1 + d / 60) * (1 + bend * np.exp(-t * 7))) / SR; a = a + 2 * (ph % 1) - 1
    a = sat(a / 3, grit); m = np.exp(-t * fall); return norm((filt(a, 30, bright) * m + filt(a, 30, bright * .3) * (1 - m)) * smooth(t / .012) * np.exp(-t * fall * .8))
def ring(fs, dur=.8, fall=5, bend=0):
    """struck: partials that are not a tune, the high ones gone first"""
    t = tt(dur); a = 0
    for i, f in enumerate(fs): a = a + np.sin(2 * np.pi * f * (t + bend * t * t) + i) * np.exp(-t * fall * (1 + (f / 900) ** 1.1)) / (1 + i * .35)
    return norm(a * smooth(t / .002))
def swell(notes, dur=1.2, bright=1600, at=.25, breath=.12):
    """many voices, far off"""
    t = tt(dur); a = 0
    for m in notes:
        f = 440 * 2 ** ((m - 69) / 12)
        for d in (-.09, -.04, .03, .08): a = a + np.sin(2 * np.pi * f * (1 + d / 12) * t + 5 * d * 60 + .6 * np.sin(2 * np.pi * 5 * t + d * 40)) + .45 * np.sin(4 * np.pi * f * (1 + d / 14) * t + d * 90) + .2 * np.sin(6 * np.pi * f * t + d * 9)
    a = norm(a) + breath * filt(RNG.standard_normal(len(t)), 600, 4000); return norm(filt(a, 90, bright) * smooth(t / at) * (1 - smooth((t - dur * .5) / (dur * .5))))
def arcs(dur=.5, n=26, lo=900, hi=7000):
    a = np.zeros(n_(dur))
    for _ in range(n): i = int(RNG.random() ** 1.3 * (len(a) - 900)); k = crack(.004 + RNG.random() * .014, lo, hi, 160); a[i:i + len(k)] += k[:len(a) - i] * RNG.random() ** 2
    t = tt(dur); return norm(a + .22 * sat(np.sin(2 * np.pi * 100 * t) * filt(RNG.standard_normal(len(t)), 500, 3500), 2) * np.exp(-t * 5))
def gravel(dur=.6, n=40, lo=200, hi=2600):
    a = np.zeros(n_(dur))
    for _ in range(n): i = int(RNG.random() ** 1.6 * (len(a) - 2000)); k = crack(.012 + RNG.random() * .03, lo, hi * (.4 + RNG.random()), 70); a[i:i + len(k)] += k[:len(a) - i] * RNG.random()
    return norm(a)
def whale(dur=1.3, a0=190, a1=330, a2=120):
    t = np.linspace(0, 1, n_(dur)); f = np.interp(t, [0, .28, .55, 1], [a0, a1, a1 * .9, a2]) * (1 + .012 * np.sin(2 * np.pi * 5.5 * t * dur)); ph = 2 * np.pi * np.cumsum(f) / SR
    a = np.sin(ph + .9 * np.sin(ph)) + .5 * np.sin(2 * ph + .5) + .22 * np.sin(3 * ph); return norm(filt(a, 80, 1500) * np.sin(np.pi * t ** .8) ** .8)
def wire(f, dur=.5, bend=.02):
    t = tt(dur); a = 0
    for k in range(1, 12): a = a + np.sin(2 * np.pi * f * k * np.sqrt(1 + .0007 * k * k) * (t - bend * np.exp(-t * 30) / 6)) * np.exp(-t * (3.5 + k * 2.2)) / k ** .8
    return norm(sat(norm(a), 1.8) * smooth(t / .001))

# --- each path
def berserker(m):
    m.put(suck(.16, 120, 1800), 0, .35, 0, .3)
    for at, v, p, q in ((.13, .75, -.7, .7), (.24, .85, .7, -.7), (.38, 1.15, -.5, .5)): m.put(cut(.17, 420, 3800, .9, .5), at, v, p, .3, q); m.put(rec('hb_claw1', .8), at + .03, v * .55, q * .4, .25); m.put(drop(170, 52, .28, 26, 3), at + .04, v * .55)
    m.put(drop(190, 34, 1.1, 13, 3.4), .43, 1.35, 0, .2); m.put(growl(36.7, 1.3, 1300, 7, .35, 2.4), .42, .8, 0, .4); m.put(rec('s_roar1', .72, 60, 3200), .44, .8, 0, .5); m.put(gravel(.7, 50, 120, 1800), .46, .4, .2, .5)
def bulwark(m):
    m.put(suck(.22, 90, 1500), 0, .5, 0, .4); m.put(drop(140, 32, 1.3, 11, 2.6), .22, 1.45, 0, .25); m.put(rec('k_plate_heavy1', .62), .215, 1.0, -.15, .5); m.put(rec('slam_rock', .7), .22, .9, .1, .4)
    m.put(ring([131, 187, 263, 342, 471, 617, 890], 1.5, 2.6), .225, .75, 0, .6); m.put(crack(.05, 700, 6000), .22, .5, 0, .3); m.put(swell([50, 57, 62, 66, 69], 1.7, 2300, .18), .28, .62, 0, .8); m.put(gravel(.6, 34, 150, 1500), .27, .35, -.3, .5)
def samurai(m):
    m.put(rec('metalClick', 1.05, 200, 5200), .0, .42, -.2, .35); m.put(suck(.17, 900, 6000, 4), .12, .22, 0, .3); m.put(cut(.085, 1800, 8200, .4, .5), .285, 1.15, -.95, .45, .95); m.put(crack(.03, 2500, 9500, 150), .335, .55, .2, .4)
    m.put(ring([438, 663, 1010, 1490], 1.5, 3.2), .34, .26, .3, .9); m.put(drop(120, 40, 1.1, 14, 1.8), .52, 1.25, 0, .5); m.put(rec('k_wood_medium1', .55), .52, .4, 0, .7); m.put(wind(1.1, 420, 1.1, .7), .62, .16, -.4, .6, .5)
def sharpshooter(m):
    m.put(rec('creak1', .95, 90, 2600, dur=.24), 0, .5, -.6, .2); m.put(suck(.2, 200, 3500), .03, .45, -.4, .3); m.put(rec('s_bowheavy1', .9), .22, .9, -.5, .3); m.put(drop(210, 60, .3, 24, 2.4), .22, .8)
    m.put(cut(.2, 700, 4600, .8, .3), .23, 1.0, -.8, .35, 1); m.put(rec('s_fire1', .85), .24, .6, -.4, .4, .9); m.put(drop(150, 33, 1.1, 12, 3), .45, 1.25, .3, .4); m.put(rec('s_fireburst1', .75), .44, 1.0, .35, .5); m.put(rec('s_roar1', .55, 50, 1300), .47, .4, .3, .7); m.put(gravel(.7, 40, 500, 4200), .53, .22, .2, .5)
def windrunner(m):
    m.put(wind(.55, 520, 2.6, .6), 0, .75, -.9, .4, .8); m.put(wind(.5, 900, 3.4, .5, 2), .16, .6, .9, .4, -.7); m.put(suck(.3, 500, 7000, 3), .2, .35, 0, .3)
    for i, at in enumerate((.47, .535, .60)): m.put(cut(.09, 1500, 7000, .45, .4), at, .75 + i * .1, (-.8, .8, -.3)[i], .35, (.5, -.5, .6)[i]); m.put(rec('s_bow1', 1.1), at, .4, 0, .3)
    m.put(drop(160, 44, .9, 15, 1.8), .60, 1.0, 0, .35); m.put(rec('s_windburst1', .8), .59, .95, 0, .5); m.put(swell([62, 69, 74], 1.4, 2600, .12, .5), .62, .3, 0, .9)
def grovekeeper(m):
    m.put(rec('s_roots1', .7), 0, .7, -.4, .4, .4); m.put(growl(49, .7, 420, 3, -.2, 2), 0, .5, 0, .3); m.put(rec('creak3', .6, 80, 2200), .1, .4, .5, .5); m.put(suck(.3, 150, 2600), .2, .4, 0, .4)
    m.put(drop(130, 35, 1.2, 11, 2.4), .50, 1.3, 0, .3); m.put(rec('k_wood_medium3', .5), .5, .75, -.2, .5); m.put(gravel(.55, 60, 250, 3000), .48, .5, .3, .5); m.put(rec('s_leaf1', .8), .52, .5, .5, .5); m.put(swell([45, 52, 57, 64], 1.8, 1500, .3, .35), .5, .7, 0, .9); m.put(whale(1.1, 300, 420, 240), .62, .16, -.3, 1)
def assassin(m):
    m.put(suck(.36, 60, 2600, 3), 0, .75, 0, .35); m.put(drop(62, 40, .16, 20, 2), .02, .5); m.put(drop(62, 40, .16, 20, 2), .17, .42)   # a heart, twice, in the dark
    m.put(cut(.075, 1300, 7600, .5, .65), .375, 1.15, -1, .3, .6); m.put(cut(.085, 1100, 8200, .5, .7), .455, 1.3, 1, .3, -.6); m.put(rec('hb_cross1', .9), .47, .6, 0, .3); m.put(crack(.035, 1800, 9000, 120), .50, .6, 0, .3)
    m.put(drop(240, 30, 1.3, 15, 5), .505, 1.4, 0, .22); m.put(growl(32.7, 1.5, 1900, 10, .9, 2.6), .505, .95, 0, .35); m.put(rec('s_shadow2', .55, 60, 2400), .52, .55, .3, .8); m.put(suck(.5, 300, 3500, 1.4)[::-1], .55, .28, -.3, .9)
def shadowdancer(m):
    m.put(suck(.2, 500, 7000, 3), 0, .5, 0, .3)
    for i, at in enumerate((.19, .245, .29, .33, .365, .395, .42)): m.put(cut(.06, 1700 + 160 * i, 8600, .42, .6), at, .62 + .07 * i, (-1, .9, -.7, .7, -.4, .4, 0)[i], .28, (.3, -.3, .5, -.5, .8, -.8, 0)[i]); m.put(crack(.012, 2500, 9500, 300), at + .028, .3, (.5, -.5)[i % 2], .25)
    b = drop(210, 33, 1.2, 14, 4.5); g = growl(36.7, 1.3, 2400, 9, .6, 2.4); gate = .35 + .65 * (np.sin(2 * np.pi * 17 * tt(1.3)) > -.2); gate = filt(gate, 0, 240); m.put(b, .46, 1.35, 0, .2); m.put(g * gate[:len(g)], .46, .9, 0, .35)   # (the bass stutters: seven of them, and none is there)
    m.put(rec('k_glass_light1', .6), .455, .75, -.3, .5); m.put(rec('dd_glass1', .7, 200, 7000), .47, .5, .4, .6); m.put(rec('s_shadowburst1', .8), .46, .75, 0, .5); m.put(suck(.34, 400, 6000, 3), 1.0, .22, .6, .6, -.6); m.put(cut(.07, 1500, 7800, .45, .5), 1.34, .5, .9, .6, -.9)
def corsair(m):
    m.put(rec('metalLatch', .85, 150, 5500), 0, .6, -.3, .25); m.put(rec('metalClick', .75, 150, 5000), .15, .65, .3, .25); m.put(suck(.16, 300, 3000), .2, .25)
    m.put(crack(.06, 400, 9500, 70), .38, 1.2, 0, .5); m.put(rec('s_gun1', .85), .38, 1.1, 0, .45); m.put(rec('s_cannon1', .8), .38, 1.0, 0, .5); m.put(drop(260, 36, 1.0, 18, 4), .38, 1.4, 0, .3); m.put(gravel(.5, 30, 300, 2600), .42, .3, .3, .5)
    m.put(cut(.3, 5200, 1500, .25, .1), .47, .3, -.2, .7, 1); m.put(rec('coin_coin2', .9, 200, 5200), .86, .3, .5, .6); m.put(rec('coin_coin3', .8, 200, 5200), 1.02, .22, -.4, .7)
def pyromancer(m):
    m.put(suck(.4, 70, 3200, 2.4), 0, .8, 0, .3); m.put(rec('s_fire2', 1.1, rev=True, dur=.38), .02, .4, 0, .3); m.put(drop(170, 32, 1.4, 10, 3.2), .40, 1.45, 0, .25); m.put(rec('s_fireburst1', .62), .39, 1.15, -.2, .5, .2); m.put(rec('s_fireburst1', .9), .43, .7, .5, .4)
    m.put(growl(43.6, 1.2, 800, 5, .3, 2.2), .41, .55, 0, .4); m.put(gravel(1.2, 90, 700, 5200), .46, .34, .3, .4); m.put(wind(1.2, 260, 5, .9), .42, .5, -.4, .5, .4); m.put(whale(.8, 520, 980, 760), .60, .13, .2, 1)
def frostbinder(m):
    for i, at in enumerate((0, .09, .16, .215, .26, .295)): m.put(rec(f'k_glass_light{1 + i % 5}', .55 + .07 * i, 150, 7500), at, .4 + .08 * i, (-.8, .6, -.4, .8, -.6, .3)[i], .4); m.put(crack(.02, 900, 7000, 160), at, .3, 0, .3)
    m.put(drop(150, 36, 1.2, 13, 2.6), .37, 1.3, 0, .3); m.put(rec('s_iceburst1', .7), .365, 1.15, 0, .5); m.put(rec('dd_glass2', .6, 150, 7000), .38, .7, -.4, .6); m.put(crack(.05, 1500, 9500, 80), .37, .6, 0, .4); m.put(wind(1.5, 620, 1.6, .35, 1), .42, .42, .6, .7, -.6); m.put(swell([57, 64, 71], 1.6, 2600, .3, .4), .45, .26, 0, 1)
def leymage(m):
    t = tt(.5); up = sat(np.sin(2 * np.pi * np.cumsum(70 * 2 ** (t / .5 * 3)) / SR) * (t / .5) ** 1.6, 2.5); m.put(norm(filt(up, 60, 3200)), 0, .42, 0, .4); m.put(arcs(.5, 34), 0, .5, -.7, .3, .7); m.put(suck(.42, 200, 5000), .06, .45)
    m.put(drop(230, 34, 1.3, 13, 4), .49, 1.4, 0, .25); m.put(growl(49, 1.4, 2600, 7, 0, 2), .49, .65, -.3, .4); m.put(growl(73.4, 1.4, 2600, 7, 0, 2), .49, .5, .3, .4); m.put(arcs(.9, 60, 700, 6500), .49, .8, .8, .4, -.8); m.put(rec('s_leyburst1', .75), .48, .9, 0, .5); m.put(swell([50, 57, 62, 65], 1.6, 2400, .1), .5, .4, 0, .9)
def whalesinger(m):
    m.put(whale(1.05, 170, 320, 210), 0, .75, -.5, 1, .1); m.put(filt(RNG.standard_normal(n_(.6)), 60, 700) * np.linspace(0, 1, n_(.6)) ** 2 * .3, 0, .6, 0, .4); m.put(drop(120, 30, 1.5, 9, 2.4), .58, 1.4, 0, .35)
    s = filt(RNG.standard_normal(n_(1.1)), 180, 3800) * np.exp(-tt(1.1) * 4.6) * smooth(tt(1.1) / .02); m.put(norm(s), .57, .95, 0, .5); m.put(rec('hb_splash1', .6), .57, .9, .3, .5); m.put(rec('hb_splash2', .75), .64, .6, -.6, .5)
    for i in range(16): f = 320 + 900 * RNG.random(); t = tt(.07); m.put(np.sin(2 * np.pi * np.cumsum(f * (1 + 6 * t)) / SR) * np.exp(-t * 50), .75 + RNG.random() * .75, .12, RNG.random() * 2 - 1, .7)
    m.put(whale(1.2, 95, 150, 70), .8, .5, .4, 1)
def soulstitcher(m):
    for i, (at, f) in enumerate(((0, 98), (.12, 131), (.21, 185), (.28, 262))): m.put(wire(f, .7, .05), at, .55 + .08 * i, (-.9, .8, -.5, .5)[i], .4); m.put(cut(.05, 2200, 7000, .4, .4), at - .0, .3, (-.9, .8, -.5, .5)[i], .3, 0)
    m.put(suck(.26, 400, 6000, 3), .2, .5); m.put(crack(.03, 1500, 9500, 130), .46, .9, 0, .4)
    for f, p in ((98, -.8), (138.6, .8), (196, -.3), (277, .4)): m.put(wire(f, 1.1, .16), .46, .5, p, .6)
    m.put(drop(200, 34, 1.2, 14, 3.6), .465, 1.35, 0, .25); m.put(growl(34.6, 1.2, 1200, 7, .5, 2.6), .465, .65, 0, .4); m.put(rec('k_soft_heavy4', .7), .46, .7, 0, .3); m.put(suck(.5, 300, 3500, 1.4)[::-1], .5, .22, .3, .8)
def dawnwing(m):
    for at, v in ((0, .6), (.2, .85)): w = filt(RNG.standard_normal(n_(.24)), 60, 1500) * np.sin(np.pi * np.linspace(0, 1, n_(.24)) ** .55) ** 2; m.put(norm(w), at, v, -.4, .35, .4); m.put(drop(90, 48, .2, 20, 1.5), at + .05, v * .6)
    m.put(suck(.24, 400, 7000, 3), .24, .5); m.put(cut(.12, 900, 6200, .6, .5), .44, 1.1, -.9, .35, .3); m.put(drop(180, 33, 1.3, 12, 3), .52, 1.4, 0, .25); m.put(rec('s_holyburst1', .8), .51, .85, 0, .5); m.put(crack(.06, 700, 9000, 70), .52, .7, 0, .4)
    m.put(ring([196, 294, 441, 588, 790], 1.4, 2.6), .52, .4, .2, .7); m.put(swell([50, 57, 62, 66, 69, 74], 1.8, 3000, .07), .53, .75, 0, .9); m.put(gravel(.5, 26, 200, 2000), .54, .3, 0, .5)
PATHS = [berserker, bulwark, samurai, sharpshooter, windrunner, grovekeeper, assassin, shadowdancer, corsair, pyromancer, frostbinder, leymage, whalesinger, soulstitcher, dawnwing]

T = tt(1.7); HALL = np.stack([filt(np.random.default_rng(s).standard_normal(len(T)), 120, 4600) * np.exp(-T * 4.4) * smooth(T / .02) for s in (3, 4)]); HALL /= np.sqrt((HALL ** 2).sum(1, keepdims=True))
BAND = [120, 480, 1700, 5200]; BAL = (.30, .26, .22, .165, .055)   # how much of each sound lies under 120 Hz, to 480, to 1.7k, to 5.2k, and over: felt, but it must cut on a laptop too
TILT = dict(assassin=(.8, .9, 1.05, 1.3, 1.2), shadowdancer=(.75, .85, 1.05, 1.35, 1.35), samurai=(.8, .8, 1.0, 1.3, 1.4), windrunner=(.6, .9, 1.1, 1.3, 1.4), bulwark=(1.15, 1.2, 1, .7, .6), whalesinger=(1.0, 1.35, 1, .7, .7), grovekeeper=(.95, 1.2, 1.1, .8, .7), soulstitcher=(.8, 1.1, 1.2, 1, .9))
def balance(x, name):
    """five bands brought to their shares by one smooth curve"""
    N = x.shape[1]; f = np.fft.rfftfreq(2 * N, 1 / SR) + 1e-6; S = np.fft.rfft(x, 2 * N, axis=1); want = np.array(BAL) * np.array(TILT.get(name, (1,) * 5)); want /= want.sum(); ed = [0, *BAND, 14000]; mid = [70, 260, 900, 3000, 7500]; g = np.zeros(5)
    for _ in range(8):
        c = np.interp(np.log(f), np.log(mid), g); E = np.array([(np.abs(S * np.exp(c))[:, (f >= a) & (f < b)] ** 2).sum() for a, b in zip(ed, ed[1:])]); g += .5 * np.log(want / (E / E.sum())) * .8; g -= g.max(); g = np.clip(g, -3.2, 0)
    return np.fft.irfft(S * np.exp(np.interp(np.log(f), np.log(mid), g)), axis=1)[:, :N]
def master(m, name=''):
    N = m.x.shape[1]; pre = n_(.018); w = np.stack([np.fft.irfft(np.fft.rfft(m.wet[c], 2 * N) * np.fft.rfft(HALL[c], 2 * N))[:N] for c in (0, 1)]); w = np.concatenate([np.zeros((2, pre)), w[:, :-pre]], 1)
    x = balance(m.x + .62 * w, name); x = np.stack([filt(c, 26, 13500) for c in x])
    lowm = np.stack([filt(c, 0, 120, 3) for c in x]); x = x - lowm + lowm.mean(0)   # (the floor of it is in the middle)
    t = np.arange(N) / SR; x *= 1 - smooth((t - 1.75) / .8)
    # one loudness (the loudest third of a second, without the lowest octaves: as test/classpick.test.mjs measures it), and a ceiling; twice, since the ceiling takes some of the loudness
    f = np.fft.rfftfreq(2 * N, 1 / SR) + 1e-6; hpf = 1 / np.sqrt(1 + (150 / f) ** 2); q = n_(.33)
    for want, top in ((-18.6, .62), (-18.6, .62), (-18.6, .66)):
        k = np.fft.irfft(np.fft.rfft(x.mean(0), 2 * N) * hpf)[:N]; e = 10 * np.log10(np.convolve(k ** 2, np.ones(q) / q, 'valid').max()); x = x * 10 ** ((want - e) / 20)
        win = n_(.004); g = np.lib.stride_tricks.sliding_window_view(np.pad(np.abs(x).max(0), (win, win)), 2 * win + 1).max(1); need = np.minimum(1, top / np.maximum(g, 1e-6)); rel = need.copy(); a = np.exp(-1 / (.07 * SR))
        for i in range(1, N): rel[i] = min(need[i], 1 - (1 - rel[i - 1]) * a)
        x = x * rel
    return x
if __name__ == '__main__':
    for fn in PATHS:
        p = fn.__name__
        if sys.argv[1:] and p not in sys.argv[1:]: continue
        RNG = np.random.default_rng(sum(map(ord, p))); m = Mix(); fn(m); x = master(m, p); out = R / f'assets/sfx/pick_{p}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '128k', '-map_metadata', '-1', str(out)], input=x.T.astype('f4').tobytes(), check=True)
        S = np.abs(np.fft.rfft(x.mean(0))) ** 2; f = np.fft.rfftfreq(x.shape[1], 1 / SR); en = np.convolve(x.mean(0) ** 2, np.ones(441) / 441, 'same'); hit = en.argmax() / SR
        print(f'{p:13s} peak {np.abs(x).max():.2f} hit at {hit:.2f}s centroid {(S*f).sum()/S.sum():5.0f} <120Hz {S[f<120].sum()/S.sum():.2f} 1-5k {S[(f>1000)&(f<5000)].sum()/S.sum():.2f} >5k {S[f>5000].sum()/S.sum():.3f} wide {np.std(x[0]-x[1])/np.std(x[0]+x[1]):.2f} {out.stat().st_size//1024} KB')
