// (2.77.4) Every lesson's words, as they are put on the screen. Ko Ko, 28 Dec 2026, of "<kbd>X</kbd> keeps you safe": "bug with tutorial text". A title is plain text: a tag in one is
// shown as it is written. And a lesson of a path says whose it is, so nobody on another path is taught it ("i'm on dawnwing but the wrong tutorial popup up").
process.env.AW_MENDER = '1';
const store = { getItem: () => null, setItem() {}, removeItem() {} };
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'classList' ? { contains: () => false, add() {}, remove() {}, toggle() {} } : k === 'dataset' ? {} : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : k === 'textContent' ? '' : el()), apply: () => el(), set: () => true });
Object.assign(globalThis, { localStorage: store, window: globalThis, document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: el, body: el(), documentElement: el() } });
const { World } = await import('../src/sim/world.js'), { TUTORIALS } = await import('../src/ui/tutorials.js'), { SPECS } = await import('../src/sim/talents.js');
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL', n, x); } };
let read = 0;
for (const spec of Object.keys(SPECS)) {
  const w = new World({ seed: 1, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 200, spec } });
  w.command({ type: 'chooseSpec', id: spec }); w.step(1 / 60);
  const env = { settings: () => ({}), world: () => w, $: () => el(), mode: () => 'play', talking: () => null, leave() {}, keys: () => ({}), walkTalk() {}, send() {} };
  for (const [id, T] of Object.entries(TUTORIALS)) {
    if ((T.cls && T.cls !== w.cls) || (T.spec && T.spec !== spec)) continue;
    let S = null; try { S = T.steps(env); } catch (e) { ok(false, `${id} can be read`, String(e.message).slice(0, 100)); continue; }
    for (const s of S) { read++;
      for (const k of ['title', 'name']) if (s[k]) ok(typeof s[k] === 'function' || !/[<>&]/.test(s[k]), `${id}: its title is plain text`, s[k]);
      for (const k of ['title', 'text', 'do']) if (typeof s[k] === 'string') ok(!/undefined|NaN|\[object|\$\{/.test(s[k]), `${id}: nothing missing in its ${k}`, s[k]);
      if (typeof s.text === 'string') for (const tag of ['b', 'kbd', 'i', 'em']) ok((s.text.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length === (s.text.match(new RegExp(`</${tag}>`, 'g')) || []).length, `${id}: every <${tag}> is closed`, s.text);
    }
  }
}
for (const [id, T] of Object.entries(TUTORIALS)) { ok(!/[<>&]/.test(T.name || ''), `${id}: its name is plain text`, T.name); ok(!T.cls || Object.values(SPECS).some((q) => q.cls === T.cls), `${id}: its class is one`); ok(!T.spec || (SPECS[T.spec] && SPECS[T.spec].cls === T.cls), `${id}: its path is one of its class's`); }
for (const [id, s] of [['whale', 'whalesinger'], ['whaleecho', 'whalesinger'], ['seam', 'soulstitcher'], ['pulltight', 'soulstitcher']]) ok(TUTORIALS[id] && TUTORIALS[id].spec === s, `${id} belongs to the ${s}`);
ok(read > 500, 'they were read', String(read));
console.log(`lesson words: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
