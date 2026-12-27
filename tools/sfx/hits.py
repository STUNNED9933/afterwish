# (2.72.0) Hits you can feel, and falls you can hear. python3 -I tools/sfx/hits.py [out dir]
# Ko Ko, 27 December 2026: "the game has no hit sounds nor monster dying sounds ... Please make sure they are not too soft". There were both, 22 dB down. These are built to be heard: every blow a fist of
# low weight, a crack in the middle where the ear is keenest, its own material over it, and a short tail; as loud as a file may be, and 0.2 to 0.3 s long. Made only from recordings already in the game
# (assets/sfx: Kenney's Impact Sounds and the CC0 packs ASSETS.md lists) and noise made here.
import subprocess, sys, os, numpy as np
R = 44100; SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/sfx/'); OUT = sys.argv[1] if len(sys.argv) > 1 else SRC
rng = np.random.default_rng(272)
def load(n, rate=1.0):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', SRC + n + '.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], stdout=subprocess.PIPE).stdout, np.float32).astype(float)
    e = np.where(abs(a) > 0.02 * abs(a).max())[0]; a = a[e[0]:]
    if rate != 1: a = np.interp(np.arange(0, len(a) - 1, rate), np.arange(len(a)), a)
    return a / max(1e-6, abs(a).max())
def put(b, a, g=1.0, at=0.0, dur=None, fade=0.05):
    i = int(at * R); a = a.copy()
    if dur: a = a[:int(dur * R)]; f = min(len(a), int(fade * R)); a[-f:] *= np.linspace(1, 0, f)
    n = min(len(a), len(b) - i); b[i:i + n] += a[:n] * g
def band(a, lo, hi):
    F = np.fft.rfft(a); f = np.fft.rfftfreq(len(a), 1 / R); F *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(F, len(a))
def noise(d, lo, hi, tau): n = int(d * R); a = band(rng.standard_normal(n), lo, hi); a *= np.exp(-np.arange(n) / R / tau); return a / abs(a).max()
def boom(f0, f1, d, tau): t = np.arange(int(d * R)) / R; f = f1 + (f0 - f1) * np.exp(-t / 0.03); return np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / tau)
def tones(fs, d, tau): t = np.arange(int(d * R)) / R; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / (tau / (1 + i * 0.4))) for i, f in enumerate(fs)) / len(fs)
def save(n, b, drive=1.8, bright=1.0):
    b = band(b, 55, 15000); b = b / abs(b).max(); b = np.tanh(b * drive) / np.tanh(drive)
    e = np.convolve(abs(b), np.ones(200) / 200, 'same'); end = np.where(e > 0.012)[0][-1] + 400; b = b[:end]; f = min(len(b), 900); b[-f:] *= np.linspace(1, 0, f) ** 1.5; b[:40] *= np.linspace(0, 1, 40)
    b = b / abs(b).max() * 0.9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-i', '-', '-b:a', '112k', os.path.join(OUT, n + '.mp3')], input=b.astype(np.float32).tobytes(), check=True)
pick = lambda n, k, c: n + str(1 + k % c)
# each: the weight (punch), the crack, the material, the tail
def base(k, low=1.0, crack=1.0, pitch=1.0):
    b = np.zeros(int(0.42 * R)); put(b, load(pick('k_punch_heavy', k, 5), 1.05 * pitch), 0.95 * low, 0.004); put(b, boom(210 * pitch, 68 * pitch, 0.2, 0.055), 0.7 * low, 0.006); put(b, noise(0.09, 700, 3200, 0.018), 0.75 * crack, 0.0); return b
STYLES = {
  'slash': lambda k: [(load(pick('h_sword', k, 3)), 0.9, 0.0), (load(pick('s_swing', k, 2), 1.7), 0.3, 0.0), (noise(0.2, 2500, 9000, 0.05), 0.35, 0.01)],
  'cross': lambda k: [(load(pick('h_dagger', k, 3)), 0.8, 0.0), (load(pick('h_dagger', k + 1, 3), 1.12), 0.8, 0.052), (noise(0.16, 3000, 9000, 0.035), 0.3, 0.05)],
  'pierce': lambda k: [(load(pick('h_arrow', k, 3), 0.95), 1.0, 0.0), (load(pick('k_wood_medium', k, 5), 1.0), 0.6, 0.0), (noise(0.18, 1800, 6000, 0.045), 0.3, 0.02)],
  'slam': lambda k: [(load(pick('k_soft_heavy', k, 5), 0.8), 1.1, 0.0), (load(pick('k_plate_heavy', k, 5), 0.8), 0.5, 0.008), (load('s_ground1', 1.25), 0.6, 0.01)],
  'claw': lambda k: [(load(pick('h_axe', k, 3), 1.05), 0.9, 0.0), (noise(0.24, 900, 5000, 0.07), 0.6, 0.012), (load(pick('drawKnife', k, 3), 1.6), 0.3, 0.0)],
  'star': lambda k: [(load(pick('h_star', k, 3), 0.8), 0.7, 0.0), (tones([1175 * (1 + 0.06 * k), 1760, 2637], 0.3, 0.09), 0.5, 0.008), (load(pick('k_glass_light', k, 5)), 0.5, 0.0)],
  'petal': lambda k: [(load(pick('h_katana', k, 3), 0.92), 0.9, 0.0), (noise(0.26, 4000, 11000, 0.08), 0.35, 0.02), (load(pick('k_metal_light', k, 5), 0.9), 0.45, 0.0)],
  'shard': lambda k: [(load(pick('h_ice', k, 3), 0.82), 1.0, 0.0), (load(pick('k_glass_light', k, 5), 0.8), 0.7, 0.0), (load(pick('h_ice', k + 1, 3), 1.25), 0.4, 0.06)],
  'ring': lambda k: [(load(pick('h_shield', k, 3)), 0.9, 0.0), (load(pick('k_bell_heavy', k, 5), 1.35), 0.45, 0.0), (load(pick('k_plate_heavy', k, 5), 1.2), 0.5, 0.0)],
  'gust': lambda k: [(load(pick('h_wind', k, 3), 0.8), 0.8, 0.0), (noise(0.28, 500, 3800, 0.08), 0.7, 0.015), (load(pick('h_arrow', k, 3), 1.1), 0.5, 0.0)],
  'flame': lambda k: [(load(pick('h_fire', k, 3)), 1.0, 0.0), (load('s_fireburst1', 1.5), 0.7, 0.004), (noise(0.3, 300, 2600, 0.1), 0.45, 0.02)],
  'splash': lambda k: [(load(pick('die_slime', k, 5), 0.8), 0.9, 0.0), (noise(0.26, 600, 5000, 0.07), 0.6, 0.012), (load('s_cannon1', 1.5), 0.4, 0.0)],
  'ley': lambda k: [(load(pick('h_ley', k, 3)), 0.9, 0.0), (tones([392 * (1 + 0.12 * k), 784, 1568], 0.32, 0.1), 0.4, 0.01), (load(pick('h_spark', k, 3), 0.8), 0.6, 0.0)],
  'shot': lambda k: [(load(pick('h_shot', k, 3)), 1.0, 0.0), (load(pick('s_gun', k, 2), 1.15), 0.5, 0.0), (noise(0.2, 800, 5000, 0.05), 0.4, 0.01)],
  'thorn': lambda k: [(load(pick('h_thorn', k, 3), 0.85), 0.9, 0.0), (load(pick('k_wood_medium', k + 2, 5), 0.9), 0.7, 0.0), (load('s_roots1', 1.5), 0.4, 0.006)],
}
W = {'slam': (1.3, 0.8, 0.85), 'claw': (1.1, 1.0, 0.92), 'star': (0.55, 0.8, 1.2), 'cross': (0.65, 0.9, 1.2), 'petal': (0.7, 0.9, 1.1), 'gust': (0.7, 0.8, 1.1), 'flame': (1.1, 0.8, 0.9), 'shard': (0.7, 1.0, 1.1)}
for s, f in STYLES.items():
    for k in range(3):
        b = base(k, *W.get(s, (0.9, 1.0, 1.0)))
        for a, g, at in f(k): put(b, a, g, at, 0.3, 0.12)
        save(f'hb_{s}{k + 1}', b)
for k in range(3): # a crit: over the blow, never alone
    b = np.zeros(int(0.6 * R)); put(b, load(pick('k_soft_heavy', k, 5), 0.7), 1.0); put(b, load(pick('k_plate_heavy', k, 5), 1.0), 0.7, 0.004, 0.4, 0.3); put(b, tones([880, 1318, 1976, 2637], 0.45, 0.12), 0.35, 0.012); put(b, noise(0.3, 2000, 9000, 0.06), 0.45); save(f'hb_crit{k + 1}', b)
# a fall: its own cry, the body going down, and what it leaves of itself
FALL = {'beast': (6, 0.92, 0.17), 'big': (6, 0.82, 0.3), 'bug': (3, 0.8, 0.14), 'glass': (2, 0.85, 0.08), 'pop': (2, 0.95, 0.12), 'shade': (6, 0.85, 0.22), 'slime': (5, 0.75, 0.1), 'stone': (3, 0.8, 0.2)}
for s, (n, rate, at) in FALL.items():
    for k in range(n):
        L = 1.5 if s in ('big', 'stone') else 1.0; b = np.zeros(int(L * R)); r = rate * (1 + 0.03 * (k % 3 - 1))
        put(b, load(f'die_{s}{k + 1}', r), 1.0); put(b, load(f'die_{s}{(k + 1) % n + 1}', r * 0.82), 0.45, 0.05) # the cry, and a lower one under it
        put(b, load(pick('k_punch_heavy', k, 5), 0.75 if s != 'big' else 0.6), 0.8, at); put(b, boom(150, 50, 0.3, 0.09), 0.55, at)
        if s in ('big', 'stone'): put(b, load('slam_rock', 0.8), 0.8, at + 0.1, 0.8, 0.5); put(b, load('s_groundburst1', 0.9), 0.55, at + 0.12, 0.9, 0.6)
        elif s == 'glass': put(b, load('h_ice1', 0.7), 0.8, at); put(b, load('h_ice3', 0.9), 0.5, at + 0.09)
        elif s in ('slime', 'pop'): put(b, load(f'die_slime{k % 5 + 1}', 0.6), 0.7, at)
        elif s == 'shade': put(b, load('s_shadowburst1', 1.1), 0.5, at, 0.7, 0.5)
        else: put(b, load(pick('k_soft_heavy', k, 5), 0.7), 0.6, at + 0.03)
        t = noise(0.6, 400, 2600, 0.16); put(b, t, 0.22, at + 0.05) # and it lets go: a breath of light
        put(b, tones([523, 784, 1046], 0.5, 0.16), 0.10, at + 0.1); save(f'dd_{s}{k + 1}', b, 1.5)
