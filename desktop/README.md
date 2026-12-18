# Afterwish for Windows

Run `out/desktop/Afterwish/Afterwish.exe`. Keep its DLLs, locales and resources alongside it. F11 and Alt + Enter toggle fullscreen. Shift + right-click issues an attack-move command.

**Play on this PC** runs the packaged game offline. All game assets are local. The app uses Electron's per-user Afterwish profile. It never reads Chrome or Firefox profiles. To bring offline characters over, open **Move saves to another browser** on the browser title screen and download a save file. Choose **Import or export local characters** in the desktop game, then load the file. Import replaces the destination's local characters and settings. Export a backup from the destination first if it already contains characters.

**Play online** opens the released site in a separate sandboxed window. Close it to return to the local game. The server and website determine which version and sign-in methods are available. Use the external browser option for Google sign-in. Website sessions, local characters and the desktop online window have separate storage. New local models reach online players when the corresponding web and server changes are released together.

## Build and test

On Windows x64 with Node and npm, run these commands in the project root.

```powershell
npm ci
npm --prefix desktop ci
npm run desktop:build
npm run desktop:test
```

The desktop install has its own lockfile. The first desktop build downloads the pinned Electron binary if needed. The web build still runs independently with `npm run build` and produces `dist`. The desktop build copies that game into the Windows package and adds only a desktop title menu and window controls. The packager rewrites the Windows icon and version information. This developer build is unsigned.

The smoke test launches the packaged executable with a temporary user profile, stubs the live website, checks window isolation, relaunches with a saved character and tests local gameplay. It does not sign in to a production account. Test real Discord login, overlay functionality and updates on a private Steam branch before releasing. Browser saves are separate from Steam Cloud.

## SteamPipe preparation

Create a Windows x64 depot in Steamworks and set the Windows launch executable to `Afterwish.exe` at the depot root. Use a clean build directory for a release. Pass the publisher's actual numeric IDs to the generator.

```powershell
node desktop/steam.mjs $AppID $WindowsDepotID
```

The generator writes `app_build.vdf` and `depot_windows.vdf` to `out/desktop/steam`. The recursive file mapping includes only the contents of `out/desktop/Afterwish`. Keep the test profiles, build cache, screenshots and scripts outside that folder. The generated SteamPipe configuration sets Preview to 1 and contains no branch promotion. It can be passed to SteamCMD's run_app_build for a manifest dry run with an authorized build account. See [Valve's SteamPipe documentation](https://partner.steamgames.com/doc/sdk/uploading).

No Steam credentials or partner SDK are required for local play. Steam authentication, cloud sync, achievements and ownership checks are separate integrations. Before distributing, review the bundled game credits and runtime licenses, sign the executable and verify the package through Steam on a clean Windows installation.
