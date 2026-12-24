// Agent Claus: Santa's spy kit for single-player Santa houses.
// 1 Ornament Blaster · 2 Candy-Cane Grapple · 3 Elf-Vision Goggles · 4 Elf Squad · 5 Sleepy Dust · 6 Jingle Decoy
// Spy jobs (decorate the tree, hang the wreath, string the lights, wrap the toys) are built here too.
import * as THREE from 'three';
import { TEX, mesh, rand } from './models.js';
import { placeTree, spots } from './missions.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const BALL = [0xd01828, 0xe0b030, 0x2058d0, 0xe8e8f0, 0x20a860, 0xc040c0];
const BULBS = [[3.2, 0.5, 0.3], [0.4, 3, 0.7], [0.5, 0.9, 3.4], [3.2, 2.5, 0.4], [2.8, 0.6, 2.8]];
const ELF_TIME = 3.2;    // seconds an elf takes per job step

function sprite(color, size = 0.4, op = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}

// ------------------------------------------------------------------ the elf
export function makeElf() {
  const g = new THREE.Group(), green = std(0x23863a, { roughness: 0.8 }), red = std(0xc41a26, { roughness: 0.7 }), skin = std(0xf2c49c, { roughness: 0.6 }), white = std(0xf6f2ea, { roughness: 1 });
  const body = new THREE.Group(); g.add(body);
  mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.4, 14), green, 0, 0.42, 0, body);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), std(0x2a1a10), 0, 0.34, 0, body);
  mesh(new THREE.BoxGeometry(0.07, 0.05, 0.02), std(0xe0b840, { metalness: 0.9, roughness: 0.3 }), 0, 0.34, 0.2, body);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14), white, 0, 0.62, 0, body);
  const legs = [-1, 1].map(s => { const L = new THREE.Group(); L.position.set(s * 0.08, 0.24, 0); g.add(L);
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 8), s < 0 ? red : white, 0, -0.1, 0, L);
    const shoe = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), green, 0, -0.2, 0.05, L); shoe.rotation.x = Math.PI / 2; return L; });
  const arms = [-1, 1].map(s => { const A = new THREE.Group(); A.position.set(s * 0.19, 0.56, 0); body.add(A);
    mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.24, 8), green, 0, -0.11, 0, A); mesh(new THREE.SphereGeometry(0.045, 8, 6), skin, 0, -0.24, 0, A); return A; });
  const head = new THREE.Group(); head.position.y = 0.78; body.add(head);
  mesh(new THREE.SphereGeometry(0.15, 16, 12), skin, 0, 0, 0, head);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.045, 0.16, 6), skin, s * 0.16, 0.02, 0, head); e.rotation.z = -s * 1.25;
    mesh(new THREE.SphereGeometry(0.02, 8, 6), std(0x101010, { roughness: 0.2 }), s * 0.055, 0.02, 0.135, head); }
  mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0xe88a7a), 0, -0.02, 0.15, head);
  mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18), white, 0, 0.09, 0, head).rotation.x = Math.PI / 2;
  const hat = mesh(new THREE.ConeGeometry(0.14, 0.42, 14), red, 0.03, 0.3, -0.02, head); hat.rotation.z = -0.25; hat.rotation.x = -0.15;
  mesh(new THREE.SphereGeometry(0.05, 10, 8), white, 0.08, 0.5, -0.05, head);
  g.userData.rig = { legs, arms, body, head };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ spy jobs (one or two per house, on top of the classic mission)
const SPY = {
  // A bare tree: shoot ornaments onto the glowing hooks, then grapple up with the star.
  decorate(h, S) {
    const { T, p } = placeTree(h, false), mid = h.livingMid, a0 = Math.atan2(mid.x - p.x, mid.z - p.z);
    const SPOTS = [[0.45, 0.5, -0.95], [0.45, 0.5, 0.95], [0.78, 0.44, 0], [0.95, 0.37, -1.3], [1.2, 0.36, 0.75], [1.38, 0.3, -0.55], [1.62, 0.26, 0.4], [1.95, 0.17, -0.2]];
    const m = { title: 'Operation: Bare Tree', n: 0, star: false };
    m.brief = `The ${h.fam.family}s' tree is <b>bare</b>! Pick the <b>🎯 Ornament Blaster</b> and shoot ornaments onto the <b>8 glowing hooks</b>, then <b>🪝 grapple</b> up and put the star on top.`;
    m.lines = () => [[m.n >= 8, `🎯 Blast ornaments onto the tree (${m.n}/8)`], [m.star, '🪝 Grapple up and put the star on top']];
    SPOTS.forEach(([y, r, off], i) => {
      const a = a0 + off, pos = new THREE.Vector3(p.x + Math.sin(a) * (r + 0.05), y, p.z + Math.cos(a) * (r + 0.05));
      const gl = sprite(0xffe08a, 0.34); gl.position.copy(pos); h.scene.add(gl);
      const t = { pos, r: 0.32, done: false, glow: gl, hit: () => {
        t.done = true; h.scene.remove(gl); m.n++;
        const b = mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshPhysicalMaterial({ color: BALL[i % BALL.length], metalness: 0.6, roughness: 0.18, clearcoat: 1 }), pos.x, pos.y, pos.z, h.scene); b.castShadow = false;
        h.ctx.sfx.tone(620 + m.n * 90, 0.18, { gain: 0.07 }); S.burst(pos, 0xffe8a0, 18);
        if (m.n >= 8) { T.setLit(true); T.star.material.color.setRGB(0.35, 0.3, 0.12); h.ctx.sfx.bells(); h.ctx.ui.toast('🎄 The tree lights up! Now <b>🪝 grapple</b> up to the glowing hook above it with the star.', 3); }
        else h.ctx.ui.toast(`🎯 Ornament ${m.n}/8`, 0.9);
        h.updateObjectives();
      } };
      S.targets.push(t);
    });
    S.hooks.push({ name: 'the top of the tree', anchor: new THREE.Vector3(p.x, 2.68, p.z), hang: new THREE.Vector3(p.x + Math.sin(a0) * 0.95, 2.15, p.z + Math.cos(a0) * 0.95), look: new THREE.Vector3(p.x, 2.42, p.z),
      can: () => m.n >= 8 && !m.star, act: () => {
        m.star = true; T.star.material.color.setRGB(5, 4, 1); T.glow.intensity = 4.5; S.burst(new THREE.Vector3(p.x, 2.45, p.z), 0xfff0b0, 40);
        h.missionDone('Decorated the tree', 50, `A star on top and eight ornaments, all by spy blaster. The ${h.fam.family}s will never know.`);
      } });
    m.update = () => { if (m.star) T.lights.forEach((b, i) => b.material.color.copy(b.userData.on).multiplyScalar(0.6 + 0.4 * Math.sin(h.t * 3 + i))); };
    return m;
  },

  // A wreath hidden somewhere in the house: find it, then grapple up and hang it over the fireplace.
  wreath(h, S) {
    const F = h.living.FP, s = spots(h, 1, [h.HEARTH, h.GIFT])[0];
    const make = () => { const g = new THREE.Group(); mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 28), std(0x1f6a34, { roughness: 0.9 }), 0, 0, 0, g);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mesh(new THREE.SphereGeometry(0.035, 8, 6), i % 3 ? std(0x2a7a40, { roughness: 0.9 }) : glowMat(new THREE.Color(...BULBS[i % 5])), Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.08, g); }
      const bow = std(0xc81a28, { roughness: 0.5 }); for (const k of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.08, 10, 8), bow, k * 0.08, -0.3, 0.1, g); l.scale.set(1.2, 0.7, 0.5); }
      return g; };
    const floor = make(); floor.position.set(s.x, 0.1, s.z); floor.rotation.x = -Math.PI / 2; h.scene.add(floor);
    const wall = make(); const wp = F.P(0, -0.08); wall.position.set(wp.x, 2.3, wp.z); wall.rotation.y = F.ry; wall.visible = false; h.scene.add(wall);
    const m = { title: 'Operation: Wreath', got: false, hung: false };
    m.brief = 'The front-room wreath went missing. <b>Find it</b> (the 🥽 Elf-Vision Goggles see through walls), then <b>🪝 grapple</b> up and hang it over the fireplace.';
    m.lines = () => [[m.got, 'Find the missing wreath <small>(🥽 goggles help)</small>'], [m.hung, '🪝 Grapple up and hang it over the fireplace']];
    S.mark(() => floor.position, 0x60ff90, () => !m.got);
    h.inter.push({ id: 'm-wreath', x: s.x, z: s.z, r: 1.0, label: () => 'Grab the wreath', can: () => !m.got, act: () => {
      m.got = true; h.scene.remove(floor); h.ctx.sfx.pickup(); h.ctx.ui.toast('Got the wreath! Now <b>🪝 grapple</b> to the gold hook over the fireplace.', 2.6); h.updateObjectives(); } });
    const hp = F.P(0, 1.05);
    S.hooks.push({ name: 'the hook over the fireplace', anchor: new THREE.Vector3(wp.x, 2.62, wp.z), hang: new THREE.Vector3(hp.x, 2.2, hp.z), look: new THREE.Vector3(wp.x, 2.3, wp.z),
      can: () => m.got && !m.hung, act: () => { m.hung = true; wall.visible = true; S.burst(wall.position, 0x90ffb0, 30); h.missionDone('Hung the wreath', 50, 'The wreath is up. Looks like it was there all along.'); } });
    m.update = () => { if (m.hung) wall.children.forEach((c, i) => { if (c.material.toneMapped === false) c.material.color.setRGB(...BULBS[i % 5]).multiplyScalar(0.5 + 0.5 * Math.sin(h.t * 4 + i)); }); };
    return m;
  },

  // String the lights: blast the 7 hooks along the top of the fireplace wall; neighbours join up with glowing strands.
  stringlights(h, S) {
    const F = h.living.FP, half = Math.min(2.8, (h.living.FP === h.living.F ? h.living.w / 2 : 3) - 0.35), N = 7;
    const us = Array.from({ length: N }, (_, i) => -half + (2 * half) * i / (N - 1));
    const m = { title: 'Operation: Lights', n: 0 }, hit = Array(N).fill(false), strands = [];
    m.brief = `The ${h.fam.family}s never got their lights up. <b>🎯 Blast the 7 hooks</b> along the top of the fireplace wall and the lights string themselves between them.`;
    m.lines = () => [[m.n >= N, `🎯 String the lights along the fireplace wall (${m.n}/${N} hooks)`]];
    const pts = us.map(u => { const q = F.P(u, 0.14); return new THREE.Vector3(q.x, 2.62, q.z); });
    const strand = (a, b) => {
      for (let k = 1; k < 10; k++) { const f = k / 10, v = new THREE.Vector3().lerpVectors(a, b, f); v.y -= Math.sin(f * Math.PI) * 0.22;
        const bl = mesh(new THREE.SphereGeometry(0.035, 8, 6), glowMat(new THREE.Color(...BULBS[(k + strands.length) % 5])), v.x, v.y, v.z, h.scene); bl.castShadow = false; bl.userData.c = BULBS[(k + strands.length) % 5]; strands.push(bl); }
    };
    pts.forEach((pos, i) => {
      const gl = sprite(0xffe08a, 0.34); gl.position.copy(pos); h.scene.add(gl);
      mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), std(0xd8b040, { metalness: 0.9, roughness: 0.3 }), pos.x, pos.y + 0.04, pos.z, h.scene);
      S.targets.push({ pos, r: 0.34, done: false, glow: gl, hit() {
        this.done = true; hit[i] = true; h.scene.remove(gl); m.n++; S.burst(pos, 0xfff0a0, 16); h.ctx.sfx.tone(520 + m.n * 80, 0.16, { gain: 0.07 });
        if (i > 0 && hit[i - 1]) strand(pts[i - 1], pos); if (i < N - 1 && hit[i + 1]) strand(pos, pts[i + 1]);
        if (m.n >= N) { h.ctx.sfx.bells(); h.missionDone('Strung the lights', 50, 'The whole wall twinkles. Best-lit house on the street.'); } else h.ctx.ui.toast(`💡 Hook ${m.n}/${N}`, 0.9);
        h.updateObjectives();
      } });
    });
    m.update = () => { if (m.n >= N) strands.forEach((b, i) => b.material.color.setRGB(...b.userData.c).multiplyScalar(0.45 + 0.55 * Math.abs(Math.sin(h.t * 2.5 + i * 0.7)))); };
    return m;
  },

  // Workshop rush: six unwrapped toys. Send the elf squad (or wrap them yourself, slowly).
  elfwrap(h, S) {
    const s = spots(h, 1, [h.HEARTH, h.GIFT])[0], toys = [], made = [];
    const cols = [0xd02030, 0x2060c0, 0xe0b030, 0x30a050, 0xa040c0, 0xe07020];
    for (let i = 0; i < 6; i++) { const a = i * 1.05, t = mesh(i % 2 ? new THREE.BoxGeometry(0.16, 0.16, 0.16) : new THREE.SphereGeometry(0.1, 12, 10), std(cols[i], { roughness: 0.4 }), s.x + Math.cos(a) * 0.35, 0.1, s.z + Math.sin(a) * 0.35, h.scene); toys.push(t); }
    const roll = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12), std(0xc81a28, { roughness: 0.6 }), s.x, 0.06, s.z, h.scene); roll.rotation.z = Math.PI / 2;
    const m = { title: 'Operation: Workshop Rush', n: 0 };
    m.brief = 'The workshop ran late: <b>6 toys</b> never got wrapped. Send your <b>🧝 elf squad</b> to wrap them while you do the rest, or wrap them yourself (slow).';
    m.lines = () => [[m.n >= 6, `🧝 Get the 6 unwrapped toys wrapped (${m.n}/6) <small>— send elves!</small>`]];
    S.mark(() => s, 0xffd070, () => m.n < 6);
    const wrapOne = () => {
      if (m.n >= 6) return; const t = toys[m.n]; h.scene.remove(t); m.n++;
      const box = new THREE.Group(), c = cols[(m.n * 7) % 6], G = h.GIFT, a = 2.4 + m.n * 0.75;
      mesh(new THREE.BoxGeometry(0.3, 0.24, 0.3), std(c, { roughness: 0.5 }), 0, 0.12, 0, box); mesh(new THREE.BoxGeometry(0.31, 0.25, 0.05), std(0xf0d060, { roughness: 0.4 }), 0, 0.12, 0, box);
      box.position.set(G.x + Math.cos(a) * 0.75, 0, G.z + Math.sin(a) * 0.55); box.rotation.y = a; h.scene.add(box); made.push(box);
      S.burst(new THREE.Vector3(s.x, 0.4, s.z), 0xffe0a0, 14); h.ctx.sfx.rustle();
      if (m.n >= 6) { h.scene.remove(roll); h.missionDone('Workshop rush', 50, 'Six toys wrapped and under the tree. The elves want hot chocolate.'); } else h.ctx.ui.toast(`🎁 Wrapped ${m.n}/6`, 0.9);
      h.updateObjectives();
    };
    S.addJob({ name: 'Wrap the toys', x: s.x, z: s.z, left: () => 6 - m.n, step: wrapOne });
    h.inter.push({ id: 'm-wrap', x: s.x, z: s.z, r: 1.1, hold: 2.4, label: () => 'Wrap a toy yourself (hold E) — or send an elf 🧝', can: () => m.n < 6, tick: (q) => { if (q >= 1) { wrapOne(); h.inter.find(i => i.id === 'm-wrap').prog = 0; } } });
    return m;
  },
};

// ------------------------------------------------------------------ the kit
export class Spy {
  constructor(h) {
    this.h = h; this.eq = null; this.shots = []; this.targets = []; this.hooks = []; this.marks = []; this.jobs = []; this.elves = []; this.fx = [];
    this.elfMax = 3; this.goggles = 3; this.xrayT = 0; this.cool = 0; this.zip = null; this.busy = false; this.lock = null;
    h.scene.add(h.camera);
    this.buildViewModels();
    this.missions = (h.fam.spy || []).map(id => { const m = SPY[id] && SPY[id](h, this); if (m) m.id = id; return m; }).filter(Boolean);
    // classic jobs the elves can take over
    if (h.tasks.has('stockings')) {
      const F = h.living.FP, q = F.P(0, 1.0), un = () => h.stockings.filter(s => !h.flags.stock[s.userData.kid.name]);
      this.addJob({ name: 'Fill the stockings', x: q.x, z: q.z, left: () => un().length, step: () => { const s = un()[0]; if (s) h.fillStocking(s, !s.userData.kid.nice, true); } });
    }
    // stealth chores: elves disarm the kids' Santa traps and tidy away squeaky toys
    h.traps.forEach(t => this.addJob({ name: `Disarm ${t.who}'s trap`, x: t.x, z: t.z, left: () => t.armed ? 1 : 0, step: () => {
      if (!t.armed) return; t.armed = false; t.g.visible = false; h.flags.disarmed++; h.ctx.sfx.good(); h.ctx.ui.toast(`🧝 An elf snipped ${t.who}'s Santa trap. (+10)`, 1.8); h.updateObjectives(); } }));
    h.squeaks.forEach(q => this.addJob({ name: 'Pick up a squeaky toy', x: q.x, z: q.z, left: () => q.gone ? 0 : 1, step: () => {
      q.gone = true; h.scene.remove(q.g); h.squeaks = h.squeaks.filter(o => o !== q); h.ctx.ui.toast('🧝 Squeaky toy tidied away. No more SQUEAK.', 1.6); } }));
    // goggles: everyone shows through walls
    for (const n of h.npcs) this.mark(() => n.root.position, n.kind === 'parent' ? 0xff5040 : 0xff9a60, () => true, 1.0, true);
    if (h.dog) this.mark(() => h.dog.root.position, 0xffb040, () => true, 0.7, true);
    if (h.cat) this.mark(() => h.cat.root.position, 0xffb040, () => true, 0.5, true);
    if (h.golden) this.mark(() => h.golden.g.position, 0xffe040, () => !!h.golden);
    if (h.tasks.has('letters')) for (const k in h.letterSpots) { const L = h.letterSpots[k]; this.mark(() => L, 0xffffff, () => !h.flags.letters[k]); }
    this.reticle = document.getElementById('reticle');
  }
  hud() {
    document.getElementById('controls').innerHTML = '<b>WASD</b> move · <b>Shift</b> run · <b>E</b> use / hide · <b>L</b> list · <b>C</b> camera · <b>Click</b> the game to aim with the mouse<br><b>1</b> Blaster · <b>2</b> Grapple · <b>3</b> Goggles · <b>4</b> Elves · <b>5</b> Sleepy Dust · <b>6</b> Decoy · <b>Space</b> or <b>click</b> fires · <b>Q</b> Time Freeze · <b>T</b> dog biscuit';
    this.draw(true);
  }
  addJob(j) { j.working = 0; this.jobs.push(j); }
  // a glowing marker seen through walls while the goggles are on
  mark(pos, color, alive, size = 0.6, person = false) {
    const s = sprite(color, person ? 2.4 : 1.4, 1); s.material.depthTest = false; s.renderOrder = 9; s.visible = false; this.h.scene.add(s);
    this.marks.push({ s, pos, alive, size, person });
  }

  // ---------------------------------------------------- held gadgets (drawn in front of the camera)
  buildViewModels() {
    const cam = this.h.camera, flat = (c) => new THREE.MeshBasicMaterial({ color: c }), red = flat(0x8a1820), white = flat(0xb8b0a2), gold = flat(0x9a7a2a);
    const bl = new THREE.Group();
    for (let i = 0; i < 4; i++) { const seg = mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 14), i % 2 ? white : red, 0, 0, -0.05 - i * 0.06, bl); seg.rotation.x = Math.PI / 2; seg.castShadow = false; }
    const tip = mesh(new THREE.SphereGeometry(0.035, 12, 10), flat(0xffd070), 0, 0, -0.29, bl); tip.castShadow = false;
    const grip = mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), flat(0x2a1a10), 0, -0.09, 0.02, bl); grip.rotation.x = 0.3; grip.castShadow = false;
    const gr = new THREE.Group();
    const tube = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 14), gold, 0, 0, -0.17, gr); tube.rotation.x = Math.PI / 2; tube.castShadow = false;
    const hook = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI * 1.3), flat(0x8a1820), 0, 0.05, -0.38, gr); hook.rotation.y = Math.PI / 2; hook.castShadow = false;
    const g2 = mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), flat(0x2a1a10), 0, -0.09, 0.02, gr); g2.rotation.x = 0.3; g2.castShadow = false;
    for (const g of [bl, gr]) { g.rotation.y = 0.12; g.position.set(0.22, -0.2, -0.38); g.visible = false; g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.depthTest = true; } o.renderOrder = 20; }); cam.add(g); }
    this.vm = { blaster: bl, grapple: gr }; this.kick = 0;
    const lm = new THREE.LineBasicMaterial({ color: 0xffe0a0 }); this.rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lm); this.rope.visible = false; this.rope.frustumCulled = false; this.h.scene.add(this.rope);
  }
  equip(id) {
    const h = this.h;
    if (h.camMode !== 'fp') h.setView('fp');
    this.eq = this.eq === id ? null : id; h.ctx.sfx.tone(this.eq ? 900 : 500, 0.06, { gain: 0.05 });
    if (this.eq === 'blaster') h.ctx.ui.toast(`🎯 Ornament Blaster ready — aim at a glowing hook and ${this.touch() ? 'tap 🎯 FIRE' : 'press <b>Space</b> or click'}`, 2.2);
    if (this.eq === 'grapple') h.ctx.ui.toast(`🪝 Grapple ready — aim at a gold hook up high and ${this.touch() ? 'tap 🎯 FIRE' : 'press <b>Space</b> or click'}`, 2.2);
  }
  touch() { return document.body.classList.contains('touch'); }

  // ---------------------------------------------------- input
  key(code) {
    const n = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4, Numpad5: 5, Numpad6: 6 }[code];
    if (code === 'Space') { this.fire(); return true; }
    if (!n) return false;
    if (this.busy) return true;
    if (n === 1) this.equip('blaster');
    else if (n === 2) this.equip('grapple');
    else if (n === 3) this.toggleGoggles();
    else if (n === 4) this.sendElf();
    else if (n === 5) this.h.useGadget('dust');
    else if (n === 6) this.h.useGadget('decoy');
    this.draw(true); return true;
  }
  toggleGoggles() {
    const ui = this.h.ctx.ui;
    if (this.xrayT > 0) { this.xrayT = 0; return; }
    if (this.goggles <= 0) return ui.toast('Out of goggle batteries for this house', 1.4);
    this.goggles--; this.xrayT = 12; this.h.ctx.sfx.tone(300, 0.4, { gain: 0.06, glide: 1200 });
    ui.toast('🥽 ELF-VISION: everyone and everything hidden glows through the walls for 12 s', 2.4);
  }
  // pick what the reticle is on: a target for the blaster or a hook for the grapple (generous for kids: facing it is enough)
  pickAim(list, maxAng) {
    const cam = this.h.camera, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const fh = Math.atan2(fwd.x, fwd.z); let best = null, bs = 1e9;
    for (const t of list) {
      const d = new THREE.Vector3().subVectors(t.pos || t.anchor, cam.position), dist = d.length(); if (dist > 11 || dist < 0.3) continue;
      let ah = Math.atan2(d.x, d.z) - fh; ah = Math.abs(Math.atan2(Math.sin(ah), Math.cos(ah))); if (ah > maxAng) continue;
      if (this.h.rayDist(cam.position.x, cam.position.z, d.x / Math.hypot(d.x, d.z), d.z / Math.hypot(d.x, d.z), dist) < Math.hypot(d.x, d.z) - 0.6) continue;   // a wall in the way
      const s = d.normalize().angleTo(fwd) + dist * 0.02; if (s < bs) { bs = s; best = t; }
    }
    return best;
  }
  fire() {
    const h = this.h, ui = h.ctx.ui, sfx = h.ctx.sfx;
    if (this.busy || h.paused || h.finished || h.hidden) return;
    if (!this.eq) return ui.toast(`Pick a gadget first: ${this.touch() ? 'tap 🎯 Blaster or 🪝 Grapple at the bottom' : '<b>1</b> Blaster or <b>2</b> Grapple'}`, 1.8);
    if (h.camMode !== 'fp') h.setView('fp');
    if (this.eq === 'blaster') {
      if (this.cool > 0) return; this.cool = 0.28;
      const cam = h.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
      const from = new THREE.Vector3(0.22, -0.18, -0.6).applyMatrix4(cam.matrixWorld);
      const ball = mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshPhysicalMaterial({ color: BALL[Math.floor(Math.random() * BALL.length)], metalness: 0.6, roughness: 0.2, clearcoat: 1 }), from.x, from.y, from.z, h.scene); ball.castShadow = false;
      const tr = sprite(0xffe8b0, 0.3, 0.8); ball.add(tr);
      this.shots.push({ ball, v: dir.multiplyScalar(11).add(new THREE.Vector3(0, 1.2, 0)), life: 0, target: this.pickAim(this.targets.filter(t => !t.done), 0.3) });
      this.kick = 1; sfx.tone(260, 0.08, { type: 'triangle', gain: 0.08, glide: 120 }); sfx.noise(0.06, 2200, { gain: 0.05 });
      h.makeNoise(1.5, h.player.position.x, h.player.position.z);
    } else if (this.eq === 'grapple') {
      const hk = this.pickAim(this.hooks.filter(k => k.can()), 0.45);
      if (!hk) { const any = this.hooks.find(k => k.can()); return ui.toast(any ? `Face ${any.name} and fire — look for the gold hook ✦` : 'No hook to grapple to right now', 1.8); }
      this.zip = { hk, t: 0, phase: 'up', from: h.camera.position.clone(), q0: h.camera.quaternion.clone() }; this.busy = true;
      this.kick = 1; sfx.whoosh(); sfx.tone(900, 0.25, { gain: 0.06, glide: 300 }); h.makeNoise(3, h.player.position.x, h.player.position.z);
    }
  }

  // ---------------------------------------------------- elves
  sendElf() {
    const h = this.h, ui = h.ctx.ui, P = h.player.position;
    const busy = this.elves.filter(e => e.state !== 'gone').length;
    if (busy >= this.elfMax) return ui.toast(`All ${this.elfMax} elves are busy. They'll pop back when they finish.`, 1.8);
    const open = this.jobs.filter(j => j.left() - this.elves.filter(e => e.job === j && e.state !== 'gone').length > 0);
    if (!open.length) return ui.toast('🧝 Nothing for the elves to do here right now.', 1.6);
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    open.sort((a, b) => { const s = (j) => { const dx = j.x - P.x, dz = j.z - P.z, d = Math.hypot(dx, dz) || 1; return d - (dx * fx + dz * fz) / d * 3; }; return s(a) - s(b); });
    const job = open[0], g = makeElf(); g.scale.setScalar(0.85); g.position.set(P.x + fx * 0.6, 0, P.z + fz * 0.6); h.scene.add(g);
    const e = { g, job, state: 'run', path: h.nav(g.position, { x: job.x + rand(-0.4, 0.4), z: job.z + rand(-0.4, 0.4) }), t: 0, work: 0 };
    this.elves.push(e); this.burst(new THREE.Vector3(g.position.x, 0.6, g.position.z), 0x80ff90, 24); h.ctx.sfx.tone(1200, 0.1, { gain: 0.06 }); h.ctx.sfx.tone(1600, 0.1, { gain: 0.06, when: 0.1 });
    ui.toast(`🧝 An elf pops out of the sack: "${job.name}? On it!"`, 1.8);
  }
  updateElves(dt) {
    const h = this.h;
    for (const e of this.elves) {
      if (e.state === 'gone') continue; e.t += dt; const rig = e.g.userData.rig, P = e.g.position;
      if (e.state === 'run') {
        const w = e.path[0]; if (!w) { e.state = 'work'; e.work = 0; continue; }
        const dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz);
        if (d < 0.12) { e.path.shift(); continue; }
        const sp = 3.2 * dt; P.x += dx / d * Math.min(sp, d); P.z += dz / d * Math.min(sp, d); e.g.rotation.y = Math.atan2(dx, dz);
        const s = Math.sin(e.t * 18) * 0.7; rig.legs[0].rotation.x = s; rig.legs[1].rotation.x = -s; rig.arms[0].rotation.x = -s; rig.arms[1].rotation.x = s; P.y = Math.abs(Math.sin(e.t * 18)) * 0.05;
      } else if (e.state === 'work') {
        const others = this.elves.filter(o => o !== e && o.job === e.job && o.state === 'work' && o.work > 0).length;
        if (e.job.left() - others <= 0) { e.state = 'gone'; this.poof(e); continue; }
        e.work += dt; e.g.rotation.y = Math.atan2(e.job.x - P.x, e.job.z - P.z);
        rig.arms[1].rotation.x = -1.4 + Math.abs(Math.sin(e.t * 9)) * 1.2; rig.arms[0].rotation.x = -0.6; rig.legs.forEach(l => l.rotation.x = 0); P.y = Math.abs(Math.sin(e.t * 9)) * 0.03;
        if (Math.floor(e.t * 3) !== e._tk) { e._tk = Math.floor(e.t * 3); h.ctx.sfx.tone(1800 + Math.random() * 600, 0.03, { gain: 0.015 }); }
        h.makeNoise(1.2 * dt, P.x, P.z);
        if (e.work >= ELF_TIME) { e.work = 0; e.job.step(); this.burst(new THREE.Vector3(P.x, 0.8, P.z), 0x90ffa0, 10); }
      }
    }
    this.elves = this.elves.filter(e => e.state !== 'gone' || e.g.parent);
  }
  poof(e) { this.burst(new THREE.Vector3(e.g.position.x, 0.6, e.g.position.z), 0x80ff90, 22); this.h.scene.remove(e.g); this.h.ctx.sfx.tone(1500, 0.08, { gain: 0.05, glide: 800 }); }

  // ---------------------------------------------------- effects
  burst(pos, color, n = 20) {
    const N = n, geo = new THREE.BufferGeometry(), arr = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) { arr.set([pos.x, pos.y, pos.z], i * 3); vel.push(new THREE.Vector3(rand(-1, 1), rand(-0.2, 1.4), rand(-1, 1)).multiplyScalar(rand(0.8, 2.2))); }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.glow, color, size: 0.16, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    p.frustumCulled = false; this.h.scene.add(p); this.fx.push({ p, vel, t: 0 });
  }

  // ---------------------------------------------------- camera while zipping up the grapple line
  camHook(dt) {
    const z = this.zip; if (!z) return false;
    const h = this.h, cam = h.camera, k = z.hk; z.t += dt;
    if (z.phase === 'up') {
      const f = THREE.MathUtils.smootherstep(Math.min(1, z.t / 0.75), 0, 1);
      cam.position.lerpVectors(z.from, k.hang, f); cam.position.y += Math.sin(f * Math.PI) * 0.25;
      cam.lookAt(k.look); if (z.t >= 0.75) { z.phase = 'act'; z.t = 0; k.act(); h.ctx.sfx.bells(); }
    } else if (z.phase === 'act') {
      cam.position.copy(k.hang); cam.position.y += Math.sin(z.t * 6) * 0.01; cam.lookAt(k.look);
      if (z.t >= 1.1) { z.phase = 'down'; z.t = 0; z.top = cam.position.clone(); h.ctx.sfx.whoosh(); }
    } else {
      const f = THREE.MathUtils.smootherstep(Math.min(1, z.t / 0.6), 0, 1);
      cam.position.lerpVectors(z.top, z.from, f); cam.lookAt(k.look);
      if (z.t >= 0.6) { this.zip = null; this.busy = false; this.rope.visible = false; return false; }
    }
    const hand = new THREE.Vector3(0.24, -0.2, -0.6).applyMatrix4(cam.matrixWorld), a = this.rope.geometry.attributes.position;
    cam.updateMatrixWorld(); hand.set(0.24, -0.2, -0.6).applyMatrix4(cam.matrixWorld);
    a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, k.anchor.x, k.anchor.y, k.anchor.z); a.needsUpdate = true; this.rope.visible = z.phase !== 'down' || z.t < 0.3;
    return true;
  }

  // ---------------------------------------------------- every frame
  update(dt) {
    const h = this.h, fp = h.camMode === 'fp';
    this.cool = Math.max(0, this.cool - dt);
    // held gadget
    for (const id in this.vm) { const v = this.vm[id]; v.visible = !!(fp && (this.eq === id || (this.zip && id === 'grapple')) && !h.hidden); }
    this.kick = Math.max(0, this.kick - dt * 6); const v = this.vm[this.eq]; if (v) { v.position.z = -0.38 + this.kick * 0.06; v.rotation.x = this.kick * 0.25; v.position.y = -0.2 + Math.sin(h.t * 2) * 0.004; }
    // reticle + aim lock
    const aiming = fp && !!this.eq && !this.busy && !h.hidden;
    document.body.classList.toggle('aim', aiming);
    this.lock = aiming ? (this.eq === 'blaster' ? this.pickAim(this.targets.filter(t => !t.done), 0.3) : this.pickAim(this.hooks.filter(k => k.can()), 0.45)) : null;
    if (this.reticle) this.reticle.classList.toggle('lock', !!this.lock);
    // target glows pulse; hooks show when usable
    for (const t of this.targets) if (!t.done) t.glow.material.opacity = 0.55 + Math.sin(h.t * 5 + t.pos.x * 3) * 0.3 + (this.lock === t ? 0.4 : 0);
    for (const k of this.hooks) {
      if (!k.spr) { k.spr = sprite(0xffd060, 0.5); k.spr.position.copy(k.anchor); h.scene.add(k.spr);
        k.ring = mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 18), std(0xe0b840, { metalness: 0.9, roughness: 0.25 }), k.anchor.x, k.anchor.y, k.anchor.z, h.scene); }
      const on = k.can(); k.spr.visible = on; k.spr.material.opacity = 0.6 + Math.sin(h.t * 4) * 0.3 + (this.lock === k ? 0.4 : 0); k.spr.scale.setScalar(this.lock === k ? 0.75 : 0.5); k.ring.rotation.y += dt * 2;
    }
    // shots
    for (const s of this.shots) {
      s.life += dt; const b = s.ball.position;
      if (s.target && !s.target.done) { const want = new THREE.Vector3().subVectors(s.target.pos, b).normalize().multiplyScalar(Math.max(9, s.v.length())); s.v.lerp(want, Math.min(1, dt * 9)); }
      else s.v.y -= 7 * dt;
      b.addScaledVector(s.v, dt); s.ball.rotation.x += dt * 10;
      const hit = this.targets.find(t => !t.done && t.pos.distanceTo(b) < t.r);
      if (hit) { hit.hit(); s.dead = true; }
      else if (b.y < 0.07 || s.life > 2.2 || Math.abs(b.x) > h.W + 1 || Math.abs(b.z) > 8) {
        s.dead = true; if (b.y < 0.07) { h.ctx.sfx.tone(2400, 0.05, { gain: 0.04 }); h.makeNoise(4, b.x, b.z); this.burst(new THREE.Vector3(b.x, 0.1, b.z), 0xffffff, 6); }
      }
      if (s.dead) h.scene.remove(s.ball);
    }
    this.shots = this.shots.filter(s => !s.dead);
    // goggles
    if (this.xrayT > 0) { this.xrayT -= dt; if (this.xrayT <= 0) h.ctx.ui.toast('🥽 Goggles off', 0.9); }
    const xr = this.xrayT > 0;
    for (const mk of this.marks) { const on = xr && mk.alive(); mk.s.visible = on; if (on) { const p = mk.pos(); mk.s.position.set(p.x, mk.person ? 1.0 : (p.y || 0) + 0.25, p.z); mk.s.material.opacity = 0.85 + Math.sin(h.t * 6) * 0.15; mk.s.scale.setScalar((mk.person ? 2.4 : 1.4) * (1 + Math.sin(h.t * 5) * 0.12)); } }
    this.updateElves(dt);
    for (const f of this.fx) {
      f.t += dt; const a = f.p.geometry.attributes.position;
      f.vel.forEach((v, i) => { v.y -= 2.5 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }); a.needsUpdate = true;
      f.p.material.opacity = Math.max(0, 1 - f.t / 0.9); if (f.t > 0.9) h.scene.remove(f.p);
    }
    this.fx = this.fx.filter(f => f.t <= 0.9);
    this.draw();
  }
  // the six gadget cards at the bottom of the screen
  draw(force) {
    const h = this.h, kit = h.kitView(), G = h.ctx.G, out = this.elves.filter(e => e.state !== 'gone').length;
    const cards = [
      ['1', '🎯', 'Blaster', this.eq === 'blaster' ? 'ready!' : 'ornaments', this.eq === 'blaster', true],
      ['2', '🪝', 'Grapple', this.eq === 'grapple' ? 'ready!' : 'zip up high', this.eq === 'grapple', true],
      ['3', '🥽', 'Goggles', this.xrayT > 0 ? `${Math.ceil(this.xrayT)}s` : `×${this.goggles}`, this.xrayT > 0, this.goggles > 0 || this.xrayT > 0],
      ['4', '🧝', 'Elves', `${this.elfMax - out}/${this.elfMax} ready`, out > 0, out < this.elfMax],
      ['5', '✨', 'Sleepy Dust', kit.dust > 0 ? `×${kit.dust} free` : '🍬 15', false, kit.dust > 0 || G.canes >= 15],
      ['6', '🔔', 'Decoy', kit.decoy > 0 ? `×${kit.decoy} free` : '🍬 10', false, kit.decoy > 0 || G.canes >= 10],
    ];
    const sig = JSON.stringify(cards); if (!force && sig === this._sig) return; this._sig = sig;
    document.getElementById('gadgets').innerHTML = cards.map(([k, ic, name, sub, on, ok]) => `<div class="gd ${on ? 'on' : ''} ${ok ? '' : 'off'}"><span class="gk">${k}</span><span class="gi">${ic}</span><b>${name}</b><small>${sub}</small></div>`).join('');
  }
  dispose() { document.body.classList.remove('aim'); for (const id in this.vm) this.h.camera.remove(this.vm[id]); }
}
