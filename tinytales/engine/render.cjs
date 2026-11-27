// Render an episode to a silent MP4: node render.cjs <episode dir> <out.mp4> [--frames 1.0,5.5 (PNG stills only)]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const [dir, out, flag, list] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  await page.goto('file://' + path.resolve(dir, 'index.html'));
  await page.evaluate(() => document.fonts.load('700 82px Fredoka'));
  const { DURATION, FPS } = await page.evaluate(() => ({ DURATION, FPS }));
  if (flag === '--frames') {
    for (const t of list.split(',').map(Number)) {
      await page.evaluate(t => renderFrame(t), t);
      await page.screenshot({ path: `${out}_${t.toFixed(2)}.png` });
    }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(DURATION * FPS);
    for (let i = 0; i < n; i++) {
      await page.evaluate(t => renderFrame(t), i / FPS);
      ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 }));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('frames', n);
  }
  await browser.close();
})();
