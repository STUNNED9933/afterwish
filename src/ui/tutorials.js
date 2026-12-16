// (2.4) What each guided tutorial shows (ui/tutor.js plays them). Ko Ko, 15 Dec 2026: "Every system in the game should
// have a quest to guide players through", on screen, with what to click lit up. Each is started by the quest that
// brings its system (main.js teach), whoever gives that quest: Haven's people now, each subclass's own hometown's
// later, so nothing here names a person or a place.
//
// A step's target is found on screen when it is there (a window still to open: the card waits in the middle).
import { STANCES, STANCE_IDS } from '../sim/kin.js';
import { MAX_PLUS } from '../sim/items.js';
import { NPCS } from '../sim/story.js';

const kbd = (k) => `<kbd>${k}</kbd>`;

export const TUTORIALS = {
  cubes: {
    name: 'Cubes and Potential',
    steps: () => [
      { target: '#potentials .pt-cubes', title: 'Choose a cube', text: 'Cubes give eligible gear Potential and roll its bonus lines. Each cube shows the highest grade it can reach.', next: true },
      { target: '#potentials .pt-rows', title: 'Choose a piece', text: 'Rare or better gear can have Potential. Each roll changes its lines and uses a cube; check the cost before rolling.', next: true },
      { target: '#potentials .pt-have', title: 'Keep a line', text: 'A Starseal can keep one selected line through the next roll. You can leave without rolling.', next: true },
    ],
  },
  flames: {
    name: 'Flames',
    steps: () => [
      { target: '#inventory .fl-panel .fl-lines', title: 'Bonus stats', text: 'Flames are the coloured bonus stats on this piece of gear.', next: true },
      { target: '#inventory .fl-panel .fl-btns', title: 'Roll together', text: 'Recasting Sand or Starfire rolls all its flame bonuses together. Check the cost and the piece before choosing; you can leave without rolling.', next: true },
    ],
  },
  links: {
    name: 'Link Skills',
    steps: () => [
      { target: '#links-pop .ln-slots', title: 'Links from other heroes', text: 'Other heroes lend their subclass Link Skills once they reach the needed levels. This shows how many slots you use.', next: true },
      { target: '#links-pop .ln-rows', title: 'Choose links', text: 'Use Link to equip an available skill, or Remove to free its slot. Unavailable links show what level unlocks them.', next: true },
    ],
  },
  sigils: {
    name: 'Sigils',
    steps: () => [
      { target: '#ap-panel .sg-win .st-top', title: 'Resonance', text: 'Sigils give Resonance for the Depths and Caelum, and a little of your main stat.', next: true },
      { target: '#ap-panel .sg-rows', title: 'Grow a sigil', text: 'Each sigil has a daily mission in its area. Its row shows today’s progress and its level.', next: true },
    ],
  },
  hyper: {
    name: 'Hyper Stats',
    steps: () => [
      { target: '#hyper-pop .hy-pts', title: 'Your points', text: 'Levels past 100 give Hyper Stat points. Your available points are shown here.', next: true },
      { target: '#hyper-pop .hy-rows', title: 'Choose a stat', text: 'Each row shows a stat and the cost of its next level. Choose where to spend your points.', next: true },
      { target: '#hyper-pop .hy-foot', title: 'Change your choices', text: 'Reset returns your points. The button shows whether it costs an Unwishing Glass or gold.', next: true },
    ],
  },
  /** The blacksmith (the anvil): taught by the smith's first quest. */
  anvil: {
    name: 'The anvil',
    steps: ({ world }) => {
      const p = () => world().player;
      const w0 = p().equipped.weapon, plus0 = (w0 && w0.plus) || 0;
      return [
        // (2.5.2) the anvil is its own window now (its own station by the forge, or Bram's "Use the anvil")
        { target: () => document.querySelector('#talk [data-open-anvil]') || document.querySelector('#anvil .av-card'), title: 'The anvil', text: 'Gear you wear can go on the anvil. Each pass adds a <b>+1</b> to the piece, and every +1 makes all of its stats stronger. Open it here (it also stands by the forge).', click: true, until: () => !!document.querySelector('#anvil:not(.hidden) .av-card') },
        { target: () => document.querySelector('#anvil [data-up="weapon"]') || document.querySelector('#anvil .av-go'), title: 'Your first pass', text: 'Your weapon is chosen. Click <b>Upgrade</b>: it costs a little scrap and gold, and the quest gave you enough for this one.', click: true, until: () => { const w = p().equipped.weapon; return !!w && (w.plus || 0) > plus0; } },
        { target: () => document.querySelector('#anvil [data-cap="weapon"]') || document.querySelector('#anvil .av-pips'), title: 'How far it can go', text: `Every piece has a limit, shown as <b>+now / limit</b> and the row of marks. Low-level gear stops early; gear for higher levels goes further, up to +${MAX_PLUS}. Gear dropped by ordinary monsters stops a little sooner than a boss's, a quest's or crafted.`, next: true },
        { target: () => document.querySelector('#anvil .av-card'), title: 'Scrap and gold', text: 'Each pass costs more than the last, and lower-level gear costs much less. Scrap comes from scrapping gear you no longer need (the Inventory\'s <b>Scrap</b> button). Past +10, a pass can fail, and now and then break the piece: the odds are shown before you try.', next: true },
      ];
    },
  },
  /** The Wishkin's stances: taught when the Wishkin first comes to you. */
  kin: {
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
    name: 'Job advancement',
    steps: ({ world, send, talking }) => {
      const w = () => world(), p = () => w().player;
      const id = Object.keys(NPCS).find((k) => NPCS[k].masterCls === w().cls);
      const M = id && NPCS[id];
      const who = M ? `${M.name}, your ${M.role ? M.role.toLowerCase() : 'instructor'}` : 'your instructor';
      const atMaster = () => talking() === id;
      const inTown = () => w().map && w().map.id === 'town';
      const steps = [
        // (16 Dec) Ko Ko: "the darkened part of the screen should not include the focus area": opened from the instructor's
        // window, the tracker sits under that window's own dark backdrop (no highlight can lift it), so the card stands alone
        { target: () => (talking() ? null : document.querySelector('#quest-track .qt-job, #quest-track')), title: 'A job advancement', text: `At certain levels your class grows, as a job does in MapleStory: <b>new skills</b> (and a skill page of their own), more skill points, and a stronger you. Each advancement is given by ${who}, in Haven, after a short <b>trial</b>.`, next: true },
      ];
      if (!atMaster()) {
        if (!inTown()) steps.push({ target: null, title: 'Back to Haven', text: `Go back to Haven: stand in a blue portal, or open the map (${kbd('M')}) and travel to Haven by the Waygate. This guide waits for you there.`, until: inTown });
        steps.push({ target: null, title: `To ${M ? M.name : 'your instructor'}`, text: `You walk to ${who}, by the well. ${kbd('Right-click')} them to talk.`, until: atMaster, before: () => {
          const o = M && (w().obstacles || []).find((x) => x.kind === 'npc' && x.id === id);
          if (!o) return;
          const me = p(), d = Math.hypot(me.x - o.x, me.z - o.z) || 1;
          send({ type: 'move', x: o.x + ((me.x - o.x) / d) * 1.6, z: o.z + ((me.z - o.z) / d) * 1.6 });
        } });
      }
      steps.push({ target: () => document.querySelector('#talk .job-card'), title: 'What it brings, and the trial', text: 'This card says what the advancement brings and what its trial is. Press its button to take the trial. Pass it, and you advance; fail, and you can simply try again. The tracker on the right keeps your next step.', next: true });
      return steps;
    },
  },
  /** Fishing: taught by the angler's quest. */
  /**
   * (2.6.2) Expeditions. Ko Ko: "please make sure the expedition has a proper tutorial just like fishing". Started by
   * Elder Wren's "Out on Expedition" (level 100): the button, the chest, collecting, the stores and the camp.
   */
  expedition: {
    name: 'Expeditions',
    steps: ({ mode }) => {
      const open = () => !!document.querySelector('#expedition:not(.hidden) .xp-chest');
      return [
        { target: () => document.querySelector('#expedition:not(.hidden) .xp-chest') ? null : document.getElementById('btn-exped'), title: 'Your Expedition', text: 'From level 100 your heroes go out on their own, together, and what they bring back fills a chest, played or not. Open it here: the <b>Expedition</b> button.', click: true, until: () => open() || mode() === 'expedition' },
        { target: () => document.querySelector('#expedition .xp-stats'), title: 'Who is out there', text: 'Every hero on your account of level 60 or more goes out, and the higher their levels, the faster Seals come in (shown an hour). Raise more heroes, or raise these, and it fills faster.', next: true },
        { target: () => document.querySelector('#expedition .xp-chest'), title: 'The chest', text: 'Seals pile up in the chest by the clock, even while you are away, until it is full: then it stops filling until you collect. Collect now.', click: true, until: () => /Collected|empty/.test((document.querySelector('#expedition .au-note') || {}).textContent || '') },
        { target: () => document.querySelector('#expedition .xp-shop'), title: 'The camp\'s stores', text: 'Spend Seals on what gets you past the wall at 100: <b>EXP vouchers</b>, <b>Immortal Fragments</b> (250 make an Immortal piece), anvil scrap and Wards, cubes. Each has so many a week; more every Monday.', next: true },
        { target: () => document.querySelector('#expedition .xp-camp'), title: 'Grow the camp', text: 'Or spend them on the camp itself: each level is 8% faster and holds an hour more. Every 600 Seals ever earned the expedition also pushes on to a new stage, a little faster again. Come back and collect when you can.', next: true },
      ];
    },
  },
  fishing: {
    name: 'Fishing',
    guard: true, // (2.4.2) while it plays, no enemy attacks you (an "in a tutorial" status, as FFXIV's "viewing cutscene")
    steps: ({ world, send }) => {
      const p = () => world().player;
      const near = () => { const w = world(); const P = w.pools ? w.pools() : []; return P.some((q) => Math.hypot(q.x - p().x, q.z - p().z) - q.r <= 3.4); };
      const caught = () => (p().fish && p().fish.caught ? Object.values(p().fish.caught).reduce((n, c) => n + ((Array.isArray(c) && c[0]) || 0), 0) : 0); // (each kind: [how many, best length])
      const caught0 = caught();
      return [
        // (2.4.2) Ko Ko: "they should auto path to the pond to start fishing": you are walked to the nearest pool's bank
        { target: null, title: 'To the water', text: 'You walk to the pool. No enemy will bother you while this tutorial plays. When you are close enough, the prompt at the bottom says <b>Fish here</b>.', until: near, before: () => { const w = world(), P = w.pools ? w.pools() : [], me = p(); const q = P.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (!q) return; const d = Math.hypot(me.x - q.x, me.z - q.z) || 1; send({ type: 'move', x: q.x + ((me.x - q.x) / d) * (q.r + 1.2), z: q.z + ((me.z - q.z) / d) * (q.r + 1.2) }); } },
        { target: '#prompt', title: 'Cast', text: `${kbd('Right-click')} the water (or press the interact key) to cast your line. You can't cast in the middle of a fight.`, until: () => !!p().fishing },
        { target: () => document.querySelector('#fish-hud:not(:empty)'), title: 'Wait, then hook it', text: 'Watch the float. When a fish bites, a bar appears: right-click as the marker crosses the bright part. A bigger fish fights back once or twice more. Walk away to bring the line in.', until: () => caught() > caught0 },
        { target: null, title: 'Your first catch', text: 'Every fish pays gold. Rarer ones bring more, and the first of each kind is written in your <b>Fishing journal</b> (in the menu) with a small reward. There are pools on many roads.', next: true },
      ];
    },
  },
};
