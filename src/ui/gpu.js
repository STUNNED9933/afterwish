// (2.74.0) What the browser is drawing with, by its name, and the graphics level Automatic should begin at. It began on High for every card there is, and a laptop's browser
// very often draws with the small chip inside the processor even when the laptop has a gaming card: High there is a picture so slow that the whole browser can stop answering.
// Pure: test/gpu.test.mjs.

/** 'soft' (no card at all), 'weak' (an old built-in chip, a phone), 'built-in' (a newer one), 'old' (a small or old card), 'card'. */
export function gpuKind(name) {
  const n = String(name || '');
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n)) return 'soft';
  if (/Intel/i.test(n)) return /Arc\(TM\) [AB]\d{3}|Arc [AB]\d{3}/i.test(n) ? 'card' : /Iris|Arc/i.test(n) ? 'built-in' : 'weak';
  if (/Adreno|Mali|PowerVR/i.test(n)) return 'weak';
  if (/Radeon/i.test(n) && !/\bRX\b|\bPro\b|\bVII\b/i.test(n)) return 'built-in';
  if (/GeForce (MX ?\d|GT ?\d|[789]\d\d ?M|GTX? ?[6789]\d\d)/i.test(n)) return 'old';
  return 'card';
}
export const GPU_START = { soft: 'lowest', weak: 'low', 'built-in': 'medium', old: 'medium', card: 'high' };
const ORDER = ['high', 'medium', 'low', 'lowest'];
const KEEP = 3 * 864e5; // what was found to run well is where it begins for three days, then High (or the chip's own) is tried again
/** Where Automatic begins. `last`: { gpu, level, t } of the last time a level was taken off. */
export function autoStart(name, last, now) {
  const from = GPU_START[gpuKind(name)];
  if (!last || last.gpu !== name || !ORDER.includes(last.level) || now - last.t > KEEP || last.t > now) return from;
  return ORDER[Math.max(ORDER.indexOf(from), ORDER.indexOf(last.level))];
}
/** The name as a person would say it. */
export function gpuSay(name) {
  const n = String(name || ''), m = n.match(/ANGLE \([^,]*, ?(.*?)(?: \(0x[0-9a-f]+\))?(?: Direct3D.*| OpenGL.*|, .*)\)?$/i);
  return (m ? m[1] : n).replace(/\((?:R|TM)\)/gi, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}
