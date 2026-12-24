"""(2.37.0) A skill of a family, in its own element: the painted icon turned to another colour (and mirrored, so two of a
family differ in shape on the bar too). Sources are the game's own paintings in assets/icons (ASSETS.md).
  python3 tools/iconvariants.py
"""
import cv2, numpy as np, os
D = os.path.join(os.path.dirname(__file__), '..', 'assets', 'icons')
# name: (from, hue in degrees or None, saturation x, brightness x, mirrored)
V = {
    'ember_lance': ('spark_lance', 18, 1.25, 1.1, True),
    'rime_lance': ('spark_lance', 190, .45, 1.25, True),
    'leyline_lance': ('spark_lance', 282, .95, 1.1, True),
    'icicle_fan': ('flame_fan', 200, .55, 1.15, True),
    'ley_fan': ('flame_fan', 285, .8, 1.05, True),
    'cinder_sigil': ('frost_ring', 16, 2.1, 1.0, False),
    'ley_sigil': ('frost_ring', 285, 1.2, 1.0, True),
    'threefold_sigil': ('frost_ring', 235, 1.5, .95, True),
    'black_needle': ('thread_the_needle', 280, .9, .85, True),
    'ten_thousand': ('barrage', 45, 1.1, 1.1, True),
    'world_gale': ('hurricane', 170, .9, 1.1, True),
    'shadow_puppet': ('kunai_storm', 320, 1., .95, True),
    'kraken_call': ('ghost_tide', 215, 1.1, .9, True),
}
if __name__ == '__main__':
    for name, (src, hue, sat, val, flip) in V.items():
        m = cv2.imread(f'{D}/{src}.webp', cv2.IMREAD_COLOR)
        h = cv2.cvtColor(m, cv2.COLOR_BGR2HSV).astype(np.float32)
        w = h[..., 1] / 255 * h[..., 2] / 255
        a = np.arctan2((np.sin(h[..., 0] * np.pi / 90) * w).sum(), (np.cos(h[..., 0] * np.pi / 90) * w).sum()) * 90 / np.pi
        off = (h[..., 0] - a + 90) % 180 - 90                 # how far each colour is from the painting's own
        h[..., 0] = (hue / 2 + off * .45) % 180
        h[..., 1] = np.clip(h[..., 1] * sat, 0, 255); h[..., 2] = np.clip(h[..., 2] * val, 0, 255)
        o = cv2.cvtColor(h.astype(np.uint8), cv2.COLOR_HSV2BGR)
        if flip: o = o[:, ::-1]
        cv2.imwrite(f'{D}/{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 86])
