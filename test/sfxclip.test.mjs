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
// (2.71.1) The sound really starts. A name left behind in unlock() threw, its catch took that for a browser with no audio, and every effect in the game was silent on the live site. A stand-in browser that has
// everything Web Audio has: nothing in start-up may fail, and the sounds must then be able to play.
{
  const any = () => new Proxy(function () {}, { get: (t, k) => (k === 'value' ? 0 : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'getChannelData' ? () => new Float32Array(64) : k === 'connect' ? (x) => x : any()), set: () => true, apply: () => any() });
  class AC { constructor() { this.sampleRate = 48000; this.currentTime = 0; this.state = 'running'; this.destination = any(); return new Proxy(this, { get: (t, k) => (k in t ? t[k] : /^create/.test(String(k)) ? () => any() : k === 'resume' ? () => Promise.resolve() : k === 'decodeAudioData' ? () => Promise.resolve({}) : undefined), set: (t, k, v) => { t[k] = v; return true; } }); } }
  globalThis.window = globalThis.window || {}; window.AudioContext = AC; const f0 = globalThis.fetch, si = globalThis.setInterval; const asked = []; globalThis.fetch = (u) => { asked.push(String(u)); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)), json: () => Promise.resolve({}) }); }; globalThis.setInterval = () => 0;
  const live = new Sfx(); live.unlock();
  ok(!live.failed && !!live.ctx, 'the sound starts: nothing in start-up fails', String(live.failed || ''));
  ok(asked.some((u) => /hit_/.test(u)) && asked.some((u) => /die_/.test(u)), 'and the recordings of blows and falls are asked for');
  globalThis.fetch = f0; globalThis.setInterval = si;
}
console.log(`sfx clip: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
