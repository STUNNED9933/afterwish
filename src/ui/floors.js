// (2.107.0) The Sleeping Blade's floors as they are shown (sim/floors.js): its window (a tile for each floor, ten to a page, and what the one picked is and pays), the clock and the gauge while you are in one, the rooms on the
// map in the corner, and the card at the end. Ko Ko's reference: My Heroes' dungeon.
import { FLOORS, floorLevel, floorStars, floorKind, floorTwist, floorBoss, floorLast, floorOpen, floorFor, floorPay, floorStarsAll, cleanFloors, PRIZES, CELL } from '../sim/floors.js';
import { ENEMIES } from '../sim/defs.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const starRow = (n, of = 3) => `<span class="fl-stars" aria-label="${n} of ${of} stars">${'★'.repeat(n)}<i>${'★'.repeat(of - n)}</i></span>`;
const by = [null, FLOORS.limit, FLOORS.stars[0], FLOORS.stars[1]];
/** What a prize or a clear gives, as pictures and numbers. `img(id)`: the picture of a good. */
const goods = (P, img) => [['sand', 'Recasting Sand'], ['starfire', 'Starfire'], ['ward', 'Anvil Ward'], ['prism', 'Prism'], ['wishglass', 'Wishglass']].filter(([k]) => P[k] > 0).map(([k, name]) => `<span class="sp-pay" title="${name}">${img(k)}<b>${P[k]}</b></span>`).join('');

/** The window's insides. S: { pick, page }; env: { p, why, img, can } */
export function floorsHtml(S, env) {
  const { p, why, img } = env, rec = cleanFloors(p.floors), open = env.all ? FLOORS.n : floorOpen(rec, p.level), fit = floorFor(p.level);
  if (!(S.pick >= 1)) S.pick = Math.max(1, Math.min(open, rec.top ? rec.top + 1 : fit)); if (S.pick > open) S.pick = open; if (!(S.page >= 0)) S.page = Math.floor((S.pick - 1) / 10);
  const today = rec.day === Math.floor(Date.now() / 86400000) ? rec.runs : 0, left = Math.max(0, FLOORS.daily - today), n = S.pick, all = floorStarsAll(rec), next = PRIZES[rec.got], k = floorKind(n), T = floorTwist(n), boss = floorLast(floorBoss(n)), mine = rec.stars[n] || 0, d = p.level - floorLevel(n);
  const tile = (i) => { const st = rec.stars[i] || 0, shut = i > open, w = floorKind(i); return `<button type="button" class="fl-tile ${w}${i === n ? ' on' : ''}${shut ? ' shut' : ''}${st ? ' done' : ''}" data-floor="${i}" aria-pressed="${i === n}" ${shut ? 'aria-disabled="true"' : ''} title="${shut ? 'Clear the floor before it to open this one.' : `Floor ${i}, level ${floorLevel(i)}${rec.best[i] ? `. Your best: ${clock(rec.best[i])}` : ''}`}">${w !== 'plain' ? '<em>Wall</em>' : ''}<b>${i}</b>${starRow(st)}</button>`; };
  const pays = (s) => { const y = floorPay(n, s), m = left ? 1 : FLOORS.thin; return { sand: Math.max(1, Math.round(y.sand * m)), starfire: Math.round(y.starfire * m), chest: y.chest }; };
  const row = (s) => { const y = pays(s); return `<div class="fl-pay${mine === s ? ' mine' : ''}">${starRow(s)}<span class="sp-by">${s === 1 ? `within ${clock(by[1])}` : `under ${clock(by[s])}`}</span><span class="fl-goods">${goods(y, img)}<span class="sp-pay" title="${y.chest === 'gilded' ? 'A gilded chest' : 'A wooden chest'}">${img('cache')}</span></span></div>`; };
  const mood = d >= 12 ? ['easy', 'You are well past this one'] : d >= -2 ? ['even', 'About your strength'] : d >= -12 ? ['party', 'Above you: play it well'] : ['party', 'Far above you'];
  return `<div class="sp-wrap fl-wrap"><div class="sp-left">
      <div class="fl-top"><span class="fl-high"><small>Highest floor</small><b>${rec.top || '-'}</b></span><span class="fl-high"><small>Stars</small><b>${all}</b></span><span class="fl-high fl-day" title="The first ${FLOORS.daily} clears each day pay in full. The third gives an Anvil Ward as well, on a floor near your level."><small>Full pay today</small><b>${left} of ${FLOORS.daily}</b></span></div>
      <div class="fl-page"><button type="button" class="ghost" data-page="-1" ${S.page <= 0 ? 'disabled' : ''} aria-label="Lower floors">‹</button><b>Floors ${S.page * 10 + 1} to ${S.page * 10 + 10}</b><button type="button" class="ghost" data-page="1" ${S.page >= FLOORS.n / 10 - 1 ? 'disabled' : ''} aria-label="Higher floors">›</button></div>
      <div class="fl-tiles" role="group" aria-label="Floors">${Array.from({ length: 10 }, (_, i) => tile(S.page * 10 + i + 1)).join('')}</div>
      ${next ? `<div class="fl-next"><div class="fl-next-row"><span>At <b>${next.at}</b> stars</span><span class="fl-goods">${goods(next, img)}</span></div><div class="fl-bar"><i style="width:${Math.min(100, (100 * all) / next.at).toFixed(1)}%"></i></div></div>` : ''}
    </div>
    <div class="sp-depth on" data-floor-shown="${n}"><h4>Floor ${n} <span class="sp-lv">level ${floorLevel(n)}</span></h4><div class="sp-sub"><b class="sp-fit ${mood[0]}">${mood[1]}</b><span>${rec.best[n] ? `Your best: ${clock(rec.best[n])}` : 'Not cleared yet'}</span></div>
      <div class="fl-who"><img class="fl-face" src="portraits/${boss.face}.webp" alt="" loading="lazy" draggable="false" onerror="this.remove()"><span class="fl-boss"><small>${k === 'plain' ? 'Waiting at the end' : k === 'big' ? 'A big wall' : 'A wall'}</small><b>${esc(boss.name)}</b></span><span class="fl-twist"><small>${T ? esc(T.name) : 'Nothing odd here'}</small><span>${T ? esc(T.say) : k === 'plain' ? 'Rooms, crowds, and a boss.' : 'Stronger than the floors round it. Parries break it twice as fast.'}</span></span></div>
      <div class="fl-pays">${[3, 2, 1].map(row).join('')}</div>
      ${rec.top < n && k !== 'plain' ? `<div class="sp-foot"><span class="sp-first">First clear ${img('ward')} an Anvil Ward</span></div>` : ''}
      ${why ? `<p class="sp-why">${esc(why)}</p>` : ''}<div class="fl-go"><button type="button" class="ghost" data-board>Leaderboard</button><button type="button" class="primary sp-draw quick" ${why ? 'disabled' : ''}>Enter floor ${n}${why ? '' : ' <kbd>F</kbd>'}</button></div></div></div>`;
}

/** The clock and the gauge, on screen while the hero is on a floor. Call every frame; it writes only what changed. */
export class FloorHud {
  constructor(el, leave) { this.el = el; this.was = {}; el.innerHTML = `<div class="fh-row"><b class="fh-n"></b><span class="fh-stars"></span><b class="fh-t"></b><button type="button" class="ghost fh-x" title="Leave the floor">Leave</button></div><div class="fh-clock"><i></i><u style="left:${100 - (100 * FLOORS.stars[1]) / FLOORS.limit}%" title="Three stars until here"></u><u style="left:${100 - (100 * FLOORS.stars[0]) / FLOORS.limit}%" title="Two stars until here"></u></div><div class="fh-gauge"><span></span><i></i></div>`; this.q = (s) => el.querySelector(s); this.q('.fh-x').addEventListener('click', leave); }
  put(k, v, fn) { if (this.was[k] !== v) { this.was[k] = v; fn(v); } }
  step(world) {
    const D = world && world.delve && world.delve.floor && world.map && world.map.id === 'delve' ? world.delve : null; this.put('on', !!D, (v) => { this.el.classList.toggle('hidden', !v); document.body.classList.toggle('on-floor', v); }); if (!D) return;
    const c = D.clock || 0, left = Math.max(0, Math.ceil(D.limit - c)), st = D.state === 'done' ? (D.won ? floorStars(D.floor, c) : 0) : floorStars(D.floor, c), pct = D.room || D.state === 'whisk' ? 100 : Math.min(100, Math.floor((100 * (D.got || 0)) / Math.max(1, D.need || 1)));
    this.put('n', D.floor, (v) => { this.q('.fh-n').textContent = `Floor ${v}`; }); this.put('t', left, (v) => { this.q('.fh-t').textContent = clock(v); this.el.classList.toggle('late', v <= 30); }); this.put('st', st, (v) => { this.q('.fh-stars').innerHTML = starRow(v); });
    this.put('c', Math.round((1000 * Math.max(0, D.limit - c)) / D.limit), (v) => { this.q('.fh-clock i').style.transform = `scaleX(${v / 1000})`; });
    this.put('g', D.room ? 'boss' : pct, (v) => { this.q('.fh-gauge i').style.transform = `scaleX(${v === 'boss' ? 1 : v / 100})`; this.q('.fh-gauge span').textContent = v === 'boss' ? 'The boss' : v >= 100 ? 'Full' : `Gauge ${v}%`; this.el.classList.toggle('full', v === 'boss' || v >= 100); this.el.classList.toggle('bossing', v === 'boss'); /* (the boss has a bar of its own just below) */ if (v !== 'boss') { this.el.classList.remove('beat'); void this.el.offsetWidth; this.el.classList.add('beat'); } });
  }
}

/** The rooms on the round map in the corner: walked into, bright; known of, faint; a strong one's room, with a red mark. */
export function drawRooms(g, P, seen, X, Y, k, left = '') {
  const S = (i) => (seen || '')[i] || '0', w = (v) => v * k; g.save();
  for (const [a, b] of P.links) { if (S(a) !== '2' && S(b) !== '2') continue; const A = P.rooms[a], B = P.rooms[b]; g.fillStyle = 'rgba(150,158,180,0.55)'; const h = 4 * CELL * 0.8; if (Math.abs(A.z - B.z) < Math.abs(A.x - B.x)) g.fillRect(X(Math.min(A.x, B.x)), Y((A.z + B.z) / 2 - h / 2), w(Math.abs(A.x - B.x)), w(h)); else g.fillRect(X((A.x + B.x) / 2 - h / 2), Y(Math.min(A.z, B.z)), w(h), w(Math.abs(A.z - B.z))); }
  P.rooms.forEach((R, i) => { if (S(i) === '0') return; const known = S(i) === '2'; g.fillStyle = known ? '#a9b1c8' : 'rgba(120,128,150,0.55)'; g.fillRect(X(R.x - R.w / 2), Y(R.z - R.h / 2), w(R.w), w(R.h)); if (known) { g.strokeStyle = '#e8ecf8'; g.lineWidth = 1; g.strokeRect(X(R.x - R.w / 2), Y(R.z - R.h / 2), w(R.w), w(R.h)); } });
  P.rooms.forEach((R, i) => { if (R.kind !== 'strong' || S(i) === '2') return; const x = X(R.x), y = Y(R.z); g.fillStyle = '#ff4d5a'; g.beginPath(); g.arc(x, y - 1, 4.6, 0, 7); g.fill(); g.fillRect(x - 2.6, y + 1.5, 5.2, 3.4); g.fillStyle = '#1a0a0e'; g.beginPath(); g.arc(x - 1.8, y - 1, 1.2, 0, 7); g.arc(x + 1.8, y - 1, 1.2, 0, 7); g.fill(); }); // (a skull: worth six)
  g.restore();
}

/** The card at the end. ev: floorEnd. */
export function floorCardHtml(ev, img) {
  const next = ev.n < FLOORS.n ? ev.n + 1 : 0, up = ev.won && ev.stars < 3 ? by[ev.stars + 1] : 0;
  const got = ev.won && ev.sand ? `<div class="fc-got">${goods(ev, img)}<span class="sp-pay" title="A chest, in the hall">${img('cache')}</span>${ev.full ? '' : '<small>A third: today\'s three full-pay clears are done.</small>'}</div>` : '';
  const prize = (ev.prizes || []).map((P) => `<div class="fc-prize"><b>${P.at} stars!</b><span class="fl-goods">${goods(P, img)}</span></div>`).join('');
  return `<h3>Floor ${ev.n} ${ev.won ? 'cleared' : 'not cleared'}</h3><div class="fc-stars">${'<s>★</s>'.repeat(ev.stars)}<i>${'★'.repeat(3 - ev.stars)}</i></div><p>${ev.won ? `${clock(ev.secs)}${ev.best && !ev.first ? ', your best' : ''}.${up ? ` ${ev.stars + 1} stars under ${clock(up)}.` : ' As good as it gets.'}` : ev.fell ? 'You ran out of lives.' : ev.left ? 'You left before the end.' : 'The time ran out.'}</p>${got}${prize}${ev.next && ev.won ? `<p class="fc-next">${ev.all} stars. The next prize is at ${ev.next}.</p>` : ''}
    <div class="fc-btns"><button type="button" class="ghost" data-floor="0">Close <kbd>Esc</kbd></button><button type="button" class="${ev.won && next ? 'ghost' : 'primary'}" data-floor="${ev.n}">Again</button>${ev.won && next ? `<button type="button" class="primary" data-floor="${next}">Floor ${next}</button>` : ''}</div>`;
}
