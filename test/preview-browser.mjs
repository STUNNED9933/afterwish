// Exercise the local HTTP launcher and its startup failure screen in fresh profiles.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const win = process.platform==='win32';
const url = 'http://127.0.0.1:8176/';
const server = spawn(win ? 'python' : 'python3',['-I','scripts/preview.py','--no-browser'],{windowsHide:true});
try {
  await new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error('Preview did not start')),12000);
    server.on('error',reject);
    server.stderr.on('data',data=>console.error(data.toString().slice(0,200)));
    server.on('exit',code=>{ clearTimeout(t);reject(Error('Preview exited '+code)); });
    server.stdout.on('data',data=>{ if (data.toString().includes(url)) { clearTimeout(t);resolve(); } });
  });
  for (const mode of ['returning','normal','no-webgl','missing-script']) {
    const b=await chromium.launch({
      executablePath:process.env.CHROME_PATH || (win?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
      args:mode==='no-webgl' ? ['--disable-webgl'] : [],
    });
    try {
      const p=await b.newPage();
      await p.route('**/*',r=>{
        const target=r.request().url();
        if (!target.startsWith(url) || (mode==='missing-script' && new URL(target).pathname==='/game.js')) return r.abort();
        return r.continue();
      });
      if (mode==='returning') await p.addInitScript(()=>{
        localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({cls:'rogue', char:'shadowdancer', graphics:'lowest', muted:true, openingSeen:true, sizesTold:true, tutSeen:['bag']}));
        localStorage.setItem('stunned-arena-save-v1-shadowdancer',JSON.stringify({v:2, key:'shadowdancer', cls:'rogue', path:'shadowdancer', name:'Ari', level:31, spec:'shadowdancer', tut:['move','bag'], appearance:{eyes:2,style:3}}));
      });
      p.on('pageerror',err=>console.error(err.stack?.slice(0,380)));
      await p.goto(url,{waitUntil:'domcontentloaded'});
      if (mode==='normal' || mode==='returning') {
        await p.waitForFunction(()=>document.querySelector('#boot [role=alert]') || (window.game?.scene && !game.scene.state().load),null,{timeout:45000});
        assert.equal(await p.locator('#boot [role=alert]').count(),0);
        if (mode==='returning') {
          assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen),['bag','move']);
          assert.equal(await p.evaluate(()=>game.world.player.charName),'Ari');
        }
        assert.equal(await p.evaluate(()=>game.mode),'title');
        if (mode==='returning') {
          await p.locator('#btn-explore').click();
          await p.locator('#chars .ch-start').click();
          await p.waitForFunction(()=>game.mode==='play' && !game.scene.state().load && game.renderer.hero.fitting?.sculpt, null, {timeout:90000});
          assert.ok(await p.evaluate(()=>game.renderer.hero.fitting.sculpt.attributes.awSurface.count>0));
          await p.evaluate(()=>{
            const world=game.world, command=world.command.bind(world);
            window.moves=[];
            world.command=c=>{ if (c.type==='attackMove') window.moves.push(c); return command(c); };
            window.addEventListener('contextmenu',e=>window.prevented=e.defaultPrevented);
          });
          await p.keyboard.down('Shift');
          await p.mouse.click(735,425,{button:'right'});
          await p.keyboard.up('Shift');
          const {moves,prevented}=await p.evaluate(()=>({moves:window.moves,prevented:window.prevented}));
          assert.equal(moves.length,1);
          assert.ok(Number.isFinite(moves[0].x) && Number.isFinite(moves[0].z));
          assert.equal(prevented,true);
          console.log('Chrome passed: Shift + right-click attack-move');
        }
      } else {
        const alert=p.locator('#boot [role="alert"]');
        assert.match(await alert.innerText({timeout:15000}),mode==='no-webgl'?/WebGL 2/:/files did not load/);
        assert.equal(await alert.getByRole('button',{name:'Retry'}).isVisible(),true);
      }
      console.log('Chrome passed:', mode);
    } finally { await b.close(); }
  }
} finally { server.kill(); }
