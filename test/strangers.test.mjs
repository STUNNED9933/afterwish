// (2.77.1) Strangers may send the server world anything at all. game-server/server.mjs drops a message that throws; what must hold is the
// world itself: no step of it ever fails afterwards, nobody is put out, and an ordinary player still walks where they click.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { AccountStore } from '../game-server/accounts.mjs'; import { cleanSave } from '../game-server/api.mjs';
import { ServerWorld } from '../src/net/shards.js'; import { NET_VERSION } from '../src/net/sync.js'; import { geared } from './balance.mjs';
const say=[console.warn,console.error]; console.warn=console.error=()=>{};
const src=fs.readFileSync(new URL('../src/net/shards.js', import.meta.url),'utf8'); const T=[...new Set([...src.matchAll(/(?:msg|cmd)\.(?:t|type) === '(\w+)'|case '(\w+)':/g)].map(m=>m[1]||m[2]))]; const F=[...new Set([...src.matchAll(/(?:msg|cmd|c|f)\.([a-zA-Z]+)\b/g)].map(m=>m[1]))].filter(x=>!['t','type','length'].includes(x));
let sd=77; const r=()=>((sd=(sd*1664525+1013904223)>>>0)/4294967296), pick=a=>a[Math.floor(r()*a.length)];
const store=new AccountStore(fs.mkdtempSync(path.join(os.tmpdir(),'aw-'))); const sw=new ServerWorld({send:(c,m)=>JSON.stringify(m),close:()=>{},passcode:'stun',name:'T',seed:1,accounts:store,requireAccount:true});
const J=()=>pick([null,-1,0,1,2,3,1e12,1.5,'x','',[],{},true,[null],{a:null},'__proto__','constructor','archer','weapon','invite','browse','mine','sell','buy','cancel','collect','send','start','x'.repeat(5000),{length:1e9},['archer'],{toString:1}]);
const Q=['warrior','archer','rogue','mage'].map((cls,i)=>{const a=store.signIn('google','g'+i,'P'+i);store.importOnce(a.id,{[cls]:geared(cls,60,3)},{gold:1000,tickets:3},cleanSave);return{cls,tok:store.newSession(a.id),c:null}});
const ticks=[], errs=new Map(); const go=(f,n)=>{try{f()}catch(e){const k=String(e.stack).split('\n').slice(0,3).join(' | ').replace(/file:\S+m25/g,'').slice(0,250);if(!errs.has(k))errs.set(k,JSON.stringify(n)?.slice(0,200))}};
const join=q=>{q.c={};sw.message(q.c,{t:'hello',v:NET_VERSION,pass:'stun',name:'n'+q.cls,cls:q.cls,session:q.tok})};
for(let i=0;i<(process.env.SOAK === 'long' ? 200000 : 12000);i++){ const q=pick(Q); if(!q.c||!sw.byConn.has(q.c)) go(()=>join(q),'join'); const pl=sw.players.get(sw.byConn.get(q.c)); if(pl){pl.auctionAt=0;for(const k in pl)if(/At$/.test(k)&&typeof pl[k]==='number')pl[k]=-1e9;}
 const o={}; for(let k=0;k<4;k++)o[pick(F)]=J(); for(const k of['pid','id','op','idx','name','text','ch'])if(r()<.3)o[k]=pick([J(),pl&&pl.pid,1,2,3,4]);
 const m=r()<.5?{t:pick(T),...o}:{t:'cmd',cmd:{type:pick(T),...o}}; if(m.t==='bye'&&r()<.9)continue; go(()=>sw.message(q.c,m),m); if(i%4===0){try{sw.tick()}catch(e){ticks.push(JSON.stringify(m).slice(0,160)+' '+String(e.stack).split('\n').slice(0,2).join(' '))}}
 if(r()<.002){const c={};go(()=>sw.message(c,{t:'hello',v:NET_VERSION,pass:'stun',name:J(),cls:J(),session:pick(Q).tok,char:J(),made:pick([J(),{name:J(),burn:J(),appearance:J()}]),channel:J(),save:J()}),'badhello'); if(sw.byConn.has(c))go(()=>sw.leave(c),'leave');} }
[console.warn,console.error]=say;
let pass=0,fail=0; const ok=(c,n,x='')=>{if(c)pass++;else{fail++;console.log('FAIL '+n+'  '+x)}};
ok(!ticks.length,'no message, however broken, stops the world',ticks.slice(0,4).join(' | '));
for(const q of Q){ if(!q.c||!sw.byConn.has(q.c))join(q); const pl=sw.players.get(sw.byConn.get(q.c)); ok(!!(pl&&pl.copy),`${q.cls}: still playing`); if(!pl||!pl.copy)continue; sw.move(pl,'greenwood',null,null); const h=pl.copy.world.heroByPid(pl.pid),P=()=>pl.copy.world.as(h,(p)=>p),x0=P().x,z0=P().z; sw.message(q.c,{t:'cmd',cmd:{type:'move',x:x0+4,z:z0+3}}); for(let i=0;i<90;i++)sw.tick(); ok(Math.hypot(P().x-x0,P().z-z0)>1,`${q.cls}: walks where they click`); }
console.log(`strangers: ${pass} passed, ${fail} failed (${errs.size} kinds of message were dropped whole)`); process.exit(fail?1:0);
