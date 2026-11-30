// (1.5.1) Sunmere talks. Every so often someone in the street near you says something: their own business mostly
// (the price of salt, a teething baby, the rain), and, as the story goes on, what the town has heard about the Hounds
// and their small one. Some are a word between two of them. What they know follows what has happened: a line opens
// at a stage of the story (`from`), closes at another (`until`), or waits on a tale (`tale`).
import { STAGE_AT_LEAST } from './story.js';

export const CHATTER = [
  // ---- their own business (any time)
  { lines: ['Have you seen what they want for salt this week? Robbery.'] },
  { lines: ['If it rains on market day again, I\'m moving to Brightwater.'] },
  { lines: ['You look tired.', 'The baby\'s teething. I\'ve forgotten what sleep is.'] },
  { lines: ['Did you hear the miller\'s getting married?', 'Again?', 'Third time lucky, he says.'] },
  { lines: ['Mind the cart! ...Sorry, love, didn\'t see you down there.'] },
  { lines: ['These boots were my father\'s. They\'ll see me out too, if I\'m careful.'] },
  { lines: ['The bread\'s late. The bread\'s never late.', 'Oven cracked, I heard.'] },
  { lines: ['Brightwater\'s lovely this time of year.', 'Brightwater\'s full of thornhogs this time of year.'] },
  { lines: ['One more winter with that roof and it\'ll be in my kitchen.'] },
  { lines: ['Is it me, or is the fog lifting earlier these days?'] },
  // ---- the town hears about the boy the Hounds found
  { until: 'crystal', lines: ['The Hounds took in a boy, I heard. Found him in the Wakewood, of all places.', 'Poor mite. Whose is he?', 'Nobody knows. That\'s the thing.'] },
  { until: 'crystal', lines: ['Ilse\'s fussing over that little one like he\'s her own.'] },
  { from: 'crystal', until: 'hunt', lines: ['A three, they said. On the Telling Glass.', 'Leave the lad alone. Three\'s three more than my brother got.'] },
  { from: 'crystal', lines: ['The Telling Glass cracked, they say. First time in a hundred years.'] },
  { from: 'path', until: 'hunt', lines: ['Rowan\'s got the little one training with a real sword. Can he even lift it?', 'Saw him do it. He can.'] },
  // ---- after the glade
  { from: 'mourning', lines: ['Ilse stitched my boy\'s arm once. Wouldn\'t take a copper for it.'] },
  { from: 'mourning', lines: ['They say the Hounds\' small one killed something in the glade. Something that wasn\'t a wolf.', 'Don\'t be daft.', 'I\'m only saying what they say.'] },
  { from: 'mourning', until: 'invitation', lines: ['Juni hasn\'t missed a target all week. Not one.', 'Grief does that to some.'] },
  // ---- the contracts
  { from: 'report', lines: ['Half the town thinks that boy killed a dragon.', 'I heard two dragons.', 'There aren\'t any dragons.', 'Not any more, there aren\'t.'] },
  { from: 'report', lines: ['My cousin at Brightwater says the hogs have stopped tearing up her fences. Thank the Hounds, she says.'] },
  { from: 'report', lines: ['Rank E, from F, in one spring. Odile wrote it in herself.'] },
  { from: 'report', lines: ['Afternoon, Sprout!'], greet: true },
  { from: 'act2', lines: ['Strange woman in a grey cape at the tavern last night. Paid in silver and never touched her drink.'] },
  { from: 'act2', lines: ['Lights on the north ridge the other night. Someone said gold.', 'Someone always says something.'] },
  // ---- what the tales changed
  { tale: 'kite', lines: ['Pell\'s telling everyone a Hound got his kite down. He says it was easy.', 'Was it?', 'He\'s eight. Everything\'s easy.'] },
  { tale: 'glass', lines: ['Wren of the Silver Sash was out on her step today. Smiling, even.'] },
  { tale: 'staff', lines: ['Sorrel\'s got a new staff. Hums to it, my sister says.'] },
  { tale: 'letter', lines: ['Rowan\'s been carrying a rag doll about. Nobody\'s brave enough to ask.'] },
  { tale: 'dare', lines: ['Pell says a Hound carved their name at the Hollow Oak. All the way out there.', 'Which Hound?', 'The small one. Pell won\'t stop talking about it. He\'s practising his letters now. On my fence.'] },
  { tale: 'frost', lines: ['Somebody froze the horse trough by the Sash\'s lodging. In summer.', 'Wren?', 'Wren. Smiling about it, too.'] },
  { tale: 'duchess', lines: ['Old Benno\'s goat came home, I heard.', 'Duchess? That goat ate my hat in the spring.', 'She\'s eating his coat now. He seems happy enough.'] },
  { tale: 'overdue', lines: ['There\'s a waiting list at the Guild for a book about herbs. A waiting list! For herbs!', 'It\'s the notes in the margins, they say. Ilse\'s.'] },
  { tale: 'overdue', lines: ['My boy came home from the Guild with a wolf book. All the wolves have hats on.', 'Why?', 'Apparently they looked cold.'] },
  // ---- (1.5.3) what else you have been up to
  { when: (s) => s.drillTiers && s.drillTiers.archer2, lines: ['They say the Hounds\' small one beat Juni at her own targets.', 'And?', 'And she\'s furious. And she\'s told everyone.'] },
  { when: (s) => s.drillTiers && s.drillTiers.warrior2, lines: ['Saw the little one at Rowan\'s posts this morning. Rowan was clapping. Rowan doesn\'t clap.'] },
  { when: (s) => (s.unwDone || 0) >= 3, lines: ['Shepherds keep finding stones out on the far pastures with marks scratched off them.', 'What marks?', 'That\'s just it. Nobody knows. They\'re gone.'] },
  { when: (s) => s.lore && Object.keys(s.lore).length >= 15, lines: ['You\'re the one who reads every sign in the land, aren\'t you? My uncle wrote the one about the goat. Duchess came home, by the way.'], greet: true },
  { tale: 'stone', lines: ['Someone leaves silverleaf on Ilse\'s stone. Fresh, every time I pass.'] },
];

/** What the town might say now, by how far the story has come (and the tales done). */
export function chatterFor(story) {
  const done = story.talesDone || {};
  return CHATTER.filter((c) => (!c.from || STAGE_AT_LEAST(story, c.from)) && (!c.until || !STAGE_AT_LEAST(story, c.until)) && (!c.tale || done[c.tale]) && (!c.when || c.when(story)));
}
