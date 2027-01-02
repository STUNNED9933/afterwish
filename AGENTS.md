# Working on Afterwish (for AI coding agents)

Read this before changing anything. It is written for any agent (ChatGPT / Codex, Claude, or another), so that more
than one can work on the game safely. Ko Ko (studio STUNNED Games) owns the game and makes the decisions.

## What the game is

A top-down action MMO in the browser (three.js), with MOBA-style controls and a parry. A shared server world with
channels, accounts (Google / Discord) and characters. Its feel follows MapleStory as closely as possible, from the UI to
power progression ("as much as possible please just follow maple"), but every name, character and piece of art is our
own. Never copy MapleStory's (or anyone's) names, art, music or sounds.

- Live site: https://afterwish.stunnedgames.net. Server world: play.stunnedgames.net.
- Version in `package.json`; release notes at the top of `README.md` (newest first).

## The rules that protect players (never break these)

1. **`main` is live.** A push to `main` deploys the website and, when `src/sim`, `src/net`, `src/config.js` or
   `game-server` changed, the server world. **Do not push to `main` yourself.** Work on a branch named
   `gpt/<topic>` (or `claude/<topic>`), and open a pull request. Ko Ko (or Claude, when asked) merges it.
2. **Players' data is never put at risk.** No wipes, resets, deleting accounts or characters, and no change that could
   lose saves. A change to the save format must load every old save (add fields with defaults; never rename or drop
   one). The server backs up its data before every update (`game-server/deploy/backup.sh`); never weaken that.
3. **Secrets never go in the repo or the chat**: API keys, tokens, passwords, SSH keys, the server's passcode. Ko Ko
   adds keys as GitHub secrets himself.
4. **No power for money, no real money in chance systems.** Cubes, flames and the like are earned in play, never sold. Moonpetals (the premium currency) buy looks only: docs/design/petals.md.
5. **Original work only.** Downloads only if CC0 or CC-BY, credited in `ASSETS.md` and the Credits. Heroes are adults;
   nothing explicit.
6. **Ko Ko decides**: new systems, selling anything, going public, trading, anything that resets players, spending
   credits on generators. When unsure, ask him rather than guess. He likes pushback and better ideas: say so.
7. **No spoilers here.** This repository is public. Where the story is going (notes, drafts, lines not yet released) is kept in Ko Ko's
   private docs and private repository, never in a file, a commit message or a comment here before the chapter is out.
8. **Long texts carry icons** (Ko Ko, 28 Dec 2026: "all long texts should have icons to support the context, even in detailed mode"): a skill, a cost, a warning, a place is shown beside its words. What T opens is called the
   **Limit Break**.
9. **A dream is one file** (`src/lives/<subclass><part>.js`, 2.94.0): people, place and words together, so any of them can be rewritten or taken out; the save keeps only that it was dreamed. A chapter is put in this repository on the day it is
   released (rule 7), is played through by `test/lives.test.mjs`, and is looked at in the page before it goes out (`LIFE=<subclass> python3 -I test/dream.py dist <folder>`). Nobody in it has a place in the waking world (`map: 'dream'`).
10. **A button that can't be undone asks first** (`confirmModal` in main.js, 2.102.0; Ko Ko, 30 December 2026: "let this be a rule for important buttons ... buttons that can't be reversed i mean"): what is forgotten, reset,
    deleted, left or spent for good. It says what is lost in one line, the safe answer has the focus, and the other is dead for the first half second. What can be put back with one more click does not ask.
11. **Showing Ko Ko something new takes him one click** (30 December 2026: "make it as simple as possible to check out the new things you added ... I don't want to have to always open the game from the live website and try it
    out myself slowly"). Whichever suits it: a Test Realm link (`?try=<id>`, an entry in `TRY_NEW` in `src/ui/realm.js` with numbered `points`, tested by `test/realm.test.mjs`), a short film, or a picture of what players see.
    Every message about a release has it.
12. **The player is seen to be strong** (1 January 2027: players "never once saw how strong the locals in this world of afterwish are"). Where the story has a fight, somebody good is shown fighting it first, with real blows, and it is not enough; then it is the player's turn on the same ground, and it is the player who ends it. Nobody upstages them (sim/battles.js). When you review, ask when the player last felt like the hero, and how they know.
13. **Play and story agree about who lives** (Ko Ko, 2 January 2027). Nobody the story keeps alive is ever seen to die: not in a scene, not in a battle beside them. Who cannot go on goes down on one knee (`render/kneel.js`) and is *hurt*, never *down* or *killed*, in the words too. And when somebody does die in the story, it is written so that it is worth something: it changes what others do, and it is remembered. Never one for show.

## Map of the code

| Where | What |
|---|---|
| `src/sim/` | **The game's rules**: a deterministic simulation (fixed 60 steps a second, seeded randomness). `world.js` is the heart (the `World` class: commands, combat, enemies, quests, saves). `defs.js` enemies and their attack kits, `maps.js` maps, `story.js` NPCs and quests, `classes.js` / `talents.js` / `skilltree.js` classes and skills, `items.js` / `gear.js` gear, `jobs.js` job advancement, `chars.js` characters and names. |
| `src/render/` | three.js drawing. `renderer.js` the world, `rigged.js` the hero models and their animations, `charstage.js` the character select screen, `skillfx.js` / `vfx.js` effects, `biomes.js` plants and ground. |
| `src/ui/` | Windows and HUD pieces (`hud.js`, `chars.js` select/create, `tutor.js` + `tutorials.js` the guided tutorials, `guide.js` the guide arrow). |
| `src/main.js` | The page: modes and windows, input, sound cues, and reacting to the sim's events. |
| `src/index.html`, `src/style.css` | Markup and styles of every window. |
| `src/audio.js`, `src/music/` | Sound effects (synth and recorded samples) and music. |
| `src/net/` | Online: `shards.js` the server world (one sim copy per map and channel), `cmds.js` which commands players may send, `sync.js` the wire format and `NET_VERSION`. |
| `game-server/` | The Node server: `server.mjs`, accounts and characters (`accounts.mjs`, kept in `/var/lib/afterwish`), the web API (`api.mjs`), deploy scripts. |
| `test/` | Tests (Node, and a few Playwright browser tests in `.py`). |
| `assets/` | Models, art, sounds. `assets/models/archive` keeps retired models. |
| `docs/design`, `docs/ops` | Design notes and runbooks (`docs/ops/server-runbook.md`). |

`world.js` and `main.js` are very large. Edit them surgically (small, targeted changes); never reformat or reorganise
them, or two agents' work will collide.

## Building and testing

```
npm ci                      # once
npm run build               # builds dist/ (also writes src/sim/version.js, the sim's fingerprint)
npm test                    # every rules test (several minutes)
python3 tools/playtest/all.py  # before a release: npm test, then every browser test (test/*.py) and the crawler that presses every button (2.77.0)
npm run check               # contracts: every event drawn, kits sound, a long soak, the journey bot
python3 -I test/tutor.py dist   # a browser test (needs Playwright's Chromium); others: test/*.py
```

- **Everything must pass before a pull request.** If a test fails because a rule changed on purpose, update the test
  and say why in a comment; never delete a check to make it pass.
- `src/sim/version.js` changes on every build. Commit it only when something under `src/sim` changed; otherwise
  `git checkout -- src/sim/version.js`.
- **The sim must stay deterministic**: no `Math.random`, `Date.now` or `performance.now` in `src/sim` (use the world's
  `this.rng()` / seeded streams and `this.time`), and the trig and roots from `src/sim/dmath.js` (`dCos`, `dSin`,
  `dAtan2`, `dHypot`; `Math.sqrt` is fine). The determinism workflow compares browsers.

## How to add things (recipes)

- **A quest**: an entry in `QUESTS` in `src/sim/story.js` (`giver`, `level`, `name`, `goal`, `offer`, `done`,
  `reward`; optional `after`, `twist`, `give`). Goals: `kill` (+ `enemy`, `map`), `reach`, `find`, `fish`,
  `gather`, `upgrade` and more (see `hud.js` goal text). Every kill quest has a twist, and
  the twist is a shortcut: kills alone finish it (2.112.0; only a job's trial must be beaten). A glimmer (`SIGNS`) also
  needs its picture and plain line in `src/ui/glimmerwords.js`, and what it stands as in `src/render/glimmerprops.js`.
- **An NPC**: an entry in `NPCS` (same file). In Haven with `at: [x, z]`; out on a road with `map`, `by`, `off`.
  `look` colours, and `greet` / `idle` / `after` lines. Natural speech, no spoilers.
- **An enemy**: `ENEMIES` in `src/sim/defs.js`, and its attacks in `KITS`. Every attack shows its wind-up; set
  `parryable` truthfully (red = cannot be parried).
- **One skill, one tutorial.** Never two skills in one lesson. What two skills do together is a third lesson of its own (Ko Ko, 28 December 2026).
- **A blow and its picture agree.** What an indicator shows is what the skill hits (`node tools/indicators.mjs`), and nothing is hurt before something is seen to reach it.
- **A guided tutorial**: an entry in `src/ui/tutorials.js` (steps with a `target`, `title`, `text`, and `next`,
  `click` or `until`), started by a quest through `QUEST_TEACHES` in `main.js`, or by `teach(id)`. Every system should
  have one, skippable and remembered for the account.
- **A command a player sends** (a button, a key): handle `c.type` in `World.runCommands` (`world.js`), and add its name
  to `FRIEND_CMDS` in `src/net/cmds.js`, or it will not work online. The server checks anything a player could abuse.
- **An event the sim emits** (`this.emit('name', {...})`): it must be handled where it is seen, in `main.js` (sound,
  HUD) and/or `renderer.js` (effects). `npm run check` fails on an event nobody handles.
- **Numbers** (balance): `src/config.js` and the data files. Measure before and after (the `test/balance.mjs` helpers
  `geared` and `farm` give kills a minute, deaths, levels gained).
- **A window**: markup in `index.html`, style in `style.css`, behaviour in `main.js` (or a `src/ui/` module). Esc closes
  every window. Plain English in sentence case; a window keeps one size across its tabs.

## Releasing (when Ko Ko asks for it to go live)

1. Bump `version` in `package.json` (2.4.6 to 2.4.7 for a normal release).
2. Add a section at the top of `README.md`'s notes: `### <What changed> (<version>)`, a few plain bullets.
   If players will notice the change, also add an entry at the top of `src/whatsnew.json` (a short title and one to
   five plain lines: what there is to play or see, no files, numbers or makers). That file is the game's What's new
   page; `README.md` is the full log and players never see it.
3. Run the full tests; build; commit (`<version>: <summary>`); merge to `main`. The deploy backs up the server first.
4. Watch the GitHub Actions runs (Pages, server world, determinism) finish green.

Ko Ko has said a release needs no extra confirmation unless it could lose player data. If it could, stop and ask.

## Working alongside another agent

- **Pull before you start**, and keep each piece of work on its own branch. Small pull requests merge cleanly; large
  rewrites of shared files do not.
- **Say what you are working on** in the pull request title, so the other agent does not start the same thing.
- **Leave the code as you would want to find it**: comments say why, tagged with the version or date and, where it came
  from Ko Ko, his words (`// (15 Dec) Ko Ko: "..."`). Keep that style.
- If you find something the other agent did that looks wrong, say so in the pull request rather than quietly undoing it.

## Art and models

- Hero models are rigged `.glb` files (41 bones, about 40 animation clips) in `assets/models` (`warrior_p.glb` and so
  on), compressed (meshopt, WebP textures). `ASSETS.md` credits each.
- **Gear that shows on the hero** must be skinned to the hero's own skeleton (the same bone names), so the game can bind
  it to the hero by name. Check a piece on the real model in several animations (run, attacks, jump) before calling it
  done.
- **Recolours** keep the texture's UV layout exactly. A mask for customization: one flat colour a region (red hair,
  green skin, blue main cloth, black the rest), no soft edges.
