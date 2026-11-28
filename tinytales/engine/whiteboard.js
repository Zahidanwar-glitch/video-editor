// Whiteboard explainer with animated maps. Map data: Natural Earth via world-atlas (public domain).
const INK = '#1c1c1e', RED = '#d8342b', BLUE = '#2a6fdb', GREEN = '#2f9e58';
const mk = (shot, i) => (i < shot.marks.length ? shot.marks[i] : 1e9);
let WORLD, REGION, STRAIT;
window.READY = Promise.all([fetch('../../engine/vendor/countries-110m.json').then(r => r.json()), fetch('../../engine/vendor/countries-10m.json').then(r => r.json())]).then(([a, b]) => {
  WORLD = topojson.feature(a, a.objects.countries).features.filter(f => f.properties.name !== 'Antarctica');
  // order rings west to east so the map draws like a hand moving across the board
  WORLD.rings = []; WORLD.forEach(f => { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; polys.forEach(p => WORLD.rings.push({ pts: p[0], name: f.properties.name, x: Math.min(...p[0].map(q => q[0])) })); });
  WORLD.rings.sort((p, q) => p.x - q.x);
  window.REGION10 = topojson.feature(b, b.objects.countries).features; REGION10.forEach(f => (f.bounds = d3.geoBounds(f)));
  const box = [[91, -8], [114, 13]];
  REGION = topojson.feature(b, b.objects.countries).features.filter(f => { const [[x0, y0], [x1, y1]] = d3.geoBounds(f); return x1 > box[0][0] && x0 < box[1][0] && y1 > box[0][1] && y0 < box[1][1]; });
  const proj = d3.geoMercator().fitExtent([[-60, -40], [W + 60, H + 40]], { type: 'MultiPoint', coordinates: box }), path = d3.geoPath(proj);
  STRAIT = { proj, land: new Path2D(path({ type: 'FeatureCollection', features: REGION })), sg: proj([103.82, 1.33]) };
});

function board(ctx, gt) {
  ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,70,90,0.13)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// Handwritten text that writes itself on, letter by letter.
function write(ctx, s, x, y, size, color, lt, at, o = {}) {
  if (lt < at) return 0; const n = Math.ceil(s.length * clamp((lt - at) / (o.dur || Math.max(0.35, s.length * 0.035))));
  ctx.save(); ctx.font = `400 ${size}px "${o.font || 'Patrick Hand'}"`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  let x0 = x; if (o.align === 'center') x0 = x - ctx.measureText(s).width / 2; ctx.fillText(s.slice(0, n), x0, y); const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// A marker stroke through points that draws itself on.
function stroke(ctx, pts, color, width, k, close) {
  if (k <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  const n = Math.max(2, Math.ceil(pts.length * clamp(k))); pts.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close && k >= 1) ctx.closePath(); ctx.stroke(); ctx.restore();
}
const ring = (cx, cy, rx, ry, wob = 0.06) => Array.from({ length: 49 }, (_, i) => { const a = -1.9 + i / 48 * Math.PI * 2.12, r = 1 + Math.sin(i * 0.45) * wob; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
function cross(ctx, x, y, s, k) { stroke(ctx, [[x - s, y - s], [x + s, y + s]], RED, 7, k * 2); stroke(ctx, [[x + s, y - s], [x - s, y + s]], RED, 7, k * 2 - 1); }
function arrow(ctx, a, b, color, k) { const mid = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.18, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.18], pts = Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * mid[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * mid[1] + t * t * b[1]]; });
  stroke(ctx, pts, color, 6, k); if (k >= 1) { const an = Math.atan2(b[1] - pts[18][1], b[0] - pts[18][0]); stroke(ctx, [[b[0] - Math.cos(an - 0.5) * 26, b[1] - Math.sin(an - 0.5) * 26], b, [b[0] - Math.cos(an + 0.5) * 26, b[1] - Math.sin(an + 0.5) * 26]], color, 6, 1); } }

const SCENES = {};
SCENES.world = (ctx, lt, shot, gt) => {
  board(ctx, gt); const m = i => mk(shot, i);
  const z = ease(seg(lt, m(0) + 2.2, m(1) + 0.4)), sc = lerp(292, 2300, z);
  const proj = d3.geoEquirectangular().scale(sc).center([lerp(12, 104.5, z), lerp(18, 3.2, z)]).translate([lerp(W / 2, 560, z), H / 2]);
  // countries draw on from west to east
  const R = WORLD.rings, total = R.length, prog = seg(lt, 0.05, 1.7) * total;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  R.forEach((r, i) => { const k = clamp(prog - i * 0.985 + 4); if (k <= 0) return; const n = Math.max(2, Math.ceil(r.pts.length * k)); ctx.beginPath(); let on = false, px = 0;
    for (let j = 0; j < n; j++) { const p = proj(r.pts[j]); if (p[0] < -300 || p[0] > W + 300 || p[1] < -300 || p[1] > H + 300) { continue; } (on && Math.abs(p[0] - px) < W * 0.4) ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); on = true; px = p[0]; }
    if (!on) return;
    if (r.name === 'Malaysia' && z > 0.6) { ctx.fillStyle = `rgba(42,111,219,${0.22 * seg(z, 0.6, 1)})`; ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = lerp(2.2, 4, z); ctx.stroke(); });
  const sg = proj([103.82, 1.33]);
  // the little dot
  const kd = seg(lt, m(0) + 0.9, m(0) + 1.2); if (kd > 0) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(sg[0], sg[1], lerp(7, 12, z) * kd, 0, 7); ctx.fill(); }
  stroke(ctx, ring(sg[0], sg[1], lerp(34, 60, z), lerp(28, 50, z)), RED, 6, seg(lt, m(0) + 1.1, m(0) + 1.8));
  if (z < 0.5) { arrow(ctx, [sg[0] - 150, sg[1] + 150], [sg[0] - 40, sg[1] + 36], RED, seg(lt, m(0) + 1.5, m(0) + 2.0)); write(ctx, 'Singapore', sg[0] - 390, sg[1] + 215, 72, RED, lt, m(0) + 1.7, { font: 'Permanent Marker' }); }
  else { write(ctx, 'Singapore', sg[0] + 70, sg[1] + 70, 60, RED, lt, m(1) - 0.2); write(ctx, 'MALAYSIA', sg[0] - 330, sg[1] - 300, 56, BLUE, lt, m(2) + 1.6); }
  // notes on the right of the board
  const X = 1150; let a; const kn = ease(seg(lt, m(1) - 0.5, m(1) + 0.2));
  if (kn > 0) { ctx.save(); ctx.translate(1490 + (1 - kn) * 900, 560); ctx.rotate(0.012); ctx.shadowColor = 'rgba(40,40,60,0.28)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.fillStyle = '#fffdf2'; ctx.fillRect(-400, -480, 800, 960); ctx.restore(); ctx.save(); ctx.translate((1 - kn) * 900, 0); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(1490, 100, 14, 0, 7); ctx.fill(); ctx.restore(); }
  a = m(1) + 0.3; write(ctx, 'Smaller than New York City', X, 210, 62, INK, lt, a); 
  a = m(1) + 2.7; write(ctx, 'Oil', X + 60, 320, 62, INK, lt, a); cross(ctx, X + 22, 302, 18, seg(lt, a + 0.2, a + 0.7));
  a = m(1) + 4.0; write(ctx, 'Farmland', X + 60, 420, 62, INK, lt, a); cross(ctx, X + 22, 402, 18, seg(lt, a + 0.2, a + 0.7));
  a = m(1) + 5.6; write(ctx, 'Drinking water: imported', X + 60, 520, 58, BLUE, lt, a); if (lt > a) { ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(X + 22, 478); ctx.quadraticCurveTo(X + 44, 516, X + 22, 526); ctx.quadraticCurveTo(X, 516, X + 22, 478); ctx.fill(); }
  a = m(2) + 0.3; write(ctx, '1965:', X, 640, 72, RED, lt, a, { font: 'Permanent Marker' }); write(ctx, 'kicked out of Malaysia', X + 210, 640, 60, INK, lt, a + 0.5);
  a = m(3) + 0.3; write(ctx, 'Today: one of the richest', X, 790, 62, GREEN, lt, a); write(ctx, 'countries on Earth', X, 862, 62, GREEN, lt, a + 0.9); stroke(ctx, [[X, 886], [X + 250, 892], [X + 470, 884]], GREEN, 7, seg(lt, a + 1.6, a + 2.0));
  a = m(3) + 3.0; write(ctx, 'So what happened?', X + 30, 985, 72, INK, lt, a, { font: 'Permanent Marker' });
};
const ROUTE = [[84, 5.6], [92, 6.2], [96.2, 6.0], [98.6, 4.6], [100.4, 3.0], [101.9, 2.1], [103.1, 1.35], [104.2, 1.2], [105.4, 2.4], [108, 5.5], [113, 9.5]];
SCENES.strait = (ctx, lt, shot, gt) => {
  board(ctx, gt); const m = i => mk(shot, i), S = STRAIT, k = ease(clamp(lt / shot.dur)), zs = lerp(1, 1.16, k), P = c => S.proj(c);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zs, zs); ctx.translate(-W / 2 - 40 * k, -H / 2 - 30 * k);
  ctx.fillStyle = '#f0ede2'; ctx.fill(S.land); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(S.land);
  write(ctx, 'MALAYSIA', P([101.3, 4.6])[0], P([101.3, 4.6])[1], 50, INK, lt, 0.5); write(ctx, 'INDONESIA', P([99.6, 0.2])[0], P([99.6, 0.2])[1], 50, INK, lt, 0.8); write(ctx, '(Sumatra)', P([100.3, -0.9])[0], P([100.3, -0.9])[1], 38, '#555', lt, 1.1);
  const pts = []; for (let i = 0; i < ROUTE.length - 1; i++) for (let j = 0; j < 16; j++) { const t = j / 16; pts.push(P([lerp(ROUTE[i][0], ROUTE[i + 1][0], t), lerp(ROUTE[i][1], ROUTE[i + 1][1], t)])); }
  // highlighter over the strait
  ctx.globalAlpha = 0.3; stroke(ctx, pts.slice(34, 100), BLUE, 46, seg(lt, m(0) + 1.4, m(0) + 2.6)); ctx.globalAlpha = 1;
  const sl = P([97.2, 8.2]); write(ctx, 'Strait of Malacca', sl[0] - 330, sl[1], 62, BLUE, lt, m(0) + 2.4, { font: 'Permanent Marker' }); arrow(ctx, [sl[0] + 60, sl[1] + 24], P([99.4, 3.9]), BLUE, seg(lt, m(0) + 2.9, m(0) + 3.5));
  // ships
  if (lt > m(1)) for (let i = 0; i < 16; i++) { const u = ((lt - m(1)) * 0.055 + i / 16) % 1; if ((lt - m(1)) * 0.055 + i / 16 < 1 && u < i / 16) continue; const f = u * (pts.length - 2), a = pts[Math.floor(f)], b = pts[Math.floor(f) + 1], x = lerp(a[0], b[0], f % 1), y = lerp(a[1], b[1], f % 1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.scale(1.7, 1.7); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(13, -6); ctx.lineTo(20, 0); ctx.lineTo(13, 6); ctx.lineTo(-17, 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = [RED, BLUE, GREEN, '#e0a030'][i % 4]; ctx.fillRect(-12, -4, 18, 8); ctx.restore(); }
  const tag = (x, y, w, h, at) => { const kk = seg(lt, at, at + 0.25); if (kk <= 0) return; ctx.save(); ctx.globalAlpha = kk; ctx.shadowColor = 'rgba(40,40,60,0.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = '#fffdf2'; ctx.fillRect(x, y, w, h); ctx.restore(); };
  const q = P([106.3, 10.4]); tag(q[0] - 26, q[1] - 62, 640, 160, m(1) + 1.0); write(ctx, 'about 1/4 of everything', q[0], q[1], 60, INK, lt, m(1) + 1.2); write(ctx, 'shipped by sea', q[0], q[1] + 68, 60, INK, lt, m(1) + 2.2);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(S.sg[0], S.sg[1], 13, 0, 7); ctx.fill();
  stroke(ctx, ring(S.sg[0], S.sg[1], 62, 50), RED, 7, seg(lt, m(2) + 0.2, m(2) + 0.9));
  const w = P([105.6, -2.2]); tag(w[0] - 26, w[1] - 70, 500, 170, m(2) + 0.4); write(ctx, 'Singapore:', w[0], w[1], 66, RED, lt, m(2) + 0.6, { font: 'Permanent Marker' }); write(ctx, 'right at the exit', w[0], w[1] + 70, 60, RED, lt, m(2) + 1.2); arrow(ctx, [w[0] + 40, w[1] - 70], [S.sg[0] + 40, S.sg[1] + 50], RED, seg(lt, m(2) + 1.0, m(2) + 1.6));
  ctx.restore();
};

// ---------- General scenes for full episodes ----------
const COL = { red: RED, blue: BLUE, green: GREEN, ink: INK };
const col = c => COL[c] || c || INK;
function tagBox(ctx, x, y, w, h, k) { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k); ctx.shadowColor = 'rgba(40,40,60,0.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = '#fffdf2'; ctx.fillRect(x, y, w, h); ctx.restore(); }
function textW(ctx, s, size, font) { ctx.save(); ctx.font = `400 ${size}px "${font}"`; const w = ctx.measureText(s).width; ctx.restore(); return w; }
const MAPS = {};
function mapFor(shot) {
  const key = JSON.stringify(shot.p.box); if (MAPS[key]) return MAPS[key];
  const box = shot.p.box, feats = REGION10.filter(f => { const [[x0, y0], [x1, y1]] = f.bounds; return x1 > box[0][0] && x0 < box[1][0] && y1 > box[0][1] && y0 < box[1][1] && x1 - x0 < 300; });
  const proj = d3.geoMercator().fitExtent([[-40, -30], [W + 40, H + 30]], { type: 'MultiPoint', coordinates: box }), path = d3.geoPath(proj);
  return (MAPS[key] = { proj, land: new Path2D(path({ type: 'FeatureCollection', features: feats })) });
}
SCENES.map = (ctx, lt, shot, gt) => {
  board(ctx, gt); const M = mapFor(shot), p = shot.p, k = ease(clamp(lt / shot.dur)), zs = lerp(p.zoom[0], p.zoom[1], k), P = c => M.proj(c);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zs, zs); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = '#efece0'; ctx.fill(M.land); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(M.land);
  const later = [];
  p.items.forEach((it, idx) => { const at = mk(shot, it.at) + 0.3 + (it.d || 0); if (lt < at) return; const c = col(it.c);
    if (it.k === 'route') { const pts = []; for (let i = 0; i < it.pts.length - 1; i++) for (let j = 0; j < 16; j++) pts.push(P([lerp(it.pts[i][0], it.pts[i + 1][0], j / 16), lerp(it.pts[i][1], it.pts[i + 1][1], j / 16)])); pts.push(P(it.pts[it.pts.length - 1]));
      if (it.hl) { ctx.globalAlpha = 0.3; stroke(ctx, pts.slice(Math.floor(it.hl[0] * pts.length), Math.floor(it.hl[1] * pts.length)), BLUE, 46, seg(lt, at, at + 1.2)); ctx.globalAlpha = 1; }
      if (!it.ships) { ctx.globalAlpha = 0.75; stroke(ctx, pts, c, it.w || 8, seg(lt, at, at + 1.6)); ctx.globalAlpha = 1; return; }
      ctx.save(); ctx.setLineDash([14, 16]); ctx.globalAlpha = 0.55; stroke(ctx, pts, INK, 4, seg(lt, at, at + 2)); ctx.restore();
      for (let i = 0; i < it.ships; i++) { const raw = (lt - at) * (it.speed || 0.05) + i / it.ships, u = raw % 1; if (raw < 1 && u < i / it.ships) continue; const f = u * (pts.length - 2), a = pts[Math.floor(f)], b = pts[Math.floor(f) + 1];
        ctx.save(); ctx.translate(lerp(a[0], b[0], f % 1), lerp(a[1], b[1], f % 1)); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.scale(1.6, 1.6); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(13, -6); ctx.lineTo(20, 0); ctx.lineTo(13, 6); ctx.lineTo(-17, 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = [RED, BLUE, GREEN, '#e0a030'][i % 4]; ctx.fillRect(-12, -4, 18, 8); ctx.restore(); } }
    else if (it.k === 'range') { const gp = new Path2D(d3.geoPath(M.proj)(d3.geoCircle().center(it.ll).radius(it.deg)())); ctx.save(); ctx.globalAlpha = 0.16 * seg(lt, at, at + 0.8); ctx.fillStyle = c; ctx.fill(gp); ctx.globalAlpha = seg(lt, at, at + 0.8); ctx.setLineDash([18, 14]); ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.stroke(gp); ctx.restore(); }
    else later.push([it, at, c]); });
  later.forEach(([it, at, c]) => { const font = it.font === 'm' ? 'Permanent Marker' : 'Patrick Hand', size = it.size || 52;
    if (it.k === 'label') { const q = P(it.ll); if (it.tag) tagBox(ctx, q[0] - 22, q[1] - size * 0.95, textW(ctx, it.t, size, font) + 44, size * 1.4, (lt - at + 0.15) / 0.25); write(ctx, it.t, q[0], q[1], size, c, lt, at, { font }); }
    else if (it.k === 'circle') { const q = P(it.ll); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(q[0], q[1], 11, 0, 7); ctx.fill(); stroke(ctx, ring(q[0], q[1], it.r, it.r * 0.82), RED, 7, seg(lt, at, at + 0.7)); }
    else if (it.k === 'arrow') arrow(ctx, P(it.from), P(it.to), c, seg(lt, at, at + 0.6));
    else if (it.k === 'pin') { const q = P(it.ll), tx = q[0] + it.dx, ty = q[1] + it.dy, w = textW(ctx, it.t, 52, 'Patrick Hand'); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(q[0], q[1], 13 * clamp((lt - at) / 0.2), 0, 7); ctx.fill(); stroke(ctx, ring(q[0], q[1], 40, 34), c, 6, seg(lt, at + 0.1, at + 0.7));
      tagBox(ctx, tx - 22, ty - 50, w + 44, 74, (lt - at - 0.3) / 0.25); write(ctx, it.t, tx, ty, 52, c, lt, at + 0.4); arrow(ctx, [tx + (it.dx < 0 ? w + 10 : -10), ty + (it.dy > 0 ? -50 : 20)], [q[0] + (it.dx < 0 ? -34 : 34), q[1] + (it.dy > 0 ? 34 : -34)], c, seg(lt, at + 0.6, at + 1.1)); } });
  ctx.restore();
};
// simple line-art doodles that draw themselves
function doodle(ctx, name, x, y, s, k, gt) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const L = (pts, c = INK, w = 7, a = 0, b = 1) => stroke(ctx, pts, c, w, seg(k, a, b));
  if (name.startsWith('figure')) { const mood = name.split('_')[1] || 'calm', bob = Math.sin(gt * 2.2) * 3; ctx.translate(0, bob);
    L(ring(0, -250, 62, 62, 0.02), INK, 8, 0, 0.3); L([[0, -188], [0, -40]], INK, 8, 0.25, 0.45); L([[0, -40], [-50, 70 - bob]], INK, 8, 0.4, 0.55); L([[0, -40], [50, 70 - bob]], INK, 8, 0.5, 0.65);
    if (mood === 'happy') { L([[0, -150], [-70, -210 + Math.sin(gt * 6) * 14]], INK, 8, 0.6, 0.75); L([[0, -150], [70, -210 - Math.sin(gt * 6) * 14]], INK, 8, 0.7, 0.85); } else { L([[0, -150], [-58, -80]], INK, 8, 0.6, 0.75); L([[0, -150], [58, -80]], INK, 8, 0.7, 0.85); }
    if (k > 0.85) { ctx.fillStyle = INK; for (const ex of [-22, 22]) { ctx.beginPath(); ctx.arc(ex, -262, 7, 0, 7); ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); if (mood === 'sad') ctx.arc(0, -212, 22, 1.15 * Math.PI, 1.85 * Math.PI); else if (mood === 'happy') ctx.arc(0, -240, 24, 0.15 * Math.PI, 0.85 * Math.PI); else { ctx.moveTo(-16, -226); ctx.lineTo(16, -226); } ctx.stroke(); } }
  else if (name === 'factory') { L([[-190, 70], [-190, -90], [-110, -150], [-110, -90], [-30, -150], [-30, -90], [50, -150], [50, 70], [-190, 70]], INK, 8, 0, 0.5); L([[90, 70], [90, -230], [150, -230], [150, 70], [50, 70]], INK, 8, 0.4, 0.7); L([[-150, 70], [-150, 0], [-100, 0], [-100, 70]], INK, 6, 0.6, 0.8); L([[-50, -20], [10, -20], [10, -60], [-50, -60], [-50, -20]], BLUE, 6, 0.7, 0.9);
    if (k >= 1) for (let i = 0; i < 3; i++) { const u = (gt * 0.35 + i / 3) % 1; ctx.globalAlpha = 1 - u; stroke(ctx, ring(120 + u * 60, -260 - u * 150, 22 + u * 26, 18 + u * 20, 0.1), '#888', 5, 1); ctx.globalAlpha = 1; } }
  else if (name === 'tower') { [[-170, -210, 100, 280], [-40, -300, 110, 370], [100, -160, 100, 230]].forEach(([bx, by, bw, bh], i) => { L([[bx, 70], [bx, by], [bx + bw, by], [bx + bw, 70], [bx, 70]], INK, 8, i * 0.2, i * 0.2 + 0.35); if (k > i * 0.2 + 0.35) for (let r = 0; r < Math.floor(bh / 50) - 1; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = (r * 3 + c + Math.floor(gt * 0.7 + i)) % 5 ? 'rgba(42,111,219,0.35)' : '#f2c14e'; ctx.fillRect(bx + 14 + c * (bw - 28) / 3, by + 22 + r * 50, (bw - 28) / 3 - 8, 26); } }); L([[-230, 72], [240, 72]], GREEN, 9, 0.85, 1); }
  ctx.restore();
}
SCENES.notes = (ctx, lt, shot, gt) => {
  board(ctx, gt); const p = shot.p, n = p.lines.length, gap = Math.min(104, 720 / n);
  write(ctx, p.title, 110, 150, 86, INK, lt, 0.25, { font: 'Permanent Marker' }); stroke(ctx, [[110, 176], [110 + textW(ctx, p.title, 86, 'Permanent Marker') * 0.5, 186], [110 + textW(ctx, p.title, 86, 'Permanent Marker'), 174]], RED, 8, seg(lt, 0.8, 1.3));
  const dk = seg(lt, 0.4, 2.4); doodle(ctx, p.doodle, 430, p.big ? 900 : 760, p.big ? 1.1 : 1.6, dk, gt);
  if (p.big) { const a = mk(shot, p.big.at) + 0.3, kk = backOut(seg(lt, a, a + 0.45)); if (kk > 0) { ctx.save(); ctx.translate(430, 380); ctx.scale(kk, kk); ctx.rotate(-0.04); ctx.font = '400 190px "Permanent Marker"'; ctx.textAlign = 'center'; ctx.fillStyle = RED; ctx.fillText(p.big.t, 0, 0); ctx.restore(); write(ctx, p.big.label, 430, 440, 46, INK, lt, a + 0.4, { align: 'center' }); } }
  ctx.save(); ctx.translate(1390, 600); ctx.rotate(0.01); ctx.shadowColor = 'rgba(40,40,60,0.28)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.fillStyle = '#fffdf2'; ctx.fillRect(-470, -390, 940, 790); ctx.restore(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(1390, 232, 14, 0, 7); ctx.fill();
  p.lines.forEach((l, i) => { const a = mk(shot, l.at) + 0.3 + (l.d || 0), y = 340 + i * gap + (720 - n * gap) / 2; write(ctx, l.t, 990, y, 60, col(l.c), lt, a); if (lt > a && !l.c) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(962, y - 18, 7, 0, 7); ctx.fill(); } });
};
SCENES.title = (ctx, lt, shot, gt) => {
  board(ctx, gt); const p = shot.p, w = textW(ctx, p.t, 150, 'Permanent Marker');
  stroke(ctx, ring(W / 2, 330, 92, 86, 0.03), RED, 10, seg(lt, 0.1, 0.6)); write(ctx, p.n, W / 2, 375, 130, RED, lt, 0.3, { font: 'Permanent Marker', align: 'center' });
  write(ctx, p.t, W / 2, 640, 150, INK, lt, 0.5, { font: 'Permanent Marker', align: 'center', dur: 0.6 }); stroke(ctx, [[W / 2 - w / 2, 690], [W / 2, 704], [W / 2 + w / 2, 688]], BLUE, 10, seg(lt, 1.0, 1.5));
};
SCENES.chart = (ctx, lt, shot, gt) => {
  board(ctx, gt); const p = shot.p, X0 = 200, X1 = 1060, Y0 = 900, Y1 = 280, ys = p.pts.map(q => q[1]), ymax = 90000;
  const X = v => lerp(X0, X1, (v - p.pts[0][0]) / (p.pts[p.pts.length - 1][0] - p.pts[0][0])), Y = v => lerp(Y0, Y1, v / ymax);
  write(ctx, p.title, 110, 150, 70, INK, lt, 0.25, { font: 'Permanent Marker' });
  stroke(ctx, [[X0, Y1 - 40], [X0, Y0], [X1 + 40, Y0]], INK, 7, seg(lt, 0.4, 1.2));
  for (const v of [20000, 40000, 60000, 80000]) { write(ctx, '$' + v / 1000 + 'k', X0 - 120, Y(v) + 14, 40, '#666', lt, 0.9); ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0, Y(v)); ctx.lineTo(X1, Y(v)); ctx.stroke(); }
  p.pts.forEach((q, i) => i % 2 === 0 && write(ctx, String(q[0]), X(q[0]) - 40, Y0 + 56, 40, '#666', lt, 1.0));
  const a = mk(shot, p.at) + 1.2, prog = seg(lt, a, a + p.dur) * (p.pts.length - 1), line = [];
  for (let i = 0; i <= Math.min(Math.floor(prog), p.pts.length - 1); i++) line.push([X(p.pts[i][0]), Y(ys[i])]);
  const i0 = Math.floor(prog); if (i0 < p.pts.length - 1) line.push([lerp(X(p.pts[i0][0]), X(p.pts[i0 + 1][0]), prog % 1), lerp(Y(ys[i0]), Y(ys[i0 + 1]), prog % 1)]);
  if (line.length > 1) { stroke(ctx, line, RED, 10, 1); const e = line[line.length - 1], cur = Math.round(lerp(ys[i0], ys[Math.min(i0 + 1, ys.length - 1)], i0 < p.pts.length - 1 ? prog % 1 : 0)); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(e[0], e[1], 14, 0, 7); ctx.fill(); write(ctx, '$' + cur.toLocaleString('en-US'), Math.min(e[0] - 60, X1 - 220), e[1] - 34, 56, RED, lt, a, { font: 'Permanent Marker', dur: 0.01 }); }
  ctx.save(); ctx.translate(1500, 590); ctx.rotate(0.01); ctx.shadowColor = 'rgba(40,40,60,0.28)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.fillStyle = '#fffdf2'; ctx.fillRect(-340, -380, 680, 770); ctx.restore();
  p.lines.forEach((l, i) => write(ctx, l.t, 1200, 310 + i * 100, 56, col(l.c), lt, mk(shot, l.at) + 0.3 + (l.d || 0)));
};

SCENES.vbig = (ctx, lt, shot, gt) => {
  board(ctx, gt); const p = shot.p; let y = p.y || H * 0.22;
  p.lines.forEach(l => { const at = mk(shot, l.at) + 0.3 + (l.d || 0), size = l.size || 110, font = l.font === 'h' ? 'Patrick Hand' : 'Permanent Marker', kk = backOut(seg(lt, at, at + 0.4));
    y += size * 1.0;
    if (kk > 0) { ctx.save(); ctx.translate(W / 2, y); ctx.scale(kk, kk); ctx.rotate(l.rot || 0); const w = textW(ctx, l.t, size, font); if (l.hl) { ctx.fillStyle = col(l.hl) === l.hl ? l.hl : col(l.hl); ctx.fillRect(-w / 2 - 26, -size * 0.82, w + 52, size * 1.12); }
      ctx.font = `400 ${size}px "${font}"`; ctx.textAlign = 'center'; ctx.fillStyle = l.hl ? '#fff' : col(l.c); ctx.fillText(l.t, 0, 0); ctx.restore(); }
    y += size * 0.38; });
  if (p.doodle) doodle(ctx, p.doodle, W / 2, H * 0.74, 1.5, seg(lt, 0.3, 2), gt);
};
function overlays(ctx, t) {
  if (TIMELINE.hook) { const size = W < H ? 62 : 54, lines = TIMELINE.hook.split('|'), wmax = Math.max(...lines.map(l => textW(ctx, l, size, 'Permanent Marker')));
    tagBox(ctx, W / 2 - wmax / 2 - 30, 150, wmax + 60, lines.length * size * 1.25 + 36, 1); lines.forEach((l, i) => write(ctx, l, W / 2, 150 + size * 1.05 + i * size * 1.25, size, INK, 9, 0, { font: 'Permanent Marker', align: 'center' })); }
  const c = (TIMELINE.caps || []).find(q => t >= q.a - 0.05 && t < q.b + 0.15); if (!c) return;
  const words = c.t.split(' '), chunks = []; for (let i = 0; i < words.length; i += 4) chunks.push(words.slice(i, i + 4).join(' ')); if (chunks.length > 1 && chunks[chunks.length - 1].split(' ').length === 1) { const last = chunks.pop(); chunks[chunks.length - 1] += ' ' + last; }
  const total = c.t.length; let acc = 0, cur = chunks[0]; const u = clamp((t - c.a) / (c.b - c.a)); for (const ch of chunks) { acc += ch.length + 1; cur = ch; if (u < acc / total) break; }
  let size = 76; while (textW(ctx, cur, size, 'Permanent Marker') > W - 150) size -= 4; const w = textW(ctx, cur, size, 'Permanent Marker'), y = H * 0.76; ctx.save(); ctx.fillStyle = 'rgba(28,28,30,0.92)'; rrect(ctx, W / 2 - w / 2 - 34, y - size * 0.92, w + 68, size * 1.35, 22); ctx.fill();
  ctx.font = `400 ${size}px "Permanent Marker"`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(cur, W / 2, y); ctx.restore();
}
function renderFrame(t) {
  const ctx = document.getElementById('c').getContext('2d');
  const shot = TIMELINE.shots.find(s => t >= s.start && t < s.start + s.dur) || TIMELINE.shots[TIMELINE.shots.length - 1], lt = t - shot.start;
  ctx.save(); SCENES[shot.scene](ctx, lt, shot, t); ctx.restore(); overlays(ctx, t);
  const f = Math.max(shot.start > 0 ? 1 - lt / 0.3 : 0, 1 - (shot.dur - lt) / 0.25, t > TIMELINE.duration - 0.8 ? (t - TIMELINE.duration + 0.8) / 0.8 : 0);
  if (f > 0) { ctx.fillStyle = `rgba(251,250,246,${clamp(f)})`; ctx.fillRect(0, 0, W, H); }
}
const DURATION = TIMELINE.duration, FPS = TIMELINE.fps;
