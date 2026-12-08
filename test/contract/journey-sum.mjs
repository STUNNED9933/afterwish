// One line of each journey's story, from the JSON the bot writes.
import fs from 'node:fs';
const mm = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
for (const f of process.argv.slice(2)) {
  const R = JSON.parse(fs.readFileSync(f));
  console.log(`\n== ${R.cls}/${R.spec} seed ${R.seed} skill ${R.skill}: ${R.end}, level ${R.level} in ${mm(R.seconds)} (wall ${R.wall}s)  deaths ${R.deaths.length} stuck ${R.stuck.length} silent ${R.silent.length} errors ${R.errors.length} refused ${R.refused}`);
  console.log('   time', JSON.stringify(R.time), 'ends at', JSON.stringify(R.at));
  const main = Object.entries(R.quests).filter(([, q]) => q.cat === 'main');
  let prev = 0;
  for (const [id, q] of main) { console.log(`   ${id.padEnd(10)} L${String(q.need).padStart(3)}  wait ${mm((q.accept ? q.accept.t : 0) - prev).padStart(6)}  took L${q.accept && q.accept.lv} ${q.ready ? 'do ' + mm(q.ready.t - q.accept.t) : 'NOT DONE'} ${q.claim ? 'claimed L' + q.claim.lv + ' at ' + mm(q.claim.t) : ''}`); if (q.claim) prev = q.claim.t; }
  if (R.deaths.length) console.log('   deaths', R.deaths.map((d) => `L${d.lv} ${d.map} ${d.foe || '?'} (${d.doing})`).join('; '));
  if (R.stuck.length) console.log('   stuck', R.stuck.map((d) => `L${d.lv} ${d.map} ${d.what} ${d.quest || d.mode} d=${d.d} at ${d.at}→${d.to}`).join('; '));
  if (R.silent.length) console.log('   silent', R.silent.map((d) => `L${d.lv} ${d.map} ${d.id} (${d.state})`).join('; '));
  if (R.errors.length) console.log('   errors', JSON.stringify(R.errors).slice(0, 600));
  if (R.notes.length) console.log('   notes', R.notes.join('; '));
  console.log('   bosses', JSON.stringify(R.bossTries), 'side done', Object.values(R.quests).filter((q) => q.cat !== 'main' && q.claim).length, 'of', Object.values(R.quests).filter((q) => q.cat !== 'main').length);
}
