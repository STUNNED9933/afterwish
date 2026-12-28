# (2.78.1) Somebody with no patience: keys and clicks at random, out of any order, in the world itself. Walks off in the middle of a lesson, opens two windows, changes map while casting, talks while down.
# Same clock as newplayer.py (whose page it borrows), so an hour of the game is some minutes. Seeded: the same --seed does the same things, and what led to a finding is printed with it.
#   python3 tools/playtest/monkey.py [out] [--seed 1] [--cls rogue] [--level 40] [--minutes 20] [--dist dir]
# After every handful of presses: an error; undefined or NaN in sight; a number of the hero's that is none; gold or a count below nothing; the same piece in two places; and then six Esc: the game must be back in the
# world with nothing over it, and the hero must walk when told to.
import pathlib, random, sys
HERE = pathlib.Path(__file__).resolve().parent; A = sys.argv; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
seed = int(opt('--seed', '1')); R = random.Random(seed)
for n in ('--seed',):
    if n in A: i = A.index(n); del A[i:i + 2]
if '--level' not in A: A += ['--level', '40']
src = (HERE / 'newplayer.py').read_text().replace("ROOT = pathlib.Path(__file__).resolve().parents[2]", f"ROOT = pathlib.Path({str(HERE.parents[1])!r})")
i = src.index("    while game_t < a.minutes"); src = src[:i] + '''
    J("() => { game.keepBusy = 1; }")
    FINE = """() => { const w = game.world, p = w.player, bad = []; for (const k of ['x','z','hp','gold','level','exp','scrap']) if (typeof p[k] === 'number' && (!Number.isFinite(p[k]) || (k !== 'x' && k !== 'z' && p[k] < 0))) bad.push(k + ' ' + p[k]);
      const ids = {}, see = (it, at) => { if (!it || it.id == null) return; if (ids[it.id] && ids[it.id][0] !== it) bad.push('twice: ' + (it.name || it.id) + ' in ' + ids[it.id][1] + ' and ' + at); ids[it.id] = [it, at]; };
      for (const it of p.bag || []) see(it, 'bag'); for (const k in p.equipped || {}) see(p.equipped[k], 'worn ' + k); for (const it of (p.stash && p.stash.items) || []) see(it, 'storage');
      for (const k in p.misc || {}) if (typeof p.misc[k] === 'number' && !(p.misc[k] >= 0)) bad.push(k + ' ' + p.misc[k]); if (!w.map && w.mode === 'explore' && !w.practice) bad.push('no map');
      const t = document.body.innerText.match(/.{0,50}\\\\b(undefined|NaN)\\\\b.{0,50}/); if (t) bad.push('words: ' + t[0].replace(/\\\\s+/g, ' ')); return bad; }"""
    CLEAR = "() => [[900,300],[380,420],[640,180],[640,520]].every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && (e.tagName === 'CANVAS' || e.id === 'game' || !!e.closest('#world-ui')); })"
    BUTTON = """(r) => { const v = [...document.querySelectorAll('button, [role=tab], [role=button], summary, label')].filter((e) => { if (e.disabled || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const q = e.getBoundingClientRect(); return q.width > 4 && q.x + q.width / 2 > 0 && q.x + q.width / 2 < innerWidth && q.y + q.height / 2 > 0 && q.y + q.height / 2 < innerHeight && !/download|discord|steam|google|export|import|report|send|full ?screen|record|clip|reload|install|upload|privacy|terms|leave|log ?out|start menu|main menu|title screen|delete|change character|character select/i.test(e.textContent + e.title); });
      if (!v.length) return null; const e = v[Math.floor(r * v.length)], q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, (e.id || '') + ' ' + e.textContent.trim().slice(0, 30)]; }"""
    keys = list('qwerasdfgzxcvtlhjmkuoinpby123') + ['Tab', 'Escape', 'Space', 'Enter', 'Shift+U', 'Shift+X', 'F', 'ArrowUp', '?']; past = []; told = set(); rounds = 0; was_ = 'play'
    def did(x): past.append(x); del past[:-40]
    def bad_(kind, what):
        k = kind + re.sub(r'[0-9]+', '#', str(what))[:80]
        if k in told: return
        told.add(k); say(at(), f'**{kind}**', what, '| led by:', ' '.join(past[-22:]), snap(kind))
    pg.remove_listener('pageerror', pg.listeners('pageerror')[0]) if hasattr(pg, 'listeners') else None
    pg.on('pageerror', lambda e: bad_('ERROR', str(e)[:300]))
    while game_t < a.minutes * 60 and time.time() - T0 < a.real * 60:
        rounds += 1
        for _ in range(R.randint(4, 14)):
            k = R.random(); s = J(STATE)
            if not s: step(0.3); continue
            if s['mode'] == 'pause' and k < 0.95: did('Escape'); pg.keyboard.press('Escape'); step(0.3); continue # (its last button goes to the start page)
            if s['mode'] in ('title', 'charmake', 'chars', 'worlds', 'channels'): did('back in'); J("([c, s, l]) => game.realmMake({ cls: c, spec: s || undefined, level: l, gear: 'typical' }, { map: 'town' })", [a.cls, a.spec, a.level]); J('() => __holdOff()'); pg.wait_for_timeout(4000); J('() => __holdOn()'); continue
            if s['load']: J('() => __holdOff()'); pg.wait_for_timeout(500); J('() => __holdOn()'); continue
            try:
                if k < 0.5: key = R.choice(keys); did(key); pg.keyboard.press(key)
                elif k < 0.72:
                    b_ = J(BUTTON, R.random())
                    if b_: did('[' + b_[2].strip() + ']'); pg.mouse.click(b_[0], b_[1])
                elif k < 0.95: x, y = R.randint(5, 1275), R.randint(5, 715); bt = 'right' if R.random() < 0.7 else 'left'; did(f'{bt[0]}({x},{y})'); pg.mouse.click(x, y, button=bt)
                elif k < 0.98 and s['near']: did('kill me'); J("() => { const p = game.world.player; p.hp = Math.min(p.hp, 1); }")
                else: m = R.choice(['town', 'greenwood', 'fen', 'keep', 'thistledown', 'ridge']); did('map ' + m); J("(m) => game.world.loadMap(m, 'town')", m)
            except Exception as e: did('!' + str(e)[:40])
            step(R.choice([0.05, 0.1, 0.3, 0.8])); m_ = J('() => game.mode + (document.activeElement && document.activeElement !== document.body ? "/" + (document.activeElement.id || document.activeElement.textContent.trim().slice(0, 14)) : "")')
            if m_ != was_: past.append('>' + m_); was_ = m_
        for x in J(FINE): bad_('WRONG', x)
        if rounds % 3: continue
        s = J(STATE)
        if s and s['dead']: step(4); s = J(STATE)
        for _ in range(9):
            s = J(STATE)
            if s and s['load']: J('() => __holdOff()'); pg.wait_for_timeout(900); J('() => __holdOn()'); continue
            if s and s['mode'] == 'play' and not s['tut'] and not s['moment'] and not s['pop'] and J(CLEAR): break
            pg.keyboard.press('Escape'); step(0.5)
        s = J(STATE)
        if s and s['mode'] == 'pause': pg.keyboard.press('Escape'); step(0.4); s = J(STATE)
        if s and s['mode'] != 'play' and not s['dead'] and not s['load']: bad_('ESC', [s['mode'], s['tut'], s['moment'], s['pop']])
        elif s and not s['dead'] and not s['load'] and not s['tut']:
            x0, z0 = s['x'], s['z']; moved_ = False
            for (mx, my) in ((900, 300), (380, 420), (640, 180), (640, 520)):
                pg.mouse.click(mx, my, button='right'); step(1.2); s2 = J(STATE)
                if not s2 or s2['load'] or s2['map'] != s['map'] or s2['mode'] != 'play' or s2['dead'] or abs(s2['x'] - x0) + abs(s2['z'] - z0) > 0.4: moved_ = True; break
            if not moved_: bad_('WILL NOT WALK', J("() => { const p = game.world.player; return JSON.stringify({ map: game.world.map.id, lock: p.castLock, hold: p.hold && p.hold.slot, cast: p.casting && p.casting.slot, stun: p.stunT, root: p.rootT, scene: p.sceneT, tut: p.tutorT, held: p.heldT, top: (document.elementFromPoint(900, 300) || {}).id }); }"))
        if rounds % 30 == 0: say(at(), 'round', rounds, s and s['map'], 'level', s and s['lv'], s and s['mem'], 'MB', round(time.time() - T0), 's real')
    snap('end'); b.close()
(OUT / 'report.md').write_text('\\n'.join('- ' + x for x in log) + '\\n'); bad = sum('**' in x for x in log); print(bad, 'bad'); sys.exit(1 if bad else 0)
'''
exec(compile(src, 'monkey', 'exec'))
