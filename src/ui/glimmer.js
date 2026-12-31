// (2.112.0) Reading a glimmer. Ko Ko, 31 December 2026: "glimmers are too boring with the same boring background. could also help users understand the text better". What is behind it is the place it stands in (main.js leans the
// camera in low on it); what is written there looks like what it is written on (paper, stone, wood, cloth), what your hero thinks looks like a thought; a picture says what it is, the people in it have faces, and one plain line says what it tells you.
import { GLIMMER_WORDS, GLIMMER_PEOPLE, NOT_THEM } from './glimmerwords.js';
import { NPCS } from '../sim/story.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** What it is written on. */
const ON = { note: 'paper', book: 'paper', picture: 'paper', cloth: 'cloth', post: 'wood', door: 'wood', boat: 'wood', tree: 'wood', chair: 'wood', tally: 'wood', cradle: 'wood', stone: 'stone', bone: 'stone', bell: 'stone', coin: 'stone', crown: 'stone', blade: 'stone' };
export const glimmerOn = (id) => ON[(GLIMMER_WORDS[id] || [])[0]] || 'air';
const G = { // 32 x 32, line and fill
  post: '<path d="M14.500 14v16h3V14" class="f2"/><path d="M5 5h20l4 4.500-4 4.500H5z" class="f"/><path d="M9 8.200h12M9 11h8"/>', rabbit: '<path d="M11 14C8 8 9 2.500 11.200 2.500S14 8 14 13M18 13c0-5 .6-9 2.800-9S23.500 9 21 14" class="f"/><ellipse cx="16" cy="20.500" rx="9" ry="8" class="f"/><circle cx="12.800" cy="19" r="1.300" class="d"/><circle cx="19.200" cy="19" r="1.300" class="d"/><path d="M14.800 22.500l1.200 1 1.200-1"/>',
  stone: '<path d="M8 29V11c0-5 3.500-8 8-8s8 3 8 8v18z" class="f"/><path d="M12 12h8M12 16h8M12 20h5M5 29h22"/>', tally: '<rect x="4" y="5" width="24" height="22" rx="2" class="f"/><path d="M9 10v12M13 10v12M17 10v12M21 10v12M6.500 19.500l18-7"/>', door: '<path d="M7 29V12a9 9 0 0 1 18 0v17z" class="f"/><path d="M12 6v23M20 6v23M4 29h24"/><circle cx="17.500" cy="18" r="1.200" class="d"/>',
  fire: '<path d="M16 3c1 5 7.500 8 7.500 15.500A7.500 7.500 0 0 1 16 26a7.500 7.500 0 0 1-7.500-7.500C8.500 14 12 13 12 9c2 1 3 2.500 3 4.500C17 11 17 7 16 3z" class="f"/><path d="M6 29l20-4M6 25l20 4"/>', boot: '<path d="M11 4h9v13c4 2 8 2.500 8 7v3H11z" class="f"/><path d="M11 8.500h9M11 12h6M11 24h17"/>', book: '<path d="M16 8C12 5 7 5 3.500 6v19c3.500-1 8.500-1 12.500 2 4-3 9-3 12.500-2V6C25 5 20 5 16 8z" class="f"/><path d="M16 8v19M7 11c2-.4 4-.2 6 .6M7 15.500c2-.4 4-.2 6 .6M19 11.600c2-.8 4-1 6-.6M19 16.100c2-.8 4-1 6-.6"/>',
  picture: '<rect x="4" y="5" width="24" height="22" rx="1.500" class="f"/><circle cx="11" cy="12" r="2.200"/><path d="M6.500 24l7-7 4.500 4 3.500-3.500 4 4.500"/>', cloth: '<path d="M7 3v26" class="w"/><path d="M7 5c6-3 10 3 19 0-1.500 4-1.500 8 1 12-9 3-14-3-20 0z" class="f"/><path d="M12 9.500c3 0 6 1.700 10 1.500"/>', light: '<path d="M11 10h10l2 15H9z" class="f"/><path d="M12 10a4 4 0 0 1 8 0M8 28h16M16 21.500c2-1.700 1.500-4 0-6-1.500 2-2 4.300 0 6z"/><path d="M4 14l-2.500-1M4 20l-2.500 1M28 14l2.500-1M28 20l2.500 1"/>',
  tree: '<path d="M14 20h4v9h-4z" class="f2"/><path d="M16 2.500c5 0 7 3.500 6.500 6.500 3.500 1 4.500 7.500 0 9.500-3 1.500-10 1.500-13 0-4.500-2-3.500-8.500 0-9.500C9 6 11 2.500 16 2.500z" class="f"/><path d="M12 11l4 3 4-4"/>', plant: '<path d="M16 29V14"/><path d="M16 17C9 18 6 14 6 8c7 0 10 3 10 9zM16 14c0-6 3-9 10-9 0 7-4 10-10 9z" class="f"/><path d="M10 29h12"/>', note: '<path d="M6 3h15l5 5v21H6z" class="f"/><path d="M21 3v5h5M10 12h12M10 16h12M10 20h12M10 24h7"/>',
  animal: '<ellipse cx="16" cy="21" rx="6.500" ry="5.500" class="f"/><ellipse cx="6.500" cy="15" rx="2.700" ry="3.600" class="f"/><ellipse cx="12.300" cy="8.500" rx="2.800" ry="4" class="f"/><ellipse cx="19.700" cy="8.500" rx="2.800" ry="4" class="f"/><ellipse cx="25.500" cy="15" rx="2.700" ry="3.600" class="f"/>', cup: '<path d="M6 12h16v8a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" class="f"/><path d="M22 14h3a3 3 0 0 1 0 7h-3.500M10 9c-1.500-2 1.500-3 0-5.500M14 9c-1.500-2 1.500-3 0-5.500M18 9c-1.500-2 1.500-3 0-5.500"/>', glass: '<path d="M16 2.500l8 9-3 15-5 3-5-3-3-15z" class="f"/><path d="M8 11.500h16M16 2.500l-3.500 9L16 29.500l3.500-18z"/>',
  song: '<path d="M12 24V6l14-3v18"/><ellipse cx="8.500" cy="24.500" rx="4" ry="3.200" class="f"/><ellipse cx="22.500" cy="21.500" rx="4" ry="3.200" class="f"/><path d="M12 11l14-3"/>', blade: '<path d="M26.500 3L28 4.500 14.500 21l-3.500-3.500z" class="f"/><path d="M8 15.500l8.500 8.500M11 21l-6.500 7.500"/>', water: '<path d="M16 3c5 7 8 10.500 8 15a8 8 0 0 1-16 0c0-4.500 3-8 8-15z" class="f"/><path d="M12 19a4 4 0 0 0 4 4M4 29c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0 4 1.500 6 0"/>',
  prints: '<path d="M8 4c3 0 4 3 3.500 6.500L11 14H6.500C5.500 10 5 4 8 4z" class="f"/><ellipse cx="8.800" cy="17.800" rx="2.300" ry="2" class="f"/><path d="M23 12c3 0 3 6 2 10h-4.500L20 18.500C19.500 15 20 12 23 12z" class="f"/><ellipse cx="22.800" cy="25.800" rx="2.300" ry="2" class="f"/>', sky: '<path d="M16 2.500l3 9.500 10 .3-8 6 3 9.700-8-5.900L8 28l3-9.700-8-6 10-.3z" class="f"/>', cradle: '<path d="M5 8c0 9 2 13 11 13s11-4 11-13" class="f"/><path d="M4 8h24M4 27c7 3 17 3 24 0M10 20.500L8.500 28M22 20.500l1.500 7.500M11 12v5M16 12v6M21 12v5"/>',
  coin: '<circle cx="16" cy="16" r="12" class="f"/><circle cx="16" cy="16" r="8.500"/><path d="M11 19l-1-6 3.500 2.500L16 11l2.500 4.500L22 13l-1 6z"/>', bone: '<path d="M8 13c-4 1-5-4-2-5-.5-3.500 5-3.500 4.700.5L21 19c3-1 5 1.500 3.700 3.600C28 24 26 28.500 22.500 27c-2 1.500-4.700-.5-3.700-3.500L8.700 13z" class="f"/>', boat: '<path d="M4 20h24l-4 8H8z" class="f"/><path d="M16 20V3l9 13H16M16 7l-7 9h7"/>', bell: '<path d="M7 23c3-3 2-6 2.500-11a6.500 6.500 0 0 1 13 0C23 17 22 20 25 23z" class="f"/><path d="M16 5.500V3M13 26a3 3 0 0 0 6 0"/>',
  chair: '<path d="M9 3h14v13H9z" class="f"/><path d="M8 16h16v4H8z" class="f2"/><path d="M9 20v9M23 20v9M13 3v13M19 3v13"/>', crown: '<path d="M4 24L3 9l7 6 6-10 6 10 7-6-1 15z" class="f"/><path d="M5 28h22"/><circle cx="16" cy="19.500" r="1.600" class="d"/>',
};
export const glimmerIcon = (id) => `<i class="gl-ico" aria-hidden="true"><svg viewBox="0 0 32 32">${G[(GLIMMER_WORDS[id] || [])[0]] || G.sky}</svg></i>`;
export const glimmerShort = (id) => (GLIMMER_WORDS[id] || ['', ''])[1];
export const GLIMMER_KINDS = Object.keys(G);
const caps = (t) => { const a = t.replace(/[^A-Za-z]/g, ''); return a.length >= 5 && a.replace(/[^A-Z]/g, '').length / a.length > 0.75; };
/** Pure: the words in order, each piece either written there or your hero's own: [{ on: true|false, text }]. */
export function glimmerParts(text) {
  const P = String(text).split(/\n+/).map((t) => t.trim()).filter(Boolean), out = []; let open = false;
  P.forEach((t, i) => {
    const sign = /^—/.test(t), q = (t.match(/"/g) || []).length; let on = open || sign || t[0] === '"' || caps(t);
    if (!on && out.length && out[out.length - 1].on) { const next = P.slice(i + 1).findIndex((u) => /^—/.test(u)); if (next === 0) on = true; } // between what is written and who signed it
    if (q % 2) open = !open; const last = out[out.length - 1]; if (last && last.on === on) last.text.push(t); else out.push({ on, text: [t] });
  });
  return out;
}
/** Pure: who is named in it: [{ name, face, who }]. */
export function glimmerPeople(id, text) {
  const out = [], not = NOT_THEM[id] || [];
  for (const [name, [face, who]] of Object.entries(GLIMMER_PEOPLE)) {
    if (not.includes(name) || !new RegExp(`\\b${name}\\b`).test(text)) continue; const n = NPCS[face], shown = n ? n.name : /Queen/.test(name) ? 'Queen Maren' : /treasurer/i.test(name) ? 'The Treasurer' : name;
    if (!out.some((o) => o.name === shown)) out.push({ name: shown, key: name, face, who: who || (n ? n.role : '') });
  }
  return out.slice(0, 4);
}
/** A line: names, and what is quoted or carved inside it, stand out. */
function words(t, on, people) {
  let h = esc(t); if (!on) h = h.replace(/&quot;(.+?)&quot;/g, '<q>$1</q>').replace(/(?:\b[A-Z][A-Z'’]+\b[ ,.?!:;'-]*){2,}/g, (m) => { const s = m.replace(/\s+$/, ''); return `<span class="gl-cut">${s}</span>${m.slice(s.length)}`; });
  for (const p of people) h = h.replace(new RegExp(`\\b${p.key}\\b`), (m) => `<b class="gl-name">${m}</b>`); return h;
}
/** The page itself. `face(id)`: a picture's address, or ''. */
export function glimmerHtml(id, text, { face }) {
  const people = glimmerPeople(id, text), left = people.slice();
  const body = glimmerParts(text).map((p) => `<div class="${p.on ? 'gl-on' : 'gl-you'}">${p.text.map((t) => { const h = words(t, p.on, left); return `<p${/^—/.test(t) ? ' class="gl-sign"' : caps(t) && p.on ? ' class="gl-big"' : ''}>${h}</p>`; }).join('')}</div>`).join('');
  const who = people.map((p) => { const f = p.face && face(p.face); return `<span class="gl-p">${f ? `<i><img src="${f}" alt="" draggable="false"></i>` : `<i class="no">${esc(p.name.replace(/^(Queen|The|Elder|Sister) /, '')[0])}</i>`}<span><b>${esc(p.name)}</b><small>${esc(p.who)}</small></span></span>`; }).join('');
  return { body, short: `<b>In short</b><span>${esc(glimmerShort(id))}</span>`, who };
}
