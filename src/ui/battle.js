// (2.114.0) A battle beside the locals, on screen (sim/battles.js): the scene you watch, with its words under the picture; then the two tallies, yours and theirs; and the card at the end.
import { heldHtml } from './watchboard.js'; import { nightOf } from '../sim/nightwatch.js';
import { BATTLES, bandOf } from '../sim/battles.js';
import { NPCS } from '../sim/story.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Said once it is over: [who, what, how]. {mine} and {theirs} are the night's real numbers. */
export const AFTER = {
  dusk: (n) => [
    ['', 'It goes quiet. One after another they get up, the way they always do, and they turn round and walk back up the road. Not one of them looks at the gate.', { dark: true }],
    ['bt_ned', `I was counting. All five of us together, Captain, we got ${n.theirs}. And then ${n.mine} for the one who just walked out of the gate. ${n.mine}!`, { view: 'close', do: 'clap' }],
    ['bt_merrit', "I've been on this gate since I was sixteen, and I thought I was getting pretty good at it.", { view: 'close', do: 'sigh' }],
    ['bt_oda', "You are good at it, and that's what frightens me, because I was about to lose this gate. Nineteen years, and it was going to be tonight.", { view: 'close', do: 'no' }],
    ['bt_oda', "So thank you. I don't get to say that very often, and I've never once had to say it to somebody fighting next to me.", { view: 'close', do: 'bow' }],
    ['bt_oda', "That was the Keep's banner, and they were walking in step. Somebody up there is giving them orders. Please go and tell Elder Wren, I need to get these two home.", { view: 'close', do: 'nod' }],
  ],
  drum: (n) => [ // (2.117.0)
    ['', 'The last drum stops. For the first time in nine nights you can hear the wind.', { dark: true }],
    ['bt_ned', "We did break the first one, though. I know how the rest of it went, but that first one was us.", { view: 'close', do: 'proud' }],
    ['bt_oda', `It was you, Ned, and I've never been so proud of anybody. That's ${n.theirs} between the five of us, and ${n.mine} for our friend here, so don't let it go to your head.`, { view: 'close', do: 'nod' }],
    ['bt_merrit', "Oda, there's a paper nailed up inside the big one. That's the Keep's seal on it.", { view: 'close', do: 'point' }],
    ['bt_oda', "It's a duty list. \"Evening relief, forty men. March down to Haven and stand with the watch until morning, so that they can get some sleep. By order, Captain Aldric.\"", { view: 'close' }],
    ['bt_ned', "Relief? But they come at us every single night. They nearly had the gate!", { view: 'close', do: 'no' }],
    ['bt_oda', "They don't know who we are any more. They don't know who they are. They only know that they promised somebody they'd come.", { view: 'close', do: 'sigh' }],
    ['bt_oda', "Nineteen years I've been fighting them off, and they were coming down that road to help me.", { view: 'close', do: 'no' }],
    ['bt_oda', "He's still behind that gate, and every evening he sends them out to look after us. I served under him and I can't get near him. You will, one day. When you do, please tell him that Haven slept tonight.", { view: 'close', do: 'bow' }],
  ],
  fires: (n) => [ // (2.118.0)
    ['', "They've stopped, all of them, and every one of them has turned round to look at you. Then they walk away into the snow very quietly, as if there was somebody they didn't want to wake.", { dark: true }],
    ['bt_liv', "It never went out. Sigrun, mine never went out!", { view: 'close', do: 'proud' }],
    ['bt_sigrun', "I know it didn't. I could see it the whole time. I've had grown men up here who would have run away from that, Liv, and you stayed.", { view: 'close', do: 'nod' }],
    ['bt_torvald', `Fourteen winters I've kept this pass. It was ${n.theirs} for the five of us tonight, and I was going to boast about that, and then I saw somebody do ${n.mine}.`, { view: 'close', do: 'laugh' }],
    ['bt_eskil', "What was it that she said, though? Right at the end.", { view: 'close' }],
    ['bt_liv', "She said hush. She said the little one had only just gone off.", { view: 'close', do: 'sigh' }],
    ['bt_sigrun', "There's a story about that. The Queen came over the pass one night with a sick child that wouldn't settle, so she sent word ahead to put out every light until the child was asleep.", { view: 'close' }],
    ['bt_liv', "And nobody ever came back to tell them that they could stop.", { view: 'close', do: 'sigh' }],
    ['bt_sigrun', "She was looking straight at you when she said it. I can't tell you why, I can only tell you what I saw. Come inside and get warm now, please, and this time I won't tell you to sit down.", { view: 'close', do: 'bow' }],
  ],
  roof: (n) => [ // (2.119.0)
    ['', "They fold themselves up and go. Round behind the big bell, out of the wind, there are three people fast asleep, and somebody has tucked an old grey cloak round every one of them.", { dark: true }],
    ['bt_kestrel', "They're dry. Feel that. There's been a storm up here for a week, and they're all completely dry.", { view: 'close', do: 'nod' }],
    ['bt_kestrel', "There used to be ringers on this tower. When the weather turned they went out along the cliff and brought in everybody who was caught in it, and once they'd counted them all, they rang the bell.", { view: 'close' }],
    ['bt_kestrel', `And I came up here with forty arrows. I got ${n.theirs} of them, and I was rather pleased with myself.`, { view: 'close', do: 'sigh' }],
    ['bt_kestrel', `You got ${n.mine}. I've taught archers for thirty years and I've never said this to anybody, so listen, because I won't say it again. I couldn't have done that. Not ever, not even when I was young.`, { view: 'close', do: 'nod' }],
    ['bt_kestrel', "Help me wake these three up. And then I'm going to climb up there and ring that bell, and I'm going to go on ringing it until every one of them has heard that everybody's in.", { view: 'close', do: 'bow' }],
  ],
  line: (n) => [ // (2.124.0)
    ['', 'Sorrel pulls the thread tight and ties it off. What is left of the tear is as wide as a hand, and nobody is ever going to get an army through that.', { dark: true }],
    ['bt_sorrel', "It'll go on closing by itself now, a hair at a time. I'd like it written down somewhere that I was calm the whole way through.", { view: 'close', do: 'proud' }],
    ['bt_juni', "You were screaming!", { view: 'close', do: 'laugh' }],
    ['bt_sorrel', "I was calm, and I was screaming.", { view: 'close', do: 'nod' }],
    ['bt_ilse', "Sit down, all of you, and let me look. Rowan, you first. I don't care if it's only a scratch, I saw you go down.", { view: 'close', do: 'no' }],
    ['bt_rowan', `I make it ${n.theirs} between the four of us, and we've been doing this for eleven years. And then ${n.mine} from somebody we carried home in a blanket.`, { view: 'close', do: 'no' }],
    ['bt_rowan', "A year ago I stood right here and told this lot that nobody was to do anything clever until you were safe. I've been saying \"stay behind us\" ever since. I don't think I'll be saying it any more.", { view: 'close', do: 'bow' }],
    ['bt_juni', "Rowan, are you crying?", { view: 'close' }],
    ['bt_rowan', "It's the ash. This whole place is full of ash.", { view: 'close', do: 'no' }],
    ['bt_sorrel', "What did he mean, though? \"She said that you would come by yourself.\" Who said?", { view: 'close' }],
    ['bt_ilse', "Somebody who knows our friend better than we do, and I don't like it at all. We'll worry about it after breakfast. Come on, everybody up.", { view: 'close', do: 'sigh' }],
  ],
  tide: (n) => [ // (2.123.0)
    ['', 'The bell stops. All along the slipway they stand still with the water running off them, and every one of them is looking up at the lit windows.', { dark: true }],
    ['bt_jem', "They're not trying to get past us any more. Skipper, what are they waiting for?", { view: 'close', do: 'no' }],
    ['bt_pol', "That's Mabry at the front. My dad used to fish with him. He shouted up to his mother that he'd be home by supper, and that was the last anybody heard of him.", { view: 'close', do: 'point' }],
    ['bt_bess', "They all said that. I say it myself, every time I go out of the door. And my mother used to lay one more place at the table every night, in case somebody was late.", { view: 'close', do: 'sigh' }],
    ['bt_bess', "Wat, run up and knock on every door. I want bowls, as many as they've got, and whatever's hot.", { view: 'close', do: 'point' }],
    ['', 'So the town comes down to the water with soup. The drowned sit in a long row on the wet stones with the bowls in their hands, and nobody says very much. When the tide turns they get up and they walk back into the sea.', { dark: true }],
    ['bt_wat', "They washed up. They've rinsed every single bowl and put them in a pile. My own brother doesn't do that!", { view: 'close', do: 'laugh' }],
    ['bt_bess', `We got ${n.theirs}, the four of us, and last week I'd have called that a good night. You got ${n.mine}. I was about to lose the whole town, and then you were standing there.`, { view: 'close', do: 'bow' }],
    ['bt_bess', "They kept looking round at the lighthouse, though. Did you see it? Something out there is calling them in, and they'll be back for as long as it's lit. Please find out what it is. We'll keep the soup on.", { view: 'close', do: 'nod' }],
  ],
  stair: (n) => [ // (2.120.0)
    ['', "\"Nobody is to wake...\" He stops, and the sword comes down. \"Oh. It's you, isn't it? You've got so tall.\"", { dark: true }],
    ['', "He takes off his helmet, and he kneels. Behind him, all the way down the stair, one landing after another, every one of them is kneeling too.", { dark: true }],
    ['bt_ysolde', "I've never seen them kneel for anybody but her. They know you. Nineteen years up here, and they still know you.", { view: 'close', do: 'sigh' }],
    ['bt_sable', "I held a whole landing by myself, you know. I was thinking what a good story that would make, and then I looked up, and you'd done the other three.", { view: 'close', do: 'laugh' }],
    ['bt_kestrel', `I make it ${n.theirs}, between the five of us, and we're supposed to be the masters. It was ${n.mine} for you. I counted twice.`, { view: 'close', do: 'nod' }],
    ['bt_bellamy', "Sit. Let me see your hands. Both sides. ...There's not a mark on them. Well, I don't know what I came up all those steps for.", { view: 'close', do: 'nod' }],
    ['bt_halvard', "There's a day with every student when the teacher has to stop and let them walk on ahead. I've been dreading this one. It turns out that it's the best day of all.", { view: 'close', do: 'bow' }],
    ['bt_ysolde', "She's just up there. We won't come any further, because this last part's only for family. Take as long as you need. We'll all be here when you come down.", { view: 'close', do: 'bow' }],
  ],
};
/** The locals as people who can speak. */
export const FOLK = Object.fromEntries(Object.values(BATTLES).flatMap((B) => B.band.map((b) => ['bt_' + b.id, { name: b.name, role: B.role ? B.role[b.lead ? 0 : 1] : b.lead ? 'Captain of the watch' : 'Of the watch' }])));

export function makeBattleUi({ world, hud, sfx, renderer, send, later, lines, setAfter, portraits, calm, up, canLeave, img, go }) {
  for (const k in FOLK) { if (!NPCS[k]) NPCS[k] = { ...FOLK[k], look: {} }; portraits.add(k); }
  const el = document.createElement('div'); el.id = 'battle'; el.className = 'hidden'; document.body.appendChild(el);
  el.innerHTML = `<div class="bt-top"></div><div class="bt-low"></div><p class="bt-sub" role="status" aria-live="polite"></p><button type="button" class="ghost bt-skip">Skip <kbd>Esc</kbd></button>
    <div class="bt-hud" role="group" aria-label="The battle"><b class="bt-name"></b><div class="bt-bar"><i></i></div><div class="bt-tally"><span class="bt-you"><small>You</small><b>0</b></span><span class="bt-left"></span><span class="bt-they"><b>0</b><small></small></span></div></div>
    <div class="bt-card hidden" role="dialog" aria-label="The battle is over" data-esc></div>`;
  const q = (s) => el.querySelector(s), was = {}, put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } }; let dark = 0, told = null, upFor = 0, subT = 0, end = null;
  const now = () => { const w = world(), D = w && w.delve; return D && D.battle && w.map && w.map.id === 'delve' ? D : null; };
  const words = (who, text) => { const s = q('.bt-sub'); s.innerHTML = `${who ? `<b>${esc(who)}</b>` : ''}<span>${esc(text)}</span>`; s.classList.toggle('told', !who); s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); subT = 1.8 + text.length * 0.045; };
  const skip = () => { const D = now(); if (D && (D.state === 'watch' || D.state === 'hold')) { sfx.ui(); send({ type: 'battle', do: 'skip' }); } };
  q('.bt-skip').addEventListener('click', skip);
  addEventListener('keydown', (e) => { const D = now(); if (!D || el.classList.contains('hidden') || (D.state !== 'watch' && D.state !== 'hold') || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); } else if (!/^F\d+$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); } }, true);
  const GLAD = new Set(['proud', 'laugh', 'clap', 'cheer', 'nod']); // (2.127.1) nobody smiles before they have their breath back (render/spent.js)
  const act = (id, emote, turn, secs = 3.2) => { const w = world(), M = renderer.bandDo || (renderer.bandDo = new Map()), wait = GLAD.has(emote) && secs < 20 && renderer.breathOf ? renderer.breathOf(id) : 0; if (w) M.set(id, { emote: emote || null, at: w.time + wait, till: w.time + wait + secs, turn: !!turn, talk: secs > 20 }); };
  const ring = (n) => { if (sfx.note) for (let i = 0; i < n; i++) { sfx.note('bells', 50, { vol: 0.3, delay: i * 0.85, dur: 2.6, wet: 0.5 }); sfx.note('bells', 57, { vol: 0.12, delay: i * 0.85, dur: 2, wet: 0.5 }); } }; // the gate's bell
  const leave = () => { q('.bt-card').classList.add('hidden'); end = null; send({ type: 'battle', do: 'leave' }); };
  addEventListener('keydown', (e) => { if (q('.bt-card').classList.contains('hidden') || e.repeat) return; if (e.key === 'Escape' || e.key === 'f' || e.key === 'F' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); sfx.ui(); if (end && !end.won && e.key !== 'Escape') again(); else leave(); } }, true);
  const again = () => { const id = end && end.id; q('.bt-card').classList.add('hidden'); end = null; send({ type: 'battle', do: 'again', id }); };
  function card(ev) {
    end = ev; const B = BATTLES[ev.id], c = q('.bt-card'), all = B.band.length, each = ev.theirs > 0 ? Math.round((ev.mine * all) / ev.theirs) : 0, w = (n) => `${Math.max(4, Math.round((100 * n) / Math.max(1, ev.mine, ev.theirs)))}%`;
    c.innerHTML = ev.won ? `<h3>${esc(B.words.held)}</h3><div class="bt-rows"><div class="mine"><span>${(now() || {}).team > 1 ? 'You and your party' : 'You'}</span><i style="width:${w(ev.mine)}"></i><b>${ev.mine}</b></div><div><span>${all === 1 || B.words.best ? esc(B.words.team) : `All ${all} of the ${esc(B.words.all || 'watch')}`}</span><i style="width:${w(ev.theirs)}"></i><b>${ev.theirs}</b></div></div>${all === 1 ? (each >= 2 ? `<p>That's <b>${each}</b> times what the ${esc(B.role[0])} did.</p>` : '') : each >= 3 ? `<p>You did the work of <b>${each}</b> of them, and they are ${esc(B.words.best || 'good at this')}.</p>` : ''}${heldHtml(ev.held)}${ev.kept !== undefined ? `<p>${ev.kept === B.fires.length ? `All ${B.fires.length} fires are burning.` : `${ev.kept} of the ${B.fires.length} fires ${ev.kept === 1 ? 'is' : 'are'} still burning.`}</p>` : ''}<button type="button" class="primary" data-go="leave">${esc(B.words.home)} <kbd>F</kbd></button>`
      : `<h3>${esc(B.words.lost)}</h3><p>${esc(B.words.lostSub)}</p><div class="bt-two"><button type="button" class="ghost" data-go="leave">${esc(B.words.home)} <kbd>Esc</kbd></button><button type="button" class="primary" data-go="again">Try again <kbd>F</kbd></button></div>`;
    c.classList.remove('hidden');
    for (const b of c.querySelectorAll('[data-go]')) b.addEventListener('click', () => { sfx.ui(); if (b.dataset.go === 'again') again(); else leave(); });
  }
  return {
    get on() { return !!now(); }, now, get watching() { const D = now(); return !!D && (D.state === 'watch' || D.state === 'hold'); },
    /** (2.118.1) What the hero is wanted at, if anything: the drum in front, or the nearest fire that is out. */
    lead() {
      const D = now(), w = world(); if (!D || (D.state !== 'fight' && D.state !== 'big')) return null; const B = BATTLES[D.battle]; if (B.drums) return (w.enemies || []).filter((e) => !e.dead && e.type === 'wardrum').sort((a, b) => a.x - b.x)[0] || null;
      if (D.fires) { let best = null, bd = 1e9; B.fires.forEach(([x, z], i) => { const d = Math.hypot(x - w.player.x, z - w.player.z); if (!(D.fires[i] > 0) && d < bd) { bd = d; best = { x, z }; } }); return best; }
      if (B.guard && D.state === 'fight' && D.guardOn) return (D.band || []).find((x) => x.id === B.guard.id) || null;
      if (B.stages && D.state === 'fight') { const c = (w.enemies || []).filter((e) => !e.dead && e.rare).sort((a, b) => b.x - a.x)[0]; return c || null; }
      return null;
    },
    spot(id) { const D = now(), f = D && id && id.startsWith('bt_') ? (D.band || []).find((x) => 'bt_' + x.id === id) : null; return f ? { x: f.x, y: 2.5, z: f.z } : null; },
    /** A line said by one of them (main.js direct): they turn to you, and do something. */
    acts(who, how) { const id = who.slice(3); for (const A of (renderer.bandDo || new Map()).values()) A.emote = null; for (const f of bandOf(world())) if (f.id !== id) act(f.id, null, true, 60); /* (all of them, their weapons put away) */ /* (one at a time: the last one went on clapping) */ act(id, how.do, how.turn !== false, 60); },
    frame(dt) {
      const D = now(); put('on', !!D, (v) => { el.classList.toggle('hidden', !v); document.body.classList.toggle('in-battle', v); if (!v) { told = null; upFor = 0; q('.bt-card').classList.add('hidden'); q('.bt-sub').innerHTML = ''; renderer.sceneView = null; } });
      const see = !!D && (D.state === 'watch' || D.state === 'hold'); put('see', see, (v) => { document.body.classList.toggle('battle-scene', v); if (!v) { renderer.sceneView = null; q('.bt-sub').classList.remove('in'); } }); if (!D) return; const B = BATTLES[D.battle]; if (!B) return;
      if (D.state === 'hold' && up()) { upFor += dt; if (upFor > (renderer.bodiesIn === false ? 9 : 0.5) && told !== 'up') { told = 'up'; send({ type: 'battle', do: 'ready' }); } }
      if (B.guard) { const f = (D.band || []).find((x) => x.id === B.guard.id), w = D.state === 'watch' ? Math.max(0, Math.min(0.16, (D.clock - 8) * 0.014)) * (D.clock > 19 ? Math.max(0, 1 - (D.clock - 19) * 0.5) : 1) : D.sewn || 0; renderer.battleTear(w, D.state === 'done' || (D.state === 'watch' && D.clock < 8) ? null : f, dt); }
      if (D.fires) renderer.battleFires(B.fires, D.fires, B.fire.r, dt);
      if (see) { let V = D.view || B.watch[0].view; if (V[0] === 'band') { const L = (D.band || []).filter((x) => !x.down && x.cls !== 'archer' && x.cls !== 'mage'), n = L.length || 1; V = [L.reduce((s, x) => s + x.x, 0) / n, L.reduce((s, x) => s + x.z, 0) / n + 1.2, V[1], V[2]]; } else if (typeof V[0] === 'string') { const f = (D.band || []).find((x) => x.id === V[0]); V = f ? [f.x, f.z - 0.4, V[1], V[2]] : B.watch[0].view; } /* (2.116.0) with somebody */ renderer.sceneView = calm() ? { x: 0, z: 2, zoom: 0.72, low: 0, y: 0 } : { x: V[0], z: V[1], zoom: V[2], low: V[3], y: V[3] > 0.25 ? 0.7 : 0 }; }
      if (dark) { if (document.body.classList.contains('acted-dark')) { if ((dark += dt) > 0.85) { dark = 0; send({ type: 'battle', do: 'gather' }); } } else if (!document.body.classList.contains('in-scene')) dark = 0; } // (the picture is black by now)
      if (subT > 0 && (subT -= dt) <= 0) q('.bt-sub').classList.remove('in');
      put('name', D.state === 'big' || D.state === 'done' ? '' : D.night && nightOf(D.night) ? `${B.name}: ${nightOf(D.night).name}` : B.sub, (v) => { q('.bt-name').textContent = v; }); put('mine', D.mine || 0, (v) => { const b = q('.bt-you b'); b.textContent = v; b.classList.remove('hop'); void b.offsetWidth; if (v) b.classList.add('hop'); }); put('they', D.theirs || 0, (v) => { q('.bt-they b').textContent = v; });
      put('team', B.words.team, (v) => { q('.bt-they small').textContent = v; }); const dr = Array.isArray(D.drums) ? D.drums.length - (D.broke || 0) : D.drums || 0 /* (from a server: how many) */, other = D.state === 'big' && B.other;
      const left = B.drums ? (world().enemies || []).reduce((n, e) => n + (!e.dead && e.type !== 'wardrum' ? 1 : 0), 0) : Math.max(0, (D.total || 0) - (D.mine || 0) - (D.theirs || 0) + (D.base || 0)) /* (what they felled while you watched is theirs, and not of what is left) */; put('left', B.guard && D.state === 'fight' ? (D.guardOn > 2 ? 'Sorrel cannot sew!' : `tear ${Math.round(100 * (D.sewn || 0))}% sewn`) : D.fires && D.state !== 'done' ? `${D.fires.filter((v) => v > 0).length} of ${B.fires.length} fires lit` : B.stages && D.state === 'fight' ? `landing ${Math.min(B.stages.length, (D.stage || 0) + 1)} of ${B.stages.length}` : other ? 'two of them' : D.state === 'big' ? 'the leader' : D.state === 'done' ? '' : dr ? `${dr} drum${dr > 1 ? 's' : ''} left` : `${left} left`, (v) => { q('.bt-left').textContent = v; }); put('bar', B.guard && D.state === 'fight' ? Math.round(1000 * (1 - (D.sewn || 0))) : D.state === 'big' ? ((L) => Math.round((1000 * L.reduce((n, e) => n + e.hp / Math.max(1, e.maxHp), 0)) / (B.other ? 2 : 1)))((world().enemies || []).filter((e) => !e.dead && e.rare)) : dr && D.state === 'fight' ? Math.round((1000 * ((world().enemies || []).reduce((n, e) => n + (e.type === 'wardrum' && !e.dead ? e.hp / Math.max(1, e.maxHp) : 0), 0))) / Math.max(1, B.drums.length - 1)) : B.drums && D.state === 'fight' ? 0 : Math.round((1000 * left) / Math.max(1, D.total || 1)), (v) => { q('.bt-bar i').style.transform = `scaleX(${v / 1000})`; });
    },
    event(ev) {
      switch (ev.type) {
        case 'battleStart': ring(3); { const D = now(), N = D && D.night && nightOf(D.night); if (N) later(2600, () => words(N.name, N.say)); } end = null; q('.bt-card').classList.add('hidden'); break;
        case 'battleSay': { if (/\bbell\b/.test(ev.text)) ring(2); if (ev.scene) { words(ev.name, ev.text); sfx.ui(); break; } const s = this.spot('bt_' + ev.who); words(ev.name, ev.text); void s; break; }
        case 'battleYours': hud.banner(ev.sub, ev.go); sfx.wave(true); hud.screenFlash(0.25); break;
        case 'battleLot': if (ev.drum && ev.n > 3) break; if (ev.n > 1) { const D = now(); words('', BATTLES[D ? D.battle : 'dusk'].words.more); sfx.wave(false); } break;
        case 'drumBeat': if (sfx.drum) sfx.drum(ev.hard); renderer.keepFx(ev); break; // (2.117.0)
        case 'bandHeal': renderer.keepFx(ev); break;
        case 'landing': hud.banner(`Landing ${ev.n} of ${ev.of}`, `${ev.name} stays. Go on!`); sfx.wave(false); renderer.shake = Math.max(renderer.shake || 0, 0.2); break; // (2.120.0)
        case 'fireOut': renderer.keepFx({ type: 'fireOut', x: ev.x, z: ev.z }); if (sfx.fireOut) sfx.fireOut(); { const D = now(); if (D && D.state !== 'watch' && performance.now() - (this.fireAt || 0) > 9000) { this.fireAt = performance.now(); hud.hint('A fire has gone out. Stand beside it to bring it back.', 4); } } break; // (2.118.0)
        case 'fireLit': renderer.keepFx({ type: 'fireLit', x: ev.x, z: ev.z }); if (sfx.fireLit) sfx.fireLit(); break;
        case 'fireBreath': renderer.keepFx(ev); words(BATTLES.fires.big.name, 'Hush...'); if (sfx.fireOut) sfx.fireOut(true); break;
        case 'tearShut': hud.banner('The tear is shut', 'And it has pulled every one of them back'); hud.screenFlash(0.4); sfx.wave(true); renderer.shake = Math.max(renderer.shake || 0, 0.35); break; // (2.124.0)
        case 'netFall': renderer.keepFx(ev); if (sfx.netFall) sfx.netFall(ev.held); { const D = now(); if (D && D.state !== 'watch' && ev.held && !this.netTold) { this.netTold = true; hud.hint('Under the net they cannot move. Hit them now!', 4); } } break; // (2.123.0)
        case 'drumBreak': renderer.keepFx({ type: 'drumBreak', x: ev.x, z: ev.z }); renderer.shake = Math.max(renderer.shake || 0, 0.35); if (sfx.drumBreak) sfx.drumBreak(); { const D = now(); if (D && D.state === 'fight') hud.hint(ev.left ? 'That one has stopped. On to the next!' : 'The drums have stopped. Finish what is left!', 4); } break;
        case 'battleBig': hud.banner(ev.name, ev.sub); sfx.wave(true); renderer.shake = Math.max(renderer.shake || 0, 0.3); break;
        case 'bandDown': renderer.keepFx({ type: 'bandKneel', x: ev.x, z: ev.z }); sfx.hurt ? sfx.hurt() : sfx.ui(); break;
        case 'bandHit': renderer.keepFx({ ...ev, type: 'troopHit', id: 'b_' + ev.id }); break;
        case 'bandAct': for (const id of new Set([...Object.keys(ev.act), ev.turn].filter(Boolean))) act(id, ev.act[id], ev.turn === id); break;
        case 'bandWind': renderer.keepFx({ ...ev, id: 'b_' + ev.id }); break;
        case 'foeWind': renderer.keepFx(ev); break;
        case 'bandBark': { const f = bandOf(world()).find((x) => x.id === ev.id); if (f) hud.say(renderer, { x: f.x, y: 2.5, z: f.z }, ev.name, ev.text, 2.5 + ev.text.length * 0.04); break; } // (2.115.0) on the road (sim/patrols.js)
        case 'battleNo': hud.hint(ev.why, 4); sfx.ui(); break;
        case 'battleEnd': { if (ev.won) { sfx.levelUp(); hud.screenFlash(0.35); } const A = ev.won && !ev.night && AFTER[ev.id]; later(ev.won ? 1900 : 900, () => { if (!now()) return; if (A) { setAfter(() => card(ev)); dark = 0.0001; lines(A(ev)); } else card(ev); }); break; }
      }
    },
  };
}
