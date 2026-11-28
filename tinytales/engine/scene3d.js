// Original 3D scenes (three.js, rendered in software) with a 2D overlay for type, grade and grain.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
const W = 1920, H = 1080, T = window.TIMELINE;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), seg = (t, a, b) => clamp((t - a) / (b - a));
const mk = (shot, i) => (i < shot.marks.length ? shot.marks[i] : 1e9);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const ov = document.getElementById('c').getContext('2d');

function baseScene() {
  const s = new THREE.Scene(); s.environment = env; s.background = new THREE.Color(0x04060a); s.fog = new THREE.Fog(0x04060a, 12, 34);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x0c0f15, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor); return s;
}
function spot(s, x, y, z, tx, ty, tz, color, intensity, angle = 0.5, shadow = true) {
  const l = new THREE.SpotLight(color, intensity, 60, angle, 0.6, 1.2); l.position.set(x, y, z); l.target.position.set(tx, ty, tz);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0005; l.shadow.radius = 6; }
  s.add(l, l.target); return l;
}
const barShape = new THREE.Shape(); barShape.moveTo(-0.5, 0); barShape.lineTo(0.5, 0); barShape.lineTo(0.37, 0.3); barShape.lineTo(-0.37, 0.3); barShape.closePath();
const barGeo = new THREE.ExtrudeGeometry(barShape, { depth: 1.9, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }); barGeo.translate(0, 0, -0.95);
const gold = new THREE.MeshStandardMaterial({ color: 0xffcc66, metalness: 1, roughness: 0.2, envMapIntensity: 4.2 });

// ---- Shot: a vault of gold ----
function buildVault() {
  const s = baseScene(), dummy = new THREE.Object3D(), list = [];
  for (let px = -4; px <= 4; px++) for (let pz = 0; pz < 5; pz++) for (let ly = 0; ly < 4; ly++) for (let i = 0; i < 4 - (ly > 2 ? 1 : 0); i++)
    list.push([px * 5.2 + (i - 1.5 + (ly > 2 ? 0.5 : 0)) * 1.06, ly * 0.345, -pz * 4.6, ((px * 7 + pz * 3 + ly + i) % 5 - 2) * 0.012]);
  const m = new THREE.InstancedMesh(barGeo, gold, list.length); m.castShadow = m.receiveShadow = true;
  list.forEach((b, i) => { dummy.position.set(b[0], b[1], b[2]); dummy.rotation.set(0, b[3], 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); s.add(m);
  spot(s, -2, 11, 5, 0, 0, -1, 0xffd9a0, 900, 0.62); spot(s, 12, 9, -8, 6, 0, -10, 0xffc27a, 500, 0.6, false); spot(s, -14, 9, -12, -9, 0, -12, 0x9fb8ff, 260, 0.6, false);
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
  return { s, cam, update(lt, shot) { const k = ease(clamp(lt / shot.dur)); cam.position.set(lerp(-7.5, -3.2, k), lerp(1.25, 2.3, k), lerp(8.5, 7.2, k)); cam.lookAt(lerp(-1.5, 0.5, k), 0.75, -2); }, labels() { return []; } };
}

function billTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 448; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 448); gr.addColorStop(0, '#9db88f'); gr.addColorStop(1, '#7c9c70'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 448);
  g.strokeStyle = '#2f5d3a'; g.lineWidth = 14; g.strokeRect(22, 22, 980, 404); g.lineWidth = 3; g.strokeRect(46, 46, 932, 356);
  for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(47,93,58,0.25)'; g.beginPath(); g.ellipse(512, 224, 60 + i * 7, 30 + i * 3.2, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#b9cfab'; g.beginPath(); g.ellipse(512, 224, 120, 150, 0, 0, 7); g.fill(); g.strokeStyle = '#2f5d3a'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#244a2e'; g.font = '900 150px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 512, 232);
  g.font = '900 96px Georgia'; for (const [x, y] of [[130, 110], [894, 110], [130, 338], [894, 338]]) g.fillText('100', x, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function edgeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#a9b99d'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(60,90,60,${0.12 + (y % 9) * 0.03})`; g.fillRect(0, y, 64, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ---- Shot: 44 currencies pegged to the dollar, the dollar pegged to gold ----
function buildPeg() {
  const s = baseScene(); s.fog = new THREE.Fog(0x04060a, 16, 40);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.9, 64), new THREE.MeshStandardMaterial({ color: 0x1a1f2a, roughness: 0.35, metalness: 0.8 })); plinth.position.set(0, 0.45, -3); plinth.castShadow = plinth.receiveShadow = true; s.add(plinth);
  const bar = new THREE.Mesh(barGeo, gold); bar.position.set(0, 0.9, -3); bar.rotation.y = Math.PI / 2 + 0.25; bar.scale.setScalar(1.25); bar.castShadow = true; s.add(bar);
  const top = new THREE.MeshStandardMaterial({ map: billTexture(), roughness: 0.85 }), side = new THREE.MeshStandardMaterial({ map: edgeTexture(), roughness: 0.9 });
  const bundle = new THREE.Group();
  for (const [x, z, r] of [[-1.25, 0, 0.04], [1.25, 0, -0.05], [0, 0.1, 0.02]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 1.0), [side, side, top, top, side, side]); b.position.set(x, 0.21 + (x === 0 ? 0.42 : 0), z + 1.2); b.rotation.y = r; b.castShadow = b.receiveShadow = true; bundle.add(b);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 1.02), new THREE.MeshStandardMaterial({ color: 0xb9ae93, roughness: 0.8 })); band.position.copy(b.position); band.rotation.y = r; bundle.add(band); }
  s.add(bundle);
  const steel = new THREE.MeshStandardMaterial({ color: 0xdfe6f0, metalness: 1, roughness: 0.22, envMapIntensity: 2 }), tokGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.11, 40), toks = [], lines = [];
  const lineMat = () => new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, fog: false });
  for (let i = 0; i < 44; i++) { const row = i % 2, a = lerp(0.12, Math.PI - 0.12, (Math.floor(i / 2) + row * 0.5) / 21.5), R = 6.6 + row * 0.95, p = new THREE.Vector3(Math.cos(a) * R, 0.055, 1.2 + Math.sin(a) * R * 0.78);
    const t = new THREE.Mesh(tokGeo, steel); t.position.copy(p); t.castShadow = t.receiveShadow = true; s.add(t); toks.push(t);
    const tgt = new THREE.Vector3(Math.cos(a) * 1.6, 0.3, 1.2 + Math.sin(a) * 0.7), d = tgt.clone().sub(p), ln = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), lineMat());
    ln.position.copy(p).addScaledVector(d, 0.5).setY(0.16); ln.scale.y = d.length(); ln.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().setY(0).normalize()); s.add(ln); lines.push(ln); }
  const gA = new THREE.Vector3(0, 1.0, 0.7), gB = new THREE.Vector3(0, 1.25, -2.2), gd = gB.clone().sub(gA);
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), new THREE.MeshBasicMaterial({ color: 0xffc34d, transparent: true, opacity: 0, fog: false }));
  gl.position.copy(gA).addScaledVector(gd, 0.5); gl.scale.y = gd.length(); gl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), gd.clone().normalize()); s.add(gl);
  const key = spot(s, -5, 12, 9, 0, 0, 1.5, 0xfff1dc, 330, 0.7), goldSpot = spot(s, 2, 9, -1, 0, 1, -3, 0xffc878, 700, 0.3, false); spot(s, 10, 6, 6, 0, 0, 2, 0x86a8ff, 220, 0.8, false);
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 100);
  return { s, cam, update(lt, shot, gt) {
      const k = ease(clamp(lt / shot.dur)), a = lerp(-0.32, 0.22, k); cam.position.set(Math.sin(a) * 16.5, lerp(7.6, 6.2, k), 2 + Math.cos(a) * 15.5); cam.lookAt(0, 0.5, 0.9);
      const t0 = mk(shot, 0) + 3.0; lines.forEach((l, i) => { l.material.opacity = 0.75 * seg(lt, t0 + i * 0.045, t0 + i * 0.045 + 0.5); });
      const t1 = mk(shot, 1) + 0.6, t2 = mk(shot, 2) + 1.6, cut = seg(lt, t2, t2 + 1.2);
      gl.material.opacity = seg(lt, t1, t1 + 0.7) * (1 - cut) * (cut > 0 && cut < 1 ? 0.5 + 0.5 * Math.sin(gt * 40) : 1); gl.material.color.set(cut > 0 ? 0xff5a4a : 0xffc34d);
      goldSpot.intensity = 700 * (0.25 + 0.75 * seg(lt, t1 - 0.4, t1 + 0.6)) * (1 - 0.8 * cut); bar.rotation.y = Math.PI / 2 + 0.25 + gt * 0.05;
    }, labels(lt, shot) { const t1 = mk(shot, 1) + 0.6, t2 = mk(shot, 2) + 1.6; return [
      { t: '44 currencies', p: new THREE.Vector3(-6.3, 0.3, 4.6), a: seg(lt, mk(shot, 0) + 3.2, mk(shot, 0) + 4), dx: -40, dy: 70 },
      { t: 'US dollar', p: new THREE.Vector3(2.6, 0.9, 1.2), a: seg(lt, mk(shot, 0) + 3.6, mk(shot, 0) + 4.4), dx: 30, dy: 0 },
      { t: lt > t2 + 0.6 ? 'Gold link cut, 1971' : 'Gold  ·  $35 an ounce', p: new THREE.Vector3(1.7, 1.5, -3), a: seg(lt, t1, t1 + 0.8), dx: 30, dy: -10, c: lt > t2 + 0.6 ? '#ff7a6a' : '#f2b441' }]; } };
}
const BUILD = { vault: buildVault, peg: buildPeg }, built = {};

let GRAIN;
function overlay(lt, shot, gt, sc) {
  ov.clearRect(0, 0, W, H);
  let g = ov.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(3,5,9,0)'); g.addColorStop(1, 'rgba(3,5,9,0.85)'); ov.fillStyle = g; ov.fillRect(0, 0, W, H);
  g = ov.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); ov.fillStyle = g; ov.fillRect(0, 0, W, H);
  const txt = (s, x, y, font, color, a, sp = 0) => { if (a <= 0) return; ov.save(); ov.globalAlpha = clamp(a); ov.font = font; ov.letterSpacing = sp + 'px'; ov.shadowColor = 'rgba(0,0,0,0.8)'; ov.shadowBlur = 22; ov.fillStyle = color; ov.fillText(s, x, y); ov.restore(); };
  const p = shot.p, X = 130, a0 = 0.6;
  if (p.kicker) { ov.fillStyle = '#e0a84a'; ov.globalAlpha = clamp((lt - a0) / 0.5); ov.fillRect(X, p.head ? 772 : 962, 84 * ease(seg(lt, a0, a0 + 0.8)), 5); ov.globalAlpha = 1; txt(p.kicker, X, p.head ? 750 : 940, '600 28px Inter', '#e0a84a', (lt - a0) / 0.5, 5); }
  (p.head || []).forEach((l, i) => { const st = i === 0 ? a0 + 0.6 : mk(shot, 1) + 0.3, a = (lt - st) / 0.7; txt(l, X, 870 + i * 92 + (1 - ease(clamp(a))) * 16, '700 74px "Playfair Display"', '#f4f1ea', a); });
  sc.labels(lt, shot).forEach(L => { if (L.a <= 0) return; const v = L.p.clone().project(sc.cam), x = (v.x + 1) / 2 * W + L.dx, y = (1 - v.y) / 2 * H + L.dy; txt(L.t, x, y, '600 34px Inter', L.c || '#e8edf5', L.a, 1); });
  if (GRAIN) { ov.globalCompositeOperation = 'overlay'; ov.globalAlpha = 0.1; const ox = -((gt * 7919) % 512), oy = -((gt * 3571) % 512); for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) ov.drawImage(GRAIN, x, y); ov.globalCompositeOperation = 'source-over'; ov.globalAlpha = 1; }
  const f = Math.max(1 - lt / 0.6, 1 - (shot.dur - lt) / 0.35, gt > T.duration - 1 ? gt - T.duration + 1 : 0); if (f > 0) { ov.fillStyle = `rgba(0,0,0,${clamp(f)})`; ov.fillRect(0, 0, W, H); }
}
window.renderFrame = t => {
  const shot = T.shots.find(s => t >= s.start && t < s.start + s.dur) || T.shots[T.shots.length - 1], lt = t - shot.start;
  const sc = built[shot.scene] || (built[shot.scene] = BUILD[shot.scene]());
  sc.update(lt, shot, t); renderer.render(sc.s, sc.cam); overlay(lt, shot, t, sc);
};
window.DURATION = T.duration; window.FPS = T.fps;
window.READY = (async () => { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 512; const g = GRAIN.getContext('2d'), d = g.createImageData(512, 512); let s = 7;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = (s >> 8) & 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); })();
