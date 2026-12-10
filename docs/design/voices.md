# Voices (1.74.19)

Ko Ko, 11 December 2026: "can you make all the primordials speak in archaic (but still understandable) to give them a
personality. I think all NPC dialogs also need an dialect unique to their region for immersion. same for the granted.
everyone basically." He chose light dialects: word choice and a few sayings per region, almost no odd spellings, so
every line still reads at a glance. He also noted: "the excess use of things like "I" "my" makes some of them sound
AI ... too AI generated and inhuman."

## How people talk (everyone)

- Talk to the listener, or about the thing in front of you. Fewer lines that start with "I"; fewer chains of
  "I did, I felt, I know". People drop the subject when it is obvious ("Forge is hot." "Came in last night.").
- No neat closing line that sums up the feeling ("Some things you keep."). Stop when the point is made.
- One concrete detail beats a general one (the biscuit is squashed; the scarf is wound twice).
- Contractions, half-sentences, a question back. Short lines stay short.
- Narration (lines with no speaker) is not in dialect. Speech inside narration takes its speaker's voice.
- No new story, no spoilers: the voice changes, the facts do not.

## Votum (Chapter 1)

**Haven**, the village under the mountain: warm country talk. *aye, nay (rarely), lass, lad, love, reckon, yon, nowt,
summat, happen (maybe), mind (as in "mind you"), right (very), "were" for "was" now and then.*
Bram: "Forge is hot, aye. If it came down off yon mountain, I can use it. Came out of the Keep? Then don't be telling
me whose it were."

**Asterfell's court**, the fallen kingdom on the mountain (the Warden, the Herald, the Seneschal, the Regent, the
Queen, Tobin): stiff, proper old-court English, orders and forms of address. *Highness, my lord, by the Queen's leave,
hold, stand fast, it is not fitting.* No thee/thou: that belongs to older things.

## The old powers

**The Primordials** (the Asker, Ending, Forgetting, Growing, Remembering, Enough) are the oldest things in Votum: the
oldest speech, short and strange. *thee, thou, thy, thine; -est and -eth; naught, ere, aye, 'tis, 'twas, hath, doth;
words turned round ("Long was thy road").* Each keeps its own nature: the Asker invites, Ending is warm and hungry,
Forgetting loses the thread, Growing mothers, Remembering is always "we", Enough is tender and tired. They seldom say
"I": they say "this one", "the water", "we", or leave themselves out.

**The Granted** (the Ianitor, the Arbiter, Desiderium, Fiat) drank from the Primordials and rose: high courtly
archaic, the royal "we", ceremony and law. *we, us, our; thou and thee for the hero; hither, nay, petitioner, this
court, be it known.* Where a Primordial is old, a Granted is grand.

## Lacuna (Chapter 2)

**Sunmere**, the sand city (the Iron Hounds, the Guild, Magistra Corve): dry desert-frontier talk. *sun's mercy, by
the sand, water first, dust-devil, a dry season (a bad patch), shade (rest), grit (courage), "the glass" (the Telling
Glass).* Clipped and practical; jokes are dry.
Juni: "Hey! One good dust-devil'd knock you flat. Meant kindly. Hungry? Got a biscuit. Bit squashed."

**Brightwater**, the lake and river folk: soft and lilting. *love, my duck, proper, see (at the end), reckon, a while
back, "come" for "came", the water's moods (grey, high, low).*
Elsie: "Water went grey, see, so I followed it to where the grey come from."

**Cairnfold Hills**, stony sheep country: a touch of Scots. *wee, aye, ken (know), no' (not), lass, lad, bonny,
dreich (grey and wet), "the fold" (home).* Spellings stay plain apart from no'.
Tam: "Is it gone? The big stone one? It looked at me. No' going back out while it's looking."

**The Unbound** (Vesper, Ondra, the circle): smooth, sure, a little ritual; they speak as if the outcome is already
settled. Their own sayings (*want with us*) stay as they are.

## Where the lines live

- `src/sim/story.js`: NPCS (greet, idle, after, greetBy...), QUESTS (offer, done, ...), BOSS_LINES and BOSS_MORE,
  MOMENTS (speech inside them), SIGNS (written notes keep their writer's voice).
- `src/lacuna/story.js`: the Lacuna scenes (`a.say(who, text)`).
- `src/sim/wishkeep.js`: the settlers (each keeps the voice of where they came from).
