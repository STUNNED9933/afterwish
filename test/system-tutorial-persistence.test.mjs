// A disposable account and two characters exercise the existing tutorial-seen save path.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { AccountStore } from '../game-server/accounts.mjs';

const ids = ['cubes', 'flames', 'links', 'sigils', 'hyper'];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-tutorial-test-'));
try {
  assert.ok(FRIEND_CMDS.has('tutSeen'), 'online clients can send the seen command');
  const warrior = new World({ seed: 7, mode: 'explore', cls: 'warrior' });
  for (const id of ids) { warrior.command({ type: 'tutSeen', id }); warrior.step(CONFIG.TICK); }
  const save = warrior.toSave();
  assert.deepEqual(save.tut, ids);
  const restored = new World({ seed: 8, mode: 'explore', cls: 'warrior', save });
  assert.deepEqual(restored.player.tut, ids, 'the character restores every seen guide');
  const store = new AccountStore(dir);
  const account = store.signIn('google', 'tutorial-test', 'Test');
  store.putChar(account.id, 'warrior', save);
  store.putChar(account.id, 'mage', new World({ seed: 9, mode: 'explore', cls: 'mage' }).toSave());
  store.flush();
  const reopened = new AccountStore(dir);
  const summary = reopened.summary(reopened.byProvider('google', 'tutorial-test'));
  assert.deepEqual(summary.chars.warrior.tut, ids, 'account summary exposes the first character\'s seen guides');
  assert.ok(summary.chars.mage, 'a second character is present on the same account');
  console.log('system tutorial persistence: save, account reload and second-character summary passed');
} finally {
  if (path.dirname(dir) !== path.resolve(os.tmpdir()) || !path.basename(dir).startsWith('afterwish-tutorial-test-')) throw new Error('unexpected test directory');
  fs.rmSync(dir, { recursive: true, force: true });
}
