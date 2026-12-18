// Test the actual packaged executable with a fresh profile. Never contact live accounts.
import { _electron } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const out=fileURLToPath(new URL('../out/desktop/',import.meta.url));
const profile=fs.mkdtempSync(path.join(out,'test-'));
const launch=()=>_electron.launch({executablePath:path.join(out,'Afterwish','Afterwish.exe'),
  args:['--user-data-dir='+profile],timeout:30000});
let app;
try {
  app=await launch();
  let p=await app.firstWindow();
  p.on('pageerror',e=>console.error(e.message.slice(0,140)));
  p.on('console',m=>{if (m.type()==='error') console.log(m.text().slice(0,100));});
  console.log('Desktop',p.url());
  await p.waitForFunction(()=>window.game?.mode==='title',null,{timeout:60000});
  assert.equal(await p.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await p.evaluate(async()=> (await fetch('/%2e%2e%2fmain.cjs')).ok),false);
  assert.equal(await p.evaluate(()=>window.open('https://example.invalid')===null),true);
  await p.waitForFunction(()=>!game.scene.state().load);
  await p.waitForTimeout(900);
  await p.screenshot({path:path.join(out,'title.png')});
  await p.locator('#move-saves').click();
  assert.ok(await p.locator('#btn-import-file').isVisible());
  await p.locator('#btn-transfer-close').click();
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1024,640));
  await p.waitForTimeout(400);
  await p.screenshot({path:path.join(out,'compact.png')});
  await p.locator('#move-saves').click({trial:true});
  // Stub the production origin inside the world partition, including its
  // return path. This test never signs in or sends traffic to the live game.
  await app.evaluate(({session})=>{
    const s=session.fromPartition('persist:world');
    s.protocol.handle('https',request=>new Response('<title>Test world</title>Account window',{
      headers:{'Content-Type':'text/html'}
    }));
  });
  const world=app.waitForEvent('window');
  await p.locator('#play-live').click();
  const remote=await world;
  await remote.waitForURL('https://afterwish.stunnedgames.net/');
  assert.equal(await remote.title(),'Test world');
  assert.equal(await remote.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await remote.evaluate(()=>window.open('https://example.invalid')===null),true);
  const popup=app.waitForEvent('window');
  await remote.evaluate(()=>{
    const auth=window.open('about:blank','afterwish-steam','width=640,height=800');
    auth.location.href='https://steamcommunity.com/openid/login';
  });
  const steam=await popup;
  await steam.waitForURL('https://steamcommunity.com/openid/login');
  assert.equal(await steam.evaluate(()=>typeof window.require),'undefined');
  await steam.evaluate(()=>{location.href='https://play.stunnedgames.net/auth/steam/callback';});
  await steam.waitForURL('https://play.stunnedgames.net/auth/steam/callback');
  await steam.close();
  await remote.close();
  await p.bringToFront();
  await p.evaluate(()=>{
    localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({cls:'rogue',char:'shadowdancer',graphics:'lowest',muted:true,openingSeen:true,sizesTold:true,tutSeen:['bag']}));
    localStorage.setItem('stunned-arena-save-v1-shadowdancer',JSON.stringify({v:2,key:'shadowdancer',cls:'rogue',path:'shadowdancer',name:'Ari',level:31,spec:'shadowdancer',tut:['move','bag'],appearance:{eyes:2,style:3}}));
  });
  await app.close();
  app=await launch();
  p=await app.firstWindow();
  await p.waitForFunction(()=>window.game?.mode==='title',null,{timeout:60000});
  await p.locator('#play-local').click();
  await p.waitForFunction(()=>game.stage.sculpted>0,null,{timeout:90000});
  assert.equal(await p.evaluate(()=>game.world.player.charName),'Ari');
  await p.screenshot({path:path.join(out,'select.png')});
  await p.locator('#chars .ch-start').click();
  await p.waitForFunction(()=>game.mode==='play'&&!game.scene.state().load&&game.renderer.hero.fitting?.sculpt,null,{timeout:90000});
  await p.evaluate(()=>{
    const w=game.world,command=w.command.bind(w);
    window.moves=0;
    w.command=c=>{if(c.type==='attackMove')window.moves++;return command(c)};
    window.addEventListener('contextmenu',e=>window.prevented=e.defaultPrevented);
  });
  await p.keyboard.down('Shift');
  await p.mouse.click(730,420,{button:'right'});
  await p.keyboard.up('Shift');
  await p.waitForTimeout(240);
  assert.deepEqual(await p.evaluate(()=>[window.moves,window.prevented]),[1,true]);
  // Exercise the native input handler. CDP keyboard injection bypasses it.
  const fullscreen=()=>app.evaluate(({BrowserWindow})=>{
    const wc=BrowserWindow.getAllWindows()[0].webContents;
    for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:'F11'});
  });
  await fullscreen();
  await p.waitForTimeout(800);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()),true);
  await fullscreen();
  console.log('Desktop passed: sandbox, local reload, model, attack-move and fullscreen.');
} catch (e) {
  console.log(String(e).slice(0,320));
  if (app?.windows().length) {
    const p=app.windows()[0];
    console.log(await p.evaluate(()=>document.body.innerText.slice(0,210)).catch(()=>p.url()));
    await p.screenshot({path:path.join(out,'error.png')}).catch(()=>{});
  }
  throw e;
} finally {
  if (app) {
    await app.evaluate(({BrowserWindow})=>{for (const win of BrowserWindow.getAllWindows())win.destroy()}).catch(()=>{});
    await app.close().catch(()=>{});
  }
}
