// Choosing a path on the creation page. (2.20.4) Ko Ko, 22 December 2026: "can you please fix the sound for choosing during character selection". (2.68.0) 26 December: "The selection sound should be
// unique, the current ones are generic ... especially rogue as the sound of metal rubbing together sounds kind of painful. Hearing the bright clicking sound on top of the class specific sounds also
// gets annoying quickly". Each of the twelve has one recording of its own now (tools/sound/pathpicks.py): the checks of the four classes' two recordings and the chord on top went with them. This
// holds: one pick sounds at a time, only its recording, never the made-up tones nor the click; no two the same; and (with ffmpeg at hand) one loudness, nothing shrill, heard at once.
import { Sfx, PICK_CLIPS, pickOf } from '../src/audio.js';
import { ENTRY, ENTRY_SCENES } from '../src/ui/pathentry.js';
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
const all = [...PICK_CLIPS], wait = (ms) => new Promise((r) => setTimeout(r, ms)), paths = Object.keys(SPECS); // (2.74.0) the Mender's three have theirs too
ok(paths.length >= 12 && paths.every((p) => pickOf(p) === `pick_${p}`), 'every path has a recording of its own');
ok(['warrior', 'archer', 'rogue', 'mage'].every((c) => pickOf(c)), 'and so has a class on its own');
// (2.74.0) the drawn entries are gone ("the drawn effects for all are really bad"): each is a painting, shown as the sound lands
ok(paths.every((p) => ENTRY[p] && ENTRY[p].hit >= 0.1 && ENTRY[p].hit <= 0.6 && ENTRY[p].stay >= 0.7 && ENTRY[p].stay <= 1.4 && ENTRY[p].at.length === 3), 'every path has a way onto the page of its own (ui/pathentry.js)');
ok(paths.every((p) => existsSync(new URL(`../assets/art/fx/${p}.webp`, import.meta.url))), 'and a painting for it', paths.filter((p) => !existsSync(new URL(`../assets/art/fx/${p}.webp`, import.meta.url))).join(' '));
{ // (2.77.2) each has a scene of its own: a build, the blow, and where it goes back to; every painted piece it asks for is there
  ok(paths.every((p) => ENTRY_SCENES.includes(p) && ENTRY[p].lead >= 0.3 && ENTRY[p].lead + ENTRY[p].hit <= 1.15), 'every path has a scene, and none keeps you waiting', paths.filter((p) => !ENTRY_SCENES.includes(p)).join());
  const src = readFileSync(new URL('../src/ui/pathentry.js', import.meta.url), 'utf8'), pics = [...new Set([...src.matchAll(/S\.pic\('([a-z_]+)'/g), ...src.matchAll(/\['(rune_a|rune_b)', \d/g)].map((m) => m[1]))];
  ok(pics.length >= 10 && pics.every((n) => existsSync(new URL(`../assets/fx/fx_${n}.webp`, import.meta.url))), 'and its painted pieces exist', pics.filter((n) => !existsSync(new URL(`../assets/fx/fx_${n}.webp`, import.meta.url))).join());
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
ok(all.every((n) => existsSync(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)) && readFileSync(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)).length < 48000), 'all are there, and small'); // (2.74.0: 40 KB each; two channels now)
if (spawnSync('ffmpeg', ['-version']).status === 0) {
  const SR = 32000, loud = [];
  for (const n of all) {
    const r = spawnSync('ffmpeg', ['-v', '0', '-i', new URL(`../assets/sfx/${n}.mp3`, import.meta.url).pathname, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }).stdout, x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + (r.length & ~3)));
    let peak = 0, on = 0, sum = 0, hi = 0, lp = 0, hp = 0, most = 0; const q = 1 - Math.exp(-2 * Math.PI * 5000 / SR), b = 1 - Math.exp(-2 * Math.PI * 150 / SR), E = [];
    for (const v of x) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < x.length && !on; i++) if (Math.abs(x[i]) > peak * 0.05) on = i / SR;
    for (const v of x) { lp += (v - lp) * q; hp += (v - hp) * b; sum += v * v; hi += (v - lp) ** 2; E.push((v - hp) ** 2); }
    const m = Math.round(SR * 0.33); let w = 0; for (let i = 0; i < E.length; i++) { w += E[i]; if (i >= m) w -= E[i - m]; most = Math.max(most, w); }
    loud.push(10 * Math.log10(most / m));
    ok(peak <= 0.93 /* (2.74.0) 0.72: they are blows now, held to one loudness, and a blow has a point to it */, `${n}: its peak under full scale`, peak.toFixed(2)); ok(on < 0.2, `${n}: heard at once`, on.toFixed(2)); ok(hi / sum < 0.15 /* 0.12: they cut through a laptop's speakers now; still no ringing */, `${n}: nothing shrill in it`, (hi / sum).toFixed(3));
  }
  ok(Math.max(...loud) - Math.min(...loud) <= 3, 'all as loud as each other', loud.map((v) => v.toFixed(1)).join(' '));
} else console.log('(ffmpeg not here: the loudness part skipped)');
console.log(`class pick: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
