// Choosing a path on the creation page. (2.20.4) Ko Ko, 22 December 2026: "can you please fix the sound for choosing during character selection". (2.68.0) 26 December: "The selection sound should be
// unique, the current ones are generic ... especially rogue as the sound of metal rubbing together sounds kind of painful. Hearing the bright clicking sound on top of the class specific sounds also
// gets annoying quickly". Each of the twelve has one recording of its own now (tools/sound/pathpicks.py): the checks of the four classes' two recordings and the chord on top went with them. This
// holds: one pick sounds at a time, only its recording, never the made-up tones nor the click; no two the same; and (with ffmpeg at hand) one loudness, nothing shrill, heard at once.
import { Sfx, PICK_CLIPS, pickOf } from '../src/audio.js';
import { ENTRY } from '../src/ui/pathentry.js';
import { SPECS } from '../src/sim/talents.js';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { this.to = v; }, cancelScheduledValues() {} });
const voices = [];
const ctx = {
  currentTime: 1,
  createBufferSource() { const s = { buffer: null, playbackRate: param(), connect: (g) => { s.gain = g; return g; }, start(t) { s.at = t; voices.push(s); }, stop(t) { s.stopAt = t; } }; return s; },
  createGain() { return { gain: param(), connect: (x) => x }; },
};
const make = (ready) => {
  const s = new Sfx();
  s.ctx = ctx; s.master = { connect() {} };
  s.clips = new Map(ready.map((n) => [n, { buf: { name: n } }]));
  s.synth = 0; s.tone = () => { s.synth++; }; s.noise = () => { s.synth++; };
  return s;
};
const all = [...PICK_CLIPS], wait = (ms) => new Promise((r) => setTimeout(r, ms)), paths = Object.keys(SPECS).filter((p) => SPECS[p].cls !== 'mender'); // (the Mender's have no recordings yet, and she is closed: docs/design/mender.md)
ok(paths.length === 12 && paths.every((p) => pickOf(p) === `pick_${p}`), 'every path has a recording of its own');
ok(['warrior', 'archer', 'rogue', 'mage'].every((c) => pickOf(c)), 'and so has a class on its own');
const paths2 = Object.keys(SPECS); ok(paths2.every((p) => ENTRY[p] && ENTRY[p].secs >= 0.8 && ENTRY[p].secs <= 1.5) && new Set(paths2.map((p) => String(ENTRY[p].draw))).size === paths2.length, 'every path has a way onto the page of its own (ui/pathentry.js)');
{ // each is drawn from first to last with nothing that is not a number
  const bad = [], g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { if (a.some((v) => typeof v === 'number' && !Number.isFinite(v)) || (k === 'arc' && a[2] < 0) || (k === 'ellipse' && (a[2] < 0 || a[3] < 0))) bad.push(`${String(k)}(${a})`); return { addColorStop() {} }; }, set: (t, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)}=${v}`); t[k] = v; return true; } });
  for (const p of paths2) { bad.length = 0; for (let k = 0; k < 1; k += 0.01) ENTRY[p].draw(g, k, { W: 1280, H: 720, x: 883, y: 331, u: 1, c: '#fff', d: '#eee', rnd: (i) => (Math.sin(i * 12.9) * 43758.5) % 1 - Math.floor((Math.sin(i * 12.9) * 43758.5) % 1) }); ok(!bad.length, `${p}: drawn cleanly`, bad.slice(0, 2).join(' ')); }
}
{
  const s = make(all);
  for (const p of paths) {
    voices.length = 0;
    const before = performance.now();
    s.classPick(p);
    ok(voices.length === 1 && voices[0].buffer.name === `pick_${p}`, `${p}: its recording, nothing else`, voices.map((v) => v.buffer.name).join(','));
    ok(s.synth === 0 && s.lastPlay >= before, `${p}: no made-up tones, and the page's plain click stays out of it`);
  }
  voices.length = 0;
  s.classPick('leymage');
  const first = [...voices];
  s.classPick('assassin');
  ok(first.every((v) => v.gain.gain.to === 0 && v.stopAt > 0), 'the pick before is faded out and stopped');
  ok(s.pickVoices.length === 1 && s.pickVoices.every((v) => !first.includes(v.src)), 'only the new pick is sounding');
}
{
  // still loading (the first pick of a visit): no other sound in its place, and the pick once it arrives
  const s = make([]);
  s.clipReady = (n) => !!(s.clips.get(n) && s.clips.get(n).buf);
  voices.length = 0;
  s.classPick('windrunner');
  ok(voices.length === 0 && s.synth === 0, 'still loading: silent, not the made-up tones');
  for (const n of all) s.clips.set(n, { buf: { name: n } });
  await wait(140);
  ok(voices.length === 1 && s.synth === 0, 'arrived: the pick plays', String(voices.length));
  const t = make([]); t.clipReady = (n) => !!(t.clips.get(n) && t.clips.get(n).buf);
  voices.length = 0;
  t.classPick('windrunner'); t.classPick('frostbinder');
  for (const n of all) t.clips.set(n, { buf: { name: n } });
  await wait(140);
  ok(voices.length === 1 && voices[0].buffer.name === 'pick_frostbinder', 'two chosen while loading: only the last sounds', voices.map((v) => v.buffer.name).join(','));
}
ok(all.every((n) => existsSync(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)) && readFileSync(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)).length < 40000), 'the twelve are there, and small');
if (spawnSync('ffmpeg', ['-version']).status === 0) {
  const SR = 32000, loud = [];
  for (const n of all) {
    const r = spawnSync('ffmpeg', ['-v', '0', '-i', new URL(`../assets/sfx/${n}.mp3`, import.meta.url).pathname, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }).stdout, x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + (r.length & ~3)));
    let peak = 0, on = 0, sum = 0, hi = 0, lp = 0, hp = 0, most = 0; const q = 1 - Math.exp(-2 * Math.PI * 5000 / SR), b = 1 - Math.exp(-2 * Math.PI * 150 / SR), E = [];
    for (const v of x) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < x.length && !on; i++) if (Math.abs(x[i]) > peak * 0.05) on = i / SR;
    for (const v of x) { lp += (v - lp) * q; hp += (v - hp) * b; sum += v * v; hi += (v - lp) ** 2; E.push((v - hp) ** 2); }
    const m = Math.round(SR * 0.33); let w = 0; for (let i = 0; i < E.length; i++) { w += E[i]; if (i >= m) w -= E[i - m]; most = Math.max(most, w); }
    loud.push(10 * Math.log10(most / m));
    ok(peak <= 0.72, `${n}: its peak under full scale`, peak.toFixed(2)); ok(on < 0.2, `${n}: heard at once`, on.toFixed(2)); ok(hi / sum < 0.12, `${n}: nothing shrill in it`, (hi / sum).toFixed(3));
  }
  ok(Math.max(...loud) - Math.min(...loud) <= 3, 'all twelve as loud as each other', loud.map((v) => v.toFixed(1)).join(' '));
} else console.log('(ffmpeg not here: the loudness part skipped)');
console.log(`class pick: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
