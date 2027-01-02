// Sound effects synthesised with the Web Audio API. (1.2) Some are now played on recorded instruments
// (music/samples.js: harp, celesta, bells, horn, taiko), with the synthesised version until those load.
import { Sampler } from './music/samples.js';
import { guardOf, resetGuard, guardPoisoned } from './audio-guard.js';

import { VOICE, FORM_VOICE, STRUCK, soundOf, takesOf } from './skillsounds.js'; // (2.38.0) each weapon's and each skill's own
import { HitMix, HIT_CEILING } from './hitmix.js'; // (2.72.0)
import { styleTable } from './hitstyle.js'; // (2.72.0)
import { VOICE_SETS as VOICE_N } from './deathvoice.js'; // (2.14.0) how many takes each cry has
const AMB_VOL = { forest: 0.26, cave: 0.32, sea: 0.3, wind: 0.24, rain: 0.28 }; // (2.14.15) each bed's level under the music


/** (2.39.0) What a boss's blows are made of, heard (render/bossfx.js STUFF, seen): what cuts, what lands, what runs along the ground, and how low. */
export const BOSS_SOUND = {
  iron: { cut: ['h_sword1', 'h_sword2', 'h_sword3'], land: ['s_ground1', 'k_plate_heavy2'], run: ['s_groundburst1'], low: 62 },
  gold: { cut: ['s_holy1', 'h_sword2'], land: ['s_holyburst1', 'k_bell_heavy2', 'k_bell_heavy4'], run: ['s_holyburst1'], low: 74 },
  spore: { cut: ['s_leaf1', 's_leaf2'], land: ['die_slime2', 's_roots1'], run: ['s_leaf2'], low: 58 },
  void: { cut: ['s_shadow1', 's_shadow2'], land: ['s_shadowburst1'], run: ['s_shadowburst1'], low: 46 },
  fire: { cut: ['s_fire1', 's_fire2'], land: ['s_fireburst1'], run: ['s_flare1'], low: 60 },
  water: { cut: ['s_wind1', 's_wind2'], land: ['s_twister1', 'die_slime4'], run: ['s_twister1'], low: 54 },
  frost: { cut: ['s_ice1', 's_ice2'], land: ['s_iceburst1'], run: ['s_iceburst1'], low: 70 },
  root: { cut: ['s_leaf1', 's_rope1'], land: ['s_roots1'], run: ['s_roots1'], low: 56 },
  song: { cut: ['s_ley1', 's_ley2'], land: ['s_leyburst1', 'k_bell_heavy1'], run: ['s_leyburst1'], low: 82 },
  hush: { cut: ['s_wind2', 's_sheath1'], land: ['s_windburst1'], run: ['s_windburst1'], low: 50 },
  blood: { cut: ['h_axe1', 'h_axe2', 'h_axe3'], land: ['s_groundburst1', 'k_punch_heavy2'], run: ['s_groundburst1'], low: 58 },
  bone: { cut: ['h_shield1', 'k_wood_medium3'], land: ['s_ground1', 'die_stone1'], run: ['s_groundburst1'], low: 52 },
  stone: { cut: ['h_shield2', 's_ground1'], land: ['s_groundburst1', 'die_stone2'], run: ['s_groundburst1'], low: 48 },
  time: { cut: ['s_katana1', 'h_star2'], land: ['k_bell_heavy3', 's_leyburst1'], run: ['s_leyburst1'], low: 66 },
  shadow: { cut: ['s_shadow1', 'h_wind2'], land: ['s_shadowburst1'], run: ['s_windburst1'], low: 50 },
};

// (2.68.0) One recording for each path, a small scene of its own (tools/sound/pathpicks.py). A class on its own sounds as its first path.
const PICK_PATHS = ['berserker', 'bulwark', 'samurai', 'sharpshooter', 'windrunner', 'grovekeeper', 'assassin', 'shadowdancer', 'corsair', 'pyromancer', 'frostbinder', 'leymage', 'whalesinger', 'soulstitcher', 'dawnwing'];
const PICK_CLASS = { warrior: 'berserker', archer: 'sharpshooter', rogue: 'assassin', mage: 'pyromancer', mender: 'whalesinger' };
export const pickOf = (id) => { const p = PICK_CLASS[id] || id; return PICK_PATHS.includes(p) ? `pick_${p}` : null; };
export const PICK_CLIPS = PICK_PATHS.map((p) => `pick_${p}`);
export class Sfx {
  constructor() {
    this.ctx = null;
    this.volume = 0.6;
    this.hitVol = 0.8; // (2.72.0) Settings: Hits and monsters
    this.mix = new HitMix();
    this.muted = false;
  }

  /** Browsers only allow audio to start from a click, so call this from one. */
  /**
   * (1.36.1) A recorded sound, assets/sfx/<name>.mp3: fetched and decoded the first time it is asked for, then played
   * through the same master (and hall) as every other sound. `clipReady` says whether it can play yet (and starts the
   * fetch if not).
   */
  clipReady(name) {
    if (!this.ctx) return false;
    this.clips = this.clips || new Map();
    let c = this.clips.get(name);
    if (!c) {
      c = { buf: null };
      this.clips.set(name, c);
      fetch(`sfx/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing')))).then((b) => this.ctx.decodeAudioData(b)).then((buf) => { c.buf = buf; }).catch(() => { c.failed = true; });
    }
    return !!c.buf;
  }
  clip(name, { vol = 0.6, rate = 1, delay = 0, wet = 0, dur = 0, keep = null, hit = false } = {}) {
    if (!this.clipReady(name) || (!hit && !this.budget())) return false;
    try {
      const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      src.buffer = this.clips.get(name).buf;
      src.playbackRate.value = rate;
      gain.gain.value = vol;
      if (dur > 0) { const t = this.ctx.currentTime + delay; gain.gain.setValueAtTime(vol, t + dur * 0.6); gain.gain.linearRampToValueAtTime(0, t + dur); } // (2.14.7) just the start of it
      src.connect(gain).connect(hit && this.hitBus ? this.hitBus : this.master);
      if (wet && this.verbIn) { const send = this.ctx.createGain(); send.gain.value = wet; gain.connect(send).connect(this.verbIn); }
      src.start(this.ctx.currentTime + delay);
      if (dur > 0) src.stop(this.ctx.currentTime + delay + dur + 0.02); // (2.14.24) after start: stop() before start() throws, and a clip cut short (the coins, the hurt cries) never sounded
      this.lastPlay = performance.now();
      if (keep) keep.push({ src, gain });
      return true;
    } catch { return false; }
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.wireOut(guardOf(this.ctx));
        this.wireHits(guardOf(this.ctx)); // (2.72.0)
        // (0.93) a hall's reverb for the big sounds: a decaying stereo noise tail (made here, no file)
        try {
          const sr = this.ctx.sampleRate, len = Math.floor(sr * 2.4);
          const ir = this.ctx.createBuffer(2, len, sr);
          for (let c = 0; c < 2; c++) {
            const d = ir.getChannelData(c);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
          }
          this.irBuf = ir;
          this.verbIn = this.ctx.createGain();
          this.verbIn.gain.value = 0.55;
          this.wireVerb();
        } catch {
          this.verb = null;
        }
        this.applyVolume();
        this.sampler = new Sampler(this.ctx); // (1.2)
        for (const set in VOICE_N) for (let k = 1; k <= VOICE_N[set]; k++) { this.clipReady(`die_${set}${k}`); this.clipReady(`dd_${set}${k}`); } // (2.14.0) the cries, ready before the first kill
        for (let k = 1; k <= 3; k++) { this.clipReady(`hit_thud${k}`); this.clipReady(`hit_body${k}`); } this.clipReady('parry_clang1'); this.clipReady('parry_clang2');
        for (const k of [0, 2, 4, 5, 7, 9]) this.clipReady(`step${k}`); // (2.14.0) the hero's footsteps
        for (const k of ['whoosh_swing', 'whoosh_swing2', 'whoosh_swing3', 'slam_rock', 'knifeSlice', 'knifeSlice2']) this.clipReady(k); // (2.14.3); (2.14.27) the kunai's slice
        for (const k of ['coin_coin', 'coin_coin2', 'coin_coin3']) this.clipReady(k); // (2.14.9)
        // (1.9.39) a watchdog: a stalled context is resumed, and a poisoned output (one bad value has left it silent
        // for good: a hundred level-up fanfares at once did it) is rebuilt, so the sound never stays gone
        this.watch = setInterval(() => this.heal(), 1500);
        for (const n of ['metalClick', 'metalLatch', 'cloth2', 'knifeSlice', 'knifeSlice2', 'bookOpen', 'bookFlip2', 'bookFlip3', 'ui_confirmation_002', ...PICK_CLIPS]) this.clipReady(n); // (1.36.1) the recorded sounds the first screen needs
        for (const k of ['harp', 'celesta', 'glock', 'bells', 'horn', 'taiko', 'cello', 'woodblock', 'strings', 'choir', 'flute']) this.sampler.load(k);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) {
      this.failed = err; // (2.71.1) kept, and said: this once left every sound in the game off, and nothing anywhere showed it
      if (typeof console !== 'undefined') console.error('Sound could not start:', err);
      this.ctx = null; // no audio available; the game plays silently
    }
  }

  /** (1.4.1) master → a limiter (a boss's pile of drops never blasts) → the guard. (1.9.39) Rebuildable. */
  wireOut(guard) {
    try { if (this.lim) this.lim.disconnect(); } catch {}
    try { this.master.disconnect(); } catch {}
    try {
      const lim = (this.lim = this.ctx.createDynamicsCompressor());
      lim.threshold.value = -18; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.25; // (1.4.3) firmer
        this.master.connect(lim).connect(guard);
    } catch {
      this.lim = null;
      this.master.connect(guard);
    }
  }
  /**
   * (2.72.0) What is struck and what falls goes out on a line of its own (hitmix.js): a fast limiter, a hard ceiling, then its own slider. It does not pass through the effects' volume: at the slider most
   * people have, every blow in the game was 29 dB down and Ko Ko took it that there were none ("the game has no hit sounds nor monster dying sounds").
   */
  wireHits(guard) {
    try { for (const n of this.hitNodes || []) n.disconnect(); } catch {}
    const c = this.ctx, bus = (this.hitBus = c.createGain()), pre = c.createGain(), lim = c.createDynamicsCompressor(), clip = c.createWaveShaper(), out = (this.hitOut = c.createGain());
    lim.threshold.value = -9; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09;
    pre.gain.value = 0.62; // (the browser's limiter makes up what it takes away: this much less goes in)
    const n = 2048, curve = new Float32Array(n), C = HIT_CEILING; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = C * Math.tanh(x / C); }
    clip.curve = curve;
    bus.connect(pre).connect(lim).connect(clip).connect(out).connect(guard); this.hitNodes = [bus, pre, lim, clip, out];
    this.applyVolume();
  }
  wireVerb() {
    if (!this.verbIn || !this.irBuf) return;
    try { this.verbIn.disconnect(); } catch {}
    try { if (this.verb) this.verb.disconnect(); } catch {}
    this.verb = this.ctx.createConvolver();
    this.verb.buffer = this.irBuf;
    this.verbIn.connect(this.verb).connect(this.master);
  }
  /** (1.9.39) Keep the sound alive: resume a stalled context, rebuild a poisoned output. True if it rebuilt. */
  heal(force = false) {
    const c = this.ctx;
    if (!c || c.state === 'closed') return false;
    if (c.state !== 'running') c.resume().catch(() => {});
    if (!force && !guardPoisoned(c)) return false;
    const g = resetGuard(c); // (the music's and Lacuna's outputs reconnect themselves: onGuardReset)
    this.wireOut(g);
    this.wireHits(g);
    this.wireVerb();
    this.healed = (this.healed || 0) + 1;
    return true;
  }
  /** (1.9.39) At most this many sounds started in a quarter of a second: a flood is cut short, never piled up. */
  budget() {
    const now = this.ctx.currentTime;
    if (now - (this.budgetAt || -9) > 0.25) { this.budgetAt = now; this.budgetN = 0; }
    return ++this.budgetN <= 40;
  }

  applyVolume() {
    // (2.4.1) Ko Ko: "the music to click sound ratio is not right, music is too soft, the click sound hurts when volume is
    // increase to hear music well". Every effect sits 4 dB lower under the music now (0.5 was 0.32), and the click lower again.
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * 0.32;
    if (this.hitOut) this.hitOut.gain.value = this.muted ? 0 : (this.hitVol ?? 0.8) * Math.min(1, this.volume * 12); // (its own slider; all the way down on Sound volume is still silence)
  }
  setVolume(v) {
    this.volume = v;
    this.applyVolume();
  }
  setMuted(m) {
    this.muted = m;
    this.applyVolume();
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0, attack = 0.004, wet = 0, detune = 0 } = {}) {
    if (!this.ctx || !(freq > 0 && freq < 20000 && dur > 0 && vol > 0 && Number.isFinite(slide + delay + detune)) || !this.budget()) return; // (1.9.39) never a bad value in
    if (vol > 0.03) this.lastPlay = performance.now(); // (1.12.10) so a button that has its own sound gets no second one
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (detune) osc.detune.value = detune;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    if (wet && this.verbIn) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      gain.connect(send).connect(this.verbIn);
    }
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.3, freq = 1200, type = 'lowpass', slide = 0, delay = 0, q = 0.8, wet = 0, attack = 0 } = {}) {
    if (!this.ctx || !(freq > 0 && freq < 20000 && dur > 0 && dur < 10 && vol > 0 && Number.isFinite(slide + delay + q)) || !this.budget()) return; // (1.9.39)
    if (vol > 0.03) this.lastPlay = performance.now();
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    const gain = this.ctx.createGain();
    if (attack > 0) {
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    } else gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    if (wet && this.verbIn) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      gain.connect(send).connect(this.verbIn);
    }
    src.start(t);
  }

  // --- Named sounds ------------------------------------------------------
  /** (1.79.1) the Wishkin on the title screen, clicked: a little hop (n: how many in a row; every fifth, a flip) */
  boing(n = 1) {
    const up = 1 + ((n - 1) % 4) * 0.06; // each hop a little higher, then round again
    if (n % 5 === 0) { // the flip: a run up the scale and a sparkle
      [880, 1109, 1319, 1760].forEach((f, i) => this.tone(f * up, 0.09, { type: 'triangle', vol: 0.11, delay: i * 0.055 }));
      this.tone(2637, 0.4, { type: 'sine', vol: 0.05, delay: 0.24, wet: 0.5 });
      return;
    }
    this.tone(520 * up, 0.13, { type: 'sine', vol: 0.2, slide: 760 * up, attack: 0.006 }); // the spring
    this.tone(1250 * up, 0.07, { type: 'triangle', vol: 0.09, delay: 0.11 }); // a squeak at the top
    this.tone(1870 * up, 0.22, { type: 'sine', vol: 0.035, delay: 0.15, wet: 0.45 }); // a glint
  }

  /** (2.14.27) A Storied enemy has come: a low horn over a drum, once. */
  storied() {
    if (!this.ctx) return;
    const a = this.note('horn', 45, { vol: 0.34, dur: 1.4, wet: 0.45 }), b = this.note('horn', 52, { vol: 0.26, dur: 1.2, delay: 0.18, wet: 0.45 });
    if (!this.note('taiko', 33, { vol: 0.45 })) this.tone(70, 0.6, { type: 'sine', vol: 0.35, slide: -20 });
    if (!a || !b) { this.tone(110, 1.1, { type: 'sawtooth', vol: 0.08, attack: 0.12, wet: 0.4 }); this.tone(165, 0.9, { type: 'sawtooth', vol: 0.06, attack: 0.12, delay: 0.18, wet: 0.4 }); }
  }
  /** (2.14.25) One of the three recorded swooshes at a pitch (rate) and level; false if not loaded yet. */
  /** (2.38.0) Who is fighting: their weapon's voice and their skills' sounds fetched before the first of them is wanted. */
  voiceOf(cls, spec, form, names) {
    const key = `${cls} ${spec} ${form} ${names.join()}`;
    this.heroCls = cls; this.heroSpec = spec || null; this.heroForm = form || null;
    if (key === this.voiceKey || !this.ctx) return;
    this.voiceKey = key;
    const V = (form && FORM_VOICE[form]) || VOICE[spec] || VOICE[cls] || [], want = new Set();
    for (const st of new Set(Object.values(styleTable(spec, cls)))) for (let i = 1; i <= 3; i++) want.add(`hb_${st}${i}`); for (let i = 1; i <= 3; i++) want.add('hb_crit' + i); // (2.72.0) how each of the hero's skills strikes
    if (V[0]) for (let i = 1; i <= 3; i++) want.add(V[0] + i); if (V[1]) for (let i = 1; i <= 2; i++) want.add(V[1] + i);
    for (const n of names) for (const b of [false, true]) { const S = soundOf(n, b); if (S) for (let i = 1; i <= takesOf(S.clip); i++) want.add(S.clip + i); }
    let i = 0; for (const n of want) setTimeout(() => this.clipReady(n), 60 * i++);
  }
  /** (2.38.0) A skill's own sound, by its name (skillsounds.js): as it goes off, or (burst) as it lands. False when it has none, or it is still being fetched. */
  named(name, { burst = false, vol = 0.42, wet = 0.12 } = {}) {
    const S = soundOf(name, burst);
    if (!S || !this.ctx) return false;
    const now = this.ctx.currentTime, key = S.clip + burst;
    this.namedAt = this.namedAt || {};
    if (now - (this.namedAt[key] ?? -1) < 0.07) return true; // (a dozen bursts in one moment are one sound)
    this.namedAt[key] = now;
    return this.clip(`${S.clip}${1 + Math.floor(Math.random() * takesOf(S.clip))}`, { vol, rate: S.rate * (0.97 + Math.random() * 0.06), wet });
  }
  whoosh(rate, vol, wet = 0, delay = 0) {
    const k = ['whoosh_swing', 'whoosh_swing2', 'whoosh_swing3'][Math.floor(Math.random() * 3)];
    return this.clip(k, { vol, rate: rate * (0.94 + Math.random() * 0.12), wet, delay });
  }
  /** (2.68.0) Woven (sim/weave.js): a short bright sweep and two soft notes, quiet enough to hear forty times a fight. */
  weave(k = 1) { this.whoosh(1.5, 0.16 * k); this.note('harp', 74, { vol: 0.16 * k, dur: 0.25, wet: 0.2 }); this.note('harp', 81, { vol: 0.13 * k, dur: 0.3, delay: 0.045, wet: 0.2 }); }
  swing() {
    // (2.14.3) a recorded swoosh (CC0, artisticdude's RPG Sound Pack) with the synth's sweep under it, quieter
    const k = ['whoosh_swing', 'whoosh_swing2', 'whoosh_swing3'][Math.floor(Math.random() * 3)];
    const rec = this.clip(k, { vol: 0.2, rate: 0.9 + Math.random() * 0.25 });
    this.noise(0.14, { vol: rec ? 0.08 : 0.16, freq: 600, type: 'bandpass', slide: 2200, q: 1.2 });
  }
  /** (1.74.24) Quiet Sheath: the blade drawn back through the hand (a soft hiss) and home with a click as the wounds open. */
  sheathe() {
    this.noise(0.24, { vol: 0.07, freq: 3200, type: 'bandpass', slide: -1400, q: 3, delay: 0.24 });
    if (!this.note('woodblock', 84, { vol: 0.12, delay: 0.47 })) this.noise(0.04, { vol: 0.1, freq: 3000, type: 'bandpass', q: 4, delay: 0.47 });
    this.tone(2640, 0.09, { type: 'triangle', vol: 0.035, delay: 0.475 });
  }
  /**
   * (2.72.0) One line of a blow: the sound of how it strikes (hitstyle.js, assets/sfx/hb_*: tools/sfx/hits.py), a crit's weight over it, and what was struck answering. i of n: later lines a little higher,
   * the last one full. How many may sound at once, and how loud together: hitmix.js.
   */
  strike(style, { crit = false, i = 0, n = 1, struck = null, soft = 1 } = {}) {
    if (!this.ctx) return;
    const last = i === n - 1, g = this.mix.hit(this.ctx.currentTime, last && (crit || n > 3));
    if (!g) return;
    const k = this.takeN = ((this.takeN || 0) + 1 + (Math.random() < 0.3 ? 1 : 0)) % 3, r = (0.96 + Math.random() * 0.08) * (1 + Math.min(0.12, i * 0.014)) * (last && n > 2 ? 0.93 : 1), v = g * soft * (last ? 1 : 0.78);
    if (!this.clip(`hb_${style}${k + 1}`, { vol: v * 0.8, rate: r, hit: true })) { for (let q = 1; q <= 3; q++) this.clipReady(`hb_${style}${q}`); return this.hit(crit, null, struck); }
    if (crit && last) this.clip(`hb_crit${1 + Math.floor(Math.random() * 3)}`, { vol: v * 0.5, rate: r, hit: true });
    const T = last && STRUCK[struck]; if (T) this.clip(`${T[0]}${1 + Math.floor(Math.random() * T[1])}`, { vol: v * T[2] * 1.8, rate: T[3] * r, hit: true });
  }
  hit(crit, school, struck = null) {
    // (2.15.4) Ko Ko: "Hit sounds could be more satisfying. now it just sounds like a broom brush ... More unique hit sounds
    // also would be good ... Please use free online sounds". The brush was a burst of white noise under every blow: gone.
    // Every blow is a recorded impact now (Kenney's Impact Sounds, CC0), two layered: a body (the punch of it) and the
    // class's own material (a warrior's steel, an archer's arrow into wood, a rogue's blade, a mage's glassy ring), five
    // takes of each, pitched a little each time. A crit is the heavy takes, lower, with a plate under it. Never more than
    // one blow in 45 ms (a crowd struck at once is one sound, a little louder).
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (!crit && now - (this.bodyAt ?? -1) < 0.045) return;
    this.bodyAt = now;
    // (2.38.0) and by the weapon now, not the class: each path's own, each form's, and what was struck answers over it (skillsounds.js)
    const pick = (name, n) => `${name}${1 + Math.floor(Math.random() * n)}`, r = () => 0.94 + Math.random() * 0.12;
    const V = (this.heroForm && FORM_VOICE[this.heroForm]) || VOICE[this.heroSpec] || VOICE[this.heroCls] || VOICE.warrior, p = V[2] || 1;
    this.clip(pick(V[0], 3), { vol: crit ? 0.5 : 0.42, rate: p * r() * (crit ? 0.94 : 1) });
    if (crit) this.clip(pick(V[1], 2), { vol: 0.46, rate: p * r() });
    const T = STRUCK[struck];
    if (T) this.clip(pick(T[0], T[1]), { vol: T[2] * (crit ? 1.3 : 1), rate: T[3] * r() });
    if (!this.clipReady(`${V[0]}1`)) this.tone(crit ? 190 : 140, 0.1, { type: 'triangle', vol: 0.25, slide: -70 }); // (until the recordings are in)
  }
  hurt() {
    // (2.14.29) a blow taken lands with a recorded thump too, low (one every 120 ms at most)
    if (this.ctx && this.ctx.currentTime - (this.hurtThudAt ?? -1) > 0.12) { this.hurtThudAt = this.ctx.currentTime; this.clip(`hit_thud${1 + Math.floor(Math.random() * 3)}`, { vol: 0.26, rate: 0.72 + Math.random() * 0.1 }); }
    this.tone(200, 0.22, { type: 'sawtooth', vol: 0.22, slide: -120 });
    this.noise(0.12, { vol: 0.25, freq: 700 });
  }
  parryStart() {
    this.noise(0.06, { vol: 0.08, freq: 3000, type: 'highpass' });
  }
  parry(perfect) {
    // A bright metallic ring. The perfect version adds a rising shimmer. (2.14.29) Under it, a recorded clang of metal
    // on metal (CC0, rubberduck): the parry is the game's own move, and it rang like a bell with nothing struck.
    this.clip(Math.random() < 0.5 ? 'parry_clang1' : 'parry_clang2', { vol: perfect ? 0.42 : 0.32, rate: (perfect ? 1.08 : 0.96) + Math.random() * 0.08 });
    this.noise(0.05, { vol: 0.35, freq: 5000, type: 'highpass' });
    this.tone(1560, 0.35, { type: 'triangle', vol: 0.3 });
    this.tone(2340, 0.28, { type: 'sine', vol: 0.2 });
    this.tone(3130, 0.2, { type: 'sine', vol: 0.1 });
    if (perfect) {
      this.tone(2090, 0.5, { type: 'sine', vol: 0.22, delay: 0.06 });
      this.tone(3136, 0.6, { type: 'sine', vol: 0.16, delay: 0.12 });
      this.tone(4186, 0.7, { type: 'sine', vol: 0.1, delay: 0.18 });
    }
  }
  whiff() {
    this.tone(260, 0.1, { type: 'sine', vol: 0.06, slide: -80 });
  }
  stagger() {
    this.tone(520, 0.25, { type: 'square', vol: 0.07, slide: -300, delay: 0.05 });
  }
  cast(slot) {
    if (slot === 'q') this.noise(0.2, { vol: 0.28, freq: 500, type: 'bandpass', slide: 3000, q: 1 });
    else if (slot === 'w') {
      this.noise(0.34, { vol: 0.3, freq: 400, type: 'bandpass', slide: 1800, q: 0.9 });
      this.tone(220, 0.3, { type: 'triangle', vol: 0.12, slide: 200 });
    } else if (slot === 'e') this.noise(0.22, { vol: 0.28, freq: 3500, type: 'bandpass', slide: -2800, q: 1.4 });
    else if (slot === 'r') this.tone(180, 0.5, { type: 'sawtooth', vol: 0.14, slide: 600 });
  }
  // --- (0.72) the borrowed skills, the Oaths, the Eternal -------------------------------------
  /** Dragon's Breath: a roar of flame that rises, and a crackle in it. */
  /** (1.16.5) Each form wakes with its own sound. */
  formOn(spec) {
    const N = (inst, midi, o = {}) => this.note(inst, midi, Object.assign({ vol: 0.4, wet: 0.4 }, o));
    switch (spec) {
      case 'berserker': // the Crimson Fiend: a demon's growl, a drum
        this.tone(48, 1.1, { type: 'sawtooth', vol: 0.3, slide: -14, attack: 0.05, wet: 0.3 });
        this.tone(97, 0.9, { type: 'sawtooth', vol: 0.16, slide: -30, attack: 0.04, detune: 18 });
        this.noise(0.9, { vol: 0.42, freq: 260, type: 'bandpass', slide: 500, q: 1.5, wet: 0.3 });
        N('taiko', 33, { vol: 0.5 }); N('taiko', 36, { vol: 0.4, delay: 0.18 });
        break;
      case 'bulwark': // the Aegis: a chord of voices and a bell
        N('choir', 60, { vol: 0.32, dur: 1.6 }); N('choir', 64, { vol: 0.28, dur: 1.6 }); N('choir', 67, { vol: 0.28, dur: 1.6 });
        N('bells', 72, { vol: 0.35, delay: 0.05 }); N('taiko', 38, { vol: 0.3 });
        break;
      case 'sharpshooter': // Dragonsight: the dragon wakes
        this.dragonRoar(true);
        N('horn', 50, { vol: 0.35, dur: 1.2 }); N('horn', 57, { vol: 0.3, dur: 1.2, delay: 0.12 });
        break;
      case 'windrunner': // the wind: a rising gale
        this.noise(1.3, { vol: 0.4, freq: 300, type: 'bandpass', slide: 2600, q: 1.1, attack: 0.25, wet: 0.5 });
        this.noise(1.0, { vol: 0.18, freq: 5000, type: 'highpass', delay: 0.3, attack: 0.2 });
        N('flute', 79, { vol: 0.25, dur: 1, delay: 0.2 }); N('flute', 84, { vol: 0.22, dur: 1, delay: 0.4 });
        break;
      case 'assassin': // the Reaper: a hush, then the scythe rings
        this.noise(0.6, { vol: 0.25, freq: 900, type: 'bandpass', slide: -600, q: 2, attack: 0.2, wet: 0.5 });
        this.tone(1560, 1.2, { type: 'triangle', vol: 0.14, delay: 0.25, wet: 0.6 });
        this.tone(1990, 1.0, { type: 'sine', vol: 0.08, delay: 0.27, wet: 0.6 });
        N('cello', 38, { vol: 0.35, dur: 1.4 });
        break;
      case 'shadowdancer': // the Umbral (1.16.11: no more celesta, which rang like a doorbell): a breath drawn in out of
        // the dark, a low uneasy drone, then a fistful of blades drawn at once
        this.noise(0.75, { vol: 0.32, freq: 180, type: 'lowpass', slide: 1600, attack: 0.65, wet: 0.6 });
        this.tone(55, 1.5, { type: 'sine', vol: 0.3, attack: 0.25, wet: 0.4 });
        this.tone(58.3, 1.5, { type: 'sine', vol: 0.22, attack: 0.3, wet: 0.4 }); // (beats against the 55: unease)
        N('cello', 33, { vol: 0.32, dur: 1.4 });
        this.noise(0.18, { vol: 0.3, freq: 5200, type: 'highpass', delay: 0.62 });
        this.tone(2100, 0.22, { type: 'sawtooth', vol: 0.05, slide: 1300, delay: 0.62 });
        this.tone(2650, 0.18, { type: 'sawtooth', vol: 0.04, slide: 1100, delay: 0.66, detune: 25 });
        N('taiko', 31, { vol: 0.38, delay: 0.64 });
        break;
      case 'pyromancer': // the Phoenix: a rush of fire and its cry
        this.fireBreath();
        this.tone(880, 0.7, { type: 'sine', vol: 0.18, slide: 900, attack: 0.08, delay: 0.15, wet: 0.5 });
        this.tone(1320, 0.5, { type: 'triangle', vol: 0.1, slide: 700, delay: 0.22, wet: 0.5 });
        N('horn', 62, { vol: 0.3, dur: 1.2, delay: 0.1 });
        break;
      case 'frostbinder': // the Frostblade: ice drawn out of the air
        [84, 88, 91, 96].forEach((m, i) => N('glock', m, { vol: 0.3, delay: 0.06 * i }));
        this.noise(0.5, { vol: 0.25, freq: 6000, type: 'highpass', wet: 0.5 });
        this.tone(2400, 0.6, { type: 'sine', vol: 0.08, slide: -400, delay: 0.25, wet: 0.6 });
        break;
      default:
        this.oathOn();
    }
  }
  /** (1.16.4) Dragonfire: a dragon's roar with each one, a deep growl under a rush of fire; louder for a great one. */
  dragonRoar(big = false) {
    // (1.16.16) a real roar: two rough growls a few hertz apart (they beat against each other like a throat), a
    // throaty band of breath sinking, a rush of fire, and a drum under it
    const k = big ? 1.3 : 1;
    this.tone(78, 0.75 * k, { type: 'sawtooth', vol: 0.26 * k, slide: -34, attack: 0.04 });
    this.tone(84.5, 0.7 * k, { type: 'sawtooth', vol: 0.2 * k, slide: -38, attack: 0.05, detune: 20 });
    this.tone(156, 0.5 * k, { type: 'square', vol: 0.06 * k, slide: -70, attack: 0.03 });
    this.noise(0.7 * k, { vol: 0.42 * k, freq: 700, type: 'bandpass', slide: -420, q: 2.2, attack: 0.04, wet: 0.3 });
    this.noise(0.5 * k, { vol: 0.34 * k, freq: 380, type: 'bandpass', slide: 1900, q: 0.7, wet: 0.25, delay: 0.05 });
    this.noise(0.35, { vol: 0.14, freq: 3800, type: 'highpass', delay: 0.08 });
    this.note('taiko', big ? 33 : 38, { vol: big ? 0.42 : 0.26, wet: 0.35 });
  }
  fireBreath() {
    this.noise(0.7, { vol: 0.42, freq: 300, type: 'bandpass', slide: 1600, q: 0.6 });
    this.noise(0.5, { vol: 0.18, freq: 4000, type: 'highpass', delay: 0.05 });
    this.tone(90, 0.6, { type: 'sawtooth', vol: 0.12, slide: 60 });
  }
  /** A drag inwards (Anchor Shot, Smoke Snare, Gravity Anchor, Hold the Line): a reversed whoosh and a thud. */
  pullIn() {
    this.noise(0.35, { vol: 0.3, freq: 5000, type: 'bandpass', slide: -4400, q: 1.1 });
    this.tone(70, 0.35, { type: 'sine', vol: 0.45, slide: -25, delay: 0.3 });
  }
  /** A wall of ice rising: glassy chimes over a crack. */
  iceWall() {
    this.noise(0.2, { vol: 0.25, freq: 3000, type: 'highpass' });
    [1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', vol: 0.08, delay: 0.03 * i }));
    this.tone(110, 0.3, { type: 'triangle', vol: 0.2, slide: -40 });
  }
  /** A lobbed bomb: a falling whistle. */
  lob() {
    this.tone(1400, 0.4, { type: 'sine', vol: 0.08, slide: -900 });
  }
  /** Blink Strike: a quick zip out and back. */
  blink() {
    this.tone(400, 0.12, { type: 'square', vol: 0.06, slide: 1800 });
    this.noise(0.12, { vol: 0.14, freq: 6000, type: 'highpass', delay: 0.06 });
  }
  /** An Oath taken: a heartbeat and a growl. */
  oathOn() {
    this.tone(60, 0.18, { type: 'sine', vol: 0.6, slide: -15 });
    this.tone(60, 0.18, { type: 'sine', vol: 0.5, slide: -15, delay: 0.22 });
    this.tone(110, 0.6, { type: 'sawtooth', vol: 0.12, slide: -30, delay: 0.05 });
    this.noise(0.5, { vol: 0.15, freq: 500, type: 'lowpass', delay: 0.05 });
  }
  /** An Oath let go: a long breath out. */
  oathOff() {
    this.noise(0.5, { vol: 0.12, freq: 1200, type: 'bandpass', slide: -800, q: 0.8 });
  }
  /** Death Mark: a deep bell. */
  deathMark() {
    this.tone(98, 1.2, { type: 'sine', vol: 0.45 });
    this.tone(98 * 2.76, 0.6, { type: 'sine', vol: 0.12 });
    this.noise(0.08, { vol: 0.25, freq: 2500, type: 'bandpass' });
  }
  /** A shot turned back by ice: a bright ping. */
  /**
   * (2.65.0) A ping's call: each kind has its own few notes, so it is known without looking. (2.66.0) Ko Ko: "currently the ping sound is too mild". Each note is struck now, not
   * hummed: a click as it lands, a hard metal overtone that dies in a moment, the note and its octave ringing on after, well over the fight. `n`: how many of it stand there
   * already: each one more is a step higher, so a pile of them climbs. Its own volume is in Settings (`pingVol`).
   */
  call(kind, n = 1) {
    const PV = this.pingVol ?? 1;
    if (!(PV > 0) || !this.ctx) return;
    const now = this.ctx.currentTime, thin = now - (this.callAt ?? -9) < 0.12; // several friends in one breath: the notes alone, so they do not eat the fight's own sounds (budget)
    this.callAt = now;
    const up = Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, Math.max(0, n - 1))] / 12);
    const T = (f, at, { dur = 0.32, vol = 1, hard = 1, slide = 0, wet = 0.22 } = {}) => {
      const g = f * up, v = vol * PV * 0.68;
      this.tone(g, dur, { type: 'triangle', vol: 1.05 * v, slide: slide * up, delay: at, attack: 0.002, wet });
      this.tone(g * 2, dur * 0.6, { type: 'sine', vol: 0.42 * v, slide: slide * up * 2, delay: at, attack: 0.002, wet });
      if (thin) return;
      this.noise(0.018, { vol: 0.45 * v * hard, freq: 4200, type: 'bandpass', q: 0.9, delay: at });
      this.tone(g * 3.01, 0.07, { type: 'square', vol: 0.13 * v * hard, delay: at, attack: 0.001 });
      this.tone(g * 5.43, 0.045, { type: 'sine', vol: 0.17 * v * hard, delay: at, attack: 0.001 });
    };
    if (kind === 'danger') { T(932, 0, { dur: 0.13, hard: 1.6 }); T(932, 0.13, { dur: 0.13, hard: 1.6 }); T(622, 0.26, { dur: 0.45, hard: 1.6, vol: 1.1 }); this.tone(155, 0.4, { type: 'sawtooth', vol: 0.4 * PV, slide: -40, delay: 0.26 }); }
    else if (kind === 'focus') { T(587, 0, { dur: 0.1, hard: 1.8 }); T(880, 0.09, { dur: 0.4, hard: 1.8, vol: 1.1 }); this.tone(110, 0.25, { type: 'triangle', vol: 0.8 * PV, slide: -45, delay: 0.09 }); }
    else if (kind === 'coming') { T(659, 0, { dur: 0.14 }); T(831, 0.085, { dur: 0.14 }); T(1109, 0.17, { dur: 0.4 }); }
    else if (kind === 'ready') { T(880, 0, { dur: 0.16 }); T(1319, 0.1, { dur: 0.5 }); }
    else if (kind === 'help') { T(1047, 0, { dur: 0.2, slide: 260 }); T(1047, 0.19, { dur: 0.2, slide: 260 }); T(1397, 0.38, { dur: 0.42 }); }
    else if (kind === 'wait') { T(740, 0, { dur: 0.2 }); T(494, 0.15, { dur: 0.45 }); }
    else if (kind === 'what') { T(415, 0, { dur: 0.14, vol: 1.1 }); T(554, 0.12, { dur: 0.42, vol: 1.2, slide: 420, hard: 0.7 }); } // a voice going up at the end
    else if (kind === 'nice') { T(784, 0, { dur: 0.16 }); T(988, 0.065, { dur: 0.16 }); T(1175, 0.13, { dur: 0.18 }); T(1568, 0.2, { dur: 0.6 }); }
    else { T(1175, 0, { dur: 0.12, hard: 1.3 }); T(1760, 0.075, { dur: 0.48, hard: 1.1 }); }
  }
  /** (2.66.0) A Burst's count: a drum and a note that climbs, then the whole chord as it says Now. `k`: 3, 2, 1, 0. */
  burstBeat(k) {
    const V = (this.pingVol ?? 1) * 1.7;
    if (!(V > 0)) return;
    this.tone(k ? 120 : 82, k ? 0.28 : 0.6, { type: 'sine', vol: 1.5 * V, slide: k ? -60 : -45, attack: 0.002 });
    this.noise(0.05, { vol: 0.7 * V, freq: 1900, type: 'bandpass', q: 0.7 });
    if (k) { const f = [784, 659, 523][k - 1] || 523; this.tone(f, 0.3, { type: 'triangle', vol: 0.9 * V, attack: 0.002, wet: 0.25 }); this.tone(f * 2, 0.16, { type: 'sine', vol: 0.4 * V, attack: 0.002 }); return; }
    for (const f of [523, 784, 1047, 1568]) this.tone(f, 0.95, { type: 'triangle', vol: 0.62 * V, attack: 0.002, wet: 0.45 });
    this.tone(1047, 0.7, { type: 'sawtooth', vol: 0.16 * V, slide: 1047, wet: 0.4 });
    this.noise(0.5, { vol: 0.35 * V, freq: 5200, type: 'highpass', slide: -2500, attack: 0.004, wet: 0.4 });
  }
  /** (2.65.0) The last one standing felled the boss. */
  clutch() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.22, delay: i * 0.09, wet: 0.4 }));
    [523, 784, 1047].forEach((f) => this.tone(f, 1.4, { type: 'sawtooth', vol: 0.07, delay: 0.38, attack: 0.03, wet: 0.5 }));
    this.tone(98, 0.9, { type: 'sine', vol: 0.4, delay: 0.38, slide: -30 });
  }
  ping() {
    this.tone(2200, 0.15, { type: 'sine', vol: 0.1, slide: 600 });
  }
  /** An Eternal falls: a rising choir of chimes over a low swell. */
  eternal() {
    if (!this.ctx || this.ctx.currentTime - (this.eternalAt ?? -9) < 2) return; // (1.4.3) never two at once
    this.eternalAt = this.ctx.currentTime;
    this.tone(65, 1.6, { type: 'sine', vol: 0.4, attack: 0.3 });
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 1.1, { type: 'triangle', vol: 0.12, delay: 0.1 + i * 0.09 }));
    this.noise(1.4, { vol: 0.1, freq: 6000, type: 'highpass', delay: 0.2 });
  }

  /**
   * Deadeye (0.42): a hard crack, a deep boom and a long rolling echo. (0.93) Heavier: a supersonic snap,
   * a chest-deep sub that falls away, the air tearing behind the shot, and the echo off the mountains.
   */
  /**
   * (1.16.18) A dragon's scream as a great shot leaves the bow: a shriek that tears down from high, two rough growls
   * beating under it, the crack of the shot, and the air ripping behind. power: 0 (a tap) to 1 (drawn), perfect: brighter.
   */
  dragonScream(power = 1, perfect = false) {
    const k = 0.55 + 0.45 * power;
    this.tone(1900, 0.5, { type: 'sawtooth', vol: 0.09 * k, slide: -1300, attack: 0.01, detune: 30 });
    this.tone(2600, 0.38, { type: 'square', vol: 0.05 * k, slide: -1900, attack: 0.01 });
    this.noise(0.55, { vol: 0.4 * k, freq: 1600, type: 'bandpass', slide: -1100, q: 3, attack: 0.01, wet: 0.25 });
    this.tone(70, 0.9 * k, { type: 'sawtooth', vol: 0.3 * k, slide: -30, attack: 0.02 });
    this.tone(76.5, 0.85 * k, { type: 'sawtooth', vol: 0.24 * k, slide: -34, attack: 0.03, detune: 25 });
    this.noise(0.06, { vol: 0.9 * k, freq: 4800, type: 'highpass', q: 0.7 }); // the crack
    this.tone(45, 1.2, { type: 'sine', vol: 0.8 * k, slide: -20, wet: 0.3 });
    this.noise(0.6, { vol: 0.45 * k, freq: 2200, type: 'bandpass', slide: -1800, q: 0.6, delay: 0.02 }); // the air torn behind it
    this.note('taiko', 31, { vol: 0.5 * k, wet: 0.4 });
    if (perfect) {
      this.tone(1568, 0.6, { type: 'triangle', vol: 0.16, delay: 0.02, wet: 0.6 });
      this.tone(2349, 0.5, { type: 'sine', vol: 0.1, delay: 0.05, wet: 0.6 });
    }
  }
  /** (1.31.3) A mage's meteor (or a Ley star) landing: the crack, a ground-shaking boom, rock thrown, a long rumble. */
  meteorImpact(ley = false) {
    this.noise(0.08, { vol: 0.95, freq: 2800, type: 'highpass', q: 0.7 }); // the crack
    this.tone(38, 1.9, { type: 'sine', vol: 1.0, slide: -18, wet: 0.35 });
    this.tone(74, 0.9, { type: 'triangle', vol: 0.45, slide: -40 });
    this.tone(120, 0.5, { type: 'sawtooth', vol: 0.12, slide: -80 });
    this.noise(0.9, { vol: 0.75, freq: 950, type: 'lowpass', slide: -750, wet: 0.5 }); // the blast
    this.noise(2.4, { vol: 0.38, freq: 320, type: 'lowpass', slide: -220, delay: 0.1, wet: 0.8 }); // the long rumble
    for (let i = 0; i < 7; i++) this.noise(0.05, { vol: 0.07 + Math.random() * 0.08, freq: 1400 + Math.random() * 2600, type: 'bandpass', q: 2, delay: 0.15 + Math.random() * 0.9 }); // rock coming down
    this.note('taiko', 31, { vol: 0.55, wet: 0.4 });
    if (ley) [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => this.tone(f, 1.4, { type: 'sine', vol: 0.05, delay: 0.04 + i * 0.05, wet: 0.75, detune: 5 }));
  }
  sniper(echo = false) {
    const k = echo ? 0.45 : 1;
    this.noise(0.05, { vol: 0.9 * k, freq: 5200, type: 'highpass', q: 0.7, wet: 0.4 });
    this.tone(2400, 0.04, { type: 'square', vol: 0.16 * k, slide: -2000 });
    this.tone(48, 1.6, { type: 'sine', vol: 0.95 * k, slide: -24, wet: 0.3 });
    this.tone(96, 0.7, { type: 'triangle', vol: 0.45 * k, slide: -50 });
    this.tone(160, 0.45, { type: 'sawtooth', vol: 0.26 * k, slide: -110 });
    this.noise(0.5, { vol: 0.42 * k, freq: 2400, type: 'bandpass', slide: -2000, q: 0.6, delay: 0.01 }); // the air torn behind it
    this.noise(1.6, { vol: 0.38 * k, freq: 1000, type: 'lowpass', slide: -800, delay: 0.02, wet: 0.7 });
    for (const [d, v] of [[0.25, 0.2], [0.55, 0.12], [0.9, 0.07], [1.3, 0.04]]) this.noise(0.6, { vol: v * k, freq: 650, type: 'lowpass', slide: -450, delay: d, wet: 0.5 });
  }

  /**
   * (0.93) Every kind of skill its own sound, by what it is (the cast's fx), and an ultimate (R) heavier: a
   * deep body under it and the hall's reverb. A borrowed skill (D, F) sounds like what it is too.
   */
  skill(fx, slot, ev = null) {
    const big = slot === 'r';
    const w = big ? 0.45 : 0.15;
    const boom = () => {
      this.tone(55, 0.9, { type: 'sine', vol: 0.55, slide: -25, wet: 0.35 });
      this.noise(0.7, { vol: 0.3, freq: 500, slide: -380, wet: 0.5 });
    };
    switch (fx) {
      case 'cone': { // a heavy blade sweeping wide: air, and the ring of steel
        const rec = this.whoosh(0.82, big ? 0.34 : 0.26, w); // (2.14.25) a recorded sweep under it
        this.noise(0.24, { vol: rec ? 0.18 : 0.34, freq: 450, type: 'bandpass', slide: 2600, q: 1.1, wet: w });
        this.tone(330, 0.22, { type: 'triangle', vol: 0.1, slide: -140 });
        this.tone(1250, 0.3, { type: 'sine', vol: 0.05, delay: 0.05 });
        break;
      }
      case 'nova': // a burst all round: a thump and a ring of air thrown out
        this.tone(110, 0.35, { type: 'sine', vol: 0.4, slide: -60 });
        this.noise(0.4, { vol: 0.32, freq: 300, type: 'bandpass', slide: 2000, q: 0.8, wet: w });
        break;
      case 'spin':
        this.whoosh(0.7, 0.24, w); this.whoosh(0.78, 0.18, w, 0.22); // (2.14.25) two turns heard
        for (let i = 0; i < 3; i++) this.noise(0.16, { vol: 0.12, freq: 600, type: 'bandpass', slide: 2200, q: 1.2, delay: i * 0.12 });
        break;
      case 'dash': // a rush of air
        this.whoosh(1.25, 0.2, 0); // (2.14.25)
        this.noise(0.26, { vol: 0.24, freq: 3600, type: 'bandpass', slide: -3000, q: 1.2 });
        this.tone(500, 0.18, { type: 'sine', vol: 0.06, slide: -300 });
        break;
      case 'leap': // up: a rising whoosh (the landing has its own boom)
        this.noise(0.45, { vol: 0.3, freq: 300, type: 'bandpass', slide: 2400, q: 1, attack: 0.15, wet: w });
        this.tone(160, 0.5, { type: 'sawtooth', vol: 0.1, slide: 400, attack: 0.2 });
        break;
      case 'line':
      case 'kunai':
      case 'ricochet': // a shot that pierces: a hard crack and a zip down the line
        // (2.14.27) recorded under it: a thrown blade's slice (Kenney, CC0) for a kunai, a quick high swoosh for a shot
        if (fx === 'kunai') this.clip(Math.random() < 0.5 ? 'knifeSlice' : 'knifeSlice2', { vol: 0.22, rate: 1.1 + Math.random() * 0.2 });
        else this.whoosh(1.7, 0.16, 0);
        this.noise(0.05, { vol: 0.4, freq: 4500, type: 'highpass' });
        this.tone(1900, 0.22, { type: 'sawtooth', vol: 0.07, slide: -1500 });
        this.noise(0.3, { vol: 0.2, freq: 2500, type: 'bandpass', slide: -1800, q: 1.4, wet: w });
        break;
      case 'bolt': // (1.31.3) a bolt of magic thrown: a soft roar away and a shimmer of the spell in it (four
        // clicks a beat apart used to tick under it like a clockwork)
        if (ev && ev.ley) {
          // the Ley Bolt: raw ley, not fire: a hum drawn up, a glassy ring
          this.tone(330, 0.3, { type: 'sine', vol: 0.12, slide: 330, attack: 0.02, wet: 0.4 });
          this.noise(0.35, { vol: 0.16, freq: 1400, type: 'bandpass', slide: 1800, q: 1.4, attack: 0.03, wet: w });
          [988, 1480, 1976].forEach((f, i) => this.tone(f, 0.45, { type: 'sine', vol: 0.04, delay: 0.02 + i * 0.03, wet: 0.6, detune: 10 }));
          break;
        }
        this.noise(0.42, { vol: 0.3, freq: 420, type: 'lowpass', slide: 1300, attack: 0.04, wet: w }); // the roar away
        this.noise(0.3, { vol: 0.09, freq: 1600, type: 'bandpass', slide: -900, q: 0.9, attack: 0.05 }); // its breath
        this.tone(196, 0.34, { type: 'sine', vol: 0.15, slide: 110, attack: 0.02 }); // a warm body, rising
        [784, 1175, 1568].forEach((f, i) => this.tone(f, 0.32, { type: 'sine', vol: 0.032, delay: 0.02 + i * 0.025, wet: 0.5, detune: 8 })); // the magic in it
        this.noise(0.22, { vol: 0.04, freq: 5200, type: 'highpass', delay: 0.04, wet: 0.3 }); // sparks
        break;
      case 'smoulder': // fire: a whoomph and a crackle (the crackle at random, so it never ticks)
        this.noise(0.4, { vol: 0.34, freq: 350, slide: 900, wet: w });
        for (let i = 0; i < 4; i++) this.noise(0.03, { vol: 0.06 + Math.random() * 0.06, freq: 2600 + Math.random() * 2400, type: 'highpass', delay: 0.04 + Math.random() * 0.25 });
        this.tone(140, 0.3, { type: 'sine', vol: 0.18, slide: -60 });
        break;
      case 'orb':
      case 'rimehalo': // frost: a glassy shimmer
        [1760, 2349, 2794].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', vol: 0.07, delay: i * 0.04, wet: 0.4 }));
        this.noise(0.4, { vol: 0.14, freq: 6000, type: 'highpass', wet: 0.3 });
        break;
      case 'zone':
        this.noise(0.6, { vol: 0.22, freq: 250, type: 'bandpass', slide: 600, q: 0.7, attack: 0.1, wet: w });
        this.tone(90, 0.6, { type: 'triangle', vol: 0.18 });
        break;
      case 'meteor': { // something heavy called down: a high whistle falling
        if (ev && ev.big) {
          // (1.31.3) a mage's meteor or star: a roar of fire growing as it comes down (meteorImpact lands it)
          const d = Math.max(0.3, ev.delay || 0.6);
          this.tone(1700, d, { type: 'sine', vol: 0.08, slide: -1350, wet: 0.4 });
          this.noise(d + 0.05, { vol: 0.42, freq: 2600, type: 'bandpass', slide: -2100, q: 0.6, attack: d * 0.85, wet: 0.3 });
          this.noise(d, { vol: 0.25, freq: 260, type: 'lowpass', slide: 300, attack: d * 0.9 });
          this.tone(55, d, { type: 'sawtooth', vol: 0.1, slide: 35, attack: d * 0.9 });
          if (ev.ley) [523, 784, 1046].forEach((f, i) => this.tone(f, d, { type: 'sine', vol: 0.035, slide: f * 0.5, attack: d * 0.7, delay: i * 0.03, wet: 0.6 }));
          return;
        }
        this.tone(1800, 0.8, { type: 'sine', vol: 0.09, slide: -1500, wet: 0.4 });
        this.noise(0.8, { vol: 0.18, freq: 2000, type: 'bandpass', slide: -1700, q: 1.2, attack: 0.3 });
        break;
      }
      case 'barrage':
      case 'hurricane': // many shots: a rattle of strings
        for (let i = 0; i < (fx === 'hurricane' ? 7 : 5); i++) this.tone(700 - i * 30, 0.1, { type: 'square', vol: 0.05, slide: -380, delay: i * 0.07 });
        this.noise(0.6, { vol: 0.16, freq: 1500, type: 'bandpass', slide: 1500, q: 0.7, wet: w });
        break;
      case 'strike':
        this.noise(0.12, { vol: 0.36, freq: 1800 });
        this.tone(180, 0.2, { type: 'triangle', vol: 0.25, slide: -100 });
        break;
      case 'fireclones':
        for (let i = 0; i < 3; i++) this.noise(0.3, { vol: 0.2, freq: 400, slide: 1200, delay: i * 0.08 });
        break;
      case 'bastion':
        this.tone(70, 0.7, { type: 'sine', vol: 0.45, slide: -20 });
        this.tone(220, 0.5, { type: 'triangle', vol: 0.12 });
        this.noise(0.4, { vol: 0.2, freq: 800, wet: 0.3 });
        break;
      default:
        return this.cast(slot);
    }
    if (big) boom();
  }

  /**
   * (0.93) The Seraph: a bell's partials, a breath of choir under them, and the hall around it. `power` (0 to
   * 1) for the heavier ones: the wind-up of Descent, the lance.
   */
  seraph(kind) {
    const bell = (f, vol, delay = 0, dur = 1.4) => [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone(f * m, dur / (1 + i * 0.6), { type: 'sine', vol: vol / (1 + i * 1.3), delay, wet: 0.7 }));
    const choir = (f, dur, vol, delay = 0) => [-9, 0, 7].forEach((d) => this.tone(f, dur, { type: 'sawtooth', vol: vol / 3, detune: d, attack: dur * 0.4, delay, wet: 0.8 }));
    if (kind === 'wind') {
      // a wind-up: light gathering
      choir(220, 0.9, 0.06);
      this.noise(0.8, { vol: 0.1, freq: 3000, type: 'bandpass', slide: 3000, q: 1, attack: 0.6, wet: 0.6 });
    } else if (kind === 'strike') {
      this.noise(0.18, { vol: 0.22, freq: 800, type: 'bandpass', slide: 2800, q: 1, wet: 0.3 });
      bell(880, 0.12, 0.02, 0.8);
    } else if (kind === 'lance') {
      bell(587, 0.22);
      this.noise(0.4, { vol: 0.3, freq: 5000, type: 'highpass', wet: 0.6 });
      this.tone(1175, 0.6, { type: 'sawtooth', vol: 0.06, slide: -400, wet: 0.5 });
      this.tone(73, 0.8, { type: 'sine', vol: 0.4, slide: -20 });
    } else if (kind === 'wings') {
      this.noise(0.5, { vol: 0.4, freq: 250, type: 'bandpass', slide: 1600, q: 0.7, wet: 0.5 });
      this.tone(98, 0.6, { type: 'sine', vol: 0.45, slide: -40 });
      bell(659, 0.14, 0.08);
      choir(330, 1.2, 0.07, 0.05);
    } else if (kind === 'rise') {
      this.noise(0.55, { vol: 0.3, freq: 300, type: 'bandpass', slide: 3200, q: 0.9, attack: 0.2, wet: 0.5 });
      bell(784, 0.12, 0.1);
    } else if (kind === 'glide') {
      this.noise(0.35, { vol: 0.25, freq: 2500, type: 'bandpass', slide: -1800, q: 1.2, wet: 0.4 });
      bell(1175, 0.07);
    } else if (kind === 'descent') {
      this.tone(41, 1.8, { type: 'sine', vol: 0.9, slide: -15, wet: 0.4 });
      this.noise(1.2, { vol: 0.5, freq: 700, slide: -550, wet: 0.7 });
      bell(392, 0.3);
      bell(523, 0.2, 0.12);
      choir(196, 2.2, 0.12, 0.05);
      choir(294, 2.2, 0.08, 0.05);
    }
  }
  /** Steady Breath (0.42): a slow breath in, and a low hum as the world goes quiet. */
  breath() {
    this.noise(0.7, { vol: 0.13, freq: 350, type: 'bandpass', slide: 700, q: 1.2 });
    this.tone(110, 0.9, { type: 'sine', vol: 0.12, slide: 10, attack: 0.25 });
    this.tone(880, 0.6, { type: 'sine', vol: 0.05, delay: 0.35, attack: 0.1 });
  }
  /** A Reflective elite's mirror cracks (0.42). */
  mirrorCrack() {
    this.tone(2600, 0.08, { type: 'sine', vol: 0.12, slide: -600 });
    this.noise(0.08, { vol: 0.12, freq: 5000, type: 'highpass' });
  }
  impact() {
    this.note('taiko', 36, { vol: 0.35, wet: 0.4 });
    // (0.93) heavier, and the ground's echo
    this.tone(58, 0.9, { type: 'sine', vol: 0.75, slide: -32, wet: 0.3 });
    this.tone(120, 0.4, { type: 'triangle', vol: 0.25, slide: -70 });
    this.noise(0.6, { vol: 0.55, freq: 900, slide: -700, wet: 0.5 });
  }
  slam() {
    this.clip('slam_rock', { vol: 0.28, rate: 0.85 + Math.random() * 0.2 }); // (2.14.3) the ground answering (CC0, rubberduck)
    this.tone(90, 0.35, { type: 'sine', vol: 0.4, slide: -45 });
    this.noise(0.25, { vol: 0.3, freq: 600, slide: -400 });
  }
  /** (2.39.0) A boss gathers itself: a breath in, as long as it takes (sim/dance.js `danceMove`). */
  bossDraw(fx, secs, leap) {
    const K = BOSS_SOUND[fx] || BOSS_SOUND.iron, d = Math.min(1.1, secs);
    if (leap) { this.clip('s_dash2', { vol: 0.2, rate: 0.6, delay: Math.max(0, secs - 0.62) }); return; }
    if (this.ctx && this.ctx.currentTime - (this.lastDraw || -9) < 0.35) return;
    this.lastDraw = this.ctx ? this.ctx.currentTime : 0;
    this.tone(K.low * 1.6, d, { type: 'sine', vol: 0.05, slide: K.low * 1.1, attack: d * 0.7, wet: 0.4 });
    this.noise(d, { vol: 0.045, freq: 500, slide: 1600, type: 'bandpass', attack: d * 0.8, wet: 0.3 });
  }
  /** (2.67.0) A killing blow being drawn: a great bell far down, and the air pulled in until it lands. */
  killing(secs) {
    const d = Math.max(0.6, Math.min(2, secs));
    for (const [f, v, l] of [[98, 0.42, 2.4], [196.6, 0.2, 1.9], [293, 0.13, 1.3], [411, 0.08, 0.8]]) this.tone(f, l, { type: 'sine', vol: v, slide: -f * 0.012, attack: 0.004, wet: 0.5 });
    this.noise(d, { vol: 0.13, freq: 260, slide: 2400, type: 'bandpass', attack: d * 0.92, wet: 0.35 });
  }
  /** ...and strikes: what it is made of (iron, water, song...), over how much ground it covers. */
  bossBlow(ev) {
    const K = BOSS_SOUND[ev.fx] || BOSS_SOUND.iron, r = 0.94 + Math.random() * 0.12, soft = ev.ghost ? 0.55 : 1, at = (L, vol, rate = 1) => this.clip(L[Math.floor(Math.random() * L.length)], { vol: vol * soft, rate: rate * r, wet: 0.2 });
    if (ev.shape === 'still') { this.tone(1400, 1.2, { type: 'sine', vol: 0.09, slide: -900, wet: 0.7 }); this.note('taiko', 30, { vol: 0.2, wet: 0.5 }); return; }
    if (ev.shape === 'arc') { at(['s_greatswing1', 's_greatswing2'], 0.4, ev.heavy ? 0.72 : 0.9); at(K.cut, 0.24); return; }
    if (ev.shape === 'line') { at(ev.width > 2.2 ? ['s_greatswing1', 's_ground1'] : K.cut, 0.34, ev.width > 2.2 ? 0.8 : 1); if (ev.width > 2.2) at(K.land, 0.26); return; }
    if (ev.shape === 'wave' || ev.shape === 'sweep') { at(K.run, 0.34, ev.inward ? 1.2 : 0.85); if (ev.shape === 'sweep') this.noise(Math.min(2.5, ev.over || 1), { vol: 0.08, freq: 700, slide: 500, type: 'bandpass', attack: 0.2, wet: 0.3 }); return; }
    const big = ev.shape === 'half' || ev.shape === 'ring' || ev.radius > 4.2 || ev.heavy;
    at(K.land, big ? 0.46 : 0.32, big ? 0.8 : 1.05);
    this.tone(K.low, big ? 0.7 : 0.35, { type: 'sine', vol: (big ? 0.5 : 0.3) * soft, slide: -K.low * 0.5, wet: 0.25 });
    if (big) this.clip('slam_rock', { vol: 0.26 * soft, rate: 0.78 * r });
  }
  shoot() {
    this.tone(640, 0.18, { type: 'square', vol: 0.06, slide: -380 });
  }
  death(boss, voice = null, far = 0) {
    // (1.4.3) a boss and everything it called up fall in the same moment: one boss's fall, and at most one small
    // death every 80 ms (a dozen summons used to sound all at once)
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (boss) { if (now - (this.bossDiedAt ?? -9) < 1.5) return; this.bossDiedAt = now; }
    else if (now - (this.bossDiedAt ?? -9) < 0.6) return;
    const g = boss ? 1 : this.mix.fall(now); // (2.72.0) each fall in a crowd quieter than the last, and five at the most (hitmix.js)
    if (!g) return;
    this.diedAt = now;
    // (2.14.0) its own cry (src/deathvoice.js): a recorded voice for its kind, quieter further off, and never the same
    // take twice running. Ko Ko: "monsters also lack a death sound for immersion ... think maplestory mob death sounds".
    let cried = false;
    if (voice && VOICE_N[voice.set]) {
      const n = VOICE_N[voice.set];
      this.voiceLast = this.voiceLast || {};
      let k = 1 + Math.floor(Math.random() * n);
      if (n > 1 && k === this.voiceLast[voice.set]) k = (k % n) + 1;
      this.voiceLast[voice.set] = k;
      const fade = Math.max(0.35, 1 - Math.max(0, far - 8) / 30);
      cried = this.clip(`dd_${voice.set}${k}`, { vol: (boss ? 1 : 0.85) * fade * g, rate: Math.max(0.6, voice.rate) * (0.96 + Math.random() * 0.08), wet: boss ? 0.35 : 0.08, hit: true }); // (2.72.0) the cry, the body going down and what it leaves (tools/sfx/hits.py)
    }
    if (boss && this.note('taiko', 36, { vol: 0.7, wet: 0.5 })) { this.noise(0.9, { vol: 0.35, freq: 1400, slide: -1200 }); this.note('bells', 52, { delay: 0.3, dur: 4, vol: 0.4 }); return; }
    if (!cried || boss) this.tone(boss ? 110 : 170, boss ? 1.0 : 0.25, { type: 'sawtooth', vol: (boss ? 0.3 : 0.12) * (cried ? 0.5 : 1), slide: boss ? -80 : -110 });
    if (boss) this.noise(0.9, { vol: 0.4, freq: 1400, slide: -1200 });
  }
  /**
   * (2.14.0) A bed of sound for the place (amb_<kind>.mp3), looped quietly under the music; null: none. A change fades
   * one out over two seconds as the next fades in. It rides the master volume like everything else.
   */
  ambience(kind, level = 1) {
    if (!this.ctx) return;
    if (kind && kind === this.ambKind && this.amb && level !== this.ambLevel) { this.ambLevel = level; try { this.amb.gain.gain.setTargetAtTime((AMB_VOL[kind] || 0.26) * level, this.ctx.currentTime, 0.8); } catch { /* gone */ } return; }
    if (kind === (this.ambKind ?? null)) return;
    this.ambLevel = level;
    const name = kind ? `amb_${kind}` : null;
    if (name && !this.clipReady(name)) return; // (asked again twice a second: it starts once it has loaded)
    this.ambKind = kind;
    const now = this.ctx.currentTime;
    if (this.amb) { const old = this.amb; try { old.gain.gain.setTargetAtTime(0, now, 0.6); old.src.stop(now + 3); } catch { /* gone */ } }
    this.amb = null;
    if (!name) return;
    try {
      const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      src.buffer = this.clips.get(name).buf;
      src.loop = true;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime((AMB_VOL[kind] || 0.26) * level, now, 0.8);
      src.connect(gain).connect(this.master);
      src.start(now, Math.random() * Math.max(0, src.buffer.duration - 1));
      this.amb = { src, gain };
    } catch { this.amb = null; }
  }
  /**
   * (2.14.7) An enemy struck: the first moment of its kind's cry, higher and quieter (MapleStory's monsters each have a
   * hurt sound as well as a death). Each enemy at most every 0.6 s, and one at a time across the field every 90 ms.
   */
  hurtCry(id, voice) {
    if (!this.ctx || !voice || !VOICE_N[voice.set]) return;
    const now = this.ctx.currentTime;
    if (now - (this.hurtAt ?? -9) < 0.09 || now - (this.diedAt ?? -9) < 0.12) return;
    this.hurtOf = this.hurtOf || new Map();
    if (now - (this.hurtOf.get(id) ?? -9) < 0.6) return;
    this.hurtOf.set(id, now);
    if (this.hurtOf.size > 200) this.hurtOf.clear();
    this.hurtAt = now;
    const k = 1 + Math.floor(Math.random() * VOICE_N[voice.set]);
    this.clip(`die_${voice.set}${k}`, { vol: 0.26, rate: voice.rate * (1.18 + Math.random() * 0.1), dur: 0.16, hit: true });
  }
  /** (2.14.20) Through a portal or the Waygate: a slow rush and a bright chime, as MapleStory's portal sound. */
  portal() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - (this.portalAt ?? -9) < 1.5) return;
    this.portalAt = now;
    if (!this.clip('whoosh_swing', { vol: 0.3, rate: 0.45, wet: 0.3 })) this.noise(0.5, { vol: 0.12, freq: 500, type: 'bandpass', slide: 1600, q: 0.8 });
    if (!this.note('bells', 84, { delay: 0.08, dur: 0.9, vol: 0.14, wet: 0.5 })) this.tone(1320, 0.4, { type: 'sine', vol: 0.05, delay: 0.08 });
  }
  /** (2.14.9) A kill's coins reaching the hero (CC0, artisticdude): a light clink, at most every 120 ms. */
  coins() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - (this.coinAt ?? -9) < 0.12) return;
    this.coinAt = now;
    this.clip(['coin_coin', 'coin_coin2', 'coin_coin3'][Math.floor(Math.random() * 3)], { vol: 0.16, rate: 0.95 + Math.random() * 0.15, dur: 0.4 });
  }
  /** (1.2) A recorded note (music/samples.js), if it has loaded; false if not (the caller plays its synth). */
  note(inst, midi, { delay = 0, dur = 0.6, vol = 0.4, wet = 0.3 } = {}) {
    if (!this.ctx || !this.sampler || !this.sampler.ready(inst)) return false;
    if (!(Number.isFinite(midi) && vol > 0 && dur > 0 && Number.isFinite(delay)) || !this.budget()) return true; // (1.9.39) (true: no synth stand-in either)
    const t = this.ctx.currentTime + delay;
    this.sampler.play(inst, midi, t, dur, vol, this.master);
    if (wet && this.verbIn) this.sampler.play(inst, midi, t, dur, vol * wet, this.verbIn);
    return true;
  }
  /** (2.117.0) A great drum some way off (a battle's: sim/battles.js); `hard`: the blow that ends the round. */
  drum(hard) { if (!this.note('taiko', hard ? 31 : 36, { vol: hard ? 0.42 : 0.24, wet: 0.55 })) this.tone(hard ? 62 : 80, 0.5, { type: 'sine', vol: hard ? 0.28 : 0.16, slide: -18 }); }
  /** (2.118.0) A fire put out (all of them together: a long breath), and one come back. */
  fireOut(all) { this.noise(all ? 1.6 : 0.7, { vol: all ? 0.22 : 0.16, freq: all ? 500 : 2600, slide: all ? 1400 : -2200 }); this.note('choir', 52, { vol: all ? 0.22 : 0.1, dur: all ? 2 : 1, wet: 0.7 }); }
  fireLit() { this.noise(0.6, { vol: 0.14, freq: 500, slide: 1500 }); this.note('harp', 64, { vol: 0.22, wet: 0.4 }); this.note('harp', 71, { vol: 0.18, delay: 0.1, wet: 0.4 }); }
  drumBreak() { this.note('taiko', 29, { vol: 0.6, wet: 0.6 }); this.clip('dd_stone1', { vol: 0.5 }); this.clip('creak1', { vol: 0.5, delay: 0.1, rate: 0.8 }); this.noise(0.7, { vol: 0.25, freq: 900, slide: -700 }); }
  netFall(n = 0) { this.noise(0.35, { vol: 0.22, freq: 2400, slide: -1700 }); this.noise(0.28, { vol: 0.3, freq: 500, slide: -300, delay: 0.45 }); if (n) { this.note('taiko', 36, { vol: 0.3, wet: 0.4, delay: 0.48 }); this.clip('creak1', { vol: 0.4, delay: 0.6, rate: 0.7 }); } }
  levelUp() {
    // (1.9.39) once in a while, however many come together
    if (!this.ctx || this.ctx.currentTime - (this.levelAt ?? -9) < 0.6) return;
    this.levelAt = this.ctx.currentTime;
    // (15 Dec) Ko Ko: "it needs to have a more obvious happy leveling up sound like maple". Our own little fanfare in
    // that spirit (not MapleStory's): a quick run up the glockenspiel, a sparkle rising, then "ta-DA" (two bright chords,
    // the second held) over warm horns and a harp, a celesta shimmering at the top. About a second and a half.
    // (15 Dec, later) Ko Ko: "the jingle sounds too high pitched, which can sound painful": an octave lower, on the harp
    // and a soft celesta (no glockenspiel, no high bells), the horns warm underneath
    const run = [60, 64, 67, 72], ta = [67, 71, 74], da = [60, 64, 67, 72];
    // (2.15.4) Ko Ko: "level up sound ... still not as good as it could be": a bright recorded chime first (Kenney's
    // Interface Sounds, CC0) and a bell to crown the held chord, under the same fanfare, louder and fuller
    this.clip('ui_maximize_006', { vol: 0.45 });
    this.clip('ui_glass_006', { vol: 0.35, delay: 0.52 });
    this.clip('k_bell_heavy1', { vol: 0.14, delay: 0.52, rate: 1.5 });
    if (this.note('harp', 60, { vol: 0.4, wet: 0.25 })) {
      run.slice(1).forEach((m, i) => this.note('harp', m, { delay: (i + 1) * 0.07, vol: 0.4, wet: 0.25 }));
      run.forEach((m, i) => this.note('celesta', m, { delay: i * 0.07, vol: 0.12, wet: 0.3 }));
      ta.forEach((m) => this.note('harp', m, { delay: 0.34, dur: 0.3, vol: 0.32, wet: 0.3 }));
      da.forEach((m, i) => this.note('harp', m, { delay: 0.52 + i * 0.025, dur: 1.5, vol: 0.36, wet: 0.4 }));
      [72, 76, 79].forEach((m) => this.note('celesta', m, { delay: 0.52, vol: 0.14, wet: 0.5 }));
      this.note('horn', 48, { delay: 0.5, dur: 1.4, vol: 0.3, wet: 0.4 }); this.note('horn', 55, { delay: 0.52, dur: 1.4, vol: 0.26, wet: 0.4 });
      this.note('bells', 64, { delay: 0.52, dur: 2, vol: 0.12, wet: 0.6 });
    } else {
      const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
      run.forEach((m, i) => this.tone(f(m), 0.18, { type: 'triangle', vol: 0.16, delay: i * 0.07 }));
      ta.forEach((m) => this.tone(f(m), 0.2, { type: 'triangle', vol: 0.12, delay: 0.34 }));
      da.forEach((m) => this.tone(f(m), 1.1, { type: 'triangle', vol: 0.12, delay: 0.52, wet: 0.4 }));
      this.tone(f(48), 1.0, { type: 'sine', vol: 0.12, delay: 0.52 });
    }
  }
  /**
   * (1.4.1) Something comes to you. Every rarity its own voice, rising in warmth rather than in pitch (a Common
   * is a soft wooden tick, an Immortal a horn chord under bells); an Eternal is a fanfare of its own. Pickups
   * that come together (a boss's spoils, swept up at once) are one phrase: the best of them, then a soft
   * patter for the rest, never a dozen chimes on top of each other.
   */
  pickup(rarity) {
    if (!this.ctx) return;
    (this.pq = this.pq || []).push(rarity | 0);
    if (!this.pqT) this.pqT = setTimeout(() => this.flushPickups(), 70);
  }
  flushPickups() {
    const q = (this.pq || []).sort((a, b) => b - a);
    this.pq = [];
    this.pqT = null;
    if (!q.length || !this.ctx) return;
    const now = this.ctx.currentTime;
    const k = now - (this.pqLast || -9) < 0.5 ? 0.6 : 1; // a second batch straight after: softer
    this.pqLast = now;
    const top = q[0];
    if (top >= 7) this.eternalFanfare();
    else this.pickupVoice(top, k);
    // the rest: a light patter, at most five, falling away
    const rest = q.slice(1, 6);
    rest.forEach((r, i) => {
      const m = [60, 62, 64, 67, 69, 72, 74, 76][Math.min(7, r)] + (i % 2 ? 0 : 7);
      if (!this.note('harp', m, { delay: 0.32 + i * 0.075, vol: 0.13 * k * (1 - i * 0.12) })) this.tone(330 * Math.pow(2, (m - 64) / 12), 0.1, { type: 'sine', vol: 0.05 * k, delay: 0.32 + i * 0.075 });
    });
  }
  /** (1.4.3) A drop heard as it falls (an Immortal): once, however many fall together (a Deep boss drops several). */
  dropChime(r) {
    if (!this.ctx || this.ctx.currentTime - (this.dropAt ?? -9) < 1.5) return;
    this.dropAt = this.ctx.currentTime;
    this.pickupVoice(r, 0.6);
  }
  pickupVoice(r, k = 1) {
    const N = (inst, m, o = {}) => this.note(inst, m, Object.assign({}, o, { vol: (o.vol || 0.3) * k }));
    if (!this.sampler || !this.sampler.ready('harp')) {
      // (the synth, until the samples load: low and soft)
      const base = 330 + r * 44;
      this.tone(base, 0.14, { type: 'sine', vol: 0.12 * k });
      if (r >= 1) this.tone(base * 1.25, 0.2, { type: 'sine', vol: 0.1 * k, delay: 0.07 });
      if (r >= 3) this.tone(base * 1.5, 0.4, { type: 'triangle', vol: 0.08 * k, delay: 0.14 });
      if (r >= 5) this.tone(base / 2, 1, { type: 'sine', vol: 0.12 * k, delay: 0.1 });
      return;
    }
    switch (r) {
      case 0: // Common: a soft wooden tick
        N('woodblock', 72, { vol: 0.14 });
        N('harp', 60, { vol: 0.2 });
        break;
      case 1: // Uncommon: two plucked notes
        N('harp', 64, { vol: 0.28 });
        N('harp', 67, { delay: 0.06, vol: 0.28 });
        break;
      case 2: // Rare: a bright three
        [67, 71, 74].forEach((m, i) => N('harp', m, { delay: i * 0.055, vol: 0.3, wet: 0.2 }));
        break;
      case 3: // Epic: harp and celesta, a little magic in it
        [64, 68, 71].forEach((m, i) => N('harp', m, { delay: i * 0.06, vol: 0.3, wet: 0.3 }));
        N('celesta', 76, { delay: 0.18, vol: 0.2, wet: 0.4 });
        break;
      case 4: // Mythic: a warm low string under a glockenspiel
        N('cello', 50, { dur: 1.2, vol: 0.26 });
        [62, 66, 69, 74].forEach((m, i) => N('harp', m, { delay: i * 0.055, vol: 0.28, wet: 0.3 }));
        N('glock', 78, { delay: 0.24, vol: 0.16, wet: 0.4 });
        break;
      case 5: // Ancient: a horn call and a bell
        N('horn', 55, { dur: 1.2, vol: 0.26 });
        N('horn', 62, { dur: 1.2, vol: 0.2, delay: 0.04 });
        [67, 71, 74, 79].forEach((m, i) => N('harp', m, { delay: 0.1 + i * 0.06, vol: 0.26, wet: 0.35 }));
        N('bells', 67, { delay: 0.35, dur: 2.5, vol: 0.22, wet: 0.4 });
        break;
      default: // Immortal: a horn chord on a drum, a run of harp, bells and voices
        N('taiko', 36, { vol: 0.3 });
        [48, 55, 64].forEach((m, i) => N('horn', m, { dur: 1.8, vol: 0.26, delay: 0.03 * i }));
        [60, 64, 67, 72, 76].forEach((m, i) => N('harp', m, { delay: 0.12 + i * 0.06, vol: 0.26, wet: 0.35 }));
        N('choir', 67, { delay: 0.2, dur: 1.8, vol: 0.2, wet: 0.5 });
        N('bells', 72, { delay: 0.45, dur: 3, vol: 0.22, wet: 0.5 });
    }
  }
  /**
   * (1.4.1) An Eternal is yours: a few bars of its own (about five seconds), a fanfare in C on horns over strings,
   * drums under it and bells at the close. main.js lowers the music while it plays.
   */
  eternalFanfare() {
    if (!this.ctx || this.ctx.currentTime - (this.fanfareAt ?? -9) < 4) return; // (1.4.3) one fanfare for a pile of them
    this.fanfareAt = this.ctx.currentTime;
    if (!this.sampler || !this.sampler.ready('horn')) { this.eternalAt = -9; return this.eternal(); }
    const b = 0.3; // a beat
    this.note('taiko', 36, { vol: 0.45 });
    this.note('taiko', 36, { delay: b, vol: 0.35 });
    this.note('taiko', 36, { delay: b * 1.5, vol: 0.3 });
    // the call: C, G, C' ... B A, C'
    [[60, 0, 0.5], [67, 2, 0.3], [72, 3, 1.2], [71, 6, 0.3], [69, 7, 0.3], [72, 8, 2.2]].forEach(([m, at, d]) => {
      this.note('horn', m, { delay: b * (1 + at), dur: d * 1.4, vol: 0.32, wet: 0.35 });
      this.note('horn', m - 12, { delay: b * (1 + at), dur: d * 1.4, vol: 0.2 });
    });
    // under it, strings: C, then F, then G, then C
    [[[48, 55, 64], 1, 1.8], [[53, 57, 65], 4.5, 1.1], [[55, 59, 62], 6, 0.9], [[48, 55, 64, 72], 8, 2.6]].forEach(([ch, at, d]) => ch.forEach((m) => this.note('strings', m, { delay: b * at, dur: d, vol: 0.16, wet: 0.4 })));
    // the harp sweeps up into the last chord; drums and bells on it
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.note('harp', m, { delay: b * 7 + i * 0.045, vol: 0.22, wet: 0.4 }));
    this.note('taiko', 36, { delay: b * 8, vol: 0.4 });
    this.note('choir', 64, { delay: b * 8, dur: 2.6, vol: 0.18, wet: 0.6 });
    this.note('choir', 72, { delay: b * 8, dur: 2.6, vol: 0.14, wet: 0.6 });
    this.note('bells', 72, { delay: b * 8.1, dur: 3.5, vol: 0.24, wet: 0.6 });
    this.note('bells', 79, { delay: b * 8.4, dur: 3.5, vol: 0.16, wet: 0.6 });
  }
  // (1.41.1) All three quest sounds are half as loud as they were: Ko Ko, 9 December 2026, "quest sounds too loud".
  /** (1.9.48) A quest's count going up (2/15): one quiet pluck, at most about five a second. */
  questTick() {
    const now = performance.now();
    if (now - (this.tickAt || 0) < 180) return;
    this.tickAt = now;
    if (this.note('celesta', 79, { dur: 0.25, vol: 0.045, wet: 0.2 })) return;
    this.tone(1175, 0.06, { type: 'sine', vol: 0.02 });
  }
  /** (1.4.1) A quest's work done (go back to them). (1.85) Ko Ko: "can you play a pleasant sound when quests are
   *  completed? (before turned in for rewards)": the old two soft harp notes went unheard in a fight. Now a bright
   *  little rising run (harp up a major chord, a celesta and a glockenspiel sparkling over it, a soft bell to close),
   *  clear over the fighting but still nothing sharp. */
  questReady() {
    if (this.note('harp', 62, { vol: 0.26, wet: 0.35 })) {
      [62, 66, 69, 74].forEach((m, i) => this.note('harp', m, { delay: i * 0.075, vol: 0.26, wet: 0.35 }));
      this.note('celesta', 78, { delay: 0.3, dur: 0.7, vol: 0.13, wet: 0.45 });
      this.note('glock', 86, { delay: 0.36, dur: 0.6, vol: 0.09, wet: 0.5 });
      this.note('bells', 74, { delay: 0.32, dur: 1.8, vol: 0.12, wet: 0.55 });
      return;
    }
    [587, 740, 880, 1175].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.07, delay: i * 0.075, wet: 0.3 }));
    this.tone(1480, 0.6, { type: 'sine', vol: 0.04, delay: 0.32, wet: 0.5 });
  }
  /**
   * (1.4.1) A quest handed in: a warm cadence (a horn lifting from G to C over a cello, the harp running up into a
   * low bell) in place of the old high ding.
   */
  questDone() {
    if (this.note('horn', 55, { dur: 0.35, vol: 0.14 })) {
      this.note('cello', 48, { delay: 0.2, dur: 1.6, vol: 0.12 });
      this.note('horn', 60, { delay: 0.2, dur: 1.4, vol: 0.15, wet: 0.35 });
      this.note('horn', 64, { delay: 0.2, dur: 1.4, vol: 0.09, wet: 0.35 });
      [60, 64, 67, 72].forEach((m, i) => this.note('harp', m, { delay: 0.22 + i * 0.07, vol: 0.14, wet: 0.35 }));
      this.note('bells', 72, { delay: 0.5, dur: 2.4, vol: 0.09, wet: 0.5 });
      return;
    }
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.06, delay: i * 0.1 }));
  }
  /** (1.4.1) Gear auto-scrapped as it came: a dry little clink, at most four times a second. */
  scrapSoft() {
    if (!this.ctx || this.ctx.currentTime - (this.scrapAt || -9) < 0.25) return;
    this.scrapAt = this.ctx.currentTime;
    if (!this.note('woodblock', 79, { vol: 0.07 })) this.noise(0.05, { vol: 0.05, freq: 2600, type: 'bandpass', q: 2 });
    this.noise(0.04, { vol: 0.035, freq: 3400, type: 'bandpass', q: 3, delay: 0.03 });
  }
  potion() {
    this.tone(400, 0.25, { type: 'sine', vol: 0.18, slide: 400 });
  }
  wave(boss) {
    if (boss && this.note('taiko', 36, { vol: 0.6 })) { this.note('taiko', 36, { delay: 0.25, vol: 0.5 }); this.note('horn', 50, { delay: 0.1, dur: 1.4, vol: 0.4 }); this.note('horn', 57, { delay: 0.1, dur: 1.4, vol: 0.3 }); return; }
    if (!boss && this.note('horn', 62, { dur: 0.25, vol: 0.4 })) { this.note('horn', 67, { delay: 0.16, dur: 0.5, vol: 0.4 }); return; }
    if (boss) {
      this.tone(98, 1.2, { type: 'sawtooth', vol: 0.22 });
      this.tone(147, 1.2, { type: 'sawtooth', vol: 0.14, delay: 0.05 });
    } else {
      this.tone(294, 0.25, { type: 'triangle', vol: 0.16 });
      this.tone(392, 0.4, { type: 'triangle', vol: 0.16, delay: 0.16 });
    }
  }
  /** (1.83) Boss fights: its entrance (in full, or again), a turn, a heavy turn, a stagger, its fall. Sampled where the
   *  instruments are in, a synth stand-in otherwise. */
  cine(kind) {
    if (kind === 'intro') {
      if (this.note('taiko', 33, { vol: 0.7 })) {
        this.note('taiko', 33, { delay: 0.42, vol: 0.55 });
        this.note('taiko', 40, { delay: 0.62, vol: 0.4 });
        this.note('strings', 40, { dur: 2.6, vol: 0.28, wet: 0.5 });
        this.note('horn', 45, { delay: 0.08, dur: 2.2, vol: 0.38, wet: 0.5 });
        this.note('horn', 52, { delay: 0.08, dur: 2.2, vol: 0.28, wet: 0.5 });
        this.note('choir', 57, { delay: 0.35, dur: 2.3, vol: 0.26, wet: 0.6 });
        return;
      }
      this.tone(55, 1.6, { type: 'sawtooth', vol: 0.2, wet: 0.4 });
      this.tone(82, 1.6, { type: 'sawtooth', vol: 0.13, delay: 0.08, wet: 0.4 });
      this.noise(0.5, { vol: 0.3, freq: 160 });
      return;
    }
    if (kind === 'again') {
      if (this.note('taiko', 36, { vol: 0.55 })) { this.note('horn', 48, { delay: 0.05, dur: 1.1, vol: 0.3, wet: 0.4 }); return; }
      this.noise(0.4, { vol: 0.26, freq: 180 });
      return;
    }
    if (kind === 'phase' || kind === 'turn') {
      const heavy = kind === 'phase';
      if (this.note('taiko', heavy ? 31 : 36, { vol: heavy ? 0.7 : 0.5 })) {
        [60, 63, 67].forEach((m, i) => this.note('choir', m - (heavy ? 12 : 0), { delay: 0.04 * i, dur: heavy ? 1.6 : 1, vol: 0.22, wet: 0.6 }));
        if (heavy) this.note('cello', 36, { dur: 1.6, vol: 0.4 });
        return;
      }
      this.tone(heavy ? 65 : 98, 0.9, { type: 'sawtooth', vol: 0.18, slide: -20, wet: 0.4 });
      this.noise(0.35, { vol: 0.25, freq: 220 });
      return;
    }
    if (kind === 'stagger') {
      if (this.note('bells', 84, { vol: 0.32, dur: 1 })) { this.note('glock', 91, { delay: 0.05, vol: 0.22, dur: 0.6 }); return; }
      this.tone(1318, 0.5, { type: 'triangle', vol: 0.12 });
      return;
    }
    if (kind === 'fall') {
      if (this.note('bells', 72, { vol: 0.42, dur: 2.4, wet: 0.6 })) {
        this.note('taiko', 33, { vol: 0.45 });
        [60, 64, 67, 72].forEach((m, i) => this.note('choir', m, { delay: 0.2 + 0.05 * i, dur: 2.8, vol: 0.2, wet: 0.7 }));
        this.note('horn', 48, { delay: 0.25, dur: 2.6, vol: 0.32, wet: 0.5 });
        this.note('strings', 55, { delay: 0.3, dur: 2.8, vol: 0.22, wet: 0.6 });
        return;
      }
      [262, 330, 392, 523].forEach((f, i) => this.tone(f, 1.6, { type: 'triangle', vol: 0.12, delay: 0.06 * i, wet: 0.5 }));
    }
  }
  clear() {
    if (this.note('horn', 67, { dur: 0.3, vol: 0.4 })) { this.note('horn', 72, { delay: 0.1, dur: 0.3, vol: 0.4 }); this.note('horn', 76, { delay: 0.2, dur: 0.9, vol: 0.4 }); return; }
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.15, delay: i * 0.1 }));
  }
  defeat() {
    if (this.note('cello', 52, { dur: 0.5, vol: 0.45 })) { [48, 43, 36].forEach((m, i) => this.note('cello', m, { delay: 0.18 * (i + 1), dur: i === 2 ? 2 : 0.5, vol: 0.45 })); return; }
    [330, 262, 196, 131].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.2, delay: i * 0.18 }));
  }
  /** (1.11) The Clockless's tick: a dry, deep clock-tock, with a bell under it. */
  tick() {
    this.noise(0.05, { vol: 0.32, freq: 2600, type: 'bandpass' });
    this.tone(196, 0.5, { type: 'triangle', vol: 0.12, slide: -20 });
    this.tone(392, 0.9, { type: 'sine', vol: 0.05, delay: 0.02 });
  }
  slow() {
    // Time slowing: a long falling tone under a soft wash.
    this.tone(880, 0.9, { type: 'sine', vol: 0.16, slide: -700 });
    this.noise(0.8, { vol: 0.12, freq: 2400, slide: -2100 });
  }
  dodge() {
    this.noise(0.18, { vol: 0.22, freq: 1200, type: 'bandpass', slide: 3200, q: 1.5 });
    this.tone(1320, 0.25, { type: 'sine', vol: 0.14, delay: 0.04 });
  }
  /** (2.47.0) The last breaths: soft, for there are many of them; each burst that follows on another is a step higher. */
  breathStep(gap) { const t = this.ctx ? this.ctx.currentTime : 0, dt = t - (this.breathAt ?? -9); if (dt < gap) return -1; this.breathN = dt < 0.9 ? Math.min(7, (this.breathN || 0) + 1) : 0; this.breathAt = t; return this.breathN; }
  breathBurst(fx) {
    const n = this.breathStep(0.05); if (n < 0) return;
    const f = [262, 294, 330, 392, 440, 523, 587, 659][n], wet = fx === 'sick' || fx === 'spore' || fx === 'honey' || fx === 'ink';
    this.noise(0.18, { vol: 0.16, freq: wet ? 700 : 1500, slide: wet ? -450 : -900 });
    this.tone(f, 0.22, { type: 'triangle', vol: 0.1, slide: wet ? f * 0.5 : -f * 0.3 });
    if (fx === 'gold') this.tone(f * 6, 0.16, { type: 'sine', vol: 0.04, delay: 0.03 });
  }
  breathSpark() { const n = this.breathStep(0.05); if (n < 0) return; this.noise(0.09, { vol: 0.12, freq: 5200, type: 'highpass' }); this.tone(900 + n * 120, 0.09, { type: 'square', vol: 0.025, slide: 700 }); }
  breathLure() { if (this.breathStep(0.12) < 0) return; this.tone(740, 0.5, { type: 'sine', vol: 0.06, slide: -220, wet: 0.5 }); this.tone(1110, 0.4, { type: 'sine', vol: 0.03, slide: -330, delay: 0.05, wet: 0.5 }); }
  breathGust() { if (this.breathStep(0.2) < 0) return; this.noise(0.32, { vol: 0.09, freq: 900, slide: 1800 }); }
  breathDew() { if (this.breathStep(0.2) < 0) return; this.tone(1175, 0.12, { type: 'sine', vol: 0.05 }); this.tone(1568, 0.2, { type: 'sine', vol: 0.04, delay: 0.06 }); }
  shatter() {
    // Breaking ice: a bright crack and a glassy chime.
    this.noise(0.12, { vol: 0.22, freq: 4200, type: 'highpass' });
    this.tone(1760, 0.18, { type: 'triangle', vol: 0.09, slide: -400 });
    this.tone(2640, 0.12, { type: 'sine', vol: 0.05, delay: 0.03 });
  }
  lightning() {
    this.noise(0.3, { vol: 0.5, freq: 6000, slide: -5200 });
    this.tone(110, 0.3, { type: 'sawtooth', vol: 0.2, slide: -60 });
  }
  augment() {
    if (this.note('celesta', 79, { vol: 0.35 })) { [86, 91, 98].forEach((m, i) => this.note('celesta', m, { delay: 0.06 * (i + 1), vol: 0.35 })); return; }
    [392, 587, 784, 1175].forEach((f, i) => this.tone(f, 0.45, { type: 'sine', vol: 0.18, delay: i * 0.06 }));
  }
  rankUp() {
    if (this.note('bells', 76, { dur: 2, vol: 0.4 })) { this.note('bells', 83, { delay: 0.09, dur: 2, vol: 0.35 }); return; }
    this.tone(660, 0.14, { type: 'triangle', vol: 0.18 });
    this.tone(990, 0.26, { type: 'triangle', vol: 0.18, delay: 0.09 });
  }
  upgrade() {
    this.noise(0.05, { vol: 0.3, freq: 4000, type: 'highpass' });
    this.tone(1200, 0.2, { type: 'triangle', vol: 0.22 });
    this.tone(1800, 0.3, { type: 'sine', vol: 0.14, delay: 0.08 });
  }
  /**
   * (2.15.4) Divine Providence. Ko Ko: "level up sound and divine providence still not as good as it could be". It was the
   * level-up's fanfare borrowed. Its own: a deep bell struck, a choir-like swell (stacked soft horns and celesta on a
   * held major chord, rising), glass ringing out as the light strikes, a low thud for what it smote.
   */
  providence() {
    if (!this.ctx) return;
    this.clip('k_bell_heavy3', { vol: 0.4, rate: 0.6 });
    this.clip('ui_glass_002', { vol: 0.35, delay: 0.18 });
    this.clip('k_punch_heavy4', { vol: 0.35, rate: 0.6, delay: 0.12 });
    const chord = [55, 59, 62, 67];
    if (this.note('horn', 43, { vol: 0.3, dur: 2, wet: 0.6 })) {
      chord.forEach((m, i) => this.note('horn', m - 12, { delay: 0.05 + i * 0.04, dur: 2.2, vol: 0.18, wet: 0.6 }));
      chord.forEach((m, i) => this.note('celesta', m + 12, { delay: 0.25 + i * 0.09, dur: 1.6, vol: 0.12, wet: 0.7 }));
      this.note('bells', 79, { delay: 0.5, dur: 2.5, vol: 0.1, wet: 0.8 });
    } else {
      const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
      chord.forEach((m, i) => this.tone(f(m), 1.6, { type: 'sine', vol: 0.08, delay: 0.05 + i * 0.05, wet: 0.6 }));
    }
  }
  ui() {
    if (this.clip('metalClick', { vol: 0.22, rate: 1.25 })) return; // (1.36.1) recorded: a small latch; (2.4.1) half as loud (it was sharp beside the music)
    // (1.12.10) a button: a soft wooden tap under a little bell, warmer than the old beep
    this.noise(0.03, { vol: 0.05, freq: 2200, type: 'bandpass', q: 1.4 });
    this.tone(1320, 0.09, { type: 'sine', vol: 0.05, wet: 0.15 });
    this.tone(660, 0.06, { type: 'triangle', vol: 0.04 });
  }
  /** (1.12.10) The pointer over a button: the faintest tick (at most one every 60 ms, so a sweep is not a rattle). */
  uiHover() {
    const now = performance.now();
    if (now - (this.hoverAt || 0) < 60) return;
    this.hoverAt = now;
    this.tone(2400, 0.025, { type: 'sine', vol: 0.018 });
  }
  // (2.68.0) A path picked: one recording of its own (tools/sound/pathpicks.py), nothing on top of it, the one before it faded out.
  // (2.50.0) On into play with it: the path's sound, a swell and a low blow under it as the page goes white.
  classGo(spec) {
    this.classPick(spec);
    this.whoosh(0.6, 0.3, 0.4, 0.3); // (recorded sounds, as the picks are)
    [60, 67, 72, 79].forEach((m, i) => this.note('harp', m, { vol: 0.22, delay: 0.24 + i * 0.07, dur: 1.4, wet: 0.5 }));
    this.note('taiko', 36, { vol: 0.5, delay: 0.62, dur: 1.2, wet: 0.4 });
  }
  /** wait: seconds until it begins (2.77.2: the path's scene builds first, ui/pathentry.js `lead`; the click itself is heard at once). */
  classPick(spec, wait = 0) {
    if (!this.ctx && this.unlock) this.unlock(); // (the first click of a visit: the sound starts here)
    const name = pickOf(spec);
    if (!name || !this.ctx) { this.ui(); return; }
    this.lastPlay = performance.now(); // (the page's plain click stays out of it)
    const mine = (this.pickTurn = (this.pickTurn || 0) + 1), asked = performance.now() + wait * 1000;
    if (wait) { this.stopPick(); this.tone(520, 0.05, { type: 'sine', vol: 0.05 }); }
    const go = () => {
      if (mine !== this.pickTurn || performance.now() - asked > 600) return; // (another was chosen while this one loaded, or it came too late to belong to the click: silence, not a sound out of nowhere)
      if (this.clipReady(name)) { this.stopPick(); this.clip(name, { vol: 1, keep: this.pickVoices }); return; }
      const c = this.clips.get(name); if (!(c && c.failed)) setTimeout(go, 50); // (still coming: the first pick of a visit)
    };
    if (wait) setTimeout(go, wait * 1000); else go();
  }
  /** (2.20.4) the pick before this one, faded out in a twentieth of a second (two picks never sound at once) */
  stopPick() {
    this.pickVoices = this.pickVoices || [];
    const now = this.ctx.currentTime;
    for (const v of this.pickVoices) { try { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.015); v.src.stop(now + 0.08); } catch { /* ended already */ } }
    this.pickVoices.length = 0;
  }
  denied() {
    this.tone(160, 0.08, { type: 'square', vol: 0.05 });
  }
}
