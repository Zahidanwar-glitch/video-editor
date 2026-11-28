// Tiny Tales animation engine: deterministic canvas drawing, one frame per call.
// Every function takes time in seconds so frames can be rendered in any order.
const W = window.TT_W || 1080, H = window.TT_H || 1920;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const backOut = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(c1, c2, t, a = 1) {
  const A = hex(c1), B = hex(c2);
  return `rgba(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))},${a})`;
}

// Interpolate keyframes [[time, value], ...] with easing between each pair.
function key(t, frames, fn = ease) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    if (t <= frames[i][0]) {
      const [t0, v0] = frames[i - 1], [t1, v1] = frames[i];
      return lerp(v0, v1, fn(seg(t, t0, t1)));
    }
  }
  return frames[frames.length - 1][1];
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}

function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const [R, G, B] = hex(color);
  g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
  g.addColorStop(0.4, `rgba(${R},${G},${B},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- Camera ----------
function withCamera(ctx, cam, fn) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  fn();
  ctx.restore();
}
function toScreen(cam, x, y) { return [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2]; }

// ---------- Night meadow background ----------
// warm: 0 cold night, 1 lit by the kitten's light. groundY is the world ground line.
function drawNight(ctx, t, cam, groundY, warm) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix('#070b24', '#1a1233', warm));
  sky.addColorStop(0.55, mix('#10224a', '#3a2450', warm));
  sky.addColorStop(1, mix('#1b3a5c', '#5a3550', warm));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Moon behind cloud, slow parallax
  const mx = 800 - cam.x * 0.05, my = 330 - (cam.y - 1100) * 0.05;
  glow(ctx, mx, my, 420, '#8fb4ff', 0.35);
  ctx.fillStyle = 'rgba(214,228,255,0.85)';
  ctx.beginPath(); ctx.arc(mx, my, 70, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,70,0.55)';
  for (const [dx, dy, r] of [[-60, 30, 90], [20, 55, 110], [110, 35, 80], [-150, 55, 70]]) {
    ctx.beginPath(); ctx.ellipse(mx + dx, my + dy, r * 1.6, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Far bokeh lights (a distant village), parallax 0.15
  const r = rng(11);
  for (let i = 0; i < 26; i++) {
    const bx = r() * 2200 - 500 - cam.x * 0.15, by = 820 + r() * 260 - (cam.y - 1100) * 0.12;
    const br = 14 + r() * 34, tw = 0.5 + 0.5 * Math.sin(t * (0.6 + r() * 1.5) + r() * 6);
    glow(ctx, bx, by, br * 2.2, r() > 0.5 ? '#ffcf8a' : '#9ad0ff', 0.10 + 0.10 * tw);
  }

  // Hills, parallax layers
  const hill = (par, base, amp, col, seed) => {
    const rr = rng(seed); const ph = rr() * 10;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) {
      const wx = x / cam.z + cam.x * par;
      const y = base + Math.sin(wx * 0.004 + ph) * amp + Math.sin(wx * 0.011 + ph * 2) * amp * 0.35;
      ctx.lineTo(x, y - (cam.y - 1100) * par * cam.z * 0.6);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  };
  hill(0.2, 1060, 60, mix('#0c1a3a', '#2a1c40', warm), 3);
  hill(0.4, 1150, 45, mix('#0a1630', '#261a38', warm), 5);

  withCamera(ctx, cam, () => {
    // Ground
    const g = ctx.createLinearGradient(0, groundY - 60, 0, groundY + 700);
    g.addColorStop(0, mix('#12314a', '#4a3a4a', warm));
    g.addColorStop(0.25, mix('#0d2438', '#33283a', warm));
    g.addColorStop(1, '#060d1c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-2000, groundY + 900); ctx.lineTo(-2000, groundY - 28);
    for (let x = -2000; x <= 3000; x += 40) ctx.lineTo(x, groundY - 30 + Math.sin(x * 0.006) * 10);
    ctx.lineTo(3000, groundY + 900); ctx.closePath(); ctx.fill();

    // Puddles
    for (const [px, py, pw] of [[150, 70, 150], [560, 120, 210], [980, 60, 130], [820, 190, 170]]) {
      ctx.fillStyle = mix('#2d5a86', '#8a5f5a', warm, 0.5);
      ctx.beginPath(); ctx.ellipse(px, groundY + py, pw, pw * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(190,220,255,0.12)';
      ctx.beginPath(); ctx.ellipse(px - pw * 0.2, groundY + py - 3, pw * 0.5, pw * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Grass tufts behind characters
    const gr = rng(21);
    for (let i = 0; i < 90; i++) {
      const gx = -400 + gr() * 1900, gy = groundY - 24 + gr() * 14, gh = 26 + gr() * 44;
      const sway = Math.sin(t * 1.6 + gx * 0.02) * 5;
      ctx.strokeStyle = mix('#1d4a5e', '#6a5a4a', warm, 0.9); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + sway * 0.4, gy - gh * 0.6, gx + sway + (gr() - 0.5) * 16, gy - gh); ctx.stroke();
    }
  });
}

function drawMushroom(ctx, x, y, s, warm) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = mix('#b9c6dd', '#f3e2cc', warm);
  rrect(ctx, -16, -90, 32, 95, 14); ctx.fill();
  const g = ctx.createLinearGradient(0, -170, 0, -80);
  g.addColorStop(0, mix('#7a4a8a', '#e0705a', warm)); g.addColorStop(1, mix('#4a2f66', '#a8483f', warm));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-95, -84); ctx.bezierCurveTo(-90, -190, 90, -190, 95, -84); ctx.quadraticCurveTo(0, -66, -95, -84); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [dx, dy, r] of [[-45, -120, 11], [10, -145, 14], [52, -112, 9], [-12, -104, 7]]) { ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Foreground grass in front of characters (drawn inside camera space).
function drawForegroundGrass(ctx, t, groundY, warm) {
  const gr = rng(77);
  for (let i = 0; i < 70; i++) {
    const gx = -400 + gr() * 1900, gy = groundY + 70 + gr() * 60, gh = 26 + gr() * 40;
    const sway = Math.sin(t * 1.9 + gx * 0.03) * 7;
    ctx.strokeStyle = mix('#0b2233', '#3a2c33', warm, 0.95); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + sway * 0.4, gy - gh * 0.6, gx + sway + (gr() - 0.5) * 20, gy - gh); ctx.stroke();
  }
}

// ---------- Rain (screen space) ----------
// dome: {x, y, r} in screen px; drops inside it fade out (the warm shelter).
function drawRain(ctx, t, amount, dome) {
  const r = rng(5);
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 230; i++) {
    const depth = r();                       // 0 far, 1 near
    const speed = 1500 + depth * 1500;
    const len = 26 + depth * 60;
    const x0 = r() * (W + 300) - 150, off = r() * (H + 400);
    const y = ((off + t * speed) % (H + 400)) - 200;
    const x = x0 - (y / H) * 110;
    let a = (0.10 + depth * 0.30) * amount;
    if (dome) {
      const d = Math.hypot(x - dome.x, y - dome.y);
      a *= clamp((d - dome.r * 0.8) / (dome.r * 0.35));
    }
    if (a <= 0.01) continue;
    ctx.strokeStyle = `rgba(190,220,255,${a})`; ctx.lineWidth = 1.5 + depth * 2.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.06, y + len); ctx.stroke();
  }
  ctx.restore();
}

// Ground splashes in world space.
function drawSplashes(ctx, t, groundY, amount, avoid) {
  const r = rng(9);
  for (let i = 0; i < 46; i++) {
    const x = -300 + r() * 1700, y = groundY + r() * 230 - 10, period = 0.7 + r() * 0.9, ph = r() * period;
    const p = ((t + ph) % period) / period;
    if (avoid && Math.hypot(x - avoid.x, (y - avoid.y) * 2) < avoid.r) continue;
    if (p > 0.45) continue;
    const k = p / 0.45;
    ctx.strokeStyle = `rgba(200,225,255,${(1 - k) * 0.45 * amount})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, 6 + k * 26, (6 + k * 26) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---------- Pixel the robot kitten ----------
// Origin is the ground contact point, the character is about 400 units tall at scale 1.
// o: {x, y, s, flip, lookX, lookY, blink, eye:'open'|'happy'|'sad', warm, tailCurl, squash, tilt, earDrop, t}
function drawKitten(ctx, o) {
  const warm = o.warm || 0, t = o.t || 0;
  const shell1 = mix('#eef3fb', '#fff6ea', warm), shell2 = mix('#8ea4c8', '#e6b98c', warm);
  const led = mix('#6fefff', '#ffc76a', warm), ledHex = warm > 0.5 ? '#ffc76a' : '#6fefff';
  const sq = o.squash || 0; // + squashed, - stretched
  ctx.save();
  ctx.translate(o.x, o.y); ctx.scale((o.flip ? -1 : 1) * o.s * (1 + sq * 0.5), o.s * (1 - sq));

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 6, 135, 22, 0, 0, Math.PI * 2); ctx.fill();

  // Tail: curls forward (toward +x and in front) as tailCurl goes 0 -> 1
  const c = o.tailCurl || 0, wag = Math.sin(t * 2.4) * 10 * (1 - c);
  const tail = () => {
    ctx.beginPath(); ctx.moveTo(60, -40);
    ctx.bezierCurveTo(lerp(170, 200, c), lerp(-30, 0, c), lerp(190 + wag, 250, c), lerp(-150, -10, c), lerp(150 + wag, 215, c), lerp(-200, -70, c));
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = shell2; ctx.lineWidth = 34; tail(); ctx.stroke();
  ctx.strokeStyle = shell1; ctx.lineWidth = 24; tail(); ctx.stroke();
  const tx = lerp(150 + wag, 215, c), ty = lerp(-200, -70, c);
  glow(ctx, tx, ty, 46, ledHex, 0.8); ctx.fillStyle = led; ctx.beginPath(); ctx.arc(tx, ty, 13, 0, Math.PI * 2); ctx.fill();

  // Hind feet
  for (const sx of [-1, 1]) {
    ctx.fillStyle = shell2; ctx.beginPath(); ctx.ellipse(sx * 82, -14, 44, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shell1; ctx.beginPath(); ctx.ellipse(sx * 82, -18, 40, 20, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Body
  let g = ctx.createLinearGradient(-90, -190, 90, 0);
  g.addColorStop(0, shell1); g.addColorStop(1, shell2);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -100, 92, 104, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,80,120,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -100, 62, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();

  // Heart light on the chest
  const pulse = 1 + Math.sin(t * (2 + warm * 3)) * 0.06 * (0.4 + warm);
  glow(ctx, 0, -108, lerp(60, 150, warm) * pulse, ledHex, lerp(0.45, 0.95, warm));
  ctx.fillStyle = 'rgba(20,30,60,0.55)'; ctx.beginPath(); ctx.arc(0, -108, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = led; heartPath(ctx, 0, -108, 24 * pulse); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-9, -116, 5, 3.5, -0.5, 0, Math.PI * 2); ctx.fill();

  // Front paws
  for (const sx of [-1, 1]) {
    ctx.fillStyle = shell2; ctx.beginPath(); ctx.ellipse(sx * 36, -10, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shell1; ctx.beginPath(); ctx.ellipse(sx * 36, -14, 27, 17, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Head group (tilts and bobs)
  ctx.save();
  ctx.translate(0, -200); ctx.rotate(o.tilt || 0); ctx.translate(0, 200);
  const hy = -258;

  // Ears
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * 88, hy - 70); ctx.rotate(sx * (0.12 + (o.earDrop || 0) * 0.7));
    ctx.fillStyle = shell2; ctx.beginPath(); ctx.moveTo(-42, 20); ctx.quadraticCurveTo(sx * 6, -108, sx * 14, -100); ctx.quadraticCurveTo(sx * 30, -90, 46, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shell1; ctx.beginPath(); ctx.moveTo(-36, 20); ctx.quadraticCurveTo(sx * 4, -96, sx * 12, -90); ctx.quadraticCurveTo(sx * 26, -80, 38, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mix('#ff9ec4', '#ffb08a', warm, 0.9); ctx.beginPath(); ctx.moveTo(-18, 14); ctx.quadraticCurveTo(sx * 6, -62, sx * 10, -58); ctx.quadraticCurveTo(sx * 18, -50, 22, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Antenna
  ctx.strokeStyle = shell2; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, hy - 100); ctx.quadraticCurveTo(6 + Math.sin(t * 3) * 4, hy - 130, 2 + Math.sin(t * 3) * 7, hy - 152); ctx.stroke();
  glow(ctx, 2 + Math.sin(t * 3) * 7, hy - 156, 34, ledHex, 0.8);
  ctx.fillStyle = led; ctx.beginPath(); ctx.arc(2 + Math.sin(t * 3) * 7, hy - 156, 10, 0, Math.PI * 2); ctx.fill();

  // Head shell
  g = ctx.createLinearGradient(-130, hy - 100, 130, hy + 100);
  g.addColorStop(0, shell1); g.addColorStop(1, shell2);
  ctx.fillStyle = g; rrect(ctx, -138, hy - 104, 276, 212, 92); ctx.fill();
  // Rim light from the moon
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-46, hy - 12, 84, 1.05 * Math.PI, 1.45 * Math.PI); ctx.stroke();

  // Visor
  g = ctx.createLinearGradient(0, hy - 70, 0, hy + 80);
  g.addColorStop(0, '#0b1533'); g.addColorStop(1, mix('#1b2c5c', '#4a2a3c', warm));
  ctx.fillStyle = g; rrect(ctx, -108, hy - 66, 216, 138, 60); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.ellipse(-40, hy - 44, 56, 12, -0.12, 0, Math.PI * 2); ctx.fill();

  // Eyes
  const lx = (o.lookX || 0) * 14, ly = (o.lookY || 0) * 10, blink = o.blink || 0;
  for (const sx of [-1, 1]) {
    const ex = sx * 50 + lx, ey = hy - 2 + ly;
    glow(ctx, ex, ey, 52, ledHex, 0.5);
    ctx.fillStyle = led; ctx.strokeStyle = led; ctx.lineWidth = 10; ctx.lineCap = 'round';
    if (o.eye === 'happy') {
      ctx.beginPath(); ctx.arc(ex, ey + 10, 22, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else {
      const ry = 30 * (1 - blink * 0.92);
      ctx.beginPath(); ctx.ellipse(ex, ey, 22, Math.max(3, ry), 0, 0, Math.PI * 2); ctx.fill();
      if (o.eye === 'sad') { // slanted lid
        ctx.fillStyle = '#0d1838'; ctx.beginPath(); ctx.moveTo(ex - 34, ey - 36); ctx.lineTo(ex + 34, ey - 36); ctx.lineTo(ex + sx * 34, ey - 22); ctx.lineTo(ex - sx * 34, ey - 4); ctx.closePath(); ctx.fill();
      }
      if (ry > 12) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ex - 7, ey - 10, 6.5, 0, Math.PI * 2); ctx.fill(); }
    }
    // cheek LED
    ctx.fillStyle = mix('#ff8fb8', '#ff9a7a', warm, 0.55 + warm * 0.25); ctx.beginPath(); ctx.ellipse(sx * 82 + lx * 0.4, hy + 36, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Mouth
  ctx.strokeStyle = led; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (o.eye === 'sad') { ctx.arc(lx * 0.6, hy + 50 + ly * 0.5, 9, 1.15 * Math.PI, 1.85 * Math.PI); }
  else { ctx.moveTo(-13 + lx * 0.6, hy + 36 + ly * 0.5); ctx.quadraticCurveTo(-6 + lx * 0.6, hy + 46 + ly * 0.5, lx * 0.6, hy + 37 + ly * 0.5); ctx.quadraticCurveTo(6 + lx * 0.6, hy + 46 + ly * 0.5, 13 + lx * 0.6, hy + 36 + ly * 0.5); }
  ctx.stroke();
  ctx.restore(); // head
  ctx.restore();
}

// ---------- Little bird ----------
// o: {x, y, s, flip, shiver, eye:'open'|'closed', warm, t, lean}
function drawBird(ctx, o) {
  const warm = o.warm || 0, t = o.t || 0;
  const jx = Math.sin(t * 46) * 2.6 * (o.shiver || 0), jy = Math.sin(t * 39 + 1) * 1.2 * (o.shiver || 0);
  ctx.save(); ctx.translate(o.x + jx, o.y + jy); ctx.scale((o.flip ? -1 : 1) * o.s, o.s); ctx.rotate(o.lean || 0);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 4, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
  // feet
  ctx.strokeStyle = '#e8963c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 13, -8); ctx.lineTo(sx * 13, 2); ctx.moveTo(sx * 13, 2); ctx.lineTo(sx * 13 - 9, 4); ctx.moveTo(sx * 13, 2); ctx.lineTo(sx * 13 + 9, 4); ctx.stroke(); }
  // tail feathers
  ctx.fillStyle = mix('#5d89c2', '#d88f6a', warm); ctx.beginPath(); ctx.moveTo(-34, -36); ctx.lineTo(-74, -52); ctx.lineTo(-66, -30); ctx.lineTo(-76, -20); ctx.lineTo(-36, -20); ctx.closePath(); ctx.fill();
  // body
  const puff = 1 + (o.shiver || 0) * 0.04;
  let g = ctx.createRadialGradient(-10, -62, 6, 0, -44, 56);
  g.addColorStop(0, mix('#cfe6ff', '#fff0d6', warm)); g.addColorStop(1, mix('#6f9bd4', '#f0a877', warm));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -44, 46 * puff, 44 * puff, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = mix('#eaf4ff', '#fff8ec', warm, 0.9); ctx.beginPath(); ctx.ellipse(8, -32, 28, 26, 0, 0, Math.PI * 2); ctx.fill();
  // wing
  ctx.fillStyle = mix('#5d89c2', '#d88f6a', warm); ctx.beginPath(); ctx.ellipse(-18, -40, 20, 26, -0.4, 0, Math.PI * 2); ctx.fill();
  // head tuft
  ctx.strokeStyle = mix('#6f9bd4', '#f0a877', warm); ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(2, -86); ctx.quadraticCurveTo(-4, -104, -14, -102); ctx.moveTo(6, -86); ctx.quadraticCurveTo(10, -104, 20, -100); ctx.stroke();
  // beak
  ctx.fillStyle = '#f5a742'; ctx.beginPath(); ctx.moveTo(40, -56); ctx.lineTo(62, -48); ctx.lineTo(40, -42); ctx.closePath(); ctx.fill();
  // eye
  if (o.eye === 'closed') {
    ctx.strokeStyle = '#1a2038'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(22, -56, 10, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  } else {
    ctx.fillStyle = '#131a33'; ctx.beginPath(); ctx.arc(22, -58, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(18, -62, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(26, -54, 2, 0, Math.PI * 2); ctx.fill();
    // worried brow
    ctx.strokeStyle = '#3a5a8a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, -78); ctx.lineTo(30, -72); ctx.stroke();
  }
  // cheek
  ctx.fillStyle = mix('#ff9ec4', '#ff9a7a', warm, 0.6); ctx.beginPath(); ctx.ellipse(30, -40, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- Effects ----------
function drawHearts(ctx, t, t0, x, y, n) {
  const r = rng(31);
  for (let i = 0; i < n; i++) {
    const delay = i * 0.42 + r() * 0.2, life = 2.4, p = (t - t0 - delay) / life;
    const dx = (r() - 0.5) * 170, sway = Math.sin((t + i) * 2.2) * 16, size = 13 + r() * 12;
    if (p < 0 || p > 1) continue;
    ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    ctx.fillStyle = '#ff8fa3'; heartPath(ctx, x + dx + sway, y - p * 300, size * (0.6 + p * 0.6)); ctx.fill(); ctx.restore();
  }
}

function drawSparkles(ctx, t, x, y, radius, amount) {
  const r = rng(47);
  for (let i = 0; i < 34; i++) {
    const ang = r() * Math.PI * 2 + t * (0.15 + r() * 0.25), rad = radius * (0.35 + r() * 0.7);
    const tw = 0.5 + 0.5 * Math.sin(t * (3 + r() * 4) + r() * 6), sz = 2 + r() * 4;
    const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad * 0.8 - 30;
    ctx.fillStyle = `rgba(255,236,190,${tw * amount * 0.9})`;
    ctx.beginPath(); ctx.arc(px, py, sz * tw, 0, Math.PI * 2); ctx.fill();
  }
}

function drawVignette(ctx, strength = 0.55) {
  const g = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.28, W / 2, H * 0.52, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,10,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------- Captions (screen space, inside the Shorts safe zone) ----------
// caps: [{a, b, lines:[...], hi:[words to colour]}]
function drawCaptions(ctx, t, caps, opts = {}) {
  const cap = caps.find(c => t >= c.a && t < c.b);
  if (!cap) return;
  const y0 = opts.y || 1430, size = opts.size || 82, color = opts.hi || '#ffd95e';
  const k = seg(t, cap.a, cap.a + 0.16), out = seg(t, cap.b - 0.08, cap.b);
  const sc = lerp(0.82, 1, backOut(k));
  ctx.save();
  ctx.globalAlpha = k * (1 - out);
  ctx.font = `700 ${size}px Fredoka, sans-serif`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  cap.lines.forEach((line, i) => {
    const words = line.split(' '), widths = words.map(w => ctx.measureText(w + ' ').width);
    const total = widths.reduce((a, b) => a + b, 0) - ctx.measureText(' ').width;
    const y = y0 + i * size * 1.16;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(sc, sc);
    let x = -total / 2;
    words.forEach((w, j) => {
      const clean = w.replace(/[^\w']/g, '').toLowerCase();
      ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(8,12,34,0.92)'; ctx.strokeText(w, x, 0);
      ctx.fillStyle = (cap.hi || []).includes(clean) ? color : '#ffffff'; ctx.fillText(w, x, 0);
      x += widths[j];
    });
    ctx.restore();
  });
  ctx.restore();
}
