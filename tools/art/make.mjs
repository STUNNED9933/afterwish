// (1.13.5) Loading-screen art with Tripo's image API (text-to-image, or image-to-image from a character's own concept
// art so they look like themselves). Run by the "Make loading art" workflow, which has the TRIPO_API_KEY secret.
//   node tools/art/make.mjs [--dry-run] id id ...     (ids from tools/art/jobs.json)
// Results: out/art/<id>.png and out/art/manifest.json (task ids, credits used).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const want = args.filter((a) => !a.startsWith('--'));
// (1.14) --jobs=icons.json: another list (the painted skill icons)
const jobsFile = (args.find((a) => a.startsWith('--jobs=')) || '--jobs=jobs.json').slice(7);
const conf = JSON.parse(readFileSync(new URL('./' + jobsFile.replace(/[^\w.-]/g, ''), import.meta.url)));
const jobs = conf.jobs.filter((j) => !want.length || want.includes(j.id));
const missing = want.filter((id) => !conf.jobs.some((j) => j.id === id));
if (missing.length) { console.error('Unknown ids:', missing.join(' ')); process.exit(1); }
const KEY = process.env.TRIPO_API_KEY;
const BASES = ['https://openapi.tripo3d.ai/v3', 'https://openapi.tripo3d.com/v3'];
mkdirSync('out/art', { recursive: true });
const manifest = { model: conf.model, started: new Date().toISOString(), jobs: [] };
const save = () => writeFileSync('out/art/manifest.json', JSON.stringify(manifest, null, 1));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, body) {
  let last;
  for (const base of BASES) {
    try {
      const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404 && base !== BASES[BASES.length - 1]) { last = j; continue; }
      if (!r.ok || (j.code && j.code !== 0)) throw Object.assign(new Error(`${r.status} ${JSON.stringify(j).slice(0, 400)}`), { body: j });
      if (base !== BASES[0]) BASES.reverse(); // remember the one that answered
      return j.data || j;
    } catch (e) {
      last = e;
      if (e.body) throw e;
    }
  }
  throw last instanceof Error ? last : new Error(JSON.stringify(last));
}

for (const job of jobs) {
  const body = { model: conf.model, prompt: job.prompt, size: job.size || conf.size, output_format: 'png' };
  const path = job.refs && job.refs.length ? '/generation/image-to-image' : '/generation/text-to-image';
  if (job.refs && job.refs.length === 1) body.input = job.refs[0];
  else if (job.refs) body.inputs = job.refs;
  console.log(`${job.id}: ${path}${job.refs ? ` with ${job.refs.length} reference(s)` : ''}`);
  if (dry) { manifest.jobs.push({ id: job.id, dry: true, path, body }); continue; }
  const rec = { id: job.id, path };
  manifest.jobs.push(rec);
  try {
    let made;
    const square = /^(\d+)x\1$/.test(job.size || conf.size); // (1.14) icons are square
    for (const size of square ? [job.size || conf.size, '1024x1024', '2K'] : [conf.size, '2048x1152', '2K']) {
      try { made = await call(path, Object.assign({}, body, { size })); rec.size = size; break; }
      catch (e) { rec.sizeErr = (rec.sizeErr || []).concat(String(e.message).slice(0, 200)); if (!/size|resolution|param/i.test(e.message)) throw e; }
    }
    if (!made) throw new Error('no size was accepted');
    rec.task = made.task_id;
    for (let i = 0; i < 120; i++) {
      await sleep(5000);
      const t = await call(`/tasks/${rec.task}`);
      if (t.status === 'success') {
        rec.credits = t.credits_consumed;
        const url = t.output && (t.output.generated_image_url || t.output.image_url);
        const img = Buffer.from(await (await fetch(url)).arrayBuffer());
        writeFileSync(`out/art/${job.id}.png`, img);
        rec.ok = true;
        console.log(`  done (${rec.credits} credits)`);
        break;
      }
      if (['failed', 'cancelled', 'banned', 'expired'].includes(t.status)) { rec.error = t.status + ' ' + JSON.stringify(t).slice(0, 300); console.log('  ' + rec.error); break; }
    }
  } catch (e) {
    rec.error = String(e.message).slice(0, 500);
    console.log('  error: ' + rec.error);
  }
  save();
}
save();
const spent = manifest.jobs.reduce((t, j) => t + (j.credits || 0), 0);
console.log(`credits used: ${spent}`);
