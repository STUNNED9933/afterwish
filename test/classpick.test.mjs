// (2.20.4) Choosing a class or subclass sounds the same way every time. Ko Ko, 22 December 2026: "can you please fix the
// sound for choosing during character selection". What was wrong, measured: four or five recordings stacked per pick,
// the classes up to 7 dB apart, two at full scale, a second pick over the first, made-up tones on the first pick of a
// visit, and the plain click on top. This holds: one pick sounds at a time, only its own recordings, never the made-up
// tones, the same once its recordings arrive, and (with ffmpeg at hand) all four classes at one loudness.
import { Sfx, PICK_MIX } from '../src/audio.js';
import { measure, hasFfmpeg, BED } from '../tools/sound/pickmix.mjs';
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
const all = ['ui_confirmation_002', 'metalClick', ...Object.values(PICK_MIX).flat().map(([n]) => n)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

ok(['warrior', 'archer', 'rogue', 'mage'].every((c) => PICK_MIX[c] && PICK_MIX[c].length === 2), 'each class has two recordings of its own, no more');
{
  const s = make(all);
  for (const cls of Object.keys(PICK_MIX)) {
    voices.length = 0;
    const before = performance.now();
    s.classPick(cls, 1);
    const names = voices.map((v) => v.buffer.name).sort(), want = [...PICK_MIX[cls].map(([n]) => n), 'ui_confirmation_002'].sort();
    ok(JSON.stringify(names) === JSON.stringify(want), `${cls}: its two recordings and the chord, nothing else`, names.join(','));
    ok(s.synth === 0, `${cls}: no made-up tones`);
    ok(s.lastPlay >= before, `${cls}: the page's plain click stays out of it`);
    ok(voices.every((v) => v.at - ctx.currentTime <= 0.25), `${cls}: everything starts within a quarter of a second`);
  }
  // a second pick: the first is faded out, never both
  voices.length = 0;
  s.classPick('mage', 0);
  const first = [...voices];
  s.classPick('rogue', 2);
  ok(first.every((v) => v.gain.gain.to === 0 && v.stopAt > 0), 'the pick before is faded out and stopped');
  ok(s.pickVoices.length === 3 && s.pickVoices.every((v) => !first.includes(v.src)), 'only the new pick is sounding');
  // each of a class's three paths at its own pitch
  const rates = [0, 1, 2].map((nth) => { voices.length = 0; s.classPick('warrior', nth); return voices[0].playbackRate.value; });
  ok(rates[0] < rates[1] && rates[1] < rates[2], 'a class\'s three paths: three pitches', rates.join(' '));
}
{
  // its recordings still loading (the first pick of a visit): no other sound in their place, and the pick once they arrive
  const s = make([]);
  s.clipReady = (n) => !!(s.clips.get(n) && s.clips.get(n).buf);
  voices.length = 0;
  s.classPick('archer', 1);
  ok(voices.length === 0 && s.synth === 0, 'still loading: silent, not the made-up tones');
  for (const n of all) s.clips.set(n, { buf: { name: n } });
  await wait(140);
  ok(voices.length === 3 && s.synth === 0, 'arrived: the pick plays', String(voices.length));
  // chosen again before they arrived: only the last one plays
  const t = make([]); t.clipReady = (n) => !!(t.clips.get(n) && t.clips.get(n).buf);
  voices.length = 0;
  t.classPick('archer', 1); t.classPick('mage', 1);
  for (const n of all) t.clips.set(n, { buf: { name: n } });
  await wait(140);
  ok(voices.length === 3 && voices.some((v) => v.buffer.name === 'k_bell_heavy2') && !voices.some((v) => v.buffer.name === 'creak3'), 'two chosen while loading: only the last sounds', voices.map((v) => v.buffer.name).join(','));
}
if (hasFfmpeg()) {
  const got = {};
  for (const [cls, mix] of Object.entries(PICK_MIX)) for (const k of [0.94, 1, 1.07]) got[cls + ' ' + k] = measure([...mix, BED], k);
  const levels = Object.values(got).map((m) => m.rms), lo = Math.min(...levels), hi = Math.max(...levels);
  ok(hi - lo <= 2, 'every class and path within 2 dB of each other', `${lo.toFixed(1)} to ${hi.toFixed(1)}`);
  ok(lo >= -27 && hi <= -21, 'around -24 dB: clear, not a bang', `${lo.toFixed(1)} to ${hi.toFixed(1)}`);
  for (const [k, m] of Object.entries(got)) ok(m.peak <= -4, `${k}: its peak well under full scale`, m.peak.toFixed(1));
} else console.log('(ffmpeg not here: the loudness part skipped)');
console.log(`class pick: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
