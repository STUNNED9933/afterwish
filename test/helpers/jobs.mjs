/*
 * (1.91) A class's R, A, S and T come together with the First Job, taken at the instructor (classskills.js JOB1). The
 * checks written before it build a hero and cast those skills at once: importing this file gives every hero they build
 * the First Job already (unless the save says otherwise), so they still check what they were written to check.
 * test/jobs.test.mjs checks the First Job itself. The game never does this.
 */
import { World } from '../../src/sim/world.js';

const realMake = World.prototype.makePlayer;
World.prototype.makePlayer = function (save) {
  const p = realMake.call(this, save);
  if (!(save && 'job1' in save)) p.job1 = true;
  // (1.98) and the trials of the Second and Third passed (test/jobtrials.test.mjs checks those)
  if (!(save && 'job2' in save)) p.job2 = true;
  if (!(save && 'job3' in save)) p.job3 = true;
  return p;
};
