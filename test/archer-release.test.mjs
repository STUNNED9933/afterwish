// Regression for Sharpshooter Deadeye's channel-to-release pose mapping.
// The renderer must use the dedicated arc_deadeye timeline; arc_power reaches a different
// pose after the sim channel ends and makes the shot visibly leave late.
import fs from 'node:fs';
const rigged = fs.readFileSync(new URL('../src/render/rigged.js', import.meta.url), 'utf8');
if (!rigged.includes("deadeye: { clip: 'arc_deadeye'")) throw new Error('Deadeye is not mapped to the channel-aligned arc_deadeye move');
if (rigged.includes("deadeye: { clip: 'arc_power'")) throw new Error('Deadeye regressed to the generic arc_power move');
console.log('archer release: passed');
