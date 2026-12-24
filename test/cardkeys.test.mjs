// (2.37.0) Every key a skill's hover shows is the key that skill is on. Ko Ko, 24 Dec: "wrong key for w skill combo guide
// (shows a instead of w)". Every subclass, simple and Shift, the keys as shipped and moved about, read once and twice
// (the hover was put through the key change two times).
//   node test/cardkeys.test.mjs
globalThis.document ||= { createElement: () => ({ style: {}, classList: { add() {}, toggle() {}, remove() {} }, appendChild() {}, addEventListener() {} }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: { appendChild() {}, classList: { add() {}, toggle() {}, remove() {}, contains: () => false } }, documentElement: { style: {} } };
globalThis.window ||= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
const { World } = await import('../src/sim/world.js');
const { realmHero } = await import('../src/sim/realmhero.js');
const { SPECS } = await import('../src/sim/talents.js');
const { abilityTooltip } = await import('../src/ui/hud.js');
const { DEFAULT_SKILL_KEYS, setCurrentKeys, slotKey, keyed } = await import('../src/ui/skillkeys.js');
const { combosOf } = await import('../src/ui/skillcard.js');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const unesc = (t) => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const LAYOUTS = { shipped: { ...DEFAULT_SKILL_KEYS }, moved: { ...DEFAULT_SKILL_KEYS, q: 'w', z: 'q', e: 'r', x: 'e', w: 's', c: 'a' } };

let cards = 0, chips = 0, named = 0;
for (const [lay, keys] of Object.entries(LAYOUTS)) {
  setCurrentKeys(keys);
  for (const spec of Object.keys(SPECS)) {
    const cls = SPECS[spec].cls, made = realmHero({ cls, spec, level: 200, gear: 'typical', story: true, seed: 7 });
    const w = new World({ seed: 1, mode: 'explore', cls, save: made.save || made });
    const names = Object.entries(w.kit).filter(([, a]) => a && a.name).map(([s, a]) => [a.name, s]).sort((a, b) => b[0].length - a[0].length);
    const bad = [], text = [];
    for (const [slot, a] of Object.entries(w.kit)) {
      if (!a || !a.name) continue;
      for (const detail of [false, true]) {
        const once = abilityTooltip(w, slot, detail), html = keyed(once); cards++;
        if (html !== once) bad.push(`${slot}: read twice, it changes`);
        const cap = /<kbd class="tt-skey">([^<]*)</.exec(html);
        if (cap && cap[1] !== slotKey(slot)) bad.push(`${slot} ${a.name}: cap ${cap[1]}, on ${slotKey(slot)}`);
        for (const m of html.matchAll(/<span class="tt-ck[^"]*" title="([^"]*)">.*?(?:<kbd>([^<]*)<\/kbd>)?<\/span>/g)) {
          chips++;
          const s = names.filter(([n]) => n === unesc(m[1])).map(([, k]) => slotKey(k));
          if (!s.includes(m[2] || '')) bad.push(`${slot}: chip ${m[1]} ${m[2]}, on ${s}`);
        }
        // "Hanging Blades (D)" in words: the letter is the skill's
        const t = unesc(html.replace(/<[^>]+>/g, ''));
        for (const [n, k] of names) for (const m of t.matchAll(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\(([A-Z0-9])\\)', 'g'))) {
          named++;
          if (m[1] !== slotKey(k)) text.push(`${slot}: "${m[0]}", on ${slotKey(k)}`);
        }
      }
      if (combosOf(w, slot).some((c) => c.b && !w.kit[c.b])) bad.push(`${slot}: a combo with a skill not there`);
    }
    ok(!bad.length, `${lay} ${spec}: every key cap is the key the skill is on`, [...new Set(bad)].slice(0, 4).join(' | '));
    ok(!text.length, `${lay} ${spec}: every skill named with its key in words has the right key`, [...new Set(text)].slice(0, 6).join(' | '));
  }
}
ok(cards > 600 && chips > 600, 'every card was read', `${cards} cards, ${chips} chips, ${named} named in words`);
console.log(`cardkeys: ${pass} passed, ${fail} failed (${cards} cards, ${chips} chips, ${named} in words)`);
process.exit(fail ? 1 : 0);
