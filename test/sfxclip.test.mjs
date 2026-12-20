// (2.14.24) A recorded clip played short (`dur`: the coins, a struck monster's cry) must start before it is told to stop:
// Web Audio throws on stop() before start(), and from 2.14.7 to 2.14.23 those clips never sounded. A stand-in context
// that throws as a browser does.
import { Sfx } from '../src/audio.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
const started = [];
const ctx = {
  currentTime: 1,
  createBufferSource() { const s = { buffer: null, playbackRate: param(), on: false, connect: (g) => g, start() { s.on = true; started.push(s); }, stop() { if (!s.on) throw new Error('InvalidStateError: stop before start'); s.stopped = true; } }; return s; },
  createGain() { const g = { gain: param(), connect: (x) => x }; return g; },
};
const s = new Sfx();
s.ctx = ctx; s.master = { connect() {} }; s.clips = new Map([['coin_coin', { buf: {} }], ['hit_body1', { buf: {} }]]);
ok(s.clip('coin_coin', { vol: 0.16, dur: 0.4 }) === true, 'a clip played short sounds');
ok(started.length === 1 && started[0].stopped, '...and is stopped after it starts');
ok(s.clip('hit_body1', { vol: 0.2 }) === true, 'a whole clip sounds');
console.log(`sfx clip: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
