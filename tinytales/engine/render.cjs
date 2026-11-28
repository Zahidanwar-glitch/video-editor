// Render an episode to a silent MP4.
//   node render.cjs <episode dir> <out.mp4> [--range <firstFrame> <lastFrameExclusive>]
//   node render.cjs <episode dir> <out prefix> --frames 1.0,5.5     (PNG stills only)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const [dir, out, flag, a, b] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  await page.goto('file://' + path.resolve(dir, process.env.TT_PAGE || 'index.html'));
  const size = await page.evaluate(() => { const c = document.getElementById('c'); return { width: c.width, height: c.height }; });
  await page.setViewportSize(size);
  await page.evaluate(async () => { await Promise.all([...document.fonts].map(f => f.load().catch(() => 0))); if (window.READY) await window.READY; });
  const { DURATION, FPS } = await page.evaluate(() => ({ DURATION, FPS }));
  if (flag === '--frames') {
    for (const t of a.split(',').map(Number)) {
      await page.evaluate(t => renderFrame(t), t);
      await page.screenshot({ path: `${out}_${t.toFixed(2).padStart(7, '0')}.png` });
    }
  } else {
    const n = Math.round(DURATION * FPS), i0 = flag === '--range' ? +a : 0, i1 = flag === '--range' ? Math.min(+b, n) : n;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = i0; i < i1; i++) {
      await page.evaluate(t => renderFrame(t), i / FPS);
      if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 94 }))) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('frames', i0, i1);
  }
  await browser.close();
})();
