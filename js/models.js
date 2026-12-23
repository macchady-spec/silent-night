// Procedural models + canvas textures for the Silent Night prototype.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const rand = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------ textures
export function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}

export const TEX = {};
export function buildTextures() {
  TEX.wood = canvasTex(1024, 1024, (g, w, h) => {
    const rows = 12, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r * 397) % w;
      for (let s = -1; s < 3; s++) {
        const x0 = s * 420 + off * 0.5;
        const l = 26 + Math.random() * 12, hue = 24 + Math.random() * 8;
        g.fillStyle = `hsl(${hue},48%,${l}%)`; g.fillRect(x0, r * rh, 420, rh);
        for (let k = 0; k < 18; k++) {
          g.strokeStyle = `hsla(${hue},40%,${l - 8 - Math.random() * 8}%,0.35)`; g.lineWidth = 1 + Math.random() * 2;
          g.beginPath(); const y = r * rh + Math.random() * rh; g.moveTo(x0, y);
          for (let x = 0; x < 420; x += 30) g.lineTo(x0 + x, y + Math.sin(x * 0.03 + k) * 3);
          g.stroke();
        }
        g.fillStyle = 'rgba(10,5,2,0.8)'; g.fillRect(x0, r * rh, 3, rh);
      }
      g.fillStyle = 'rgba(10,5,2,0.85)'; g.fillRect(0, r * rh, w, 3);
    }
  }, [4, 4]);
  TEX.wall = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#23382c'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 28, h); }
    g.fillStyle = 'rgba(214,176,92,0.35)';
    for (let y = 32; y < h; y += 64) for (let x = 46; x < w; x += 64) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore();
    }
  }, [6, 2]);
  TEX.brick = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3b2b24'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 96;
    for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) {
      const ox = (y / bh) % 2 ? bw / 2 : 0;
      g.fillStyle = `hsl(${8 + Math.random() * 10},${45 + Math.random() * 15}%,${24 + Math.random() * 12}%)`;
      g.fillRect(x + ox + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + ox + 3, y + bh - 9, bw - 6, 6);
    }
  }, [2, 2]);
  TEX.rug = canvasTex(1024, 768, (g, w, h) => {
    g.fillStyle = '#5a0f14'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a25a'; g.lineWidth = 14; g.strokeRect(40, 40, w - 80, h - 80);
    g.strokeStyle = '#1d3b5a'; g.lineWidth = 30; g.strokeRect(80, 80, w - 160, h - 160);
    g.strokeStyle = '#c9a25a'; g.lineWidth = 6; g.strokeRect(110, 110, w - 220, h - 220);
    g.fillStyle = '#1d3b5a';
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(w / 2, h / 2, 60 + i * 26, 40 + i * 18, 0, 0, Math.PI * 2); g.strokeStyle = i % 2 ? '#c9a25a' : '#7a1a20'; g.lineWidth = 8; g.stroke(); }
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 30; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    g.putImageData(img, 0, 0);
  });
  TEX.snow = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#dfe8f5'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '160,180,215' : '255,255,255'},${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [60, 60]);
  TEX.cane = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d0101e';
    for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + 64, h); g.lineTo(i * 32 + 64, h); g.fill(); }
  }, [6, 1]);
  TEX.glow = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.6)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  TEX.moon = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.38, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.28, r = Math.random() * w * 0.3;
      g.fillStyle = `rgba(150,150,140,${0.1 + Math.random() * 0.2})`;
      g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 8 + Math.random() * 40, 0, 6.28); g.fill();
    }
  });
  TEX.cloud = canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 40; i++) {
      const x = w / 2 + (Math.random() - 0.5) * w * 0.5, y = h / 2 + (Math.random() - 0.5) * h * 0.35, r = 30 + Math.random() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
  TEX.wicker = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6b4a24'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      g.fillStyle = ((x + y) / 16) % 2 ? '#8a6232' : '#5a3d1c'; g.fillRect(x + 1, y + 1, 14, 14);
    }
  }, [3, 2]);
  TEX.water = waterNormal();
  TEX.letter = canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a3a8a'; g.font = 'bold 44px Georgia'; g.fillText('Dear Santa,', 40, 90);
    g.font = '34px Georgia';
    ['I want a TELESCOPE', 'so I can see your', 'sleigh! Blue paper', 'please :)', '', '— Maya, age 7'].forEach((l, i) => g.fillText(l, 40, 170 + i * 60));
    g.fillStyle = '#d0101e'; g.beginPath(); g.arc(420, 560, 34, 0, 6.28); g.fill();
  });
}

function waterNormal() {
  const N = 256, hgt = new Float32Array(N * N);
  for (let o = 0; o < 5; o++) {
    const f = 2 ** o * 2, a = 1 / (o + 1);
    const ph = Array.from({ length: 6 }, () => [rand(0, 6.28), rand(-1, 1), rand(-1, 1)]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0; for (const [p, dx, dy] of ph) v += Math.sin((x * dx + y * dy) / N * Math.PI * 2 * f + p);
      hgt[y * N + x] += v * a;
    }
  }
  return canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const hx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N];
      const hy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
      const v = new THREE.Vector3(-hx * 0.5, -hy * 0.5, 1).normalize(), i = (y * N + x) * 4;
      img.data[i] = (v.x * 0.5 + 0.5) * 255; img.data[i + 1] = (v.y * 0.5 + 0.5) * 255; img.data[i + 2] = (v.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, [40, 40], false);
}

// ------------------------------------------------------------------ materials
export const M = {};
export function buildMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M.red = new THREE.MeshPhysicalMaterial({ color: 0x8a0710, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 });
  M.gold = std({ color: 0xffc25a, metalness: 1, roughness: 0.25 });
  M.velvet = new THREE.MeshPhysicalMaterial({ color: 0x9a0a14, roughness: 0.75, sheen: 1, sheenColor: new THREE.Color(0xff5050), sheenRoughness: 0.4 });
  M.fur = new THREE.MeshPhysicalMaterial({ color: 0xf2eee6, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
  M.skin = std({ color: 0xf0b49a, roughness: 0.55 });
  M.black = std({ color: 0x141010, roughness: 0.4 });
  M.boot = std({ color: 0x1a1410, roughness: 0.35, metalness: 0.1 });
  M.sack = std({ color: 0x6b4a2a, roughness: 0.95 });
  M.deer = std({ color: 0x6b4426, roughness: 0.85 });
  M.deerLight = std({ color: 0xcdb69a, roughness: 0.9 });
  M.antler = std({ color: 0x9b8160, roughness: 0.7 });
  M.harness = new THREE.MeshPhysicalMaterial({ color: 0x7a0a12, roughness: 0.4, clearcoat: 0.6 });
  M.emWarm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.75, 0.4).multiplyScalar(3), toneMapped: false });
  M.emRed = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.08, 0.05).multiplyScalar(5), toneMapped: false });
  M.krFur = std({ color: 0x3a6a2a, roughness: 1 });
  M.krFur2 = std({ color: 0x4e8236, roughness: 1 });
  M.horn = std({ color: 0x5a4a3a, roughness: 0.5 });
  M.krEye = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.9, 1).multiplyScalar(4), toneMapped: false });
  M.brass = std({ color: 0xb8893a, metalness: 1, roughness: 0.35 });
  M.iron = std({ color: 0x3a3a3e, metalness: 0.9, roughness: 0.5 });
  M.dog = new THREE.MeshPhysicalMaterial({ color: 0xc98a3c, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xffd28a) });
  M.wicker = std({ map: TEX.wicker, roughness: 0.9 });
  M.leather = new THREE.MeshPhysicalMaterial({ color: 0x120c0a, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3 });
  M.eyeWhite = std({ color: 0xf4f0ea, roughness: 0.25 });
  M.pupil = std({ color: 0x1a120c, roughness: 0.2 });
  M.glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  M.cheek = std({ color: 0xf09080, roughness: 0.55 });
  M.nose = std({ color: 0xec8a78, roughness: 0.4 });
  M.rope = std({ color: 0xb89a6a, roughness: 0.9 });
  M.hoof = std({ color: 0x1a1412, roughness: 0.3 });
  M.claw = std({ color: 0x2a2420, roughness: 0.3 });
  M.krSkin = std({ color: 0x2e4a24, roughness: 0.6 });
  M.hornDark = std({ color: 0x3a2e24, roughness: 0.6 });
  M.strap = std({ color: 0x3a2a1a, roughness: 0.6 });
  M.tongue = new THREE.MeshPhysicalMaterial({ color: 0xc04a5a, roughness: 0.25, clearcoat: 0.6 });
  M.slipper = new THREE.MeshPhysicalMaterial({ color: 0xd8c8b8, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
  M.collar = std({ color: 0xb01020, roughness: 0.5 });
}

// ------------------------------------------------------------------ helpers
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function limb(parent, from, to, r, mat) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  const m = mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, d.length() - r), 4, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(m); return m;
}
export function tube(parent, pts, r, mat, seg = 48) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(c, seg, r, 8), mat, 0, 0, 0, parent);
}
// tapered horn along a curve: chain of shrinking cylinders
function horn(parent, pts, r0, mat) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = c.getPoint(i / n), b = c.getPoint((i + 1) / n), d = b.clone().sub(a);
    const ra = r0 * (1 - i / n) + 0.01, rb = r0 * (1 - (i + 1) / n) + 0.008;
    const m = mesh(new THREE.CylinderGeometry(rb, ra, d.length() * 1.05, 10), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    parent.add(m);
  }
}

export function present(w, h, d, color, ribbon = 0xe8c060) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5 });
  const rm = new THREE.MeshStandardMaterial({ color: ribbon, metalness: 0.6, roughness: 0.3 });
  mesh(new RoundedBoxGeometry(w, h, d, 2, 0.015), mat, 0, h / 2, 0, g);
  mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, d * 0.14), rm, 0, h / 2, 0, g);
  mesh(new THREE.BoxGeometry(w * 0.14, h * 1.02, d * 1.02), rm, 0, h / 2, 0, g);
  for (const s of [-1, 1]) {
    const b = mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.16, Math.min(w, d) * 0.04, 8, 16), rm, s * w * 0.1, h + 0.02, 0, g);
    b.rotation.set(0, s * 0.6, s * 0.4);
  }
  return g;
}

export function candyCane(scale = 1) {
  const g = new THREE.Group();
  const pts = [[0, -1, 0], [0, 0.4, 0], [0.05, 0.75, 0], [0.3, 0.95, 0], [0.55, 0.8, 0], [0.6, 0.55, 0]];
  const t = tube(g, pts, 0.11, new THREE.MeshPhysicalMaterial({ map: TEX.cane, roughness: 0.2, clearcoat: 1 }), 64);
  t.castShadow = false;
  g.scale.setScalar(scale);
  return g;
}

// ------------------------------------------------------------------ character helpers
function lathe(parent, pts, mat, seg = 40) {
  return mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat, 0, 0, 0, parent);
}
export function eye(parent, x, y, z, r = 0.03) {
  const e = new THREE.Group(); e.position.set(x, y, z); parent.add(e);
  mesh(new THREE.SphereGeometry(r, 16, 12), M.eyeWhite, 0, 0, 0, e);
  mesh(new THREE.SphereGeometry(r * 0.6, 12, 10), M.pupil, 0, 0, r * 0.52, e);
  const gl = mesh(new THREE.SphereGeometry(r * 0.18, 6, 4), M.glint, r * 0.22, r * 0.28, r * 0.98, e); gl.castShadow = false;
  return e;
}
const matCache = {};
function pjMat(color) {
  const key = 'pj' + color;
  if (!matCache[key]) {
    const c = new THREE.Color(color), light = c.clone().lerp(new THREE.Color(0xffffff), 0.3);
    const t = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#' + c.getHexString(); g.fillRect(0, 0, w, h);
      g.fillStyle = '#' + light.getHexString(); for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h);
      g.fillStyle = 'rgba(255,255,255,0.55)'; for (let y = 8; y < h; y += 16) for (let x = 3; x < w; x += 16) { g.beginPath(); g.arc(x + 8, y, 2, 0, 7); g.fill(); }
    }, [3, 3]);
    matCache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  }
  return matCache[key];
}
function plainMat(color, o = {}) {
  const key = 'p' + color + JSON.stringify(o);
  if (!matCache[key]) matCache[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  return matCache[key];
}
function softMat(color) {
  const key = 's' + color;
  if (!matCache[key]) matCache[key] = new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5), sheenRoughness: 0.5 });
  return matCache[key];
}

// ------------------------------------------------------------------ Santa
export function makeSanta({ seated = false, sack = true } = {}) {
  const g = new THREE.Group(), rig = {};
  const hip = seated ? 0.55 : 0.92;
  rig.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.19 * s, hip, 0); g.add(leg);
    if (seated) {
      limb(leg, [0, 0, 0], [0, -0.02, 0.5], 0.16, M.velvet);
      limb(leg, [0, -0.02, 0.5], [0, -0.42, 0.56], 0.135, M.leather);
      const c = mesh(new THREE.TorusGeometry(0.145, 0.05, 8, 20), M.fur, 0, -0.12, 0.54, leg); c.rotation.x = Math.PI / 2;
      mesh(new RoundedBoxGeometry(0.24, 0.13, 0.36, 3, 0.05), M.leather, 0, -0.47, 0.64, leg);
    } else {
      limb(leg, [0, 0, 0], [0, -0.44, 0.02], 0.16, M.velvet);
      limb(leg, [0, -0.44, 0.02], [0, -0.8, 0], 0.135, M.leather);
      const c = mesh(new THREE.TorusGeometry(0.145, 0.05, 8, 20), M.fur, 0, -0.46, 0.02, leg); c.rotation.x = Math.PI / 2;
      mesh(new RoundedBoxGeometry(0.25, 0.14, 0.42, 3, 0.06), M.leather, 0, -0.86, 0.08, leg);
    }
    rig.legs.push(leg);
  }
  const torso = new THREE.Group(); torso.position.y = hip; g.add(torso); rig.torso = torso;
  lathe(torso, [[0.001, -0.3], [0.48, -0.3], [0.55, -0.12], [0.6, 0.2], [0.62, 0.42], [0.57, 0.7], [0.46, 0.9], [0.24, 1.02], [0.12, 1.06], [0.001, 1.07]], M.velvet).scale.z = 0.86;
  const hem = mesh(new THREE.TorusGeometry(0.49, 0.075, 10, 40), M.fur, 0, -0.27, 0, torso); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.86;
  tube(torso, [[0, -0.26, 0.42], [0, 0.0, 0.49], [0, 0.14, 0.51]], 0.065, M.fur, 12);
  tube(torso, [[0, 0.3, 0.53], [0, 0.6, 0.5], [0, 0.85, 0.41], [0, 1.0, 0.23]], 0.065, M.fur, 16);
  const belt = mesh(new THREE.TorusGeometry(0.61, 0.055, 10, 48), M.leather, 0, 0.22, 0, torso); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.86;
  mesh(new RoundedBoxGeometry(0.22, 0.17, 0.04, 2, 0.015), M.gold, 0, 0.22, 0.575, torso);
  mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), M.leather, 0, 0.22, 0.58, torso);
  rig.arms = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.16, 16, 12), M.velvet, 0.5 * s, hip + 0.82, 0, g);
    const arm = new THREE.Group(); arm.position.set(0.55 * s, hip + 0.82, 0); g.add(arm);
    limb(arm, [0, 0, 0], [0.2 * s, -0.33, 0.05], 0.125, M.velvet);
    limb(arm, [0.2 * s, -0.33, 0.05], [0.24 * s, -0.6, 0.15], 0.115, M.velvet);
    const cuff = mesh(new THREE.TorusGeometry(0.11, 0.05, 8, 20), M.fur, 0.24 * s, -0.6, 0.15, arm); cuff.rotation.x = Math.PI / 2 - 0.3;
    const mit = mesh(new THREE.SphereGeometry(0.1, 16, 12), M.leather, 0.245 * s, -0.71, 0.17, arm); mit.scale.set(0.9, 1.1, 0.8);
    mesh(new THREE.SphereGeometry(0.04, 10, 8), M.leather, 0.185 * s, -0.68, 0.23, arm);
    rig.arms.push(arm);
  }
  const head = new THREE.Group(); head.position.set(0, hip + 1.24, 0.03); g.add(head); rig.head = head;
  mesh(new THREE.SphereGeometry(0.2, 32, 24), M.skin, 0, 0, 0, head).scale.set(1, 1.05, 0.95);
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.055, 14, 10), M.cheek, 0.1 * s, -0.035, 0.15, head);
    eye(head, 0.072 * s, 0.05, 0.165, 0.028);
    const br = mesh(new THREE.CapsuleGeometry(0.022, 0.07, 4, 8), M.fur, 0.075 * s, 0.115, 0.17, head); br.rotation.z = Math.PI / 2 + 0.25 * s;
    mesh(new THREE.TorusGeometry(0.045, 0.006, 6, 24), M.gold, 0.072 * s, 0.05, 0.195, head);
    mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), M.gold, 0.118 * s, 0.055, 0.14, head).rotation.x = Math.PI / 2;
    tube(head, [[0.01 * s, -0.045, 0.205], [0.07 * s, -0.06, 0.2], [0.13 * s, -0.04, 0.17], [0.17 * s, 0.0, 0.12]], 0.032, M.fur, 12);
    mesh(new THREE.SphereGeometry(0.075, 12, 10), M.fur, 0.18 * s, 0.0, -0.03, head);
  }
  mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 6), M.gold, 0, 0.055, 0.2, head).rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.048, 14, 10), M.nose, 0, 0.0, 0.205, head);
  for (let i = 0; i < 30; i++) {
    const y = rand(-0.46, -0.06), k = (y + 0.06) / -0.4, rr = 0.2 * (1 - k * 0.6), a = rand(-1.6, 1.6);
    mesh(new THREE.SphereGeometry(0.085 * (1 - k * 0.35), 12, 10), M.fur, Math.sin(a) * rr, y, Math.cos(a) * rr * 0.8 + 0.05, head);
  }
  mesh(new THREE.SphereGeometry(0.19, 16, 12), M.fur, 0, -0.02, -0.08, head).scale.set(1.08, 0.85, 0.85);
  const band = mesh(new THREE.TorusGeometry(0.195, 0.065, 10, 32), M.fur, 0, 0.14, -0.01, head); band.rotation.x = Math.PI / 2 - 0.15;
  horn(head, [[0, 0.15, -0.01], [0, 0.35, -0.05], [0.03, 0.52, -0.13], [0.13, 0.58, -0.24], [0.22, 0.5, -0.32]], 0.2, M.velvet);
  mesh(new THREE.SphereGeometry(0.075, 14, 10), M.fur, 0.23, 0.47, -0.34, head);
  if (sack) {
    const sk = new THREE.Group(); sk.position.set(0, hip + 0.05, -0.8); sk.rotation.x = -0.25; g.add(sk);
    lathe(sk, [[0.001, 0], [0.3, 0.04], [0.43, 0.28], [0.42, 0.55], [0.28, 0.78], [0.1, 0.9], [0.13, 1.0], [0.001, 1.02]], M.sack, 24);
    mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 16), M.rope, 0, 0.9, 0, sk).rotation.x = Math.PI / 2;
    rig.sack = sk;
  }
  g.userData.rig = rig;
  return g;
}

// ------------------------------------------------------------------ Krampus
export function makeKrampus() {
  // A shaggy green goblin: patched red knit vest, striped scarf, belt of bells, wrapped boots, walking stick, sack of loot.
  const g = new THREE.Group(), rig = {}, hip = 0.92;
  const skin = plainMat(0x6f9a3a, { roughness: 0.75 }), skinD = plainMat(0x4f7a2a, { roughness: 0.8 });
  const leather = plainMat(0x6a4426, { roughness: 0.7 }), leatherD = plainMat(0x4a2e18, { roughness: 0.8 });
  const knit = new THREE.MeshPhysicalMaterial({ roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xd08080), map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#7a1e22'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { c.fillStyle = (x / 8 + y / 8) % 2 ? 'rgba(255,200,200,0.08)' : 'rgba(0,0,0,0.12)'; c.beginPath(); c.ellipse(x + 4, y + 4, 3, 4.5, (x / 8) % 2 ? 0.5 : -0.5, 0, 7); c.fill(); }
  }, [3, 3]) });
  const scarfM = plainMat(0xffffff, { roughness: 0.95, map: canvasTex(128, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#8a1a22', '#2f5a34', '#8a1a22', '#c8a060'][i % 4]; c.fillRect(i * 16, 0, 16, h); } }, [4, 1]) });
  const patchCols = [0x8a6a3a, 0x3a5a7a, 0x6a2a2a, 0xa08850].map(c => plainMat(c, { roughness: 1 }));
  const shaggy = (parent, n, place, len = 0.2, w = 0.045) => {
    const sh = new THREE.ConeGeometry(w, len, 5); sh.translate(0, len / 2, 0);
    const im = new THREE.InstancedMesh(sh, new THREE.MeshStandardMaterial({ roughness: 1 }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const [p, d, s] = place(i); q.setFromUnitVectors(up, d.normalize()); m.compose(p, q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); im.setColorAt(i, c.setHex([0x5a8a30, 0x6f9a3a, 0x48742a, 0x86b048][i % 4])); }
    im.castShadow = true; parent.add(im); return im;
  };
  // legs: furry green thighs, wrapped leather boots
  rig.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.2 * s, hip, 0); g.add(leg);
    limb(leg, [0, 0, 0], [0.04 * s, -0.42, 0.08], 0.13, skin);
    limb(leg, [0.04 * s, -0.42, 0.08], [0.03 * s, -0.78, 0], 0.1, skin);
    shaggy(leg, 26, () => { const y = rand(-0.7, -0.02), a = rand(0, 6.28); return [new THREE.Vector3(Math.cos(a) * 0.11, y, Math.sin(a) * 0.11 + 0.05), new THREE.Vector3(Math.cos(a), -1.6, Math.sin(a)), rand(0.6, 1)]; }, 0.16, 0.04);
    mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 14), leather, 0.03 * s, -0.75, 0.0, leg);
    for (let k = 0; k < 3; k++) { const w = mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 18), leatherD, 0.03 * s, -0.66 - k * 0.09, 0, leg); w.rotation.x = Math.PI / 2 + rand(-0.2, 0.2); }
    const cuff = mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.1, 12, 1, true), leather, 0.03 * s, -0.56, 0, leg); cuff.material.side = THREE.DoubleSide;
    mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 12), leather, 0.03 * s, -0.86, 0.12, leg).rotation.x = Math.PI / 2;
    rig.legs.push(leg);
  }
  // torso: green body under a tattered red knit vest
  const torso = new THREE.Group(); torso.position.set(0, hip - 0.05, 0); torso.rotation.x = 0.28; g.add(torso); rig.torso = torso;
  const prof = [[0.001, 0], [0.34, 0.03], [0.4, 0.3], [0.42, 0.62], [0.44, 0.88], [0.34, 1.02], [0.14, 1.1], [0.001, 1.12]];
  lathe(torso, prof, skin, 28).scale.z = 0.8;
  const vest = lathe(torso, [[0.42, -0.06], [0.45, 0.3], [0.46, 0.62], [0.48, 0.88], [0.38, 1.0], [0.3, 1.04]], knit, 28);
  vest.scale.z = 0.82; vest.material.side = THREE.DoubleSide;
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const t = mesh(new THREE.ConeGeometry(0.07, rand(0.14, 0.26), 4), knit, Math.cos(a) * 0.44, -0.12, Math.sin(a) * 0.37, torso); t.rotation.x = Math.PI; }
  mesh(new THREE.BoxGeometry(0.16, 0.8, 0.04), skin, 0, 0.5, 0.38, torso);   // open vest shows green chest
  shaggy(torso, 40, () => [new THREE.Vector3(rand(-0.07, 0.07), rand(0.25, 0.95), 0.4), new THREE.Vector3(rand(-0.3, 0.3), -1.2, 1), rand(0.5, 0.9)], 0.14, 0.035);
  [[0.25, 0.55, 0.3, 0], [-0.3, 0.3, 0.27, 1], [0.32, 0.12, -0.1, 2], [-0.2, 0.75, -0.3, 3]].forEach(([x, y, z, c]) => { const p = mesh(new THREE.BoxGeometry(0.15, 0.13, 0.015), patchCols[c], x, y, z, torso); p.lookAt(x * 3, y, z * 3); p.rotation.z += rand(-0.3, 0.3); });
  const belt = mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 40), leather, 0, 0.12, 0, torso); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.82;
  mesh(new THREE.BoxGeometry(0.15, 0.12, 0.04), M.brass, 0, 0.12, 0.39, torso);
  mesh(new THREE.BoxGeometry(0.12, 0.2, 0.04), leatherD, 0.22, 0.0, 0.34, torso).rotation.y = 0.5;   // pouch
  rig.bells = [];
  for (const [x, z] of [[-0.22, 0.34], [-0.32, 0.27], [0.36, 0.22]]) { const b = mesh(new THREE.SphereGeometry(0.055, 12, 10), M.brass, x, 0.0, z, torso); rig.bells.push(b); mesh(new THREE.TorusGeometry(0.02, 0.006, 4, 8), M.brass, x, 0.06, z, torso); }
  // arms: long, wiry, furry, fingerless gloves
  rig.arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.42 * s, hip + 0.88, 0.28); g.add(arm);
    limb(arm, [0, 0, 0], [0.12 * s, -0.42, 0.1], 0.09, skin);
    limb(arm, [0.12 * s, -0.42, 0.1], [0.16 * s, -0.82, 0.22], 0.07, skin);
    shaggy(arm, 22, () => { const u = rand(0, 1); return [new THREE.Vector3(0.14 * s * u + 0.05 * s, -0.8 * u, 0.15 * u - 0.03), new THREE.Vector3(s * 1.2, -1, -0.3), rand(0.6, 1)]; }, 0.17, 0.04);
    mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.18, 12), leather, 0.16 * s, -0.84, 0.22, arm);
    mesh(new THREE.SphereGeometry(0.075, 12, 10), skin, 0.17 * s, -0.96, 0.24, arm).scale.set(0.9, 1.1, 0.8);
    for (let f = 0; f < 4; f++) { const fx = 0.17 * s + (f - 1.5) * 0.03; limb(arm, [fx, -1.0, 0.26], [fx, -1.1, 0.3], 0.016, skin); const c = mesh(new THREE.ConeGeometry(0.014, 0.05, 6), M.claw, fx, -1.13, 0.31, arm); c.rotation.x = Math.PI - 0.4; }
    rig.arms.push(arm);
  }
  // walking stick with a bell and a pinecone, in the right hand
  const stick = new THREE.Group(); stick.position.set(0.17, -0.98, 0.26); rig.arms[1].add(stick);
  const wood = plainMat(0x6a4a2a, { roughness: 0.9 });
  limb(stick, [0, 0.4, 0], [0.03, -0.25, 0.05], 0.03, wood); limb(stick, [0.03, -0.25, 0.05], [0, -0.95, 0.02], 0.026, wood);
  limb(stick, [0, 0.4, 0], [0.12, 0.52, 0.02], 0.022, wood); limb(stick, [0, 0.4, 0], [-0.08, 0.55, 0], 0.02, wood);
  mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.08, 12), M.brass, 0.06, 0.15, 0.06, stick);
  mesh(new THREE.ConeGeometry(0.035, 0.09, 8), plainMat(0x6a3a1a, { roughness: 1 }), -0.05, 0.22, 0.05, stick).rotation.x = Math.PI;
  // head: big, green, wild hair, pointed ears with gold rings, toothy grin
  const head = new THREE.Group(); head.position.set(0, hip + 1.12, 0.42); g.add(head); rig.head = head;
  head.scale.setScalar(1.25);
  mesh(new THREE.SphereGeometry(0.25, 28, 22), skin, 0, 0, 0, head).scale.set(1, 1.02, 0.98);
  mesh(new THREE.SphereGeometry(0.17, 20, 14), skin, 0, -0.12, 0.08, head).scale.set(1.25, 0.8, 1.1);    // jaw
  const nose = mesh(new THREE.SphereGeometry(0.07, 16, 12), skinD, 0, 0.0, 0.26, head); nose.scale.set(1, 0.85, 1.25);
  mesh(new THREE.SphereGeometry(0.05, 12, 10), skinD, 0, -0.04, 0.29, head);
  const mouth = mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 10), M.black, 0, -0.12, 0.262, head); mouth.rotation.z = Math.PI / 2; mouth.scale.set(1, 1, 0.6);
  for (let k = 0; k < 8; k++) { const x = -0.105 + k * 0.03; const t = mesh(new THREE.ConeGeometry(0.012, 0.035, 5), M.eyeWhite, x, -0.095 + Math.abs(x) * 0.25, 0.285 - Math.abs(x) * 0.35, head); t.rotation.x = Math.PI; }
  for (const s of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.014, 0.06, 5), M.eyeWhite, 0.06 * s, -0.16, 0.27, head); f.rotation.x = 0; }
  for (const s of [-1, 1]) {
    eye(head, 0.085 * s, 0.07, 0.2, 0.042);
    const iris = mesh(new THREE.SphereGeometry(0.024, 12, 8), plainMat(0xd89a20, { roughness: 0.3, emissive: 0x6a3a00 }), 0.085 * s, 0.07, 0.238, head);
    const brow = mesh(new THREE.CapsuleGeometry(0.03, 0.11, 4, 10), plainMat(0x2a4a1a, { roughness: 1 }), 0.085 * s, 0.13, 0.21, head); brow.rotation.z = Math.PI / 2 - s * 0.35;
    const ear = mesh(new THREE.ConeGeometry(0.08, 0.42, 4), skin, 0.36 * s, 0.1, -0.02, head); ear.rotation.set(0, 0, -s * 1.15); ear.scale.z = 0.35;
    const inner = mesh(new THREE.ConeGeometry(0.05, 0.3, 4), plainMat(0xa07050, { roughness: 0.8 }), 0.36 * s, 0.1, 0.01, head); inner.rotation.set(0, 0, -s * 1.15); inner.scale.z = 0.2;
    for (let r = 0; r < 2; r++) { const ring = mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 16), M.brass, 0.27 * s + r * 0.04 * s, 0.02 - r * 0.015, 0.0, head); ring.rotation.y = Math.PI / 2; }
  }
  shaggy(head, 140, (i) => { const v = new THREE.Vector3(rand(-1, 1), rand(0.15, 1), rand(-1, 0.45)).normalize(); return [v.clone().multiplyScalar(0.24), new THREE.Vector3(v.x * 1.6 + rand(-0.3, 0.3), v.y * 0.5 + rand(-0.1, 0.4), -1.1), rand(0.9, 1.8)]; }, 0.22, 0.05);
  shaggy(head, 40, () => { const a = rand(-1.2, 1.2); return [new THREE.Vector3(Math.sin(a) * 0.16, -0.2, 0.1 + Math.cos(a) * 0.08), new THREE.Vector3(Math.sin(a) * 0.3, -1, 0.3), rand(0.6, 1.1)]; }, 0.14, 0.035);   // chin scruff
  const tongue = mesh(new THREE.CapsuleGeometry(0.05, 1, 4, 8), M.tongue, 0, -0.13, 0.7, head);
  tongue.rotation.x = Math.PI / 2; tongue.visible = false; rig.tongue = tongue;
  // striped scarf: wrap plus two tails
  const sc = mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 28), scarfM, 0, hip + 0.9, 0.3, g); sc.rotation.x = Math.PI / 2 - 0.25;
  for (const [x, len, rz] of [[0.12, 0.55, 0.15], [0.2, 0.42, -0.1]]) { const t = mesh(new THREE.BoxGeometry(0.11, len, 0.03), scarfM, x, hip + 0.88 - len / 2, 0.58, g); t.rotation.set(0.3, 0, rz); }
  // patched burlap sack slung over the back, spilling loot and fairy lights
  const burlap = plainMat(0xa08050, { roughness: 1, map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#a58552'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,40,20,0.25)'; for (let i = 0; i < w; i += 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, [3, 3]) });
  const sack = mesh(new THREE.SphereGeometry(0.45, 20, 16), burlap, -0.15, hip + 0.85, -0.5, g); sack.scale.set(1, 1.1, 0.9); rig.basket = sack;
  mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 20), burlap, -0.15, hip + 1.33, -0.5, g).rotation.x = Math.PI / 2;
  [[0.2, 0.9, -0.2, 2], [-0.45, 0.7, -0.35, 1]].forEach(([x, y, z, c]) => mesh(new THREE.BoxGeometry(0.16, 0.14, 0.02), patchCols[c], -0.15 + x, hip + y, -0.5 + z, g).lookAt(-0.15 + x * 4, hip + y, -0.5 + z * 4));
  limb(g, [0.38, hip + 0.95, 0.12], [-0.1, hip + 1.32, -0.3], 0.03, plainMat(0x7a5a30, { roughness: 1 }));
  const lights = [[3, 0.6, 0.2], [3, 2.2, 0.6], [0.4, 2.6, 0.6], [0.5, 1, 3]];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(...lights[i % 4]), toneMapped: false }), -0.15 + Math.cos(a) * 0.3, hip + 1.32 + Math.sin(a * 2) * 0.05, -0.5 + Math.sin(a) * 0.3, g); }
  rig.loot = new THREE.Group(); rig.loot.position.set(-0.15, hip + 1.3, -0.5); g.add(rig.loot);
  for (let i = 0; i < 3; i++) { const b = present(0.17, 0.15, 0.17, [0xc02030, 0x2a6a3a, 0xd0a030][i]); b.position.set(rand(-0.12, 0.12), 0, rand(-0.1, 0.1)); b.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(-0.4, 0.4)); rig.loot.add(b); }
  const cc = candyCane(0.3); cc.position.set(0.12, 0.1, 0.05); cc.rotation.z = -0.4; rig.loot.add(cc);
  g.userData.rig = rig;
  return g;
}

// ------------------------------------------------------------------ dog
export function makeDog(color = 0xc98a3c) {
  const mat = softMat(color), dark = softMat(new THREE.Color(color).multiplyScalar(0.55).getHex());
  const g = new THREE.Group(), rig = {};
  const body = mesh(new THREE.CapsuleGeometry(0.22, 0.6, 6, 16), mat, 0, 0.5, 0, g); body.rotation.x = Math.PI / 2; rig.body = body;
  mesh(new THREE.SphereGeometry(0.2, 16, 12), mat, 0, 0.05, 0.25, body).scale.set(1, 1.1, 1);
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.5); g.add(head); rig.head = head;
  mesh(new THREE.SphereGeometry(0.17, 20, 14), mat, 0, 0, 0, head);
  const sn = mesh(new THREE.CapsuleGeometry(0.085, 0.12, 4, 12), mat, 0, -0.06, 0.17, head); sn.rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.045, 10, 8), M.black, 0, -0.03, 0.3, head);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 10), dark, 0.15 * s, -0.06, -0.02, head); e.rotation.z = s * 0.35; e.scale.z = 0.45;
    eye(head, 0.072 * s, 0.05, 0.135, 0.03);
  }
  const collar = mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 20), M.collar, 0, -0.13, -0.08, head); collar.rotation.x = Math.PI / 2 + 0.5;
  mesh(new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, -0.24, 0.04, head);
  rig.legs = [];
  for (const [x, z] of [[-0.13, 0.3], [0.13, 0.3], [-0.13, -0.3], [0.13, -0.3]]) {
    const l = new THREE.Group(); l.position.set(x, 0.45, z); g.add(l);
    limb(l, [0, 0, 0], [0, -0.4, 0], 0.065, mat); mesh(new THREE.SphereGeometry(0.07, 10, 8), mat, 0, -0.42, 0.03, l).scale.set(1, 0.7, 1.3);
    rig.legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.48); g.add(tail); rig.tail = tail;
  tube(tail, [[0, 0, 0], [0, 0.12, -0.15], [0, 0.28, -0.22], [0, 0.4, -0.18]], 0.045, mat, 12);
  g.userData.rig = rig;
  return g;
}
export function poseDog(dog, state, t) {
  const r = dog.userData.rig;
  if (state === 'sleep') {
    r.body.position.y = 0.24; r.head.position.set(0.15, 0.25, 0.45); r.head.rotation.set(0.2, 0.4, 0.5);
    r.legs.forEach((l, i) => { l.position.y = 0.2; l.rotation.set(0, 0, (i % 2 ? 1 : -1) * 1.4); });
    r.tail.rotation.set(0, 1.2, 0); r.body.scale.y = 1 + Math.sin(t * 1.6) * 0.03;
  } else {
    r.body.position.y = 0.5; r.head.position.set(0, 0.72, 0.5);
    r.head.rotation.set(state === 'bark' ? -0.3 + Math.sin(t * 20) * 0.15 : state === 'sniff' ? 0.5 + Math.sin(t * 9) * 0.1 : 0, 0, 0);
    const run = state === 'run' ? 1 : 0;
    r.legs.forEach((l, i) => { l.position.y = 0.45; l.rotation.set(Math.sin(t * 14 + i * 1.6) * 0.6 * run, 0, 0); });
    r.tail.rotation.set(0, Math.sin(t * 12) * 0.6, 0); r.body.scale.y = 1;
  }
}


// ------------------------------------------------------------------ cat
export function makeCat(color = 0xd07a30) {
  const mat = softMat(color), light = softMat(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5).getHex());
  const g = new THREE.Group(), rig = {};
  const body = mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 14), mat, 0, 0.27, 0, g); body.rotation.x = Math.PI / 2; rig.body = body;
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.26); g.add(head); rig.head = head;
  mesh(new THREE.SphereGeometry(0.11, 18, 14), mat, 0, 0, 0, head).scale.set(1.1, 0.95, 1);
  mesh(new THREE.SphereGeometry(0.05, 12, 8), light, 0, -0.035, 0.08, head).scale.set(1.3, 0.8, 0.8);
  mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd07080 }), 0, -0.01, 0.115, head);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.045, 0.09, 4), mat, 0.065 * s, 0.1, -0.01, head); ear.rotation.z = -s * 0.25;
    const e = mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.4, 0.4), toneMapped: false }), 0.045 * s, 0.025, 0.09, head);
    mesh(new THREE.SphereGeometry(0.011, 8, 6), M.black, 0.045 * s, 0.025, 0.106, head).scale.set(0.4, 1, 0.5);
    for (let w = 0; w < 2; w++) limb(head, [0.03 * s, -0.03, 0.1], [0.16 * s, -0.02 + w * 0.03, 0.08], 0.003, M.eyeWhite);
  }
  rig.legs = [];
  for (const [x, z] of [[-0.06, 0.15], [0.06, 0.15], [-0.06, -0.15], [0.06, -0.15]]) {
    const l = new THREE.Group(); l.position.set(x, 0.24, z); g.add(l);
    limb(l, [0, 0, 0], [0, -0.22, 0], 0.03, mat); mesh(new THREE.SphereGeometry(0.035, 8, 6), light, 0, -0.23, 0.01, l).scale.set(1, 0.6, 1.2);
    rig.legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.25); g.add(tail); rig.tail = tail;
  tube(tail, [[0, 0, 0], [0, 0.08, -0.12], [0, 0.25, -0.16], [0, 0.38, -0.08]], 0.025, mat, 14);
  g.userData.rig = rig;
  return g;
}
export function poseCat(cat, state, t) {
  const r = cat.userData.rig;
  if (state === 'nap') {
    r.body.position.y = 0.12; r.head.position.set(0.05, 0.14, 0.24); r.head.rotation.set(0.3, 0.3, 0.4);
    r.legs.forEach(l => { l.position.y = 0.1; l.rotation.set(0, 0, 1.4); }); r.tail.rotation.set(0, 1.4, 0); r.body.scale.y = 1 + Math.sin(t * 1.6) * 0.04;
  } else if (state === 'sit') {
    r.body.position.y = 0.27; r.body.rotation.x = Math.PI / 2 - 0.7; r.head.position.set(0, 0.5, 0.18); r.head.rotation.set(0, Math.sin(t * 0.7) * 0.6, 0);
    r.legs.forEach((l, i) => { l.position.y = i < 2 ? 0.24 : 0.12; l.rotation.set(0, 0, 0); }); r.tail.rotation.set(0, Math.sin(t * 2) * 0.5, 0);
  } else {
    r.body.position.y = 0.27; r.body.rotation.x = Math.PI / 2; r.head.position.set(0, 0.42, 0.26);
    r.head.rotation.set(state === 'meow' ? -0.4 + Math.sin(t * 12) * 0.1 : 0, 0, 0); r.body.scale.y = 1;
    const run = state === 'walk' || state === 'chase' ? 1 : 0;
    r.legs.forEach((l, i) => { l.position.y = 0.24; l.rotation.set(Math.sin(t * (state === 'chase' ? 18 : 10) + i * 1.6) * 0.5 * run, 0, 0); });
    r.tail.rotation.set(state === 'meow' ? -0.4 : 0, Math.sin(t * 3) * 0.3, 0);
  }
}

// ------------------------------------------------------------------ kids + parents
function hairFor(head, H, style, r) {
  const cap = mesh(new THREE.SphereGeometry(r * 1.07, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), H, 0, r * 0.1, -r * 0.08, head); cap.rotation.x = -0.35;
  if (style === 'pony') { mesh(new THREE.SphereGeometry(r * 0.4, 12, 10), H, 0, r * 0.45, -r * 1.0, head); limb(head, [0, r * 0.3, -r * 1.2], [0, -r * 1.1, -r * 1.45], r * 0.28, H); }
  if (style === 'bob' || style === 'long') {
    const h = style === 'long' ? r * 1.9 : r * 1.0;
    mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.18, h, 24, 1, true, 1.0, Math.PI * 2 - 2.0), H, 0, -h / 2 + r * 0.35, -r * 0.05, head);
  }
  if (style === 'curly') for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; mesh(new THREE.SphereGeometry(r * 0.32, 10, 8), H, Math.sin(a) * r * 0.9, r * 0.45 + Math.cos(i * 2.3) * r * 0.2, Math.cos(a) * r * 0.9 - r * 0.15, head); }
  if (style === 'bun') mesh(new THREE.SphereGeometry(r * 0.42, 14, 10), H, 0, r * 0.75, -r * 0.7, head);
}
export function makeKid({ pj = 0x5a7fc0, hair = 0x5a3018, style = 'short', skin = 0xe8b090, teddy = false } = {}) {
  const g = new THREE.Group(), rig = {}, P = pjMat(pj), S = plainMat(skin, { roughness: 0.55 }), H = plainMat(hair, { roughness: 0.9, side: THREE.DoubleSide });
  rig.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.085 * s, 0.46, 0); g.add(leg);
    limb(leg, [0, 0, 0], [0, -0.38, 0], 0.07, P);
    mesh(new RoundedBoxGeometry(0.13, 0.09, 0.22, 2, 0.04), M.slipper, 0, -0.42, 0.04, leg);
    rig.legs.push(leg);
  }
  lathe(g, [[0.001, 0.38], [0.19, 0.4], [0.215, 0.55], [0.2, 0.75], [0.15, 0.86], [0.07, 0.9], [0.001, 0.9]], P, 28);
  rig.arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.19 * s, 0.82, 0); g.add(arm);
    limb(arm, [0, 0, 0], [0.05 * s, -0.32, 0.03], 0.055, P);
    mesh(new THREE.SphereGeometry(0.05, 10, 8), S, 0.055 * s, -0.37, 0.04, arm);
    rig.arms.push(arm);
  }
  const head = new THREE.Group(); head.position.set(0, 1.1, 0); g.add(head); rig.head = head;
  mesh(new THREE.SphereGeometry(0.2, 28, 20), S, 0, 0, 0, head);
  for (const s of [-1, 1]) {
    eye(head, 0.07 * s, 0.02, 0.165, 0.036);
    mesh(new THREE.SphereGeometry(0.04, 10, 8), M.cheek, 0.115 * s, -0.05, 0.14, head);
    mesh(new THREE.SphereGeometry(0.035, 10, 8), S, 0.2 * s, 0, 0, head);
  }
  mesh(new THREE.SphereGeometry(0.025, 8, 6), S, 0, -0.02, 0.2, head);
  hairFor(head, H, style, 0.2);
  if (teddy) {
    const b = new THREE.Group(); b.position.set(0.06, -0.42, 0.12); rig.arms[1].add(b);
    const fm = softMat(0x8a5a30);
    mesh(new THREE.SphereGeometry(0.08, 12, 10), fm, 0, 0, 0, b); mesh(new THREE.SphereGeometry(0.06, 12, 10), fm, 0, 0.11, 0, b);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.025, 8, 6), fm, 0.045 * s, 0.16, 0, b);
  }
  g.userData.rig = rig;
  return g;
}
export function makeAdult({ robe = 0x7a4a6a, hair = 0x3a2416, skin = 0xe8b090, style = 'short', beard = false } = {}) {
  const g = new THREE.Group(), rig = {}, R = softMat(robe), S = plainMat(skin, { roughness: 0.55 }), H = plainMat(hair, { roughness: 0.9, side: THREE.DoubleSide });
  const pants = plainMat(new THREE.Color(robe).multiplyScalar(0.45).getHex());
  rig.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.11 * s, 0.82, 0); g.add(leg);
    limb(leg, [0, 0, 0], [0, -0.74, 0], 0.085, pants);
    mesh(new RoundedBoxGeometry(0.15, 0.1, 0.28, 2, 0.045), M.slipper, 0, -0.78, 0.05, leg);
    rig.legs.push(leg);
  }
  lathe(g, [[0.001, 0.36], [0.33, 0.36], [0.3, 0.7], [0.28, 1.0], [0.32, 1.25], [0.31, 1.38], [0.2, 1.48], [0.08, 1.52], [0.001, 1.53]], R, 32).scale.z = 0.82;
  const belt = mesh(new THREE.TorusGeometry(0.285, 0.03, 8, 30), R, 0, 0.98, 0, g); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.82;
  const col = mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 24), R, 0, 1.47, 0.02, g); col.rotation.x = Math.PI / 2 - 0.2;
  rig.arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.31 * s, 1.38, 0); g.add(arm);
    limb(arm, [0, 0, 0], [0.06 * s, -0.34, 0.04], 0.08, R);
    limb(arm, [0.06 * s, -0.34, 0.04], [0.08 * s, -0.56, 0.18], 0.05, S);
    mesh(new THREE.SphereGeometry(0.055, 10, 8), S, 0.08 * s, -0.6, 0.2, arm);
    rig.arms.push(arm);
  }
  const torch = new THREE.Group(); torch.position.set(0.08, -0.62, 0.26); rig.arms[1].add(torch);
  mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.2, 10), M.iron, 0, 0, 0, torch).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.6), toneMapped: false }), 0, 0, 0.101, torch);
  rig.torch = torch;
  const head = new THREE.Group(); head.position.set(0, 1.7, 0.02); g.add(head); rig.head = head;
  mesh(new THREE.SphereGeometry(0.16, 28, 20), S, 0, 0, 0, head).scale.set(0.95, 1.08, 1);
  for (const s of [-1, 1]) { eye(head, 0.055 * s, 0.025, 0.135, 0.024); mesh(new THREE.SphereGeometry(0.03, 8, 6), S, 0.16 * s, 0, 0, head); }
  mesh(new THREE.SphereGeometry(0.028, 8, 6), S, 0, -0.01, 0.16, head).scale.set(1, 1.2, 1);
  hairFor(head, H, style, 0.16);
  if (beard) for (let i = 0; i < 14; i++) { const a = rand(-1.4, 1.4), y = rand(-0.14, -0.04); mesh(new THREE.SphereGeometry(0.04, 8, 6), H, Math.sin(a) * 0.13, y, Math.cos(a) * 0.11 + 0.02, head); }
  g.userData.rig = rig;
  return g;
}

// ------------------------------------------------------------------ sleigh + team (forward = -Z)
function makeSleigh() {
  const outer = new THREE.Group(), g = new THREE.Group(); outer.add(g); g.rotation.y = Math.PI / 2; // build along +X
  const s = new THREE.Shape();
  s.moveTo(-1.5, 0); s.lineTo(1.0, 0); s.quadraticCurveTo(1.65, 0, 1.75, 0.6); s.quadraticCurveTo(1.85, 1.25, 1.4, 1.15);
  s.quadraticCurveTo(1.15, 1.0, 1.05, 0.7); s.lineTo(-0.55, 0.7); s.lineTo(-0.85, 1.45); s.quadraticCurveTo(-1.3, 1.7, -1.6, 1.25); s.lineTo(-1.5, 0);
  const body = mesh(new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 24 }), M.red, 0, 0, -0.65, g);
  for (const z of [-0.72, 0.72]) {
    tube(g, [[-1.55, 1.25, z], [-0.85, 1.48, z], [-0.55, 0.72, z], [1.05, 0.72, z], [1.4, 1.15, z], [1.75, 0.65, z]], 0.035, M.gold);
    tube(g, [[-1.7, -0.45, z * 0.85], [0.6, -0.5, z * 0.85], [1.75, -0.4, z * 0.85], [2.15, 0.05, z * 0.85], [1.95, 0.35, z * 0.85], [1.75, 0.15, z * 0.85]], 0.045, M.gold);
    for (const x of [-1.1, 0, 1.1]) limb(g, [x, -0.48, z * 0.85], [x, 0.05, z * 0.85], 0.03, M.gold);
    const lan = mesh(new THREE.SphereGeometry(0.09, 12, 8), M.emWarm, 1.45, 1.3, z, g);
  }
  mesh(new THREE.BoxGeometry(1.5, 0.12, 1.2), M.velvet, -0.2, 0.72, 0, g);
  const santa = makeSanta({ seated: true, sack: false }); santa.position.set(-0.3, 0.2, 0); santa.rotation.y = Math.PI / 2; g.add(santa);
  santa.userData.rig.arms.forEach(a => { a.rotation.x = -1.0; });
  const sk = mesh(new THREE.SphereGeometry(0.6, 24, 18), M.sack, -1.15, 1.3, 0, g); sk.scale.set(0.8, 1.0, 0.9);
  const cols = [0x1a6a30, 0x1a3a9a, 0xd0a020, 0xa01020];
  cols.forEach((c, i) => { const p = present(0.3, 0.3, 0.3, c); p.position.set(-1.2 + (i % 2) * 0.3, 1.75 + i * 0.05, -0.25 + i * 0.17); p.rotation.set(i * 0.4, i, i * 0.3); g.add(p); });
  const lamp = new THREE.PointLight(0xffb060, 30, 14, 2); lamp.position.set(1.6, 1.4, 0); g.add(lamp);
  return outer;
}
function makeReindeer(rudolph) {
  const outer = new THREE.Group(), g = new THREE.Group(); outer.add(g); g.rotation.y = Math.PI / 2;
  const rig = { legs: [] };
  const body = mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 14), M.deer, 0, 0, 0, g); body.rotation.z = Math.PI / 2;
  const belly = mesh(new THREE.CapsuleGeometry(0.24, 0.6, 6, 12), M.deerLight, 0, -0.12, 0, g); belly.rotation.z = Math.PI / 2;
  limb(g, [0.55, 0.15, 0], [0.85, 0.65, 0], 0.15, M.deer);
  const head = mesh(new THREE.SphereGeometry(0.19, 16, 12), M.deer, 0.95, 0.75, 0, g); head.scale.set(1.35, 0.9, 0.85);
  const muzzle = mesh(new THREE.SphereGeometry(0.11, 12, 10), M.deerLight, 1.17, 0.67, 0, g); muzzle.scale.set(1.2, 0.85, 0.9);
  mesh(new THREE.SphereGeometry(rudolph ? 0.065 : 0.045, 12, 10), rudolph ? M.emRed : M.black, 1.29, 0.68, 0, g);
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.03, 8, 6), M.black, 1.04, 0.82, 0.1 * s, g);
    const ear = mesh(new THREE.SphereGeometry(0.08, 10, 8), M.deer, 0.88, 0.88, 0.16 * s, g); ear.scale.set(0.5, 0.35, 1.1);
    tube(g, [[0.92, 0.9, 0.06 * s], [0.82, 1.15, 0.2 * s], [0.9, 1.4, 0.32 * s], [0.78, 1.6, 0.36 * s]], 0.025, M.antler, 16);
    tube(g, [[0.84, 1.1, 0.17 * s], [1.05, 1.25, 0.22 * s]], 0.018, M.antler, 6);
    tube(g, [[0.88, 1.35, 0.29 * s], [1.08, 1.5, 0.32 * s]], 0.016, M.antler, 6);
  }
  for (const [x, z, front] of [[0.45, -0.15, 1], [0.45, 0.15, 1], [-0.45, -0.15, 0], [-0.45, 0.15, 0]]) {
    const l = new THREE.Group(); l.position.set(x, -0.15, z); g.add(l);
    limb(l, [0, 0, 0], [0, -0.4, 0], 0.07, M.deer); limb(l, [0, -0.4, 0], [0, -0.75, 0], 0.045, M.deer);
    mesh(new THREE.SphereGeometry(0.05, 8, 6), M.black, 0, -0.78, 0, l);
    l.userData.front = front; rig.legs.push(l);
  }
  mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 24), M.harness, 0.42, 0, 0, g).rotation.y = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; mesh(new THREE.SphereGeometry(0.045, 10, 8), M.gold, 0.44, -Math.cos(a) * 0.36, Math.sin(a) * 0.36, g); }
  if (rudolph) { const L = new THREE.PointLight(0xff2010, 25, 10, 2); L.position.set(1.4, 0.68, 0); g.add(L); }
  outer.userData.rig = rig;
  return outer;
}
export function makeTeam() {
  const g = new THREE.Group();
  const sleigh = makeSleigh(); g.add(sleigh);
  const deer = [], rein = new THREE.LineBasicMaterial({ color: 0x8a1a1a });
  const anchor = new THREE.Vector3(0, 0.9, -2.0);
  for (let i = 0; i < 5; i++) {
    const pair = i < 4 ? [-0.75, 0.75] : [0];
    for (const x of pair) {
      const d = makeReindeer(i === 4); d.position.set(x, 0.6 + i * 0.22, -3.6 - i * 2.4); g.add(d); deer.push(d);
      const geo = new THREE.BufferGeometry().setFromPoints([anchor, d.position.clone().add(new THREE.Vector3(0, 0, 0.5))]);
      g.add(new THREE.Line(geo, rein));
    }
  }
  return {
    group: g, deer,
    update(t, speed = 1) {
      deer.forEach((d, i) => {
        d.children[0].position.y = Math.sin(t * 8 * speed + i) * 0.08;
        d.userData.rig.legs.forEach((l, k) => { l.rotation.z = (l.userData.front ? 0.9 : -0.9) + Math.sin(t * 8 * speed + i + k * 0.7) * 0.5; });
      });
    },
  };
}

// ------------------------------------------------------------------ hazards
export function makePlane() {
  const g = new THREE.Group();
  const al = new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.6, roughness: 0.35 });
  const f = mesh(new THREE.CapsuleGeometry(1.6, 18, 8, 16), al, 0, 0, 0, g); f.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(26, 0.3, 4), al, 0, -0.4, 1, g);
  mesh(new THREE.BoxGeometry(9, 0.25, 2.2), al, 0, 0.3, 9.5, g);
  const tail = mesh(new THREE.BoxGeometry(0.3, 5, 3), new THREE.MeshStandardMaterial({ color: 0xb01020, roughness: 0.4 }), 0, 2.8, 9.8, g);
  for (const s of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(0.8, 0.8, 3, 16), al, 6 * s, -1.3, -0.5, g); e.rotation.x = Math.PI / 2; }
  const nav = (c, x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(6); s.position.set(x, y, z); g.add(s); return s; };
  nav(0xff2020, -13, -0.4, 1); nav(0x20ff40, 13, -0.4, 1);
  g.userData.strobe = nav(0xffffff, 0, 1.8, 0);
  g.userData.landing = nav(0xfff0c0, 0, -1, -9); g.userData.landing.scale.setScalar(14);
  return g;
}
export function makeGullFlock(n = 9) {
  const g = new THREE.Group(), birds = [];
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8e8ec, side: THREE.DoubleSide, roughness: 0.8 });
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 1.4, 0, 0.1, 0, 0, 0.4], 3)); wing.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(); b.position.set(rand(-8, 8), rand(-3, 3), rand(-8, 8));
    const body = mesh(new THREE.CapsuleGeometry(0.15, 0.6, 4, 8), mat, 0, 0, 0, b); body.rotation.x = Math.PI / 2;
    const l = mesh(wing, mat, 0, 0, 0, b), r = mesh(wing, mat, 0, 0, 0, b); r.scale.x = -1;
    b.userData = { l, r, ph: rand(0, 6) }; g.add(b); birds.push(b);
  }
  g.userData.birds = birds;
  return g;
}
