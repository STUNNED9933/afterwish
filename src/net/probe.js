// (1.9.23) The ping, measured the way League shows it: the network's round trip alone.
//
// A background worker keeps a second, tiny connection to the server's /probe (which only echoes) and times a
// message there and back once a second. On the page itself every message waits for the frame being drawn to
// finish, so a busy frame used to show up as "ping". The game's own messages still travel on the main
// connection; this only measures the road they take.

const WORKER = `
let ws = null, timer = 0, sent = new Map(), n = 0, stopped = false, tries = 0;
function open(url) {
  try { ws = new WebSocket(url); } catch (e) { postMessage({ dead: true }); return; }
  ws.onopen = () => { tries = 0; tick(); timer = setInterval(tick, 1000); };
  ws.onmessage = (e) => { const t = sent.get(e.data); if (t == null) return; sent.delete(e.data); postMessage({ rtt: performance.now() - t }); };
  // dropped (a blip, a server update): say so, and try again a little later, more slowly each time
  ws.onclose = () => { clearInterval(timer); postMessage({ dead: true }); if (!stopped && tries < 20) setTimeout(() => open(url), Math.min(30000, 2000 * ++tries)); };
  ws.onerror = () => {};
}
function tick() {
  if (!ws || ws.readyState !== 1) return;
  const id = String(++n);
  sent.set(id, performance.now());
  if (sent.size > 8) sent.delete(sent.keys().next().value);
  ws.send(id);
}
onmessage = (e) => { if (e.data && e.data.url) open(e.data.url); else if (e.data && e.data.stop) { stopped = true; clearInterval(timer); try { ws && ws.close(); } catch (er) {} close(); } };
`;

/**
 * Start probing `wsUrl` (the server's wss:// address). onPing({ ping, jitter }) runs after each answer: `ping` is the
 * median of the last five round trips (steady, as a ping readout should be), `jitter` how much they spread.
 * Returns stop(), or null when this browser can't (then the old in-game measure stays).
 */
export function startProbe(wsUrl, onPing) {
  let w;
  try {
    const url = String(wsUrl).replace(/\/+$/, '') + '/probe';
    w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })));
    const recent = [];
    w.onmessage = (e) => {
      const d = e.data || {};
      if (d.dead) {
        recent.length = 0;
        return onPing(null);
      }
      if (!(d.rtt >= 0)) return;
      recent.push(d.rtt);
      if (recent.length > 5) recent.shift();
      const sorted = recent.slice().sort((a, b) => a - b);
      const ping = sorted[Math.floor(sorted.length / 2)];
      onPing({ ping, jitter: sorted[sorted.length - 1] - sorted[0], last: d.rtt });
    };
    w.postMessage({ url });
  } catch (err) {
    return null;
  }
  return () => {
    try {
      w.postMessage({ stop: true });
    } catch (err) {
      /* gone */
    }
  };
}
