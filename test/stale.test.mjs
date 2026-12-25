// (2.60.0) Whatever a player does to a hero, its numbers are right at once: after each command, working them all out again
// must change nothing. (Weaving a thread dropped gear's Damage % and Ignore Defence until something else was worn; a new
// glow gave nothing until then.) A hero of each class, every command that changes one.
import { World } from '../src/sim/world.js'; import { CONFIG } from '../src/config.js'; import { realmHero } from '../src/sim/realmhero.js';
import { HYPER_IDS } from '../src/sim/hyper.js'; import { TITLES } from '../src/sim/titles.js';
const pickS=(w)=>{ const m={}; for(const k in w.mods){ const v=w.mods[k]; if(typeof v==='number') m[k]=Math.round(v*1e6)/1e6; } const s={}; for(const k in w.player.stats){ const v=w.player.stats[k]; if(typeof v==='number') s[k]=Math.round(v*1e4)/1e4; } return {m,s}; };
const diff=(a,b)=>{ const o=[]; for(const g of ['m','s']) for(const k of new Set([...Object.keys(a[g]),...Object.keys(b[g])])) if(a[g][k]!==b[g][k]) o.push(`${g}.${k} ${a[g][k]}→${b[g][k]}`); return o; };
const seen=new Set(); let tried=0, fail=0;
for(const [cls,spec,level] of [['mage','leymage',200],['warrior','berserker',150],['archer','sharpshooter',110],['rogue','assassin',70]]){
 const w=new World({seed:9,cls,mode:'explore',save:realmHero({cls,spec,level,seed:3})}); w.loadMap('town','start'); const p=w.player; p.gold=1e9; p.scrap=1e6; p.dust=1e5; p.tickets=1e5;
 Object.assign(p.misc,{sand:9999,starfire:999,ward:99,glass:9,fragment:9999,eternalFragment:999,coin:999,jobToken:9,apScroll:9,sigil:9}); p.cubes={prism:99,wishglass:99}; p.starseal=9; p.wishglass=9;
 p.shop&&(p.shop.tokens=900); p.links={berserker:150,bulwark:150,corsair:150,frostbinder:150}; p.quests.anvil={s:'done',n:1}; p.loom={open:true,sockets:4,cap:100}; p.skein=9999; for(let i=0;i<8;i++) p.threads.push({id:900+i,k:['keen','sure','swift','wide'][i%4],r:3,v:3});
 p.glows=['star','thrice','rift']; p.level>=100&&(p.beyond=p.level-100); w.recalcStats(); for(let i=0;i<30;i++) w.step(CONFIG.TICK);
 const S=['weapon','helm','chest','boots','ring'], C=[];
 for(const s of S) C.push({type:'upgrade',slot:s},{type:'unequip',slot:s},{type:'equip',index:0},{type:'potRoll',slot:s,cube:'prism'},{type:'roll',slot:s},{type:'flame',slot:s,with:'sand'},{type:'flames',slot:s,kind:'sand'},{type:'forgeEternal',slot:s},{type:'levelEternal',slot:s},{type:'craftGear',tier:100,slot:s},{type:'trophyTrade',id:'best',slot:s});
 for(const h of HYPER_IDS) C.push({type:'hyperSpend',id:h,n:1}); C.push({type:'hyperReset'},{type:'apReset'},{type:'apAuto'},{type:'apSpend',stat:'str',n:5},{type:'apSpend',id:'luk',n:5});
 for(const g of ['star','rift',null,'thrice']) C.push({type:'setGlow',id:g}); for(const T of TITLES.filter(T=>T.ok(p)).slice(0,8)) C.push({type:'title',id:T.id}); C.push({type:'title',id:null},{type:'lookPlain',on:true},{type:'lookPlain',on:false});
 for(let i=0;i<8;i++) C.push({type:'loomWeave',id:900+i,slot:'qwer'[i>>1]}); C.push({type:'loomUnweave',id:900},{type:'loomBest'},{type:'loomLengthen',n:5});
 for(const s of S) C.push({type:'flame',slot:s,how:'sand'},{type:'flame',slot:s,how:'starfire'},{type:'potRoll',slot:s,id:'prism'},{type:'potRoll',slot:s,cube:'prism'},{type:'forgeEternal',slot:s},{type:'wearEternal',slot:s},{type:'levelEternal',slot:s},{type:'stowEternal',slot:s}); C.push({type:'autoEquip'}); for(const h of HYPER_IDS) C.push({type:'hyperSpend',stat:h}); C.push({type:'hyperReset'}); for(const L of ['berserker','bulwark','corsair','frostbinder']) C.push({type:'linkSet',id:L,on:true}); C.push({type:'linkSet',id:'corsair',on:false},{type:'shopPull',n:10},{type:'shopPull',n:10},{type:'loomStep',n:9},{type:'changeSpec',id:{mage:'pyromancer',warrior:'samurai',archer:'windrunner',rogue:'corsair'}[cls]}); for(const st of ['atk','def','luck','next']) C.push({type:'kinStance',stance:st});
 for(const o of ['starglass','wishlight','starseal']) C.push({type:'oddTrade',id:o});
 for(const k of 'qwerasdfzxct') C.push({type:'skillUp',slot:k},{type:'rankUp',slot:k},{type:'skillUp',id:k,n:1},{type:'learn',slot:k}); C.push({type:'linkSet',slot:0,spec:'berserker'},{type:'linkSet',index:0,id:'berserker'},{type:'shopWish',n:10},{type:'shopPull',n:10},{type:'wish',n:1},{type:'respec'},{type:'skillAuto'},{type:'changeSpec',spec:{mage:'pyromancer',warrior:'samurai',archer:'windrunner',rogue:'corsair'}[cls]});
 for(const c of C){ const e0=JSON.stringify([p.gold,p.misc,p.glow,p.title,p.woven,p.hyper,p.ap,p.equipped&&Object.values(p.equipped).map(x=>x&&x.plus)]); w.command(c); w.runCommands(); const a=pickS(w); w.recalcStats(); const d=diff(a,pickS(w)); const did=JSON.stringify([p.gold,p.misc,p.glow,p.title,p.woven,p.hyper,p.ap,p.equipped&&Object.values(p.equipped).map(x=>x&&x.plus)])!==e0;
  if(did) tried++; const key=c.type+'|'+d.map(x=>x.split(' ')[0]).join(','); if(d.length&&!seen.has(key)){ seen.add(key); fail++; console.log('FAIL after',cls,spec,JSON.stringify(c),d.slice(0,6).join('; ')); } } }

console.log(`stale: ${tried} changes tried, ${fail} left a hero's numbers wrong`);
if (tried < 150) { console.log('FAIL too few commands did anything: their arguments have changed'); fail++; }
process.exit(fail ? 1 : 0);
