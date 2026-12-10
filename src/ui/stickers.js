// (1.9) Stickers, drawn in code (the same on every computer, no emoji font): the faces in a speech bubble, and the
// bosses' stickers as round badges, a little cartoon of each, earned on Nightmare. drawSticker(g, id, size) paints
// one into a 2D canvas; stickerCanvas(id) gives a cached 128 px canvas (for the HUD and for the sprites over heads).
import { STICKER_BY_ID } from '../sim/emotes.js';

const INK = '#2a1e2e';
const TAU = Math.PI * 2;

/** A speech bubble round it. */
function bubble(g) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#ffffff';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(64, 58, 52, 48, 0, 0, TAU);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(54, 102); g.lineTo(62, 122); g.lineTo(72, 103);
  g.fill();
  g.stroke();
  g.fillRect(52, 96, 22, 7);
}
/** The faces, in a speech bubble (from Lacuna's emoticons). */
function drawFace(g, id) {
  bubble(g);
  glyph(g, id);
}
/** The feeling itself (a cartoon face, a heart, a mark), centred on (64, 58), about 70 px across. */
function glyph(g, id) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const face = (fill = '#ffd34d') => {
    g.fillStyle = fill; g.strokeStyle = '#3a2a1a'; g.lineWidth = 4;
    g.beginPath(); g.arc(64, 58, 34, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#3a2a1a';
  };
  const dot = (x, y, r = 4.5) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const arc = (x, y, r, a0, a1) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
  const cheeks = () => { g.fillStyle = 'rgba(255,110,110,0.55)'; dot(44, 66, 6); dot(84, 66, 6); g.fillStyle = '#3a2a1a'; };
  switch (id) {
    case 'happy': face(); dot(52, 50); dot(76, 50); cheeks(); arc(64, 60, 15, 0.2 * Math.PI, 0.8 * Math.PI); break;
    case 'laugh':
      face(); arc(52, 52, 6, Math.PI * 1.1, Math.PI * 1.9); arc(76, 52, 6, Math.PI * 1.1, Math.PI * 1.9);
      g.beginPath(); g.moveTo(48, 62); g.quadraticCurveTo(64, 88, 80, 62); g.closePath(); g.fillStyle = '#7a2a2a'; g.fill(); g.stroke(); break;
    case 'love':
      g.fillStyle = '#ff4a6a'; g.strokeStyle = '#7a1a2a'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(64, 86); g.bezierCurveTo(24, 60, 34, 26, 64, 42); g.bezierCurveTo(94, 26, 104, 60, 64, 86); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; dot(50, 44, 5); break;
    case 'wow': face(); dot(52, 48, 5.5); dot(76, 48, 5.5); g.beginPath(); g.ellipse(64, 70, 7, 9, 0, 0, TAU); g.fill(); break;
    case 'sad':
      face(); dot(52, 52); dot(76, 52); arc(64, 80, 13, 1.2 * Math.PI, 1.8 * Math.PI);
      g.fillStyle = '#5ab4ff'; g.beginPath(); g.moveTo(80, 58); g.quadraticCurveTo(86, 70, 80, 74); g.quadraticCurveTo(74, 70, 80, 58); g.fill(); break;
    case 'angry':
      face('#ff7a5a'); g.lineWidth = 4.5; g.beginPath(); g.moveTo(44, 42); g.lineTo(58, 48); g.moveTo(84, 42); g.lineTo(70, 48); g.stroke();
      dot(53, 54); dot(75, 54); arc(64, 80, 12, 1.2 * Math.PI, 1.8 * Math.PI); break;
    case 'sweat':
      face(); g.lineWidth = 4; g.beginPath(); g.moveTo(47, 52); g.lineTo(57, 50); g.moveTo(71, 50); g.lineTo(81, 52); g.stroke();
      g.beginPath(); g.moveTo(52, 70); g.lineTo(76, 70); g.stroke();
      g.fillStyle = '#5ab4ff'; g.strokeStyle = '#2a6aaa'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(90, 28); g.quadraticCurveTo(100, 44, 90, 50); g.quadraticCurveTo(80, 44, 90, 28); g.fill(); g.stroke(); break;
    case 'question': g.fillStyle = '#3a6aff'; g.font = '900 78px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 62); break;
    case 'exclaim': g.fillStyle = '#ff3a3a'; g.font = '900 78px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 64, 62); break;
    case 'music':
      g.fillStyle = '#7a4aff'; g.strokeStyle = '#7a4aff'; g.lineWidth = 6;
      dot(46, 76, 9); dot(82, 68, 9);
      g.beginPath(); g.moveTo(54, 76); g.lineTo(54, 34); g.lineTo(90, 26); g.lineTo(90, 68); g.stroke();
      g.beginPath(); g.moveTo(54, 44); g.lineTo(90, 36); g.stroke(); break;
    default: face();
  }
}

// --- the bosses' badges ------------------------------------------------------------------------------------------

/** A round badge: a gradient disc, a dark rim, a gold edge (they are earned on Nightmare). */
function badge(g, c0, c1) {
  const gr = g.createRadialGradient(56, 48, 8, 64, 64, 58);
  gr.addColorStop(0, c0);
  gr.addColorStop(1, c1);
  g.fillStyle = gr;
  g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.fill();
  g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#f2c860';
  g.beginPath(); g.arc(64, 64, 51, 0, TAU); g.stroke();
}
function caption(g, text, fill = '#f2c860') {
  if (!text) return;
  g.save();
  g.font = '900 24px system-ui, sans-serif';
  const w = Math.max(44, g.measureText(text).width + 22);
  g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath();
  if (g.roundRect) g.roundRect(64 - w / 2, 92, w, 30, 10); else g.rect(64 - w / 2, 92, w, 30);
  g.fill(); g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 108);
  g.restore();
}
const P = (g, pts, fill, stroke = INK, w = 4) => {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
};
const C = (g, x, y, r, fill, stroke = INK, w = 4) => {
  g.beginPath(); g.arc(x, y, r, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
};
const E = (g, x, y, rx, ry, fill, stroke = INK, w = 4, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
};
const L = (g, pts, w = 4, stroke = INK) => {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = stroke; g.lineWidth = w; g.stroke();
};
const smile = (g, x, y, r, w = 4) => { g.beginPath(); g.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); };
const eyes = (g, y, dx = 11, r = 4, x = 64) => { C(g, x - dx, y, r, INK, null); C(g, x + dx, y, r, INK, null); C(g, x - dx + 1.5, y - 1.5, r * 0.35, '#fff', null); C(g, x + dx + 1.5, y - 1.5, r * 0.35, '#fff', null); };

const BADGES = {
  // Aldric, who held the gate: a helmet, saluting
  b_boss(g) {
    badge(g, '#7a8aa8', '#2a3448');
    E(g, 64, 62, 30, 32, '#c8ccd6');
    P(g, [38, 58, 90, 58, 90, 66, 38, 66], '#2a2a34', INK, 3);
    L(g, [64, 30, 64, 92], 4);
    P(g, [56, 26, 72, 26, 68, 14, 60, 14], '#3a6ad8', INK, 3);
    caption(g, 'HELD!');
  },
  // Tobin, asleep in his garden
  b_boss2(g) {
    badge(g, '#8ad87a', '#2a5a2a');
    P(g, [42, 70, 86, 70, 80, 94, 48, 94], '#b0583a');
    E(g, 64, 60, 22, 20, '#f2d8b0');
    L(g, [54, 58, 60, 58], 3); L(g, [68, 58, 74, 58], 3);
    smile(g, 64, 62, 6, 3);
    L(g, [64, 40, 64, 26], 4, '#3a8a3a');
    E(g, 56, 26, 9, 5, '#5ab85a', INK, 3, -0.5); E(g, 72, 24, 9, 5, '#5ab85a', INK, 3, 0.5);
    caption(g, 'zzz', '#c8f0c0');
  },
  // the Queen: a crown, and a heart under it
  b_boss3(g) {
    badge(g, '#f0d8f8', '#6a3a8a');
    P(g, [36, 52, 46, 30, 56, 46, 64, 26, 72, 46, 82, 30, 92, 52], '#f2c860');
    P(g, [36, 52, 92, 52, 92, 60, 36, 60], '#e8b040', INK, 3);
    g.fillStyle = '#ff6a8a'; g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, 102); g.bezierCurveTo(30, 80, 40, 58, 64, 72); g.bezierCurveTo(88, 58, 98, 80, 64, 102); g.fill(); g.stroke();
  },
  // the Herald's bell
  b_herald(g) {
    badge(g, '#f8e0a0', '#a8601a');
    P(g, [44, 78, 50, 46, 64, 34, 78, 46, 84, 78], '#f2c860');
    C(g, 64, 84, 7, '#a86a2a');
    L(g, [30, 44, 38, 50], 4); L(g, [98, 44, 90, 50], 4); L(g, [28, 64, 36, 64], 4); L(g, [100, 64, 92, 64], 4);
    caption(g, 'DING!');
  },
  // the Cinder: a hungry little ember
  b_cinder(g) {
    badge(g, '#ffb05a', '#7a1a0a');
    P(g, [64, 24, 82, 50, 88, 74, 64, 92, 40, 74, 46, 50], '#ff7a2a');
    P(g, [64, 46, 74, 62, 72, 80, 56, 80, 54, 62], '#ffd34d', null);
    eyes(g, 62, 8, 3.5);
    P(g, [56, 72, 72, 72, 64, 80], '#7a1a0a', INK, 3);
    caption(g, 'nom');
  },
  // the Undertow: a wave with no face, and a question
  b_undertow(g) {
    badge(g, '#8ad0f0', '#1a3a6a');
    g.fillStyle = '#3a8ad8'; g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.moveTo(26, 86); g.bezierCurveTo(40, 40, 76, 30, 92, 50); g.bezierCurveTo(78, 46, 70, 60, 84, 70); g.bezierCurveTo(96, 78, 104, 86, 102, 86); g.closePath(); g.fill(); g.stroke();
    C(g, 66, 56, 12, '#e8f4ff');
    g.fillStyle = INK; g.font = '900 20px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 66, 57);
  },
  // the Root Mother: a flower opening
  b_rootmother(g) {
    badge(g, '#f8c8d8', '#5a2a3a');
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; E(g, 64 + Math.cos(a) * 18, 58 + Math.sin(a) * 18, 13, 9, '#ff8ab0', INK, 3, a); }
    C(g, 64, 58, 12, '#ffd34d');
    eyes(g, 56, 5, 2.2);
    smile(g, 64, 59, 4, 2.5);
    L(g, [64, 76, 64, 100], 4, '#3a8a3a');
  },
  // the Choir: a little singing face, and notes
  b_choir(g) {
    badge(g, '#d8f0ff', '#3a4a8a');
    C(g, 58, 64, 24, '#f8f0e8');
    L(g, [46, 58, 52, 56], 3); L(g, [64, 56, 70, 58], 3);
    E(g, 58, 74, 6, 8, '#7a2a3a', INK, 3);
    g.fillStyle = '#7a4aff'; g.strokeStyle = '#7a4aff'; g.lineWidth = 4;
    C(g, 88, 48, 5, '#7a4aff', null); L(g, [93, 48, 93, 28], 4, '#7a4aff');
    C(g, 98, 70, 4, '#7a4aff', null); L(g, [102, 70, 102, 54], 3, '#7a4aff');
  },
  // the Asker: a halo over a polite smile
  b_asker(g) {
    badge(g, '#fff4d8', '#a88a4a');
    E(g, 64, 32, 24, 7, null, '#f2c860', 6);
    C(g, 64, 64, 26, '#f8f0e0');
    L(g, [52, 60, 58, 60], 3); L(g, [70, 60, 76, 60], 3);
    smile(g, 64, 66, 8, 3);
    caption(g, 'OK');
  },
  // the Doorkeeper: a key
  b_ianitor(g) {
    badge(g, '#e8e0d0', '#5a4a3a');
    C(g, 48, 52, 15, '#f2c860');
    C(g, 48, 52, 6, '#5a4a3a', INK, 3);
    P(g, [60, 58, 100, 78, 96, 86, 56, 66], '#f2c860', INK, 3);
    P(g, [84, 80, 88, 90, 94, 88, 92, 82], '#f2c860', INK, 3);
  },
  // the Arbiter: a gavel coming down
  b_arbiter(g) {
    badge(g, '#e0d8f0', '#3a2a5a');
    P(g, [36, 40, 74, 30, 80, 46, 42, 56], '#a8703a');
    P(g, [62, 44, 68, 42, 88, 86, 82, 88], '#7a4a2a', INK, 3);
    P(g, [34, 84, 94, 84, 94, 90, 34, 90], '#5a3a2a', INK, 3);
    caption(g, 'NO.');
  },
  // Desiderium: grabby hands
  b_desiderium(g) {
    badge(g, '#ffe8a0', '#8a5a1a');
    for (const s of [-1, 1]) {
      const x = 64 + s * 20;
      E(g, x, 62, 14, 18, '#f8e0c0');
      for (let k = 0; k < 4; k++) E(g, x - 9 + k * 6, 44, 3.5, 8, '#f8e0c0', INK, 3);
    }
    C(g, 64, 40, 6, '#f2c860');
    caption(g, 'MINE');
  },
  // Fiat, told no: a stamp
  b_fiat(g) {
    badge(g, '#fff0d0', '#8a6a2a');
    g.save(); g.translate(64, 60); g.rotate(-0.25);
    g.strokeStyle = '#d83a3a'; g.lineWidth = 6;
    if (g.roundRect) { g.beginPath(); g.roundRect(-36, -20, 72, 40, 6); g.stroke(); } else g.strokeRect(-36, -20, 72, 40);
    g.fillStyle = '#d83a3a'; g.font = '900 30px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NO', 0, 2);
    g.restore();
  },
  // the Stillness: a calm face, eyes shut
  b_stillness(g) {
    badge(g, '#e0f0f0', '#3a5a6a');
    C(g, 64, 60, 28, '#f0f4f8');
    g.lineWidth = 3; g.strokeStyle = INK;
    g.beginPath(); g.arc(52, 58, 6, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.beginPath(); g.arc(76, 58, 6, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    L(g, [58, 74, 70, 74], 3);
    caption(g, '...');
  },
  // the Cairn-Lord: a stack of stones with a stern face
  b_cairnlord(g) {
    badge(g, '#c8c8b8', '#4a4a3a');
    E(g, 64, 90, 28, 12, '#8a8a7a'); E(g, 64, 68, 24, 13, '#9a9a8a'); E(g, 64, 46, 18, 12, '#aaaa9a');
    L(g, [56, 44, 62, 46], 3); L(g, [72, 44, 66, 46], 3);
    C(g, 58, 49, 2.5, INK, null); C(g, 70, 49, 2.5, INK, null);
    L(g, [60, 54, 68, 54], 3);
    g.fillStyle = 'rgba(160,160,160,0.6)'; C(g, 50, 72, 3, '#6a6a5a', null);
  },
  // Vesper: a smug grin, grey hair
  b_vesper(g) {
    badge(g, '#ffc89a', '#3a1a2a');
    C(g, 64, 64, 28, '#e8d4c0');
    P(g, [36, 56, 44, 30, 64, 24, 84, 30, 92, 56, 80, 42, 64, 40, 48, 42], '#c8c4c0');
    L(g, [48, 58, 58, 61], 3); L(g, [70, 61, 80, 58], 3);
    g.beginPath(); g.moveTo(52, 74); g.quadraticCurveTo(68, 82, 80, 70); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
    E(g, 88, 34, 6, 3, '#ff7a2a', null, 0, 0.4);
  },
  // the Circle-Keeper: an eye in a ring
  b_circlekeeper(g) {
    badge(g, '#c8a8f0', '#2a1a4a');
    C(g, 64, 62, 34, null, '#ff9a3a', 6);
    E(g, 64, 62, 22, 13, '#f8f0ff');
    C(g, 64, 62, 9, '#7a3aff');
    C(g, 64, 62, 4, INK, null);
    C(g, 67, 59, 2, '#fff', null);
  },
  // the Ash Mother: a grey wolf pup with big eyes
  b_ashmother(g) {
    badge(g, '#ffd0a0', '#5a3a2a');
    P(g, [38, 46, 44, 22, 56, 40], '#8a8480'); P(g, [90, 46, 84, 22, 72, 40], '#8a8480');
    E(g, 64, 62, 28, 25, '#a8a4a0');
    E(g, 64, 76, 14, 10, '#e8e0d8', INK, 3);
    C(g, 52, 60, 7, INK, null); C(g, 76, 60, 7, INK, null);
    C(g, 54, 57, 2.5, '#fff', null); C(g, 78, 57, 2.5, '#fff', null);
    E(g, 64, 72, 4, 3, INK, null);
    E(g, 46, 40, 3, 2, '#ff7a2a', null);
  },
  // Ondra: unimpressed
  b_ondra(g) {
    badge(g, '#e8a0a8', '#3a0a1a');
    C(g, 64, 64, 28, '#e8d0c0');
    P(g, [36, 58, 40, 32, 64, 26, 88, 32, 92, 58, 86, 40, 64, 36, 42, 40], '#3a1a22');
    L(g, [48, 60, 58, 60], 4); L(g, [70, 60, 80, 60], 4);
    C(g, 54, 63, 2.5, INK, null); C(g, 74, 63, 2.5, INK, null);
    L(g, [56, 78, 72, 78], 3.5);
  },
  // What Looks Back: a huge eye peeking through a crack
  b_lookback(g) {
    badge(g, '#5a3a8a', '#0a0414');
    P(g, [56, 18, 70, 18, 66, 40, 76, 62, 62, 90, 70, 110, 54, 110, 46, 88, 58, 64, 50, 40], '#0a0414', '#b07aff', 3);
    E(g, 62, 62, 14, 10, '#f8f0ff', null);
    C(g, 64, 62, 6, '#b07aff', null);
    C(g, 64, 62, 2.5, INK, null);
  },
  // (1.11.3) the Seneschal: a face of white thread, one eyebrow up, waiting for a name
  b_seneschal(g) {
    badge(g, '#e8dcff', '#3a2a5a');
    E(g, 64, 62, 24, 30, '#f4f0f8');
    for (let i = 0; i < 5; i++) L(g, [44 + i * 10, 36, 46 + i * 9, 88], 1.5, '#c8b8e8');
    L(g, [50, 52, 60, 50], 3); L(g, [68, 46, 80, 50], 3);
    C(g, 55, 59, 2.8, INK, null); C(g, 73, 59, 2.8, INK, null);
    L(g, [58, 76, 70, 76], 3);
    caption(g, 'NAME?');
  },
  // Maelis, the Regent of Ash: silver hair, a crown of five black points, not impressed
  b_regent(g) {
    badge(g, '#ffb070', '#2a1a22');
    C(g, 64, 66, 26, '#f0dccc');
    P(g, [38, 70, 40, 40, 64, 34, 88, 40, 90, 70, 84, 50, 64, 44, 44, 50], '#e8e8f0');
    P(g, [44, 40, 48, 24, 54, 36, 59, 20, 64, 34, 69, 20, 74, 36, 80, 24, 84, 40], '#2a2430', INK, 3);
    L(g, [50, 62, 59, 64], 3); L(g, [69, 64, 78, 62], 3);
    C(g, 55, 67, 2.4, INK, null); C(g, 73, 67, 2.4, INK, null);
    L(g, [58, 80, 70, 80], 3);
  },
  // the Clockless: a brass clock face with no hands, a ring of gears
  b_clockless(g) {
    badge(g, '#f2d68a', '#3a2c1a');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; C(g, 64 + Math.cos(a) * 34, 60 + Math.sin(a) * 34, 7, '#c89a4a', INK, 2.5); }
    C(g, 64, 60, 28, '#e8c070', INK, 4);
    C(g, 64, 60, 22, '#f6e2b0', '#a07a3a', 2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; L(g, [64 + Math.cos(a) * 17, 60 + Math.sin(a) * 17, 64 + Math.cos(a) * 20, 60 + Math.sin(a) * 20], 2); }
    C(g, 64, 60, 2.5, INK, null);
    caption(g, 'TICK');
  },
  // Thread-Bearer: a hand with a gold thread wound round one finger
  b_threadbearer(g) {
    badge(g, '#ffd27a', '#2a1a22');
    P(g, [44, 96, 44, 64, 50, 58, 56, 62, 56, 34, 62, 28, 68, 34, 68, 56, 74, 52, 80, 56, 82, 96], '#2a2430', INK, 3.5);
    for (let i = 0; i < 4; i++) E(g, 62, 40 + i * 5, 8, 2.4, null, '#ffd27a', 2.5);
    g.beginPath(); g.moveTo(70, 44); g.quadraticCurveTo(96, 40, 92, 18); g.strokeStyle = '#ffd27a'; g.lineWidth = 2.5; g.stroke();
    caption(g, 'WAIT');
  },
  // (1.9.4) the Frostlight Festival: a snowman, a present, a mug of cocoa
  f_snow(g) {
    badge(g, '#c8e8ff', '#3a5a8a');
    C(g, 64, 84, 24, '#ffffff');
    C(g, 64, 48, 17, '#ffffff');
    C(g, 58, 45, 2.6, INK, null); C(g, 70, 45, 2.6, INK, null);
    P(g, [64, 50, 80, 54, 64, 55], '#ff8a2a', INK, 2);
    smile(g, 64, 50, 8, 2.5);
    P(g, [46, 62, 82, 62, 80, 68, 48, 68], '#d84a4a', INK, 3);
    P(g, [70, 66, 78, 66, 80, 82, 72, 80], '#d84a4a', INK, 3);
    C(g, 64, 80, 2.5, INK, null); C(g, 64, 90, 2.5, INK, null);
  },
  f_gift(g) {
    badge(g, '#ffd0d8', '#7a2a3a');
    P(g, [34, 58, 94, 58, 94, 104, 34, 104], '#e85a6a');
    P(g, [30, 46, 98, 46, 98, 60, 30, 60], '#ff7a8a');
    P(g, [58, 46, 70, 46, 70, 104, 58, 104], '#f2c860', INK, 3);
    E(g, 52, 38, 12, 8, '#f2c860', INK, 3, -0.4); E(g, 76, 38, 12, 8, '#f2c860', INK, 3, 0.4);
    C(g, 64, 42, 5, '#f2c860');
  },
  f_cocoa(g) {
    badge(g, '#f0d8b8', '#5a3a2a');
    P(g, [38, 52, 84, 52, 80, 100, 42, 100], '#c8e0f0');
    E(g, 61, 54, 23, 6, '#7a4a2a', INK, 3);
    E(g, 90, 72, 9, 12, null, INK, 5);
    E(g, 52, 50, 6, 4, '#fff', null); E(g, 66, 52, 5, 3.5, '#fff', null);
    for (const x of [52, 64, 76]) L(g, [x, 40, x - 4, 30, x, 20], 3, '#ffffff');
    eyes(g, 76, 8, 3, 61);
    smile(g, 61, 82, 5, 2.5);
  },
  // (1.9.1) a Breach sealed: a torn seam stitched shut, with a thumbs-up glow
  br_seal(g) {
    badge(g, '#ffb070', '#3a1a10');
    P(g, [64, 20, 76, 44, 58, 60, 74, 82, 62, 102, 52, 82, 66, 62, 48, 44], '#1a0a08', '#ff7a2a', 3);
    for (const y of [36, 52, 68, 84]) L(g, [48, y, 80, y + 4], 5, '#f2e6d0');
    caption(g, 'SEALED');
  },
  // (1.9.13) a Warlord's helmet with a big dent in it, and stars going round
  br_lord(g) {
    badge(g, '#ffc890', '#4a1a0a');
    P(g, [34, 74, 38, 44, 64, 30, 90, 44, 94, 74, 82, 70, 64, 76, 46, 70], '#5a5048');
    P(g, [56, 36, 64, 52, 72, 38], '#3a3230', INK, 3);
    L(g, [44, 60, 84, 60], 4, '#ff7a2a');
    for (const [x, y] of [[40, 26], [64, 18], [88, 26]]) P(g, [x, y - 7, x + 2, y - 2, x + 7, y, x + 2, y + 2, x, y + 7, x - 2, y + 2, x - 7, y, x - 2, y - 2], '#f2c860', INK, 2);
    caption(g, 'BONK');
  },
  // (1.9.1) rank on rank: a row of little ash-grey helmets, one winking
  br_rank(g) {
    badge(g, '#ff9a3a', '#2a0a0a');
    for (const [x, y, s] of [[34, 52, 0.8], [94, 52, 0.8], [50, 66, 0.95], [78, 66, 0.95], [64, 80, 1.1]]) {
      E(g, x, y, 13 * s, 12 * s, '#6a6058');
      L(g, [x - 9 * s, y, x + 9 * s, y], 3, '#ff7a2a');
    }
    L(g, [58, 84, 62, 84], 3, '#ffe0a0'); C(g, 70, 84, 2, '#ffe0a0', null);
  },
};

// --- (1.71.10) the faces are the sender's own ---------------------------------------------------------------------
// Ko Ko, 10 December 2026: "make the stickers using the sub-classes face features rather than the generic ones". Each
// class and subclass has its face cut from its own painted portrait (assets/stickers/face_<id>.webp); a face sticker is
// that face in the bubble, ringed in the feeling's colour, with the feeling itself as a small badge at its side (the
// old cartoon face, a heart, a mark), so it reads at a glance whoever sends it.
// (1.71.12) Ko Ko: "the stickers are not right, I would like a cute chibi version in the stickers not the actual character
// portrait ... Let me know if this isn't possible without tripo credits so we can go back to the default ones". It is not:
// a chibi needs new art (a big head on our own models came out as the hero with a swollen head, not a chibi). The faces
// cut from the portraits are gone and every sticker is the default again; this stays, empty, for chibi faces if they are
// ever drawn (stickers/face_<class or subclass>.webp, listed here).
export const FACE_LOOKS = [];
const FEEL = { happy: '#f2c040', laugh: '#ffb030', love: '#ff5a7a', wow: '#5ac8ff', sad: '#4a8ae8', angry: '#e83a2a', sweat: '#6ab8e8', question: '#3a6aff', exclaim: '#ff3a3a', music: '#9a6aff' };
const faces = new Map(); // look -> Image (loaded once)
const waiting = new Map(); // look -> callbacks for when it has loaded
/** The face of a class or subclass (an Image once loaded, else null); `then` is called when it arrives. */
export function stickerFace(look, then) {
  if (!look || !FACE_LOOKS.includes(look) || typeof Image === 'undefined') return null;
  let im = faces.get(look);
  if (!im) {
    im = new Image();
    faces.set(look, im);
    waiting.set(look, []);
    im.onload = () => { for (const f of waiting.get(look) || []) f(); waiting.delete(look); };
    im.src = `stickers/face_${look}.webp`;
  }
  if (im.complete && im.naturalWidth) return im;
  if (then && waiting.has(look)) waiting.get(look).push(then);
  return null;
}
function drawOwnFace(g, id, im) {
  bubble(g);
  const col = FEEL[id] || '#f2c040';
  g.save();
  g.beginPath(); g.arc(60, 56, 41, 0, TAU); g.clip();
  g.drawImage(im, 19, 15, 82, 82);
  if (id === 'sad') { g.fillStyle = 'rgba(40, 80, 160, 0.22)'; g.fillRect(0, 0, 128, 128); }
  if (id === 'angry') { const gr = g.createRadialGradient(60, 56, 20, 60, 56, 44); gr.addColorStop(0, 'rgba(255,40,20,0)'); gr.addColorStop(1, 'rgba(255,40,20,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  if (id === 'love') { g.fillStyle = 'rgba(255, 90, 140, 0.16)'; g.fillRect(0, 0, 128, 128); }
  g.restore();
  g.lineWidth = 5; g.strokeStyle = col;
  g.beginPath(); g.arc(60, 56, 42, 0, TAU); g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = INK;
  g.beginPath(); g.arc(60, 56, 44.5, 0, TAU); g.stroke();
  // the feeling, as a badge at its side
  g.save();
  g.translate(97, 88); g.scale(0.4, 0.4); g.translate(-64, -58);
  g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.arc(64, 58, 50, 0, TAU); g.fill(); g.stroke();
  glyph(g, id);
  g.restore();
}

/** Paint sticker `id` into a 2D context, size x size; `look` (a class or subclass) puts their own face in it. */
export function drawSticker(g, id, size = 128, look = null) {
  g.save();
  g.scale(size / 128, size / 128);
  const S = STICKER_BY_ID[id];
  const im = !(S && (S.boss || S.breach || S.festival)) ? stickerFace(look) : null;
  if (S && (S.boss || S.breach || S.festival) && BADGES[id]) BADGES[id](g);
  else if (im) drawOwnFace(g, id, im);
  else drawFace(g, id);
  g.restore();
}

const cache = new Map();
/**
 * A 128 px canvas of the sticker (made once a sticker and face). `look`: whose face; `redrawn` is called if the face
 * arrives after (the canvas is painted again, so a texture made from it needs its update).
 */
export function stickerCanvas(id, look = null, redrawn = null) {
  const key = id + '|' + (look || '');
  if (cache.has(key)) return cache.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  drawSticker(cv.getContext('2d'), id, 128, look);
  if (look && !stickerFace(look, () => { const g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128); drawSticker(g, id, 128, look); if (redrawn) redrawn(); })) { /* painted again when the face arrives */ }
  cache.set(key, cv);
  return cv;
}
