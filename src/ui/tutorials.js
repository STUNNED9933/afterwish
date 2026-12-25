// (2.4) What each guided tutorial shows (ui/tutor.js plays them). Ko Ko, 15 Dec 2026: "Every system in the game should
// have a quest to guide players through", on screen, with what to click lit up. Each is started by the quest that
// brings its system (main.js teach), whoever gives that quest: Haven's people now, each subclass's own hometown's
// later, so nothing here names a person or a place.
//
// A step's target is found on screen when it is there (a window still to open: the card waits in the middle).
import { STANCES, STANCE_IDS } from '../sim/kin.js';
import { MAX_PLUS } from '../sim/items.js';
import { NPCS } from '../sim/story.js';
import { PAIRS } from '../sim/pairs.js';
import { slotKey } from './skillkeys.js';

const kbd = (k) => `<kbd>${k}</kbd>`;
/** (2.6.3) Whether a window (or a part of one) is on screen now. */
const onScreen = (sel) => { const el = document.querySelector(sel); if (!el || el.closest('.hidden')) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };

/** (2.38.0) How many pieces of Kindled gear a hero wears. */
const SLOTS_LENT = (p) => Object.values(p.equipped || {}).filter((it) => it && it.kindled).length;

export const TUTORIALS = {
  /** (2.15.2) The brush: played the first time you step into it. Ko Ko: "a brush tutorial". */
  brush: {
    name: 'Hiding in the brush',
    about: 'Thickets out on the roads hide you from enemies until you strike.',
    steps: () => [
      { title: 'Hidden', text: 'You are inside a thicket of brush. While you are hidden you are drawn see-through, with a closed eye over your head. Enemies do not notice you, and those already after you lose your trail.', next: true },
      { title: 'Strike from it', text: 'Attacking from the brush gives you away for a moment, so the first blow is yours. Bosses are not fooled. A quiet place to read your skills (L) or catch your breath.', next: true },
    ],
  },
  /** (2.47.0) What some monsters leave behind (sim/lastbreath.js): played when Mabry Reed's quest is taken. */
  lastbreath: {
    name: 'Last breaths',
    about: 'Some monsters burst, spark, gather others or lend you speed as they fall.',
    steps: () => [
      { title: 'It bursts', text: 'A Spitter bursts a moment after it falls. Ordinary monsters close to it lose half their health, and one burst can set off the next. It never hurts you.', next: true },
      { title: 'Others do more', text: `Some throw sparks, some draw the rest in, some lend you speed or mend you. A monster's page in Ex Voto (${kbd('B')}) says what it leaves.`, next: true },
    ],
  },
  /** (2.16.0) Bossing 2.0 (sim/bossing.js): played after the first boss that falls under it (its result on screen). */
  bossing: {
    name: 'Boss fights',
    about: 'Lives, the Break, signature mechanics, the second phase and the result.',
    steps: () => [
      { title: 'How that went', text: 'Every boss you beat gives a result: the time, your best, and a grade for how cleanly you fought (falls and heavy blows, never your gear).', target: '#boss-result', next: true },
      { title: 'Five lives', text: "In a boss's own room you have five lives. A fall costs one and you are up again by the door in a moment; the boss keeps what it lost.", next: true },
      { title: 'The Break', text: 'The bar under a boss\'s health fills as you hit it, and far faster when you parry. Full, the boss is Broken: down for a few seconds and taking 30% more. Save your strongest skills for it.', next: true },
      { title: 'Its signature', text: 'Twice a fight each boss does its own thing: wards to break, a circle of light to reach, or a great blow you stop by hurting it in time. The bar under its name says what to do.', next: true },
    ],
  },
  /** (2.16.0) The Echo Gauntlet (sim/gauntlet.js): played the first time its panel opens at the Echo Ring. */
  gauntlet: {
    name: 'The Echo Gauntlet',
    about: 'Six bosses a week, the same for everyone, one after another; a boon between floors; a board by subclass.',
    steps: () => [
      { title: "This week's six", text: 'The stones call up six bosses, the same for everyone this week, at your own level. Each fights as in its own room: its Break, its signature, its second phase.', target: '.g-floors', next: true },
      { title: 'The modifiers', text: 'Two of them on every floor, for everyone this week. Plan for them.', target: '.g-mods', next: true },
      { title: 'Boons and lives', text: 'After each floor, take one boon of three: for this run only (the door stays shut while you choose). Five lives for the whole run, thirty minutes. Floors pay starglass shards; your best this week goes on the board, by subclass.', next: true },
      { title: 'Deeper', text: 'Clear all six and the next depth opens: tougher bosses, more shards, and from depth 3 another modifier. Choose your depth here. The board ranks the deepest first.', next: true }, // (2.16.2) Echo Depth
    ],
  },
  /** (2.18.0) Other players: played the first time you open another player's card on a server world. */
  neighbours: {
    name: 'Other players',
    about: 'Haven is shared. Click a player for their card: wave, party, inspect, and Mute or Report if you need them.',
    steps: () => [
      { title: 'Other players', text: 'Haven is shared with everyone online. Click any player to open their card: wave, invite them to a party, or look at their gear.', target: '#hero-card', next: true },
      { title: 'Mute and Report', text: '<b>Mute</b> hides what they say, for you only. <b>Report</b> tells the owner about abuse, spam, cheating or an offensive name. The rules are on the title screen.', target: '#hero-card', next: true },
    ],
  },
  /** (2.20.0) the World Boss (sim/worldboss.js): at the Echo Ring, once the Gauntlet's own lesson has been seen. */
  worldboss: {
    name: 'The World Boss',
    about: 'One boss a week that every player wears down together. Three strikes a day; every bar you break is 100 points.',
    steps: () => [
      { title: 'The World Boss', text: 'One boss a week, far too strong for anyone alone. Everyone\'s points go into this one bar. When it is full, the boss is felled for the week.', target: '#wb-panel .wb-bar', next: true },
      { title: 'A strike', text: 'A strike lasts two and a half minutes at <b>your own level</b>. Every bar you break is 100 points, whether you are level 30 or 200. Three strikes a day count.', target: '#wb-strike', next: true },
      { title: 'Chests', text: 'Your week\'s points open three chests of your own, and a fourth for everyone who helped when the boss is felled. Open them here.', target: '#wb-panel .wb-tiers', next: true },
    ],
  },
  /** (2.20.0) the Rankings (ui/rankings.js): played the first time the window opens. */
  rankings: {
    name: 'Rankings',
    about: 'Every hero on the server world, by level or by Combat Power. Inspect anyone who is online.',
    steps: () => [
      { title: 'Rankings', text: 'Every hero on the server world, best first. Switch between <b>Level</b> and <b>Combat Power</b>, or pick one class.', target: '#rank-panel', next: true },
      { title: 'Find yourself, inspect others', text: '<b>Show me</b> jumps to your own place. A hero who is online has an <b>Inspect</b> button: their gear, skills and power.', target: '#rank-panel', next: true },
    ],
  },
  /** (2.38.0) The Ember Road (sim/emberroad.js): a Burning hero's first stop and first chest, by hand (it was: Kindled gear, told). */
  kindled: {
    name: 'The Ember Road',
    about: 'A Burning hero climbs by the Ember Road: twelve stops of lent gear, draughts of EXP, and a weapon to keep.',
    steps: ({ world }) => {
      const p = () => world().player, got = () => ((p().ember && p().ember.got) || []).length, start = got(), open = () => onScreen('.er-card');
      return [
        { target: '#ember-btn', title: 'You are Burning', text: 'Each level you earn brings two more. This ember opens the road that goes with it: click it.', click: true, until: open },
        { target: '.er-claim', title: 'Your first stop', text: 'Stops light up at the levels they show. This one is ready: claim it.', click: true, until: () => got() > start || !open() },
        { target: '.er-held [data-open]', title: 'Open the chest', text: 'What a stop gives waits here, and in the Use tab of your bag. Open the chest.', click: true, until: () => SLOTS_LENT(p()) > 0 || !open() },
        { title: 'Lent, not yours', text: 'Kindled gear is forged again at every level. It cannot be enhanced or traded, and it fades at level 150: by then your own finds take over.', next: true },
      ];
    },
  },
  /** (2.15.5) The Q lunge (sim/lunge.js): played the first time a melee hero's Q lunges in. */
  lunge: {
    name: 'Q lunges in',
    about: 'A melee Q pressed at an enemy a few metres out of reach lunges you in, and the Q goes off where you land.',
    steps: () => [
      { title: 'You lunged', text: 'Your Q was pressed at an enemy just out of reach, so you lunged in and struck. It works up to about 4 m past your Q\'s reach, never through walls. Press Q at the next enemy and keep moving through a pack.', next: true },
    ],
  },
  /** (2.15.2) Skill pairs (sim/pairs.js): played the first time a pair's first skill marks an enemy. */
  pairs: {
    name: 'Skill pairs',
    about: 'Each subclass has two skills that work together: one marks, the other does something new to what is marked.',
    steps: ({ world }) => {
      const w = world && world(), P = w && PAIRS[w.player.spec];
      const key = (slot) => (w && w.kit[slot] ? `${w.kit[slot].name} (${kbd(slotKey(slot) || slot.toUpperCase())})` : slot);
      return P ? [
        { title: `${P.mark}`, text: `${key(P.from[0])} just marked an enemy: the ring round it in your colour lasts 6 seconds.`, next: true },
        { title: P.name, text: `Hit a marked enemy with ${key(P.to[0])}: ${P.text}`, next: true },
      ] : [{ title: 'Skill pairs', text: 'Each subclass has two skills that work together. A ring round an enemy means it is marked.', next: true }];
    },
  },
  /** (2.15.2) The kill streak and its EXP orbs: played the first time an orb falls. */
  combo: {
    name: 'Combo and EXP orbs',
    about: 'Keep killing without a long pause and every 50th kill drops an EXP orb.',
    steps: () => [
      { target: '#combo-count', title: 'Your combo', text: 'Each kill within 10 seconds of the last adds to your combo. The bar fills toward the next 50.', next: true },
      { title: 'EXP orbs', text: 'Every 50th kill drops an EXP orb: blue at first, then violet from 300, red from 800 and gold from 2000, each worth more. Walk over it within 25 seconds to collect it. Your combo waits while you read this.', next: true },
    ],
  },
  /** (2.15.0) Drink for me: off by default; the first time health runs low, this offers it. Ko Ko: "drink for me can be off by default, with a tutorial to on". */
  autopot: {
    name: 'Drink for me',
    about: 'Potions that drink themselves when health or mana runs low.',
    steps: ({ settings }) => [
      { target: () => document.querySelector('#skillbar .potion:not(.mana), .slot.potion:not(.mana)'), title: 'Your potions', text: `Health was low just now. Your potions sit here: ${kbd('1')} for health, ${kbd('2')} for mana.`, next: true },
      { target: () => document.querySelector('#skillbar .potion:not(.mana), .slot.potion:not(.mana)'), title: 'Drink for me', text: () => (settings && settings().autoPot ? 'On. A potion is drunk for you under 40% health or 25% mana. The box at the top of the Use tab in your Inventory turns it off again.' : 'Turn on <b>Drink for me</b> and a potion is drunk for you under 40% health or 25% mana. You can change it any time at the top of the Use tab in your Inventory.<div class="tu-act"><button type="button" class="primary" data-autopot="on">Turn it on</button><button type="button" data-autopot="off">Not now</button></div>'), until: () => !!(settings && settings().autoPotAsked) },
    ],
  },
  cubes: {
    about: 'Cubes give gear Potential: bonus lines you can roll again.',
    where: 'Inventory → Potential', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Cubes and Potential',
    steps: () => [
      { target: '#potentials .pt-cubes', title: 'Choose a cube', text: 'Cubes give eligible gear Potential and roll its bonus lines. Each cube shows the highest grade it can reach.', next: true, quitIf: () => !onScreen('#potentials') },
      { target: '#potentials .pt-rows', title: 'Choose a piece', text: 'Rare or better gear can have Potential. Each roll changes its lines and uses a cube; check the cost before rolling.', next: true, quitIf: () => !onScreen('#potentials') },
      { target: '#potentials .pt-have', title: 'Keep a line', text: 'A Starseal can keep one selected line through the next roll. You can leave without rolling.', next: true, quitIf: () => !onScreen('#potentials') },
    ],
  },
  flames: {
    about: 'Flames: the coloured bonus stats on gear, and how to roll them.',
    where: "Inventory → a piece's flames", // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Flames',
    steps: () => [
      { target: '#inventory .fl-panel .fl-lines', title: 'Bonus stats', text: 'Flames are the coloured bonus stats on this piece of gear.', next: true, quitIf: () => !onScreen('#inventory .fl-panel') },
      { target: '#inventory .fl-panel .fl-btns', title: 'Roll together', text: 'Recasting Sand or Starfire rolls all its flame bonuses together. Check the cost and the piece before choosing; you can leave without rolling.', next: true, quitIf: () => !onScreen('#inventory .fl-panel') },
    ],
  },
  links: {
    about: 'Link Skills lent by your other heroes.',
    where: 'Skills (L) → Link Skills', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Link Skills',
    steps: () => [
      { target: '#links-pop .ln-slots', title: 'Links from other heroes', text: 'Other heroes lend their subclass Link Skills once they reach the needed levels. This shows how many slots you use.', next: true, quitIf: () => !onScreen('#links-pop') },
      { target: '#links-pop .ln-rows', title: 'Choose links', text: 'Use Link to equip an available skill, or Remove to free its slot. Unavailable links show what level unlocks them.', next: true, quitIf: () => !onScreen('#links-pop') },
    ],
  },
  sigils: {
    about: 'Sigils: Resonance for the Depths and Caelum.',
    where: 'Skills (L) → Stats → Sigils', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Sigils',
    steps: () => [
      { target: '#ap-panel .sg-win .st-top', title: 'Resonance', text: 'Sigils give Resonance for the Depths and Caelum, and a little of your main stat.', next: true, quitIf: () => !onScreen('#ap-panel .sg-win') },
      { target: '#ap-panel .sg-rows', title: 'Grow a sigil', text: 'Each sigil has a daily mission in its area. Its row shows today’s progress and its level.', next: true, quitIf: () => !onScreen('#ap-panel .sg-win') },
    ],
  },
  hyper: {
    about: 'Hyper Stats, from level 101.',
    where: 'Skills (L) → Stats → Hyper Stats', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Hyper Stats',
    steps: () => [
      { target: '#hyper-pop .hy-pts', title: 'Your points', text: 'Levels past 100 give Hyper Stat points. Your available points are shown here.', next: true, quitIf: () => !onScreen('#hyper-pop') },
      { target: '#hyper-pop .hy-rows', title: 'Choose a stat', text: 'Each row shows a stat and the cost of its next level. Choose where to spend your points.', next: true, quitIf: () => !onScreen('#hyper-pop') },
      { target: '#hyper-pop .hy-foot', title: 'Change your choices', text: 'Reset returns your points. The button shows whether it costs an Unwishing Glass or gold.', next: true, quitIf: () => !onScreen('#hyper-pop') },
    ],
  },
  /** The blacksmith (the anvil): taught by the smith's first quest. */
  anvil: {
    about: 'The anvil: +1 at a time on the gear you wear.',
    name: 'The anvil',
    steps: ({ world }) => {
      const p = () => world().player;
      const w0 = p().equipped.weapon, plus0 = (w0 && w0.plus) || 0;
      return [
        // (2.5.2) the anvil is its own window now (its own station by the forge, or Bram's "Use the anvil")
        { target: () => document.querySelector('#talk [data-open-anvil]') || document.querySelector('#anvil .av-card'), title: 'The anvil', text: 'Gear you wear can go on the anvil. Each pass adds a <b>+1</b> to the piece, and every +1 makes all of its stats stronger. Open it here (it also stands by the forge).', click: true, until: () => !!document.querySelector('#anvil:not(.hidden) .av-card'), lost: { target: () => document.querySelector('#talk [data-open-anvil]'), text: 'The anvil stands by the forge in Haven (the guide line leads there): <b>right-click</b> it, or talk to the smith and press <b>Use the anvil</b>.' } },
        { target: () => document.querySelector('#anvil [data-up="weapon"]') || document.querySelector('#anvil .av-go'), title: 'Your first pass', text: 'Your weapon is chosen. Click <b>Upgrade</b>: it costs a little scrap and gold, and the quest gave you enough for this one.', click: true, until: () => { const w = p().equipped.weapon; return !!w && (w.plus || 0) > plus0; }, lost: { target: () => document.querySelector('#talk [data-open-anvil]'), text: 'The anvil stands by the forge in Haven (the guide line leads there): <b>right-click</b> it, or talk to the smith and press <b>Use the anvil</b>.' } },
        { target: () => document.querySelector('#anvil [data-cap="weapon"]') || document.querySelector('#anvil .av-pips'), title: 'How far it can go', text: `Every piece has a limit, shown as <b>+now / limit</b> and the row of marks. Low-level gear stops early; gear for higher levels goes further, up to +${MAX_PLUS}. Gear dropped by ordinary monsters stops a little sooner than a boss's, a quest's or crafted.`, next: true },
        { target: () => document.querySelector('#anvil .av-card'), title: 'Scrap and gold', text: 'Each pass costs more than the last, and lower-level gear costs much less. Scrap comes from scrapping gear you no longer need (the Inventory\'s <b>Scrap</b> button). Past +10, a pass can fail, and now and then break the piece: the odds are shown before you try.', next: true },
        // (2.24.1) the amber arrow: a new level's piece starts at +0, and that is the one to work on
        { target: () => document.querySelector('#anvil .av-card'), title: 'A new level of gear starts at +0', text: 'A piece of a higher level is the stronger one once it has been worked as far as the piece you wear, but it comes to you at <b>+0</b>. In your bag such a piece shows an <b style="color:var(--gold)">amber arrow</b>: wear it, then work it here. The Scrap button leaves it alone.', next: true },
      ];
    },
  },
  /** The Wishkin's stances: taught when the Wishkin first comes to you. */
  kin: {
    about: 'Your Wishkin and its stances.',
    name: 'Your Wishkin',
    steps: ({ world, keys }) => {
      const p = () => world().player;
      const start = (p().kin && p().kin.stance) || null; // (null: resting)
      const list = STANCE_IDS.map((id) => `<li><b style="color:${STANCES[id].css}">${STANCES[id].name}</b>: ${STANCES[id].text}</li>`).join('');
      void keys;
      return [
        { target: '#kin-chip', title: 'Your Wishkin fights with you', text: `It follows you everywhere and takes one stance at a time, shown here:<ul class="tu-list">${list}</ul>Resting, it does nothing and keeps out of the way.`, next: true },
        { target: '#kin-chip', title: 'Change its stance', text: `Press ${kbd('U')}, or click here, to change its stance. Try it now.`, click: true, until: () => ((p().kin && p().kin.stance) || null) !== start },
        { target: '#kin-chip', title: 'It grows with you', text: 'It gains levels as you fight together, with a choice in each stance at levels 5, 10, 15 and 20. Its gear and its choices are in the Inventory, on the <b>Wishkin</b> tab.', next: true },
      ];
    },
  },
  /**
   * (15 Dec) Job advancement. Ko Ko: "job advancement is confusing, and not well explained or guided (should at least
   * guide the first time)". The first time one is waiting (a level-up to it, or the first talk with your instructor):
   * what it is, back to Haven if you are out, walked to your instructor, and what their window says.
   */
  jobadv: {
    about: 'Job advancement: where to go, and the trial.',
    name: 'Job advancement',
    steps: ({ world, send, talking, walkTalk }) => {
      const w = () => world(), p = () => w().player;
      const id = Object.keys(NPCS).find((k) => NPCS[k].masterCls === w().cls);
      const M = id && NPCS[id];
      const who = M ? `${M.name}, your ${M.role ? M.role.toLowerCase() : 'instructor'}` : 'your instructor';
      const atMaster = () => talking() === id;
      const inTown = () => w().map && w().map.id === 'town';
      // (2.6.3) the job's state when it began: a trial taken (or the job taken) while a step still waits moves it on, so
      // it never sends you back to the instructor for a trial you already have
      const jobKey = () => { const P = p(); return JSON.stringify([!!P.job1, P.spec || '', !!P.job2, !!P.job3, Object.keys(P.quests || {}).filter((q) => /^job\d_/.test(q)).map((q) => q + ':' + P.quests[q].s)]); };
      const k0 = jobKey();
      const moved = () => jobKey() !== k0;
      const steps = [
        // (16 Dec) Ko Ko: "the darkened part of the screen should not include the focus area": opened from the instructor's
        // window, the tracker sits under that window's own dark backdrop (no highlight can lift it), so the card stands alone
        { target: () => (talking() ? null : document.querySelector('#quest-track .qt-job, #quest-track')), title: 'A job advancement', text: `At certain levels your class grows: <b>new skills</b> (and a skill page of their own), more skill points, and a stronger you. Each advancement is given by ${who}, in Haven, after a short <b>trial</b>.`, next: true },
      ];
      if (!atMaster()) {
        if (!inTown()) steps.push({ target: null, title: 'Back to Haven', text: `Go back to Haven: follow the <b>glowing arrows</b> to a blue portal, or open the map (${kbd('M')}) and travel to Haven by the Waygate. This guide waits for you there.`, until: () => inTown() || moved() });
        // (2.12.2) Ko Ko: "auto pathing should also auto open dialog rather than left in the dark": the walk ends in the
        // conversation, as a right-click on them does
        steps.push({ target: null, title: `To ${M ? M.name : 'your instructor'}`, text: `You walk to ${who}, by the well: the conversation opens when you get there.`, until: () => atMaster() || moved(), before: () => {
          if (walkTalk && M) { walkTalk(id); return; }
          const o = M && (w().obstacles || []).find((x) => x.kind === 'npc' && x.id === id);
          if (!o) return;
          const me = p(), d = Math.hypot(me.x - o.x, me.z - o.z) || 1;
          send({ type: 'move', x: o.x + ((me.x - o.x) / d) * 1.6, z: o.z + ((me.z - o.z) / d) * 1.6 });
        } });
      }
      // (2.6.3) the card and its button lit together (the button sat in the dark), and the step ends when you press it:
      // then where the trial is (the tracker, and the arrows), or, the trial passed, what came with it
      const name = M ? M.name : 'your instructor';
      steps.push({ target: () => (document.querySelector('#talk .job-card') ? document.getElementById('talk-quests') : null), title: 'What it brings, and the trial', skipIf: moved, text: 'This card says what the advancement brings and what its trial is. Press its button: <b>Take the test</b> (or, the trial passed, take the job). Fail a trial, and you can simply try again.', until: () => jobKey() !== k0, lost: { target: null, text: `Talk to ${name} again: walk up and ${kbd('Right-click')} them.` } });
      steps.push({ target: () => (talking() ? null : document.querySelector('#quest-track')), title: 'Your next step', text: () => { const P = p(), q = Object.keys(P.quests || {}).find((x) => /^job\d_/.test(x) && P.quests[x].s === 'active'); return q ? `The trial is in your tracker, and the <b>glowing arrows</b> lead to it. When it is done, the arrows bring you back to ${name}.` : `Done: your new skills are on your bar. Their levels are bought with skill points in the <b>Skills</b> window (${kbd('L')}), on its Skills page.`; }, next: true });
      return steps;
    },
  },
  /**
   * (2.53.0) The Wishkeep. Started by Elder Wren's "A Fire on the Hill" (level 35) and played once the hero stands in the keep: its people, a first order (done
   * while you watch), the Hearth, a hero, and that the rest goes on without you.
   */
  keep: {
    about: 'The Wishkeep: orders, its heroes, and what it makes while you are away.',
    name: 'The Wishkeep',
    steps: ({ world, talking, walkTalk, leave }) => {
      const k = () => world() && world().player && world().player.keep, at = (id) => talking() === id;
      const q = (s) => document.querySelector(s);
      const mira = { target: null, text: 'Talk to <b>Mira</b> again to go on: right-click her.' };
      return [
        { target: null, title: 'The Wishkeep', text: 'This place is yours, for every hero on your account. It works by the clock: its people make things and its heroes hold the wall, <b>whether you are playing or not</b>. Look in when you like.', next: true },
        { target: null, title: 'Mira, the lampwright', text: 'Three of its people have a trade. Start with <b>Mira</b>, who works glass: you walk to her now.', until: () => at('maren'), before: () => { if (!at('maren')) walkTalk('maren'); } },
        { target: () => q('#talk .trade-top'), title: 'What the keep holds', text: '<b>Hearth Iron</b> comes from its mines and <b>Moonleaf</b> from its fields, by the hour. <b>Night-glass</b> comes from holding the Nights.', next: true, lost: mira },
        { target: () => q('#talk [data-recipe="sand"]'), title: 'Leave an order', text: 'Order <b>Recasting Sand</b>. Orders take hours, but the first is a small one: she will do it while you wait.', click: true, until: () => !!(k() && k().ordered > 0), lost: mira },
        { target: () => q('#trade-collect') || q('#talk .order'), title: 'Collect it', text: 'When it is done, collect it here. Every order teaches the trade: new recipes, more orders at once. Glasswork leads to <b>Lucky Stars</b>, <b>Dull Prisms</b> and <b>Wishglass</b>.', click: true, until: () => !!(k() && k().ordered > 0 && !k().crafts.glass.orders.length), lost: mira },
        { target: null, title: 'The Hearth', text: 'Now the <b>Hearth</b>, in the middle of the yard. Everything else is run from there.', until: () => at('keepaltar'), before: () => { if (!at('keepaltar')) { leave(); walkTalk('keepaltar'); } } },
        { target: () => (q('#talk [data-ht="heroes"][aria-pressed="true"]') && q('#talk [data-recruit="warrior"]')) || q('#talk [data-ht="heroes"]'), title: 'Heroes of its own', text: 'The keep has heroes, and they do its fighting. One came with them; two hold a wall. Raise another under <b>Heroes</b>.', skipIf: () => !!(k() && k().troops.length > 1), until: () => !!(k() && k().troops.length > 1), lost: { target: null, text: 'Open the Hearth again to go on: right-click it.' } },
        { target: () => q('#talk [data-ht="night"]'), title: 'The Nights', text: 'Call a Night when you want one: waves come, your heroes hold them, and you call out orders. The first three held each day pay Night-glass, and higher ones pay more. The other halls open as you hold them.', next: true, lost: { target: null, text: 'Open the Hearth again to go on: right-click it.' } },
        { target: null, title: 'And then go', text: 'That is all of it. Build a <b>Mine</b> and the <b>Fields</b> when you can afford them, leave orders, and get back to the road. The Waygate says when something is ready.', next: true },
      ];
    },
  },
  /** Fishing: taught by the angler's quest. */
  /**
   * (2.6.2) Expeditions. Ko Ko: "please make sure the expedition has a proper tutorial just like fishing". Started by
   * Elder Wren's "Out on Expedition" (level 100): the button, the chest, collecting, the stores and the camp.
   */
  expedition: {
    about: 'Expeditions: Seals your heroes bring back, played or not.',
    name: 'Expeditions',
    steps: ({ mode }) => {
      const open = () => !!document.querySelector('#expedition:not(.hidden) .xp-chest');
      return [
        { target: () => document.querySelector('#expedition:not(.hidden) .xp-chest') ? null : document.getElementById('btn-exped'), title: 'Your Expedition', text: 'From level 100 your heroes go out on their own, together, and what they bring back fills a chest, played or not. Open it here: the <b>Expedition</b> button.', click: true, until: () => open() || mode() === 'expedition' },
        { target: () => document.querySelector('#expedition .xp-stats'), title: 'Who is out there', text: 'Every hero on your account of level 60 or more goes out, and the higher their levels, the faster Seals come in (shown an hour). Raise more heroes, or raise these, and it fills faster.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-chest'), title: 'The chest', text: 'Seals pile up in the chest by the clock, even while you are away, until it is full: then it stops filling until you collect. Collect now.', click: true, until: () => /Collected|empty/.test((document.querySelector('#expedition .au-note') || {}).textContent || ''), lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-shop'), title: 'The camp\'s stores', text: 'Spend Seals on what gets you past the wall at 100: <b>EXP vouchers</b>, <b>Immortal Fragments</b> (250 make an Immortal piece), anvil scrap and Wards, cubes. Each has so many a week; more every Monday.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-camp'), title: 'Grow the camp', text: 'Or spend them on the camp itself: each level is 8% faster and holds an hour more. Every 600 Seals ever earned the expedition also pushes on to a new stage, a little faster again. Come back and collect when you can.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
      ];
    },
  },
  /**
   * (2.21.0) The Spirit Realm (sim/spirit.js). Started by Elder Wren's "The Sleeping Blade" (level 30): the button, the
   * depths, what a clear pays, and drawing the blade. Skippable, and remembered, as every guide is.
   */
  spirit: {
    about: 'The Sleeping Blade: five timed halls, and what they pay.',
    name: 'The Spirit Realm',
    steps: () => {
      const open = () => !!document.querySelector('#talk:not(.hidden) .sp-depth');
      return [
        { target: () => (open() ? null : document.getElementById('btn-spirit')), title: 'The Sleeping Blade', text: 'You carry it beside your own weapon from now on. Open it here: the <b>Blade</b> button.', click: true, until: open },
        { target: () => document.getElementById('talk-line'), title: 'Five halls, five minutes', text: 'Drawing it pulls you (and your party) into the Spirit Realm: three halls of packs, the keepers, then its heart. A clock runs the whole time, and you have three lives.', next: true, lost: { target: () => document.getElementById('btn-spirit'), text: 'Open the Blade again to go on.' } },
        { target: () => document.querySelector('#talk .sp-depth'), title: 'Depths', text: 'Each depth has a level of its own, and never gets harder: come back stronger and you will go through it faster. The ones near your level are open to try, and clearing one opens more. The deep ones are best with friends: everyone is paid more for each hero there.', next: true, lost: { target: () => document.getElementById('btn-spirit'), text: 'Open the Blade again to go on.' } },
        { target: () => document.querySelector('#talk .sp-depth button'), title: 'Draw it', text: 'It pays what makes gear better: Recasting Sand, Starfire deeper down, an Anvil Ward the first time a depth falls. Three clears a day at full pay. Draw it when you are out of a fight, in town or on the road.', next: true, lost: { target: () => document.getElementById('btn-spirit'), text: 'Open the Blade again to go on.' } },
      ];
    },
  },
  fishing: {
    about: 'Fishing: casting, hooking, and what fish are worth.',
    name: 'Fishing',
    guard: true, // (2.4.2) while it plays, no enemy attacks you (an "in a tutorial" status, as FFXIV's "viewing cutscene")
    // (2.6.3) Ko Ko: "poor guide currently especially the fishing quest". Taken anywhere but beside the water (or the
    // window closed before the walk), it waited on "To the water" with nothing to show where the water was. Now it says
    // which map the nearest water is on and the guide line leads there (main.js: a tutorial's quest leads the line); on a
    // map with water you are walked to the bank, again on every map you arrive on; and walking off mid-step says how to
    // get back to it.
    // (2.50.1) Ko Ko: "this tutorial is bugged as it does not have a next button and does not start moving the player right away. also with auto attack, they player
    // very easily starts attacking nearby mobs and will be confused why their fishing does not work. better to just do everything until the catching part
    // automatically". It began under Hobb's open window, which held the walk. Now it closes the window, walks you to the bank and casts, and casts again whenever
    // the line comes in, until a fish is on it: hooking it is the one thing left to you. Auto-attack holds all the while (world.js).
    steps: ({ world, send, mode, leave }) => {
      const p = () => world().player;
      const pools = () => { const w = world(); return w.pools ? w.pools() : []; };
      const near = () => pools().some((q) => Math.hypot(q.x - p().x, q.z - p().z) - q.r <= 3.4);
      const caught = () => (p().fish && p().fish.caught ? Object.values(p().fish.caught).reduce((n, c) => n + ((Array.isArray(c) && c[0]) || 0), 0) : 0); // (each kind: [how many, best length])
      const caught0 = caught();
      let sent = 0, asked = 0, began = performance.now();
      /** Three times a second: to the bank, then the cast. Asked again if something came between. */
      const go = () => {
        const w = world(), P = pools(), me = p(), now = performance.now();
        if (mode() !== 'play') { if (now - began > 900) leave(); return; } // (long enough to see it was taken)
        if (!P.length || me.fishing || me.dead || caught() > caught0) return;
        if (near()) { if (now - asked > 1100) { asked = now; send({ type: 'fishGo' }); send({ type: 'fish' }); } return; }
        if (me.moveTarget && now - sent < 6000) return;
        if (now - sent < 1200) return;
        sent = now;
        const q = P.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], d = Math.hypot(me.x - q.x, me.z - q.z) || 1;
        send({ type: 'fishGo' });
        send({ type: 'move', x: q.x + ((me.x - q.x) / d) * (q.r + 1.2), z: q.z + ((me.z - q.z) / d) * (q.r + 1.2), to: 'the water' });
        void w;
      };
      return [
        { target: null, title: 'To the water', text: () => (pools().length ? 'You walk to the pool and cast. Nothing to press yet.' : 'There is no water on this map. Follow the <b>glowing arrows</b> to the nearest pool (the Greenwood Trail has several). At the bank, you cast by yourself.'), until: () => !!p().fishing, each: go },
        { target: () => document.querySelector('#fish-hud:not(:empty)'), title: 'Now you', text: `Watch the float. When a fish bites, a bar appears: ${kbd('Right-click')} or ${kbd('Space')} as the marker crosses the bright part. A bigger fish fights back once or twice more.`, until: () => caught() > caught0, each: go, lost: { target: null, text: () => (p().fishing ? 'Watch the float. It dips when something bites.' : 'It got away. The line goes back in by itself: wait for the next bite.') } },
        { target: null, title: 'Your first catch', text: 'Every fish pays gold. Rarer ones bring more, and the first of each kind is written in your <b>Fishing journal</b> (in the menu) with a small reward. To fish again, right-click any pool.', next: true },
      ];
    },
  },


  // ---- (2.6.3) The first minutes, one lesson at a time. Ko Ko, 17 Dec 2026: "for the first 15 mins of the game, i want
  // there to be no areas for confusion ... we should had part by part tutorial quests for every mechanic, not too close
  // to each other to prevent overwhelming." The opening teaches walking, gear, the parry, the red, a skill and a potion;
  // these come after it, each when it is first needed and never two close together (main.js lessonTick).
  /** Your first quest: taking it, and where your quests and the way to them are shown. */
  quests: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Quests and the guide',
    about: 'Taking a quest, the tracker, the glowing arrows and the Guide (H).',
    steps: ({ world, talking }) => {
      const p = () => world().player;
      const taken = () => Object.keys(p().quests || {}).length;
      const n0 = taken();
      const accept = () => [...document.querySelectorAll('#talk-quests button')].find((b) => /accept/i.test(b.textContent) && !b.disabled) || null;
      return [
        { target: () => (talking() ? accept() : null), title: 'A quest for you', text: `Read what they want, then press <b>Accept</b> (or ${kbd('F')}).`, until: () => taken() > n0, lost: { target: null, text: `Talk to them again to take it: walk up and ${kbd('Right-click')} them. The light over their head marks them.` } },
        { target: () => (talking() ? document.getElementById('btn-talk-close') : null), title: 'Off you go', text: `Close this window: ${kbd('Esc')}.`, until: () => !talking() },
        { target: '#quest-track', title: 'Your quests', text: 'What you are doing now, and what is next, is kept here. Click a quest to follow it.', next: true },
        { target: null, title: 'Follow the arrows', text: 'The <b>glowing arrows</b> on the ground lead to your next step: the first quest in Focus, or one you click there to follow. A soft <b>beam of light</b> stands where they end. Off the screen, an arrow at its edge points the way, with an icon for what waits there.', next: true },
        { target: '#btn-guide', title: 'The Guide', text: `Press ${kbd('H')} for the Guide: what to do next, where to level, and your next job.`, next: true },
        { target: '#btn-help', title: 'Seen it before?', text: `Every tutorial can be played again: ${kbd('?')} Help, then <b>Tutorials</b>.`, next: true },
      ];
    },
  },
  /** Stat points: from level 2, five a level, and Auto Assign. */
  stats: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Stat points',
    about: 'The five stat points every level brings, and Auto Assign.',
    steps: ({ world, mode }) => {
      const p = () => world().player;
      const statsOpen = () => onScreen('#ap-panel .st-auto');
      return [
        { target: () => (mode() === 'talents' ? null : document.getElementById('btn-talents')), title: 'Stat points', text: `Every level gives you <b>5 stat points</b>. Open the <b>Skills</b> window (${kbd('L')}) to place them.`, until: () => mode() === 'talents' },
        { target: () => (statsOpen() ? null : document.querySelector('#talents-views [data-view="char"]')), title: 'Your stats', text: 'Open the <b>Stats</b> page.', until: statsOpen, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        { target: () => document.querySelector('#ap-panel .st-auto'), title: 'Auto Assign', text: 'Press <b>Auto Assign</b>: every point goes where your class needs it. (You can place them one by one too.)', until: () => !(p().ap && p().ap.free > 0), lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}), then Stats.` } },
        { target: null, title: 'Stronger already', text: `That is all there is to it. Come back when the Skills button shows a number, or press Auto Assign each time. ${kbd('Esc')} closes the window.`, next: true },
      ];
    },
  },
  /** Skill points: from the First Job, on the Skills page. */
  skills: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Skill points',
    about: 'Skill points, the Skills page and its Auto Assign.',
    steps: ({ world, mode }) => {
      const w = () => world();
      const pts = () => (w().tree && w().tree() ? w().treePoints() : w().talentPoints());
      const p0 = pts();
      const skillsOpen = () => onScreen('#talents-body .ms-auto, #talents .ms-auto');
      return [
        { target: () => (mode() === 'talents' ? null : document.getElementById('btn-talents')), title: 'Skill points', text: `Your job brings <b>skill points</b>: each one levels a skill up. Open the <b>Skills</b> window (${kbd('L')}).`, until: () => mode() === 'talents' },
        { target: () => (skillsOpen() ? null : document.querySelector('#talents-views [data-view="skills"]')), title: 'Your skills', text: 'The <b>Skills</b> page: a tab for each job, every skill with its level.', until: skillsOpen, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        // (2.15.0) on a tab with no points (a locked 2nd Job, say) Auto Assign cannot be pressed: the tab that has them is lit first
        { target: () => document.querySelector('#talents .sk-row:not(.locked) .sk-plus:not([disabled])') || document.querySelector('#talents .ms-auto:not([disabled])') || (document.querySelector('#talents .sk-tab:not(.shut) .sk-badge') || { closest: () => null }).closest('.sk-tab'), title: 'Level a skill', text: () => (document.querySelector('#talents .sk-row:not(.locked) .sk-plus:not([disabled]), #talents .ms-auto:not([disabled])') || !document.querySelector('#talents .sk-tab:not(.shut) .sk-badge') ? 'Press <b>+</b> to spend a point on a skill, or <b>Auto Assign</b> at the bottom to spend them all where they help most. Point at a skill for what it does and its damage (hold <kbd>Shift</kbd> for the sums).' : 'This tab has no points to spend. Open the lit job tab: its points wait there.'), until: () => pts() < p0, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        { target: null, title: 'More with every level', text: 'Every level brings more points, until each skill of the job is at its top. A new job opens a new tab.', next: true },
      ];
    },
  },
  /** (2.6.3) Better gear in the bag: the Inventory, the ▲, wearing it. */
  gear: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Better gear',
    about: 'Gear that drops: the ▲ on what beats yours, and wearing it.',
    steps: ({ world, mode }) => {
      const p = () => world().player;
      const worn = () => JSON.stringify(Object.values(p().equipped || {}).map((it) => (it ? it.id : 0)));
      const w0 = worn();
      const up = () => { const a = document.querySelector('#bag .arrow'); return a ? a.closest('.cell, button, span') || a : null; };
      const invOpen = () => mode() === 'gear';
      return [
        { target: () => (invOpen() ? null : document.getElementById('btn-gear')), title: 'Something better', text: `Enemies drop gear. The number on the <b>Inventory</b> button counts pieces better than what you wear. Open it (${kbd('Tab')}).`, until: invOpen },
        { target: up, title: 'The ▲', text: 'A <b>▲</b> marks a piece better than the one you wear in its place. Point at it to compare, and <b>click</b> it to wear it.', until: () => worn() !== w0, lost: { target: () => document.getElementById('btn-gear'), text: `Open the Inventory again (${kbd('Tab')}).` } },
        { target: null, title: 'Worn', text: `What you took off went into the bag. Gear you will not use can be <b>scrapped</b> for scrap, which the anvil turns into +1s. ${kbd('Tab')} or ${kbd('Esc')} closes the Inventory.`, next: true },
      ];
    },
  },
  /** (2.6.3) The Tutorials page, the first time it opens. */
  // (2.6.5) the Cash Shop's tour, the first time it opens
  cashshop: {
    name: 'Cash Shop',
    about: 'The Cash Shop: looks, never power.',
    where: 'Cash Shop',
    soft: true,
    steps: () => [
      { target: '#cashshop .cash-intro', title: 'The Cash Shop', text: 'Looks and conveniences, never power: nothing here makes you stronger. Nothing can be bought yet, and what is listed is free for now.', next: true },
      { target: '#cashshop .cash-item[data-cash="appearanceVoucher"]', title: 'Appearance Voucher', text: 'Changes your hero\'s hair, face, body or colours once, and only a confirmed change uses it. <b>Get</b> takes one (one at a time while it is free); then <b>Change my look</b>, or click it in your Use tab.', next: true },
    ],
  },
  // (2.7.0) Q strings (sim/qstring.js) and (2.7.1) the Archer's Tripline and Bank Shot (sim/archerkit.js)
  qstring: {
    name: 'Q strings',
    about: 'Q is three presses in a rhythm, the third a finisher.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'A string of three', text: 'Q is three presses in a rhythm: press it again within 2.5 seconds to go on. The third is a <b>finisher</b>, much harder (the pips on the key turn gold when it is next), and then Q has its full wait. Your dash cuts any step short.', next: true },
    ],
  },
  magekit: { // (2.11.0) sim/magekit.js
    cls: 'mage', // (2.55.0) whose it is: the others find it folded away
    name: 'Threefold Sigil',
    about: "The Mage's triangle of sigils.",
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Threefold Sigil', text: 'You have set your first sigil where you aimed. Aim and press again for the second (a line between them strikes what crosses it), and again for the third: the triangle closes, and everything inside erupts. Draw it round a pack to close it in.', next: true },
    ],
  },
  tripline: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was archerkit)
    cls: 'archer', // (2.55.0) whose it is: the others find it folded away
    name: 'Tripline',
    about: "The Archer's rope.",
    where: 'the skill bar',
    soft: true,
    was: 'archerkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="x"]', title: 'Tripline', text: 'The arrow trails a rope. While it holds, the rope trips any enemy it sweeps through: run round a pack to catch them all. Press it again to snap it back: an enemy on the arrow is yanked to you, an arrow in the ground pulls you to it.', next: true },
    ],
  },
  bankshot: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was archerkit)
    cls: 'archer', // (2.55.0) whose it is: the others find it folded away
    name: 'Bank Shot',
    about: "The arrow that rebounds.",
    where: 'the skill bar',
    soft: true,
    was: 'archerkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Bank Shot', text: 'This arrow rebounds off trees, rocks and walls, a third harder after each. Hold the key to see the path it will take, and find the angle that brings it back through them.', next: true },
    ],
  },
  earthsplitter: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was warriorkit)
    cls: 'warrior', // (2.55.0) whose it is: the others find it folded away
    name: 'Earthsplitter',
    about: "The Warrior's fissure.",
    where: 'the skill bar',
    soft: true,
    was: 'warriorkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="x"]', title: 'Earthsplitter', text: 'The blade goes into the ground (striking what is close) and you walk with it, carving a fissure that snares what it passes. Press it again and the whole fissure erupts: walk it through a pack, or round one.', next: true },
    ],
  },
  flailswing: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was warriorkit)
    cls: 'warrior', // (2.55.0) whose it is: the others find it folded away
    name: 'Flail Swing',
    about: "Seize an enemy and swing it.",
    where: 'the skill bar',
    soft: true,
    was: 'warriorkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Flail Swing', text: 'Seize an enemy and swing it round you: whatever it strikes is knocked away. Press it again to throw it where you aim, through whatever is in its way.', next: true },
    ],
  },
  pickpocket: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was roguekit)
    cls: 'rogue', // (2.55.0) whose it is: the others find it folded away
    name: 'Pickpocket',
    about: "Steal a blow from behind.",
    where: 'the skill bar',
    soft: true,
    was: 'roguekit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="x"]', title: 'Pickpocket', text: 'Slip past an enemy and come up behind it. Do it while it winds up an attack (its aim ring turns gold) and you steal the blow: it comes to nothing, and pressing again throws it at anyone, harder than you could hit.', next: true },
    ],
  },
  shadowswap: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was roguekit)
    cls: 'rogue', // (2.55.0) whose it is: the others find it folded away
    name: 'Shadow Swap',
    about: "Trade places with your dagger.",
    where: 'the skill bar',
    soft: true,
    was: 'roguekit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Shadow Swap', text: 'Throw a dagger. Press again to trade places with it: with an enemy, it ends up where you stood, turned away from you, so your next blow is from behind.', next: true },
    ],
  },
  tutpage: {
    name: 'Tutorials',
    about: 'This page.',
    steps: () => [
      { target: '#tut-pop .tp-list', title: 'Every tutorial', text: 'Each tutorial in the game is here: those you have seen are ticked. <b>Read</b> goes through one wherever you are. <b>Try it</b> takes you to where it is played.', next: true, quitIf: () => !onScreen('#tut-pop .tp-list') },
    ],
  },
};
