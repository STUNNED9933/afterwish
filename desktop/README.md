# Afterwish on Windows

## The desktop app (2.6.8): the main way to play

Ko Ko, 19 Dec 2026: Steam is the main way to sign in, the desktop app is where the players are, and the website is
the side door.

```powershell
npm ci
npm --prefix desktop ci
npm run build
npm run desktop:build      # out/desktop/Afterwish/Afterwish.exe, and a zip of it
npm run desktop:test       # on Linux: xvfb-run -a npm run desktop:test
```

`desktop:build` works on Windows, Linux or macOS (away from Windows it downloads Electron's Windows runtime). The app
ships the game's files (Steam installs everything needed to start, as its review asks) and serves them as
`afterwish://local/`. It plays online only, on play.stunnedgames.net; the server always allows that origin.

Signing in:
- **Sign in with Steam** opens Steam's own sign-in page in a small window (Steam OpenID: no key or app id needed). The
  window may only go to Steam and the server's `/auth/steam/` pages.
- A Steam account **new to the server** is asked first: *start as a new player* (a new account), or *I played with
  Google or Discord*. The second gives a one-time code and opens the website in the player's own browser; they sign in
  there as before, the website claims the code, and the app (which alone holds the code's secret) is signed in to the
  account with their heroes. Nothing is merged or deleted (`game-server/link.mjs`, `test/steamlink.test.mjs`).
- A Steam account with no heroes can still bring an old account later (Account: *Bring heroes from a Google or Discord
  account*). One with heroes of its own is never folded into another.
- Google refuses to sign in inside an app's window, so the app never shows Google or Discord.

**Quit Afterwish** is in the pause menu (Steam's review asks that players can quit from an in-game menu). F11 or
Alt + Enter toggle full screen.

Still to do before release: the Steam App ID and depot; Steamworks itself (overlay, achievements, signing in without a
window via session tickets: that needs the publisher Web API key on the server, added by Ko Ko as a secret, never in
the repo); signing the executable; selling through the Steam Wallet if the Cash Shop ever sells.

## SteamPipe preview

```powershell
npm run desktop:build
node desktop/steam.mjs $AppID $WindowsDepotID
```

Writes `app_build.vdf` and `depot_windows.vdf` in `out/desktop/steam` for the whole `out/desktop/Afterwish` folder,
with Preview set to 1. No upload. See [Valve's SteamPipe documentation](https://partner.steamgames.com/doc/sdk/uploading).

## The browser launcher (before 2.6.8)

`npm run launcher:build` still makes `out/desktop/Launcher/Afterwish.exe`, which opens the website in a Chrome or
Edge window. It downloads the game from the website, which Steam's review does not allow, so it is kept only for
testing.
