"""Pictures of the chibi stickers, made by the game's own code (src/ui/chibi/index.js), to look at and to share.
  python3 -I tools/stickers/render.py <out-dir> sheet <look>             every sticker of a hero at 256 px, named
  python3 -I tools/stickers/render.py <out-dir> cast <id,id,...>         those stickers for all sixteen heroes
  python3 -I tools/stickers/render.py <out-dir> small <look,look>        48, 64 and 96 px on dark and on bright ground
  python3 -I tools/stickers/render.py <out-dir> strips <look|all>        transparent strips, one row a sticker loop (WebP; for a trailer)
  python3 -I tools/stickers/render.py <out-dir> preview <look,look,...>  the loops playing (MP4)
There is nothing to rebuild for the game itself: `npm run build` takes the drawings from src/ui/chibi.
(needs npx esbuild, Playwright's Chromium, Pillow, ffmpeg for the preview)"""
import sys, json, subprocess, pathlib, io, base64, os
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); MODE, ARG = sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'mage'
js = subprocess.run(['npx', 'esbuild', '--bundle', '--format=iife', '--global-name=C', '--loader=js'], input="export * from './src/ui/chibi/index.js'; export { SET } from './src/ui/chibi/set.js'; export { LOOKS } from './src/ui/chibi/looks.js';", capture_output=True, text=True, check=True, cwd=ROOT).stdout
def font(n):
    for f in (os.environ.get('STICKER_FONT', ''), '/tmp/work/fonts/LilitaOne-Regular.ttf'):
        if f and os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default(n)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); pg.set_content('<body></body>'); pg.add_script_tag(content=js)
    SET = pg.evaluate("() => C.SET.map((s) => ({ id: 'c_' + s.id, name: s.name, n: s.n, hold: s.hold || 1, key: s.key }))"); LOOKS = pg.evaluate('() => Object.fromEntries(Object.entries(C.LOOKS).map(([k, L]) => [k, L.name]))')
    BY = {s['id']: s for s in SET}
    def pic(look, sid, i, n):
        d = pg.evaluate("async ([l, s, i, n]) => (await C.drawn(l, s, i, n)).toDataURL('image/png')", [look, sid, i, n])
        return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
    if MODE == 'time':
        print(pg.evaluate("async (l) => { const t = performance.now(); let n = 0; for (const s of C.SET) for (let i = 0; i < s.n; i++) { await C.drawn(l, 'c_' + s.id, i); n++; } return [n, (performance.now() - t) / n + ' ms a picture']; }", ARG))
    if MODE == 'sheet':
        N, cols = 256, 6; rows = (len(SET) + cols - 1) // cols; im = Image.new('RGB', (cols * (N + 16) + 16, rows * (N + 52) + 16), (126, 137, 153)); d = ImageDraw.Draw(im)
        for k, s in enumerate(SET):
            x, y = 16 + (k % cols) * (N + 16), 16 + (k // cols) * (N + 52); p = pic(ARG, s['id'], s['key'], N); im.paste(p, (x, y), p); d.text((x + N / 2, y + N + 18), s['name'], font=font(24), fill=(255, 253, 246), anchor='mm')
        im.save(OUT / f'sheet-{ARG}.png', optimize=True)
    if MODE == 'cast':
        ids = ARG.split(','); N = 170; names = list(LOOKS); im = Image.new('RGB', (150 + len(ids) * N, len(names) * N), (126, 137, 153)); d = ImageDraw.Draw(im)
        for r, l in enumerate(names):
            d.text((75, r * N + N / 2), LOOKS[l], font=font(19), fill=(255, 253, 246), anchor='mm')
            for c, i in enumerate(ids): p = pic(l, i, BY[i]['key'], N); im.paste(p, (150 + c * N, r * N), p)
        im.save(OUT / 'cast.png', optimize=True)
    if MODE == 'small':
        looks = ARG.split(','); bgs = [(24, 20, 34), (236, 242, 248)]; W = 24 * 66; im = Image.new('RGB', (W, len(looks) * 2 * (50 + 66 + 196)), (0, 0, 0)); y = 0; d = ImageDraw.Draw(im)
        for bg in bgs:
            for l in looks:
                d.rectangle([0, y, W, y + 312], fill=bg)
                for n, dy, cols in ((48, 1, 24), (64, 51, 24), (96, 117, 16)):
                    for k, s in enumerate(SET):
                        p = pic(l, s['id'], s['key'], 160).resize((n, n), Image.LANCZOS); cw = W // cols; im.paste(p, ((k % cols) * cw + (cw - n) // 2, y + dy + (k // cols) * 97), p)
                y += 312
        im.save(OUT / 'small.png')
    if MODE == 'strips':
        for l in (LOOKS if ARG == 'all' else ARG.split(',')):
            for s in SET:
                im = Image.new('RGBA', (256 * s['n'], 256))
                for i in range(s['n']): im.paste(pic(l, s['id'], i, 256), (256 * i, 0))
                im.save(OUT / f"{l}_{s['id'][2:]}.webp", 'WEBP', quality=88, method=4)
    if MODE == 'preview':
        looks = ARG.split(','); N, cols, secs = 160, 8, 4; ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '12', '-c:v', 'png', '-i', '-', '-r', '24', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / 'preview.mp4')], stdin=subprocess.PIPE)
        for l in looks:
            loops = {s['id']: [pic(l, s['id'], i, N) for i in range(s['n'])] for s in SET}
            for f in range(secs * 12):
                im = Image.new('RGB', (cols * N, 3 * N + 48), (92, 104, 122)); ImageDraw.Draw(im).text((im.width / 2, 24), LOOKS[l], font=font(28), fill=(255, 253, 246), anchor='mm')
                for k, s in enumerate(SET): p = loops[s['id']][(f // s['hold']) % s['n']]; im.paste(p, ((k % cols) * N, 48 + (k // cols) * N), p)
                im.save(ff.stdin, format='PNG', compress_level=1)
        ff.stdin.close(); ff.wait()
    b.close()
