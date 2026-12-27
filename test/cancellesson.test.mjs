// (2.75.0) node test/cancellesson.test.mjs: what the lesson lights, and when (ui/cancellesson.js); and that it is kinder only in the yard
globalThis.document = globalThis.document || { createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {} }), body: { appendChild() {}, classList: { add() {}, remove() {} } } };
const { litNow, NEED } = await import('../src/ui/cancellesson.js');
const { World } = await import('../src/sim/world.js');
let bad = 0; const ok = (n, v) => { console.log(`${v ? 'ok  ' : 'FAIL'} ${n}`); if (!v) bad++; };
const L = (s, k, w) => { const r = litNow(s, k, w); return `${r.mouse ? 'M' : ''}${r.key ? 'K' : ''}`; };
ok('hit, then Q: the mouse until the blow lands', L(1, null, false) === 'M'); ok('...then the key, in the gold', L(1, 'aa', true) === 'K'); ok('...and the mouse again when it is over', L(1, 'aa', false) === 'M');
ok('Q, then hit: the key first', L(2, null, false) === 'K'); ok('...then the mouse, in the gold', L(2, 'q', true) === 'M');
ok('both in turn: the key after a hit', L(3, 'aa', true) === 'K'); ok('...the mouse after a skill', L(3, 'q', true) === 'M');
ok('never both, never neither', [1, 2, 3].every((s) => [null, 'aa', 'q'].every((k) => [true, false].every((w) => L(s, k, w).length === 1))));
ok('three, three, then four in a row', NEED.join() === '0,3,3,4');
const w = new World({ mode: 'arena', practice: true, cls: 'warrior', seed: 3 }), was = w.cancelWindow(); w.practice.easy = 0.16;
ok('kinder in the lesson', Math.abs(w.cancelWindow() - was - 0.16) < 1e-9); const f = new World({ mode: 'explore', cls: 'warrior', seed: 3 }); ok('...and nowhere else', f.cancelWindow() === was);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
