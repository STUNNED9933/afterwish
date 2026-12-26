#!/usr/bin/env python3
"""(2.68.0) The sound of each of the twelve paths on the creation page: assets/sfx/pick_<path>.mp3.

Ko Ko, 26 Dec 2026: "The selection sound should be unique, the current ones are generic and do not sound good, especially rogue as the sound of metal rubbing together sounds kind of painful.
Hearing the bright clicking sound on top of the class specific sounds also gets annoying quickly". Each is one small scene of its own: a few recordings the game already has (credited in ASSETS.md) and
a short phrase on an instrument that suits the path, timed to what is drawn for it (src/ui/pathentry.js), mixed here once so that all twelve are one loudness and nothing in them is shrill (`hi`: the
share of the sound above 5 kHz, held under a tenth; test/classpick.test.mjs). Usage: python3 tools/sound/pathpicks.py [paths]"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2]; SR = 44100
IDX = json.loads((R / 'assets/sound/index.json').read_text())

def load(p):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', '0', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, 'f4').astype(float)
    on = np.argmax(np.abs(a) > np.abs(a).max() * .02); return a[max(0, on - 60):]
def speed(a, r): return np.interp(np.arange(0, len(a) - 1, r), np.arange(len(a)), a) if r != 1 else a
def low(a, hz, n=2):
    S = np.fft.rfft(a, len(a) * 2); f = np.fft.rfftfreq(len(a) * 2, 1 / SR); return np.fft.irfft(S / np.sqrt(1 + (f / hz) ** (2 * n)))[:len(a)]
def env(a, dur, rel): n = int(dur * SR); m = int(rel * SR); a = a[:n + m].copy(); k = len(a) - n; a[n:] *= np.linspace(1, 0, k) ** 2 if k > 0 else 1; return a

def rec(name, at, vol, rate=1, cut=6000, dur=0, atk=0):
    a = low(speed(load(R / f'assets/sfx/{name}.mp3'), rate), cut * 1.7); a -= .6 * low(a, 220); a /= np.abs(a).max(); vol *= 1.5
    if dur: a = env(a, dur * .6, dur * .4)
    if atk: n = int(atk * SR); a[:n] *= np.linspace(0, 1, n) ** 1.5
    return at, a * vol
def note(inst, midi, at, vol, dur=.5, rel=.5, cut=9000, atk=0):
    s = min(IDX[inst], key=lambda m: abs(m - midi)); a = low(speed(load(R / f'assets/sound/{inst}/{s}.mp3'), 2 ** ((midi - s) / 12)), cut); a /= np.abs(a).max(); a = env(a, dur, rel)
    if atk: n = int(atk * SR); a[:n] *= np.linspace(0, 1, n)
    return at, a * vol
def run(inst, notes, at, step, vol, **k): return [note(inst, m, at + i * step, vol * (1 + .12 * i), **k) for i, m in enumerate(notes)]

# layers, and how much of the hall is heard round them
P = {
  # three blows of a war drum, each nearer, and a horn that growls under the last
  'berserker': (.22, lambda: [note('taiko', 40, 0, .5, .3), note('taiko', 40, .09, .7, .3), note('taiko', 36, .19, 1.15, .7, .6), rec('s_greatswing1', .10, .5, .8, 3200), note('horn', 53, .19, .46, .5, .5, 3200), note('horn', 60, .19, .42, .5, .5, 3200), note('horn', 48, .19, .34, .5, .5, 2600), rec('k_soft_heavy2', .19, .7, .8)]),
  # a gate set down; two horns stand on it
  'bulwark': (.34, lambda: [rec('dropLeather', 0, .3, .8, 3000), rec('k_soft_heavy4', .12, .9, .75), rec('s_guard1', .10, .42, .8, 2600), note('timp', 41, .12, .8, .8, .7), note('horn', 53, .14, .46, .7, .6, 2400), note('horn', 60, .14, .40, .7, .6, 2400), note('horn', 65, .32, .34, .6, .6, 2400)]),
  # cloth; one plucked string, and after a breath two more
  'samurai': (.36, lambda: [rec('cloth2', 0, .42, 1.1), note('woodblock', 62, .06, .26, .2, .2, 3500), note('nylon', 57, .06, .8, .5, .7), note('harp', 69, .31, .62, .5, .8), note('nylon', 70, .40, .55, .2, .4), note('harp', 64, .50, .60, .8, .9), rec('s_leaf1', .30, .20, .9, 4500)]),
  # the string drawn, held... and let go
  'sharpshooter': (.24, lambda: [rec('creak1', 0, .30, .82, 2600, .5, .1), note('tremolo', 52, 0, .22, .46, .06, 3000, .3), note('pizz', 45, .52, .9, .3, .5), rec('s_bowheavy1', .50, .85, .95, 4200), note('pizz', 57, .53, .5, .3, .5), rec('chop', .80, .30, .8, 3200)]),
  # a gust, and a flute that runs up it
  'windrunner': (.36, lambda: [rec('s_windburst1', 0, .42, .85, 3600, 0, .08), *run('flute', [69, 74, 76, 81], .06, .085, .36, dur=.09, rel=.12), note('flute', 78, .42, .42, .28, .4), note('harp', 62, .06, .42, .6, .7), note('harp', 66, .42, .34, .6, .7)]),
  # wood that bends, and a harp climbing with it
  'grovekeeper': (.34, lambda: [rec('s_roots1', 0, .40, .8, 2600), rec('creak3', .05, .16, .75, 2400), *run('harp', [50, 57, 62, 66, 69, 74], .05, .105, .5, dur=.5, rel=.8), note('recorder', 78, .72, .22, .22, .3), note('woodblock', 50, .05, .3, .2, .2, 2500)]),
  # the light goes; two soft cuts of air; nothing after
  'assassin': (.30, lambda: [rec('s_shadow2', 0, .52, .72, 2200, 0, .06), note('cello', 38, .02, .44, .55, .5, 1600, .12), note('cello', 45, .02, .26, .55, .5, 1600, .12), rec('whoosh_swing2', .42, .52, 1.05, 3400), rec('whoosh_swing3', .54, .46, .9, 3200), note('pizz', 41, .46, .80, .2, .4, 3500), note('pizz', 38, .58, .86, .4, .5, 3500)]),
  # a fan opened, blade by blade, like a music box, and shut
  'shadowdancer': (.36, lambda: [rec('cloth4', 0, .32, 1.15, 4500), *run('celesta', [66, 69, 73, 76, 81], .04, .055, .40, dur=.4, rel=.7), note('celesta', 78, .42, .40, .4, .8), rec('cloth1', .74, .36, 1.2, 4500), note('harp', 54, .04, .44, .7, .7), note('pizz', 61, .78, .5, .2, .4)]),
  # a coin tossed; three strings while it turns; the shot
  'corsair': (.24, lambda: [note('tinkle', 84, 0, .20, .3, .4, 4200) if 'tinkle' in IDX and 84 in IDX['tinkle'] else note('glock', 79, 0, .14, .2, .5, 4000), *run('nylon', [52, 59, 64], .10, .10, .5, dur=.3, rel=.4), rec('s_gun1', .62, .62, 1.0, 3000), rec('k_soft_heavy1', .62, .45, 1.1), note('nylon', 57, .66, .62, .5, .7), note('nylon', 64, .68, .5, .5, .7), note('nylon', 69, .70, .45, .5, .7)]),
  # fire that takes the whole wall
  'pyromancer': (.26, lambda: [rec('s_fireburst1', 0, .78, .85, 3600, 0, .03), note('timp', 45, .03, .55, .6, .6), note('tremolo', 57, .03, .24, .6, .5, 3200, .1), note('tremolo', 64, .16, .26, .5, .5, 3200, .1), note('horn', 57, .28, .30, .4, .5, 2200)]),
  # ice that grows, note by note, and lets go
  'frostbinder': (.40, lambda: [rec('s_iceburst1', .80, .26, .9, 3200), *run('celesta', [83, 78, 74, 71], .02, .13, .30, dur=.5, rel=.9, cut=5000), note('strings', 59, .0, .20, .7, .6, 2600, .25), note('strings', 66, .0, .16, .7, .6, 2600, .25), note('harp', 59, .56, .5, .6, .9)]),
  # the circle closes, and the ley answers
  'leymage': (.40, lambda: [rec('s_ley1', 0, .30, .8, 2800, 0, .1), *run('harp', [62, 66, 69, 73], .04, .11, .36, dur=.4, rel=.8), note('choir', 62, .50, .34, .5, .7, 3500, .1), note('choir', 69, .50, .30, .5, .7, 3500, .1), note('choir', 54, .50, .28, .5, .7, 3500, .1), note('timp', 38, .52, .55, .6, .6), rec('bookFlip2', 0, .22, .9, 4500)]),
}
rng = np.random.default_rng(7); T = np.arange(int(1.1 * SR)) / SR
HALL = low(rng.standard_normal(len(T)) * np.exp(-T * 6.5), 3200); HALL /= np.sqrt((HALL ** 2).sum())

def mix(path):
    wet, f = P[path]; L = [(int(at * SR), a) for at, a in f()]; n = max(i + len(a) for i, a in L); x = np.zeros(int(2.1 * SR) + 1); n = min(n, int(1.55 * SR))
    for i, a in L: e = min(len(x), i + len(a)); x[i:e] += a[:e - i]
    h = np.fft.irfft(np.fft.rfft(x, 2 * len(x)) * np.fft.rfft(HALL, 2 * len(x)))[:len(x)]; x = x + h * wet
    x = low(x, 9500); x -= x.mean(); t = np.arange(len(x)) / SR; x *= 1 - np.clip((t - 1.35) / .7, 0, 1) ** 1.2
    # one loudness: the loudest third of a second, weighed roughly as an ear does (the lowest octaves count for little)
    S = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR); w = np.fft.irfft(S * (fr / 150) / np.sqrt(1 + (fr / 150) ** 2), len(x)); m = int(.33 * SR); e = np.sqrt(np.convolve(w ** 2, np.ones(m) / m, 'valid').max())
    x *= .115 / e; p = np.abs(x).max()
    if p > .6: x = np.where(np.abs(x) > .4, np.sign(x) * (.4 + .2 * np.tanh((np.abs(x) - .4) / .2)), x)
    return x

if __name__ == '__main__':
    for p in sys.argv[1:] or P:
        x = mix(p); out = R / f'assets/sfx/pick_{p}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', '-map_metadata', '-1', str(out)], input=x.astype('f4').tobytes(), check=True)
        S = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); print(f'{p:14s} peak {np.abs(x).max():.2f}  centroid {(S * f).sum() / S.sum():5.0f}  over 5 kHz {S[f > 5000].sum() / S.sum():.3f}  1 to 5 kHz {S[(f > 1000) & (f < 5000)].sum() / S.sum():.2f}  {out.stat().st_size // 1024} KB')
