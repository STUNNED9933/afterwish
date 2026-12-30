// (2.20.0) The Rankings window. Ko Ko, 22 December 2026: "players also want hireachy, so a ranking leaderboard feels
// necessary and being able to inspect other players' power".
//
// Every hero the server world knows, by Combat Power, Spirit Realm depth, boss clears or level (2.21.0: Ko Ko, 23
// December 2026: "the boards should measure how strong players are compared to everyone else, could have different
// categories like maybe pure combat power and perhaps fastest clear time for strongest bosses"), for everyone or one class. The server keeps the
// list (game-server/accounts.mjs ladderPage) and sends a page at a time; this only draws it. A hero who is online now
// can be inspected from their row.
export function makeRankings({ el, esc, classes, specs, send, online, pidOf, inspect, onClose, bosses = {} }) {
  const S = { by: 'cp', cls: '', page: -1, got: null, asked: 0 }; // (2.21.0) Combat Power first: Ko Ko, 23 December 2026: "the boards should measure how strong players are compared to everyone else"
  const ask = () => { S.asked = Date.now(); if (online()) send({ t: 'ladder', by: S.by, cls: S.cls, page: S.page }); };
  const seg = (name, items, cur) => `<div class="segmented" role="group" aria-label="${name}">${items.map(([v, label]) => `<button type="button" data-${name}="${esc(v)}" aria-pressed="${v === cur ? 'true' : 'false'}">${esc(label)}</button>`).join('')}</div>`;
  function draw() {
    const g = S.got && S.got.by === S.by && S.got.cls === S.cls ? S.got : null;
    let body;
    if (!online() && !S.demo) body = '<p class="setting-desc">The Rankings are kept on the server world. Play online to see them, and to be on them.</p>';
    else if (!g) body = '<p class="setting-desc">Reading the Rankings…</p>';
    else if (!g.rows.length) body = '<p class="setting-desc">Nobody is listed here yet. Be the first.</p>';
    else {
      const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; // (2.21.0)
      const big = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n));
      body = `<table class="rk-table"><thead><tr><th>#</th><th>Hero</th><th>Class</th>${S.by === 'realm' ? '<th class="rk-n">Floor</th><th class="rk-n">Best time</th>' : S.by === 'boss' ? '<th>Strongest boss beaten</th><th class="rk-n">Best time</th>' : ''}<th class="rk-n">Level</th><th class="rk-n">Combat Power</th><th></th></tr></thead><tbody>${g.rows.map((r) => {
        const pid = r.me ? null : pidOf(r.name);
        return `<tr class="${r.me ? 'rk-me' : ''}${r.place <= 3 ? ' rk-top' + r.place : ''}"><td class="rk-place">${r.place}</td><td><b>${esc(r.name)}</b>${r.me ? ' <span class="rk-you">you</span>' : ''}</td><td>${esc((specs[r.spec] && specs[r.spec].name) || (classes[r.cls] && classes[r.cls].name) || '')}</td>${S.by === 'realm' ? `<td class="rk-n rk-key">${r.realm ? r.realm[0] : '–'}</td><td class="rk-n rk-key">${r.realm && r.realm[1] > 0 ? clock(r.realm[1]) : '–'}</td>` : S.by === 'boss' ? `<td class="rk-key">${r.boss ? esc((bosses[r.boss[2]] || r.boss[2]) + (r.boss[3] ? ' (Hard)' : '')) : '–'}</td><td class="rk-n rk-key">${r.boss ? clock(r.boss[1]) : '–'}</td>` : ''}<td class="rk-n${S.by === 'level' ? ' rk-key' : ''}">${r.level}</td><td class="rk-n${S.by === 'cp' ? ' rk-key' : ''}">${r.cp ? big(r.cp) : '–'}</td><td>${pid != null ? `<button type="button" class="tiny" data-inspect="${pid}" title="See this hero's gear and power">Inspect</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="rk-foot"><button type="button" class="tiny" data-go="${g.page - 1}"${g.page <= 0 ? ' disabled' : ''}>Previous</button><span>Page ${g.page + 1} of ${g.pages} · ${g.total} heroes</span><button type="button" class="tiny" data-go="${g.page + 1}"${g.page >= g.pages - 1 ? ' disabled' : ''}>Next</button></div>
      <p class="setting-desc rk-mine">${g.me ? `Your best hero here is <b>${esc(g.me.name)}</b>, at place <b>${g.me.place}</b>. <button type="button" class="tiny" data-go="-1">Show me</button>` : 'None of your heroes is listed here yet. A hero is listed once it has been saved on the server world.'}</p>`;
    }
    el.innerHTML = `<div class="rk-top"><b>Rankings</b><button type="button" class="tiny" data-close>Close <kbd>Esc</kbd></button></div>
      ${seg('by', [['cp', 'Combat Power'], ['realm', 'Highest floor'], ['boss', 'Boss clears'], ['level', 'Level']], S.by)}
      ${seg('cls', [['', 'Everyone']].concat(Object.keys(classes).map((id) => [id, classes[id].name])), S.cls)}
      <div class="rk-body">${body}</div>
      <p class="setting-desc">${S.by === 'realm' ? 'The highest floor of the Sleeping Blade each hero has cleared, and their fastest clear of it (More, then Blade, from level 10).' : S.by === 'boss' ? 'The strongest Boss Hall boss each hero has beaten (by its level; a Hard clear above the Normal one of the same boss), and their fastest time against it.' : 'Online heroes can be inspected: their gear, skills and Combat Power.'} The list updates about every half minute.</p>`;
  }
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.close != null) return api.toggle(false);
    if (b.dataset.by != null) { S.by = b.dataset.by; S.page = -1; ask(); return draw(); }
    if (b.dataset.cls != null) { S.cls = b.dataset.cls; S.page = -1; ask(); return draw(); }
    if (b.dataset.go != null) { S.page = Number(b.dataset.go); ask(); return; }
    if (b.dataset.inspect != null) inspect(Number(b.dataset.inspect));
  });
  const api = {
    get open() { return !el.classList.contains('hidden'); },
    toggle(force, by = null) {
      if (by) { S.by = by; S.cls = ''; }
      const open = force != null ? force : el.classList.contains('hidden');
      el.classList.toggle('hidden', !open);
      if (!open) { if (onClose) onClose(); return; }
      S.page = -1; ask(); draw();
    },
    got(msg) { S.got = msg; S.page = msg.page; if (api.open) draw(); },
    demo(msg) { S.demo = true; S.by = msg.by; S.cls = msg.cls; api.got(msg); }, // (for the layout checks: a page drawn with no server)
    state: S,
  };
  return api;
}
