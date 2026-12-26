// (23 Dec) The chibi stickers: the drawings and the list agree, every picture of every hero can be drawn, the loops
// close, they are free for everyone and give no power, and an old save's stickers are as they were.
import { STICKERS, STICKER_BY_ID, hasSticker, STICKER_TIME } from '../src/sim/emotes.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SET, picture } from '../src/ui/chibi/set.js';
import { LOOKS } from '../src/ui/chibi/looks.js';
import { WEAPONS } from '../src/ui/chibi/weapons.js';
import { chibiLook, isChibi } from '../src/ui/chibi/index.js';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';

let bad = 0;
const ok = (c, what, more = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${c || !more ? '' : ' :: ' + more}`); };

const listed = STICKERS.filter((s) => s.chibi);
ok(listed.length === SET.length && SET.every((s) => STICKER_BY_ID['c_' + s.id] && STICKER_BY_ID['c_' + s.id].name === s.name), 'every drawing is on the list, by the same name, and the other way round');
ok(listed.every((s) => s.free && !s.boss && !s.festival && !s.breach && isChibi(s.id)), 'every chibi is free for everyone');
ok(SET.every((s) => s.n >= 4 && s.n <= 12 && s.key >= 0 && s.key < s.n && (s.n * (s.hold || 1)) / 12 <= STICKER_TIME), 'each loop is 4 to 12 pictures, has its still one, and is over at least once while it is up');

const SPECS = ['berserker', 'bulwark', 'samurai', 'assassin', 'shadowdancer', 'corsair', 'sharpshooter', 'windrunner', 'grovekeeper', 'pyromancer', 'frostbinder', 'leymage'];
ok(['warrior', 'rogue', 'archer', 'mage', ...SPECS].every((k) => LOOKS[k] && WEAPONS[LOOKS[k].weapon]) && Object.keys(LOOKS).length === 20 /* (the Mender and her three with them: docs/design/mender.md) */, 'every class and subclass has its own chibi, with a weapon');
ok(chibiLook('samurai', 'warrior') === 'samurai' && chibiLook(null, 'mage') === 'mage' && chibiLook('mage', 'mage') === 'mage' && chibiLook('someone_new', 'rogue') === 'rogue' && chibiLook(null, undefined) === 'warrior', 'a subclass sends its own, a hero without one their class\'s');
// these begin again on purpose: a parry lands anew, thinking's dots are counted out again; a star and a gleam start and end out of sight
const ANEW = new Set(['parry', 'think', 'wow', 'cool']);
const twice = [];
const wrong = [], open = [];
const nums = (s) => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);
for (const [k, L] of Object.entries(LOOKS)) for (const S of SET) {
  for (let i = 0; i < S.n; i++) { const p = picture(S, L, i); const ids = p.match(/clipPath id="\w+"/g) || []; if (new Set(ids).size !== ids.length) twice.push(`${k} ${S.id}`); if (/NaN|undefined|null|Infinity|\[object/.test(p)) wrong.push(`${k} ${S.id} ${i}`); }
  // the picture after the last is the first again (things that come and go are of no size there)
  const a = nums(picture(S, L, 0)), b = nums(picture(S, L, S.n));
  if (!ANEW.has(S.id) && (a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 0.6 && Math.abs(Math.abs(v - b[i]) - 360) > 0.6))) open.push(`${k} ${S.id}`);
}
ok(!twice.length, 'no two clip shapes in a picture share a name', twice.slice(0, 5).join(', '));
ok(!wrong.length, 'every picture of every hero is drawn whole', wrong.slice(0, 5).join(', '));
ok(new Set(open.map((o) => o.split(' ')[1])).size === 0, 'every loop closes', [...new Set(open.map((o) => o.split(' ')[1]))].join(', '));

// in the world: sent, seen, over; free however new the hero; nothing saved
const w = new World({ seed: 7, mode: 'explore', cls: 'mage' });
const p = w.player;
w.step(CONFIG.TICK);
w.command({ type: 'sticker', id: 'c_hello' }); w.step(CONFIG.TICK);
ok(p.sticker && p.sticker.id === 'c_hello' && FRIEND_CMDS.has('sticker'), 'a new hero can send one, online too');
ok(!JSON.stringify(w.toSave()).includes('c_hello'), 'it leaves nothing in the save');
// an old save, from before the chibis: what it earned is still its own, and nothing is added
const OLD = ['happy', 'laugh', 'love', 'wow', 'sad', 'angry', 'sweat', 'question', 'exclaim', 'music', 'b_boss', 'b_boss2', 'b_boss3', 'b_herald', 'b_cinder', 'b_undertow', 'b_rootmother', 'b_choir', 'b_asker', 'b_ianitor', 'b_arbiter', 'b_desiderium', 'b_fiat', 'b_stillness', 'b_cairnlord', 'b_vesper', 'b_circlekeeper', 'b_ashmother', 'b_ondra', 'b_lookback', 'b_seneschal', 'b_regent', 'b_clockless', 'b_threadbearer', 'br_seal', 'br_lord', 'br_rank', 'f_snow', 'f_gift', 'f_cocoa'];
ok(OLD.every((id) => STICKER_BY_ID[id] && !STICKER_BY_ID[id].chibi), 'every sticker from before is still there');
const o = new World({ seed: 7, mode: 'explore', cls: 'mage', save: { v: 1, stickers: ['b_vesper', 'br_seal', 'f_cocoa'] } }).player;
ok(JSON.stringify(o.stickers) === JSON.stringify(['b_vesper', 'br_seal', 'f_cocoa']) && hasSticker(o, 'b_vesper') && !hasSticker(o, 'b_ondra') && hasSticker(o, 'c_gg'), 'an old save keeps the stickers it earned, no more and no fewer, and has the chibis');

// two players on the server world: one sends hers, the other is told whose it is and what
{
  const inbox = new Map(), send = (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m)));
  const sw = new ServerWorld({ send, close: () => {}, passcode: 'stun', name: 'Test World', seed: 7 });
  const join = (name, cls) => { const c = { name }; inbox.set(c, []); sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, gold: 0, tickets: 0 }); return c; };
  const a = join('Ann', 'archer'), b = join('Wes', 'warrior');
  for (let i = 0; i < 30; i++) sw.tick();
  sw.message(a, { t: 'cmd', cmd: { type: 'sticker', id: 'c_hello' } });
  for (let i = 0; i < 30; i++) sw.tick();
  const snap = [...inbox.get(b)].reverse().find((m) => m.t === 'snap'), ann = snap && snap.allies.find((h) => h.name === 'Ann');
  ok(ann && ann.sticker === 'c_hello' && ann.stickerAt > 0 && ann.cls === 'archer' && chibiLook(ann.spec, ann.cls) === 'archer', 'another player is sent it, and whose hero to draw', JSON.stringify(ann && [ann.sticker, ann.cls]));
}

console.log(bad ? `${bad} FAILED` : 'stickers: all passed');
process.exit(bad ? 1 : 0);
