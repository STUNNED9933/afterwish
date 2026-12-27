// (2.6.8) The Afterwish desktop app: the main way to play. Ko Ko, 19 Dec 2026: "lets make steam the main method of
// login, with the desktop version as the main place for the player base with the web version as the side".
//
// The game's files ship inside the app (Steam installs them: its review asks that nothing needed to start comes from
// elsewhere) and are served as afterwish://local/. The game plays online only, on play.stunnedgames.net, and signs in
// with Steam: a small window opens Steam's own sign-in page. Bringing a Google or Discord account's heroes opens the
// website in the player's own browser (Google will not sign in inside an app's window).
const { app, BrowserWindow, Menu, protocol, session, shell, net } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, 'game');
const HOME = 'afterwish://local/';
const SITE = 'https://afterwish.stunnedgames.net/';
// Where the Steam sign-in window may go: Steam's sign-in, and the server's page that hands the answer back.
const SIGNIN = [/^https:\/\/steamcommunity\.com\/(openid|login)\b/, /^https:\/\/store\.steampowered\.com\/login\b/, /^https:\/\/play\.stunnedgames\.net\/auth\/steam\//, /^about:blank$/];
const safe = { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, webviewTag: false };
let main;

protocol.registerSchemesAsPrivileged([{ scheme: 'afterwish', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
app.setAppUserModelId('STUNNEDGames.Afterwish');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => focus(main));
// (2.74.0) A laptop with two graphics chips: the strong one, without anyone having to find the setting for it (a web page cannot ask for that; an app can)
app.commandLine.appendSwitch('force_high_performance_gpu');
  app.whenReady().then(start).catch((err) => {
    require('electron').dialog.showErrorBox('Afterwish could not start', err.message);
    app.quit();
  });
}
app.on('window-all-closed', () => app.quit());

function focus(win) {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

/** The game's own files, and nothing outside its folder. */
function local(request) {
  const url = new URL(request.url);
  const fail = () => new Response('Not found', { status: 404 });
  if (url.host !== 'local' || url.username || url.password || !['GET', 'HEAD'].includes(request.method)) return fail();
  let rel;
  try { rel = decodeURIComponent(url.pathname.slice(1)) || 'index.html'; } catch { return fail(); }
  if (rel.split('/').some((part) => !part || /^\.+$/.test(part) || /[\\:\x00-\x1f]/.test(part))) return fail();
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return fail();
  const headers = new Headers();
  if (request.headers.has('Range')) headers.set('Range', request.headers.get('Range'));
  return net.fetch(pathToFileURL(file).href, { method: request.method, headers }).catch(fail);
}

function protect(s) {
  // full screen and the mouse lock a game wants; nothing else (camera, microphone, location, notifications...)
  const ok = new Set(['fullscreen', 'pointerLock']);
  s.setPermissionRequestHandler((_wc, permission, cb) => cb(ok.has(permission)));
  s.setPermissionCheckHandler((_wc, permission) => ok.has(permission));
  s.on('will-download', (e, item) => {
    // the game's own exports (a save backup, a report) only
    if (!item.getURL().startsWith('blob:') || !/\.(json|txt)$/i.test(item.getFilename())) e.preventDefault();
  });
}

function gameWindow(s) {
  const win = new BrowserWindow({
    title: 'Afterwish', backgroundColor: '#101521', width: 1440, height: 900, minWidth: 960, minHeight: 620,
    icon: path.join(ROOT, 'icon-192.png'), show: false, webPreferences: { ...safe, session: s },
  });
  win.webContents.on('will-prevent-unload', (event) => {
    const answer = require('electron').dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Stay', 'Leave game'], cancelId: 0, defaultId: 0, message: 'Leave your current game?' });
    if (answer === 1) event.preventDefault();
  });
  win.once('ready-to-show', () => focus(win));
  // the game page stays the game page
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) e.preventDefault(); });
  win.webContents.on('will-redirect', (e, url) => { if (!url.startsWith(HOME)) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, key) => {
    if (key.type === 'keyDown' && (key.key === 'F11' || (key.alt && key.key === 'Enter'))) {
      e.preventDefault();
      if (!key.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
    }
  });
  win.webContents.setWindowOpenHandler(({ url, frameName }) => {
    // the Steam sign-in popup (online.js providerPopup opens about:blank named afterwish-steam, then sends it to Steam)
    if (frameName === 'afterwish-steam' && SIGNIN.some((re) => re.test(url))) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 720, height: 820, title: 'Sign in with Steam', autoHideMenuBar: true, backgroundColor: '#171a21', webPreferences: { ...safe, session: s } } };
    }
    // the website (bringing a Google or Discord account over, the feedback page...): the player's own browser
    if (url.startsWith(SITE)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('did-create-window', (child) => {
    child.setMenu(null);
    const keep = (e, url) => { if (!SIGNIN.some((re) => re.test(url))) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } };
    child.webContents.on('will-navigate', keep);
    child.webContents.on('will-redirect', keep);
    child.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  });
  return win;
}

async function start() {
  Menu.setApplicationMenu(null);
  const s = session.defaultSession;
  protect(s);
  s.protocol.handle('afterwish', local);
  main = gameWindow(s);
  main.on('closed', () => { main = null; app.quit(); });
  await main.loadURL(HOME);
}
