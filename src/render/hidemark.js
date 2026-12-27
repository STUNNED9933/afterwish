// (2.72.0) The marks of hiding (renderer.js hiddenLook): an eye of leaves, shut while nothing can find you and open when something has, and the lit edge of the thicket on the ground.
import * as THREE from 'three';

const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** An almond of two leaves with a lash of thorns under it: shut, or open on a lit pupil. */
export function hideEye(open) {
  const c = canvas(256), g = c.getContext('2d');
  g.translate(128, 128); g.lineCap = 'round'; g.lineJoin = 'round';
  const lit = open ? ['#fff3d6', '#ff9a2e', '#8a3c00'] : ['#f2ffff', '#74d8f0', '#0f4a66'];
  const lid = () => { g.beginPath(); g.moveTo(-88, -4); g.quadraticCurveTo(0, open ? -78 : 56, 88, -4); };
  const almond = () => { g.beginPath(); g.moveTo(-88, -4); g.quadraticCurveTo(0, -78, 88, -4); g.quadraticCurveTo(0, 66, -88, -4); g.closePath(); };
  const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -15, 40, 0); g.quadraticCurveTo(14, 15, 0, 0); g.closePath(); g.restore(); };
  const lashes = open ? [] : [[-58, 17, 2.35], [-30, 27, 1.95], [0, 30, 1.57], [30, 27, 1.19], [58, 17, 0.79]];
  const draw = (w, col, leafCol) => {
    g.strokeStyle = col; g.lineWidth = w;
    if (open) { almond(); g.stroke(); } else { lid(); g.stroke(); }
    for (const [x, y, a] of lashes) { leaf(x, y, a, 0.78); g.fillStyle = leafCol; g.fill(); if (w > 14) { g.lineWidth = w - 9; g.stroke(); } }
    if (open) for (const [x, y, a] of [[-50, -38, -2.3], [0, -46, -1.57], [50, -38, -0.84]]) { leaf(x, y, a, 0.7); g.fillStyle = leafCol; g.fill(); if (w > 14) { g.lineWidth = w - 9; g.stroke(); } }
  };
  g.shadowColor = open ? 'rgba(255, 140, 30, 0.9)' : 'rgba(90, 210, 255, 0.85)'; g.shadowBlur = 22;
  draw(24, lit[2], lit[2]); g.shadowBlur = 0;
  if (open) { almond(); g.fillStyle = 'rgba(40, 14, 0, 0.88)'; g.fill(); }
  draw(12, lit[1], lit[1]);
  g.strokeStyle = lit[0]; g.lineWidth = 5; g.save(); g.translate(0, -2); if (open) almond(); else lid(); g.stroke(); g.restore();
  if (open) { const r = g.createRadialGradient(0, -6, 2, 0, -6, 26); r.addColorStop(0, '#ffffff'); r.addColorStop(0.35, '#ffe08a'); r.addColorStop(1, '#ff7a10'); g.fillStyle = r; g.beginPath(); g.arc(0, -6, 25, 0, 7); g.fill(); g.fillStyle = '#2a0d00'; g.beginPath(); g.ellipse(0, -6, 6, 19, 0, 0, 7); g.fill(); }
  return tex(c);
}

/** The edge: a thin ring with small leaves along it, soft on the inside. */
export function hideRing() {
  const c = canvas(512), g = c.getContext('2d'); g.translate(256, 256);
  const R = 218, f = g.createRadialGradient(0, 0, R * 0.7, 0, 0, R); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,0.24)');
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  g.fillStyle = '#fff';
  for (let i = 0; i < 20; i++) { g.save(); g.rotate((i / 20) * Math.PI * 2); g.translate(R, 0); g.rotate(i % 2 ? 0.7 : -0.7); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, -9, 28, 0); g.quadraticCurveTo(10, 9, 0, 0); g.fill(); g.restore(); }
  return tex(c);
}

/** The mark over an enemy that has lost you: a question, or (found again) an alarm. */
export function lostMark(found) {
  const c = canvas(128), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "900 104px 'Barlow Semi Condensed', 'Arial Black', sans-serif"; g.lineJoin = 'round';
  g.lineWidth = 18; g.strokeStyle = found ? '#5a0d00' : '#1b2a3a'; g.strokeText(found ? '!' : '?', 64, 68); g.fillStyle = found ? '#ff6a3c' : '#dff6ff'; g.fillText(found ? '!' : '?', 64, 68);
  return tex(c);
}
