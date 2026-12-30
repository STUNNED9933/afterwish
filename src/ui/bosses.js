// (2.107.0) The Bosses window (K): every boss with a room, on shelves by how strong it is, and one button to its door. Ko Ko: "we should have a dedicated boss UI to bring players to the boss map, just like in maplestory".
// A boss nobody has found yet is a dark shape and the name of its land. sim/bossdiff.js has the list, the four difficulties and what they pay.
import { bossBook, BOSS_DIFF, BOSS_DIFF_IDS, LAIR_PAY, diffLevel, diffRaw, diffBeaten, diffPaid } from '../sim/bossdiff.js';
import { DIFFS, PAY, hallNow, dayOf } from '../sim/bosshall.js';
import { BOSS_DAY } from '../sim/gearsources.js';
import { CUBE_PAY } from '../sim/potentials.js';
import { ENEMIES } from '../sim/defs.js';
import { MAPS } from '../sim/maps.js';
import { BOUNTY } from '../sim/bossing.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mm = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const WHY = { level: 'You are too low a level for this one.', unfound: 'You have not found its door yet.', fight: 'Not in the middle of a fight, or inside another run.', here: 'Not from here.', normalFirst: 'Beat it on Normal first.', hardFirst: 'Beat it on Hard first.', prequest: 'Its road comes first: somebody has to show you the way.', cleared: 'Already cleared.', unknown: '' };
export const bossKnown = (p, b) => !!(p.bossKills && p.bossKills[b.type] > 0) || (b.hall ? p.level >= b.level - 15 : p.visited.includes(b.map) || p.visited.includes(b.room));
const portrait = (b, known, cls = '') => `<img class="bb-face ${known ? '' : 'dark'} ${cls}" src="portraits/boss_${b.type}.webp" alt="" loading="lazy" draggable="false">`;
/** What a win pays, as chips: [picture, words]. */
export function payOf(b, diff) {
  if (b.hall) { const P = PAY[b.kind], k = DIFFS[diff].pay, L = [['gold', `${Math.round((P.gold * k * b.level) / 100).toLocaleString('en-US')} gold`], ['fragment', `${Math.round(P.fragments * k)} Immortal Fragments`]]; if (P.eternal) L.push(['eternalFragment', `${P.eternal[diff]} Eternal Fragments`]); for (const [id, n, ch] of (CUBE_PAY[b.kind] || {})[diff] || []) L.push([{ sealed: 'sealedPrism', prism: 'prismCube' }[id] || id, `${n > 1 ? n + ' ' : ''}${{ prism: n > 1 ? 'Prisms' : 'Prism', sealed: n > 1 ? 'Sealed Prisms' : 'Sealed Prism', wishglass: 'Wishglass', starlit: 'Gilded Prism', aeon: 'Aeon Prism' }[id] || id}${ch < 1 ? ` (${Math.round(ch * 100)}%)` : ''}`]); if (P.immortal[diff]) L.push(['cache', `${Math.round(P.immortal[diff] * 100)}% an Immortal`]); return L; }
  const L = LAIR_PAY[diff], [a, z] = diff === 'normal' ? BOSS_DAY.pieces : L.pieces, out = [['cache', a === z ? `${a} piece${a > 1 ? 's' : ''} of its gear${L.how === 'starfire' ? ', better flames' : ''}` : a ? `${a} or ${z} pieces of its gear` : 'Its Ore, and half the time a piece']];
  if (L.sealed) out.push(['sealedPrism', `${L.sealed > 1 ? L.sealed + ' ' : ''}Sealed Prism${L.sealed > 1 ? 's' : ''}`]); if (diff === 'hard') out.push(['starfire', 'Starfire, the first each week']); if (L.starfire) out.push(['starfire', `${L.starfire} Starfire`]); if (L.ward) out.push(['ward', 'An Anvil Ward']); return out;
}
/** S: { key, diff }; env: { world, img(id), all, week } */
export function bossesHtml(S, env) {
  const w = env.world, p = w.player, B = bossBook(), known = (b) => env.all || bossKnown(p, b), rec = hallNow(JSON.parse(JSON.stringify(p.hall || { daily: {}, weekly: {}, beaten: {} })), dayOf(Date.now()), env.week);
  let b = B.find((x) => x.key === S.key); if (!b) { b = B.filter((x) => known(x) && x.level <= p.level + 5).pop() || B[0]; S.key = b.key; } if (!BOSS_DIFF[S.diff]) S.diff = 'normal';
  const best = (type) => BOSS_DIFF_IDS.filter((d) => diffBeaten(p, type, d)).pop() || null, card = (x) => { const k = known(x), top = best(x.type); return `<button type="button" class="bb-card${x === b ? ' on' : ''}${k ? '' : ' far'}" data-boss="${x.key}" aria-pressed="${x === b}" title="${k ? `${esc(ENEMIES[x.type].name)}, level ${x.level}` : 'Not found yet'}">${portrait(x, k)}<b>Lv ${x.level}</b>${top ? `<em style="--dc:${BOSS_DIFF[top].colour}">${BOSS_DIFF[top].name}</em>` : ''}</button>`; };
  const tiers = [1, 2, 3, 4, 5, 6].map((t) => `<div class="bb-shelf"><div class="bb-tier" aria-label="${t} star${t > 1 ? 's' : ''}">${'★'.repeat(t)}</div><div class="bb-row">${B.filter((x) => x.tier === t).map(card).join('')}</div></div>`).join('');
  const k = known(b), d = S.diff, D = BOSS_DIFF[d], why = w.bossWhy ? w.bossWhy(b.key, d) : null, lv = diffLevel(b.level, d), hp = b.hall ? DIFFS[d].hp : D.hp, dm = b.hall ? DIFFS[d].dmg : D.dmg, done = b.hall ? !!(b.kind === 'daily' ? rec.daily : rec.weekly)[b.hall] : diffPaid(p, b.type, d), R = (p.bossBest || {})[d === 'normal' ? b.type : `${b.type}:${d}`], place = b.hall ? 'The Boss Hall' : (MAPS[b.map] || {}).name || '', every = b.hall ? (b.kind === 'weekly' ? 'once a week' : 'once a day') : LAIR_PAY[d].every === 'week' ? 'once a week' : 'once a day';
  const over = diffRaw(b.level, d) > 200, gap = p.level - lv - (over ? (d === 'nightmare' ? 25 : 5) : 0), fit = gap >= 5 ? ['easy', 'You are well past this'] : gap >= -3 ? ['even', 'About your strength'] : ['party', over && p.level >= 200 ? 'For the very best gear, or for friends together' : 'Above you: bring a friend, or play it well'];
  const bt = env.bounty, bdone = p.bounty && p.bounty.day === Math.floor(Date.now() / 86400000), bb = bt && B.find((x) => x.type === bt), bounty = bb && known(bb) ? `<button type="button" class="bb-bounty" data-boss="${bb.key}" title="Beat it with grade A or better for ${BOUNTY.shards} Starglass Shards and gold">${env.img('tickets')}<span>Today's bounty: <b>${esc(ENEMIES[bt].name)}</b>, grade A or better</span>${bdone ? '<em>done</em>' : ''}</button>` : '';
  const tabs = BOSS_DIFF_IDS.map((q) => { const shut = w.bossWhy && /First$/.test(w.bossWhy(b.key, q) || ''); return `<button type="button" class="bb-diff${q === d ? ' on' : ''}${shut ? ' shut' : ''}" data-diff="${q}" style="--dc:${BOSS_DIFF[q].colour}" aria-pressed="${q === d}"><b>${BOSS_DIFF[q].name}</b><small>${shut ? 'locked' : diffBeaten(p, b.type, q) ? 'beaten' : `level ${diffLevel(b.level, q)}`}</small></button>`; }).join('');
  return `<div class="bb-win"><header class="bb-head"><h2>Bosses</h2>${bounty}<button type="button" class="ghost" data-act="close">Close <kbd>K</kbd></button></header><div class="bb-body"><div class="bb-shelves">${tiers}</div>
    <div class="bb-side" style="--dc:${D.colour}"><div class="bb-who">${portrait(b, k, 'big')}<div><h3>${k ? esc(ENEMIES[b.type].name) : 'Not found yet'}</h3><p>${k ? esc(ENEMIES[b.type].title || (MAPS[b.room] && MAPS[b.room].blurb) || '') : `Its door is somewhere in ${esc(place)}.`}</p><span class="bb-place">${esc(place)}</span></div></div>
      <div class="bb-diffs" role="group" aria-label="Difficulty">${tabs}</div>
      <div class="bb-facts"><span><small>Made for level</small><b>${lv}${over ? '+' : ''}</b></span><span><small>Health</small><b>${hp === 1 ? 'as it is' : `×${hp}`}</b></span><span><small>Damage</small><b>${dm === 1 ? 'as it is' : `×${dm}`}</b></span></div>
      <b class="sp-fit ${fit[0]}">${fit[1]}</b>
      <div class="bb-pays"><div class="bb-pays-head"><b>A win gives</b><small>${every}</small></div><ul>${payOf(b, d).map(([id, text]) => `<li>${env.img(id)}<span>${esc(text)}</span></li>`).join('')}</ul>${done ? '<p class="bb-had">You have had this one. It can be fought again for nothing but the fight.</p>' : ''}</div>
      <div class="bb-foot">${R ? `<span class="bb-best">Your best <b>${mm(R.t)}</b>, grade <b>${esc(R.g)}</b></span>` : '<span class="bb-best">Not beaten on this yet</span>'}${why && why !== 'cleared' ? `<p class="bb-why">${esc(WHY[why] || 'Not now.')}${why === 'level' ? ` It opens at ${Math.max(1, diffLevel(b.level, 'easy') - 5)}.` : ''}</p>` : ''}</div>
      ${why === 'unfound' && MAPS[b.map] ? `<button type="button" class="primary bb-go" data-walk="${b.room}">Walk there</button>` : `<button type="button" class="primary bb-go" data-go="${b.key}" ${why ? 'disabled' : ''}>${why === 'cleared' ? 'Cleared' : `Fight on ${D.name}`}</button>`}
    </div></div></div>`;
}
/** The door stone's four choices, in the boss's room. */
export function doorHtml(p, type, level, shut) {
  return BOSS_DIFF_IDS.map((d) => { const D = BOSS_DIFF[d], s = shut(d), pay = payOf({ type, hall: null, level }, d).map((x) => x[1]).join('. '), had = diffPaid(p, type, d); return `<button type="button" data-diff="${d}" class="${s ? 'shut' : ''}" ${s ? 'disabled' : ''} style="--dc:${D.colour}"><b>${D.name}</b><span>⚔ ${d === 'normal' ? 'As it is.' : `${D.hp}× health, ${D.dmg}× damage.`}</span><span>🎁 ${s ? `Beat it on ${BOSS_DIFF[s].name} first.` : had ? 'You have had this one.' : `${pay}.`}</span></button>`; }).join('');
}
