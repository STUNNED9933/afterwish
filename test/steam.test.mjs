// Verify the real API and disk persistence with a local stand-in for Steam.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { AccountStore } from '../game-server/accounts.mjs';
import { createApi } from '../game-server/api.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(),'afterwish-steam-'));
const store = new AccountStore(dir, { bots:false });
const user = store.signIn('google','web-test','Web');
let web = store.newSession(user.id);
const other = store.newSession(store.signIn('discord','another','Other').id);
const hero = { cls:'rogue', name:'Ari', level:31, appearance:{ body:'m', jaw:39 }, equipped:{ boots:{tier:12,rarity:2} } };
store.putChar(user.id,'rogue',hero);
user.wallet.gold=742;
const endpoint = 'https://steamcommunity.com/openid/login';
const site = 'https://game.example';
const cfg = { googleId:'test', publicUrl:'https://world.example' };
let nonce=0;
let api = createApi({ store, cfg, originOk:o=>o===site });
const linkedApi = createApi({ store, cfg:{...cfg,steamOpenId:true}, originOk:o=>o===site, fetchFn:async (url,opts)=>{
  assert.equal(url,endpoint);
  assert.equal(opts.body.get('openid.mode'),'check_authentication');
  return new Response('is_valid:'+(opts.body.get('openid.sig')==='verified')+'\n');
}});
const server = http.createServer((req,res)=>api(req,res,'test'));
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
async function request(route,session,body,status=200) {
  const r=await fetch(base+route,{method:body?'POST':'GET',headers:{origin:site,'content-type':'application/json',
    ...(session?{authorization:'Bearer '+session}:{})},body:JSON.stringify(body)});
  assert.equal(r.status,status,route);
  return r.json();
}
async function auth(session,overrides={}) {
  const {url,state}=await request('/auth/steam/begin',session,{mode:session?'link':'login'});
  const consent=new URL(url);
  const returnUrl=new URL(consent.searchParams.get('openid.return_to'));
  const claimed='https://steamcommunity.com/openid/id/76561198000000001';
  const data={ns:consent.searchParams.get('openid.ns'),mode:'id_res',op_endpoint:endpoint,
    claimed_id:claimed,identity:claimed,return_to:returnUrl.href,assoc_handle:'test',sig:'verified',
    signed:'op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    response_nonce:new Date().toISOString().slice(0,19)+'Z'+(++nonce),...overrides};
  for(const [key,value] of Object.entries(data))returnUrl.searchParams.set('openid.'+key,value);
  const callback=()=>fetch(base+returnUrl.pathname+returnUrl.search).then(r=>r.text());
  const html=await callback();
  assert.ok(!html.includes('"session":'));
  const ticket=html.match(/"ticket":"([^"]+)"/)?.[1];
  if(Object.keys(overrides).length) return assert.equal(ticket,undefined);
  assert.ok(ticket);
  if (nonce===5) assert.ok(!(await callback()).includes('"ticket":'));
  return {ticket,state};
}
const finish=(session,body,status)=>request('/auth/steam/finish',session,body,status);
try {
  // (2.6.8) Steam is on by default now; it can be turned off (STEAM_OPENID=off)
  api=createApi({ store, cfg:{...cfg,steamOpenId:false}, originOk:o=>o===site });
  assert.deepEqual(await request('/auth/config'),{google:'test',steam:false,discord:false});
  api=linkedApi;
  assert.ok((await request('/auth/config')).steam);
  await request('/auth/steam/begin',null,{mode:'link'},401);
  await auth(web,{sig:'invalid'});
  await auth(web,{return_to:'https://other.example/'});
  await auth(web,{signed:'identity'});
  await auth(web,{response_nonce:'2000-01-01T00:00:00Zexpired'});
  // (2.6.8) a Steam ID new here makes no account by itself: it is asked to choose (fresh), and the token is single-use
  const choose=await finish(null,await auth(null));
  assert.ok(choose.fresh && !choose.session);
  assert.equal(store.byProvider('steam','76561198000000001'),null);
  await finish(other,await auth(web),400);
  const link=await auth(web);
  assert.ok((await finish(web,link)).linked);
  await finish(web,link,400);
  await finish(other,await auth(other),400);
  const login=await auth(null);
  const prior=(await request('/account',web)).account;
  const desktop=(await finish(null,login)).session;
  assert.notEqual(desktop,web);
  assert.equal(store.bySession(desktop).id,user.id);
  const roster=async token=>(await request('/account',token)).account;
  const shared=await roster(desktop);
  assert.deepEqual(shared,prior);
  await request('/account',web,undefined,401);
  assert.equal(shared.wallet.gold,742);
  assert.ok(shared.chars.rogue.gear[2]);
  store.putChar(store.bySession(desktop).id,'rogue',{...hero,level:32,appearance:{...hero.appearance,jaw:68}});
  web=store.newSession(user.id);
  const updated=await roster(web);
  assert.equal(updated.chars.rogue.appearance.jaw,68);
  assert.equal(updated.chars.rogue.level,32);
  store.flush();
  const restored=new AccountStore(dir,{bots:false});
  assert.equal(restored.byProvider('steam','76561198000000001').id,user.id);
  assert.equal(restored.getChar(user.id,'rogue').level,32);
  await request('/account/unlink',web,{provider:'steam'});
  await request('/account',desktop,undefined,401);
  assert.ok((await finish(null,await auth(null))).fresh); // (2.6.8) unlinked: a new choice, not an error
  assert.equal((await roster(web)).chars.rogue.level,32);
  console.log('Shared Steam/web roster, wallet, equipment, persistence, unlink and verification checks passed.');
} finally {
  server.close();
  store.flush();
}
