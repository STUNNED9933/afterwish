// (2.58.0) Your party, at the left of the screen: each ally's name, level and health, where they are if it is not here, and a way to them. Until now a party could only be read
// off the bars over its heads, and an ally on another map not at all.
//
// partyRows is pure (what to show); PartyFrames draws it, and touches the page only when something changed.
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';

const CLASS_CSS = { warrior: '#e2745a', archer: '#7fc46a', rogue: '#b98ae0', mage: '#6aa8ea', mender: '#f0cf8a' };

/**
 * One row an ally: { pid, name, cls, what, level, hp (0 to 1, or null: not on this map), dead, where, lead, go }.
 * On a server world the party is the roster's; in a friend's room it is whoever is in the room.
 * @param {object[]} allies  world.allies()
 * @param {object|null} roster  the server's roster ({ players, party })
 * @param {number} me  your own pid there
 * @param {boolean} room  a friend's room (no roster)
 * @param {(id: string) => string} mapName
 */
export function partyRows({ allies = [], roster = null, me = 0, room = false, mapName = (x) => x }) {
  const near = new Map(allies.map((a) => [a.pid, a]));
  const row = (a, pl) => {
    const cls = (a && a.cls) || (pl && pl.cls), spec = (a && a.spec) || (pl && pl.spec);
    return { pid: (a || pl).pid, name: (a && a.name) || (pl && pl.name) || 'A friend', cls, what: spec && SPECS[spec] ? SPECS[spec].name : CLASSES[cls] ? CLASSES[cls].name : '', level: (a && a.level) || (pl && pl.level) || 1,
      hp: a ? (a.dead ? 0 : Math.max(0, Math.min(1, a.hp / Math.max(1, a.maxHp)))) : null, dead: !!(a && a.dead), where: a ? '' : pl && pl.map ? mapName(pl.map) : 'Away', lead: false, go: !a && !!(pl && pl.map) };
  };
  if (room && !roster) return allies.map((a) => row(a, null)).slice(0, 7);
  if (!roster || !roster.party) return [];
  const P = roster.party, by = new Map((roster.players || []).map((pl) => [pl.pid, pl]));
  return (P.members || []).filter((pid) => pid !== me && (by.has(pid) || near.has(pid))).map((pid) => ({ ...row(near.get(pid), by.get(pid)), lead: P.leader === pid }));
}

export class PartyFrames {
  /** @param {{ onCard: (pid, x, y) => void, onGo: (pid) => void }} acts */
  constructor(acts) {
    this.at = 0;
    this.key = '';
    this.rows = new Map();
    const el = (this.el = document.createElement('div'));
    el.id = 'party-frames';
    el.className = 'hidden';
    el.setAttribute('aria-label', 'Your party');
    document.body.appendChild(el);
    // (2.65.0) Alt + click a frame: a ping on them, wherever they stand on this map
    el.addEventListener('mousedown', (e) => {
      const r = e.target.closest('[data-pid]');
      if (r && acts.onPing && (e.button === 1 || (e.button === 0 && e.altKey))) { e.preventDefault(); acts.onPing(Number(r.dataset.pid), e.clientX, e.clientY, e.button); }
    });
    el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-pid]');
      if (!r || e.altKey) return;
      const pid = Number(r.dataset.pid);
      if (e.target.closest('[data-go]')) acts.onGo(pid);
      else { const q = r.getBoundingClientRect(); acts.onCard(pid, q.right + 8, q.top); }
    });
  }

  draw(rows, now) {
    if (now < this.at) return;
    this.at = now + 120;
    const key = JSON.stringify(rows.map((r) => [r.pid, r.name, r.what, r.level, r.where, r.lead, r.go, r.dead]));
    if (key !== this.key) {
      this.key = key;
      this.el.classList.toggle('hidden', !rows.length);
      this.el.innerHTML = rows.map((r) => `<div class="pf-row${r.dead ? ' dead' : ''}${r.hp == null ? ' away' : ''}" data-pid="${r.pid}" style="--cc:${CLASS_CSS[r.cls] || '#9aa6ba'}"><span class="pf-lv">${r.level}</span><div class="pf-in"><b>${r.lead ? '<i class="pf-lead" title="Leads the party">♛</i> ' : ''}<span></span></b>`
        + (r.hp == null ? `<small></small>` : `<div class="pf-bar"><i></i><em></em></div>`) + `</div>${r.go ? '<button type="button" class="pf-go" data-go title="Travel to their map">Go</button>' : ''}</div>`).join('');
      this.rows.clear();
      rows.forEach((r, i) => {
        const d = this.el.children[i];
        d.querySelector('b > span').textContent = r.name; // (their own words: never as HTML)
        d.title = `${r.name}, level ${r.level} ${r.what}`;
        const s = d.querySelector('small'); if (s) s.textContent = r.where;
        this.rows.set(r.pid, { bar: d.querySelector('.pf-bar i'), text: d.querySelector('.pf-bar em'), w: '', t: '' });
      });
    }
    for (const r of rows) {
      const R = this.rows.get(r.pid);
      if (!R || !R.bar || r.hp == null) continue;
      const w = r.hp.toFixed(3), t = r.dead ? 'Knocked out' : `${Math.ceil(r.hp * 100)}%`;
      if (R.w !== w) { R.w = w; R.bar.style.transform = `scaleX(${w})`; R.bar.classList.toggle('low', r.hp < 0.35); }
      if (R.t !== t) { R.t = t; R.text.textContent = t; }
    }
  }
}
