# Testing Afterwish (for Ko Ko, and for anyone checking a change)

Every tool below runs on **a copy of the game**: double-click `Update and play Afterwish.bat` (it pulls the newest
build and opens http://localhost:8080). The live site has none of them, and none of them touch your real heroes or the
server.

## Which tool for which question

| You want to know | Use |
|---|---|
| Does a new skill or change feel right, as a player meets it? | **Test Realm → Try what's new** |
| How strong is a class at level N, playing normally? Is levelling too slow or fast? | **Test Realm**, your own set-up, with the **Power panel (F7)** |
| What does every skill, awakening, form or boss do at the top? | **Practice Yard** (level 100+, an empty floor, no damage taken) |
| Replay the opening, jump to a quest, take a snapshot of a moment | **F8 tester** (offline play, including inside the Test Realm) |
| The numbers across every class, without playing | The balance bot (`test/balance.mjs`: `farm`, `geared`): Claude runs it and reports kills a minute by class and level |

## The Test Realm

Double-click **`Update and play Test Realm.bat`** (beside `Update and play Afterwish.bat`): it updates and builds the
game like the other one, then opens the Test Realm's page straight away (http://localhost:8080/?realm). On a copy already
running, **Test Realm** is also on the title. `?realm=<id>` (an id from "Try what's new", like `?realm=magekit`) goes
straight in with that set-up.

- **Try what's new**: one click per recent addition. The hero is the class and level a player first meets it at; the
  line beside it says what to look for.
- **Make your own**: class, level (1–200), subclass (from 30), gear and story.
  - Gear **"Like a player"** keeps, in each slot, the best of the drops a player of that level would have seen.
    **"Balance baseline"** is the all-Uncommon set the balance numbers assume: use it to compare with Claude's tables.
  - The account is a new one (no other heroes, no rebirths), so nothing from your real account makes it stronger.
- **Continue** picks the same test hero up again, with its record of levels.

In the realm, the bar at the top:

- **EXP ×1 / ×2 / ×5 / ×10**: ×1 is a player's real pace. A higher rate is for getting through levels to look at
  something; the power panel still works out what each level would take a player at ×1.
- **Level +1 / +5**: the next levels at once, earned (milestones, skill points, caches come as they would).
- **Gear for my level**: what a player of your new level would usually wear.
- **Power (F7)**: kills a minute, damage a second, damage taken a second, EXP an hour and the time to the next level
  (over the last two minutes of play), falls, and each level reached with how long it took.

### Checking power progression

1. Make a hero at the level to check with "Like a player" gear, EXP ×1.
2. Play a few minutes on a map of your level (the Guide shows where to level). Read kills a minute and time to the
   next level in the panel.
3. Do the same with another class at the same level. If one is far behind, tell Claude the two numbers.
4. For a long stretch (say 30 → 40), play at ×5 or ×10 and read "A player at ×1" for each level.

## When Claude adds something

Each release that adds something to try adds a line to "Try what's new" (`src/ui/realm.js`), and
`test/realm.test.mjs` checks that its set-up really has it.
