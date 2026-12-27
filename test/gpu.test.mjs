// (2.74.0) node test/gpu.test.mjs
import { gpuKind, autoStart, gpuSay } from '../src/ui/gpu.js';
let bad = 0; const is = (n, a, b) => { const ok = a === b; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : `: ${a}, not ${b}`}`); };
const A = (v, n) => `ANGLE (${v}, ${n} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
const N3070 = A('NVIDIA', 'NVIDIA GeForce RTX 3070 (0x00002488)'), UHD = A('Intel', 'Intel(R) UHD Graphics 630 (0x00003E9B)'), XE = A('Intel', 'Intel(R) Iris(R) Xe Graphics (0x000046A6)'), VEGA = A('AMD', 'AMD Radeon(TM) Graphics (0x00001638)');
is('an RTX 3070', gpuKind(N3070), 'card'); is('a GTX 1650', gpuKind(A('NVIDIA', 'NVIDIA GeForce GTX 1650 (0x00001F91)')), 'card');
is('a GTX 960M', gpuKind(A('NVIDIA', 'NVIDIA GeForce GTX 960M (0x0000139B)')), 'old'); is('an MX150', gpuKind(A('NVIDIA', 'NVIDIA GeForce MX150 (0x00001D10)')), 'old');
is('Intel UHD', gpuKind(UHD), 'weak'); is('Iris Xe', gpuKind(XE), 'built-in'); is('an Arc A770', gpuKind(A('Intel', 'Intel(R) Arc(TM) A770 Graphics (0x000056A0)')), 'card');
is('a Radeon in the processor', gpuKind(VEGA), 'built-in'); is('an RX 6600', gpuKind(A('AMD', 'AMD Radeon RX 6600 (0x000073FF)')), 'card'); is('an RX Vega 56', gpuKind(A('AMD', 'Radeon RX Vega (0x0000687F)')), 'card');
is('no card', gpuKind('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)'), 'soft'); is('an Apple chip', gpuKind('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'), 'card'); is('a name kept back', gpuKind(''), 'card');
is('begins on High', autoStart(N3070, null, 5e12), 'high'); is('...and low on the small chip', autoStart(UHD, null, 5e12), 'low');
is('what ran well is kept', autoStart(N3070, { gpu: N3070, level: 'medium', t: 5e12 - 1e6 }, 5e12), 'medium'); is('...for three days', autoStart(N3070, { gpu: N3070, level: 'medium', t: 5e12 - 4 * 864e5 }, 5e12), 'high');
is('...and only for that card', autoStart(UHD, { gpu: N3070, level: 'lowest', t: 5e12 - 1 }, 5e12), 'low'); is('...and never lifts a chip over its start', autoStart(UHD, { gpu: UHD, level: 'high', t: 5e12 - 1 }, 5e12), 'low');
is('said plainly', gpuSay(UHD), 'Intel UHD Graphics 630'); is('said plainly (2)', gpuSay(N3070), 'NVIDIA GeForce RTX 3070');
process.exit(bad ? 1 : 0);
