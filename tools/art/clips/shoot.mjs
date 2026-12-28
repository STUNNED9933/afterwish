// One path's film for the creation page, stepped frame by frame in the real game: node tools/art/clips/shoot.mjs '{json scene}' (DIST=dist W=960 H=540), then ffmpeg over its frames (README, 2.68.2)
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path';
const root=process.env.DIST||'dist'; const S=JSON.parse(process.argv[2]); const {out,cls,spec,map,level=200,z0=0.72,z1=0.62,secs=2.4,every=1}=S;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await b.newPage({viewport:{width:+(process.env.W||1600),height:+(process.env.H||900)}}); page.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,300))); page.on('console',m=>{if(m.type()==='warning'||m.type()==='error'){const t=m.text(); if(!/GL Driver|WebGL|Failed to load/.test(t)) console.log('LOG',t.slice(0,200));}});
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+decodeURIComponent(u.pathname)); if(u.hostname!=='g.local'||!fs.existsSync(f)) return r.abort(); return r.fulfill({path:f});});
await page.addInitScript(()=>{ window.__noWarm=true; localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'high',muted:true,openingSeen:true,sizesTold:true,questTrail:false}));
 const rn=performance.now.bind(performance); let now=0; const q=[]; performance.now=()=>window.__hold?now:rn(); window.__real=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=f=>{ if(window.__hold){q.push(f);return q.length;} return window.__real(f); };
 window.__sync=()=>{now=rn()+20;}; window.__holdOn=()=>{now=rn();window.__hold=true;}; window.__step=(n)=>{ for(let i=0;i<n;i++){ now+=1000/60; const c=q.splice(0); for(const f of c) f(now);} }; });
await page.goto('http://g.local/index.html'+(process.env.Q||'')); await page.waitForFunction(()=>window.game,null,{timeout:300000});
await page.evaluate(([cls,spec,map,LV])=>game.realmMake({cls,spec,level:+LV,gear:'typical',story:'done'},{map}),[cls,spec,map,level]);
await page.waitForFunction(()=>game.mode==='play'&&game.renderer.hero&&game.renderer.hero.rig,null,{timeout:400000}); await page.waitForFunction((m)=>game.world&&game.world.map&&game.world.map.id===m,map,{timeout:300000});
await page.waitForFunction(()=>document.getElementById('boot').classList.contains('gone'),null,{timeout:300000}); await page.waitForTimeout(5000);
await page.addStyleTag({content:'#hud,.hud,#abilities,#realm-bar,.realm-bar,#banner,#hint,#feed,#menu-dock,.labels{opacity:0!important}'});
await page.evaluate(()=>{ const G=game.renderer; for(const o of [G.post,G.renderer]) if(o&&o.render){ const f=o.render.bind(o); o.render=(...a)=>{ if(!window.__skip) return f(...a); }; } });

fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out,{recursive:true});
await page.waitForFunction(()=>game.world.time>1.2,null,{timeout:200000}).catch(()=>{});
await page.evaluate((S)=>{ const w=game.world,p=w.player,R=game.renderer; w.command({type:'autoTalents'}); w.castDoom=()=>{}; for(const id of ['tutor','toasts','boss-bar']){const el=document.getElementById(id); if(el) el.style.display='none';} R.zoom=S.z0; if('zoomTo' in R) R.zoomTo=S.z0;
 if(S.at){ p.x=p.px=S.at[0]; p.z=p.pz=S.at[1]; }
 if(S.kind==='town') return; w.map.safe=false; w.enemies=[]; w.spawnT=1e9; if(S.clear!==false) w.obstacles=w.obstacles.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)>14);
 const DX=S.dx||0; window.__es=[]; const N=S.n||26, types=S.types; let seed=S.seed||5; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<N;i++){ const a=i*2.39996+rnd()*.4, r=(S.r0||3.2)+Math.sqrt(i/N)*(S.r1||9.5); const e=w.spawnEnemy(types[i%types.length],{x:p.x+DX+Math.cos(a)*r,z:p.z+Math.sin(a)*r*.8,level:100}); e.x=e.px=p.x+DX+Math.cos(a)*r; e.z=e.pz=p.z+Math.sin(a)*r*.8; e.home=null; e.elite=null; e.aggro=true; e.maxHp=e.hp=1e12; e.atkCd=9; e.state='recover'; e.t=1e9; __es.push(e); }
},S);
await page.waitForTimeout(+(S.wait||9000)); await page.evaluate(()=>{ __holdOn(); }); await page.waitForTimeout(1200); await page.evaluate(()=>{ __sync(); window.__skip=true; __step(130); });
let f=0; const shot=async()=>{ const d=await page.evaluate(()=>{ window.__skip=true; __step(1); window.__skip=false; __step(1); const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0]; return c.toDataURL('image/jpeg',.93); }); fs.writeFileSync(`${out}/${String(f++).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')); };
const total=Math.round(30*secs), cue=Object.fromEntries((S.cues||[]).map(([t,c])=>[Math.round(t*30),c]));
for(let i=0;i<total;i++){ await page.evaluate(([k,c,S])=>{ const R=game.renderer,w=game.world,p=w.player,z=S.z0+(S.z1-S.z0)*k; R.zoom=z; if('zoomTo' in R) R.zoomTo=z; p.hp=p.stats.maxHp; if(S.kind!=='town'){ p.auto=false; if(p.spec==="sharpshooter"&&!p.form) p.hunger=S.hungerAt!=null&&k>S.hungerAt?100:p.hunger; } for(const e of w.enemies) if(e.atkCd<2) e.atkCd=9; if(k===0&&window.__es&&S.kind!=='chain') for(const e of __es) e.t=0.05*Math.random();
   if(c){ if(c.frail) for(const e of window.__es||[]) if(!e.dead) e.hp=e.maxHp=1; if(c.pack){ const L=(window.__es||[]).filter(e=>!e.dead); if(L.length){ let mx=0,mz=0; for(const e of L){mx+=e.x/L.length;mz+=e.z/L.length;} const d=Math.hypot(mx-p.x,mz-p.z)||1,k=c.pack>0?c.pack:1; c.x=(mx-p.x)*k; c.z=(mz-p.z)*k; if(c.aim)c.aim=[c.x,c.z]; } } if(c.cast){ p.cd[c.cast]=0; p.castLock=0; w.command({type:'cast',slot:c.cast,x:p.x+(c.x??4),z:p.z+(c.z??0)}); } if(c.hit!=null){ const e=__es[c.hit]; if(e&&!e.dead) w.hitEnemy(e,1e12,{source:'q'}); } if(c.aim) w.command({type:"aim",x:p.x+c.aim[0],z:p.z+c.aim[1]}); if(c.move) w.command({type:'move',x:p.x+c.move[0],z:p.z+c.move[1]}); if(c.emote) w.command({type:'emote',id:c.emote}); } },[i/total,cue[i]||null,{z0,z1,kind:S.kind,hungerAt:S.hungerAt}]);
 if(i%every===0) await shot(); else await page.evaluate(()=>{window.__skip=true;__step(2);}); }
await b.close(); console.log(out,f);
