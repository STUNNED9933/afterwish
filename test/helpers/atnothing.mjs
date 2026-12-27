// (2.77.4) A skill that only hurts does not go off with nobody in reach (sim/puredmg.js, test/puredmg.test.mjs). The tests that import this look at the skill itself (its timing, its shape, what it leaves on the
// ground) and cast it into an empty room on purpose: here it goes off as it did.
import { World } from '../../src/sim/world.js';
World.prototype.pureIdle = () => false;
