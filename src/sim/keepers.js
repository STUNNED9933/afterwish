// (2.77.2) A storage keeper in every town. Ko Ko, 28 December 2026: "i don't even know where the storage is", and, of a keeper in
// each town as MapleStory has: "Yes please, make it more accessible." Storage was only a tab of the Inventory. Talking to one of them
// opens it straight away, as talking to a shopkeeper opens the shop (main.js renderTalk: `storage: true`).
//
// The Locketts: sixteen brothers and sisters, all red-haired, all in the same apron, one to a town. Their parents named them in order,
// Abel to Prue, and nobody in the game ever says so. What a Lockett wants is for you to come back for your things.
// They look alike on purpose (render/creatures.js): two bodies, one apron.
const AT = [7.4, 1.0]; // every town's square is laid out alike; Haven's and Sunmere's are not
const SISTERS = new Set(['Bess', 'Dora', 'Fay', 'Hettie', 'Jess', 'Lottie', 'Nan', 'Prue']);
const K = (name, map, greet, idle, at = AT) => ({ name: `${name} Lockett`, role: 'Storage', ...(map === 'town' ? {} : { map }), at, storage: true, face: SISTERS.has(name) ? 'sk_charwick' : 'sk_town', look: { robe: 0x2a6a72, trim: 0xe8dcc0, hair: 0xb0522e, scale: 1 }, greet, idle });
export const KEEPERS = {
  sk_town: K('Abel', 'town', "Hello! Leave whatever you like with me, and any of my brothers and sisters can hand it back to you in the next town. Don't ask me how it works. Mum just says we're organised.", "Your things are all here. I've counted them twice, but only because I like counting.", [-7.2, -3.2]),
  sk_charwick: K('Bess', 'charwick', "Have you met Abel? He tells everyone he's the eldest. We're twins!\n\nAnyway, your things are here, and I've kept the ash off them.", "It's all in there. I've dusted it, for all the good that does in Charwick."),
  sk_hearthstead: K('Colm', 'hearthstead', "Come in out of the cold! Your things are already here, and I've been keeping the metal ones by the fire so they won't bite when you pick them up.", "It's all here and it's all warm. Well, warmer than it was."),
  sk_saltgate: K('Dora', 'saltgate', "Everything's in its place. There was an awful lot of sand in your boots so I emptied them out, I hope that's all right.", "Still here, and still no sand in any of it. I check every evening."),
  sk_lanternrest: K('Edwin', 'lanternrest', "Sorry, I have to whisper, it echoes in here. Your things are all safe. One of them was glowing a bit so I put a blanket over it.", "All safe. I look in on them before I go to bed."),
  sk_windbreak: K('Fay', 'windbreak', "It's all tied down, and then it's tied down again. We lost a customer's hat last winter and my brothers still haven't let me forget it.", "Nothing's blown away. Not one thing, all year. Could you tell Abel that, if you see him?"),
  sk_lastlight: K('Gus', 'lastlight', "A lot of people leave their things with me before they go up. I've still got all of it, and I'm not going to stop looking after it just because they're late.\n\nCome back for yours, won't you?", "Yours is right at the front, where I can reach it."),
  sk_brinemark: K('Hettie', 'brinemark', "It's dry, I promise! Everybody asks me that. We carry it all upstairs when the tide's in, and then we carry it all down again.", "All dry. My back hurts, but it's all dry."),
  sk_sapwell: K('Ivor', 'sapwell', "Mind the shelf, it's sticky. Everything's sticky in Sapwell. I've wrapped your things in paper, and then I had to wrap the paper.", "All here. A couple of them took a bit of pulling."),
  sk_bellhollow: K('Jess', 'bellhollow', "Did you find us all right in the fog? I leave a lamp in the window for customers, but people keep telling me they thought it was a ghost.", "Your things are fine. They're the only ones around here who aren't scared of the fog."),
  sk_lampshaft: K('Kit', 'lampshaft', "I'm the only one of us who works down a mine. We drew straws for it, and I've been thinking about it ever since, and I'm fairly sure that Abel was holding them wrong.", "All here. It never rains on it, I'll say that for the place."),
  sk_stiltwater: K('Lottie', 'stiltwater', "Don't mind the wobbling, the whole town does that. I've put your heavy things in the middle so we don't tip over.", "All here, and we're still level. Please don't leave me an anvil."),
  sk_tarnish: K('Moss', 'tarnish', "No, none of your things have turned to gold. I look every morning. People always seem a little bit disappointed when I tell them.", "Still not gold. Sorry."),
  sk_mistcup: K('Nan', 'mistcup', "My storeroom is up sixty steps, so please have a good think before you send me back up for something.", "Is it something near the door? Please say it's something near the door."),
  sk_ribcamp: K('Otto', 'ribcamp', "We keep it all inside a rib. An actual rib! I wrote home to tell them, and they wrote back asking if I was eating enough.", "All here in the rib. It's a really good rib, you know. No draughts at all."),
  sk_sunmere: K('Prue', 'sunmere', "I followed a customer through a crack in the air because she left her gloves behind. That was a while ago now.\n\nI've still got the gloves, and I've got all of your things too.", "All here. If you see a lady with cold hands, could you send her to me?", [3.4, 6.4]),
};
