// (2.38.0) The Ember Road's page (sim/emberroad.js), and the last step of making a character while a Burning is on: whether it burns.
// Ko Ko, 24 Dec 2026: "it should have a road map with rewards to help boost leveling"; "choose to make the character burning or not
// during character creation last step (should include an explanation, and recommending new players to hit yes)".
import { burnLit, ROAD, roadGoods, roadReady, EMBER_CHEST } from '../sim/emberroad.js';
import { USE } from '../sim/consumables.js';
import { CONFIG } from '../config.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHEST = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 23C5 13 10 9 24 9s19 4 19 14z" fill="#a8683c" stroke="#2a140a" stroke-width="1.600"/><path d="M9 22c.3-7 4-10 12-10.600" fill="none" stroke="#dba067" stroke-width="2.200" stroke-linecap="round"/><path d="M5 24h38v14c0 2-1.300 3.200-3.200 3.200H8.200C6.300 41.200 5 40 5 38z" fill="#8a4f2c" stroke="#2a140a" stroke-width="1.600"/><path d="M8 32.500h32" stroke="#6a3a1f" stroke-width="1.400"/><path d="M4 21.500h40v4.500H4z" fill="${c}" stroke="#2a140a" stroke-width="1.300"/><path d="M5 38v-4.500L10.500 41H8.200C6.300 41 5 40 5 38zM43 38v-4.500L37.500 41h2.300c1.900 0 3.200-1 3.200-3z" fill="${c}"/><rect x="19" y="19.500" width="10" height="11.500" rx="2" fill="${c}" stroke="#2a140a" stroke-width="1.500"/><path d="M20.500 21h7" stroke="#fff" stroke-width="1.300" opacity=".7"/><circle cx="24" cy="24.800" r="1.700" fill="#2a140a"/><path d="M24 25.500v2.700" stroke="#2a140a" stroke-width="1.800" stroke-linecap="round"/></svg>`;
const FLASK = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 7h10v9l8 15c3 6 0 11-6 11H17c-6 0-9-5-6-11l8-15z" fill="#dfeaf6" opacity=".28" stroke="#f0f6ff" stroke-width="1.600"/><path d="M15 27h18l2.600 5c2.200 4.600.2 8-4.600 8H17c-4.800 0-6.800-3.400-4.600-8z" fill="${c}"/><path d="M24 24c4 4 5 7 5 9a5 5 0 0 1-10 0c0-3 3-4 5-9z" fill="#fff0b0" opacity=".85"/><rect x="17.500" y="5" width="13" height="4" rx="1.500" fill="#a87848"/></svg>`;
const DROP = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 8h8v7l5 5c3 3 4 6 4 10 0 7-5 11-13 11S11 37 11 30c0-4 1-7 4-10l5-5z" fill="#eaf2ff" opacity=".25" stroke="#f0f6ff" stroke-width="1.600"/><path d="M13 27h22c.4 1 .6 2 .6 3 0 6-4.400 9.400-11.600 9.400S12.400 36 12.400 30c0-1 .2-2 .6-3z" fill="${c}"/><rect x="18.500" y="5.500" width="11" height="4" rx="1.400" fill="#a87848"/></svg>`;
const RES = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#3a3358" stroke="#f2e6c0" stroke-width="2.200"/><path d="M24 10l3.600 10.400L38 24l-10.400 3.600L24 38l-3.600-10.400L10 24l10.400-3.600z" fill="#f2e6c0"/><circle cx="24" cy="24" r="3.200" fill="#fff"/></svg>'; // (2.78.3) Resonance
const TOKEN = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="${c}"/><circle cx="24" cy="24" r="11.500" fill="none" stroke="#7a5510" stroke-width="2"/><path d="M18 21h12l1.500 11h-15zM20.500 21c0-6 7-6 7 0" fill="none" stroke="#7a5510" stroke-width="2.200"/></svg>`;
/** A kind of the Use tab as a picture, in its own colour. */
export const useArt = (id) => { const U = USE[id] || {}, c = U.color || '#fff'; return U.glyph === 'chest' ? CHEST(c) : id === 'draught' ? FLASK(c) : U.glyph === 'token' ? TOKEN(c) : DROP(c); };

// the road itself: twelve bends across a 960 by 300 plate
const PTS = ROAD.map((_, i) => { const u = i / (ROAD.length - 1); return [58 + u * 844, 158 + Math.sin(i * 1.12 + 0.4) * 62 - u * 26]; });
const curve = (P) => P.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1], m = (a + x) / 2; return `${d}C${m} ${b} ${m} ${y} ${x} ${y}`; }, '');
const ROAD_D = curve(PTS);
/** How far along the road (0 to 1) a hero of this level stands: evenly between the stops, whatever levels lie between them. */
export function roadAt(level) {
  let i = 0; while (i + 1 < ROAD.length && level >= ROAD[i + 1].at) i++;
  if (i === ROAD.length - 1) return 1;
  return (i + Math.max(0, level - ROAD[i].at) / (ROAD[i + 1].at - ROAD[i].at)) / (ROAD.length - 1);
}
const plateSvg = (u) => `<svg class="er-line" viewBox="0 0 960 300" preserveAspectRatio="none" aria-hidden="true">
  <path d="${ROAD_D}" class="er-bed"/><path d="${ROAD_D}" class="er-cobble"/>
  <path d="${ROAD_D}" class="er-lit" pathLength="1" style="stroke-dasharray:${u} 1"/><path d="${ROAD_D}" class="er-hot" pathLength="1" style="stroke-dasharray:${u} 1"/></svg>`;

/** (2.66.0) The page for a hero that does not burn, while a Burning is on: what it is, and the way to one. F: sim/chars.js burnAllowance; opts: { onMake(), onClose() } */
export function renderBurnInfo(root, F, o) {
  const N = CONFIG.BURNING.extra + 1, U = CONFIG.BURNING.until, day = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  root.innerHTML = `<div class="er-card er-info" role="dialog" aria-label="Burning">
    <header><h2>${esc(F.name)}</h2><p>Until ${day(Date.parse(`${F.to}T12:00:00Z`))}. This hero is not Burning: only a new character can be.</p><button type="button" class="ghost er-close">Close <kbd>Esc</kbd></button></header>
    <ul class="er-facts"><li>${useArt('draught')}<span><b>${N} levels for every one</b>up to level ${U}</span></li><li>${useArt('ember1')}<span><b>Gear that grows with you</b>and gifts at ${ROAD.length} stops on the way</span></li><li>${useArt('ember5')}<span><b>A Mythic weapon to keep</b>at the end of the road</span></li></ul>
    <div class="er-make"><button type="button" class="primary"${F.left ? '' : ' disabled'}>${F.left ? 'Make a Burning character' : 'None left for now'}</button><p>${F.left ? `You can make ${F.left} more.` : `All ${F.given} of yours are made.`}${F.next ? ` Another comes on ${day(F.next)}.` : ''}</p></div></div>`;
  root.querySelector('.er-close').onclick = o.onClose;
  root.querySelector('.er-make button').onclick = o.onMake;
}

/** The page. opts: { player, pick, onPick(at), onClaim(at), onClaimAll(), onOpen(id), onClose() } */
export function renderRoad(root, o) {
  const p = o.player, got = new Set((p.ember && p.ember.got) || []), ready = new Set(roadReady(p).map((R) => R.at));
  const next = ROAD.find((R) => !got.has(R.at)) || ROAD[ROAD.length - 1], pick = ROAD.find((R) => R.at === o.pick) || next, u = roadAt(p.level);
  const burning = p.burning && p.level < CONFIG.BURNING.until, step = p.burnTo > p.level + 1 ? CONFIG.BURNING.carried + 1 : CONFIG.BURNING.extra + 1;
  const held = (p.use || []).filter((s) => USE[s.id] && USE[s.id].open);
  const nodes = ROAD.map((R, i) => {
    const st = got.has(R.at) ? 'got' : ready.has(R.at) ? 'ready' : 'far', lead = roadGoods(R, Math.max(p.level, R.at))[0][0];
    return `<button type="button" class="er-stop ${st}${R === pick ? ' on' : ''}" data-at="${R.at}" style="left:${(PTS[i][0] / 960) * 100}%;top:${(PTS[i][1] / 300) * 100}%" aria-label="Level ${R.at}: ${esc(R.says)}. ${st === 'got' ? 'Claimed' : st === 'ready' ? 'Ready to claim' : 'Not reached yet'}"><span>${useArt(lead)}</span><b>${R.at}</b></button>`;
  }).join('');
  const goods = roadGoods(pick, Math.max(p.level, pick.at)).map(([id, n]) => `<li title="${esc(USE[id].desc)}">${useArt(id)}<span><b>${esc(USE[id].name)}</b>${n > 1 ? `<i>× ${n}</i>` : ''}</span></li>`).join('')
    + (pick.res ? `<li title="The Depths of the Deep and Caelum ask for it. It does not fade.">${RES}<span><b>+${pick.res} Resonance</b><i>for good</i></span></li>` : '')
    + (pick.keep ? `<li title="It is yours: it does not fade.">${CHEST('#ff5a5a')}<span><b>A Mythic weapon to keep</b><i>and the title Emberborn</i></span></li>` : '');
  const is = got.has(pick.at) ? 'got' : ready.has(pick.at) ? 'ready' : 'far';
  root.innerHTML = `<div class="er-card" role="dialog" aria-label="The Ember Road">
    <header><h2>The Ember Road</h2><p>${burning && !burnLit(p) ? `Your flame catches at level ${p.burnFrom}. From there every level you earn counts as ${CONFIG.BURNING.extra + 1}, until level ${CONFIG.BURNING.until}.` : burning ? `Every level you earn brings ${step - 1} more with it, until level ${p.burnTo > p.level + 1 ? p.burnTo : CONFIG.BURNING.until}.` : 'This hero no longer burns. Stops you passed can still be claimed.'}</p><button type="button" class="ghost er-close">Close <kbd>Esc</kbd></button></header>
    <div class="er-plate">${plateSvg(u)}${nodes}</div>
    <section class="er-pick"><div class="er-what"><h3>Level ${pick.at}</h3><p>${esc(pick.says)}</p></div><ul>${goods}</ul>
      <button type="button" class="${is === 'ready' ? 'primary' : ''} er-claim"${is === 'ready' ? '' : ' disabled'}>${is === 'got' ? 'Claimed' : is === 'ready' ? 'Claim' : `${pick.at - p.level} level${pick.at - p.level === 1 ? '' : 's'} to go`}</button>${ready.size > 1 ? `<button type="button" class="primary er-all">Claim all ${ready.size}</button>` : ''}</section>
    ${held.length ? `<section class="er-held"><h3>In your bag</h3>${held.map((s) => `<button type="button" data-open="${s.id}" title="${esc(USE[s.id].desc)}">${useArt(s.id)}<span><b>${esc(USE[s.id].name)}${s.n > 1 ? ` × ${s.n}` : ''}</b><i>${EMBER_CHEST[s.id] ? 'Open' : 'Drink'}</i></span></button>`).join('')}</section>` : ''}
    <footer>Kindled gear is lent: it cannot be enhanced, traded or sold, and it fades at level ${CONFIG.BURNING.until}.</footer></div>`;
  root.querySelector('.er-close').onclick = o.onClose;
  for (const b of root.querySelectorAll('.er-stop')) b.onclick = () => o.onPick(Number(b.dataset.at));
  root.querySelector('.er-claim').onclick = () => o.onClaim(pick.at);
  const all = root.querySelector('.er-all'); if (all) all.onclick = o.onClaimAll;
  for (const b of root.querySelectorAll('[data-open]')) b.onclick = () => o.onOpen(b.dataset.open);
}

/** The last step of making a character. host: what the name form stood in; F: sim/chars.js burnAllowance; then(choice) or back(). */
export function flameStep(host, F, name, then, back, first = false) {
  const el = document.createElement('section'), N = CONFIG.BURNING.extra + 1, U = CONFIG.BURNING.until, day = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), none = F.left < 1;
  const more = F.next ? ` One more comes on ${day(F.next)}.` : '';
  el.className = 'cm-flame';
  el.setAttribute('aria-label', 'Burning or not');
  el.innerHTML = `<div class="cf-in"><header><p>${esc(F.name)}, until ${day(Date.parse(`${F.to}T12:00:00Z`))}</p><h2>Should ${esc(name)} burn?</h2></header>
    <div class="cf-cards">
      <button type="button" class="cf-yes" data-burn="yes"${none ? ' disabled' : ''}><em>${none ? 'None left for now' : `${F.left} of ${F.given} left`}</em><h3>Burning</h3><p>${first ? `From level ${CONFIG.BURNING.first}, every` : 'Every'} level you earn counts as ${N}, up to level ${U}. ${first ? 'Until then you climb one at a time, with room to learn each new skill. ' : ''}Along the way the Ember Road hands you gear that levels with you, draughts of EXP, and a Mythic weapon to keep at the end.</p>
        <span class="cf-road" aria-hidden="true">${[1, 30, 60, 100, 150].map((l, i) => `<i>${useArt(['ember1', 'ember4', 'ember5', 'ember6', 'wishing'][i])}<b>${l}</b></i>`).join('')}</span></button>
      <button type="button" class="cf-no" data-burn="no"><h3>The usual pace</h3><p>One level at a time, in gear you find yourself. For a second visit, or if you would rather linger in each region.</p></button>
    </div>
    <footer><b>${none ? `All ${F.given} of your Burning characters are made.` : `Your account can have ${F.given} Burning ${F.given === 1 ? 'character' : 'characters'} so far.`}</b>${more} Picked a path you don't enjoy? Delete that character and its Burning comes back. There is no other way to move it.</footer>
    <button type="button" class="ghost cf-back">Back</button></div>`;
  host.append(el);
  const done = (f) => { el.remove(); f(); };
  for (const b of el.querySelectorAll('[data-burn]')) b.onclick = () => done(() => then(b.dataset.burn === 'yes'));
  el.querySelector('.cf-back').onclick = () => done(back);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(back); } });
  el.querySelector(none ? '.cf-no' : '.cf-yes').focus();
  return el;
}
