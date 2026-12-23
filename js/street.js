// The street: pick which house to hit next, or leave for the next town. The clock keeps running.
import * as THREE from 'three';
import { TEX, M, mesh, rand, makeTeam, makeDog } from './models.js';
import { makeSnow } from './flight.js';
import { LAYOUTS } from './layouts.js';

const HX = [-27, -9, 9, 27], HZ = -11;

function glow(color, scale, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(scale); return s;
}
function nameSign(text, sub, color) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = 'rgba(14,10,8,0.78)'; g.beginPath(); g.roundRect(8, 8, 752, 176, 26); g.fill();
  g.strokeStyle = color; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#f6ead2'; g.font = 'bold 72px Georgia'; g.textAlign = 'center'; g.fillText(text, 384, 92);
  g.fillStyle = color; g.font = 'bold 44px Georgia'; g.fillText(sub, 384, 156);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(7, 1.75, 1); return s;
}

export function makeHouseExt(fam) {
  const W = LAYOUTS[fam.layout || 0].W, g = new THREE.Group(), w = 6 + W * 0.45, d = 8, h = 4.0 + (W - 8) * 0.35;
  const wall = new THREE.MeshStandardMaterial({ color: fam.color, roughness: 0.8 });
  mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), wall, 0, 0, 0, g);
  const trim = new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.6 });
  for (let y = 0.4; y < h; y += 0.45) mesh(new THREE.BoxGeometry(w + 0.04, 0.05, d + 0.04), new THREE.MeshStandardMaterial({ color: new THREE.Color(fam.color).multiplyScalar(0.8), roughness: 0.9 }), 0, y, 0, g);
  const tri = new THREE.Shape(); tri.moveTo(-d / 2 - 0.6, 0); tri.lineTo(d / 2 + 0.6, 0); tri.lineTo(0, 3.4); tri.lineTo(-d / 2 - 0.6, 0);
  const roof = mesh(new THREE.ExtrudeGeometry(tri, { depth: w + 1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: 0.75 }), -w / 2 - 0.5, h, 0, g);
  roof.rotation.y = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.9, 3.4, 0.9), new THREE.MeshStandardMaterial({ map: TEX.brick, roughness: 0.9 }), w * 0.28, h + 2.2, -0.8, g);
  mesh(new THREE.BoxGeometry(1.1, 0.25, 1.1), trim, w * 0.28, h + 3.95, -0.8, g);
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, 0.45), toneMapped: false });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10141e, roughness: 0.2, metalness: 0.3 });
  const wins = [];
  for (const [x, y] of [[-3.6, 1.6], [3.6, 1.6], [-3.6, 3.4], [3.6, 3.4], [0, 3.4]]) {
    const m = mesh(new THREE.PlaneGeometry(1.3, 1.3), Math.random() < 0.3 ? lit : dark, x, y, d / 2 + 0.02, g); wins.push(m);
    mesh(new THREE.BoxGeometry(1.5, 0.1, 0.12), trim, x, y - 0.7, d / 2 + 0.05, g); mesh(new THREE.BoxGeometry(1.5, 0.1, 0.12), trim, x, y + 0.7, d / 2 + 0.05, g);
    mesh(new THREE.BoxGeometry(0.06, 1.3, 0.05), trim, x, y, d / 2 + 0.04, g); mesh(new THREE.BoxGeometry(1.3, 0.06, 0.05), trim, x, y, d / 2 + 0.04, g);
  }
  mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x5a1a1a, roughness: 0.5 }), 0, 1.1, d / 2 + 0.05, g);
  mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 20), new THREE.MeshStandardMaterial({ color: 0x1a4a22, roughness: 0.9 }), 0, 1.6, d / 2 + 0.15, g);
  mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb01020 }), 0, 1.3, d / 2 + 0.22, g);
  const porch = glow(0xffc070, 2.4, 0.9); porch.position.set(-0.9, 2.3, d / 2 + 0.3); g.add(porch);
  const cols = [[3, 0.3, 0.2], [3, 2, 0.6], [0.4, 0.9, 3], [0.4, 3, 0.8]];
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), 26);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < 26; i++) { const x = -w / 2 + i * w / 25; m4.makeTranslation(x, h - 0.15 - Math.abs(Math.sin(i * 0.8)) * 0.18, d / 2 + 0.6); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, c.setRGB(...cols[i % 4])); }
  g.add(bulbs);
  for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0e8f4, roughness: 0.9 }), s * 4.2, 0, d / 2 + 1.2, g); b.scale.set(1.3, 0.7, 0.8); }
  g.userData = { wins, lit, dark };
  return g;
}

export class Street {
  constructor(ctx) {
    this.ctx = ctx; const st = ctx.street; this.st = st; this.isSanta = ctx.G.mode !== 'krampus'; this.vs = ctx.G.mode === 'versus'; this.clockTicks = true;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0x0a1224); S.fog = new THREE.FogExp2(0x0e1830, 0.012);
    this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);
    this.t = 0;
    const sp = []; for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3(rand(-1, 1), rand(0.08, 1), rand(-1, 0.3)).normalize().multiplyScalar(400); sp.push(v.x, v.y, v.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: false, fog: false })));
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.moon, fog: false, color: new THREE.Color(1.5, 1.45, 1.3) })); moon.material.toneMapped = false; moon.scale.setScalar(40); moon.position.set(-120, 140, -300); S.add(moon);
    S.add(new THREE.HemisphereLight(0x5a70b0, 0x101420, 1.0));
    const ml = new THREE.DirectionalLight(0xa8bcff, 1.6); ml.position.set(-30, 40, 20); ml.castShadow = true; ml.shadow.mapSize.set(2048, 2048);
    Object.assign(ml.shadow.camera, { left: -45, right: 45, top: 30, bottom: -30, near: 1, far: 120 }); S.add(ml);
    const ground = mesh(new THREE.PlaneGeometry(300, 200), new THREE.MeshStandardMaterial({ map: TEX.snow, color: 0xb8c6dc, roughness: 0.85 }), 0, 0, 0, S); ground.rotation.x = -Math.PI / 2;
    const road = mesh(new THREE.PlaneGeometry(300, 7), new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.6 }), 0, 0.02, 1, S); road.rotation.x = -Math.PI / 2;
    for (let x = -120; x < 120; x += 6) { const l = mesh(new THREE.PlaneGeometry(2.5, 0.18), new THREE.MeshStandardMaterial({ color: 0xc8b060, roughness: 0.6 }), x, 0.03, 1, S); l.rotation.x = -Math.PI / 2; }
    const bank = new THREE.MeshStandardMaterial({ color: 0xe4ecf8, roughness: 0.9 });
    for (let x = -110; x < 110; x += 3) for (const z of [-3.2, 5.2]) { const b = mesh(new THREE.SphereGeometry(rand(0.8, 1.3), 10, 8), bank, x + rand(-1, 1), 0, z + rand(-0.3, 0.3), S); b.scale.y = 0.45; }
    // the houses
    this.houses = st.houses.map((fam, i) => {
      const h = makeHouseExt(fam); h.position.set(HX[i], 0, HZ); S.add(h);
      const state = ctx.G.night.houses[`${ctx.streetIdx}-${i}`];
      if (state === 'busted') h.userData.wins.forEach(w => w.material = h.userData.lit);
      if (state === 'done') h.userData.wins.forEach(w => w.material = h.userData.dark);
      const nn = fam.kids.filter(k => k.nice).length;
      const sign = nameSign(`The ${fam.family}s`, state === 'done' ? '✓ done' : state === 'busted' ? 'BUSTED' : `${nn} nice · ${fam.kids.length - nn} naughty`, state === 'busted' ? '#ff7060' : state === 'done' ? '#9ff0a0' : '#e8c070');
      sign.position.set(HX[i], 10.5, HZ + 2); S.add(sign);
      return h;
    });
    // distant houses across the street
    for (let i = 0; i < 4; i++) { const h = makeHouseExt({ color: [0x41566e, 0x6a3a5a, 0x8a2a22, 0x3c5e48][i] }); h.position.set([-62, 62, -80, 80][i], 0, -14 - (i > 1 ? 6 : 0)); S.add(h); }
    // lamps
    for (let x = -36; x <= 36; x += 18) {
      mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 8), M.iron, x, 2.5, 4.6, S);
      const gl = glow(0xffc070, 3.5); gl.position.set(x, 5.1, 4.6); S.add(gl);
      mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 0.8), toneMapped: false }), x, 5.05, 4.6, S);
    }
    for (const x of [-18, 18]) { const L = new THREE.PointLight(0xffb060, 80, 30, 1.6); L.position.set(x, 5, 4.6); S.add(L); }
    // ride
    if (this.isSanta) { this.team = makeTeam(); this.team.group.position.set(46, 0.9, 1); this.team.group.rotation.y = Math.PI / 2; this.team.group.scale.setScalar(0.9); S.add(this.team.group); }
    if (!this.isSanta || this.vs) {
      const sled = new THREE.Group(); sled.position.set(this.vs ? -44 : 44, 0, 1.5); if (this.vs) sled.rotation.y = Math.PI; S.add(sled);
      const wood = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 });
      mesh(new THREE.BoxGeometry(3.2, 0.5, 1.6), wood, 0, 0.6, 0, sled).rotation.z = 0.05;
      for (const z of [-0.7, 0.7]) mesh(new THREE.TorusGeometry(1.7, 0.06, 6, 24, Math.PI * 0.6), M.iron, 0, 1.5, z, sled).rotation.z = Math.PI * 1.2;
      mesh(new THREE.BoxGeometry(0.5, 0.6, 1.4), wood, -1.4, 1.1, 0, sled).rotation.z = -0.2;
      this.sprocket = makeDog(0x3a3a3a); this.sprocket.position.set(2.6, 0, 0); this.sprocket.rotation.y = Math.PI / 2; sled.add(this.sprocket);
      this.sledName = nameSign('Sprocket', 'Krampus\'s dog', '#80ffb0'); this.sledName.scale.set(4, 1, 1); this.sledName.position.set(2.6, 2, 0); sled.add(this.sledName);
    }
    this.snow = makeSnow(2500, [80, 30, 60], 0.35); S.add(this.snow);
    const open = st.houses.findIndex((h, i) => !ctx.G.night.houses[`${ctx.streetIdx}-${i}`]);
    this.sel = Math.max(0, open);
    this.camera.position.set(HX[this.sel], 7, 12); this.look = new THREE.Vector3(HX[this.sel], 3, HZ);
    ctx.ui.streetHUD(this.isSanta); if (this.vs) ctx.ui.vsScore(ctx.G.vs); this.refresh();
    ctx.sfx.setWind(0.2);
  }
  nextLabel() { const last = this.ctx.streetIdx >= this.ctx.lastStreet; return last ? 'Finish the night' : this.isSanta ? 'Fly to the next town' : 'Sled to the next town'; }
  refresh() {
    const k = `${this.ctx.streetIdx}-${this.sel}`, ui = this.ctx.ui;
    ui.streetCard(this.st.houses[this.sel], this.ctx.G.night.houses[k], this.isSanta, this.nextLabel());
    document.getElementById('sEnter').onclick = () => this.onKey('KeyE');
    document.getElementById('sLeave').onclick = () => this.onKey('KeyT');
    document.getElementById('sShop').onclick = () => this.onKey('KeyU');
  }
  onKey(code) {
    if (this.vs && (code === 'Enter' || code === 'NumpadEnter')) code = 'KeyE';
    if (this.done || this.paused) return;
    const n = this.st.houses.length;
    if (code === 'ArrowLeft' || code === 'KeyA') { this.sel = (this.sel + n - 1) % n; this.refresh(); this.ctx.sfx.tone(700, 0.08, { gain: 0.06 }); }
    if (code === 'ArrowRight' || code === 'KeyD') { this.sel = (this.sel + 1) % n; this.refresh(); this.ctx.sfx.tone(700, 0.08, { gain: 0.06 }); }
    if (code === 'KeyE' || code === 'Enter') {
      if (this.ctx.G.night.houses[`${this.ctx.streetIdx}-${this.sel}`]) return this.ctx.ui.toast('You already did that house — pick another', 1.5);
      this.done = true; this.ctx.sfx.whoosh(); this.ctx.onEnter(this.sel);
    }
    if (code === 'KeyT') { this.done = true; this.ctx.onLeave(); }
    if (code === 'KeyU' && this.vs) return this.ctx.ui.toast('The Elf Workshop is for 1-player nights. In head-to-head, canes buy spare gadgets in the houses.', 2.6);
    if (code === 'KeyU') { this.paused = true; this.ctx.ui.shop(this.ctx.G, () => { this.paused = false; }); }
  }
  update(dt) {
    this.t += dt;
    const x = HX[this.sel];
    this.camera.position.lerp(new THREE.Vector3(x * 0.85, 6, 24), Math.min(1, dt * 2.5));
    this.look.lerp(new THREE.Vector3(x, 1.2, HZ), Math.min(1, dt * 2.5));
    this.camera.lookAt(this.look);
    this.snow.material.uniforms.uTime.value = this.t; this.snow.material.uniforms.uCam.value.copy(this.camera.position);
    if (this.team) this.team.update(this.t * 0.15, 0.3);
    this.houses.forEach((h, i) => { h.scale.setScalar(1 + (i === this.sel ? 0.03 + Math.sin(this.t * 3) * 0.01 : 0)); });
    const G = this.ctx.G, done = this.st.houses.filter((h, i) => G.night.houses[`${this.ctx.streetIdx}-${i}`]).length;
    this.ctx.ui.updateStreet({ canes: G.canes, clock: G.night.clock, town: this.st.town, street: this.st.street, doneCount: done, total: this.st.houses.length });
  }
}
