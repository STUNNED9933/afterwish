// (2.121.0) A night on the watch: one reason to come back tomorrow. Ko Ko, 1 January 2027, of six things to work on: "you can work on all 6", the last of them "One reason to come back tomorrow". The battles beside the locals (sim/battles.js)
// were the best thing in the game and each was over for good once it was won, though the story says it itself: "Every evening for nineteen years they have come down this road, and every evening the watch has sent them home." So every evening they do.
// By Haven's gate hangs the watch's board: where they stand tonight (one of the battles you have won), and what is different about it. At your own level, alone or with your party, four minutes or so, no scene before it.
// The first night held each day pays: EXP, gold, Wish Tokens (looks only). Nights are counted and never lost: nobody is punished for a day away. And Ned, who began in his father's old coat, is given better armour as they add up.
import { BATTLES } from './battles.js';
import { dayOf } from './bosshall.js';
/** What is different tonight, in words; the numbers are in sim/battles.js NIGHT_K. */
export const NIGHTS = [
  { id: 'many', name: 'So many of them', say: 'Half as many again tonight, and none of them as tough.' },
  { id: 'heavy', name: 'The heavy company', say: 'Fewer tonight, and every one of them takes some bringing down.' },
  { id: 'quick', name: 'In a hurry', say: 'They are coming down that road a good deal faster than they ought to.' },
  { id: 'proud', name: 'The watch at its best', say: 'Everybody slept well. They strike twice as hard tonight, and they know it.' },
  { id: 'plain', name: 'An ordinary night', say: 'Nothing out of the ordinary. Captain Oda does not trust it.' },
];
export const NIGHT = { exp: 0.3, gold: 40, tokens: 8, marks: [3, 7, 14, 30, 60, 100], ned: [3, 10, 25] };
/** The battles this hero has won, in order. */
export const wonBattles = (p) => Object.keys(BATTLES).filter((id) => { const st = p && p.quests && p.quests[BATTLES[id].quest]; return !!st && st.s === 'done'; });
/** Tonight's, for a hero who has won `won`: the same for everybody who has won the same ones, and never the same night twice running. */
export function tonight(won, day) { if (!won.length) return null; const t = NIGHTS[(day * 2 + Math.floor(day / 5)) % NIGHTS.length]; return { id: won[day % won.length], night: t.id, name: t.name, say: t.say }; }
export const nightOf = (id) => NIGHTS.find((n) => n.id === id) || null;
export const cleanWatch = (raw) => (raw && typeof raw === 'object' ? { n: Math.max(0, Math.min(1e6, Math.floor(Number(raw.n) || 0))), day: Math.max(0, Math.min(1e7, Math.floor(Number(raw.day) || 0))) } : undefined);
/** What Ned wears by now: 0 to 3. */
export const nedRank = (n) => NIGHT.ned.filter((at) => n >= at).length;
export const nextMark = (n) => NIGHT.marks.find((m) => m > n) || 0;
export const nightMethods = {
  /** What the board says: { id, name, night, say, n, held (today's is done), next, why } or null before the first battle is won. */
  watchBoard() { const p = this.player, day = dayOf(Date.now()), T = tonight(wonBattles(p), day); if (!T) return null; const W = p.watch || { n: 0, day: 0 }; return { ...T, title: BATTLES[T.id].name, n: W.n, held: W.day === day, next: nextMark(W.n), rank: nedRank(W.n) }; },
  enterWatch() {
    const T = this.watchBoard(), why = T ? this.battleWhy(T.id) : 'The bell at the gate has not rung for you yet.'; if (why) { this.emit('battleNo', { why, hero: this.cur.pid }); return false; }
    const from = this.delve ? this.delve.from : this.map.id, B = BATTLES[T.id]; this.goMap('delve', from, { delve: { realm: true, need: B.level, battle: T.id, night: T.night, tier: 1, rooms: 1, room: 0, route: [0], seed: 7, state: 'hold', clock: 0, lvl: Math.max(B.level, Math.min(200, this.player.level)), from } }); return true;
  },
  /** A night is held (battleEnd): the day's first pays, and counts. */
  watchHeld() {
    const p = this.player, day = dayOf(Date.now()), W = p.watch || (p.watch = { n: 0, day: 0 }), first = W.day !== day && !this.realm; if (!first) return { first: false, n: W.n };
    W.day = day; W.n++; const gold = NIGHT.gold * p.level, mark = NIGHT.marks.includes(W.n), up = NIGHT.ned.includes(W.n); this.gainGold ? this.gainGold(gold) : (p.gold += gold); const exp = Math.round(this.expNeed() * NIGHT.exp); if (exp > 0) this.gainExp(exp); this.shopEarn(NIGHT.tokens * (mark ? 3 : 1), 'watch');
    return { first: true, n: W.n, gold, exp, tokens: NIGHT.tokens * (mark ? 3 : 1), mark: mark || undefined, up: up ? nedRank(W.n) : undefined, next: nextMark(W.n) };
  },
};
