#!/usr/bin/env python3
"""(1.5.1) Every Lacuna cast member through every clip they are given, frame by frame, with the game's limb guard on:
fails if a hand ends up inside a chest or a blade through a body. Needs the built game served (dist/ on :8765).

  python3 tools/playtest/lacuna_clips.py [--off]     (--off: the guard off too, to see what it saves)
"""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:8765/lacuna.html'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 800, 'height': 500})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('lacuna-story-v1', JSON.stringify({stage:'act2', talesDone: {staff: true}, learned:['combo']})); }")
    pg.goto(URL)
    pg.wait_for_function('() => window.land && window.land.__bot', timeout=60000)
    pg.wait_for_timeout(4000)
    if '--off' in sys.argv:
        for x in pg.evaluate('() => window.land.__bot.clipSweep(null, false)'): print('  (guard off)', x)
    bad = pg.evaluate('() => window.land.__bot.clipSweep(null, true)')
    for x in bad: print('CLIP', x)
    for e in errs: print('ERROR', e)
    b.close()
    print('clips: %d bad' % len(bad))
    sys.exit(1 if bad or errs else 0)
