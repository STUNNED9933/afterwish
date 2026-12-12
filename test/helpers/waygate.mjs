/*
 * (1.92) The Waygate and the waystones reach towns only now (World.wayReaches; test/towns.test.mjs checks it). The
 * checks written before that travel straight to a field by the Waygate, as a way to get there: importing this file
 * lets them, by the rule they were written for. The game never does this.
 */
import { CONFIG } from '../../src/config.js';
CONFIG.WAY_TOWNS = false;
