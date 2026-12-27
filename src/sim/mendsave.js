// (2.77.1) A save at the door, as cmdguard.js is for commands. A hero whose save has one broken thing in it (a number that came
// back as nothing, a list that is not a list) must still load, with everything else they own: before this, one such value could
// stop the world being made at all, and that hero could not be played. Only what is plainly the wrong kind is taken out, and the
// game then uses what a save without it has always had. A sound save passes untouched. Checked by test/badsave.test.mjs.
const NUM = 'level exp gold scrap keys merchantCd tickets runeLeft treeV swapV tomes sigV eternalEssence dps bossDps wishglass nmWager eternalPity srcV skillPoints skillShards cacheTokens struck struckDry beyondShards rankV subSpent emotesUsed beyondPts stepLv skein threadN mends tierMax worldTier riftMax hyperResets apV acctRebirths delveBest streak dust thieves depth bountyN bestWave maxCheckpoint checkpoint renameTok starseal temperN luckLeft emberLeft expShare autoScrapAt loomAutoAt'.split(' ');
const OBJ = 'equipped quests bossKills tiersOpen lib talents sk talentBuilds ranks borrowed links sig eternals cubes kin masteryAuto cachePity fish nightmareKills breach hunts festival woven loom hyper ap hall bossBest rebirth endings run spirit choices misc bank campDown odds bonds codex awaken tech sealed regalia feat gauntlet worldBoss job books evo fieldKills fieldWait bounty nmBest riftBest lacunaEcho keepsake'.split(' ');
const ARR = 'bag visited signs eternalFirsts autoScrapKeep stickers threads loomKeep glows milestones use bounties tut nmRanks looksSeen bought imprints sold linkOn'.split(' ');
const WORD = 'spec pet title outfit glow name key path dmgSkin'.split(' '); // (named things: a word, or nothing)
/** what each of these holds under every name in it */
const HOLDS = { quests: 'object', equipped: 'object', eternals: 'object', talents: 'number', sk: 'number', ranks: 'number', links: 'number', cubes: 'number', hyper: 'number', ap: 'number', misc: 'number', bossKills: 'number', nightmareKills: 'number', cachePity: 'number', codex: 'object' };
const LISTS = { bag: 'object', use: 'object', threads: 'object', sold: 'object', visited: 'string', signs: 'string', glows: 'string', stickers: 'string', tut: 'string', milestones: 'number' };
const proto = Object.prototype;
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const is = (v, kind) => (kind === 'number' ? typeof v === 'number' && Number.isFinite(v) : kind === 'string' ? typeof v === 'string' && !(v in proto) : plain(v));

/** Takes out of a save what cannot be what it says it is. Returns the names of what went (none, for a sound save). */
export function mendSave(save) {
  const gone = [];
  if (!plain(save)) return gone;
  const drop = (o, k, at) => { delete o[k]; gone.push(at); };
  for (const k of NUM) if (save[k] != null && !is(save[k], 'number')) { const n = typeof save[k] === 'string' && save[k].trim() ? Number(save[k]) : NaN; if (Number.isFinite(n)) save[k] = n; else drop(save, k, k); }
  for (const k of OBJ) if (save[k] != null && !plain(save[k])) drop(save, k, k);
  for (const k of ARR) if (save[k] != null && !Array.isArray(save[k])) drop(save, k, k);
  for (const k of WORD) if (save[k] != null && !is(save[k], 'string')) drop(save, k, k);
  for (const [k, kind] of Object.entries(HOLDS)) if (save[k]) for (const n of Object.keys(save[k])) if (n in proto || (save[k][n] != null && !is(save[k][n], kind)) || (kind === 'object' && k === 'quests' && save[k][n] == null) || (kind === 'number' && save[k][n] === null)) drop(save[k], n, `${k}.${n}`);
  for (const [k, kind] of Object.entries(LISTS)) if (save[k] && save[k].some((x) => !is(x, kind))) { save[k] = save[k].filter((x) => is(x, kind)); gone.push(k + '[]'); }
  if (save.level != null && !(save.level >= 1)) drop(save, 'level', 'level');
  if (save.level > 1000) { save.level = 200; gone.push('level'); } // (past any level there has been: the game would count up to it for ever)
  if (gone.length && globalThis.process) globalThis.process.stderr.write('MENDED ' + gone.join() + ' ' + (globalThis.process.argv[1] || '') + '\n');
  return gone;
}
