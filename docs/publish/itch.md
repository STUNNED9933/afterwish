# Afterwish on itch.io

Everything for the itch.io page, ready to paste, and the one-time setup. Putting the page live is the owner's
call: nothing here publishes by itself.

Why a download and a link, not a game that plays inside the itch.io page: itch.io's in-page HTML5 games may hold
at most 1,000 files (https://itch.io/docs/creators/html5); Afterwish has about 1,450. And Google sign-in only
works on the game's own address. So the page offers the Windows app as the download, and a link to play in the
browser at afterwish.stunnedgames.net.

## Before the page goes public

The runbook's section 4 (`docs/ops/server-runbook.md`) comes first: a page that anyone can find needs a server
that anyone can join, and that needs the DDoS protection and the owner account set up. Until then, keep the page
as **Draft** or **Restricted**, and give testers the passcode yourself.

## One-time setup (about 15 minutes)

1. **Account.** itch.io → register as STUNNED Games (or your own handle). Turn on two-factor sign-in.
2. **Create new project.**
   - Title: `Afterwish`
   - Project URL: `afterwish`
   - Short description: the tagline below
   - Classification: Games. Kind of project: **Downloadable**.
   - Release status: **In development**
   - Pricing: **No payments** (the game sells nothing; this also keeps tax forms out of it)
   - Uploads: leave empty for now (step 4 fills it)
   - Description, genre, tags: below
   - **Generative AI disclosure: Yes**, and tick Graphics, Sound, Text & dialog, and Code. itch.io asks every
     project to answer this truthfully, and removes projects that hide it from its browse pages. See "What to say
     about AI" below.
   - Community: Comments (simplest to keep an eye on)
   - Visibility: **Draft**. Save.
3. **The upload key.** itch.io → Settings → API keys → Generate new API key. In GitHub: the repository →
   Settings → Secrets and variables → Actions:
   - Variables → New: `ITCH_TARGET` = `<your itch user>/afterwish`
   - Secrets → New: `BUTLER_API_KEY` = the key. Paste it only into that box.
4. **Upload.** GitHub → Actions → "Upload to itch.io" → Run workflow → channel `windows-beta` first. It builds the
   Windows app and uploads it. On the itch.io project page, Edit → Uploads: tick **Windows** on the new file.
   Download it yourself and play five minutes. Then run the workflow again with `windows` for the real one.
5. **Pictures.** Edit → Cover image: `docs/publish/art/cover.png` (630×500). Screenshots: the files in
   `docs/publish/art/`, in the numbered order.
   The three screenshots are a start, taken by script on a machine with no graphics card. Before the page goes
   public, take four or five of your own on your PC at the highest graphics setting (F12 hides nothing: press
   PrtSc in a fight, in Haven with other players, at a boss, on the character page). itch.io shows three to five
   best.
6. When section 4 of the runbook is done and you want players: Visibility → **Public**.

Each later release: run the workflow again (channel `windows`). The itch.io app then updates players by itself.

**Windows will warn about the download** ("Windows protected your PC") because the app is not signed. Signing
needs a paid certificate; until then the page says so (it is in the description below).

## Tagline (short description)

> A co-op action RPG where you read the wind-up, parry it, and climb to level 200 with your friends.

## Description

> **Afterwish** is an online action RPG you play from above, with the controls of a MOBA and the long climb of
> an MMO. Every enemy attack shows its wind-up. Read it, parry it or roll out of it, and answer with your own.
>
> **Twelve ways to fight.** Four classes, three subclasses each, every one with its own rotation and its own
> job to do: the Bulwark who holds a boss still, the Assassin who slips through a blow, the Windrunner who never
> stops moving. A two-minute quiz on the title screen points you at one to start with.
>
> **A long road, with company.** A shared town, parties of four, world bosses with phases and mechanics you
> learn, a weekly dungeon run with a leaderboard, daily missions, fishing, a festival that comes back every
> month. Level 200 is far away on purpose.
>
> **Nothing is for sale.** No shop for real money, no paid chance boxes, no power you can buy.
>
> **Play it**
> - In your browser, nothing to install: **https://afterwish.stunnedgames.net** (sign in with Google or Discord)
> - Or download the Windows app below (sign in with Steam)
>
> Both are the same world and the same heroes.
>
> **This is an early version made by one student.** Expect rough edges, and tell me about them: the game has a
> Send feedback button, and I read all of it. Development is slow during the university term.
>
> **About the download:** Windows may show "Windows protected your PC" because the app is not code-signed yet.
> Choose More info → Run anyway, or play in the browser instead.
>
> **How it was made:** Afterwish is built with heavy use of generative AI: most of the code, the 3D models,
> the portraits, some voices and sounds, and much of the writing were generated with AI tools and then directed,
> tested and edited by me. The remaining models and sounds are free CC0 and CC-BY assets, credited in the game.
>
> Rules of the shared town: https://afterwish.stunnedgames.net/rules.html
> What the game keeps about you: https://afterwish.stunnedgames.net/privacy.html

## Details to fill in

| Field | Value |
|---|---|
| Genre | Role Playing |
| Tags | `action-rpg`, `mmorpg`, `multiplayer`, `co-op`, `top-down`, `3d`, `boss-battle`, `fantasy`, `browser`, `free` |
| Platforms | Windows |
| Average session | About a half-hour |
| Languages | English |
| Inputs | Keyboard, Mouse |
| Multiplayer | Server-based networked multiplayer |
| Accessibility | Configurable controls |
| Links | Homepage: https://afterwish.stunnedgames.net |

## What to say about AI

Answer it plainly wherever it is asked; the description above already does. Some players on itch.io filter
AI-made games out, and some will say so in the comments. That is the cost of being honest about it, and it is
smaller than the cost of being found out. Do not argue in the comments; thank people who report bugs.

## What is checked by the upload

The workflow runs the game's tests before it builds, builds the same Windows app `npm run desktop:build` makes,
and uploads that folder. It never runs on a push: only from the Run workflow button.
