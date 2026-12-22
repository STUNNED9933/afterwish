# The effects sheet

A way to look at every skill's effects without playing each one: `tools/fx/fx.py` opens the built game in a headless
browser, makes a level-200 hero of one subclass in the Test Realm, holds ten enemies in a tight crowd in front of it
(too tough to die, harmless), casts each skill into the crowd and photographs it at set moments. One strip per skill,
and one sheet per subclass.

```
npm run build
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 -I tools/fx/fx.py mage frostbinder /tmp/fx          # every skill
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 -I tools/fx/fx.py mage frostbinder /tmp/fx en2,fifth # two of them
tools/fx/lanes.sh /tmp/fx warrior:berserker archer:sharpshooter ...                                    # two at a time
```

Settings (environment): `FX_DIST` (the build to open, default `dist`), `FX_W`, `FX_H`, `FX_ZOOM` (the camera; under 1 is
closer), `FX_AT` (seconds after the cast to photograph, e.g. `0.4,1.0`).

To find what draws something you do not like:

- `FX_DEBUG=1` prints, for each skill, the rings, discs, ground pictures, fans and large glows the effect system was
  asked for, with their sizes and colours (a hundred of one thing is usually the answer).
- `FX_DUMP=1` lists every see-through shape on screen near the crowd at each photographed moment (for things that are
  not asked for through the effect system: pooled marks, old flat shapes).

A packed crowd is the hard case on purpose: effects that are fine on one enemy turn into a white blot or a knot of
hoops on ten. The rules that came out of it (2.21.0) are in `src/render/vfx.js`: the crowd rule (`crowded`), large glows
fading with size, and the hit budget in `renderer.js` ('damage').
