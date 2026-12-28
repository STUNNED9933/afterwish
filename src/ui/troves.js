// (1.74) The subclass collections on screen (sim/troves.js): the page (every thing as a picture, found or a dark
// silhouette with where and how often), the big button by the HUD (Ko Ko: "The roost and other similar collection
// button should be much more visable to players"), the prompt while a meeting is on, and what each event says.
import { SPECS } from '../sim/talents.js';
import { TROVES, TROVE_RARITY, TROVE_COLOR, TROVE_ODDS, TROVE, WAYS, troveItem, trovePowerText, TROVE_MILESTONE } from '../sim/troves.js';
import { MAPS } from '../sim/maps.js';
import { WYRM, WYRM_BY_ID, WYRM_COLOR } from '../sim/wyrms.js'; // (1.102) the wild wyrm's steps
import { REACH_HOW } from '../sim/endgame.js'; // (1.89)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const troveImg = (spec, id) => `icons/trove/${spec}_${id}.webp`;
/** The picture that stands for a whole collection (its Mythic). */
export const troveEmblem = (spec) => { const T = TROVES[spec]; const I = T && T.items.find((x) => x.rarity === 3); return I ? troveImg(spec, I.id) : ''; };
const mapName = (m) => (MAPS[m] ? MAPS[m].name : m);
const names = (ms) => ms.map(mapName).join(', ');
const pct = (v) => `${Math.floor(v * 100)}%`;

/** What the page shows: { title, sub, now, grid, how } (HTML). */
export function trovePage(world) {
  const p = world && world.player, C = world && world.troveOf ? world.troveOf(p) : null;
  if (!C) return null;
  const { spec, T, st } = C, H = world.troveHunt(p), tier = world.heroReach ? world.heroReach(p) : 1;
  const n = T.items.filter((I) => st.got[I.id]).length;
  let now = `<div class="roost-eq trove-eq"><img class="trove-emblem" src="${troveEmblem(spec)}" alt="" draggable="false"><div><b style="color:${T.color}">${n} of ${T.items.length} ${esc(T.nouns)}</b>`;
  now += `<p>For good, while you are a ${esc(SPECS[spec] ? SPECS[spec].name : spec)}: ${n ? `<b class="trove-power">${esc(trovePowerText(spec, st))}</b> <small>(each ${esc(T.noun)} found adds to it; rarer, more)</small>` : `<b class="trove-power">nothing yet</b> <small>(each ${esc(T.noun)} found adds a little ${esc(trovePowerText(spec, st).replace(/^\+[\d.]+%? /, ''))}; rarer, more)</small>`}</p><p class="trove-mile">${TROVE_MILESTONE.map(([k]) => `<span class="${n >= k ? 'on' : ''}">${k >= T.items.length ? 'All' : k} found: a bonus on top</span>`).join(' ')} <small>· every find also gives EXP (the first of each, a big share of a level)</small></p><p class="trove-title">${n >= T.items.length ? `All found: the title <b>${esc(T.title)}</b> is yours (wear it from the emote wheel)` : `Find all ${T.items.length} for the title <b>${esc(T.title)}</b>`}</p></div></div>`;
  const extra = [];
  if (T.method === 'map') extra.push(st.x ? `<b>X</b> marks the spot in ${esc(mapName(st.x.map))}<small>Stand on the X to dig (${WAYS.map.dig} s), then the dice decide the coin.</small>` : `<b>${st.pieces || 0} of ${WAYS.map.pieces}</b> map pieces<small>Torn pieces drop from kills now and then: more often on the tracked coin's own maps.</small>`);
  if (T.method === 'grow') {
    const sd = st.seed, I = sd && troveItem(spec, sd.id);
    extra.push(sd ? `<b>${esc(I ? I.name : 'A seed')}</b> ${sd.planted ? `growing: ${Math.min(sd.n, WAYS.grow.kills[I.rarity])} of ${WAYS.grow.kills[I.rarity]}` : 'not planted yet'}<small>${sd.planted ? (sd.n >= WAYS.grow.kills[I.rarity] ? 'In bloom: go and pick it' : 'Fight within 18 m of it to grow it; your spirits beside it double it') : 'Walk onto its patch'} in ${esc(mapName(sd.map))}.</small>` : '<b>No seed</b> yet<small>Fights now and then shake one loose.</small>');
  }
  if (H) {
    const here = world.map && !world.map.safe && H.rate > 1;
    const note = world.map && world.map.safe ? `${TROVE.home}× on its own maps: ${names(H.home)}` : here ? `${TROVE.home}× here: one of its own maps` : `base rate here · ${TROVE.home}× in ${names(H.home)}`;
    extra.push(`<span class="trove-track-head"><b>${H.pinned ? 'Tracking' : 'Next'}: ${esc(H.I.name)}</b> <button type="button" class="tiny ${H.pinned ? 'ghost' : 'primary'}" data-trove="${H.pinned ? 'untrack' : 'track'}" data-id="${H.I.id}">${H.pinned ? 'Unpin' : 'Pin to Focus'}</button></span><span class="trove-sign"><i style="width:${pct(H.sign)}"></i></span><small>Sign ${pct(H.sign)} · ${esc(note)}. Every kill is sign of it; a full meter brings it for certain.${H.pinned ? ' Pinned to Focus: the guide leads to it.' : ''}</small>`);
  }
  if (extra.length) now += `<div class="roost-hunt trove-hunt" style="--c:${T.color}">${extra.map((x) => `<div class="roost-track">${x}</div>`).join('')}</div>`;
  const grid = T.items.map((I) => {
    const have = st.got[I.id] || 0, c = TROVE_COLOR[I.rarity], locked = (I.tier || 1) > tier, tracked = H && H.I.id === I.id;
    const odds = `1 in ${TROVE_ODDS[I.rarity].toLocaleString()} kills anywhere; 1 in ${Math.round(TROVE_ODDS[I.rarity] / TROVE.home).toLocaleString()} on its own maps`;
    const where = `${esc(names(I.maps))}${I.tier ? ` · ${REACH_HOW[I.tier] || ''}` : ''}`;
    return `<article class="roost-card trove-card${have ? '' : ' unmet'}${tracked ? ' on' : ''}" style="--c:${c}">
      <div class="trove-pic${have ? '' : ' unknown'}"><img src="${troveImg(spec, I.id)}" alt="" draggable="false" loading="lazy">${have ? '' : '<span>?</span>'}</div>
      <header><span class="roost-dot" style="--c:${c}"></span><b>${have || I.rarity < 4 ? esc(I.name) : '???'}</b><small>${TROVE_RARITY[I.rarity]}${have > 1 ? ` · found ${have}×` : ''}</small></header>
      <p>${have || I.rarity < 4 ? esc(I.text) : 'The rarest of them. Found only once The Herald has fallen, in Asterfell.'}</p>
      <p class="roost-where"><b>Where:</b> ${where}${locked ? ' <i>(you are on a lower tier)</i>' : ''}</p>
      <p class="roost-where"><b>Odds:</b> ${odds}</p>
      ${have ? '' : `<div class="roost-acts"><button type="button" class="tiny ${tracked && H.pinned ? 'ghost' : 'primary'}" data-trove="${tracked && H.pinned ? 'untrack' : 'track'}" data-id="${I.id}" ${locked ? 'disabled' : ''}>${tracked && H.pinned ? 'Unpin' : 'Track (pin to Focus)'}</button></div>`}
    </article>`;
  }).join('');
  return { title: T.name, sub: T.how, now, grid, color: T.color };
}

/** The big HUD button: { spec, name, img, line, hot } (hot: a meeting is on, or something is waiting). */
export function troveButton(world) {
  const p = world && world.player;
  if (!p || !p.spec) return null;
  if (p.spec === 'sharpshooter') {
    const S = world.wyrmState ? world.wyrmState(p) : null, H = world.wyrmHunt ? world.wyrmHunt(p) : null;
    const wild = world.enemies && world.enemies.some((e) => !e.dead && e.wyrmId);
    return { spec: 'sharpshooter', name: 'The Roost', img: 'icons/wyrm_dawnsail.webp', line: S ? `${S.caught.length} of 14 wyrms` : 'Wyrms', sub: wild ? 'A wild wyrm is here!' : H ? `Hunting ${H.W.name} · ${pct(H.sign)}` : '', hot: !!wild };
  }
  const C = world.troveOf ? world.troveOf(p) : null;
  if (!C) return null;
  const { spec, T, st } = C, n = T.items.filter((I) => st.got[I.id]).length, on = world.troveOn && world.troveOn.spec === spec;
  const H = world.troveHunt(p);
  let sub = H ? `${H.pinned ? 'Tracking' : 'Next'}: ${H.I.name} · ${pct(H.sign)}` : 'All found';
  if (T.method === 'map' && st.x) sub = `X marks the spot: ${mapName(st.x.map)}`;
  else if (T.method === 'map') sub = `${st.pieces || 0} of ${WAYS.map.pieces} map pieces · ${sub}`;
  if (T.method === 'grow' && st.seed) sub = st.seed.planted ? `Seed growing in ${mapName(st.seed.map)}` : `A seed to plant in ${mapName(st.seed.map)}`;
  if (on) sub = 'Here now!';
  return { spec, name: T.name, img: troveEmblem(spec), line: `${n} of ${T.items.length} ${T.nouns}`, sub, hot: on || !!(T.method === 'map' && st.x && world.map && st.x.map === world.map.id) || !!(T.method === 'grow' && st.seed && world.map && st.seed.map === world.map.id) };
}

/** While a meeting (or a seed, or an X) is on this map: what to do now, in one line with its keys. null: nothing. */
export function trovePrompt(world, keyOf) {
  const p = world && world.player, on = world && world.troveOn, k = (s) => `<kbd>${esc(String(keyOf(s) || s).toUpperCase())}</kbd>`;
  // (1.102) the Sharpshooter's wild wyrm, in the same steps
  if (p && p.spec === 'sharpshooter') {
    const wild = world.enemies && world.enemies.find((e) => !e.dead && e.wyrmId);
    if (!wild) return null;
    const far = Math.hypot(wild.x - p.x, wild.z - p.z), spent = wild.spentT > 0 || wild.hp <= wild.maxHp * (WYRM.spentAt + 0.01), W = WYRM_BY_ID[wild.wyrmId];
    const steps = [
      [`Go to <b>the wild ${esc(W ? W.name : 'wyrm')}</b>.`, far < 14],
      ['Wear it down. It cannot die: at a tenth of its health it lies spent.', spent],
      [`Cast Circling Wyrm (${k('b1')}) on it to catch it${wild.spentT > 0 ? `: <b class="${wild.spentT < 8 ? 'warn' : 'ok'}">${Math.ceil(wild.spentT)} s</b> before it flies off` : ''}.`, false],
    ];
    const at = Math.max(0, steps.findIndex((x) => !x[1]));
    return { html: steps[at][0], color: W ? WYRM_COLOR[W.rarity] : '#ffd98a', urgent: false, title: `The Roost · ${esc(W ? W.name : 'a wild wyrm')}`, steps: steps.map((x) => x[0]), done: steps.map((x, i) => !!x[1] && i !== at), at, secs: null };
  }
  const C = world && world.troveOf ? world.troveOf(p) : null;
  if (!p || !C) return null;
  const { spec, T, st } = C;
  if (on && on.spec === spec) {
    const I = troveItem(spec, on.id), secs = Math.max(0, on.t);
    const name = esc(I ? I.name : ''), c = TROVE_COLOR[I ? I.rarity : 0];
    // (1.102) Ko Ko: "make sure the instruction are clear when it is time to collect the rare spawns without confusion".
    // It was one line that changed its words. Now the meeting's steps are listed in order, the one to do now marked,
    // those done ticked, and the clock beside the name. steps: [text, done?]; `at` is the step to do now.
    const foe = on.eid != null && world.enemies ? world.enemies.find((e) => e.id === on.eid && !e.dead) : null;
    const far = Math.hypot((on.x || 0) - p.x, (on.z || 0) - p.z), close = far < 9;
    const below = p.hp < p.stats.maxHp * WAYS.edge.below, pcHp = Math.round((p.hp / Math.max(1, p.stats.maxHp)) * 100);
    const last = !!foe && foe.hp <= Math.max(2, foe.maxHp * 0.03);
    const inLey = !!p.ley && Math.hypot(p.x - p.ley.x, p.z - p.ley.z) <= p.ley.r;
    const L = {
      edge: () => [
        [`Fight <b>${esc(I.foe)}</b> down to its last breath. It cannot fall while you are above half health.`, last],
        [`Get <b class="${below ? 'ok' : 'warn'}">below half your health</b> (you are at ${pcHp}%).`, below],
        ['Land the last blow: the trophy is yours.', false],
      ],
      parry: () => [
        ['Stand close to <b>the herald knight</b>. Do not attack: no blow harms it.', close],
        [`When it flashes white, press ${k('Space')} to parry: <b>${on.n || 0} of ${on.need}</b>.`, false],
      ],
      draw: () => [
        ['Go to <b>the wandering master</b>. No other blow touches them.', close],
        [`Strike them with <b>Iai Slash</b> (${k('q')}): <b>${on.n || 0} of ${on.need}</b>.`, false],
      ],
      gale: () => [[`Run through the glowing ring: <b>ring ${on.i + 1} of ${on.rings.length}</b>. Rolling through one gives a little time back.`, false]],
      mark: () => [
        [`<b>${name}</b> hides among the enemies here. Get close: a red thread gives it away. Strike it.`, on.hitAt != null],
        ['<b>Finish it</b> before it slips back into the crowd.', false],
      ],
      shade: () => [
        [`Throw your shadow (${k('w')}) around: only the shadow shows the <b>starglass</b>.`, !!on.seen],
        [`<b>There it is.</b> Press ${k('w')} again to trade places with your shadow and take it.`, false],
      ],
      kindle: () => [
        ['Go to <b>the cold brazier</b>.', close],
        [`Lay your Line of Fire (${k('w')}) in a ring <b>all the way round</b> it.`, false],
      ],
      glacier: () => [
        ['Go to <b>the blade in the ice</b>. Blows only chip it.', close],
        [`Pile Hoarfrost on the ice, then Shatter it: <b>${on.n || 0} of ${on.need}</b>.`, false],
      ],
      dowse: () => [
        [`Draw your Ley Circle (${k('w')}) and stand in it: its needle points to <b>the ley node</b>.`, inLey],
        [`Follow the needle: <b>${Math.round(far)} m</b> to go.`, inLey && far < 6],
        [`Draw your Ley Circle (${k('w')}) on the node.`, false],
      ],
      hear: () => [
        ['Go to <b>the calf of light</b>.', far < 14],
        [`Keep it <b>between you and your whale</b>: point ${k('q')} past it and your whale swims to the far side. <b>${on.n || 0} of ${on.need} s</b>.`, false],
      ],
      stitch: () => [[`Every enemy with a <b>red scrap</b> on it: sew them all at once. ${k('q')} goes through several. <b>${on.n || 0} of ${on.need} sewn</b>.`, false]],
      toll: () => [
        ['Go to <b>the old bell</b>, and strike anything near it until your wings are open.', close && (p.lift || 0) > 0],
        [`Come down on the bell: ${k('w')}, ${k('x')} or ${k('b3')}. <b>${on.n || 0} of ${on.need}</b>.`, false],
      ],
    };
    const f = L[on.kind];
    if (!f) return null;
    const steps = f(), at = Math.max(0, steps.findIndex((x) => !x[1]));
    const clock = secs < 900 ? secs : null;
    const leftHtml = clock == null ? '' : ` · <b class="${clock < 10 ? 'warn' : 'ok'}">${Math.ceil(clock)} s left</b>`;
    return { html: steps[at][0] + leftHtml, color: c, urgent: false, title: `${esc(T.name)} · ${name}`, steps: steps.map((x) => x[0]), done: steps.map((x, i) => !!x[1] && i !== at), at, secs: clock };
  }
  if (!world.map) return null;
  if (T.method === 'grow' && st.seed && st.seed.map === world.map.id) {
    const sd = st.seed, I = troveItem(spec, sd.id), need = WAYS.grow.kills[I.rarity];
    return { html: !sd.planted ? `<b>A wild seed</b> (${esc(I.name)}): walk onto its patch to plant it.` : sd.n >= need ? '<b>In bloom!</b> Walk onto it to pick it.' : `<b>Growing</b>: ${sd.n} of ${need} fights nearby · your spirits beside it count twice`, color: TROVE_COLOR[I.rarity] };
  }
  if (T.method === 'map' && st.x && st.x.map === world.map.id) return { html: `<b>X marks the spot.</b> Stand still on it to dig (${WAYS.map.dig} s).`, color: '#f0c84a' };
  return null;
}

/**
 * (1.74.17) What to do, said once as a meeting begins, as the Sharpshooter is told how to catch a wyrm. Ko Ko: "the crest
 * hall random spawn also doesn't say what to do which is extremely confusing and feels bad when it escapes ... no tip like
 * the dragon catching for the sharpshooter". The way, its key, and how long there is. keyOf(slot or 'Space') -> key.
 */
export function troveTip(ev, keyOf) {
  const k = (s) => String(keyOf(s) || s).toUpperCase(), r = Math.max(0, Math.min(4, ev.rarity || 0)), W = WAYS;
  const tip = {
    edge: `A real fight. It will not fall while you are above half your health: wear it down, then finish it when you are below half. You have ${W.edge.secs / 60 | 0} minutes.`,
    parry: `It cannot be harmed, so do not attack it. When it flashes white, press ${k('Space')} to parry: ${W.parry.need[r]} parries within ${W.parry.secs} seconds and it yields its crest.`,
    draw: `Strike the master with Iai Slash (${k('q')}) ${W.draw.need[r]} times. No other blow touches them. You have ${Math.round(W.draw.secs / 30) / 2} minutes.`,
    gale: `Run through each ring before it fades: ${W.gale.rings[r]} rings, and rolling through one gives a little time back.`,
    mark: `It hides among the foes here. Get close and look for the red thread, then strike it: from the first blow you have ${W.mark.window[r]} seconds to finish it.`,
    shade: `Only your shadow shows it. Throw your shadow (${k('w')}) around until it glints, then press ${k('w')} again to trade places and take it. ${W.shade.secs} seconds.`,
    kindle: `Lay your Line of Fire (${k('w')}) all the way round the brazier, so the fire rings it. ${W.kindle.secs} seconds.`,
    glacier: `Blows only chip the ice. Stack Hoarfrost on it, then Shatter it: ${W.glacier.need[r]} Shatter${W.glacier.need[r] === 1 ? '' : 's'} within ${W.glacier.secs} seconds.`,
    dowse: `Stand in your Ley Circle (${k('w')}): a needle points to the node, louder the nearer you are. Draw your circle on the node. ${W.dowse.secs} seconds.`,
    hear: `Keep it between you and your whale for ${W.hear.need[r]} seconds in all. Point ${k('q')} past it, and your whale swims to the far side.`,
    stitch: `${W.stitch.need[r]} enemies here carry a red scrap each. Sew them all at once.`,
    toll: `Strike until your wings are open, then come down on the bell: ${W.toll.need[r]} time${W.toll.need[r] === 1 ? '' : 's'}.`,
    grow: 'Walk onto its patch to plant it, then fight near it to make it grow (your spirits beside it count twice).',
  };
  return tip[ev.kind] || '';
}

/** What an event says on screen: { banner: [title, sub], rare, hint } (some empty). */
export function troveWords(ev, world) {
  const T = TROVES[ev.spec], I = ev.id ? troveItem(ev.spec, ev.id) : null;
  if (!T && ev.what !== 'step' && ev.what !== 'cue') return {};
  const verb = { edge: 'A Challenger comes', parry: 'A herald knight bars the road', draw: 'A wandering master waits', gale: 'A gust trail opens', mark: 'A wanted mark is here', shade: 'Starglass falls nearby', kindle: 'A cold brazier stands', glacier: 'A blade rises in the ice', grow: 'A wild seed', dowse: 'A ley node stirs', hear: 'A calf of light surfaces', stitch: 'A keepsake came apart', toll: 'An old bell stands here' };
  if (ev.what === 'coming') return { banner: [verb[ev.kind] || 'Something is here', `${I ? I.foe || I.name : ''} · ${TROVE_RARITY[ev.rarity]} ${T.noun}${ev.owned ? ' (found before: it pays again)' : ''}${ev.again ? ' · back again, and easier this time' : ''}`], rare: ev.rarity >= 2 || ev.again > 0 };
  // (1.101) due in a crowd: it waits until that is over, and says so
  if (ev.what === 'held') return { banner: [`${verb[ev.kind] ? verb[ev.kind].replace(/ (comes|bars the road|waits|opens|is here|falls nearby|stands here|stands|rises in the ice|stirs|surfaces|came apart)$/, '') : 'Something'} has seen you`, `${I ? I.foe || I.name : ''} · ${TROVE_RARITY[ev.rarity]} ${T.noun} · waiting until ${ev.why === 'boss' ? 'the boss has fallen' : ev.why === 'breach' ? 'the Breach is over' : 'this is over'}`], rare: true };
  if (ev.what === 'found') return { rare: [ev.first ? `${ev.name}: yours` : `${ev.name}, again`, `${T.name}: ${ev.n} of ${T.items.length}${ev.first ? ` · ${trovePowerText(ev.spec, world.troveState()[ev.spec])} for good` : ''}${ev.first && ev.n >= T.items.length ? ` · all found: the title “${T.title}” is yours` : ''} ·${ev.exp ? ` +${ev.exp.toLocaleString()} EXP,` : ''} +${ev.gold.toLocaleString()} gold, +${ev.dust} Wishdust, and a chest`] }; // (2.6.10) EXP too
  if (ev.what === 'lost') {
    const why = { above: 'It fell, but you were not below half your health: the trophy is not yours. (A small chest for the fight.)', time: { parry: 'The herald knight marched on. Another will come: next time, press Space as it flashes white to parry its blows.', edge: 'The Challenger left. Another will come.', shade: 'The starglass faded. More will fall: throw your shadow to find it.', kindle: 'The brazier went cold. Another will stand: ring it all the way round with your Line of Fire.', glacier: 'The ice sank back into the ground. Another blade will rise.', dowse: 'The node went still. Another will stir: stand in your Ley Circle and follow the needle.', gale: 'The gust trail faded. Another will open.', draw: 'The master walked on. Another will wait.', mark: 'The mark moved on. Another will come.', hear: 'The calf dived again. Another will surface: keep it between you and your whale.', stitch: 'The scraps blew away. More will come: sew every enemy that carries one, all at once.', toll: 'The bell sank out of sight. Another will stand: come down on it with your wings open.' }[ev.kind] || 'It is gone. Another will come.', switched: 'You changed subclass: it is gone.', left: 'You left: it is gone.', early: 'Too soon: the master bows, and walks on.', late: 'The master has waited long enough for today, and walks on.', slipped: 'Too slow: it slipped away into the crowd.', gone: 'It is gone.', taken: 'Another hero landed the last blow: it is not yours this time.' }[ev.why] || 'It is gone.';
    // (1.101) it has not gone far
    const back = ev.back > 0 ? (ev.why === 'left' || ev.why === 'switched' ? ` It will find you again after ${ev.back} more enemies.` : ` It has not gone far: it comes again after ${ev.back} more enemies, and easier.`) : '';
    return { hint: why.replace(/ (Another|More) will [a-z]+\./, '').replace(/ (Another|More) will [a-z]+: ([a-z])/, (m, a, c) => ' ' + (c === 'n' ? 'N' : c.toUpperCase())).replace('it is gone.', 'it has gone for now.').replace(/^It is gone\.$/, 'It got away.') + back };
  }
  if (ev.what === 'piece') return { hint: `A torn map piece: ${ev.n} of ${ev.need}.` };
  if (ev.what === 'xmap') return { banner: ['The map is whole', `X marks the spot in ${mapName(ev.map)}. The guide knows the way.`] };
  if (ev.what === 'dice') return { banner: [`The dice: ${ev.d1} and ${ev.d2}${ev.d1 === ev.d2 ? ' (doubles!)' : ''}`, `${TROVE_RARITY[ev.rarity]} coin`] };
  if (ev.what === 'grown') return { banner: ['In bloom', 'Your seed has bloomed: go and pick it.'] };
  return {};
}
