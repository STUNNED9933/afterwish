// (2.20.4) How loud a class's pick is, measured: the recordings mixed as the game plays them (volume, pitch, delay,
// cut) with ffmpeg, then the level over the first 0.6 s and the peak. `node tools/sound/pickmix.mjs` prints the four;
// test/classpick.test.mjs holds them to one loudness. Needs ffmpeg (the test skips that part without it).
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PICK_MIX } from '../../src/audio.js';

const SFX = fileURLToPath(new URL('../../assets/sfx/', import.meta.url));
export const hasFfmpeg = () => spawnSync('ffmpeg', ['-version']).status === 0;
export const BED = ['ui_confirmation_002', { vol: 0.14 }];

/** { rms: dB over the first 0.6 s, peak: dB } of a pick: its layers [[clip, { vol, rate, delay, dur }]], rates times `k` */
export function measure(layers, k = 1) {
  const out = join(mkdtempSync(join(tmpdir(), 'pick-')), 'mix.wav');
  const args = ['-loglevel', 'error', '-y'], f = [];
  layers.forEach(([clip, o], i) => {
    args.push('-i', SFX + clip + '.mp3');
    const rate = (o.rate || 1) * k, delay = o.delay || 0;
    let c = `[${i}:a]aresample=48000,asetrate=${48000 * rate},aresample=48000,volume=${o.vol ?? 0.6},adelay=${Math.round(delay * 1000)}:all=1`;
    if (o.dur) c += `,afade=t=out:st=${delay + o.dur * 0.6}:d=${o.dur * 0.4}`;
    f.push(c + `[a${i}]`);
  });
  f.push(layers.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${layers.length}:normalize=0,apad=pad_dur=0.2[o]`);
  const made = spawnSync('ffmpeg', [...args, '-filter_complex', f.join(';'), '-map', '[o]', '-ac', '1', out]);
  if (made.status !== 0) throw new Error('ffmpeg: ' + made.stderr);
  const stat = (af) => spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', af, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const rms = Number(/RMS level dB: ([-0-9.]+)/.exec(stat('atrim=0:0.6,astats=metadata=0:measure_overall=RMS_level:measure_perchannel=0'))[1]);
  const peak = Number(/Peak level dB: ([-0-9.]+)/.exec(stat('astats=metadata=0:measure_overall=Peak_level:measure_perchannel=0'))[1]);
  return { rms, peak };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [cls, mix] of Object.entries(PICK_MIX)) for (const k of [0.94, 1, 1.07]) { const m = measure([...mix, BED], k); console.log(cls.padEnd(8), 'pitch', k, ' level', m.rms.toFixed(1), 'dB  peak', m.peak.toFixed(1), 'dB'); }
}
