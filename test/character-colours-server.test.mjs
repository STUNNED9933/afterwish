// Exercise creation and the existing allowed outfit command against a disposable in-memory server/account.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CONFIG } from '../src/config.js';
import { NET_VERSION } from '../src/net/sync.js';
import { ServerWorld } from '../src/net/shards.js';
import { AccountStore } from '../game-server/accounts.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-colours-test-'));
try {
  CONFIG.CHARACTER_COLOURS = true;
  const store = new AccountStore(dir), account = store.signIn('google', 'colours-test', 'Test');
  const token = store.newSession(account.id), messages = [], conn = {};
  const server = new ServerWorld({ send: (_c, m) => messages.push(m), close: () => {}, passcode: 'test', name: 'Test', seed: 7, accounts: store, requireAccount: true });
  server.message(conn, { t:'hello', v:NET_VERSION, pass:'test', name:'Ari', cls:'warrior', char:'berserker', made:{name:'Ari'}, session:token });
  assert.ok(messages.some(m => m.t === 'welcome' && m.online), 'new online Warrior joins');
  const selected = { hair:5, skin:2, outfit:4 };
  server.message(conn, { t:'cmd', cmd:{type:'outfit', colours:selected} });
  server.tick();
  const player = [...server.players.values()][0];
  assert.deepEqual(player.copy.world.heroByPid(player.pid).player.colours, selected, 'server applies the existing command');
  server.leave(conn, false); store.flush();
  const reopened = new AccountStore(dir), saved = reopened.getChar(account.id, 'berserker');
  assert.deepEqual(saved.colours, selected, 'online character retains the palette after an account reload');
  console.log('character colours server: creation command and account reload passed');
} finally {
  CONFIG.CHARACTER_COLOURS = false;
  if (path.dirname(dir) !== path.resolve(os.tmpdir()) || !path.basename(dir).startsWith('afterwish-colours-test-')) throw new Error('unexpected test directory');
  fs.rmSync(dir, { recursive:true, force:true });
}
