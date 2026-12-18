# Afterwish on Windows

## Online launcher for Steam

On Windows x64 run `npm run launcher:build` from the project root. The script uses the Windows .NET Framework C# compiler and the game's icons. It produces `out/desktop/Launcher/Afterwish.exe`. The build runs `Afterwish.exe --check` to detect a browser without opening a window.

The launcher opens https://afterwish.stunnedgames.net/ in a dedicated Chrome window. It tries Edge next, then the default browser if neither can start. It only opens that fixed URL. Google sign-in runs in the player's browser in accordance with [Google's OAuth policy](https://developers.google.com/identity/protocols/oauth2/policies#browsers). The launcher receives no Google or Steam tokens. Existing browser sessions depend on which browser and profile open. Sign in with the same Google account as on the website to access the same online roster, gear and wallet. Leave the online world before changing clients. No Steam linking, save import or Steam Cloud is required. The optional Steam OpenID experiment is disabled by default.

The launcher follows a new Afterwish window for the lifetime of the session when it can identify one. It exits after 30 seconds if it cannot identify a window, or immediately for the default-browser fallback. It never closes browser tabs. This is an online-only build and always runs the released site. Offline characters stay in their own app or browser profile.

## SteamPipe preview

Set the Windows launch executable to `Afterwish.exe` at the depot root. Pass the publisher's actual numeric IDs to the generator.

```powershell
npm run launcher:build
node desktop/steam.mjs $AppID $WindowsDepotID
```

The generator writes `app_build.vdf` and `depot_windows.vdf` in `out/desktop/steam`. The nonrecursive file mapping includes only the launcher executable. The generated configuration has Preview set to 1. No upload or promotion takes place. See [Valve's SteamPipe documentation](https://partner.steamgames.com/doc/sdk/uploading).

The local executable is unsigned. Confirm the browser launcher approach with Valve and disclose the internet, browser and third-party account requirements before release. Sign the executable before packaging. Test the depot on clean Windows installations with and without Chrome, Google sign-in, returning sessions, game exit, playtime and overlay behaviour on a private branch. The launcher does not integrate the Steamworks SDK, achievements or ownership checks.

## Offline development preview

```powershell
npm ci
npm --prefix desktop ci
npm run desktop:build
npm run desktop:test
```

Run `out/desktop/Afterwish/Afterwish.exe` with its bundled files. The first build downloads Electron if needed. F11 and Alt + Enter toggle fullscreen. Shift + right-click issues attack-move. **Play on this PC** uses the local build, assets and Electron's per-user profile. **Play online in browser** opens the released site in the system browser. The smoke test uses a temporary profile, intercepts the browser handoff, relaunches with a saved character and checks local gameplay. The web build remains available independently with `npm run build`.

To move offline characters, use **Move saves to another browser** in the browser or **Import or export local characters** in the desktop preview. Import replaces the destination's local characters and settings. Export a backup from the destination first. This does not migrate offline characters to an online account.
