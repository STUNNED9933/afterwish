// (1.32) Class skills: two more skills for every hero, on the 2 and 3 keys, beyond the four of the kit. (Their slots
// are named z and c in the code: the letters were the first choice, but C opens the inventory.)
//
// Ko Ko, 8 December 2026: "the game could use more skills rather than just 4 skills like mobas, with more simple lower
// cooldown basic skills ... and the constant goal to unlock more skills". These are the simple ones: a quick skill on
// 2 from level 10 (about a 3 second cooldown) and a bigger one on 3 from level 30, the same for every subclass of a
// class and kept through a form. They sit on the bar from level 1, locked, so there is always a next skill in sight:
// Q at 1, W at 2, E at 3, R at 6, the 2 key at 10, the subclass at 20, the 3 key at 30.
//
// Each is made of a skill type the game already has (a line, a bolt, a cone, a nova), so its hit, its effect and its
// sound are the engine's own. They take no skill points: the first grows with Q's rank and the second with W's (`rankOf`), as a
// borrowed skill grows with Q.
export const CLASS_SLOTS = ['z', 'c'];
export const CLASS_SKILL_LEVELS = { z: 10, c: 30 };

export const CLASS_SKILLS = {
  warrior: {
    z: {
      key: '2', name: 'Lunge', type: 'line', icon: 'lunge', unlock: 10, cd: 3, range: 6.5, width: 1.5, rankOf: 'q',
      dmg: (s, lvl) => 0.85 * s.ad + 8 + 3 * lvl,
      desc: 'A straight thrust toward your cursor that runs through everything in a line 6.5 m long. Quick to come back.',
    },
    c: {
      key: '3', name: 'Groundbreaker', type: 'nova', icon: 'groundbreaker', unlock: 30, cd: 12, radius: 5, knockback: 0, slow: 0.4, slowDur: 2.5, rankOf: 'w',
      dmg: (s, lvl) => 1.6 * s.ad + 30 + 8 * lvl,
      desc: 'Drive your blade into the ground: the earth breaks open around you, hitting everything within 5 m and slowing it by 40% for 2.5 seconds.',
    },
  },
  archer: {
    z: {
      key: '2', name: 'Snap Shot', type: 'bolt', icon: 'snap_shot', unlock: 10, cd: 2.5, range: 12, speed: 46, rankOf: 'q',
      dmg: (s, lvl) => 0.9 * s.ad + 8 + 3 * lvl,
      desc: 'A quick arrow from the hip at the first enemy toward your cursor. Quick to come back.',
    },
    c: {
      key: '3', name: 'Scatter Shot', type: 'cone', icon: 'scatter_shot', unlock: 30, cd: 10, range: 9, angle: 1.1, slow: 0.35, slowDur: 2, rankOf: 'w',
      dmg: (s, lvl) => 1.5 * s.ad + 25 + 7 * lvl,
      desc: 'A fistful of arrows loosed at once in a cone 9 m long: everything in it is hit and slowed by 35% for 2 seconds.',
    },
  },
  rogue: {
    z: {
      key: '2', name: 'Flying Dagger', type: 'bolt', icon: 'flying_dagger', unlock: 10, cd: 3, range: 11, speed: 40, rankOf: 'q',
      dmg: (s, lvl) => 0.85 * s.ad + 8 + 3 * lvl,
      desc: 'Throw a dagger at the first enemy toward your cursor, up to 11 m away. Quick to come back.',
    },
    c: {
      key: '3', name: 'Twin Fangs', type: 'cone', icon: 'twin_fangs', unlock: 30, cd: 8, range: 4.2, angle: 2.4, rankOf: 'w',
      dmg: (s, lvl) => 1.7 * s.ad + 28 + 8 * lvl,
      desc: 'Both blades cut across everything in front of you, in a wide arc 4 m deep.',
    },
  },
  mage: {
    z: {
      key: '2', name: 'Spark Lance', type: 'line', icon: 'spark_lance', unlock: 10, cd: 3, range: 14, width: 1.2, rankOf: 'q',
      dmg: (s, lvl) => 0.9 * s.ad + 8 + 3 * lvl,
      desc: 'A thin lance of light that passes through every enemy in a line 14 m long. Quick to come back.',
    },
    c: {
      key: '3', name: 'Frost Ring', type: 'nova', icon: 'frost_ring', unlock: 30, cd: 12, radius: 5.5, knockback: 6, slow: 0.5, slowDur: 3, rankOf: 'w',
      dmg: (s, lvl) => 1.3 * s.ad + 25 + 7 * lvl,
      desc: 'A ring of frost bursts out from you: everything within 5.5 m is hit, pushed back and slowed by 50% for 3 seconds.',
    },
  },
};
