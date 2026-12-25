// (2.57.1) Every land the game draws has a ground, a sky, things that grow, colours and a bed of sound of its own. The eight Far Lands had no ground or sky for eleven days: nothing
// failed, they were quietly drawn as the Greenwood.
//   node test/looks.test.mjs
import fs from 'node:fs';
import { MAPS, buildMap } from '../src/sim/maps.js';
import { lookOf } from '../src/sim/landwater.js';
const env=fs.readFileSync(new URL('../src/render/environment.js', import.meta.url),'utf8'), bio=fs.readFileSync(new URL('../src/render/biomes.js', import.meta.url),'utf8'), ren=fs.readFileSync(new URL('../src/render/renderer.js', import.meta.url),'utf8'), main=fs.readFileSync(new URL('../src/main.js', import.meta.url),'utf8');
const F=await import('../src/render/farlook.js');
const keys=(s,name)=>{ const i=s.indexOf(name), t=s.slice(i, s.indexOf('\n};',i)); return new Set([...t.matchAll(/(?:^|\n|[{,] ?)\s*(\w+): [{'[]/g)].map(m=>m[1])); };
const G=new Set([...keys(env,'export const GROUND = '),...Object.keys(F.FAR_GROUND)]), B=new Set([...keys(bio,'BIOMES = '),...Object.keys(F.FAR_BIOMES)]), T=new Set([...keys(ren,'const MAP_THEMES = '),...Object.keys(F.FAR_THEMES)]);
const mood=env.slice(env.indexOf('export const THEME_MOOD'),env.indexOf('\n',env.indexOf('export const THEME_MOOD'))); const M=new Set([...[...mood.matchAll(/(\w+): '/g)].map(m=>m[1]),...Object.keys(F.FAR_MOOD)]);
const amb=main.slice(main.indexOf('const AMBIENCE = {'),main.indexOf('};',main.indexOf('const AMBIENCE = {'))); const A=new Set([...amb.matchAll(/(\w+): '/g)].map(m=>m[1]));
let bad=0; const seen={}; for(const id in MAPS){ const m=buildMap(id), l=lookOf(m); (seen[l]=seen[l]||{maps:[],theme:new Set()}).maps.push(id); seen[l].theme.add(m.theme); }
for(const l in seen){ const miss=[]; if(!G.has(l)) miss.push('ground'); if(!B.has(l)) miss.push('biome'); if(!T.has(l)) miss.push('theme'); if(!M.has(l)) miss.push('mood'); for(const t of seen[l].theme) if(!A.has(t)) miss.push('ambience:'+t); const ok=!miss.length||(l==='meadow'&&miss.join()==='theme') /* (the meadow is the Greenwood's own, in the Greenwood's colours) */; if(!ok){ bad++; console.log('FAIL',l,'has no',miss.join(', '),'('+seen[l].maps.slice(0,8).join()+')'); } }
console.log(`looks: ${Object.keys(seen).length} lands, ${bad} wanting`);
process.exit(bad ? 1 : 0);
