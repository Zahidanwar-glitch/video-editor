// Explainer scenes for the 16:9 "robot investigates money" series. Uses helpers from core.js.
// Every scene is draw(ctx, lt, shot, gt): lt = seconds since the shot began, shot.marks = beat start times.
const C = { bg1: '#0e1630', bg2: '#182a52', cyan: '#6fefff', gold: '#ffd95e', pink: '#ff8fa3', green: '#7be495', red: '#ff6b6b', ink: '#eaf1ff', dim: '#8fa3c8' };
const pop = (lt, at, dur = 0.4) => backOut(seg(lt, at, at + dur));
const fadeIn = (lt, at, dur = 0.35) => seg(lt, at, at + dur);
const mk = (shot, i) => (i < shot.marks.length ? shot.marks[i] : 1e9);
const val = (lt, shot, [a, b, at], dur = 1.6) => lerp(a, b, ease(seg(lt, mk(shot, at) + 0.3, mk(shot, at) + 0.3 + dur)));
const fmt = n => Math.round(n).toLocaleString('en-US');

function bg(ctx, gt, a = C.bg1, b = C.bg2) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = 40; x < W; x += 60) for (let y = 40 + ((x / 60) % 2) * 30; y < H; y += 60) { ctx.beginPath(); ctx.arc(x, y + Math.sin(gt * 0.4 + x * 0.01) * 3, 2, 0, 7); ctx.fill(); }
}
function txt(ctx, s, x, y, size, color = C.ink, align = 'center', k = 1, weight = 700) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); const sc = lerp(0.85, 1, Math.min(k, 1.2)); ctx.scale(sc, sc);
  ctx.globalAlpha *= clamp(k * 1.5); ctx.font = `${weight} ${size}px Fredoka, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(6,10,28,0.85)'; ctx.strokeText(s, 0, 0);
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
function panel(ctx, x, y, w, h, r = 28, fill = 'rgba(255,255,255,0.07)', stroke = 'rgba(255,255,255,0.14)') {
  rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke();
}

// ---------- Props ----------
function coin(ctx, x, y, r) {
  ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(x, y + r * 0.12, r, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#ffe98a'); g.addColorStop(1, '#f2b830');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(160,110,10,0.7)'; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.2, r * 0.1, -0.6, 0, 7); ctx.fill();
}
function bill(ctx, x, y, w, rot = 0, label = '') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const h = w * 0.5;
  rrect(ctx, -w / 2, -h / 2, w, h, w * 0.06); ctx.fillStyle = '#4fbf7a'; ctx.fill(); ctx.lineWidth = w * 0.03; ctx.strokeStyle = '#2f8f58'; ctx.stroke();
  rrect(ctx, -w / 2 + w * 0.07, -h / 2 + w * 0.07, w * 0.86, h - w * 0.14, w * 0.03); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = w * 0.015; ctx.stroke();
  ctx.fillStyle = '#d9f7e3'; ctx.beginPath(); ctx.arc(0, 0, h * 0.26, 0, 7); ctx.fill();
  if (label) { ctx.font = `700 ${w * 0.085}px Fredoka`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0d3a22'; ctx.fillText(label, 0, h * 0.02); }
  ctx.restore();
}
function loaf(ctx, x, y, s, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#8a5524'; rrect(ctx, -34, -20, 68, 44, 20); ctx.fill();
  const g = ctx.createLinearGradient(0, -26, 0, 20); g.addColorStop(0, '#f1b866'); g.addColorStop(1, '#c98538');
  ctx.fillStyle = g; rrect(ctx, -32, -24, 64, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,20,0.7)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx - 4, -14); ctx.lineTo(dx + 4, -2); ctx.stroke(); }
  ctx.restore();
}
const VCOL = ['#ff8fa3', '#7be495', '#6fb7ff', '#ffd95e', '#c59bff', '#ff9f6b', '#5fe0d0', '#f7a8d8', '#a8d86b', '#8fb0ff'];
// mood: 'calm' | 'happy' | 'angry' | 'sad'
function villager(ctx, x, y, s, i, mood, gt, hat) {
  const bob = Math.sin(gt * (mood === 'happy' ? 7 : 2.4) + i * 1.7) * (mood === 'happy' ? 7 : 2.5);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 4 - bob / s, 34, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = mood === 'angry' ? mix(VCOL[i % 10], '#ff5555', 0.45) : VCOL[i % 10];
  rrect(ctx, -30, -84, 60, 86, 28); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(-12, -64, 8, 14, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#16203f';
  if (mood === 'happy') { ctx.strokeStyle = '#16203f'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const sx of [-11, 11]) { ctx.beginPath(); ctx.arc(sx, -50, 6, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke(); } }
  else for (const sx of [-11, 11]) { ctx.beginPath(); ctx.arc(sx, -52, 5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#16203f'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
  if (mood === 'happy') ctx.arc(0, -40, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'calm') { ctx.moveTo(-7, -34); ctx.lineTo(7, -34); }
  else ctx.arc(0, -28, 9, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  if (mood === 'angry') { ctx.beginPath(); ctx.moveTo(-18, -64); ctx.lineTo(-5, -59); ctx.moveTo(18, -64); ctx.lineTo(5, -59); ctx.stroke(); }
  if (hat === 'granny') { ctx.fillStyle = '#dfe6f5'; ctx.beginPath(); ctx.arc(0, -86, 22, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -104, 11, 0, 7); ctx.fill(); ctx.strokeStyle = '#16203f'; ctx.lineWidth = 3; for (const sx of [-11, 11]) { ctx.beginPath(); ctx.arc(sx, -52, 9, 0, 7); ctx.stroke(); } }
  if (hat === 'baker') { ctx.fillStyle = '#fff'; rrect(ctx, -20, -108, 40, 26, 6); ctx.fill(); ctx.beginPath(); ctx.arc(-12, -108, 13, 0, 7); ctx.arc(12, -108, 13, 0, 7); ctx.arc(0, -114, 14, 0, 7); ctx.fill(); }
  ctx.restore();
}
// ovens: number lit out of 4
function bakery(ctx, x, y, s, lit, gt) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e9c9a0'; rrect(ctx, -190, -230, 380, 230, 14); ctx.fill();
  ctx.fillStyle = '#c0563f'; ctx.beginPath(); ctx.moveTo(-220, -225); ctx.lineTo(0, -330); ctx.lineTo(220, -225); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a44632'; ctx.fillRect(-220, -232, 440, 14);
  for (let i = 0; i < 4; i++) {
    const ox = -150 + i * 100, on = i < lit;
    ctx.fillStyle = '#3a2a2a'; rrect(ctx, ox - 36, -110, 72, 84, 30); ctx.fill();
    if (on) { const f = 0.7 + 0.3 * Math.sin(gt * 9 + i); glow(ctx, ox, -62, 60, '#ff9a3c', 0.6 * f); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(ox - 18, -34); ctx.quadraticCurveTo(ox - 22, -70 - f * 10, ox, -90 - f * 8); ctx.quadraticCurveTo(ox + 22, -70, ox + 18, -34); ctx.closePath(); ctx.fill(); }
    else { ctx.fillStyle = '#5b6b8c'; ctx.font = '700 30px Fredoka'; ctx.textAlign = 'center'; ctx.fillText('z', ox + Math.sin(gt * 2 + i) * 3, -56); }
  }
  ctx.fillStyle = '#7a4a2a'; rrect(ctx, -110, -200, 220, 56, 12); ctx.fill();
  ctx.font = '700 38px Fredoka'; ctx.fillStyle = '#ffe9c4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BAKERY', 0, -170);
  ctx.restore();
}
function priceTag(ctx, x, y, value, k = 1, color = C.gold, label = 'coins a loaf') {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.05);
  rrect(ctx, -150, -62, 300, 124, 22); ctx.fillStyle = '#fff7df'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = '#16203f'; ctx.font = '700 70px Fredoka'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(fmt(value), 0, -12);
  ctx.font = '600 26px Fredoka'; ctx.fillStyle = '#6a5a3a'; ctx.fillText(label, 0, 36);
  ctx.restore();
}
function pixel(ctx, x, y, s, gt, o = {}) {
  const blink = Math.max(0, 1 - Math.abs(((gt + 0.7) % 3.7) - 0.1) / 0.09);
  drawKitten(ctx, Object.assign({ x, y, s, t: gt, warm: 0, blink, eye: 'open', lookX: 0.4, lookY: 0, squash: Math.sin(gt * 2.2) * 0.008, tilt: Math.sin(gt * 0.9) * 0.03 }, o));
}
function icon(ctx, name, x, y, s, gt) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (name === 'bill') bill(ctx, 0, 0, 130, -0.12);
  else if (name === 'loaf') loaf(ctx, 0, 0, 1.6);
  else if (name === 'coin') coin(ctx, 0, 0, 46);
  else if (name === 'granny') villager(ctx, 0, 46, 1.05, 7, 'sad', gt, 'granny');
  else if (name === 'clock') { ctx.fillStyle = '#eaf1ff'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.fill(); ctx.strokeStyle = '#16203f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(gt) * 22, Math.sin(gt) * 22); ctx.stroke(); }
  else if (name === 'lock') { ctx.strokeStyle = '#eaf1ff'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, -20, 26, Math.PI, 0); ctx.stroke(); ctx.fillStyle = C.gold; rrect(ctx, -40, -20, 80, 66, 12); ctx.fill(); ctx.fillStyle = '#16203f'; ctx.beginPath(); ctx.arc(0, 8, 9, 0, 7); ctx.fill(); ctx.fillRect(-4, 8, 8, 20); }
  else if (name === 'oven_cold' || name === 'oven_full') { const on = name === 'oven_full'; ctx.fillStyle = '#3a2a2a'; rrect(ctx, -44, -50, 88, 100, 36); ctx.fill(); if (on) { glow(ctx, 0, 6, 70, '#ff9a3c', 0.7); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-22, 38); ctx.quadraticCurveTo(-26, -6, 0, -32 - Math.sin(gt * 9) * 5); ctx.quadraticCurveTo(26, -6, 22, 38); ctx.closePath(); ctx.fill(); } else { ctx.fillStyle = '#8fa3c8'; ctx.font = '700 44px Fredoka'; ctx.textAlign = 'center'; ctx.fillText('zz', 0, 16); } }
  ctx.restore();
}

// ---------- Scenes ----------
const SCENES = {};

SCENES.machine = (ctx, lt, shot, gt) => {
  bg(ctx, gt);
  const m1 = mk(shot, 1), m2 = mk(shot, 2);
  // printing machine
  ctx.save(); ctx.translate(1330, 640);
  const shake = lt > m1 ? Math.sin(gt * 40) * 2 : 0; ctx.translate(shake, 0);
  ctx.fillStyle = '#33456f'; rrect(ctx, -300, -220, 600, 440, 40); ctx.fill();
  ctx.fillStyle = '#263558'; rrect(ctx, -250, -170, 500, 150, 24); ctx.fill();
  ctx.fillStyle = '#10182f'; rrect(ctx, -230, 60, 460, 34, 14); ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? C.cyan : C.green; ctx.globalAlpha = 0.4 + 0.6 * (Math.sin(gt * 5 + i) > 0); ctx.beginPath(); ctx.arc(-200 + i * 46, -120, 12, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  txt(ctx, 'MONEY PRINTER', -60, -50, 40, C.dim, 'center', 1, 600);
  const pulse = lt > m2 ? 1 + Math.sin(gt * 8) * 0.08 : 1;
  glow(ctx, 180, -95, 130 * pulse, '#ff5555', lt > m2 ? 0.8 : 0.3);
  ctx.fillStyle = '#ff5555'; ctx.beginPath(); ctx.arc(180, -95, 52 * pulse, 0, 7); ctx.fill();
  txt(ctx, 'PRINT', 180, -95, 28, '#fff', 'center', 1);
  ctx.restore();
  if (lt > m1) for (let i = 0; i < 16; i++) { // bills streaming out of the slot
    const p = ((lt - m1) * 0.55 + i / 16) % 1; if ((lt - m1) * 0.55 + i / 16 < 1 && p < i / 16) continue;
    bill(ctx, 1330 - 100 + i * 14 - p * 260 + Math.sin(i * 3) * 80 * p, 720 + p * 420, 150, Math.sin(i * 2.1 + p * 5) * 0.6, '$');
  }
  pixel(ctx, 430, 930, 1.45, gt, { lookX: 0.9, tilt: key(lt, [[0, -0.1], [1, 0.08]]) });
  txt(ctx, '?', 660, 330 + Math.sin(gt * 3) * 10, 190, C.cyan, 'center', pop(lt, 0.4));
  txt(ctx, '40 hours a week...', 610, 150, 62, C.ink, 'center', pop(lt, m1 + 0.2) * (1 - fadeIn(lt, m2 - 0.3)));
  txt(ctx, '...for paper they can print?', 800, 240, 62, C.gold, 'center', pop(lt, m1 + 3) * (1 - fadeIn(lt, m2 - 0.3)));
  txt(ctx, 'Why not just press it?', 760, 180, 84, C.gold, 'center', pop(lt, m2 + 0.5));
};

SCENES.host = (ctx, lt, shot, gt) => {
  bg(ctx, gt); const p = shot.p;
  pixel(ctx, 470, 960, 1.6, gt, { eye: p.mood === 'happy' ? 'happy' : 'open', lookX: 0.7 });
  if (p.icon) icon(ctx, p.icon, 760, 300 + Math.sin(gt * 2) * 10, 1.6 * pop(lt, 0.3), gt);
  let y = 560 - p.lines.length * 54;
  p.lines.forEach((l, i) => { const same = p.lines.slice(0, i).filter(q => q.at === l.at).length; txt(ctx, l.t, 1300, y, 80, l.c || C.ink, 'center', pop(lt, mk(shot, l.at) + 0.3 + same * 0.9)); y += 108; });
};

SCENES.title = (ctx, lt, shot, gt) => {
  bg(ctx, gt, '#131a3a', '#2a1f55'); const p = shot.p;
  txt(ctx, p.n.toUpperCase(), W / 2, 400, 64, C.cyan, 'center', pop(lt, 0.15), 600);
  txt(ctx, p.t, W / 2, 540, 150, C.ink, 'center', pop(lt, 0.4));
  const w = 520 * ease(seg(lt, 0.7, 1.4)); ctx.fillStyle = C.gold; rrect(ctx, W / 2 - w / 2, 650, Math.max(w, 1), 12, 6); ctx.fill();
  pixel(ctx, 1660, 1130, 0.9, gt, { lookX: -0.8 });
};

SCENES.island = (ctx, lt, shot, gt) => {
  const p = shot.p, sh = p.show || {};
  const at = k => (sh[k] === undefined ? -1 : mk(shot, sh[k]) + 0.3);
  // sky, sea, island
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fd0f5'); g.addColorStop(0.62, '#d8eef9'); g.addColorStop(0.62, '#3f9bd1'); g.addColorStop(1, '#2b6ea3');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const wx = ((i * 260 + gt * 30) % (W + 200)) - 100, wy = 720 + (i % 4) * 85; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 30, wy - 12, wx + 60, wy); ctx.stroke(); }
  ctx.fillStyle = '#e8cf8f'; ctx.beginPath(); ctx.ellipse(W / 2, 930, 860, 250, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#5fb86a'; ctx.beginPath(); ctx.ellipse(W / 2, 915, 790, 215, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e8cf8f'; ctx.fillRect(W / 2 - 860, 928, 1720, 6);

  const coins = val(lt, shot, p.coins), loaves = val(lt, shot, p.loaves), price = val(lt, shot, p.price);
  const lit = p.ovens ? Math.round(val(lt, shot, p.ovens)) : 4;
  // bakery + shelf of loaves
  const kb = pop(lt, at('bakery'));
  if (kb > 0) {
    bakery(ctx, 1420, 905, 1.0 * kb, lit, gt);
    panel(ctx, 1130, 390, 580, 150, 22, 'rgba(10,16,40,0.55)');
    const nL = Math.round(loaves);
    for (let i = 0; i < 20; i++) if (i < nL) loaf(ctx, 1178 + (i % 10) * 54, 432 + Math.floor(i / 10) * 62, 0.68);
    txt(ctx, nL === 0 ? 'SOLD OUT' : `${nL} loaves a day`, 1420, 356, 44, nL === 0 ? C.red : C.ink, 'center', 1, 600);
  }
  // villagers
  const kp = pop(lt, at('people'));
  const q = p.queue !== undefined ? ease(seg(lt, mk(shot, p.queue) + 0.3, mk(shot, p.queue) + 2)) : 0;
  const mood = p.locked !== undefined ? (lt > mk(shot, 2) ? 'angry' : 'calm') : p.start_idle ? (lt > mk(shot, 1) + 1.5 ? 'happy' : 'sad') : p.queue !== undefined ? (lt > mk(shot, 2) ? (lt > mk(shot, 3) ? 'sad' : 'calm') : lt > mk(shot, 0) + 1.5 ? 'happy' : 'calm') : 'calm';
  if (kp > 0) for (let i = 0; i < 10; i++) {
    const hx = 330 + (i % 5) * 150 + (i >= 5 ? 70 : 0), hy = 800 + (i >= 5 ? 90 : 0);
    const qx = 660 + i * 56, qy = 890 - (i % 2) * 14;
    villager(ctx, lerp(hx, qx, q), lerp(hy, qy, q), 0.95 * kp, i, mood, gt);
  }
  if (kb > 0) villager(ctx, 1640, 915, 1.0 * kb, 3, p.backdoor !== undefined && lt > mk(shot, p.backdoor) ? 'happy' : 'calm', gt, 'baker');
  // money panel
  const kc = pop(lt, at('coins'));
  if (kc > 0) {
    panel(ctx, 150, 360, 520, 180, 22, 'rgba(10,16,40,0.55)');
    for (let i = 0; i < Math.min(40, Math.round(coins / 10)); i++) coin(ctx, 205 + (i % 10) * 26, 490 - Math.floor(i / 10) * 9 - (i % 3) * 2, 15);
    txt(ctx, `${fmt(coins)} coins`, 410, 418, 64, C.gold, 'center', kc);
  }
  if (p.rain !== undefined) { const r0 = mk(shot, p.rain) + 0.3; for (let i = 0; i < 40; i++) { const pp = (lt - r0 - i * 0.05) / 1.6; if (pp > 0 && pp < 1) coin(ctx, 260 + ((i * 197) % 1000), -40 + pp * pp * 820, 20); } }
  // price tag
  const kt = pop(lt, at('price'));
  if (kt > 0) {
    const bump = p.price[0] !== p.price[1] ? 1 + Math.sin(seg(lt, mk(shot, p.price[2]) + 0.3, mk(shot, p.price[2]) + 1.9) * Math.PI) * 0.25 : 1;
    priceTag(ctx, 960, 610, price, kt * bump, p.price[1] > p.price[0] && lt > mk(shot, p.price[2]) ? C.red : C.gold);
    if (p.locked !== undefined && lt > mk(shot, p.locked) + 2) icon(ctx, 'lock', 1105, 560, 0.8 * pop(lt, mk(shot, p.locked) + 2), gt);
    if (p.backdoor !== undefined && lt > mk(shot, p.backdoor) + 5) { const k2 = pop(lt, mk(shot, p.backdoor) + 5); priceTag(ctx, 1730, 640, 30, 0.6 * k2, C.red, 'back door'); }
  }
  (p.cap || []).forEach((c, i) => { const a = mk(shot, c.at) + 0.3, nx = p.cap[i + 1] ? mk(shot, p.cap[i + 1].at) + 0.2 : 1e9; if (lt >= a && lt < nx) { panel(ctx, W / 2 - 640, 70, 1280, 130, 30, 'rgba(8,12,32,0.72)'); txt(ctx, c.t, W / 2, 135, 68, C.ink, 'center', pop(lt, a)); } });
  pixel(ctx, 130, 1120, 0.72, gt, { lookX: 0.9 });
};

SCENES.scale = (ctx, lt, shot, gt) => {
  bg(ctx, gt); const p = shot.p;
  const money = val(lt, shot, p.money, 2.5), bread = val(lt, shot, p.bread, 2.5);
  const tilt = clamp((money / p.money[0] - bread / p.bread[0]) * 0.16, -0.25, 0.25) + Math.sin(gt * 1.5) * 0.008;
  const cx = 500, cy = 470, arm = 300;
  ctx.fillStyle = '#5a6f9f'; ctx.beginPath(); ctx.moveTo(cx - 50, 880); ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 50, 880); ctx.closePath(); ctx.fill(); rrect(ctx, cx - 150, 870, 300, 30, 14); ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-tilt);
  ctx.fillStyle = '#8fa3c8'; rrect(ctx, -arm - 20, -10, arm * 2 + 40, 20, 10); ctx.fill(); ctx.restore();
  [[-1, money, 'coins'], [1, bread, 'loaves']].forEach(([sx, v, kind]) => {
    const px = cx + sx * arm * Math.cos(tilt);
    const yy = cy + (sx === -1 ? arm * Math.sin(tilt) : -arm * Math.sin(tilt));
    ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px - 130, yy + 230); ctx.moveTo(px, yy); ctx.lineTo(px + 130, yy + 230); ctx.stroke();
    ctx.fillStyle = '#33456f'; ctx.beginPath(); ctx.ellipse(px, yy + 235, 160, 26, 0, 0, 7); ctx.fill();
    if (kind === 'coins') for (let i = 0; i < Math.round(v / 10); i++) coin(ctx, px - 105 + (i % 8) * 30, yy + 212 - Math.floor(i / 8) * 26, 17);
    else for (let i = 0; i < Math.round(v); i++) loaf(ctx, px - 96 + (i % 5) * 48, yy + 206 - Math.floor(i / 5) * 36, 0.62);
    txt(ctx, kind === 'coins' ? `${fmt(v)} coins` : `${fmt(v)} loaves`, px, yy + 310, 54, kind === 'coins' ? C.gold : '#f1b866');
  });
  txt(ctx, 'MONEY', cx - arm, 140, 56, C.dim, 'center', 1, 600); txt(ctx, 'STUFF', cx + arm, 140, 56, C.dim, 'center', 1, 600);
  p.lines.forEach((l, i) => { const k = pop(lt, mk(shot, l.at) + 0.3); if (k > 0) { panel(ctx, 980, 250 + i * 190, 860, 140, 26, 'rgba(8,12,32,0.55)', l.c || 'rgba(255,255,255,0.14)'); txt(ctx, l.t, 1410, 320 + i * 190, 42, l.c || C.ink, 'center', k, 600); } });
  pixel(ctx, 1730, 1140, 0.72, gt, { lookX: -0.9 });
};

SCENES.cards = (ctx, lt, shot, gt) => {
  bg(ctx, gt); const p = shot.p, n = p.items.length, cw = 500, gap = 60, x0 = (W - (n * cw + (n - 1) * gap)) / 2;
  txt(ctx, p.title, W / 2, 130, 76, C.ink, 'center', pop(lt, 0.2));
  p.items.forEach((it, i) => {
    const k = pop(lt, mk(shot, it.at) + 0.3 + (it.d || 0)); if (k <= 0) return;
    const x = x0 + i * (cw + gap), y = 260;
    ctx.save(); ctx.translate(x + cw / 2, y + 300); ctx.scale(k, k); ctx.translate(-(x + cw / 2), -(y + 300));
    panel(ctx, x, y, cw, 600, 36, 'rgba(255,255,255,0.08)', it.c || 'rgba(255,255,255,0.2)');
    icon(ctx, it.icon, x + cw / 2, y + 190, 2.0, gt);
    txt(ctx, it.t, x + cw / 2, y + 400, 62, it.c || C.gold);
    txt(ctx, it.s, x + cw / 2, y + 490, 38, C.ink, 'center', 1, 500);
    ctx.restore();
  });
  pixel(ctx, 140, 1130, 0.7, gt, { lookX: 0.9 });
};

SCENES.line = (ctx, lt, shot, gt) => {
  bg(ctx, gt); const p = shot.p, X0 = 240, X1 = 1180, Y0 = 880, Y1 = 260;
  const ys = p.pts.map(q => q[1]), ymin = p.ymin !== undefined ? p.ymin : 0, ymax = p.ymax !== undefined ? p.ymax : Math.max(...ys) * 1.1;
  const X = i => lerp(X0, X1, i / (p.pts.length - 1)), Y = v => lerp(Y0, Y1, (v - ymin) / (ymax - ymin));
  txt(ctx, p.title, (X0 + X1) / 2, 130, 56, C.ink, 'center', pop(lt, 0.2));
  if (p.illus) txt(ctx, 'illustration, not real data', (X0 + X1) / 2, 196, 30, C.dim, 'center', 1, 500);
  panel(ctx, X0 - 110, Y1 - 50, X1 - X0 + 170, Y0 - Y1 + 140, 26, 'rgba(8,12,32,0.5)');
  ctx.font = '500 28px Fredoka'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) { const v = lerp(ymin, ymax, i / 4), y = Y(v); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); ctx.fillStyle = C.dim; ctx.fillText(fmt(v) + (p.unit === '%' ? '%' : ''), X0 - 18, y); }
  if (ymin < 0) { ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.moveTo(X0, Y(0)); ctx.lineTo(X1, Y(0)); ctx.stroke(); }
  if (p.target !== undefined) { ctx.setLineDash([12, 10]); ctx.strokeStyle = C.green; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0, Y(p.target)); ctx.lineTo(X1, Y(p.target)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = C.green; ctx.textAlign = 'left'; ctx.fillText('2% target', X0 + 14, Y(p.target) - 22); }
  ctx.textAlign = 'center'; ctx.fillStyle = C.dim; (p.xl || []).forEach((l, i) => l && ctx.fillText(l, X(i), Y0 + 44));
  const a = mk(shot, p.at) + 0.3, prog = seg(lt, a, a + p.dur) * (p.pts.length - 1), hot = !!p.illus;
  ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = hot ? C.red : C.cyan; ctx.beginPath();
  let lx = X(0), ly = Y(ys[0]); ctx.moveTo(lx, ly);
  for (let i = 1; i < p.pts.length; i++) { if (prog <= i - 1) break; const f = Math.min(1, prog - (i - 1)); lx = lerp(X(i - 1), X(i), f); ly = lerp(Y(ys[i - 1]), Y(ys[i]), f); ctx.lineTo(lx, ly); }
  ctx.stroke();
  if (lt > a) { glow(ctx, lx, ly, 46, hot ? '#ff6b6b' : '#6fefff', 0.9); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 7); ctx.fill(); const cur = lerp(ys[Math.floor(Math.min(prog, p.pts.length - 1))], ys[Math.ceil(Math.min(prog, p.pts.length - 1))], prog % 1); txt(ctx, (p.unit === '%' ? cur.toFixed(1) : fmt(cur)) + p.unit, clamp(lx, X0 + 80, X1 - 60), ly - 54, 46, C.ink); }
  p.notes.forEach((nn, i) => { const k = pop(lt, mk(shot, nn.at) + 0.3 + (nn.d || 0)); if (k <= 0) return; const w = nn.t.split(' '), h = Math.ceil(w.length / 2), two = nn.t.length > 24; panel(ctx, 1290, 250 + i * 160, 560, 130, 22, 'rgba(8,12,32,0.55)', nn.c || 'rgba(255,255,255,0.14)'); if (two) { txt(ctx, w.slice(0, h).join(' '), 1570, 292 + i * 160, 36, nn.c || C.ink, 'center', k, 600); txt(ctx, w.slice(h).join(' '), 1570, 338 + i * 160, 36, nn.c || C.ink, 'center', k, 600); } else txt(ctx, nn.t, 1570, 315 + i * 160, 40, nn.c || C.ink, 'center', k, 600); });
  pixel(ctx, 1750, 1150, 0.62, gt, { lookX: -0.9, eye: hot && prog > p.pts.length - 2 ? 'sad' : 'open' });
};

SCENES.story = (ctx, lt, shot, gt) => {
  bg(ctx, gt, '#1a1430', '#3a2440'); const p = shot.p;
  panel(ctx, 110, 80, 560, 150, 26, 'rgba(8,12,32,0.6)');
  txt(ctx, p.place, 390, 128, 54, C.ink, 'center', pop(lt, 0.2)); txt(ctx, p.year, 390, 190, 46, C.gold, 'center', pop(lt, 0.4));
  if (p.prop === 'wheelbarrow') {
    const wx = lerp(150, 620, ease(seg(lt, 1, 9))) + Math.sin(gt * 6) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 940, W, 6);
    villager(ctx, wx - 150, 935, 1.3, 2, 'sad', gt);
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wx - 100, 850); ctx.lineTo(wx + 40, 870); ctx.stroke();
    ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.moveTo(wx - 20, 800); ctx.lineTo(wx + 240, 800); ctx.lineTo(wx + 190, 900); ctx.lineTo(wx + 20, 900); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.arc(wx + 160, 918, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#8fa3c8'; ctx.beginPath(); ctx.arc(wx + 160, 918, 10, 0, 7); ctx.fill();
    const nb = Math.round(lerp(4, 26, seg(lt, 2, mk(shot, 3))));
    for (let i = 0; i < nb; i++) bill(ctx, wx + 40 + (i % 5) * 36, 790 - Math.floor(i / 5) * 22, 86, Math.sin(i * 2.3) * 0.25);
    loaf(ctx, 900, 880, 1.7); txt(ctx, 'one loaf', 900, 965, 34, C.dim, 'center', 1, 500);
    const nm = p.num, f = seg(lt, mk(shot, nm.at) + 0.2, mk(shot, nm.at) + 3.2), v = lt < mk(shot, 1) + 0.3 ? null : Math.exp(lerp(Math.log(nm.from), Math.log(nm.to), ease(f)));
    if (v) { txt(ctx, fmt(v), 510, 420, f > 0 ? 98 : 150, f > 0.5 ? C.red : C.gold, 'center', pop(lt, mk(shot, 1) + 0.3)); txt(ctx, nm.unit, 520, 520, 44, C.dim, 'center', 1, 500); }
  } else {
    const k = pop(lt, mk(shot, 2) + 0.3);
    ctx.save(); ctx.translate(540, 560); ctx.rotate(-0.06 + Math.sin(gt) * 0.01); ctx.scale(Math.max(k, 0.001), Math.max(k, 0.001));
    rrect(ctx, -430, -200, 860, 400, 26); ctx.fillStyle = '#5b9bd5'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#2f5f95'; ctx.stroke();
    rrect(ctx, -400, -170, 800, 340, 16); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.fillStyle = '#eaf4ff'; ctx.font = '700 66px Fredoka'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.note, 0, -30);
    ctx.font = '600 40px Fredoka'; ctx.fillText('ONE HUNDRED TRILLION DOLLARS', 0, 70); ctx.restore();
    if (k <= 0) { const d = Math.pow(2, Math.floor(seg(lt, mk(shot, 1), mk(shot, 2)) * 9)); if (lt > mk(shot, 1) + 0.3) { loaf(ctx, 400, 520, 2.4); priceTag(ctx, 700, 520, d, 1.2, C.red, 'price, doubling daily'); } }
  }
  p.lines.forEach((l, i) => { const k = pop(lt, mk(shot, l.at) + 0.3); if (k > 0) { panel(ctx, 1020, 250 + i * 150, 800, 116, 22, 'rgba(8,12,32,0.55)', l.c || 'rgba(255,255,255,0.14)'); txt(ctx, l.t, 1420, 308 + i * 150, l.t.length > 38 ? 32 : 38, l.c || C.ink, 'center', k, 600); } });
  pixel(ctx, 1730, 1140, 0.72, gt, { lookX: -0.9, eye: 'sad' });
};

SCENES.end = (ctx, lt, shot, gt) => {
  bg(ctx, gt, '#131a3a', '#2a1f55'); const p = shot.p;
  pixel(ctx, 440, 960, 1.55, gt, { eye: lt > mk(shot, 2) ? 'happy' : 'open', lookX: 0.6, warm: seg(lt, mk(shot, 2), mk(shot, 2) + 2) });
  loaf(ctx, 730, 330 + Math.sin(gt * 2) * 10, 2.0 * pop(lt, 0.4));
  let y = 250; p.lines.forEach((l, i) => { const same = p.lines.slice(0, i).filter(q => q.at === l.at).length; txt(ctx, l.t, 1310, y, i === 0 ? 84 : 58, l.c || C.ink, 'center', pop(lt, mk(shot, l.at) + 0.3 + same * 1.6)); y += i === 0 ? 170 : 104; });
  txt(ctx, 'Educational content. Not financial advice.', W / 2, 1030, 30, C.dim, 'center', 1, 500);
};

// ---- Stick-figure style: human characters, bright flat backgrounds ----
C.bg1 = '#f6e7c8'; C.bg2 = '#bfdcf0'; C.dim = '#7f93b8';
function stick(ctx, x, y, s, o = {}) {
  const gt = o.gt || 0, mood = o.mood || 'calm', look = o.look || 0, i = o.i || 0, K = '#15171c';
  const bob = Math.sin(gt * (mood === 'happy' ? 6 : 2.2) + i * 1.7) * (mood === 'happy' ? 5 : 1.5);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 4, 46, 9, 0, 0, 7); ctx.fill();
  ctx.translate(0, bob); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = K; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, -95); ctx.lineTo(-26, -bob); ctx.moveTo(0, -95); ctx.lineTo(26, -bob); ctx.stroke();
  const sw = Math.sin(gt * 2.5 + i) * 4; ctx.beginPath(); ctx.moveTo(-4, -172); ctx.lineTo(-38, -128); ctx.lineTo(-30 + sw, -84); ctx.moveTo(4, -172);
  if (o.wave) { ctx.lineTo(48, -150); ctx.lineTo(74 + sw, -205); } else { ctx.lineTo(38, -128); ctx.lineTo(30 - sw, -84); } ctx.stroke();
  ctx.fillStyle = o.jacket || '#2f4a7a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-30, -184); ctx.lineTo(30, -184); ctx.lineTo(23, -92); ctx.lineTo(-23, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-11, -184); ctx.lineTo(11, -184); ctx.lineTo(0, -150); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = o.tie || '#8a2f3a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -168); ctx.lineTo(0, -126); ctx.stroke(); ctx.strokeStyle = K;
  ctx.fillStyle = o.skin || '#f1cda2'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -234, 50, 0, 7); ctx.fill(); ctx.stroke();
  const hc = o.hairCol || '#6b4423'; ctx.fillStyle = hc; ctx.lineWidth = 5;
  if (o.hair === 'curly') for (let k = 0; k < 7; k++) { const a = Math.PI * (1.08 + k * 0.14); ctx.beginPath(); ctx.arc(Math.cos(a) * 46, -234 + Math.sin(a) * 46, 15, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (o.hair === 'side') { ctx.beginPath(); ctx.arc(0, -234, 52, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(10, -262, -50, -240); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (o.hair === 'bun') { ctx.beginPath(); ctx.arc(0, -234, 52, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -296, 17, 0, 7); ctx.fill(); ctx.stroke(); }
  if (o.hat === 'baker') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-18, -292, 20, 0, 7); ctx.arc(18, -292, 20, 0, 7); ctx.arc(0, -302, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(-30, -290, 60, 22); ctx.fill(); ctx.stroke(); }
  ctx.lineWidth = 6;
  if (o.glasses !== false) { for (const ex of [-21, 22]) { ctx.fillStyle = '#fdf6e6'; ctx.beginPath(); ctx.arc(ex, -238, 19, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = K; ctx.beginPath(); ctx.arc(ex + look * 8, -237, 5.5, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.moveTo(-2, -240); ctx.lineTo(3, -240); ctx.stroke(); }
  else for (const ex of [-18, 18]) { ctx.fillStyle = K; ctx.beginPath(); ctx.arc(ex + look * 6, -240, 6, 0, 7); ctx.fill(); }
  ctx.lineWidth = 5; ctx.beginPath();
  if (mood === 'angry') { ctx.moveTo(-36, -268); ctx.lineTo(-10, -258); ctx.moveTo(36, -268); ctx.lineTo(12, -258); }
  if (mood === 'sad') { ctx.moveTo(-36, -260); ctx.lineTo(-12, -268); ctx.moveTo(36, -260); ctx.lineTo(14, -268); }
  ctx.stroke(); ctx.beginPath();
  if (mood === 'happy') ctx.arc(2, -212, 13, 0.1 * Math.PI, 0.9 * Math.PI); else if (mood === 'calm') { ctx.moveTo(-9, -204); ctx.lineTo(12, -204); } else ctx.arc(2, -196, 12, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke(); ctx.restore();
}
function pixel(ctx, x, y, s, gt, o = {}) { stick(ctx, x, y, s * 1.5, { gt, mood: o.eye === 'happy' ? 'happy' : o.eye === 'sad' ? 'sad' : 'calm', look: o.lookX || 0, jacket: '#2f4a7a', hair: 'curly', hairCol: '#6b4423', wave: s > 1.3 }); }
function villager(ctx, x, y, s, i, mood, gt, hat) {
  stick(ctx, x, y, s * 0.5, { gt, mood, i, jacket: hat === 'baker' ? '#f4f4f4' : VCOL[i % 10], tie: hat === 'baker' ? '#f4f4f4' : '#3a3a4a', hair: hat === 'granny' ? 'bun' : hat === 'baker' ? 'none' : ['side', 'curly', 'none'][i % 3], hairCol: hat === 'granny' ? '#d9dde6' : ['#3a2a1a', '#6b4423', '#222'][i % 3], glasses: hat === 'granny' || i % 2 === 0, hat, skin: ['#f1cda2', '#d9a877', '#a8744a', '#f6dcc0'][i % 4] });
}
function panel(ctx, x, y, w, h, r = 28, fill = 'rgba(255,255,255,0.07)', stroke = 'rgba(255,255,255,0.14)') {
  rrect(ctx, x, y, w, h, r); ctx.fillStyle = fill.startsWith('rgba(255,255,255') ? 'rgba(18,26,54,0.86)' : fill.replace(/0\.5\d?\)|0\.6\)|0\.72\)/, '0.86)'); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke();
}

function renderFrame(t) {
  const ctx = document.getElementById('c').getContext('2d');
  const shot = TIMELINE.shots.find(s => t >= s.start && t < s.start + s.dur) || TIMELINE.shots[TIMELINE.shots.length - 1];
  const lt = t - shot.start;
  ctx.save(); ctx.globalAlpha = 1; SCENES[shot.scene](ctx, lt, shot, t); ctx.restore();
  drawVignette(ctx, 0.35);
  const f = Math.max(1 - lt / 0.22, 1 - (shot.dur - lt) / 0.15, t > TIMELINE.duration - 1 ? (t - TIMELINE.duration + 1) : 0);
  if (f > 0) { ctx.fillStyle = `rgba(8,10,26,${clamp(f) * 0.9})`; ctx.fillRect(0, 0, W, H); }
}
const DURATION = TIMELINE.duration, FPS = TIMELINE.fps;
