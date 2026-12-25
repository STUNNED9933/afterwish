// (1.10) Cosmetics: a tab of the gear window with every look a hero can wear, earned or not. Hover any of them for how
// it is earned; Try on shows it on your own hero (only you see it, earned or not) until you stop, leave the tab or close
// the window (1.12.10: no timer); each can be worn or taken off, and "Look plain" takes them all off at once (each choice
// is kept for when it is on again). (1.12.10) While Plain is on, a chosen look is "chosen", not "worn", its button stays
// Wear, and Wear asks whether to turn Plain off (else nothing would seem to happen).
import { useCount } from '../sim/consumables.js';
import { GLOWS, GLOW_IDS, SPEC_LOOKS, specLookOk } from '../sim/cosmetics.js';
import { RANKS, rankOf, rankCss, fmtEss } from '../sim/ranks.js'; // (1.21)
import { RIGGED, heroLook, genderOf } from '../render/rigged.js'; // (1.20.1) whose look each is
import { COMPANIONS, COMPANION_BY_ID, companionOf, bondOf, BOND_JOBS, BOND_MAX, BOND, WISHKIN } from '../sim/companions.js';
import { TITLES, titlesShown, stickerShown } from '../sim/titles.js';
import { CONFIG } from '../config.js';
import { CHAMPION_LOOKS, NM_CHAMPIONS } from '../sim/endgame.js';
import { SLOTS } from '../sim/items.js';
import { isKingdom } from '../sim/wishkeep.js';

const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// (1.21) Cosmetics you have earned but not yet worn or tried on are marked NEW (and the Inventory with them), one list a
// class (each hero's cosmetics are its own). The first time this runs, everything already yours counts as seen.
const SEEN = (cls) => `afterwish-cos-seen-v1:${cls}`;
function seenOf(cls) {
  try { const v = localStorage.getItem(SEEN(cls)); return v == null ? null : new Set(JSON.parse(v)); } catch { return new Set(); }
}
function saveSeen(cls, set) {
  try { localStorage.setItem(SEEN(cls), JSON.stringify([...set])); } catch { /* private mode */ }
}
/** How many of this hero's cosmetics are new (earned, never worn or tried on). */
/**
 * (1.74.34) Ko Ko: "we can just remove the try on button for trails and replace the icon with the visuals of the trail
 * (shown nicely)". A trail's card shows the trail itself, moving: a ribbon of light in its colours sweeping along a
 * curve with a bright head, a softer glow behind it and motes shed as it goes. Grander trails (a higher rank) carry a
 * second ribbon and more motes. c: the core colour, e: the glow, grand: 1 to 3.
 */
let trailN = 0;
export function trailPreview(c, e, grand = 1) {
  const id = 'trp' + ++trailN;
  const d = 'M-12 46 C 26 48, 38 14, 78 20 S 128 54, 158 36 S 196 14, 214 24';
  const d2 = 'M-12 30 C 30 18, 52 50, 90 40 S 140 8, 170 22 S 200 40, 214 36';
  // one clock for all of it (the picture's own): the ribbon's front and the head travel together
  const rib = (path, L, w, col, op, blur, delay = 0) => `<path d="${path}" pathLength="100" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}" stroke-dasharray="${L} 200" stroke-dashoffset="${L}"${blur ? ` filter="url(#${id}b)"` : ''}><animate attributeName="stroke-dashoffset" from="${L}" to="${L - 100}" dur="2.4s" begin="${delay}s" repeatCount="indefinite"/></path>`;
  const motes = (path, n, delay = 0) => Array.from({ length: n }, (_, i) => { const at = (delay + 0.12 + i * 0.11).toFixed(2); return `<circle r="${1.1 + (i % 3) * 0.55}" fill="${i % 2 ? c : e}" opacity="0"><animateMotion dur="2.4s" begin="${at}s" repeatCount="indefinite"><mpath href="#${id}${path}"/></animateMotion><animate attributeName="opacity" values="0;0.95;0.6;0" keyTimes="0;0.1;0.25;0.45" dur="2.4s" begin="${at}s" repeatCount="indefinite"/></circle>`; }).join('');
  const second = grand >= 2 ? rib(d2, 30, 8, e, 0.45, true, 1.1) + rib(d2, 18, 2.4, c, 0.85, false, 1.1) + motes('q', grand >= 3 ? 6 : 3, 1.1) : '';
  return `<span class="cs-trail" style="--c:${c};--e:${e}" aria-hidden="true"><svg viewBox="0 0 200 64" preserveAspectRatio="xMidYMid slice">
    <defs><filter id="${id}b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter>
    <path id="${id}p" d="${d}"/><path id="${id}q" d="${d2}"/></defs>
    ${second}
    ${rib(d, 36, 14, e, 0.6, true)}${rib(d, 28, 6, e, 0.95)}${rib(d, 20, 2.6, c, 1)}
    ${motes('p', 4 + grand * 2)}
    <circle r="4.2" fill="${c}" filter="url(#${id}b)" class="tr-head"><animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#${id}p"/></animateMotion></circle>
    <circle r="2.2" fill="#fff"><animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#${id}p"/></animateMotion></circle>
  </svg></span>`;
}

export function countNewCosmetics(world, ui) {
  if (typeof document === 'undefined' || !world || !world.player || world.trial) return 0;
  const box = document.createElement('div');
  return renderCosmetics(box, world, { ...ui, quiet: true }, () => {}, null);
}

/**
 * `ui.tryOn(kind, id)`: show it on your hero for a while (the renderer's tryOn); `send`: a command.
 * (1.21) Returns how many are new. `ui.rankFor(pid)`: your rank (for the rank trail).
 */
export function renderCosmetics(root, world, ui, send, tooltip) {
  const p = world.player;
  const cls = world.cls || p.cls || '';
  let seen = seenOf(cls);
  const firstLook = !seen;
  if (!seen) seen = new Set();
  const ownedKeys = [];
  const plain = !!p.plain;
  const vouchers = useCount(p, 'appearanceVoucher');
  const champRank = world.champs ? world.champs.get(world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0) || 0 : 0;
  const allEternal = !!p.equipped && SLOTS.every((s) => p.equipped[s] && p.equipped[s].eternal);
  const king = isKingdom(p.keep);
  const glows = p.glows || [];

  const trying = ui.trying ? ui.trying() : null;
  // (1.13.8) the Eternal form covers any outfit: while it shows, outfits are greyed, and Wear or Try on asks to take it off first
  const formOn = false; // (1.19) the Eternal form is a trail at the feet now: it covers no outfit
  // a card: its swatch or mark, its name, worn or not, how it's earned (on hover), Try on, Wear / Take off
  const card = ({ key, kind, id, name, mark, own, on, how, wear, off, note, blocked, trail = false }) => {
    const tried = trying && kind && trying.kind === kind && String(trying.id ?? '') === String(id ?? '');
    const shown = on && !plain; // (1.12.10) while plain, nothing is worn: it's only chosen
    const ck = key || `${kind || 'title'}:${id ?? ''}`; // (1.21) for NEW
    if (own) ownedKeys.push(ck);
    const fresh = own && !firstLook && !seen.has(ck) && !on;
    return `
    <div class="cs-card${trail ? ' trail' : ''}${own ? '' : ' locked'}${blocked ? ' blocked' : ''}${shown ? ' on' : ''}${on && plain ? ' chosen' : ''}${tried ? ' trying' : ''}${fresh ? ' fresh' : ''}" data-how="${esc(how)}" data-name="${esc(name)}" data-own="${own ? 1 : 0}" data-ck="${esc(ck)}">
      ${fresh ? '<span class="cs-new" title="New: not yet worn or tried on">NEW</span>' : ''}
      <div class="cs-mark">${mark}</div>
      <div class="cs-name">${esc(name)}${shown ? ' <i>worn</i>' : on && plain ? ' <i class="hid" title="Plain is on: it shows again when Plain is off">chosen · hidden</i>' : ''}</div>
      <div class="cs-how">${blocked ? 'Hidden while your Eternal form shows' : own ? (note ? esc(note) : 'Yours') : `🔒 ${esc(how)}`}</div>
      <div class="cs-btns">
        ${kind && !trail ? `<button type="button" class="${tried ? 'primary' : 'ghost'} tiny" data-try="${tried ? '' : kind}" data-id="${esc(id ?? '')}"${blocked ? ' data-blocked="1"' : ''}>${tried ? 'Stop trying' : 'Try on'}</button>` : ''}
        ${own && (!on || plain) && wear ? `<button type="button" class="tiny primary" data-cmd='${esc(JSON.stringify(wear))}' data-wear="1"${blocked ? ' data-blocked="1"' : ''}>Wear</button>` : ''}
        ${own && on && !plain && off ? `<button type="button" class="ghost tiny" data-cmd='${esc(JSON.stringify(off))}'>Take off</button>` : ''}
      </div>
    </div>`;
  };

  const champ = [1, 2, 3].slice(0, NM_CHAMPIONS).map((r) => card({
    kind: 'champ', id: r, name: `${CHAMPION_LOOKS[r].name} (${['first', 'second', 'third'][r - 1]})`,
    mark: `<span class="cs-orb" style="--c:${hex(CHAMPION_LOOKS[r].main)};--e:${hex(CHAMPION_LOOKS[r].edge)}">✦</span>`,
    own: champRank === r, on: champRank === r && !p.champOff,
    how: `Hold ${['first', 'second', 'third'][r - 1]} place on your class's Nightmare board (in any town; most Eternity Essence from one Nightmare boss fight, online)`,
    wear: { type: 'champLook', on: true }, off: { type: 'champLook', on: false }, note: 'Yours while you hold the place',
  })).join('');
  const trails = [
    card({ kind: 'eform', id: 1, name: 'Eternal trail', trail: true, mark: trailPreview('#fff6dc', '#ffcf6a', 1), own: allEternal, on: allEternal && !p.eformOff && !p.rankTrail, // (1.21.2) one trail at a time
      how: 'Wear Eternal gear in all five slots: a ribbon of white-gold light streams behind you as you move', wear: { type: 'eternalForm', on: true }, off: { type: 'eternalForm', on: false } }),
  ].join('');
  // (1.21) your rank's trail: Peak from Platinum Early Peak, Supreme from Lower Supreme Master, Unrivaled at the top
  const myR = rankOf(ui.rankFor ? ui.rankFor('me').ess : 0);
  const band = myR.trail ? RANKS.find((R) => R.trail === myR.trail) : RANKS.find((R) => R.trail);
  const bandName = { peak: 'Peak', supreme: 'Supreme', unrivaled: 'Unrivaled' }[band.trail];
  const rankTrails = card({ kind: 'rankTrail', id: myR.trail ? myR.id : band.id, key: `rankTrail:${myR.trail || 'none'}`, name: `${bandName} Trail`, trail: true, mark: trailPreview('#ffffff', rankCss(myR.trail ? myR : band), { peak: 1, supreme: 2, unrivaled: 3 }[(myR.trail ? myR : band).trail] || 1),
    own: !!myR.trail, on: !!myR.trail && !!p.rankTrail, how: `Reach ${band.name} (a best of ${fmtEss(band.at)} Essence from one Nightmare boss, on a server world): a ribbon of light in your rank's colour`,
    wear: { type: 'rankTrail', on: true }, off: { type: 'rankTrail', on: false }, note: `Your rank's own, in its colour (Supreme and Unrivaled have grander ones). It shows in place of the Eternal trail.` });
  const crowns = [
    card({ kind: 'regalia', id: 1, name: 'The Royal Crown', mark: '<span class="cs-orb" style="--c:#ffe9a8;--e:#c8a050">♛</span>', own: king, on: king && !!p.regalia,
      how: 'Raise the Wishkeep to a kingdom (its Hearth to Eternal): a gold crown floats over your head', wear: { type: 'regalia', on: true }, off: { type: 'regalia', on: false } }),
  ].join('');
  // (1.20.1) every look says whose it is, a man's (♂) or a woman's (♀); a subclass's earned look sits with them
  const sex = (outfit) => genderOf(RIGGED[`hero_${heroLook(cls, p.spec, false, outfit, null)}`]);
  const SL = SPEC_LOOKS[p.spec];
  // (1.21.3) no Sworn outfits any more: your own look, and your subclass's earned one where it has one
  const looks = [[null, SL ? SL.base : 'Original', 'Your class\'s own look', true, 'Everyone has these']];
  if (SL) looks.push(['u', SL.name, SL.note, specLookOk(p), SL.how]); // (2.5.0) Nightmare's: only if had
  const outfits = looks.map(([id, name, note, own, how]) => {
    const g = sex(id);
    return card({
      kind: 'outfit', id: id || '', name, mark: `<span class="cs-orb" style="--c:#9aa4b8;--e:#5a6478">${g === 'f' ? '♀' : '♂'}</span>`,
      own, on: own && (p.outfit || null) === id, blocked: formOn, how, wear: { type: 'outfit', id }, note: `${note} · ${g === 'f' ? "a woman's" : "a man's"}`,
    });
  }).join('');
  const glowCards = GLOW_IDS.map((id) => card({
    kind: 'glow', id, name: GLOWS[id].name, mark: `<span class="cs-orb" style="--c:${hex(GLOWS[id].color)};--e:${hex(GLOWS[id].color)}"></span>`,
    own: glows.includes(id), on: p.glow === id, how: GLOWS[id].how, wear: { type: 'setGlow', id }, off: { type: 'setGlow', id: null },
  })).join('');
  // (1.20) one companion, the Wishkin, in every shape it has learned; one bond and one name
  const met = !!p.wishkin;
  const pets = met ? COMPANIONS.filter((C) => stickerShown(C, !!p.wishkin && C.ok(p))).map((C) => card({
    kind: 'pet', id: C.id, name: C.name, mark: `<span class="cs-orb pet" style="--c:${hex(C.look.body)};--e:${hex(C.look.glow)}"></span>`,
    own: C.ok(p), on: p.pet === C.id, how: C.how, wear: { type: 'pet', id: C.id }, off: { type: 'pet', id: null },
  })).join('') : '';
  const outId = companionOf(p);
  let bond = '';
  if (met) {
    const C = COMPANION_BY_ID[outId || p.pet] || COMPANION_BY_ID.bunny, B = bondOf(p);
    const pct = B.next ? Math.min(100, ((B.xp - B.from) / (B.next - B.from)) * 100) : 100;
    const jobs = BOND_JOBS.map((J) => `<li class="${B.lv >= J.at ? 'on' : ''}"><b>${B.lv >= J.at ? '✓' : `Bond ${J.at}`}</b> <span><i>${esc(J.name)}.</i> ${esc(J.text)}.</span></li>`).join('');
    bond = `<div class="bd-card" style="--c:${hex(C.look.glow)}">
      <div class="bd-top"><span class="cs-orb pet" style="--c:${hex(C.look.body)};--e:${hex(C.look.glow)}"></span>
        <div class="bd-who"><b>${esc(B.name || WISHKIN)}</b><small>${B.name ? 'Wishkin · ' : ''}${outId ? `as ${esc(C.name)}` : 'resting'} · Bond ${B.lv}${B.lv >= BOND_MAX ? ' · Kindred' : ''}</small></div>
        <form class="bd-name"><input type="text" maxlength="14" placeholder="Give it a name" value="${esc(B.name)}" aria-label="Your Wishkin's name"><button type="submit" class="ghost tiny">Name</button></form></div>
      <div class="bd-bar"><i style="width:${pct.toFixed(1)}%"></i><span>${B.next ? `${B.xp - B.from} / ${B.next - B.from} to Bond ${B.lv + 1}` : 'The closest of friends'}</span></div>
      <p class="setting-desc">A little wish that hasn't decided what to be. It can take any shape below that you have earned, and it stays itself in all of them: one bond, one name. It grows closer through the fights it sees you through (a boss most of all), and a pat now and then: right-click it.</p>
      <ul class="bd-jobs">${jobs}</ul></div>`;
    void BOND;
  } else {
    bond = `<div class="bd-card bd-locked"><p class="setting-desc">★ <b>Special Quest.</b> You haven't met your companion yet. Pip, the child watching the town gate, has heard about a white bunny on the Greenwood road that sometimes isn't a bunny (from level 4, after her Red Scarf).</p></div>`;
  }
  const titles = titlesShown(p).map((T) => card({ // (2.5.0)
    kind: null, id: T.id, name: T.name, mark: '<span class="cs-orb tt">❝</span>', own: T.ok(p), on: p.title === T.id, how: T.how,
    wear: { type: 'title', id: T.id }, off: { type: 'title', id: null }, note: 'Shown under your name to other players',
  })).join('');
  const count = (list) => `${list.filter(Boolean).length}`;
  const owned = count([...GLOW_IDS.map((id) => glows.includes(id)), ...COMPANIONS.map((C) => !!p.wishkin && C.ok(p)), ...titlesShown(p).map((T) => T.ok(p)), champRank > 0, allEternal, king]);
  const total = GLOW_IDS.length + COMPANIONS.filter((C) => stickerShown(C, !!p.wishkin && C.ok(p))).length + titlesShown(p).length + (CONFIG.NIGHTMARE_ON || champRank > 0 ? NM_CHAMPIONS : 0) + 2; // (2.60.0) only what is listed below
  root.innerHTML = `
    <div class="cs-top"><h3>Cosmetics</h3><span class="cs-count">${owned} of ${total} earned</span></div>
    <div class="cs-plain">
      <div><b>Appearance Voucher</b><br><span class="setting-desc">${vouchers ? 'One voucher changes this character’s look. You have ' + vouchers + '.' : 'Changing your look after creation takes one. The Cash Shop gives them free for now.'}</span></div>
      ${vouchers ? '<button type="button" class="ghost tiny" data-customize>Use voucher</button>' : '<button type="button" class="ghost tiny" data-cashshop>Cash Shop</button>'}
    </div>
    <div class="cs-plain${plain ? ' on' : ''}">
      <div><b>Look plain</b><br><span class="setting-desc">Take off every cosmetic at once: glow, outfit, companion, title, crown, Eternal trail and the Champion's look. Your choices are kept for when you turn it off. Other players see you plain too.</span></div>
      <button type="button" class="${plain ? 'primary' : 'ghost'}" data-cmd='${JSON.stringify({ type: 'lookPlain', on: !plain })}'>${plain ? 'Plain: on' : 'Plain: off'}</button>
    </div>
    <p class="setting-desc">Hover any of them to see how it's earned. <b>Try on</b> shows it on your hero, earned or not, until you stop or leave this tab; only you see that.</p>
    <div id="cs-plain-ask" class="cs-ask hidden" role="alertdialog" aria-live="assertive"></div>
    ${CONFIG.NIGHTMARE_ON || champRank > 0 ? `<h4 class="cs-h">Nightmare Champion <small>wings, a laurel and light, for the top ${NM_CHAMPIONS} of each class</small></h4><div class="cs-grid">${champ}</div>` : ''}
    <h4 class="cs-h">Trails <small>light that follows you as you move</small></h4><div class="cs-grid">${trails}${CONFIG.NIGHTMARE_ON || myR.trail ? rankTrails : ''}</div>
    ${CONFIG.NIGHTMARE_ON ? `<p class="setting-desc cs-rank-note">Your name tag wears your rank's colour: <span class="rank-badge" style="--rc:${rankCss(myR)}">${esc(myR.name)}</span>${myR.next ? ` · next: ${esc(myR.next.name)} at ${fmtEss(myR.next.at)} Essence` : ''}</p>` : ''}
    <h4 class="cs-h">Crown <small>the kingdom's, for its keeper</small></h4><div class="cs-grid">${crowns}</div>
    <h4 class="cs-h">Outfit</h4><div class="cs-grid">${outfits}</div>
    <h4 class="cs-h">Weapon glow</h4><div class="cs-grid">${glowCards}</div>
    <h4 class="cs-h">Companion <small>the Wishkin: one friend, many shapes</small></h4>${bond}<div class="cs-grid">${pets}</div>
    <h4 class="cs-h">Title</h4><div class="cs-grid">${titles}</div>`;
  const nameForm = root.querySelector('.bd-name');
  if (nameForm) nameForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    send({ type: 'petName', id: outId || p.pet || 'bunny', name: nameForm.querySelector('input').value });
    if (ui.redraw) ui.redraw();
  });
  // (1.21) the first time: all that is yours already counts as seen; then, what is worn counts as seen too
  for (const k of ownedKeys) if (firstLook) seen.add(k);
  if (firstLook) saveSeen(cls, seen);
  const fresh = root.querySelectorAll('.cs-card.fresh').length;
  if (ui.quiet) return fresh;
  root.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if ('customize' in b.dataset) return ui.customize();
    if ('cashshop' in b.dataset) return ui.cashShop && ui.cashShop(); // (2.6.5)
    const ask = root.querySelector('#cs-plain-ask');
    // (1.21) worn or tried on: not new any more
    const c = b.closest('.cs-card');
    if (c && c.dataset.ck && c.dataset.own === '1' && (b.dataset.wear || 'try' in b.dataset) && !seen.has(c.dataset.ck)) {
      seen.add(c.dataset.ck);
      saveSeen(cls, seen);
      c.classList.remove('fresh');
      const tag = c.querySelector('.cs-new');
      if (tag) tag.remove();
      if (ui.onSeen) ui.onSeen();
    }
    if (b.dataset.ask) {
      // (1.12.10) the answer to "Plain is on"
      const cmd = JSON.parse(b.dataset.cmdJson || 'null');
      ask.classList.add('hidden');
      if (b.dataset.ask === 'unform') {
        // (1.13.8) take the Eternal form off, then wear (or try on) the outfit
        p.eformOff = true; // (shown at once; online the server agrees a moment later)
        send({ type: 'eternalForm', on: false });
        if (cmd && cmd.tryId !== undefined) ui.tryOn('outfit', cmd.tryId);
        else if (cmd) { send(cmd); const t = ui.trying ? ui.trying() : null; if (t && t.kind === 'outfit') ui.tryOn(null); } // (1.21.3)
        if (ui.redraw) ui.redraw();
        return;
      }
      if (cmd && ui.trying && ui.trying()) ui.tryOn(null); // (1.21.3) choosing to wear ends trying-on
      if (b.dataset.ask === 'unplain') {
        send({ type: 'lookPlain', on: false });
        if (cmd) send(cmd);
        if (ui.redraw) ui.redraw();
      } else if (b.dataset.ask === 'keep' && cmd) {
        send(cmd); // chosen, still hidden
        if (ui.redraw) ui.redraw();
      }
      return;
    }
    if (b.dataset.blocked) {
      // (1.13.8) the Eternal form shows: an outfit can't be seen under it, so say so rather than seem to do nothing
      const tryIt = 'try' in b.dataset;
      const cmd = tryIt ? JSON.stringify({ tryId: b.dataset.id || null }) : b.dataset.cmd;
      ask.innerHTML = `<b>Your Eternal form is showing</b>, and it covers any outfit${tryIt ? ', even one you try on' : ''}. Take the form off first (you can put it back on under Forms, or in the Eternal tab).<div class="cs-ask-btns"><button type="button" class="primary tiny" data-ask="unform" data-cmd-json='${esc(cmd)}'>Take off the form and ${tryIt ? 'try it on' : 'wear it'}</button><button type="button" class="ghost tiny" data-ask="cancel">Keep the form</button></div>`;
      ask.classList.remove('hidden');
      ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (b.dataset.wear && plain) {
      // (1.12.10) Plain is on: say so, instead of wearing it where nothing would show
      ask.innerHTML = `<b>Plain is on</b>, so no cosmetics show, on you or to others.<div class="cs-ask-btns"><button type="button" class="primary tiny" data-ask="unplain" data-cmd-json='${esc(b.dataset.cmd)}'>Turn Plain off and wear it</button><button type="button" class="ghost tiny" data-ask="keep" data-cmd-json='${esc(b.dataset.cmd)}'>Choose it, stay plain</button><button type="button" class="ghost tiny" data-ask="cancel">Cancel</button></div>`;
      ask.classList.remove('hidden');
      ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (b.dataset.cmd) {
      send(JSON.parse(b.dataset.cmd));
      // (1.21.3) wearing (or taking off) something ends any trying-on in its category: every card there says Try on again
      const t = ui.trying ? ui.trying() : null, ck = c && c.dataset.ck;
      if (t && ck && ck.split(':')[0] === String(t.kind)) ui.tryOn(null);
      if (ui.redraw) ui.redraw();
    }
    else if ('try' in b.dataset) {
      const kind = b.dataset.try, raw = b.dataset.id;
      if (!kind) return ui.tryOn(null); // Stop trying
      const id = kind === 'champ' ? Number(raw) : kind === 'eform' || kind === 'regalia' ? true : kind === 'outfit' ? raw || null : raw;
      ui.tryOn(kind, id);
    }
  };
  root.onmouseover = (ev) => {
    const c = ev.target.closest('.cs-card');
    if (!c || c === ui.hover) return;
    ui.hover = c;
    tooltip.show(`<div class="tt-name">${c.dataset.name}</div><div class="tt-meta">${c.dataset.own === '1' ? 'Earned' : 'Not earned yet'}</div><div>${c.dataset.how}</div>`, c);
  };
  root.onmouseleave = () => { ui.hover = null; tooltip.hide(); };
  return fresh;
}
