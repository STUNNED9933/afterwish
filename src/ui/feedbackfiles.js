// (1.103) Pictures and clips with feedback: the browser's side. Ko Ko, 13 December 2026: "can you also allow player
// feedbacks to include photos or screen recoding?" Making a picture small enough to send, recording a short clip of
// the game, and sending a file to the server (game-server/uploads.mjs) on the ticket the game was given.
export const FB_FILES = { max: 4, image: 3 * 1024 * 1024, video: 16 * 1024 * 1024, side: 1920, secs: 20, bitrate: 2_000_000 };

const toBlob = (canvas, type, q) => new Promise((res) => canvas.toBlob((b) => res(b), type, q));

/** A picture made small enough to send: at most 1920 on its long side, a JPEG under 3 MB. (A small PNG, JPEG or WebP is sent as it is.) */
export async function shrinkImage(blob) {
  const bmp = await createImageBitmap(blob);
  const long = Math.max(bmp.width, bmp.height);
  if (long <= FB_FILES.side && blob.size <= 1.2 * 1024 * 1024 && /^image\/(png|jpeg|webp)$/.test(blob.type)) { if (bmp.close) bmp.close(); return blob; }
  let k = Math.min(1, FB_FILES.side / long), out = null;
  for (const q of [0.86, 0.74, 0.6, 0.5]) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    out = await toBlob(c, 'image/jpeg', q);
    if (out && out.size <= FB_FILES.image * 0.95) break;
    k *= 0.8;
  }
  if (bmp.close) bmp.close();
  if (!out || out.size > FB_FILES.image) throw new Error('That picture is too large to send.');
  return out;
}

/** A clip of what is on the screen now. Returns { stop(), done: Promise<{ blob, how }> }; how: 'tab' (the whole game page) or 'game' (the 3D view only). */
export async function recordClip({ canvas, secs = FB_FILES.secs, onTick = () => {} }) {
  if (typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record. Attach a clip you recorded yourself.');
  let stream = null, how = 'tab';
  const md = navigator.mediaDevices;
  if (md && md.getDisplayMedia) {
    try {
      // this tab only (never a whole screen): the browser asks first, and shows what is being shared
      stream = await md.getDisplayMedia({ video: { frameRate: 30, width: { max: 1920 }, height: { max: 1080 } }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', monitorTypeSurfaces: 'exclude', surfaceSwitching: 'exclude' });
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) throw new Error('Recording was not allowed. You can attach a clip you recorded yourself instead.');
      stream = null;
    }
  }
  if (!stream) { stream = canvas.captureStream(30); how = 'game'; }
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: FB_FILES.bitrate }, type ? { mimeType: type } : {}));
  const chunks = [];
  let size = 0, timer = null, t0 = performance.now(), ended = false;
  const stop = () => { if (ended) return; ended = true; clearInterval(timer); try { if (rec.state !== 'inactive') rec.stop(); } catch (err) { /* (already stopped) */ } };
  const done = new Promise((resolve, reject) => {
    rec.ondataavailable = (e) => { if (e.data && e.data.size) { chunks.push(e.data); size += e.data.size; if (size > FB_FILES.video * 0.95) stop(); } };
    rec.onerror = () => { stop(); reject(new Error('The recording failed.')); };
    rec.onstop = () => {
      for (const tr of stream.getTracks()) tr.stop();
      const blob = new Blob(chunks, { type: (type || 'video/webm').split(';')[0] });
      if (!blob.size) return reject(new Error('Nothing was recorded.'));
      resolve({ blob, how });
    };
  });
  for (const tr of stream.getTracks()) tr.addEventListener('ended', stop); // (they pressed the browser's own "Stop sharing")
  rec.start(500);
  timer = setInterval(() => { const s = (performance.now() - t0) / 1000; onTick(Math.min(secs, s), secs); if (s >= secs) stop(); }, 200);
  onTick(0, secs);
  return { stop, done, how };
}

/** One file to the server, on this feedback's ticket. Returns { ok, id, why }. */
export async function uploadFile(base, ticket, blob) {
  try {
    const r = await fetch(`${base}/feedback/file?t=${encodeURIComponent(ticket)}`, { method: 'POST', body: blob, headers: { 'content-type': 'application/octet-stream' } });
    let j = null;
    try { j = await r.json(); } catch (err) { /* (no body) */ }
    if (r.ok && j && j.ok && j.id) return { ok: true, id: j.id };
    return { ok: false, why: (j && j.why) || `The server said ${r.status}.` };
  } catch (err) {
    return { ok: false, why: 'The file could not be sent (the connection dropped).' };
  }
}

/** "1.2 MB", "340 KB". */
export const sizeText = (n) => (n >= 1024 * 1024 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
