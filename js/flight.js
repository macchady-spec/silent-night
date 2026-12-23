// Level 1: sleigh flight from the Nova Scotia coast to Maya's house.
import * as THREE from 'three';
import { TEX, M, mesh, rand, makeTeam, makePlane, makeGullFlock, candyCane, present, makeKrampus, makeDog, poseDog } from './models.js';

// Krampus's ride: a rattling sled pulled by Sprocket (who refuses to explain how he flies).
export function makeSledTeam() {
  const g = new THREE.Group(), sled = new THREE.Group(); g.add(sled);
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 });
  mesh(new THREE.BoxGeometry(1.7, 0.6, 3.2), wood, 0, 0.7, 0, sled);
  mesh(new THREE.BoxGeometry(1.5, 0.9, 0.3), wood, 0, 1.2, 1.5, sled).rotation.x = -0.2;
  for (const x of [-0.7, 0.7]) { mesh(new THREE.BoxGeometry(0.1, 0.1, 3.8), M.iron, x, 0.15, 0, sled); mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 12, Math.PI), M.iron, x, 0.55, -1.9, sled).rotation.y = Math.PI / 2; }
  const kr = makeKrampus(); kr.scale.setScalar(0.85); kr.position.set(0, 0.55, 0.6); kr.rotation.y = Math.PI; sled.add(kr);
  const loot = new THREE.Group(); sled.add(loot);
  for (let i = 0; i < 4; i++) { const b = present(0.4, 0.35, 0.4, [0x5a3a1a, 0x2a4a2a, 0x6a2a2a, 0x3a3a5a][i]); b.position.set(rand(-0.5, 0.5), 1.0 + (i > 1 ? 0.3 : 0), -0.9 + rand(-0.2, 0.2)); b.rotation.y = rand(0, 3); loot.add(b); }
  const dog = makeDog(0x3a3a3a); dog.scale.setScalar(2.2); dog.position.set(0, 0.2, -4.6); dog.rotation.y = Math.PI; g.add(dog);
  const rope = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.9, -1.8), new THREE.Vector3(0, 1.2, -3.8)]);
  g.add(new THREE.Line(rope, new THREE.LineBasicMaterial({ color: 0x6a5a40 })));
  const trail = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x60ff90, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  trail.scale.setScalar(3.5); trail.position.set(0, 0.5, 2.2); g.add(trail);
  g.scale.setScalar(2.1);
  return { group: g, update(t, speed = 1) { poseDog(dog, 'run', t * (0.6 + speed * 0.5)); sled.position.y = Math.sin(t * 3) * 0.08; sled.rotation.z = Math.sin(t * 2.3) * 0.04; trail.material.opacity = 0.4 + Math.sin(t * 10) * 0.2; } };
}
const RF = ['who', 'pos', 'yaw', 'pitch', 'roll', 'speed', 'boost', 'invuln', 'hearts', 'spotted', 'shake', 'team', 'camera', 'landing', 'done', 'canLand', 'heavy', 'fogD', '_stormMsg', 'inStorm'];

export function makeSnow(count, box, size, color = 0xffffff) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(count * 3), r = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = Math.random() * box[0]; p[i * 3 + 1] = Math.random() * box[1]; p[i * 3 + 2] = Math.random() * box[2]; r[i] = Math.random(); }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aRand', new THREE.BufferAttribute(r, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) }, uSize: { value: size }, uSpeed: { value: 3 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `uniform float uTime,uSize,uSpeed; uniform vec3 uCam,uBox; attribute float aRand; varying float vA;
      void main(){ vec3 p=position; p.y-=uTime*uSpeed*(0.6+aRand*0.8); p.x+=sin(uTime*0.8+aRand*30.)*1.2; p.z+=cos(uTime*0.6+aRand*20.)*1.2;
        p=mod(p-uCam,uBox)-uBox*0.5+uCam; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uSize*(0.4+aRand)*(300./-mv.z);
        vA=smoothstep(0.,0.15*uBox.z,-mv.z+2.)*0.9; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(uColor, vA*smoothstep(0.5,0.1,d)); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  return pts;
}

function glowSprite(color, scale, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(scale); return s;
}

const COAST_Z = -380, TOWN_Z0 = -520, TOWN_Z1 = -1750;
let TARGET = new THREE.Vector3(40, 2, -1620);

export class Flight {
  constructor(ctx) {
    this.ctx = ctx; const { G } = ctx; this.clockTicks = true;
    TARGET = new THREE.Vector3(...ctx.leg.target);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1c);
    this.fogBase = 0.0016; this.scene.fog = new THREE.FogExp2(0x0b1528, this.fogBase);
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 6000);
    this.t = 0; this.hearts = 3; this.boost = 1; this.spotted = 0; this.done = false; this.landing = null;
    this.startCanes = G.canes;
    this.buildSky(); this.buildWorld(); this.buildHazards();
    this.vs = G.mode === 'versus'; this.fogD = this.fogBase;
    this.snow = makeSnow(3500, [140, 80, 140], 0.45); this.scene.add(this.snow);
    if (this.vs) {
      this.riders = ['santa', 'krampus'].map((w, i) => this.mkRider(w, i ? 14 : -14)); this.order = [];
      this.use(this.riders[0]);
      ctx.ui.flightHUD(ctx.leg.name); ctx.ui.raceHUD(true);
      ctx.ui.toast(`🏁 RACE to ${ctx.leg.name}! First to land gets +30 points. Follow the golden beacon.`, 4);
    } else {
      this.mkRider('santa', 0, true);
      this.camera.position.copy(this.pos).add(new THREE.Vector3(0, 5, 15));
      ctx.ui.flightHUD(ctx.leg.name);
      ctx.ui.toast(`Fly to ${ctx.leg.name} — follow the golden beacon!` + (this.heavy > 0 ? ` The sleigh is loaded heavy: slower, and slower to climb.` : ''), 4);
    }
    ctx.sfx.setWind(0.5);
  }

  mkRider(who, dx, single) {
    const G = this.ctx.G, pk = G.pack && G.pack[who], w = pk ? pk.weight : 0;
    const r = { who, pos: new THREE.Vector3(...this.ctx.leg.from).add(new THREE.Vector3(dx, 0, 0)), yaw: this.ctx.leg.yaw || 0, pitch: 0, roll: 0, speed: 42, boost: 1, invuln: 0, hearts: 3, spotted: 0, shake: 0,
      landing: null, done: false, canLand: false, heavy: Math.max(0, Math.min(1, (w - 0.7) / 0.3)), fogD: this.fogBase, canes: G.vs ? G.vs[who].canes : G.canes };
    r.team = who === 'santa' ? makeTeam() : makeSledTeam(); this.scene.add(r.team.group);
    const key = new THREE.PointLight(0xffd8b0, 260, 30, 1.6); key.position.set(4, 7, 6); r.team.group.add(key);
    const rim = new THREE.PointLight(who === 'santa' ? 0x9fb8ff : 0x80ffa0, 200, 40, 1.6); rim.position.set(-6, 5, -14); r.team.group.add(rim);
    r.camera = single ? this.camera : new THREE.PerspectiveCamera(62, innerWidth / 2 / innerHeight, 0.5, 6000);
    r.camera.position.copy(r.pos).add(new THREE.Vector3(0, 5, 15));
    if (single) { for (const k of RF) if (k in r) this[k] = r[k]; return r; }
    return r;
  }
  use(r) { if (this.cur === r) return; if (this.cur) this.save(this.cur); for (const k of RF) this[k] = r[k]; this.ctx.G.canes = r.canes; this.cur = r; }
  save(r) { for (const k of RF) r[k] = this[k]; r.canes = this.ctx.G.canes; }
  mapKeys(k, who) {
    return who === 'santa' ? { KeyW: k.KeyW, KeyS: k.KeyS, KeyA: k.KeyA, KeyD: k.KeyD, ShiftLeft: k.ShiftLeft, KeyE: k.KeyE }
      : { KeyW: k.ArrowUp, KeyS: k.ArrowDown, KeyA: k.ArrowLeft, KeyD: k.ArrowRight, ShiftLeft: k.ShiftRight, KeyE: k.Enter || k.NumpadEnter };
  }
  render(renderer) {
    const w = innerWidth, h = innerHeight; renderer.setScissorTest(true);
    this.save(this.cur);
    this.riders.forEach((r, i) => {
      const x = i * w / 2; renderer.setViewport(x, 0, w / 2, h); renderer.setScissor(x, 0, w / 2, h);
      r.camera.aspect = (w / 2) / h; r.camera.updateProjectionMatrix();
      this.snow.material.uniforms.uCam.value.copy(r.camera.position); this.scene.fog.density = r.fogD;
      renderer.render(this.scene, r.camera);
    });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
  }

  buildSky() {
    const S = this.scene;
    const starGeo = new THREE.BufferGeometry(), sp = [];
    for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3(rand(-1, 1), rand(0.12, 1), rand(-1, 1)).normalize().multiplyScalar(4000); sp.push(v.x, v.y, v.z); }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    S.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 2.2, sizeAttenuation: false, fog: false })));
    this.moonDir = new THREE.Vector3(-0.45, 0.62, -1).normalize();
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.moon, fog: false, color: new THREE.Color(1.6, 1.55, 1.4) })); moon.material.toneMapped = false;
    moon.scale.setScalar(300); moon.position.copy(this.moonDir).multiplyScalar(3600); S.add(moon); this.moon = moon;
    const halo = glowSprite(0x8fa8ff, 1100, 0.18); halo.position.copy(moon.position); S.add(halo);
    const sun = new THREE.DirectionalLight(0x9db4ff, 1.4); sun.position.copy(this.moonDir).multiplyScalar(500); S.add(sun);
    S.add(new THREE.HemisphereLight(0x2a3d66, 0x0a0f18, 0.7));
  }

  buildWorld() {
    const S = this.scene;
    // ocean
    const water = new THREE.MeshStandardMaterial({ color: 0x081826, roughness: 0.32, metalness: 0.1, normalMap: TEX.water, normalScale: new THREE.Vector2(0.35, 0.35) });
    const sea = mesh(new THREE.PlaneGeometry(4000, 1400), water, 0, 0, 300); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = false; S.add(sea); this.water = water;
    // moon glitter path on the water
    // land with hills outside the town
    const geo = new THREE.PlaneGeometry(4000, 3000, 200, 150); geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i) - 1500 + COAST_Z + 1500 - 1500; // local z in [-1500,1500] → world via mesh offset
      const wz = pa.getZ(i) + (COAST_Z - 1500);
      let y = 2;
      const away = Math.max(0, Math.abs(x) - 320) / 200;
      y += Math.min(away, 1.5) * (30 + Math.sin(x * 0.01) * 25 + Math.cos(wz * 0.013) * 20) + Math.sin(x * 0.05) * Math.cos(wz * 0.04) * 2;
      if (wz > COAST_Z - 30) y = Math.min(y, 2 - (wz - COAST_Z + 30) * 0.25);
      pa.setY(i, y);
    }
    geo.computeVertexNormals();
    const land = mesh(geo, new THREE.MeshStandardMaterial({ map: TEX.snow, color: 0xb8c6dc, roughness: 0.85 }), 0, 0, COAST_Z - 1500); S.add(land);
    this.groundY = (x, z) => {
      if (z > COAST_Z) return 0;
      const away = Math.max(0, Math.abs(x) - 320) / 200;
      return 2 + Math.min(away, 1.5) * (30 + Math.sin(x * 0.01) * 25 + Math.cos(z * 0.013) * 20);
    };
    // coastal rocks + lighthouse
    const rock = new THREE.MeshStandardMaterial({ color: 0x6a7080, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 60; i++) { const r = rand(3, 10); const m = mesh(new THREE.DodecahedronGeometry(r, 1), rock, rand(40, 160), rand(-2, 2), COAST_Z + rand(-20, 30)); m.scale.y = rand(0.4, 0.8); m.rotation.y = rand(0, 6); S.add(m); }
    const lx = 95, lz = COAST_Z + 5; this.lighthouse = new THREE.Vector3(lx, 34, lz);
    const white = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.6 }), red = new THREE.MeshStandardMaterial({ color: 0xa01418, roughness: 0.5 });
    S.add(mesh(new THREE.CylinderGeometry(3.4, 5, 30, 32), white, lx, 16, lz));
    S.add(mesh(new THREE.CylinderGeometry(3.6, 3.6, 1, 32), M.iron, lx, 31.5, lz));
    S.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 4, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.8), toneMapped: false }), lx, 34, lz));
    S.add(mesh(new THREE.ConeGeometry(3.3, 3.2, 24), red, lx, 37.6, lz));
    const lhLight = new THREE.PointLight(0xffd8a0, 2000, 120, 1.6); lhLight.position.set(lx, 34, lz); S.add(lhLight);
    const lg = glowSprite(0xffe2b0, 40, 0.9); lg.position.set(lx, 34, lz); S.add(lg);
    // rotating beam (visible cone)
    const beamGeo = new THREE.ConeGeometry(30, 420, 32, 1, true); beamGeo.translate(0, -210, 0); beamGeo.rotateX(-Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe8b8, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.beam = new THREE.Mesh(beamGeo, beamMat); this.beam.position.set(lx, 34, lz); S.add(this.beam);
    // keeper's cottage
    S.add(mesh(new THREE.BoxGeometry(12, 7, 9), white, lx + 16, 4, lz + 2));
    // town
    this.buildTown();
  }

  buildTown() {
    const S = this.scene, houses = [];
    for (let z = TOWN_Z0; z > TOWN_Z1; z -= 34) for (let x = -300; x <= 300; x += 30) {
      if (Math.abs(x) < 12) continue; // main street
      if (Math.abs(x - 0) < 60 && Math.abs(z + 1050) < 50) continue; // town square
      if (Math.abs(x - TARGET.x) < 30 && Math.abs(z - TARGET.z) < 30) continue;
      if (Math.random() < 0.18) continue;
      houses.push({ x: x + rand(-4, 4), z: z + rand(-4, 4), w: rand(9, 13), d: rand(8, 11), h: rand(6, 10), rot: Math.random() < 0.5 ? 0 : Math.PI / 2 });
    }
    const n = houses.length;
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const tri = new THREE.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, 0.6); tri.lineTo(-0.5, 0);
    const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }); roofGeo.translate(0, 0, -0.5);
    const walls = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
    const roofs = new THREE.InstancedMesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0xe6eef8, roughness: 0.7 }), n);
    const chims = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ map: TEX.brick, roughness: 0.9 }), n);
    const pal = [0x8a2a22, 0xd8d4c8, 0x41566e, 0xc9a24a, 0x3c5e48, 0x6a3a5a, 0xe0dcd0];
    const winCount = n * 8, wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ toneMapped: false }), winCount);
    const lightsPer = 22, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), n * lightsPer);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    let wi = 0, bi = 0;
    const bulbCols = [[3, 0.3, 0.2], [3, 2, 0.6], [0.4, 0.9, 3], [0.4, 3, 0.8], [3, 2.6, 2]];
    houses.forEach((hs, i) => {
      q.setFromEuler(e.set(0, hs.rot, 0));
      m4.compose(new THREE.Vector3(hs.x, 2, hs.z), q, new THREE.Vector3(hs.w, hs.h, hs.d)); walls.setMatrixAt(i, m4);
      walls.setColorAt(i, col.setHex(pal[i % pal.length]).offsetHSL(0, 0, rand(-0.05, 0.05)));
      m4.compose(new THREE.Vector3(hs.x, 2 + hs.h, hs.z), q, new THREE.Vector3(hs.w * 1.12, hs.d * 0.9, hs.d * 1.05));
      // roof: shape width along local x is span across depth → rotate so ridge runs along width
      const rq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
      m4.compose(new THREE.Vector3(hs.x, 2 + hs.h, hs.z), rq, new THREE.Vector3(hs.d * 1.12, hs.d * 0.9, hs.w * 1.06)); roofs.setMatrixAt(i, m4);
      const cx = hs.w * 0.25, local = new THREE.Vector3(cx, 0, hs.d * 0.12).applyQuaternion(q);
      m4.compose(new THREE.Vector3(hs.x + local.x, 2 + hs.h, hs.z + local.z), q, new THREE.Vector3(1.4, hs.d * 0.55 + 2, 1.4)); chims.setMatrixAt(i, m4);
      for (const side of [-1, 1]) for (const fx of [-0.3, 0.3]) for (const fy of [0.3, 0.7]) {
        const lp = new THREE.Vector3(fx * hs.w, 2 + fy * hs.h, side * (hs.d / 2 + 0.05)).applyQuaternion(q);
        const wq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, side < 0 ? Math.PI : 0, 0)));
        m4.compose(new THREE.Vector3(hs.x + lp.x, lp.y, hs.z + lp.z), wq, new THREE.Vector3(1.3, 1.3, 1)); wins.setMatrixAt(wi, m4);
        const lit = Math.random() < 0.6; wins.setColorAt(wi, lit ? col.setRGB(3, 1.7 + rand(0, 0.5), 0.7) : col.setRGB(0.03, 0.04, 0.07)); wi++;
      }
      const lightsOn = Math.random() < 0.7;
      for (let k = 0; k < lightsPer; k++) {
        const side = k < lightsPer / 2 ? -1 : 1, f = (k % (lightsPer / 2)) / (lightsPer / 2 - 1) - 0.5;
        const lp = new THREE.Vector3(f * hs.w * 1.1, 2 + hs.h - 0.1 - Math.abs(Math.sin(f * 12)) * 0.3, side * hs.d * 0.56).applyQuaternion(q);
        m4.compose(new THREE.Vector3(hs.x + lp.x, lp.y, hs.z + lp.z), q, lightsOn ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(0, 0, 0)); bulbs.setMatrixAt(bi, m4);
        bulbs.setColorAt(bi, col.setRGB(...bulbCols[(k + i) % 5])); bi++;
      }
    });
    [walls, roofs, chims, wins, bulbs].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; S.add(m); });
    // town square + church
    const sqL = new THREE.PointLight(0xffa050, 1200, 120, 1.5); sqL.position.set(0, 25, -1050); S.add(sqL);
    const cw = new THREE.MeshStandardMaterial({ color: 0xe0ddd6, roughness: 0.7 });
    S.add(mesh(new THREE.BoxGeometry(16, 14, 30), cw, -90, 9, -1250)); S.add(mesh(new THREE.BoxGeometry(7, 26, 7), cw, -90, 15, -1232));
    S.add(mesh(new THREE.ConeGeometry(5.5, 22, 4), new THREE.MeshStandardMaterial({ color: 0x2a3440 }), -90, 39, -1232));
    // street lamps
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.7), toneMapped: false }), 80);
    for (let i = 0; i < 80; i++) { m4.makeTranslation((i % 2 ? 9 : -9), 8, TOWN_Z0 - i * 15); lamps.setMatrixAt(i, m4); }
    S.add(lamps);
    // target: Maya's house
    const T = TARGET, hw = 14, hd = 11, hh = 8;
    const house = new THREE.Group(); house.position.copy(T); S.add(house);
    house.add(mesh(new THREE.BoxGeometry(hw, hh, hd).translate(0, hh / 2, 0), new THREE.MeshStandardMaterial({ color: 0x3a5a7a, roughness: 0.8 })));
    const rf = mesh(roofGeo.clone(), new THREE.MeshStandardMaterial({ color: 0xeef3fa, roughness: 0.7 }), 0, hh, 0, house); rf.scale.set(hd * 1.12, hd * 0.9, hw * 1.08); rf.rotation.y = Math.PI / 2;
    this.chimney = new THREE.Vector3(T.x + 3.5, T.y + hh + 6.5, T.z + 1.5);
    house.add(mesh(new THREE.BoxGeometry(1.8, 7, 1.8), new THREE.MeshStandardMaterial({ map: TEX.brick }), 3.5, hh + 3, 1.5));
    for (let k = 0; k < 30; k++) { const s = glowSprite([0xff4030, 0xffc040, 0x40a0ff, 0x40ff80][k % 4], 1.6); s.position.set(-hw / 2 + k * hw / 29, hh - 0.2, hd / 2 + 0.4); house.add(s); }
    for (const [x, y] of [[-4, 2.5], [4, 2.5], [-4, 6], [4, 6]]) house.add(mesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, 0.45), toneMapped: false }), x, y, hd / 2 + 0.05));
    const beam = mesh(new THREE.CylinderGeometry(3, 3, 400, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 3.5, 200, 1.5, house);
    beam.castShadow = false; this.beacon = beam;
    this.ring = mesh(new THREE.TorusGeometry(26, 0.6, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.0, 0.3), toneMapped: false, fog: false }), 0, 0, 0); this.ring.position.copy(this.chimney).add(new THREE.Vector3(0, 10, 0)); this.ring.rotation.x = Math.PI / 2; S.add(this.ring);
    const mlight = new THREE.PointLight(0xffc060, 150, 50, 1.6); mlight.position.copy(this.chimney).add(new THREE.Vector3(0, 6, 8)); S.add(mlight);
  }

  buildHazards() {
    const S = this.scene;
    this.planes = [-260, -760, -1280].map((z, i) => { const p = makePlane(); p.userData.z = z; p.userData.y = 55 + i * 15; p.userData.dir = i % 2 ? 1 : -1; p.userData.x = rand(-400, 400); p.scale.setScalar(1.3); S.add(p); return p; });
    this.clouds = [[-60, 70, -560], [80, 60, -880], [-30, 75, -1180], [120, 85, -1420], [-150, 65, -330]].map(([x, y, z]) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.cloud, color: 0x3a4256, transparent: true, opacity: 0.8, depthWrite: false }));
        s.position.set(rand(-45, 45), rand(-15, 15), rand(-45, 45)); s.scale.setScalar(rand(70, 110)); g.add(s);
      }
      const L = new THREE.PointLight(0xb8c8ff, 0, 260, 1.2); g.add(L);
      g.userData = { L, next: rand(2, 6), flash: 0, r: 55 }; S.add(g); return g;
    });
    this.flocks = [[30, 45, -120], [-60, 50, -420], [60, 40, -700], [-20, 55, -980], [90, 50, -1350]].map(([x, y, z], i) => { const f = makeGullFlock(); f.position.set(x, y, z); f.userData.vx = i % 2 ? 14 : -14; S.add(f); return f; });
    this.canes = [];
    for (let i = 0; i < 50; i++) {
      const z = 60 - i * 33, x = Math.sin(i * 0.45) * 70 + (i > 30 ? TARGET.x * 0.5 : 0), y = 50 + Math.sin(i * 0.3) * 18;
      const c = candyCane(3); c.position.set(x, y, z); S.add(c); this.canes.push(c);
      const gl = glowSprite(0xff8080, 10, 0.5); c.add(gl);
    }
    this.stormZone = [-900, -1150];
  }

  forward() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }

  damage(msg) {
    if (this.invuln > 0) return;
    this.hearts--; this.invuln = 2; this.shake = 0.8;
    const nm = this.vs ? (this.who === 'santa' ? '🎅 ' : '👹 ') : '';
    this.ctx.sfx.hit(); if (!this.vs) this.ctx.ui.flash('#ff3030'); this.ctx.ui.toast(nm + msg, 2);
    if (this.hearts <= 0) {
      if (!this.vs) { this.done = true; return this.ctx.onCrash(); }
      this.done = 'crashed'; this.team.group.visible = false;
      this.ctx.ui.toast(`${nm}${this.who === 'santa' ? 'Santa' : 'Krampus'} crashed! The elves will tow them in, dead last.`, 3);
    }
  }

  update(dt, keys) {
    const { ui } = this.ctx; this.t += dt;
    this.water.normalMap.offset.set(this.t * 0.004, this.t * 0.006);
    this.snow.material.uniforms.uTime.value = this.t;
    this.animateWorld(dt);
    if (!this.vs) {
      this.team.update(this.t, this.speed / 42); this.snow.material.uniforms.uCam.value.copy(this.camera.position);
      if (this.landing) return this.updateLanding(dt);
      if (this.done) return;
      return this.updateRider(dt, keys);
    }
    const prompts = [], hud = [];
    for (const r of this.riders) {
      this.use(r); this.team.update(this.t, this.speed / 42);
      if (this.landing) this.updateLanding(dt);
      else if (!this.done) { this.updateRider(dt, this.mapKeys(keys, r.who)); if (this.canLand) prompts.push(r.who === 'santa' ? '🎅 <b>E</b> to land' : '👹 <b>Enter</b> to land'); }
      else if (this.done === 'crashed') { this.towT = (r.towT = (r.towT || 0) + dt); }
      this.save(r);
    }
    ui.prompt(prompts.join(' &nbsp;·&nbsp; '));
    ui.raceBar(this.riders.map(r => ({ who: r.who, hearts: r.hearts, boost: r.boost, canes: r.canes, dist: Math.round(Math.hypot(r.pos.x - TARGET.x, r.pos.z - TARGET.z)), done: r.done, place: this.order.indexOf(r.who), heavy: r.heavy })), this.ctx.G.night.clock);
    // a crashed rider is towed in once the other one is down (or after 20 s)
    for (const r of this.riders) if (r.done === 'crashed' && !this.order.includes(r.who) && (this.riders.every(q => q.done) || r.towT > 20)) this.order.push(r.who);
    if (!this.raceOver && this.riders.every(r => this.order.includes(r.who))) {
      this.raceOver = true; const crashed = this.riders.filter(r => r.done === 'crashed').map(r => r.who);
      this.riders.forEach(r => { this.ctx.G.vs[r.who].canes = r.canes; });
      setTimeout(() => this.ctx.onRaceDone({ order: this.order, crashed }), 600);
    }
  }
  animateWorld(dt) {
    const bAng = this.t * 0.7; this.bDir = new THREE.Vector3(Math.sin(bAng), -0.18, Math.cos(bAng)).normalize();
    this.beam.lookAt(this.beam.position.clone().add(this.bDir));
    this.planes.forEach(p => {
      const u = p.userData; u.x += u.dir * 70 * dt; if (Math.abs(u.x) > 600) u.x = -u.dir * 600;
      p.position.set(u.x, u.y + Math.sin(this.t * 0.3) * 3, u.z); p.rotation.y = u.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      u.strobe.visible = Math.floor(this.t * 1.4) % 2 === 0;
    });
    this.strikes = [];
    this.clouds.forEach(c => {
      const u = c.userData; u.next -= dt; u.flash = Math.max(0, u.flash - dt * 6);
      if (u.next <= 0) { u.next = rand(3, 7); u.flash = 1; this.strikes.push(c); }
      u.L.intensity = u.flash * 80000;
      c.children.forEach(s => { if (s.isSprite) s.material.color.setScalar(0.22 + u.flash * 1.2); });
    });
    this.flocks.forEach(f => {
      f.position.x += f.userData.vx * dt; if (Math.abs(f.position.x) > 260) f.userData.vx *= -1;
      f.rotation.y = f.userData.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
      f.userData.birds.forEach(b => { const a = Math.sin(this.t * 9 + b.userData.ph) * 0.7; b.userData.l.rotation.z = a; b.userData.r.rotation.z = -a; });
    });
    this.canes.forEach(c => { if (c.visible) c.rotation.y += dt * 2; });
    this.ring.rotation.z += dt; this.beacon.material.opacity = 0.06 + Math.sin(this.t * 3) * 0.025;
  }
  updateRider(dt, keys) {
    const { G, ui, sfx } = this.ctx, hv = this.heavy || 0;
    // controls
    const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const climb = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const boosting = (keys.ShiftLeft || keys.ShiftRight || keys.Space) && this.boost > 0.02;
    this.boost = Math.max(0, Math.min(1, this.boost + (boosting ? -0.35 * (1 + hv * 0.5) : 0.12) * dt));
    this.yaw += turn * 1.05 * dt;
    this.pitch += ((climb * 0.42 * (climb > 0 ? 1 - hv * 0.4 : 1)) - this.pitch) * Math.min(1, dt * 3);
    this.roll += ((turn * 0.55) - this.roll) * Math.min(1, dt * 4);
    this.speed += ((boosting ? 82 : 42) * (1 - hv * 0.18) - this.speed) * Math.min(1, dt * 2);
    // soft bounds: steer back toward the corridor
    const off = this.pos.x;
    if (Math.abs(off) > 420 || this.pos.z > 320 || this.pos.z < -1900) {
      const toC = Math.atan2(-(0 - this.pos.x), -(-900 - this.pos.z));
      let d = toC - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += Math.sign(d) * 1.2 * dt;
      if (!this.vs) ui.toast('Off course! Turning back…', 0.5);
    }
    this.pos.addScaledVector(this.forward(), this.speed * dt);
    const gy = this.groundY(this.pos.x, this.pos.z);
    if (this.pos.y < gy + 5) { this.pos.y = gy + 12; this.pitch = 0.3; this.damage('Crash landing! Pull up!'); }
    if (this.pos.y > 170) { this.pos.y = 170; }
    this.invuln -= dt;
    // move model
    const grp = this.team.group;
    grp.position.copy(this.pos); grp.rotation.set(this.pitch * 0.8, this.yaw, this.roll, 'YXZ');
    grp.visible = this.invuln > 0 ? Math.floor(this.t * 12) % 2 === 0 : true;
    // camera
    const fwdFlat = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const want = this.pos.clone().addScaledVector(fwdFlat, -15).add(new THREE.Vector3(0, 5 - this.pitch * 8, 0));
    this.camera.position.lerp(want, Math.min(1, dt * 4));
    if (this.shake > 0) { this.shake -= dt; this.camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(this.shake * 2)); }
    this.camera.lookAt(this.pos.clone().addScaledVector(fwdFlat, 14).add(new THREE.Vector3(0, 2.5, 0)));
    this.camera.fov += ((boosting ? 78 : 62) - this.camera.fov) * Math.min(1, dt * 3); this.camera.updateProjectionMatrix();
    if (!this.vs || this.who === 'santa') sfx.setWind(0.3 + (this.speed - 42) / 60);
    if (Math.random() < dt * (this.vs ? 0.7 : 1.5)) { if (this.who === 'santa') sfx.bells(); else sfx.chains(); }
    // storm zone (snowstorm): thicker fog + faster snow
    const inStorm = this.pos.z < this.stormZone[0] && this.pos.z > this.stormZone[1];
    const fogT = inStorm ? 0.0075 : this.fogBase;
    this.fogD += (fogT - this.fogD) * Math.min(1, dt); if (!this.vs) this.scene.fog.density = this.fogD;
    this.snow.material.uniforms.uSpeed.value = inStorm ? 14 : 4; this.inStorm = inStorm;
    if (inStorm && !this._stormMsg) { this._stormMsg = true; if (!this.vs) ui.toast('Snowstorm! Visibility down — follow Rudolph\'s nose.', 3); }
    const bDir = this.bDir;
    const toP = this.pos.clone().sub(this.lighthouse), dist = toP.length();
    if (dist < 420 && toP.normalize().dot(bDir) > Math.cos(0.085)) { this.spotted += dt * 1.6; if (this.spotted >= 1) { this.spotted = 0; G.canes = Math.max(0, G.canes - 20); sfx.bad(); ui.toast((this.vs ? (this.who === 'santa' ? '🎅 ' : '👹 ') : '') + 'Spotted by the lighthouse keeper! −20 candy canes', 2.5); if (!this.vs) ui.flash('#ffe0a0'); } }
    else this.spotted = Math.max(0, this.spotted - dt * 0.5);
    // planes
    this.planes.forEach(p => {
      if (p.position.distanceTo(this.pos) < 16) this.damage('Clipped an airliner! (Halifax Stanfield is not amused)');
    });
    // storm clouds + lightning
    this.strikes.forEach(c => {
      if (c.position.distanceTo(this.pos) < 300) sfx.thunder();
      if (c.position.distanceTo(this.pos) < c.userData.r) this.damage('Struck by lightning! Avoid the storm clouds.');
    });
    // gulls
    this.flocks.forEach(f => {
      if (f.position.distanceTo(this.pos) < 11 && this.invuln <= 0) { this.invuln = 1.2; G.canes = Math.max(0, G.canes - 10); sfx.bad(); if (!this.vs) ui.flash('#ffffff'); ui.toast((this.vs ? (this.who === 'santa' ? '🎅 ' : '👹 ') : '') + 'Seagull flock! Feathers everywhere. −10', 2); }
    });
    // candy canes
    this.canes.forEach(c => {
      if (!c.visible) return;
      if (c.position.distanceTo(this.pos) < 9) { c.visible = false; G.canes += 10; sfx.pickup(); if (!this.vs) ui.bump(); }
    });
    // landing check
    const horiz = Math.hypot(this.pos.x - this.chimney.x, this.pos.z - this.chimney.z), above = this.pos.y - this.chimney.y;
    const canLand = horiz < 34 && above < 40 && above > -4;
    if (!this.vs) ui.prompt(canLand ? 'Press <b>E</b> to land on the street' : '');
    this.canLand = canLand;
    if (canLand && keys.KeyE) this.startLanding();
    if (!this.vs) ui.updateFlight({ canes: G.canes, hearts: this.hearts, boost: this.boost, alt: Math.round(this.pos.y - gy), dist: Math.round(Math.hypot(this.pos.x - TARGET.x, this.pos.z - TARGET.z)), spotted: this.spotted, storm: inStorm, clock: G.night.clock });
  }

  onKey(code) {
    if (this.vs) { const r = code === 'KeyE' ? this.riders[0] : (code === 'Enter' || code === 'NumpadEnter') ? this.riders[1] : null; if (!r) return; const prev = this.cur; this.use(r); if (this.canLand && !this.landing && !this.done) this.startLanding(); this.use(prev); return; }
    if (code === 'KeyE' && this.canLand && !this.landing) this.startLanding();
  }
  startLanding() {
    this.landing = { t: 0, from: this.pos.clone(), yaw0: this.yaw, pitch0: this.pitch, off: this.vs ? (this.who === 'santa' ? -9 : 9) : 0 };
    if (!this.vs) this.ctx.ui.prompt(''); this.ctx.sfx.whoosh(); if (this.who === 'santa') this.ctx.sfx.bells();
    if (this.vs && this.order.length === 0) this.ctx.ui.toast(`${this.who === 'santa' ? '🎅 Santa' : '👹 Krampus'} is landing first!`, 2);
  }
  updateLanding(dt) {
    const L = this.landing; L.t += dt / 2.6; const k = Math.min(1, L.t), e = k * k * (3 - 2 * k);
    const dest = this.chimney.clone().add(new THREE.Vector3(-5 + (L.off || 0), -5.5, 3));
    this.pos.lerpVectors(L.from, dest, e); this.pos.y += Math.sin(e * Math.PI) * 6;
    this.yaw = L.yaw0 + (Math.atan2(Math.sin(-L.yaw0), Math.cos(-L.yaw0))) * e; this.pitch = L.pitch0 * (1 - e); this.roll *= 0.9;
    const grp = this.team.group; grp.visible = true; grp.position.copy(this.pos); grp.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');
    const camT = this.pos.clone().add(new THREE.Vector3(26 * Math.cos(e * 1.5), 12 + 6 * e, 26 * Math.sin(e * 1.5) + 8));
    this.camera.position.lerp(camT, Math.min(1, dt * 2)); this.camera.lookAt(this.pos);
    if (L.t > 1.6 && !this.done) { this.done = true; if (this.vs) { if (!this.order.includes(this.who)) this.order.push(this.who); } else this.ctx.onLanded(); }
  }
}
