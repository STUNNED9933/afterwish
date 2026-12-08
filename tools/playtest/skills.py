# The skills bot (1.31.4): in the real game, in a real (headless) browser, every class, subclass and form presses
# every skill at an enemy that stands still, with the renderer, effects and sound all running. It flags any error
# the page raises while a skill is drawn (the simulation's own rules are checked without a browser by
# test/contract; this is the half only a browser can check). Writes report.json / report.md to the out folder.
#
#   python3 tools/playtest/skills.py [out-dir] [filter] [a picture every N casts]        (after npm run build)
import sys, json, pathlib, subprocess, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'tools/playtest/out/skills'); OUT.mkdir(parents=True, exist_ok=True)
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
SHOTS = int(sys.argv[3]) if len(sys.argv) > 3 else 0  # a picture of every Nth cast, to look at
DIST = ROOT / 'dist'
findings, keys, where, tried = [], set(), [''], [0]
def finding(level, text, key=None):
    key = key or text
    if key in keys: return
    keys.add(key)
    findings.append({'level': level, 'text': text, 'where': where[0]}); print(f'  [{level}] {where[0]}: {text}', flush=True)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = DIST / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
# set a build up as the checks do (test/contract/harness.mjs): level 100, every skill ranked, the subclass, its form
SETUP = """([cls, spec, form]) => {
  if (game.world.cls !== cls || game.mode !== 'play') { game.panel('title'); game.selectClass(cls); game.startExplore(true); }
  const w = game.world, p = w.player;
  w.hitPlayer = () => 'none'; w.hitPlayerCore = () => 'none'; w.takeDamage = () => 0;
  if (p.form) w.leaveForm('respec');
  p.level = Math.max(p.level, 100); p.spec = null; p.talents = {}; p.skillPoints = 400; w.recalcStats && w.recalcStats();
  for (let i = 0; i < 60; i++) for (const k of ['q', 'w', 'e', 'r']) w.command({ type: 'rankUp', slot: k });
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.command({ type: 'autoTalents' }); }
  return true; }"""
READY = """([cls, spec, form]) => {
  const w = game.world, p = w.player;
  for (const e of w.enemies) e.dead = true;
  if (form && !p.form) w.enterForm(spec);
  if (p.form) { p.form.t = 1e6; p.form.dur = 1e6; }
  const e = w.spawnEnemy('boss3', { x: p.x + 3, z: p.z, level: 100 });
  e.x = e.px = p.x + 3; e.z = e.pz = p.z; e.hp = e.maxHp = 1e15; e.state = 'recover'; e.t = 1e9; e.atkCds = {};
  return { spec: p.spec, form: p.form ? p.form.id : null, kit: ['q', 'w', 'e', 'r'].map((k) => (w.kit[k] && !w.kit[k].passive ? w.kit[k].name : null)) }; }"""
CAST = """(k) => {
  const w = game.world, p = w.player, e = w.enemies.find((x) => !x.dead);
  if (p.form) p.form.meter = 100;
  if (p.spec === 'windrunner' && !p.form) p.gale = 150;
  for (const c of Object.keys(p.cd)) p.cd[c] = 0;
  p.castLock = 0;
  const def = w.kit[k];
  w.command({ type: 'cast', slot: k, x: e ? e.x : p.x + 3, z: e ? e.z : p.z, hold: !!(def && def.charge) });
  if (def && def.charge) setTimeout(() => w.command({ type: 'castUp', slot: k }), 900); }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 900, 'height': 560})
    pg.on('pageerror', lambda e: finding('bad', 'error: ' + str(e)[:300], key=('error', where[0], str(e)[:100])))
    pg.on('console', lambda m: finding('bad', 'console: ' + m.text[:300], key=('console', where[0], m.text[:100])) if m.type == 'error' and 'GL Driver' not in m.text and 'WebGL' not in m.text else None)
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, music:0}))")
    pg.route('http://game.local/**', handle)
    pg.goto('http://game.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(4000)
    # the builds, from the game's own data: each class, each subclass, each subclass in its form
    builds = json.loads(subprocess.run(['node', 'test/contract/list-builds.mjs'], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    for cls, spec, form in builds:
        name = '/'.join([x for x in (cls, spec, 'form' if form else None) if x])
        if ONLY and ONLY not in name: continue
        where[0] = name
        fresh = pg.evaluate("(c) => game.world.cls !== c || game.mode !== 'play'", cls)
        pg.evaluate(SETUP, [cls, spec, form]); pg.wait_for_timeout(3500 if fresh else 700)  # (a new class arrives behind a loading picture)
        got = pg.evaluate(READY, [cls, spec, form]); pg.wait_for_timeout(600)
        # (1.35) a slow machine (the playtest runner draws without a graphics card) may still be behind the loading picture:
        # wait, and ask once more, before calling it bad (run 48098783925 failed on the two Mage paths this way)
        for attempt in range(8):
            if (got['spec'] or None) == spec and (not form or got['form'] == spec): break
            pg.wait_for_timeout(2000)
            if attempt == 3: pg.evaluate(SETUP, [cls, spec, form]); pg.wait_for_timeout(2500)
            got = pg.evaluate(READY, [cls, spec, form])
        if (got['spec'] or None) != spec: finding('bad', f'could not become a {spec} (the game has {got["spec"]})'); continue
        if form and got['form'] != spec: finding('bad', f'could not take the {spec} form'); continue
        # (1.33) and the class skills (slots z, x, c: the same in a form, so pressed once, out of it)
        extra = [] if form else pg.evaluate("() => ['z', 'x', 'c', 'b1', 'b2', 'b3'].map((k) => [k, game.world.kit[k] && !game.world.kit[k].passive && game.world.abilityUnlocked(k) ? game.world.kit[k].name : null])")
        for k, skill in list(zip('qwer', got['kit'])) + [tuple(x) for x in extra]:
            if not skill: continue
            where[0] = f'{name}:{k} {skill}'
            if form: pg.evaluate(READY, [cls, spec, form])  # (a finisher ends the form: take it again)
            pg.evaluate(CAST, k); tried[0] += 1
            pg.wait_for_timeout(350)
            took = pg.evaluate("(k) => { const p = game.world.player; return (p.cd[k] || 0) > 0 || !!p.hold || p.castLock > 0 || !!p.dash || !!p.leap; }", k)
            if not took and not (form and k == 'r'): finding('warn', 'the press did not seem to be taken in the browser (no cooldown, hold or cast)')
            if SHOTS and tried[0] % SHOTS == 0: pg.screenshot(path=str(OUT / f'{tried[0]:03d}_{name.replace("/", "_")}_{k}.png'))
            pg.wait_for_timeout(1150)
    r = pg.evaluate("() => ({ refused: game.world.cmdRefused || 0, failed: game.world.cmdFailures || 0 })")
    where[0] = 'the whole run'
    if r['refused']: finding('bad', f"{r['refused']} command(s) were turned away at the door (sim/cmdguard.js)")
    b.close()
bad = [f for f in findings if f['level'] == 'bad']
md = [f"# Skills in the browser: {tried[0]} skills pressed, {len(bad)} bad", ''] + [f"- **{f['level']}** ({f['where']}): {f['text']}" for f in findings]
(OUT / 'report.json').write_text(json.dumps({'tried': tried[0], 'findings': findings}, indent=1))
(OUT / 'report.md').write_text('\n'.join(md) + '\n')
print('\n'.join(md[:60]))
sys.exit(1 if bad else 0)
