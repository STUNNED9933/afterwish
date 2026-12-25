// (2.58.0) Your party at the left of the screen (ui/party.js): who is on it, and what each row says.
import { partyRows } from '../src/ui/party.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const mapName = (id) => ({ fen: 'Spitter Fen', town: 'Haven' })[id] || id;
const players = [{ pid: 1, name: 'Me', cls: 'mage', level: 40, map: 'town' }, { pid: 2, name: 'Ana', cls: 'warrior', level: 44, map: 'town' }, { pid: 3, name: 'Bo', cls: 'archer', level: 39, map: 'fen' }, { pid: 4, name: 'Stranger', cls: 'rogue', level: 90, map: 'town' }];
const roster = { players, party: { id: 7, leader: 3, members: [1, 2, 3] } };
const allies = [{ pid: 2, name: 'Ana', cls: 'warrior', spec: 'samurai', level: 44, hp: 50, maxHp: 200 }, { pid: 4, name: 'Stranger', cls: 'rogue', level: 90, hp: 9, maxHp: 9 }];
const R = partyRows({ allies, roster, me: 1, mapName });
ok(R.length === 2 && R.map((r) => r.name).join() === 'Ana,Bo', 'the party, not yourself, and not a stranger on the same map', JSON.stringify(R));
ok(R[0].hp === 0.25 && R[0].what === 'Samurai' && !R[0].go && R[0].where === '', 'an ally here: their health');
ok(R[1].hp === null && R[1].where === 'Spitter Fen' && R[1].go && R[1].lead, 'one elsewhere: where they are, and a way to them; the leader marked');
ok(partyRows({ allies: [{ ...allies[0], dead: true }], roster, me: 1, mapName })[0].dead && partyRows({ allies: [{ ...allies[0], dead: true }], roster, me: 1, mapName })[0].hp === 0, 'one knocked out says so');
ok(!partyRows({ allies, roster: { players, party: null }, me: 1 }).length && !partyRows({ allies, roster: {}, me: 1 }).length, 'no party, nothing');
ok(partyRows({ allies, roster: null, room: true }).length === 2, "in a friend's room, everyone there");
ok(partyRows({ allies: [], roster: { players: players.slice(0, 1), party: { leader: 1, members: [1, 9] } }, me: 1 }).length === 0, 'one who has just left is not a blank row');
console.log(`party: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
