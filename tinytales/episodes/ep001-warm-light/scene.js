// Episode 001 "What a heart is for": Pixel the robot kitten shelters a shivering bird.
const DURATION = 17.5, FPS = 30, GROUND = 1380, VO = 0.3; // VO = narration start offset
const CAPS = [
  { a: 0.35, b: 1.95, lines: ["I'm a robot kitten."], hi: ['robot', 'kitten'] },
  { a: 2.38, b: 4.40, lines: ["I wasn't built", 'to feel the cold.'], hi: ['cold'] },
  { a: 4.87, b: 5.85, lines: ['But tonight...'], hi: ['tonight'] },
  { a: 6.02, b: 8.45, lines: ['a tiny bird was', 'shivering in the rain.'], hi: ['shivering'] },
  { a: 8.79, b: 10.35, lines: ['So I curled', 'around her,'], hi: ['curled'] },
  { a: 10.50, b: 11.80, lines: ['and turned my', 'little light'], hi: ['light'] },
  { a: 11.86, b: 13.05, lines: ['all the way up.'], hi: ['all', 'up'] },
  { a: 13.20, b: 15.80, lines: ['I think this is what', 'a heart is for.'], hi: ['heart'] },
];

function renderFrame(t) {
  const ctx = document.getElementById('c').getContext('2d');
  const cam = {
    x: key(t, [[0, 290], [4.6, 300], [5.6, 770], [8.4, 775], [9.7, 640], [13.0, 640], [14.2, 700]]),
    y: key(t, [[0, 1120], [4.6, 1140], [5.6, 1300], [8.4, 1300], [9.7, 1170], [13, 1170], [14.2, 1200], [17.5, 1190]]),
    z: key(t, [[0, 1.22], [4.6, 1.40], [5.6, 2.25], [8.4, 2.4], [9.7, 1.32], [13.0, 1.38], [14.2, 1.72], [17.5, 1.86]]),
  };
  const warm = key(t, [[10.5, 0], [11.8, 0.3], [12.15, 1]]);
  const hopP = seg(t, 8.7, 10.1);
  const kx = lerp(360, 640, ease(hopP));
  const hop = hopP > 0 && hopP < 1 ? Math.abs(Math.sin(hopP * Math.PI * 3)) : 0;
  const landing = hopP > 0 && hopP < 1 ? Math.max(0, 0.25 - hop) * 0.5 : 0;
  const blink = [1.25, 3.5, 7.2, 9.0, 11.2].reduce((b, bt) => Math.max(b, 1 - Math.abs(t - bt) / 0.09), 0);
  const breathe = Math.sin(t * 2.2) * 0.008;
  const bx = key(t, [[10.9, 800], [11.5, 772]]);
  const bhop = t > 10.9 && t < 11.5 ? Math.abs(Math.sin(seg(t, 10.9, 11.5) * Math.PI * 2)) * 16 : 0;

  drawNight(ctx, t, cam, GROUND, warm);
  withCamera(ctx, cam, () => {
    drawMushroom(ctx, 930, GROUND - 10, 1.25, warm);
    drawSplashes(ctx, t, GROUND, 1, warm > 0.5 ? { x: kx + 70, y: GROUND + 40, r: 430 * warm } : null);
    // Rain bouncing off the kitten's head in the cold opening
    if (warm < 0.9) for (let i = 0; i < 5; i++) {
      const p = ((t * 1.9 + i * 0.37) % 1), hx = kx - 110 + ((i * 53) % 220), hy = GROUND - 372 - hop * 60;
      if (p < 0.5) { ctx.strokeStyle = `rgba(210,232,255,${(1 - p * 2) * 0.7 * (1 - warm)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 4 + p * 26, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke(); }
    }
    if (warm > 0) glow(ctx, kx + 40, GROUND - 130, 620 * warm, '#ffb45e', 0.34 * warm);
    drawKitten(ctx, {
      x: kx, y: GROUND - hop * 60, s: 1, t, warm,
      squash: landing + breathe,
      lookX: key(t, [[0, 0], [5.4, 0], [6.0, 1], [13, 1], [13.6, 0.5]]),
      lookY: key(t, [[0, -0.9], [4.5, -0.9], [5.1, 0], [10.2, 0], [10.7, 0.8]]),
      blink, eye: t > 13.25 ? 'happy' : 'open',
      tailCurl: key(t, [[9.9, 0], [10.9, 1]]),
      tilt: key(t, [[6.0, 0], [6.6, 0.11], [8.6, 0.11], [9.0, 0], [13.2, 0], [13.9, 0.09]]),
      earDrop: key(t, [[6.0, 0], [6.6, 0.45], [8.6, 0.45], [9.0, 0]]),
    });
    drawBird(ctx, {
      x: bx, y: GROUND + 4 - bhop, s: 1, flip: true, t, warm,
      shiver: key(t, [[10.8, 1], [12.3, 0]]),
      eye: t > 12.5 ? 'closed' : 'open',
      lean: key(t, [[11.5, 0], [12.4, 0.16]]),
    });
    if (warm > 0) drawSparkles(ctx, t, kx + 60, GROUND - 170, 400, warm);
    if (t > 13.4) drawHearts(ctx, t, 13.4, kx + 90, GROUND - 360, 9);
    drawForegroundGrass(ctx, t, GROUND, warm);
  });
  const [dx, dy] = toScreen(cam, kx + 60, GROUND - 150);
  drawRain(ctx, t, 1, warm > 0.05 ? { x: dx, y: dy, r: 470 * cam.z * warm } : null);
  // Light burst when the heart light goes all the way up
  const flash = t > 12.0 ? Math.max(0, 1 - (t - 12.0) / 0.55) : 0;
  if (flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,220,160,${flash * 0.32})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  drawVignette(ctx, lerp(0.6, 0.42, warm));
  const fadeIn = 1 - seg(t, 0, 0.25);
  if (fadeIn > 0) { ctx.fillStyle = `rgba(4,6,18,${fadeIn * 0.6})`; ctx.fillRect(0, 0, W, H); }
  drawCaptions(ctx, t, CAPS);
}
