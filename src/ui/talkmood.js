// (2.102.0) Whoever you talk to, in their own place and their own mood. Ko Ko, 30 December 2026, of the window people talk in: "overall these type of UI could look much better ... the background and everything could be better,
// with some unique variants depending on emotions". The painting at its head is the person's own (the loading screen's, assets/art/npc_*), or the place you both stand in with their face before it; what they are saying
// decides the light on it, the weather in it, the colour of the page and the ornament in its corners. Looks only: nothing here is asked by the rules.
export const MOODS = ['calm', 'glad', 'sad', 'afraid', 'angry', 'secret', 'playful', 'wonder'];
/** Whose painting it is, and where in it they are (object-position). */
export const PAINTED_FOLK = {
  wren: ['npc_wren', '36% 30%', 1.55], bram: ['npc_bram', '42% 18%', 1.3], odile: ['npc_odile', '36% 14%', 1.45], pip: ['npc_pip', '30% 18%', 1.4], lark: ['npc_lark', '32% 20%', 1.35], tomas: ['npc_tomas', '52% 24%', 1.5], merchant: ['npc_merchant', '38% 22%', 1.35],
  ilse: ['npc_ilse', '26% 24%', 1.35], juni: ['npc_juni', '40% 22%', 1.35], rowan: ['npc_rowan', '40% 22%', 1.35], sorrel: ['npc_sorrel', '40% 22%', 1.35], thessaly: ['npc_thessaly', '40% 22%', 1.35],
  sleepingblade: ['spirit_blade', '50% 22%', 1], // (2.104.1) not a person: the sword itself
};
/** Said by hand, where the words alone would mislead: a quest's offer (`o`) and what is said when it is done (`d`). */
const SAID = {
  road: { o: 'secret', d: 'sad' }, husks: { o: 'calm', d: 'sad' }, stones: { o: 'sad', d: 'sad' }, calling: { o: 'playful', d: 'glad' }, path: { o: 'glad', d: 'glad' }, gate: { o: 'sad', d: 'sad' }, warden: { o: 'sad', d: 'sad' }, pass: { o: 'sad', d: 'secret' },
  gardener: { o: 'sad', d: 'sad' }, stair: { o: 'secret', d: 'wonder' }, unmade: { o: 'sad', d: 'sad' }, w: { o: 'sad', d: 'sad' }, sand: { o: 'afraid', d: 'sad' }, survey: { o: 'secret', d: 'sad' }, court: { o: 'sad', d: 'wonder' }, starwell: { o: 'afraid', d: 'sad' },
  deep1: { o: 'afraid', d: 'angry' }, deep2: { o: 'afraid', d: 'sad' }, deep3: { o: 'secret', d: 'afraid' }, deep4: { o: 'secret', d: 'glad' }, deep5: { o: 'sad', d: 'wonder' }, deep6q: { o: 'afraid', d: 'glad' }, lives: { o: 'wonder', d: 'wonder' }, sky1: { o: 'angry', d: 'calm' },
  sky2: { o: 'afraid', d: 'glad' }, sky3: { o: 'afraid', d: 'sad' }, sky4: { o: 'angry', d: 'wonder' }, crack: { o: 'wonder', d: 'glad' }, breath: { o: 'afraid', d: 'secret' }, unwish: { o: 'sad', d: 'glad' },
  job1_warrior: { o: 'wonder', d: 'glad' }, job1_archer: { o: 'wonder', d: 'glad' }, job1_rogue: { o: 'secret', d: 'playful' }, job1_mage: { o: 'wonder', d: 'glad' }, tobin: { o: 'sad', d: 'sad' }, scarf2: { d: 'sad' }, th_hives: { o: 'playful' }, vm_hounds: { d: 'glad' }, lr_caps: { o: 'afraid' },
};
// What gives each away, and how much
const TELLS = {
  glad: [/\b(thank you|thanks|wonderful|lovely|brilliant|well done|so glad|i'm glad|i'm so|proud|perfect|delighted|happy|happier|cheerful|you did it|you're home|good for you|beautiful|best (day|thing))\b/g, 1.1, /!/g, 0.25],
  sad: [/\b(sorry|died|dead|death|buried|grave|lost|gone|cry|cried|crying|tears|never came|miss(ed)? (him|her|them)|nineteen years|used to|couldn't (save|stop|help)|my (brother|sister|son|daughter|wife|husband|mother|father)|alone|goodbye|forgive|funeral|orphan)\b/g, 1],
  afraid: [/\b(afraid(?! (this|these|that))|scared|frightened|careful|danger(ous)?|don't go|something('s| is) (down|out|under|in) there|swallow|monster|run away|screams?|dark(ness)?|hide|hiding|warn|teeth|breathing|it's coming|be quick|poison(ed)?|cursed?)\b/g, 1],
  angry: [/\b(how dare|thieves|thief|stole|stolen|robbed|bandits?|furious|angry|hate|liar|lied|coward|filthy|idiots?|damned?|enough of|pay for (it|this)|revenge|traitor|murder(ed)?)\b/g, 1.15],
  secret: [/\b(secret|whisper|quietly|don't tell|nobody knows|between (us|you and me)|promise me|keep your voice|hidden|forgotten|sealed|strange|odd(ly)?|letter|notes?|who told you|i shouldn't|listen(ing)?)\b/g, 0.9],
  playful: [/\b(ham|sock|socks|goose|geese|frog|cheese|cake|soup|smells?|joke|joking|silly|ridiculous|bet you|laugh(ed|ing)?|stuck|biscuits?|goats?|chickens?|apparently|honestly|opinions about|wig|trousers|bucket)\b/g, 1],
  wonder: [/\b(star|stars|starlight|sky|light|glow(s|ing)?|dream(s|ed|ing)?|wish(es|ed)?|sing(s|ing)?|ancient|legend|magic|never seen|can't believe|remember(ed)?|first time)\b/g, 0.6],
};
/** The mood of some words. Nothing much in them: calm. */
export function moodOf(text) {
  const t = String(text || '').toLowerCase(); if (!t) return 'calm'; const long = Math.max(1, t.length / 260); let best = 'calm', top = 0.95;
  for (const m of MOODS) { const T = TELLS[m]; if (!T) continue; let n = 0; for (let i = 0; i < T.length; i += 2) n += (t.match(T[i]) || []).length * T[i + 1]; n /= Math.sqrt(long); if (n > top) { top = n; best = m; } }
  return best;
}
/** The mood of a quest's words: as said by hand, or found in them. */
export const questMood = (id, q, done) => (SAID[id] && SAID[id][done ? 'd' : 'o']) || moodOf(q ? (done ? q.done : q.offer) : '');
/**
 * Pure: what the window shows. `who`: whom you talk to; `line`: what they say; `quests`: [{ id, q, state }] in the order they stand; `place`: the painting of the map you are on.
 * The first quest with something to say decides (a reward waiting, or one offered); then the greeting itself.
 */
export function talkLook({ who, line, quests = [], place = null, face = false }) {
  const own = PAINTED_FOLK[who] || null, say = quests.find((o) => o.state === 'ready') || quests.find((o) => !o.state && o.q.cat === 'main') || quests.find((o) => !o.state), mood = say ? questMood(say.id, say.q, say.state === 'ready') : moodOf(line);
  return { mood, art: own ? own[0] : place, at: own ? own[1] : '50% 42%', zoom: own ? own[2] : 1, own: !!own, bust: !own && face };
}
/** The window dressed. */
export function dressTalk(root, L) {
  if (!root) return; if (root.dataset.mood !== L.mood) root.dataset.mood = L.mood; root.classList.toggle('tk-own', L.own); root.classList.toggle('tk-bust', !!L.bust); root.classList.toggle('tk-bare', !L.art);
  const im = root.querySelector('.tk-paint'), src = L.art ? `art/${L.art}.webp` : ''; if (im && im.getAttribute('src') !== src) { if (src) im.src = src; else im.removeAttribute('src'); im.onerror = () => { root.classList.add('tk-bare'); im.removeAttribute('src'); }; }
  if (im) { im.style.objectPosition = L.at; im.style.transformOrigin = L.at; im.style.setProperty('--z', L.zoom); }
}
