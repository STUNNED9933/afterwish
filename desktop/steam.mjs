// Generate a SteamPipe preview only. Never store credentials or upload.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [app,depot]=process.argv.slice(2);
if (![app,depot].every(id=>/^[1-9][0-9]{0,9}$/.test(id) && Number(id)<=0xffffffff))
  throw Error('Pass the numeric Steam App ID and Windows Depot ID.');
const root=fileURLToPath(new URL('../out/desktop/',import.meta.url));
const target=path.join(root,'Afterwish');
for (const item of ['Afterwish.exe','resources/app/game/models/avatars.bin'])
  fs.accessSync(path.join(target,item));
const version=JSON.parse(fs.readFileSync(path.join(target,'resources/app/package.json'))).version;
const config=path.join(root,'steam');
fs.mkdirSync(path.join(config,'cache'),{recursive:true});
fs.writeFileSync(path.join(config,'app_build.vdf'),`"AppBuild"
{
  "AppID" "${app}"
  "Desc" "Afterwish ${version} Windows x64"
  "Preview" "1"
  "ContentRoot" "..\\Afterwish"
  "BuildOutput" "cache"
  "Depots"
  {
    "${depot}" "depot_windows.vdf"
  }
}
`);
fs.writeFileSync(path.join(config,'depot_windows.vdf'),`"DepotBuild"
{
  "DepotID" "${depot}"
  "FileMapping"
  {
    "LocalPath" "*"
    "DepotPath" "."
    "Recursive" "1"
  }
}
`);
console.log('SteamPipe preview scripts written in',config);
