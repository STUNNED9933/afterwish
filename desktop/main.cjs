// (19 Dec) Only the shipped build can use the local game origin. Remote
// accounts run in their own sandbox and session, with no native bridge.
const { app, BrowserWindow, Menu, protocol, session, shell, net } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, 'game');
const HOME = 'afterwish://local/';
const LIVE = 'https://afterwish.stunnedgames.net/';
const PLAY = 'https://play.stunnedgames.net';
const safe = { nodeIntegration:false, contextIsolation:true, sandbox:true, webSecurity:true, webviewTag:false };
let main, online;

protocol.registerSchemesAsPrivileged([{scheme:'afterwish', privileges:{
  standard:true, secure:true, supportFetchAPI:true, corsEnabled:true, stream:true
}}]);
app.setAppUserModelId('STUNNEDGames.Afterwish');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => focus(online || main));
  app.whenReady().then(start).catch(err => {
    require('electron').dialog.showErrorBox('Afterwish could not start',err.message);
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

function local(request) {
  const url = new URL(request.url);
  const fail = () => new Response('Not found',{status:404});
  if (url.host !== 'local' || url.username || url.password || !['GET','HEAD'].includes(request.method)) return fail();
  let rel;
  try { rel = decodeURIComponent(url.pathname.slice(1)) || 'index.html'; }
  catch { return fail(); }
  if (rel.split('/').some(part => !part || /^\.+$/.test(part) || /[\\:\x00-\x1f]/.test(part))) return fail();
  const file = path.resolve(ROOT,rel);
  if (!file.startsWith(ROOT+path.sep)) return fail();
  const headers = new Headers();
  if (request.headers.has('Range')) headers.set('Range',request.headers.get('Range'));
  return net.fetch(pathToFileURL(file).href,{method:request.method,headers}).catch(fail);
}
function protect(s) {
  s.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
  s.setPermissionCheckHandler(()=>false);
  s.on('will-download',(e,item)=>{
    if (!item.getURL().startsWith('blob:') || !/\.(json|txt)$/i.test(item.getFilename())) e.preventDefault();
  });
}
function windowFor(s,home) {
  const win=new BrowserWindow({
    title:'Afterwish',backgroundColor:'#101521',width:1440,height:900,minWidth:960,minHeight:620,
    icon:path.join(ROOT,'icon-192.png'),show:false,webPreferences:{...safe,session:s}
  });
  win.webContents.on('will-prevent-unload',event=>{
    const answer=require('electron').dialog.showMessageBoxSync(win,{
      type:'question',buttons:['Stay','Leave game'],cancelId:0,defaultId:0,
      message:'Leave your current game?'
    });
    if (answer===1) event.preventDefault();
  });
  win.once('ready-to-show',()=>focus(win));
  win.webContents.on('will-navigate',(e,url)=>{if (!url.startsWith(home)) e.preventDefault();});
  win.webContents.on('will-redirect',(e,url)=>{if (!url.startsWith(home)) e.preventDefault();});
  win.webContents.on('before-input-event',(e,key)=>{
    if (key.type==='keyDown' && (key.key==='F11' || (key.alt && key.key==='Enter'))) {
      e.preventDefault();
      if (!key.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
    }
  });
  return win;
}
function liveWindow() {
  if (online) return focus(online);
  const win=online=windowFor(session.fromPartition('persist:world'),LIVE);
  win.on('closed',()=>{online=null;focus(main);});
  win.webContents.setWindowOpenHandler(({url,frameName})=>{
    if (url==='about:blank' && ['afterwish-discord','afterwish-steam'].includes(frameName))
      return {action:'allow',overrideBrowserWindowOptions:{webPreferences:safe}};
    return {action:'deny'};
  });
  win.webContents.on('did-create-window',(popup,{frameName})=>{
    const hosts = frameName==='afterwish-steam'
      ? [PLAY,'https://steamcommunity.com','https://login.steampowered.com','https://store.steampowered.com']
      : [PLAY,'https://discord.com'];
    const allowed=(e,url)=>{
      if (!hosts.includes(new URL(url).origin)) e.preventDefault();
    };
    popup.webContents.on('will-navigate',allowed);
    popup.webContents.on('will-redirect',allowed);
    popup.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  });
  win.loadURL(LIVE).then(()=>main.hide()).catch(()=>{
    if (!win.isDestroyed()) win.close();
    require('electron').dialog.showMessageBox(main,{message:'Could not reach the online world. Check your connection or play locally.'});
  });
}
async function start() {
  Menu.setApplicationMenu(null);
  const s=session.defaultSession;
  protect(s);
  protect(session.fromPartition('persist:world'));
  s.protocol.handle('afterwish',local);
  // The bundled copy is playable without any server, including on first run.
  s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_info,cb)=>cb({cancel:true}));
  main=windowFor(s,HOME);
  main.webContents.setWindowOpenHandler(({url})=>{
    if (url===LIVE) liveWindow();
    if (url===LIVE+'#browser') shell.openExternal(LIVE);
    return {action:'deny'};
  });
  main.on('closed',()=>{main=null;app.quit();});
  await main.loadURL(HOME);
}
