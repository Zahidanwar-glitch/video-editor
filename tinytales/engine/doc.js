// Documentary style: real photographs with slow camera moves, film grain and restrained serif typography.
const IMGS = {}; let GRAIN;
window.READY = Promise.all(Object.entries(window.MEDIA).map(([k, src]) => new Promise(res => { const im = new Image(); im.onload = () => { IMGS[k] = im; res(); }; im.src = src; }))).then(() => {
  GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 512; const g = GRAIN.getContext('2d'), d = g.createImageData(512, 512), r = rng(99);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
});
const mk = (shot, i) => (i < shot.marks.length ? shot.marks[i] : 1e9);
const fmt = n => Math.round(n).toLocaleString('en-US');
function dtxt(ctx, s, x, y, font, color, a = 1, align = 'left', spacing = 0) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (spacing) ctx.letterSpacing = spacing + 'px';
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 3; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
const SCENES = {};
SCENES.photo = (ctx, lt, shot, gt) => {
  const p = shot.p, im = IMGS[p.img], k = ease(clamp(lt / shot.dur)), z = lerp(p.kb[0], p.kb[1], k);
  const sc = Math.max(W / im.width, H / im.height) * z, w = im.width * sc, h = im.height * sc;
  const fx = p.kb[2], fy = p.kb[3];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.filter = 'saturate(0.72) contrast(1.08) brightness(0.9)';
  ctx.drawImage(im, (W - w) * fx + Math.sin(gt * 0.3) * 2, (H - h) * fy, w, h); ctx.filter = 'none';
  // grade: cool shadows, darker lower third for type
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = '#1d3557'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  let g = ctx.createLinearGradient(0, H * 0.35, 0, H); g.addColorStop(0, 'rgba(5,8,14,0)'); g.addColorStop(0.55, 'rgba(5,8,14,0.72)'); g.addColorStop(1, 'rgba(5,8,14,0.94)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // type
  const a0 = 0.5, X = 130;
  ctx.fillStyle = '#e0a84a'; ctx.globalAlpha = clamp((lt - a0) / 0.5); ctx.fillRect(X, 742, 84 * ease(clamp((lt - a0) / 0.8)), 5); ctx.globalAlpha = 1;
  dtxt(ctx, p.kicker, X, 720, '600 30px Inter', '#e0a84a', (lt - a0) / 0.5, 'left', 6);
  if (p.head) p.head.forEach((l, i) => { const a = (lt - a0 - 0.5 - i * 0.9) / 0.7; dtxt(ctx, l, X, 850 + i * 96 + (1 - ease(clamp(a))) * 18, '700 80px "Playfair Display"', '#f4f1ea', a); });
  if (p.counter) { const c = p.counter, t0 = mk(shot, c.at) + 0.9, f = ease(clamp((lt - t0) / 3.2)), v = Math.exp(lerp(Math.log(c.from), Math.log(c.to), f));
    dtxt(ctx, fmt(v), X, 890, '900 150px "Playfair Display"', '#f4f1ea', (lt - a0 - 0.3) / 0.6); dtxt(ctx, c.unit, X, 960, '500 38px Inter', '#c9cfd8', (lt - a0 - 0.6) / 0.6); }
  if (p.credit) dtxt(ctx, p.credit, W - 60, H - 44, '500 20px Inter', 'rgba(255,255,255,0.55)', 1, 'right');
  // grain
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.14; const r = rng(Math.floor(gt * 30) + 1), ox = -r() * 512, oy = -r() * 512;
  for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) ctx.drawImage(GRAIN, x, y);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
};
function renderFrame(t) {
  const ctx = document.getElementById('c').getContext('2d');
  const shot = TIMELINE.shots.find(s => t >= s.start && t < s.start + s.dur) || TIMELINE.shots[TIMELINE.shots.length - 1], lt = t - shot.start;
  ctx.save(); SCENES[shot.scene](ctx, lt, shot, t); ctx.restore();
  const f = Math.max(1 - lt / 0.5, 1 - (shot.dur - lt) / 0.35, t > TIMELINE.duration - 1 ? t - TIMELINE.duration + 1 : 0);
  if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(f)})`; ctx.fillRect(0, 0, W, H); }
}
const DURATION = TIMELINE.duration, FPS = TIMELINE.fps;
