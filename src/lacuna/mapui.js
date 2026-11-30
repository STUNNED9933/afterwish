// (1.5.3) The map (M): the whole land as it lies, drawn once (the ground, the roads, Brightwater, Sunmere's houses),
// with what matters now drawn over it each time it is looked at: you (an arrow), where the story leads (gold), the
// tale in hand (blue), whoever has a tale for you (!), today's unwritten mark, the things you have read. North is up.
import { LAND, HALF, groundAt, roadDist, ROAD_W, LAKE, WATCHTOWER, TOWN } from './land.js';

const GROUND = { plaza: '#cdbf9e', meadow: '#8fb86a', forest: '#4f7a45', stony: '#a49c8a', shore: '#cfc39a', glade: '#9cc67a', road: '#c8a878' };
export const PLACES = [
  { name: 'Sunmere', x: 0, z: 0, big: true },
  { name: 'The Wakewood', x: -170, z: -10, big: true },
  { name: 'Brightwater', x: 132, z: 150, big: true },
  { name: 'The north stones', x: 10, z: -200, big: true },
  { name: 'Training ground', x: 68, z: 6 },
  { name: 'The old watchtower', x: 62, z: -218 },
  { name: 'The glade', x: -150, z: 50 },
  { name: 'The old rowan', x: -141, z: -44 },
  // (1.5.10) where the tales go
  { name: 'The Hollow Oak', x: -212, z: -90 }, // (the label's middle: the oak is at -232, by the map's edge)
  { name: 'Benno\'s gate', x: 116, z: -16 },
  { name: 'The frostbells', x: -22, z: -170 },
  { name: 'The carved cairn', x: 36, z: -150 },
];

export class MapUI {
  constructor(land) {
    this.land = land;
    this.base = null;
  }

  /** The land itself, once: a pixel a metre. */
  drawBase() {
    const S = LAND.size, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const img = g.createImageData(S, S), hex = {};
    const rgb = (h) => hex[h] || (hex[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    for (let py = 0; py < S; py += 2) for (let px = 0; px < S; px += 2) {
      const x = px - HALF, z = py - HALF;
      const water = Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r;
      const k = water ? null : roadDist(x, z) < ROAD_W ? 'road' : groundAt(x, z);
      const [r, gg, b] = water ? [92, 155, 189] : rgb(GROUND[k] || '#8fb86a');
      // a little shade, so the land is not flat colour
      const n = ((px * 7919 + py * 104729) % 13) - 6;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const i = ((py + dy) * S + px + dx) * 4;
        img.data[i] = r + n; img.data[i + 1] = gg + n; img.data[i + 2] = b + n; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Sunmere's houses, the Guild, the watchtower
    g.fillStyle = '#7a4a34';
    for (const h of this.land.houses) {
      g.save(); g.translate(h.x + HALF, h.z + HALF); g.rotate(h.rot || 0);
      g.fillStyle = h.guild ? '#9a2f2a' : '#7a4a34';
      g.fillRect(-h.hw, -h.hd, h.hw * 2, h.hd * 2);
      g.restore();
    }
    g.fillStyle = '#5a5650';
    g.fillRect(WATCHTOWER.x + HALF - 3, WATCHTOWER.z + HALF - 3, 6, 6);
    this.base = c;
  }

  /**
   * Draw it into `ctx` (a w x w square). `marks`: { me: { x, z, facing }, lead, tale, givers: [{x,z}], mark, lore: [{x,z}] }.
   */
  draw(ctx, w, marks) {
    if (!this.base) this.drawBase();
    const k = w / LAND.size, P = (x, z) => [(x + HALF) * k, (z + HALF) * k];
    ctx.clearRect(0, 0, w, w);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.base, 0, 0, w, w);
    // the places' names
    ctx.textAlign = 'center';
    for (const p of PLACES) {
      const [x, y] = P(p.x, p.z);
      ctx.font = p.big ? '700 15px Georgia, serif' : 'italic 12px Georgia, serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(250, 244, 228, 0.85)'; ctx.strokeText(p.name, x, y);
      ctx.fillStyle = '#3a2c18'; ctx.fillText(p.name, x, y);
    }
    const dot = (x, z, r, fill, stroke = '#1a140a') => { const [px, py] = P(x, z); ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke(); };
    const label = (x, z, text, fill) => { const [px, py] = P(x, z); ctx.font = '800 13px system-ui'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(text, px, py - 9); ctx.fillStyle = fill; ctx.fillText(text, px, py - 9); };
    for (const l of marks.lore || []) dot(l.x, l.z, 2.5, '#f3e8cf', '#6a4a22');
    if (marks.rift) { dot(marks.rift.x, marks.rift.z, 5, '#6a3a9a', '#e0c0ff'); label(marks.rift.x, marks.rift.z, 'Ash Rift', '#d8b8ff'); }
    for (const b of marks.bosses || []) { dot(b.x, b.z, 6, '#b03a2a', '#ffd0c0'); label(b.x, b.z, `☠ ${b.name}`, '#ff9a8a'); }
    for (const gv of marks.givers || []) label(gv.x, gv.z, gv.repeat ? '↻' : '!', gv.repeat ? '#8fdca0' : '#ffe27a');
    if (marks.mark) { dot(marks.mark.x, marks.mark.z, 6, '#ff8a3a'); label(marks.mark.x, marks.mark.z, marks.mark.name, '#ffb27a'); }
    if (marks.tale) { dot(marks.tale.x, marks.tale.z, 6, '#78beff'); label(marks.tale.x, marks.tale.z, marks.tale.name || '', '#9fd8ff'); }
    if (marks.lead) { dot(marks.lead.x, marks.lead.z, 7, '#ffd24a'); label(marks.lead.x, marks.lead.z, marks.lead.name || '', '#ffe27a'); }
    // you: an arrow, the way you face
    if (marks.me) {
      const [x, y] = P(marks.me.x, marks.me.z), f = marks.me.facing;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f);
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, 7); ctx.lineTo(-3, 0); ctx.lineTo(-7, -7); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1a3a6a'; ctx.stroke();
      ctx.restore();
    }
  }
}
export { TOWN };
