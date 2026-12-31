# Afterwish server world: runbook

How the server world is built, how many players one server should hold, and the exact steps to add
another server. Written for whoever sets up the next one (Ko Ko, or Claude in a later session).
Last checked: 0.55.2, November 2026.

## 1. What a server is

- **One server = one world.** Players join it from the game (Play with friends → Server world), pick
  it from the server list, and type its passcode. Everyone meets in **Haven**, and (1.87) on the road
  maps too: everyone on the same map, World Tier and New Game+ shares a copy (a channel of up to 8).
  Bosses' rooms, Caelum's arenas, rifts, delves, the Deep and Nightmare stay a party's own. Progress saves in each
  player's own browser (the server sends their save every few seconds).
- **What runs on it:** `game-server/server.mjs` (Node 22, the `ws` package) runs the same rules as the
  game (`src/sim`) for everyone, 60 steps a second, through `src/net/shards.js`. **Caddy** in front
  gives it HTTPS (its own certificate, renewed by itself). **systemd** keeps it running
  (`afterwish.service`, as a locked-down `afterwish` user). **ufw** opens only SSH, 80 and 443.
- **Updates:** every push to `main` that touches the rules or the server runs the "Update server
  world" workflow: tests first, then `game-server/deploy/update.sh` on every server in the `VPS_HOST`
  secret. Players online get their save and a "restarting" message, and rejoin seconds later.
- **Settings** (on the server, `/etc/afterwish.env`, then `systemctl restart afterwish`):

  | Setting | What it does | Default |
  |---|---|---|
  | `AFTERWISH_PASSCODE` | what friends type to get in; empty = nobody gets in | asked at setup |
  | `WORLD_NAME` | the world's name in the game | Haven |
  | `MAX_PLAYERS` | players on this server at once | 24 |
  | `HAVEN_MAX` | players in one copy of Haven before another opens | 16 |
  | `PORT` | where Node listens (Caddy forwards to it) | 8787 |
  | `ALLOWED_ORIGINS` | pages allowed to connect | the game's site and localhost |

## 2. How many players one server should hold

The goal: nobody loses frames, on the server or on their own computer.

**On the server** (measured, `node /tmp/swbench.mjs`, 1 shared vCPU class machine):

| Players online | Map copies | Updates a second | Server time per step (of 16.7 ms) | Sent in all |
|---|---|---|---|---|
| 8 | 7 | 60 | ~1.8 ms | ~425 KB/s |
| 16 | 13 | 30 | ~2.4 ms | ~530 KB/s |
| 24 | 17 | 20 | ~2.9 ms (worst ~15 ms) | ~670 KB/s |

**What the real server does (measured on it, 22 December 2026, version 2.20.1, nobody online):** one core of an AMD
EPYC-Rome, 1% taken by other tenants. Players who all walk and fight the whole time:

| Players | Map copies | One step (of 16.7 ms) | 99 steps in 100 under |
|---|---|---|---|
| 8 | 5 | 19.8 ms | 77 ms |
| 24 | 9 | 28.6 ms | 120 ms |
| 40 | 11 | 37.1 ms | 139 ms |

So this server runs the world at full speed for **about five or six players fighting at once** when it sends 60
updates a second. From 2.20.2 it sends updates less often when a step runs long (30 a second past 10 ms, 20 past
13), which takes about a third off: **about ten**. Real players stand in town and read their bags much of the time,
so more than that will often be fine; the server refuses newcomers by itself when it is not (below). The figure of
24 further up was measured in 1.86, before the world grew.

**Measured again on the server with 2.20.2 (the slower updates in):** 8 players **13.5 ms** a step (at 30 updates a
second; it was 19.8), 24 players 29.0 ms and 40 players 39.3 ms (both at 20 a second, as before). So eight players
fighting at once now run at full speed, and somewhere near ten the door shuts. Twenty-four at once is beyond this
machine: that needs one of the ways below.

**Ways to hold more, cheapest first:**
1. *Nothing:* the server protects itself. Friends past its limit are told it is busy and can try again.
2. *A faster core.* The work is one thread, so the speed of one core is all that counts, not how many there are.
   The test machine these figures were first taken on is 2.5 times faster than this server's core. On Vultr, compare
   the plans by processor (a newer or "high frequency" one), not by core count, and run `MEASURE=1` after moving.
3. *A second server* (section 3, about 20 minutes): the game already has a server list. Twice the players for twice
   the monthly cost, and each server's players do not meet the other's.
4. *Work for a later version:* enemies far from every player still think and are still described to players on
   every update. Letting them rest would take roughly a third more off, but it changes what happens on a map (their
   idle wandering uses the same dice as fights), so every measured balance figure would need checking again.

**Measured again in 2.20.1 (22 December 2026), on a slower 2-core test machine:** the game had grown since the table
above, and a step with 24 simulated players took 20.5 ms, more than the 16.7 it has. Two wasteful things were taken
out (README, 2.20.1), and the same measurement gives **7.0 ms at 8 players, 9.1 ms at 24 and 15.3 ms at 40**. What
the real server does is not known until it is measured there: set `MEASURE=1` in
`game-server/deploy/server-settings.env` and read the next update's log (three lines, `avgMs` is the one that
counts). Under about 9 ms at the number of players you want is comfortable; the server shuts its door to newcomers
by itself above that (below).

Updates per second drop as more join (60 up to 8 players, 30 up to 16, then 20), which keeps the
server's work nearly flat. A 1 vCPU / 1 GB server holds **24** comfortably.

**On each player's computer:** each other hero in view costs about 15 draw calls (Haven with 24
heroes: ~530 draws, ~157k triangles, against ~175 alone). That is why **Haven splits at 16**
(`HAVEN_MAX`): a crowd opens Haven 2 instead of slowing everyone's frame rate. Road maps hold at
most 8 per copy (a party is 4).

**Rules of thumb:**
- 1 vCPU / 1 GB (Vultr High Performance `vhp-1c-1gb`, US$6/mo): `MAX_PLAYERS=24`.
- 2 vCPU / 2–4 GB: still one Node process (one core does the stepping), so more players means a
  faster core, not more cores. Raise to ~40 only after watching `/health` at a busy time.
- **Watch `/health`** at the busiest time: `stepMs` (average) under ~6 and `worstMs` under ~16
  means there is room. Above that, lower `MAX_PLAYERS` or move to a faster plan.
- **Bandwidth:** the US$6 plan includes 2 TB a month. 24 players online 4 hours a day is roughly
  0.3 TB. Full 24/7 would be ~1.7 TB.
- When a server is full, players see "This server is full" and pick another from the list. More
  players than that: add a server (section 3).

### When the server is out of time (2.20.0)

A full server says so ("This server is full"). A server that is not full but is running out of time per step now
protects the players already inside: while the average step is past **14 ms** of its 16.7 (and at least 4 players are
on), nobody new is let in. Before that point it sends updates less often (30 a second past 10 ms, 20 past 13). They are told "This server is busy right now. Try again in a minute". A player who
reconnects is always let back. `/health` shows `"busy": true` while it lasts.

- `BUSY_MS` (in `/etc/afterwish.env`): the step time past which the door shuts. Default 14. `0` turns it off.
- `BUSY_MIN`: only with at least this many players on. Default 4.

If `/health` says `busy` often at your busiest hour, the server is too small for its `MAX_PLAYERS`: lower it, or
move to a faster plan (the stepping uses one core, so a faster core helps and more cores do not).

### What the server keeps for everyone to see (2.20.0)

- **Rankings**: each hero's name, class, level and Combat Power, as the world last saved them (kept on the account
  in `accounts.json` under `ladder`). In the game (the Rankings button), and the first 50 at
  `https://<server>/ladder?by=level` or `?by=cp` for the website. A suspended account is not listed.
- **The World Boss's pool**: each hero's points for the week (on the account under `wb`), summed for the Echo Ring's
  window. Its goal is 1,200 points for each player who has struck that week. Nothing to run or reset: the week
  changes by itself, as the Gauntlet's does.

## 3. Adding a server (about 20 minutes)

Pick a short id and name first, e.g. `sg2` / "Haven 2" / `play2.stunnedgames.net`.

1. **Rent it** (Vultr → Compute → Create Instance):
   - Shared CPU → **High Performance**, plan **vhp-1c-1gb** (1 vCPU, 1 GB, $6/mo)
   - **Location** nearest the players it is for (Singapore for players in Singapore)
   - **Image:** Ubuntu 24.04 LTS x64
   - **SSH key:** your saved key (e.g. "Ko Ko PC"). Save new keys first in Account → SSH Keys.
   - **Automatic Backups:** on (+$1.20) once servers hold anything precious; **DDoS Protection:** off
     (see step 8); **Limited User Login:** off; hostname and label: the id (e.g. `afterwish-sg2`).
   - It may show "Pending" in the list for a while after it is actually up; try `ssh` anyway.
2. **DNS** (Squarespace Domains → stunnedgames.net → DNS → Custom records → Add record):
   type **A**, name **`play2`**, data **the server's IP**, TTL **5 mins**. Do not touch other records.
3. **Set it up:** `ssh root@<IP>` (type `yes` the first time), then:
   ```
   curl -fsSL https://raw.githubusercontent.com/STUNNED9933/afterwish/main/game-server/deploy/setup.sh | bash -s -- play2.stunnedgames.net "Haven 2"
   ```
   Give it its passcode when asked. When it says Done: `https://play2.stunnedgames.net/health`
   shows `"open":true` (allow a few minutes for DNS and the certificate).
4. **Capacity:** if it is not a 1 vCPU / 1 GB server, set `MAX_PLAYERS` in `/etc/afterwish.env`
   (section 2), then `systemctl restart afterwish`.
5. **Automatic updates:** on the new server, add the GitHub deploy key, limited to updating
   (one line; the key is in `C:\Users\cooki\.ssh\afterwish_deploy.pub` on Ko Ko's PC):
   ```
   echo 'command="bash /opt/afterwish/game-server/deploy/update.sh",no-port-forwarding,no-agent-forwarding,no-pty ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAXlI5MeWRuHp1+wWPm8G6e6nUUOZKop0LgsmtzgovR0 github-deploy' >> ~/.ssh/authorized_keys
   ```
   Then on GitHub (repo → Settings → Secrets and variables → Actions → `VPS_HOST` → Update), add the
   new IP after the old one, separated by a space: `45.77.41.185 <new IP>`. Run the "Update server
   world" workflow once (Actions tab → Run workflow) and check it says `Updated to ...` for both.
6. **List it in the game:** add a line to `src/net/servers.js`:
   `{ id: 'sg2', name: 'Haven 2', region: 'Singapore', url: 'wss://play2.stunnedgames.net' },`
   and push. The list shows each server's players online, live.
7. **Check in the game:** reload (Ctrl+F5), Play with friends → Server world → pick it → passcode →
   Join. F3 shows the ping and roughly how long a click takes to show.
8. **DDoS protection (optional, free):** only if stunnedgames.net's DNS moves to Cloudflare (today it
   is on Squarespace, which has no proxy). Then switch the `play`/`play2` records to Proxied (orange
   cloud) and set SSL/TLS to Full (strict). WebSockets pass through.
9. **Write it down:** add the server to section 7 below.

## 4. Opening a server to everyone (no passcode)

Everything the game itself needs is built (2.18.0). What is left needs your own accounts, so it is yours to do,
in this order. Until step 5, keep a passcode on every server.

| | What | Where | State |
|---|---|---|---|
| 1 | A public contact address on the Rules and Privacy pages | `src/pages/site.json` (`contact`), then a release | **yours** |
| 2 | Your account as the owner | `game-server/deploy/server-settings.env` in the repo: `AFTERWISH_ADMINS=<your id>` (or the same line in `/etc/afterwish.env`) | **yours** (4d) |
| 3 | DDoS protection: DNS on Cloudflare, `play` proxied | Cloudflare and Squarespace | **yours** (4c) |
| 4 | The firewall locked to Cloudflare | one command on the server | **yours** (4c) |
| 5 | The switch | `server-settings.env` in the repo: `AFTERWISH_PUBLIC=1` (the next update applies it), or the same line in `/etc/afterwish.env` and a restart | **yours** |
| | Accounts and saves on the server; the one-time import closed | | done (4a, 4b) |
| | Chat filter, name rule, mute, report with an automatic mute, suspend, remove | | done (4d) |
| | Rules page, Privacy page, linked from the title screen and the online window | | done |
| | Who comes back (the number a soft launch is judged by) | `/stats` in the chat | done (4d) |

Why the order: the server's address is already public (section 7), so without step 4 an attacker can skip
Cloudflare. Steps 3 and 4 protect against one thing: the server being knocked offline by a flood. They are not what
keeps players' data safe (the server alone decides saves, and there are two sets of backups), so opening before
them risks downtime, not heroes. Steps 1 and 2 should come first either way.

**`server-settings.env` (2.18.2).** Three settings can be changed from GitHub, with no signing in to the server:
edit `game-server/deploy/server-settings.env`, commit, and the update that follows writes them into
`/etc/afterwish.env` and restarts. Nothing secret goes in that file. `AFTERWISH_PUBLIC=0` closes the server again
(the passcode in `/etc/afterwish.env` is asked for as before). `AFTERWISH_PUBLIC=1` is ignored
unless sign-in is required (the default once Google or Discord is set): a suspension has to mean something.

With the switch on, the passcode step disappears from the game's online window and `/health` shows
`"public":true`. To close again: remove the line and restart. A passcode in the file is then asked for as before.

**Raise the limits when you open.** `MAX_PLAYERS` is 24 unless the file says otherwise. This server (1 vCPU,
1 GB) has only been measured with a few players at once: raise it in steps (40, then 60), and watch `/health`
`stepMs` and `worstMs` (section 2) each time before going further.

## 4c. Cloudflare in front of the game server (DDoS protection)

Free plan. WebSockets work on it with nothing to configure. Cloudflare ends a connection now and then when it
updates itself; the game reconnects by itself (the same way it survives a server update).

0. **Turn DNSSEC off first, and wait a day.** Checked on 22 December 2026: the domain has DNSSEC on (a `DS`
   record at the registry, which Squarespace sets by default). If the nameservers change while that record still
   points at Squarespace's keys, every careful resolver treats the whole domain as forged: the website, the email
   and the game all stop. So: Squarespace → Domains → stunnedgames.net → DNS → DNSSEC → **off**, then wait 24 to
   48 hours before step 3. Check it has gone: `https://dns.google/resolve?name=stunnedgames.net&type=DS` should
   show no `Answer`. (Once everything below works, DNSSEC can be turned on again from Cloudflare: DNS → Settings →
   DNSSEC, which gives a new record to paste into Squarespace.) Nothing changes for players while it is off.
   **Done 22 December 2026, 06:52 Singapore time:** DNSSEC switched off in Squarespace (it says up to 48 hours).
   The records Squarespace held that day, to check Cloudflare's scan against in step 2:

   | Type | Name | Value | Keep? |
   |---|---|---|---|
   | A | `play` | 45.77.41.185 | yes: the game server (proxied in step 6) |
   | CNAME | `afterwish` | stunned9933.github.io | yes: the website, DNS only |
   | MX | `@` | smtp.google.com (priority 1) | yes: email, never proxied |
   | TXT | `@` | `v=spf1 include:_spf.google.com ~all` | yes: email |
   | TXT | `google._domainkey` | the long `v=DKIM1; k=rsa; p=...` key | yes: email; copy it exactly from Squarespace |
   | A ×4, CNAME `www`, HTTPS `@` | Squarespace's own defaults (its parking page at the bare domain) | optional: only the parking page |
   | CNAME | `_domainconnect` | _domainconnect.domains.squarespace.com | no: Squarespace's own |

1. **Cloudflare account**: you have one (the Weekly Echo boards run on it); keep its bill paid, or those stop.
   Add a site: `stunnedgames.net`, Free plan.
2. **Check the records it found.** Cloudflare scans your current DNS. Compare with Squarespace's DNS page and add
   anything missing before going on. The ones that matter:
   - every `MX` record and the `TXT` records (SPF, any `google-site-verification`, DKIM `google._domainkey`): this
     is your Google Workspace email. **Set none of these to proxied.** If these are wrong, email stops.
   - `afterwish` (the website: it points at GitHub Pages): **DNS only** (grey cloud). GitHub Pages needs it unproxied
     to keep its own certificate.
   - `play` (`A` to the server's IP, section 7): **DNS only for now.**
   **Done 22 December 2026, about 18:30:** `stunnedgames.net` added to the Cloudflare account on the Free plan. The scan
   found ten records and missed the website's: `afterwish` → `stunned9933.github.io` was added by hand (DNS only).
   `play` is DNS only for now.
3. **Switch the nameservers.** Cloudflare shows two names. In Squarespace: Domains → stunnedgames.net → DNS →
   Domain Nameservers → use custom nameservers → paste both. Cloudflare emails you when it is active (minutes
   to a few hours). Nothing changes for players yet: every record still points where it did.
   **Done 22 December 2026, 18:56:** the nameservers are `lynn.ns.cloudflare.com` and `meera.ns.cloudflare.com`;
   Cloudflare showed the domain active within half an hour. The website, the server, the mail record, SPF and DKIM
   all answer from Cloudflare (checked through dns.google).
   **Wait two days before steps 6 and 7** (so not before the evening of 24 December): resolvers keep the old
   nameservers for up to 48 hours, and a player whose computer still asks Squarespace's is sent straight to the
   server; the lock would shut them out. Do 6 and 7 together: with `play` proxied but the lock not yet run, the
   server would see Cloudflare's addresses instead of each visitor's.
4. **Check email and the website still work.** Send yourself a mail from outside; open
   `https://afterwish.stunnedgames.net`.
5. **SSL/TLS → Overview → Full (strict).** The server already has a real certificate (Caddy's), so strict works.
   Do this before the next step: with "Flexible" the game would loop on redirects.
6. **Proxy `play`:** DNS → the `play` record → turn the cloud orange. Wait a minute, then open
   `https://play.stunnedgames.net/health`: it should load as before.
7. **Lock the firewall**, on the server:
   ```
   bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh play.stunnedgames.net --check
   bash /opt/afterwish/game-server/deploy/cloudflare-lock.sh play.stunnedgames.net
   ```
   The first only looks. The second allows ports 80 and 443 from Cloudflare's addresses only (SSH is not
   touched), sets `BEHIND_CLOUDFLARE=1` so the per-address limits see the real visitor, restarts the game and
   checks it still answers; if it does not, it undoes itself. It refuses to run while `play` is not proxied,
   and when the server's own certificate has under 15 days left. `--undo` opens the ports to everyone again.
   **Done 24 December 2026, 22:16:** Full (strict) is on, `play` is proxied and answers with a cf-ray header, `stunnedgames.net` still leads to the studio
   page, and the lock is asked for by `CLOUDFLARE_LOCK` in `server-settings.env` (run after every update of the server).
8. **Play a few minutes** from the website. Then, from your own computer, `curl -m 8 -k https://<server IP>/health`
   should now time out.

Afterwards:
- **The certificate.** Caddy renews its certificate through Cloudflare by itself. Once a month, run the script
  with `--check`: it prints the days left. Under 30 means a renewal failed (`journalctl -u caddy | tail -40`);
  the quickest fix is to turn `play` grey for ten minutes, `systemctl reload caddy`, and turn it orange again.
- **Under attack:** Cloudflare → Security → turn on "Under Attack Mode" for a while. Do not add a rule that shows
  a challenge page on `play`: the game's connection is not a browser page and cannot answer one.
- **A new server** (section 3): add its record proxied, and run the lock script on it.
- Re-run the lock script every month or two: it refreshes Cloudflare's address list.

### The studio's own address (stunnedgames.net) (2.20.0)

`https://stunnedgames.net/` shows nothing yet. The studio's page is built with the game's site, at
`https://afterwish.stunnedgames.net/studio/`. To put it on the bare address, once the domain is on Cloudflare (above):
Rules → Redirect Rules → Create: when the hostname equals `stunnedgames.net` (and another for `www.stunnedgames.net`),
redirect to `https://afterwish.stunnedgames.net/studio/` (301). **Done 22 December 2026:** one rule, "Studio homepage", for both names (302, so a real studio site can take the address later without browsers remembering the old answer); the bare domain's records are Squarespace's four parking addresses and `www`, proxied. Both hostnames need a DNS record for the rule to see
them: `A @ 192.0.2.1` and `CNAME www stunnedgames.net`, both **proxied** (the orange cloud); the address is never
reached, the rule answers first. Until then nothing needs doing: every page of the site links to the studio's page.

## 4d. Moderation (2.18.0)

**Become the owner.** In the game, type `/myid` in the chat: it shows your account's id (only to you). On the
server, add `AFTERWISH_ADMINS=<that id>` to `/etc/afterwish.env` (several: comma between) and restart. Ids are
not secret, but only put your own there.

**What happens with nobody awake:**
- Chat is filtered on the server: listed words are starred, links removed, the same line a third time in half a
  minute is dropped. Five filtered lines in an hour close the chat to that player for ten minutes.
- A hero's name and the name shown in Haven keep the same word list; a refused name asks for another.
- Any player can **Mute** another (their card: click the player). It hides them for that player only.
- Any signed-in player can **Report** another, with a reason. Three different accounts reporting the same one
  within a day mute it for 24 hours, at once.

**What you do** (in the game's chat; nobody else sees these lines):

| Type | It does |
|---|---|
| `/reports` | the last 8 reports: who, for what, and their last lines |
| `/mute Name 24 reason` | no chat for 24 hours (they can still play) |
| `/unmute Name` | lifts a mute, the automatic one too |
| `/kick Name` | removes them now; they can join again |
| `/ban Name 7 reason` | suspended for 7 days: cannot join, told until when and why |
| `/unban #id` | lifts a suspension |
| `/stats` | accounts, played today and this week, and the share that came back after 1, 7 and 30 days |
| `/say text` | a line to everyone, as the game |

`Name` is a hero online now (quotes if it has a space). For someone offline use `#` and their account id, which
every report shows. A suspension deletes nothing: the account and its heroes are untouched and the player is told
so. The owner's own accounts cannot be suspended or auto-muted. Everything done is kept on the account
(`mod.log` in `accounts.json`); reports are in `/var/lib/afterwish/reports.jsonl`, one line each.

**Changing the word list:** `src/net/modtext.js` (kept in rot13 so the file does not read as what it filters);
ask Claude, it ships with the next release.

**Deleting an account on request** (the Privacy page promises this): there is no command, on purpose. Stop the
server, remove the account's entry from `accounts.json` and its `chars/<id>.json`, start it again. Take a backup
first (`deploy/backup.sh`).

## 4e. Leaving the game to run by itself

Written 22 December 2026, for a break from development until about May 2027. With no releases, nothing changes on
the server: it does not update, and a game that is not updated does not break itself. What keeps turning without you:

| | How |
|---|---|
| The Weekly Echo, the Echo Gauntlet, Nightmare hunts, daily missions and bosses | by the date, as always |
| The festival | Frostlight to 5 January, then **Lantern Nights**: the first ten days of every month from February (festival.js `NIGHTS`) |
| Chat | filtered, with the automatic mute for reported players (4d) |
| The certificate | Caddy renews it |
| Backups | Two, with two different companies: Vultr's own daily backups of the whole server (the plan in section 7: **keep them switched on**), and the daily copy to the studio's Google Drive (4f). `backup.sh` itself only runs before an update |
| The feedback folder | capped (4b) |

**Keep the passcode on.** A public server needs someone reading reports and appeals; with nobody there, keep it to
people you would hand the passcode to.

**Once a month, five minutes** (a phone is enough for the first three):
1. Open `https://play.stunnedgames.net/health`. It should load, with `"ok":true`. Once 4f is set up it also shows
   `"offsite":{"ok":true,"hours":...}`: `hours` should be under 30. Over that, or `"ok":false`, the daily copy has
   stopped (most often the Google sign-in was removed): run `offsite-setup.sh` again.
2. Vultr: the bill was paid, backups still on. GitHub and Vultr 2FA still work.
3. GitHub → Actions: the nightly "Playtest" run. GitHub switches scheduled runs off after 60 days with no commits
   and emails you; that is harmless (it is a check, not the game). Turn it back on when you return.
4. If you can sign in to the server: `df -h /` (under 80% used) and `journalctl -u afterwish --since "-7d" | grep -ci error`.

**If it goes down while you are away:** `systemctl restart afterwish` fixes nearly everything (section 5). If the
whole server is gone, Vultr → the server → Backups → restore the newest; the address stays the same.

**When you come back:** `git pull`, `npm ci`, `npm test` before anything else. Tests that read the date were run on
a clock set to March 2027 before the break (2.18.0), so a red test then is a real change, not the calendar.

## 4f. The daily copy to Google Drive (2.18.1)

Every copy of the players' data used to live with Vultr (the disk, and Vultr's backups of it). Since 2.18.1 a
fresh copy also goes to the studio's Google Drive every day at 03:23 Singapore time: folder **Afterwish backups**,
files `afterwish-<date>-daily.tar.gz`, kept 90 days and never fewer than the newest 30. Accounts and heroes only
(no feedback uploads); a few hundred kilobytes each.

**Set it up, once** (about ten minutes; the game's setup page has the same steps with buttons):

1. *A Google client of your own.* rclone's shared one stopped working in 2026, so Google needs to see a client
   that is yours. Signed in as the **studio** account (the Workspace one, so the app can be "Internal": no review,
   and its sign-in does not run out after a week as a test app's does):
   - https://console.cloud.google.com → project picker → **New project**, name `Afterwish backups`, organisation
     `stunnedgames.net`. Use a new project, not the one the game's sign-in uses: that one has to stay "External"
     for players.
   - **APIs & Services → Library** → search *Google Drive API* → **Enable**.
   - **Google Auth Platform → Get started**: app name `Afterwish backups`, your support email, audience
     **Internal**, your contact email, agree, Create.
   - **Clients → Create client** → type **Desktop app** → Create. Leave the box with the **Client ID** and
     **Client secret** open.
2. *On your own computer*, open a terminal to the server this way (the extra part lets Google's sign-in page open
   in your browser):
   ```
   ssh -L 53682:localhost:53682 root@play.stunnedgames.net
   ```
3. *In that terminal:*
   ```
   bash /opt/afterwish/game-server/deploy/offsite-setup.sh
   ```
   Paste the client ID, then the secret (it does not show as you paste). Open the link it prints, sign in as the
   studio account, **Allow**. It sends the first copy, sets the daily run, and says Done.

The secret is typed on the server and stays in root's rclone file there (`rclone config file` says where). It
never goes in the repo, a chat or an issue. The access asked for is `drive.file`: rclone can see only the files it
put in Drive itself, nothing else of yours.

| To... | Do (on the server, as root) |
|---|---|
| see what is in Drive | `bash /opt/afterwish/game-server/deploy/offsite.sh --check`, or `offsite` on `/health` |
| send a copy now | `bash /opt/afterwish/game-server/deploy/offsite.sh` |
| read its log | `tail -30 /var/log/afterwish-offsite.log` |
| stop it | `rm /etc/cron.d/afterwish-offsite` |
| bring a copy back | download it from Drive, `scp` it to the server, then the steps at the top of `backup.sh` |

**When the Workspace plan ends** (the contract runs to 28 November 2027, set not to renew): the Drive goes with
it, and the copies in it. Before then, either keep Workspace, or point the copy somewhere else: any place rclone
can write works (`OFFSITE_REMOTE="name:folder"` in the cron line, after `rclone config` for that place). `/health`
will show the copy failing if this is forgotten.

## 4a. Sign-in and online characters (0.57)

With sign-in set up, a server world keeps each player's characters itself: players sign in with Google
(or Discord), bring their characters over **once** from the browser with the most progress, and from
then on their saves live on the server (`/var/lib/afterwish`, covered by the server's backups). The
browser's copy is never trusted, so an edited save cannot get in. Playing alone or in a friend's room
never needs an account.

**Settings** (`/etc/afterwish.env`, then `systemctl restart afterwish`):

| Setting | What it is |
|---|---|
| `GOOGLE_CLIENT_ID` | the Google sign-in client id (ends in `.apps.googleusercontent.com`; public) |
| `DISCORD_CLIENT_ID` | the Discord app's id (public) |
| `DISCORD_CLIENT_SECRET` | the Discord app's secret: **only ever in this file**, never in the repo or a chat |
| `PUBLIC_URL` | this server's address, e.g. `https://play.stunnedgames.net` (Discord sends players back here) |
| `ACCOUNTS` | leave unset (sign-in required once set up), or `optional` to also let unsigned players bring their own |

Sign-in turns on as soon as Google (or Discord) is set. Players then see "Your account" under Server world.

**Google (the main one):**
1. https://console.cloud.google.com → pick or create a project (e.g. "Afterwish").
2. Google Auth Platform → Branding: app name "Afterwish", support email, home page
   `https://afterwish.stunnedgames.net`. Audience: External. While it says "Testing", only the test
   users you add can sign in (fine for the beta: add your friends' Gmail addresses); "Publish app" opens
   it to everyone (the game only asks for the basic profile, which needs no review).
3. Clients → Create client → Web application. Authorized JavaScript origins:
   `https://afterwish.stunnedgames.net` (no redirect URI needed). Create, and copy the **Client ID**.
4. On the server: add `GOOGLE_CLIENT_ID=...` to `/etc/afterwish.env`, restart.

**Discord (second way in, and for linking):**
1. https://discord.com/developers/applications → New Application ("Afterwish").
2. OAuth2 → Redirects → add `https://play.stunnedgames.net/auth/discord/callback` → Save.
3. Copy the **Client ID**; Reset Secret and copy the **Client Secret** straight into the server's file:
   `DISCORD_CLIENT_ID=...`, `DISCORD_CLIENT_SECRET=...`, `PUBLIC_URL=https://play.stunnedgames.net`.
   Restart. (If the secret ever leaks, Reset Secret again and update the file.)

**For each new server:** the same Google client works (add nothing); in Discord add the new server's
`/auth/discord/callback` redirect. Each server keeps its own accounts.

**Playing alone (0.57.1):** signed-in players can play their online character with nobody else
around (a private Haven, `town~<pid>`, off the player list, no chat). They still count toward
`MAX_PLAYERS`, and each one is a world copy on the server: watch `/health` `copies` and `stepMs`.

**Checks:** `https://play.../health` shows `"accounts":"required"`. Accounts live in
`/var/lib/afterwish/accounts.json` (sign-in tokens only as hashes) and `chars/<id>.json`.

## 4b. The playtest (1.86)

A server world is a playtest unless `/etc/afterwish.env` says `PLAYTEST=off`. While it is one:

- every hero who joins gets the **Playtester** title (theirs to keep, worn from the Titles list);
- a **Send feedback** button shows at the top left of the screen. Testers pick a kind (a bug, confusing, an
  idea, loved it) and write a few words; the server adds who, where, which level and class, and the game adds
  the frame rate, the screen size, the graphics setting and the quest being followed. One every 20 seconds at
  most, 1,200 characters each;
- when a tester leaves, one line goes in the log: how long they stayed, the levels they went from and to, the
  places they went, where they stopped, what felled them, which quests and bosses they finished, and which
  quests were still open.

Both are kept next to the accounts, in `/var/lib/afterwish/`: `feedback.jsonl` and `sessions.jsonl`, one
JSON line per entry. Nothing else is recorded. To read them as a report:

```
node /opt/afterwish/tools/playtest-report.mjs /var/lib/afterwish > /root/playtest-report.md
less /root/playtest-report.md
```

The report gives the visits and testers, the median visit length, how far testers got, where visits ended,
the quests open when they stopped (the likeliest walls), what felled them, the classes played and everything
testers wrote, grouped by kind and newest first.

### Pictures and clips with feedback (1.103)

The Send feedback window can attach up to four files: a screenshot of the game, a picture the tester picks or
pastes, a recording of up to 20 seconds. They are kept in `/var/lib/afterwish/feedback-files/`, named by the
server (`20261213-031945-582fb03f6d09.jpg`), and the feedback's line in `feedback.jsonl` lists them (`files`).
The report prints the names under each feedback.

- Only PNG, JPEG and WebP pictures and WebM and MP4 clips are kept, told by their first bytes. A picture is 3 MB
  at most (the game shrinks it to 1920 on its long side first), a clip 16 MB.
- A file can only be sent by someone playing: the game is given a ticket over its own connection, good for four
  files and fifteen minutes. Six tickets an hour for one player.
- The server never sends these files back out: there is no address that serves them. They are read on this
  machine, or copied off it.
- The folder is kept under `FEEDBACK_MAX_MB` megabytes (1500 unless `/etc/afterwish.env` says otherwise): the
  oldest files go first. Nothing is written when the disk has under 1 GB free. `FEEDBACK_FILES=off` (and a
  restart) stops files being taken at all; the words still send.

To look at them, copy the folder to your own computer (run this on your computer, not the server):

```
scp -r root@YOUR_SERVER:/var/lib/afterwish/feedback-files ./feedback-files
```

Or have the server copy new files to a folder in your Google Drive, so they open in the browser. This uses
`rclone`, which signs in to Drive as you (so the files count against your own Workspace storage, and nobody
else sees them). You do the sign-in yourself, once; the key it stores stays on the server:

```
bash /opt/afterwish/game-server/deploy/offsite-setup.sh    # connects Drive (section 4f has the steps); skip if 4f is done
rclone copy /var/lib/afterwish/feedback-files drive:"Afterwish feedback"     # try it once
( crontab -l 2>/dev/null; echo '*/10 * * * * rclone copy --max-age 2d /var/lib/afterwish/feedback-files drive:"Afterwish feedback" >/dev/null 2>&1' ) | crontab -
```

`copy` only ever adds to the Drive folder: a file pruned on the server stays in Drive. The game server itself
holds no Google key and never talks to Google.

Bringing a character over from a browser save is **closed**: online characters start fresh, so everyone in
the playtest starts level with everyone else. `IMPORT=on` in `/etc/afterwish.env` (and a restart) opens it
again.

Before a playtest starts: keep the passcode, and share it only in the testers' own channel, never in a public
post. After it: set `PLAYTEST=off` to stop new titles and the logs, and copy or delete the two files.



| To... | Do (on the server, as root) |
|---|---|
| see if it is running | `systemctl status afterwish --no-pager`, or open `/health` |
| watch its log | `journalctl -u afterwish -f` (Ctrl+C to stop) |
| restart it | `systemctl restart afterwish` |
| change the passcode or limits | `nano /etc/afterwish.env`, then restart |
| read the playtest | `node /opt/afterwish/tools/playtest-report.mjs /var/lib/afterwish \| less` (see 4b) |
| update it by hand | `bash /opt/afterwish/game-server/deploy/update.sh` |
| undo a bad update | revert the commit on GitHub (the next update installs the revert) |
| see the HTTPS side | `journalctl -u caddy --no-pager | tail -30` |

Keep 2FA (with a backup method) on Vultr and GitHub, and never share the private halves of the SSH
keys (`id_ed25519`, `afterwish_deploy`).

## 6. When something goes wrong

- **"dubious ownership" in an update:** run `git config --global --add safe.directory /opt/afterwish`
  once on that server (new setups do this themselves).
- **Vultr says Pending for long:** check email and Billing for a verification or payment step; try
  `ssh` anyway (the list lags).
- **`/health` does not load:** DNS not there yet (wait), or the certificate failed: Caddy's log (above).
- **"different versions of the game":** players reload with Ctrl+F5 (the site and the server update
  together on each push).
- **Server shows "not answering" in the list:** `systemctl status afterwish`; then its log.
- **Laggy for everyone:** `/health` `stepMs`/`worstMs` (section 2); `htop` for anything else using the CPU.

## 7. Servers

| Id | Name | Address | IP | Region | Plan | Since |
|---|---|---|---|---|---|---|
| sg1 | Haven | play.stunnedgames.net | 45.77.41.185 | Singapore (Vultr) | vhp-1c-1gb, $6 + backups $1.20/mo | 2026-11-18 |

## The site is new and the server is not
`version.json`'s `net` on the site and `/health` on the server must be the same. The server updates only when a push touches the rules (`src/sim`, `src/net`, ...). If that push failed its tests and the fix touched only a test, start it by hand: `gh workflow run game-server.yml --ref main`.
