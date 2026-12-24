// One family's whole house as a cutaway dollhouse, built from a floor plan (layouts.js). Santa delivers, Krampus raids the naughty kids.
// Stealth: noise wakes sleepers, awake people (and cats) see in cones, hide spots make you invisible, kids leave Santa traps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEX, M, mesh, rand, present, candyCane, canvasTex, makeSanta, makeKrampus, makeDog, poseDog, makeCat, poseCat, makeKid, makeAdult } from './models.js';
import { GIFTS } from './night.js';
import { LAYOUTS, kidCap } from './layouts.js';
import { setupMission } from './missions.js';
import { Spy } from './spy.js';

const WH = 1.3, WF = 2.9, WT = 0.2;   // WH = cutaway wall height (map views), WF = full height (first person)
let CUR = null;   // the house being played (rooms + doors for path-finding)

function roomAt(x, z) {
  if (z > -1 && z < 1) return 'hall';
  for (const r of CUR.rooms) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.id;
  return 'hall';
}
function navPath(a, b) {
  const ra = roomAt(a.x, a.z), rb = roomAt(b.x, b.z);
  if (ra === rb) return [{ x: b.x, z: b.z }];
  const leg = (id) => { if (id === 'hall') return []; const R = CUR.byId[id]; return [{ x: R.door, z: R.s * 1.8 }, { x: R.door, z: 0 }]; };
  return [...leg(ra), ...leg(rb).reverse(), { x: b.x, z: b.z }];
}
// a wall-anchored frame: u runs along the wall, v goes into the room
function frame(wx, wz, nx, nz) {
  const tx = nz, tz = -nx;
  return { wx, wz, nx, nz, tx, tz, ry: Math.atan2(nx, nz), P(u, v) { return { x: wx + tx * u + nx * v, z: wz + tz * u + nz * v }; } };
}
function rayBox(ox, oz, dx, dz, b) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, d, lo, hi] of [[ox, dx, b.x0, b.x1], [oz, dz, b.z0, b.z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; }
    let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
  }
  if (t0 > t1 || t1 < 0 || t0 <= 0.001) return Infinity;
  return t0;
}
const labelCache = {};
function textSprite(text, color = '#fff', w = 1.2, font = 'bold 64px Georgia') {
  const key = text + color + font;
  if (!labelCache[key]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.75)';
    g.strokeText(text, 256, 64); g.fillStyle = color; g.fillText(text, 256, 64);
    labelCache[key] = new THREE.CanvasTexture(c); labelCache[key].colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelCache[key], transparent: true, depthWrite: false, depthTest: false }));
  s.scale.set(w, w / 4, 1); s.renderOrder = 10; return s;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });

const PF = ['who', 'isSanta', 'keyAct', 'player', 'pScale', 'fill', 'marker', 'hidden', 'hidePrev', 'camo', 'stunT', 'near', 'kit', 'walkT', '_lastStep', '_lastThud', '_creak', 'sackProp', 'noise', 'treats', '_lastBite'];

export class House {
  constructor(ctx) {
    this.ctx = ctx; const G = ctx.G; this.fam = ctx.family; this.vs = G.mode === 'versus'; this.isSanta = G.mode !== 'krampus';
    this.up = G.upgrades || {};
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x070a12);
    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
    this.t = 0; this.time = 0; this.colliders = []; this.inter = []; this.npcs = [];
    this.noise = 0; this.freezeT = 0; this.stunT = 0; this.treats = (this.up.tin ? 4 : 2) + (this.packOf()?.treats || 0); this.finished = false; this.paused = false;
    this.hidden = null; this.keyAct = 'E'; this.camMode = 'house'; this.sens = ctx.alert ? 1.35 : 1;
    const extra = this.up.pockets ? 1 : 0;
    this.kit = { camo: 1 + extra, dust: 1 + extra, decoy: 1 + extra }; this.camo = 0; this.clouds = []; this.decoys = [];
    this.hides = []; this.creaks = []; this.squeaks = []; this.traps = []; this.goldSpots = []; this.kidBeds = []; this.letterSpots = {}; this.wander = [];
    this.flags = { cookies: 0, believers: [], seen: false, woke: false, socks: false, gifts: {}, stock: {}, stolen: {}, letters: {}, wrongGift: 0, listRight: 0, listWrong: 0, niceStolen: 0, golden: false, disarmed: 0, sprung: 0 };
    this.kids = this.fam.kids;
    this.tasks = new Set(this.vs || !this.fam.tasks ? ['letters', 'gifts', 'stockings', 'cookies'] : this.fam.tasks);   // which classic jobs this house has
    if ((this.vs || !this.isSanta) && this.packOf('krampus')?.socks) this.flags.socks = true;
    this.buildLayout(); CUR = this;
    this.buildShell(); this.buildRooms(); this.buildLiving(); this.buildHall(); this.buildTraps(); this.buildGolden();
    this.buildPeople(); this.buildPets();
    if (this.vs) { this.pls = ['santa', 'krampus'].map(w => this.mkPlayer(w)); this.use(this.pls[0]); } else this.buildPlayer();
    this.buildMarks(); this.setupInteractables(); this.mission = setupMission(this); this.nav = navPath;
    if (!this.vs && this.isSanta) { this.spy = new Spy(this); this.sens *= 0.75; }     // Agent Claus: spy kit, elves, gentler grown-ups
    this.missions = [this.mission, ...(this.spy ? this.spy.missions : [])].filter(Boolean);
    this.kidCheckT = rand(28, 40); this.parentTripT = rand(60, 80);
    this.camLook = new THREE.Vector3(0, 0, -0.5); this.camera.position.set(0, 11.5 + this.W * 0.75, 9 + this.W * 0.5);
    this.yaw = this.player.rotation.y; this.pitch = -0.12; this.buildMap();
    ctx.ui.houseHUD(this.isSanta, `The ${this.fam.family}s · ${this.layoutName}`); this.setView(this.vs ? 'house' : 'fp');
    this.updateObjectives(); if (!this.vs) { this.buildGadgets(); if (this.spy) this.spy.hud(); else ctx.ui.gadgets(this.kitView(), G.canes); } else ctx.ui.vsHouse(true);
    if (ctx.soot) this.makeNoise(ctx.soot * 18, this.HEARTH.x, this.HEARTH.z);
    const intro = [];
    if (this.traps.length) intro.push(`🔔 The kids set ${this.traps.length} Santa trap${this.traps.length > 1 ? 's' : ''}`);
    if (this.cat) intro.push(`🐈 Watch out for ${this.cat.name} the cat`);
    const go = () => { this.paused = false; if (intro.length) ctx.ui.toast(intro.join(' · '), 3.2); };
    const brief = () => { this.paused = true; ctx.ui.brief(this.briefing(), this.vs ? 'versus' : this.isSanta ? 'santa' : 'krampus', go); };
    if (this.vs && !G.vsTutorialSeen) { G.vsTutorialSeen = true; this.paused = true; ctx.ui.vsHowto(brief); }
    else if (!this.vs && !G.tutorialSeen) { G.tutorialSeen = true; this.paused = true; ctx.ui.howto(this.isSanta, brief); }
    else brief();
  }

  // ---------------------------------------------------------------- floor plan
  buildLayout() {
    const L = LAYOUTS[this.fam.layout ?? 0], W = this.W = L.W; this.layoutName = L.name;
    const rows = { top: [...L.top], bottom: [...L.bottom] };
    if (this.fam.mirror) { rows.top.reverse(); rows.bottom.reverse(); }
    this.rooms = []; this.byId = {};
    for (const [row, s] of [['top', -1], ['bottom', 1]]) {
      let x = -W;
      rows[row].forEach(([type, w], i) => {
        const r = { id: row + i, type, w, s, x0: x, x1: x + w, z0: s < 0 ? -7 : 1, z1: s < 0 ? -1 : 7, cx: x + w / 2 };
        r.F = frame(r.cx, s * 7, 0, -s); r.door = r.cx; r.depth = 6;
        this.rooms.push(r); this.byId[r.id] = r; x += w;
      });
    }
    const liv = this.living = this.rooms.find(r => r.type === 'living'), zc = (liv.z0 + liv.z1) / 2;
    if (liv.x0 <= -W + 0.01) { liv.FP = frame(-W, zc, 1, 0); liv.depthN = liv.w; liv.door = liv.x1 - 1.4; }
    else if (liv.x1 >= W - 0.01) { liv.FP = frame(W, zc, -1, 0); liv.depthN = liv.w; liv.door = liv.x0 + 1.4; }
    else { liv.FP = liv.F; liv.depthN = 6; liv.door = liv.x1 - 1.4; }
    const FP = liv.FP;
    this.HEARTH = FP.P(0, 1.25); this.GIFT = FP.P(2.0, 0.65); this.livingMid = FP.P(1.0, 3.0); this.chimneyPt = FP.P(0, 0.2);
    // kids into kid rooms, one per room first, then doubling up
    const kr = this.rooms.filter(r => r.type === 'kid'); kr.forEach(r => r.kids = []);
    let ki = 0;
    for (const k of this.kids) {
      let tries = 0; while (kr[ki % kr.length].kids.length >= kidCap(kr[ki % kr.length].w) && tries++ < 10) ki++;
      kr[ki % kr.length].kids.push(k); k._room = kr[ki % kr.length]; ki++;
    }
  }

  addCol(x0, x1, z0, z1, o = {}) { const c = { x0, x1, z0, z1, cover: false, wall: false, ...o }; this.colliders.push(c); return c; }
  box(w, h, d, mat, x, y, z, round = 0) { return mesh(round ? new RoundedBoxGeometry(w, h, d, 2, round) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, this.scene); }
  // a box placed in a wall frame: du along the wall, dv into the room
  fbox(F, u, v, du, dv, h, mat, y = h / 2, col = null, round = 0, rot = 0) {
    const p = F.P(u, v), m = mesh(round ? new RoundedBoxGeometry(du, h, dv, 2, round) : new THREE.BoxGeometry(du, h, dv), mat, p.x, y, p.z, this.scene);
    m.rotation.y = F.ry + rot;
    if (col) { const hx = Math.abs(F.tx) * du / 2 + Math.abs(F.nx) * dv / 2, hz = Math.abs(F.tz) * du / 2 + Math.abs(F.nz) * dv / 2; this.addCol(p.x - hx, p.x + hx, p.z - hz, p.z + hz, col); }
    return m;
  }
  fput(F, obj, u, v, y = 0, rot = 0) { const p = F.P(u, v); obj.position.set(p.x, y, p.z); obj.rotation.y = F.ry + rot; this.scene.add(obj); return obj; }
  addHide(id, name, p, pose, ry = 0) { this.hides.push({ id, name, x: p.x, z: p.z, pose, ry }); }
  addSqueak(p, kind = 'toy') {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = rand(0, 6); this.scene.add(g);
    if (kind === 'duck') { mesh(new THREE.SphereGeometry(0.1, 12, 10), std(0xffd020, { roughness: 0.3 }), 0, 0.08, 0, g).scale.set(1.2, 0.8, 1); mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xffd020, { roughness: 0.3 }), 0.08, 0.17, 0, g); mesh(new THREE.ConeGeometry(0.025, 0.06, 6), std(0xff7a10), 0.15, 0.17, 0, g).rotation.z = -Math.PI / 2; }
    else { const c = [0xff4060, 0x40c0ff, 0x80e040][Math.floor(rand(0, 3))]; mesh(new THREE.TorusGeometry(0.08, 0.035, 8, 16), std(c, { roughness: 0.35 }), 0, 0.04, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xffffff, { roughness: 0.3 }), 0, 0.07, 0, g); }
    this.squeaks.push({ x: p.x, z: p.z, cool: 0, g });
  }

  buildShell() {
    const S = this.scene, W = this.W;
    const paper = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#e2d6bc'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(160,120,80,0.10)'; g.fillRect(x, 0, 12, h); }
      g.fillStyle = 'rgba(120,40,40,0.18)'; for (let y = 16; y < h; y += 32) for (let x = 22; x < w; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    }, [4, 1]);
    const side = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.85, color: new THREE.Color(0xffffff).lerp(new THREE.Color(this.fam.color), 0.18) });
    const cap = std(0x3a2418), outer = std(this.fam.color, { roughness: 0.8 });
    const wallMats = [side, side, cap, side, side, side];
    const segs = (a0, a1, gaps) => { const out = []; let s = a0; for (const [g0, g1] of [...gaps].sort((a, b) => a[0] - b[0])) { if (g0 > s) out.push([s, g0]); s = Math.max(s, g1); } if (a1 > s) out.push([s, a1]); return out; };
    this.walls = []; this.headers = [];
    const trim = std(0xf2ece0, { roughness: 0.6 });
    const header = (w, d, x, z) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, WF - 2.25, d), wallMats); h.position.set(x, (WF + 2.25) / 2, z); S.add(h); this.headers.push(h); };
    const wallX = (z, x0, x1, gaps = [], ext = false) => { segs(x0, x1, gaps).forEach(([a, b]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, WF, WT), ext ? [side, side, cap, side, z > 0 ? outer : side, z < 0 ? outer : side] : wallMats);
      m.position.set((a + b) / 2, WF / 2, z); m.castShadow = m.receiveShadow = true; S.add(m); this.walls.push(m);
      if (!ext) for (const s2 of [-1, 1]) { const bb = mesh(new THREE.BoxGeometry(b - a, 0.14, 0.03), trim, (a + b) / 2, 0.07, z + s2 * (WT / 2 + 0.015), S); bb.castShadow = false; }
      this.addCol(a, b, z - WT / 2, z + WT / 2, { wall: true, cover: true });
    }); gaps.forEach(([g0, g1]) => header(g1 - g0, WT, (g0 + g1) / 2, z)); };
    const wallZ = (x, z0, z1, gaps = [], ext = false) => { segs(z0, z1, gaps).forEach(([a, b]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(WT, WF, b - a), ext ? [x > 0 ? outer : side, x < 0 ? outer : side, cap, side, side, side] : wallMats);
      m.position.set(x, WF / 2, (a + b) / 2); m.castShadow = m.receiveShadow = true; S.add(m); this.walls.push(m);
      this.addCol(x - WT / 2, x + WT / 2, a, b, { wall: true, cover: true });
    }); gaps.forEach(([g0, g1]) => header(WT, g1 - g0, x, (g0 + g1) / 2)); };
    wallX(-7, -W - 0.1, W + 0.1, [], true); wallX(7, -W - 0.1, W + 0.1, [], true);
    wallZ(-W, -7, 7, [], true); wallZ(W, -7, 7, [], true);
    for (const s of [-1, 1]) wallX(s, -W, W, this.rooms.filter(r => r.s === s).map(r => [r.door - 0.6, r.door + 0.6]));
    const open = ['living', 'kitchen', 'den'];
    for (const s of [-1, 1]) {
      const row = this.rooms.filter(r => r.s === s);
      for (let i = 0; i < row.length - 1; i++) { const a = row[i], b = row[i + 1]; wallZ(a.x1, a.z0, a.z1, open.includes(a.type) && open.includes(b.type) ? [[s < 0 ? -5 : 3, s < 0 ? -3 : 5]] : []); }
    }
    const wood = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.4 });
    const checker = (a, b, rep) => new THREE.MeshStandardMaterial({ roughness: 0.3, map: canvasTex(256, 256, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } }, rep) });
    const kidFloors = [0x5a7a9a, 0x8a6a8a, 0x6a8a6a, 0x9a8a5a]; let kf = 0;
    const floorMat = (t) => t === 'kitchen' ? checker('#2a2a30', '#d8d4cc', [4, 3]) : t === 'bath' ? checker('#a8c8d8', '#f0f4f6', [3, 3]) : t === 'play' ? checker('#e07a7a', '#7ab0e0', [2, 2])
      : t === 'kid' ? std(kidFloors[kf++ % 4], { roughness: 1 }) : t === 'parents' ? std(0x7a6a58, { roughness: 1 }) : wood;
    const floor = (x0, x1, z0, z1, mat) => { const f = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat, (x0 + x1) / 2, 0, (z0 + z1) / 2, S); f.rotation.x = -Math.PI / 2; f.castShadow = false; };
    floor(-W, W, -1, 1, wood);
    this.rooms.forEach(r => floor(r.x0, r.x1, r.z0, r.z1, floorMat(r.type)));
    const yard = mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ map: TEX.snow, color: 0x9fb0cc, roughness: 0.9 }), 0, -0.04, 0, S); yard.rotation.x = -Math.PI / 2; yard.castShadow = false;
    const bush = std(0xdfe8f4, { roughness: 0.9 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const b = mesh(new THREE.SphereGeometry(rand(0.6, 1.1), 12, 10), bush, Math.cos(a) * (W + 3.5), 0, Math.sin(a) * 9.8, S); b.scale.y = 0.6; }
    const ceil = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,70,50,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, [6, 4]);
    this.ceiling = mesh(new THREE.PlaneGeometry(2 * W + 0.4, 14.4), new THREE.MeshStandardMaterial({ map: ceil, roughness: 1, color: 0x5a5650 }), 0, WF, 0, S);
    this.ceiling.rotation.x = Math.PI / 2; this.ceiling.castShadow = false; this.ceiling.visible = false;
    S.add(new THREE.HemisphereLight(0x5a6a9a, 0x1a1210, 0.9));
    const moon = new THREE.DirectionalLight(0x9ab0ff, 1.5); moon.position.set(-12, 16, 10); moon.target.position.set(0, 0, 0);
    moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -W - 5, right: W + 5, top: 12, bottom: -12, near: 1, far: 60 }); moon.shadow.bias = -0.0006;
    S.add(moon, moon.target);
    const hallL = new THREE.PointLight(0xffc080, 3, 8, 1.5); hallL.position.set(0, 2, 0); S.add(hallL);
  }

  // ---------------------------------------------------------------- rooms
  bedF(F, u, w, len, col) {
    const frameM = std(0x5a3a22, { roughness: 0.6 }), c = len / 2 + 0.06;
    this.fbox(F, u, c, w, len, 0.35, frameM, 0.18, {});
    this.fbox(F, u, c, w - 0.06, len - 0.06, 0.18, std(0xf0ece4, { roughness: 0.9 }), 0.44, null, 0.05);
    this.fbox(F, u, 0.32, w * 0.75, 0.35, 0.14, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, sheen: 1 }), 0.58, null, 0.06);
    this.fbox(F, u, 0.02, w, 0.08, 1.0, frameM, 0.6);
    const bl = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.4) });
    const blanket = this.fbox(F, u, c + len * 0.18, w + 0.06, len * 0.62, 0.16, bl, 0.62, null, 0.06);
    return { blanket, top: 0.53 };
  }
  wardrobeF(F, u, v, col, label) {
    const m = std(col, { roughness: 0.55 }), w = this.fbox(F, u, v, 0.9, 0.6, 1.9, m, 0.95, { cover: true });
    const kn = std(0xd8b060, { metalness: 0.8, roughness: 0.3 });
    for (const s of [-0.06, 0.06]) this.fbox(F, u + s, v - 0.31, 0.04, 0.04, 0.04, kn, 1.0);
    this.fbox(F, u, v - 0.305, 0.01, 0.02, 1.7, std(0x1a1008), 0.95);
    this.addHide('ward' + this.hides.length, label || 'in the wardrobe', F.P(u, v), 'inside');
    return w;
  }
  roomLight(r, color, intensity = 5, v = 3) { const p = r.F.P(0, v), L = new THREE.PointLight(color, intensity, 7, 1.5); L.position.set(p.x, 0.9, p.z); this.scene.add(L); }

  buildRooms() {
    const blankets = [0x3a6ab0, 0xc05a8a, 0x5aa070], nightC = [0x6080ff, 0xff80c0, 0x80ffb0, 0xffc070]; let nl = 0;
    for (const r of this.rooms) {
      const F = r.F, hw = r.w / 2;
      if (r.type === 'kid') {
        r.kids.forEach((k, i) => { const u = -hw + 0.9 + i * 1.5; const b = this.bedF(F, u, 1.1, 2.0, blankets[this.kids.indexOf(k) % 3]); this.kidBeds.push({ kid: k, F, u, b }); });
        const du = hw - 0.85, desk = std(0x8a6a4a, { roughness: 0.5 });
        this.fbox(F, du, 0.3, 1.0, 0.5, 0.06, desk, 0.72, { });
        for (const [a, b] of [[-0.45, 0.1], [0.45, 0.1], [-0.45, 0.5], [0.45, 0.5]]) this.fbox(F, du + a, b, 0.05, 0.05, 0.7, desk, 0.35);
        r.kids.forEach((k, i) => {
          const lu = du + (i - (r.kids.length - 1) / 2) * 0.32, p = F.P(lu, 0.3);
          if (this.isSanta) {
            const l = mesh(new THREE.PlaneGeometry(0.26, 0.34), std(0xf3ead2, { roughness: 0.9 }), p.x, 0.76, p.z, this.scene); l.rotation.x = -Math.PI / 2; l.rotation.z = rand(-0.3, 0.3);
            const glow = mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, 0.77, p.z, this.scene); glow.rotation.x = -Math.PI / 2;
            const q = F.P(lu, 1.05); this.letterSpots[k.name] = { x: q.x, z: q.z, glow };
          }
        });
        this.wardrobeF(F, hw - 0.6, 5.65, [0xd8d0c0, 0xc8b8d8, 0xb8d0c0][nl % 3]);
        const rug = mesh(new THREE.CircleGeometry(1.0, 32), std(0xe0d8c0, { roughness: 1 }), F.P(-0.4, 3.9).x, 0.008, F.P(-0.4, 3.9).z, this.scene); rug.rotation.x = -Math.PI / 2;
        for (let i = 0; i < 3; i++) { const p = F.P(rand(-hw + 0.6, hw - 1.4), rand(2.8, 4.8)); this.box(0.22, 0.22, 0.22, std([0xd03030, 0x3060d0, 0xe0c030][i], { roughness: 0.5 }), p.x, 0.11, p.z, 0.03).rotation.y = rand(0, 3); }
        if (r.kids.some(k => !k.nice)) this.addSqueak(F.P(rand(-0.8, 0.8), rand(3.0, 4.6)));
        this.roomLight(r, nightC[nl++ % 4]);
        this.creaks.push(F.P(0, 5.2));
        this.goldSpots.push(F.P(-hw + 0.45, 5.5), F.P(hw - 0.4, 2.4));
      }
      if (r.type === 'parents') {
        this.parentBed = { F, b: this.bedF(F, 0, 1.9, 2.1, 0x8a2a3a) };
        const ns = std(0x5a3a22, { roughness: 0.5 });
        for (const s of [-1, 1]) { this.fbox(F, s * 1.27, 0.25, 0.5, 0.45, 0.55, ns, 0.28, {}); const lp = F.P(s * 1.27, 0.25); mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.0, 0.6), toneMapped: false }), lp.x, 0.7, lp.z, this.scene); }
        this.wardrobeF(F, hw - 0.6, 5.65, 0x6a4a32);
        this.fbox(F, -hw + 0.5, 4.2, 0.5, 1.4, 0.9, ns, 0.45, {});
        this.creaks.push(F.P(-0.8, 3.4));
        this.goldSpots.push(F.P(-hw + 0.45, 2.6));
      }
      if (r.type === 'bath') {
        const white = std(0xf4f6f8, { roughness: 0.25 });
        this.fbox(F, -hw + 0.85, 0.42, 1.5, 0.8, 0.55, white, 0.28, { cover: true }, 0.08);
        this.fbox(F, -hw + 0.85, 0.42, 1.3, 0.6, 0.02, std(0x9ad0e8, { roughness: 0.05 }), 0.5);
        const cur = this.fbox(F, -hw + 0.85, 0.85, 1.55, 0.02, 1.6, new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, map: canvasTex(64, 64, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7ab0e0' : '#ffffff'; g.fillRect(i * 16, 0, 16, h); } }, [4, 1]) }), 1.0);
        this.addHide('tub', 'behind the shower curtain', F.P(-hw + 0.85, 0.42), 'inside');
        this.fbox(F, hw - 0.45, 0.3, 0.42, 0.55, 0.45, white, 0.23, {}, 0.1);
        this.fbox(F, hw - 0.45, 0.12, 0.42, 0.18, 0.4, white, 0.6, null, 0.05);
        this.addSqueak(F.P(rand(-0.4, 0.4), 2.6), 'duck');
        this.roomLight(r, 0xbfe0ff, 3);
        this.goldSpots.push(F.P(hw - 0.45, 1.0));
      }
      if (r.type === 'den') {
        const wd = std(0x5a3a22, { roughness: 0.45 });
        this.fbox(F, 0, 0.35, 1.4, 0.6, 0.06, wd, 0.74, { cover: true });
        for (const s of [-1, 1]) this.fbox(F, s * 0.65, 0.35, 0.06, 0.6, 0.72, wd, 0.36);
        this.fbox(F, 0, 0.2, 0.6, 0.05, 0.38, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.7, 1.4), toneMapped: false }), 1.0);
        this.addHide('desk', 'under the desk', F.P(0, 0.35), 'crouch', F.ry + Math.PI);
        this.fbox(F, -hw + 0.5, 5.75, 0.9, 0.4, 1.9, std(0x6a4a2a), 0.95, { cover: true });
        for (let i = 0; i < 4; i++) this.fbox(F, -hw + 0.5, 5.55, 0.8, 0.05, 0.3, std([0xa03030, 0x305090, 0x40804a, 0xc0a040][i]), 0.35 + i * 0.45);
        this.fbox(F, 1.0, 3.4, 0.9, 0.9, 0.5, std(0x3a5a3a, { roughness: 0.8 }), 0.25, { cover: true }, 0.12);
        this.fbox(F, 1.0, 3.8, 0.9, 0.25, 0.9, std(0x3a5a3a, { roughness: 0.8 }), 0.55, null, 0.1);
        const L = new THREE.PointLight(0x80b0ff, 5, 6, 1.5); const p = F.P(0, 0.9); L.position.set(p.x, 1.1, p.z); this.scene.add(L);
        this.creaks.push(F.P(-0.6, 2.6)); this.wander.push({ r, F });
        this.goldSpots.push(F.P(-hw + 0.4, 1.0));
      }
      if (r.type === 'play') {
        this.fbox(F, -hw + 0.7, 0.4, 1.0, 0.6, 0.55, std(0xb02a2a, { roughness: 0.5 }), 0.28, { cover: true }, 0.04);
        this.fbox(F, -hw + 0.7, 0.4, 1.04, 0.64, 0.06, std(0xe8c040, { roughness: 0.4 }), 0.58);
        this.addHide('chest', 'in the toy chest', F.P(-hw + 0.7, 0.4), 'inside');
        const tp = F.P(0.3, 3.2); const track = mesh(new THREE.TorusGeometry(1.0, 0.04, 6, 40), std(0x6a4a2a), tp.x, 0.03, tp.z, this.scene); track.rotation.x = Math.PI / 2;
        this.fbox(F, 1.0, 3.2, 0.3, 0.18, 0.2, std(0x30a050, { roughness: 0.4 }), 0.12);
        for (let i = 0; i < 5; i++) { const p = F.P(hw - 0.6, 0.4 + i * 0.0); this.box(0.25, 0.22, 0.25, std([0xd03030, 0x3060d0, 0xe0c030, 0x30a050, 0xffffff][i], { roughness: 0.5 }), p.x + rand(-0.03, 0.03), 0.11 + i * 0.22, p.z + rand(-0.03, 0.03), 0.03).rotation.y = rand(-0.3, 0.3); }
        for (let i = 0; i < 3; i++) this.addSqueak(F.P(rand(-hw + 0.8, hw - 0.8), rand(1.6, 4.8)));
        this.roomLight(r, 0xffd080, 4); this.wander.push({ r, F });
        this.goldSpots.push(F.P(hw - 0.4, 5.5));
      }
      if (r.type === 'kitchen') {
        const cab = std(0xd8d2c4, { roughness: 0.5 }), top = std(0x2a2a30, { roughness: 0.2 }), tw = std(0x5a3018, { roughness: 0.35 });
        const cu = -0.45, cl = r.w - 1.1;
        this.fbox(F, cu, 0.33, cl, 0.65, 0.9, cab, 0.45, {}); this.fbox(F, cu, 0.35, cl + 0.05, 0.7, 0.05, top, 0.92);
        this.fbox(F, hw - 0.5, 0.42, 0.8, 0.8, 1.9, std(0xe8e8ec, { roughness: 0.25, metalness: 0.2 }), 0.95, { cover: true }, 0.05);
        this.FRIDGE = F.P(hw - 0.5, 1.4);
        this.fbox(F, 0, 3.2, 1.6, 1.0, 0.06, tw, 0.76, {}, 0.02);
        for (const [a, b] of [[-0.72, -0.42], [0.72, -0.42], [-0.72, 0.42], [0.72, 0.42]]) this.fbox(F, a, 3.2 + b, 0.06, 0.06, 0.74, tw, 0.37);
        for (const [a, b] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 0.8], [0.45, 0.8]]) { this.fbox(F, a, 3.2 + b, 0.42, 0.42, 0.05, tw, 0.46); this.fbox(F, a, 3.2 + b + Math.sign(b) * 0.2, 0.42, 0.05, 0.5, tw, 0.72); }
        this.addHide('table', 'under the kitchen table', F.P(0, 3.2), 'crouch', F.ry);
        this.fbox(F, -hw + 0.55, 5.45, 0.9, 0.8, 1.8, std(0xb8a078, { roughness: 0.6 }), 0.9, { cover: true });
        this.addHide('pantry', 'in the pantry', F.P(-hw + 0.55, 5.45), 'inside');
        this.fbox(F, hw - 0.5, 5.4, 0.7, 0.7, 0.5, M.wicker, 0.25, {}, 0.05);
        const lp = F.P(hw - 0.5, 5.4);
        this.socks = [0xd03040, 0x30a050, 0xe0e0e0, 0x3060c0].map((c) => { const s = mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), std(c, { roughness: 1 }), lp.x + rand(-0.2, 0.2), 0.55, lp.z + rand(-0.2, 0.2), this.scene); s.rotation.set(rand(0, 3), rand(0, 3), 1.4); return s; });
        this.SOCKS = F.P(hw - 0.5, 4.6);
        const kl = new THREE.PointLight(0xbfd0ff, 6, 8, 1.5); kl.position.set(this.FRIDGE.x, 1.6, this.FRIDGE.z); this.scene.add(kl);
        this.creaks.push(F.P(-1.6, 2.0), F.P(1.4, 4.6)); this.wander.push({ r, F });
        this.goldSpots.push(F.P(-hw + 0.45, 2.2));
      }
    }
  }

  buildLiving() {
    const S = this.scene, r = this.living, F = r.FP, D = r.depthN;
    const brick = new THREE.MeshStandardMaterial({ map: TEX.brick, roughness: 0.9 });
    for (const s of [-1, 1]) this.fbox(F, s * 1.05, 0.3, 0.5, 0.55, 1.4, brick, 0.7);
    this.fbox(F, 0, 0.3, 2.6, 0.55, 0.35, brick, 1.22);
    this.fbox(F, 0, 0.12, 1.6, 0.08, 1.05, std(0x080606, { roughness: 1 }), 0.52);
    this.fbox(F, 0, 0.45, 3.0, 0.8, 0.06, brick, 0.03);
    this.fbox(F, 0, 0.35, 3.2, 0.6, 0.1, std(0x4a2612, { roughness: 0.45 }), 1.45, null, 0.03);
    this.fbox(F, 0, 0.32, 2.6, 0.64, 0.1, brick, 0.05, {});
    this.fbox(F, 0, -0.55, 1.4, 0.9, 4.4, brick, 2.2);
    const log = std(0x2a1a10, { roughness: 1 });
    for (const rr of [0.3, -0.3]) { const p = F.P(0, 0.25); const l = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 10), log, p.x, 0.12, p.z, S); l.rotation.set(0, F.ry, Math.PI / 2 + rr); }
    this.flames = [];
    for (let i = 0; i < 7; i++) {
      const p = F.P(rand(-0.45, 0.45), 0.24 + rand(-0.05, 0.05));
      const f = mesh(new THREE.ConeGeometry(rand(0.08, 0.13), rand(0.3, 0.55), 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(i % 2 ? [2.4, 0.7, 0.12] : [3, 1.6, 0.45])), toneMapped: false, transparent: true, opacity: 0.85 }), p.x, 0.33, p.z, S);
      f.castShadow = false; this.flames.push(f);
    }
    const fl = F.P(0, 0.8); this.fireLight = new THREE.PointLight(0xff7a30, 30, 12, 1.4); this.fireLight.position.set(fl.x, 0.8, fl.z); this.fireLight.castShadow = true; this.fireLight.shadow.mapSize.set(512, 512); this.fireLight.shadow.bias = -0.003; S.add(this.fireLight);
    const knit = [0xa0101a, 0x1a4a8a, 0x1a6a30];
    this.stockings = this.kids.map((k, i) => {
      const u = (i - (this.kids.length - 1) / 2) * 0.8, p = F.P(u, 0.72);
      const g = new THREE.Group(); g.position.set(p.x, 1.38, p.z); g.rotation.y = F.ry - Math.PI / 2; S.add(g);
      const m = std(knit[i % 3], { roughness: 0.95 });
      mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.42, 14), m, 0, -0.3, 0, g);
      const ft = mesh(new THREE.CapsuleGeometry(0.1, 0.14, 4, 10), m, 0.07, -0.55, 0, g); ft.rotation.z = Math.PI / 2;
      mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.1, 14), M.fur, 0, -0.06, 0, g);
      const treat = candyCane(0.16); treat.position.set(-0.03, 0.05, 0); treat.visible = false; g.add(treat);
      const coal = mesh(new THREE.DodecahedronGeometry(0.08, 0), std(0x111111, { roughness: 0.5 }), 0, 0.02, 0, g); coal.visible = false;
      const lab = textSprite(k.name, '#ffe8b0', 0.9); lab.position.set(0.25, -0.95, 0); g.add(lab);
      const ip = F.P(u, 1.1);
      g.userData = { treat, coal, kid: k, ix: ip.x, iz: ip.z }; return g;
    });
    this.pile = new THREE.Group(); S.add(this.pile);
    const G0 = this.GIFT;
    if (!this.isSanta || this.vs) this.kids.forEach((k, i) => {
      for (let j = 0; j < 2; j++) {
        const gft = GIFTS[(k.wish + j * 3) % GIFTS.length];
        const p = present(rand(0.3, 0.45), rand(0.22, 0.35), rand(0.3, 0.4), new THREE.Color(gft.col).getHex());
        const a = (i * 2 + j) * 0.9; p.position.set(G0.x + Math.cos(a) * 0.5, 0, G0.z + Math.sin(a) * 0.4); p.rotation.y = a;
        p.userData.kid = k.name; this.pile.add(p);
      }
    });
    this.giftGlow = mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), G0.x, 0.012, G0.z, S);
    this.giftGlow.rotation.x = -Math.PI / 2; this.giftGlow.castShadow = false;
    const rug = this.fbox(F, 0, 2.7, 3.6, 2.8, 0.01, new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: 0.95 }), 0.006); rug.castShadow = false;
    const tw = std(0x5a3018, { roughness: 0.35 });
    this.fbox(F, 0, 2.5, 1.4, 0.75, 0.06, tw, 0.45, {}, 0.02);
    for (const [a, b] of [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]]) this.fbox(F, a, 2.5 + b, 0.05, 0.05, 0.44, tw, 0.22);
    const plate = F.P(-0.25, 2.5), cup = F.P(0.3, 2.5);
    this.box(0.34, 0.015, 0.34, new THREE.MeshPhysicalMaterial({ color: 0xf4f2ee, roughness: 0.15, clearcoat: 1 }), plate.x, 0.49, plate.z);
    const cookieM = std(0xb87a3a, { roughness: 0.8 }), chip = std(0x2a140a);
    this.cookies = [[0, 0], [0.07, 0.06], [-0.05, 0.05], [0.04, -0.06]].map(([dx, dz], i) => {
      const c = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.018, 20), cookieM, plate.x + dx, 0.507 + i * 0.016, plate.z + dz, S);
      for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.011, 6, 4), chip, rand(-0.04, 0.04), 0.01, rand(-0.04, 0.04), c);
      return c;
    });
    this.milk = mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.15, 24), std(0xf6f4ee, { roughness: 0.3 }), cup.x, 0.555, cup.z, S);
    this.COOKIES = F.P(0, 2.5);
    const cv = Math.min(4.3, D - 1.65);
    const fabric = new THREE.MeshPhysicalMaterial({ color: 0x3a4a6a, roughness: 0.8, sheen: 0.8, sheenColor: new THREE.Color(0x8aa0d0) });
    this.fbox(F, 0.3, cv, 2.6, 0.95, 0.45, fabric, 0.3, { cover: true }, 0.1);
    this.fbox(F, 0.3, cv + 0.45, 2.6, 0.25, 0.85, fabric, 0.55, null, 0.1);
    for (const s of [-1, 1]) this.fbox(F, 0.3 + s * 1.2, cv + 0.05, 0.22, 0.95, 0.6, fabric, 0.4, null, 0.08);
    this.addHide('couch', 'behind the couch', F.P(0.3, cv + 1.0), 'crouch', F.ry);
    const leather = std(0x5a2416, { roughness: 0.5 });
    this.fbox(F, -2.3, 2.6, 1.0, 0.95, 0.45, leather, 0.3, { cover: true }, 0.1);
    this.fbox(F, -2.3, 3.0, 1.0, 0.25, 1.0, leather, 0.6, null, 0.1);
    this.addHide('armchair', 'behind the armchair', F.P(-2.3, 3.6), 'crouch', F.ry);
    if (this.fam.dog) { const p = F.P(2.2, 2.4); this.dogHome = p; const bed = mesh(new THREE.TorusGeometry(0.55, 0.16, 10, 28), std(0x6a5a4a, { roughness: 1 }), p.x, 0.12, p.z, S); bed.rotation.x = Math.PI / 2; bed.scale.y = 0.7; }
    this.creaks.push(F.P(-1.2, 1.7), F.P(1.6, 3.4));
    this.wander.push({ r, F: F, living: true });
    this.goldSpots.push(F.P(2.4, Math.min(D - 0.5, 5.4)));
  }

  buildHall() {
    const W = this.W, x = this.fam.mirror ? W - 0.45 : -W + 0.45;
    this.box(0.8, 1.9, 1.8, std(0x7a5a3a, { roughness: 0.6 }), x, 0.95, 0); this.addCol(x - 0.4, x + 0.4, -0.9, 0.9, { cover: true });
    this.addHide('closet', 'in the coat closet', { x, z: 0 }, 'inside');
    const doors = this.rooms.map(r => r.door);
    for (let i = 0; i < 6; i++) { let cx = -W + 1.8 + (i + rand(0.1, 0.9)) * (2 * W - 3.6) / 6; if (doors.some(d => Math.abs(d - cx) < 0.5)) cx += 0.8; this.creaks.push({ x: cx, z: rand(-0.3, 0.3) }); }
    const creak = new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.6, transparent: true, opacity: 0.38 });
    this.creaks.forEach(p => { const c = mesh(new THREE.PlaneGeometry(0.9, 0.24), creak, p.x, 0.006, p.z, this.scene); c.rotation.x = -Math.PI / 2; c.rotation.z = rand(-0.2, 0.2); c.castShadow = false; });
  }

  // kids rig jingle-bell tripwires across doorways to catch Santa
  buildTraps() {
    const naughty = this.kids.filter(k => !k.nice), maker = (naughty[0] || this.kids[0]).name;
    const doors = [];
    if (naughty.length || Math.random() < 0.5) doors.push([this.living, maker]);
    for (const k of naughty) if (doors.length < 3 && !doors.some(d => d[0] === k._room)) doors.push([k._room, k.name]);
    const yarn = std(0xd02030, { roughness: 0.8 }), brass = std(0xe0b040, { metalness: 0.8, roughness: 0.3 });
    for (const [r, who] of doors) {
      const z = r.s * 1 + r.s * 0.35, g = new THREE.Group(); g.position.set(r.door, 0, z); this.scene.add(g);
      const line = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), yarn, 0, 0.22, 0, g); line.rotation.z = Math.PI / 2;
      for (let i = -1; i <= 1; i++) mesh(new THREE.SphereGeometry(0.045, 10, 8), brass, i * 0.35, 0.17, 0, g);
      for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), std(0x8a6a4a), s * 0.6, 0.15, 0, g);
      const sign = textSprite('SANTA TRAP!', '#ff7060', 1.3); sign.position.set(0, 0.8, 0); sign.visible = !!this.up.spyglass; g.add(sign);
      this.traps.push({ x: r.door, z, who, g, sign, armed: true, prog: 0 });
    }
  }
  buildGolden() {
    const spot = this.goldSpots[Math.floor(Math.random() * this.goldSpots.length)];
    const g = new THREE.Group(); g.position.set(spot.x, 0.05, spot.z); this.scene.add(g);
    const cane = candyCane(0.32); cane.rotation.z = Math.PI / 2; cane.position.y = 0.05;
    cane.traverse(o => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: 0xffc830, metalness: 0.9, roughness: 0.25, emissive: 0x402800 }); });
    g.add(cane);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(this.up.spyglass ? 1.6 : 0.7); sp.position.y = 0.2; g.add(sp);
    this.golden = { x: spot.x, z: spot.z, g, sp };
  }

  buildPeople() {
    const S = this.scene;
    for (const { kid: k, F, u, b } of this.kidBeds) {
      const p = F.P(u, 1.4), st = F.P(u, 2.9);
      const bed = { x: p.x, z: p.z, ry: F.ry, top: b.top, blanket: b.blanket, stand: { x: st.x, z: st.z } };
      const n = this.makeNPC('kid', k, makeKid(k), bed);
      const tag = textSprite(`${k.name} ${k.nice ? '★ nice' : '✖ naughty'}`, k.nice ? '#9ff0a0' : '#ff9a8a', 1.5);
      const tp = F.P(u, 0.3); tag.position.set(tp.x, 1.15, tp.z); S.add(tag); n.tag = tag;
    }
    const looks = { Mom: { robe: 0x8a3a5a, hair: 0x6a3a1a, style: 'long' }, Dad: { robe: 0x2a4a7a, hair: 0x3a2416, style: 'short', beard: true }, Papa: { robe: 0x3a6a4a, hair: 0x1a1210, style: 'short' }, Grandma: { robe: 0x9a7a9a, hair: 0xd8d8d8, style: 'bun' }, Grandpa: { robe: 0x6a5a3a, hair: 0xcccccc, style: 'short', beard: true } };
    const { F, b } = this.parentBed, two = this.fam.parents.length > 1;
    this.fam.parents.forEach((who, i) => {
      const u = two ? (i ? 0.45 : -0.45) : 0, p = F.P(u, 2.04), st = F.P(i ? 1.65 : -1.65, 1.9);
      const bed = { x: p.x, z: p.z, ry: F.ry, top: b.top, blanket: b.blanket, stand: { x: st.x, z: st.z }, shared: two };
      const n = this.makeNPC('parent', { name: who, ...looks[who] }, makeAdult(looks[who] || {}), bed);
      const spot = new THREE.SpotLight(0xfff0d0, 0, 12, 0.45, 0.6, 1.2); spot.position.set(0.2, 1.1, 0.3); n.root.add(spot);
      const tg = new THREE.Object3D(); tg.position.set(0.2, 0, 5); n.root.add(tg); spot.target = tg; n.spot = spot;
    });
  }
  buildPets() {
    const S = this.scene;
    if (this.fam.dog) {
      const h = this.dogHome, D = makeDog(this.fam.dog.color); D.position.set(h.x, 0, h.z); D.rotation.y = -0.6; S.add(D);
      this.dog = { root: D, state: 'sleep', wake: 0, home: { x: h.x, z: h.z }, path: [], speed: 2.8, name: this.fam.dog.name };
      this.zzz = textSprite('z z z', '#cfe0ff', 0.9); this.zzz.position.set(h.x, 1.0, h.z); S.add(this.zzz);
    }
    if (this.fam.cat) {
      const away = this.wander.filter(w => !w.living), w0 = away.length ? away[Math.floor(Math.random() * away.length)] : this.wander[0];
      const p = w0.living ? w0.F.P(2, 4.5) : w0.F.P(rand(-0.5, 0.5), 3.5), C = makeCat(this.fam.cat.color); C.position.set(p.x, 0, p.z); S.add(C);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(27 * 3), 3));
      const idx = []; for (let i = 1; i < 26; i++) idx.push(0, i, i + 1); geo.setIndex(idx);
      const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xa0ff70, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.frustumCulled = false; S.add(cone);
      this.cat = { root: C, name: this.fam.cat.name, state: 'sit', t: rand(2, 4), path: [], speed: 1.1, range: 4.2, half: 0.8, sight: 0, cone, cool: 8 };
    }
  }

  makeNPC(kind, data, model, bed) {
    const root = new THREE.Group(); root.add(model); this.scene.add(root);
    const n = { kind, name: data.name, data, nice: data.nice, root, model, rig: model.userData.rig, bed, state: 'sleep', wake: rand(0, 15), sight: 0, path: [],
      speed: kind === 'kid' ? 1.5 : 1.25, range: kind === 'kid' ? 6.5 : 8.5, half: kind === 'kid' ? 0.6 : 0.5, lift: kind === 'kid' ? 0.2 : 0.24 };
    n.icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); n.icon.scale.set(1.0, 0.25, 1); n.icon.renderOrder = 11; this.scene.add(n.icon);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(27 * 3), 3));
    const idx = []; for (let i = 1; i < 26; i++) idx.push(0, i, i + 1); geo.setIndex(idx);
    n.cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: kind === 'kid' ? 0xffd070 : 0xfff4d8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    n.cone.frustumCulled = false; this.scene.add(n.cone);
    this.npcs.push(n); this.layDown(n);
    return n;
  }
  setIcon(n, text, color) {
    if (n._icon === text) return; n._icon = text;
    if (!text) { n.icon.visible = false; return; }
    const s = textSprite(text, color, 1); n.icon.material.map = s.material.map; n.icon.material.needsUpdate = true; n.icon.visible = true;
  }
  layDown(n) {
    const b = n.bed; n.root.position.set(b.x, b.top, b.z); n.root.rotation.y = b.ry;
    n.model.rotation.x = -Math.PI / 2; n.model.position.set(0, n.lift, 0);
    n.rig.legs.forEach(l => l.rotation.x = 0); n.rig.arms.forEach(a => a.rotation.x = 0);
    n.state = 'sleep'; n.sight = 0; if (n.spot) n.spot.intensity = 0;
    if (this.npcs.filter(o => o.bed.blanket === b.blanket).every(o => o.state === 'sleep')) b.blanket.scale.set(1, 1, 1);
    this.setIcon(n, 'z z z', '#cfe0ff');
  }
  getUp(n) {
    n.model.rotation.x = 0; n.model.position.set(0, 0, 0);
    n.root.position.set(n.bed.stand.x, 0, n.bed.stand.z);
    n.bed.blanket.scale.set(1, 1, 0.45);
    if (n.spot) n.spot.intensity = 60;
  }
  stir(n, goal, why) {
    if (n.state !== 'sleep' && why !== 'alert') return;
    if (n.state !== 'sleep' && n.state !== 'stir') { n.goal = goal; n.path = navPath(n.root.position, goal); n.state = 'walk'; n.alert = true; n.why = why; n.speed = 2.1; this.setIcon(n, '!', '#ff8060'); return; }
    if (n.state === 'stir') { n.goal = { x: goal.x, z: goal.z }; n.alert = true; n.speed = 2.1; return; }
    n.state = 'stir'; n.stirT = why === 'alert' ? 0.9 : 2.2; n.stirMax = n.stirT; n.goal = { x: goal.x, z: goal.z }; n.why = why; this.flags.woke = true;
    if (why === 'alert') { n.alert = true; n.speed = 2.1; }
    this.setIcon(n, '!', '#ffd060'); this.ctx.sfx.creak();
    const msg = why === 'check' ? `👣 ${n.name} is getting up to check if Santa came… HIDE!`
      : why === 'trip' ? `👣 ${n.name} is up for a midnight snack… stay out of the flashlight!`
      : why === 'alert' ? `⚠ ${n.name} heard that and is coming to look! HIDE!`
      : `${n.name} is waking up — find a HIDE spot!`;
    this.ctx.ui.toast(msg, 3);
  }

  buildPlayer() {
    const F = this.living.FP, p = F.P(0, 1.55);
    this.player = this.isSanta ? makeSanta() : makeKrampus();
    this.pScale = this.isSanta ? 0.95 : 0.92; this.player.scale.setScalar(this.pScale);
    this.player.position.set(p.x, 0, p.z); this.player.rotation.y = F.ry; this.scene.add(this.player);
    this.fill = new THREE.PointLight(0xffe2c0, 5, 6, 1.5); this.fill.position.set(0, 2.6, 1.6); this.player.add(this.fill);
    this.marker = mesh(new THREE.RingGeometry(0.55, 0.68, 40), new THREE.MeshBasicMaterial({ color: this.isSanta ? 0xffd070 : 0x80ffb0, transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.02, 0, this.scene);
    this.marker.rotation.x = -Math.PI / 2; this.marker.castShadow = false;
  }
  buildMarks() {
    this.hideMarks = this.hides.map(h => {
      const ring = mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.35, depthWrite: false }), h.x, 0.015, h.z, this.scene);
      ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
      const lab = textSprite('HIDE', '#bfe8ff', 0.8); lab.position.set(h.x, 2.1, h.z); this.scene.add(lab);
      return { ring, lab };
    });
  }

  setupInteractables() {
    let owner = null; const I = (o) => this.inter.push({ ...o, who: owner }), f = this.flags, ui = this.ctx.ui, sfx = this.ctx.sfx, hand = this.up.hands ? 0.6 : 1;
    this.hides.forEach(h => I({ id: 'hide-' + h.id, x: h.x, z: h.z, r: 1.05, label: () => `Hide ${h.name}`, can: () => !this.hidden && !(this.vs && this.pls.some(p => p !== this.cur && p.hidden === h)), act: () => this.hide(h) }));
    this.traps.forEach((t, i) => I({ id: 'trap' + i, x: t.x, z: t.z, r: 1.0, hold: 1.3 * hand, label: () => `Disarm ${t.who}'s Santa trap (hold E)`, can: () => t.armed, tick: (p) => {
      if (p >= 1 && t.armed) { t.armed = false; t.g.visible = false; f.disarmed++; sfx.good(); this.award('Santa trap disarmed', 10); ui.toast(`Trap disarmed. Nice try, ${t.who}. (+10)`, 1.8); this.updateObjectives(); }
    } }));
    const doS = this.vs || this.isSanta, doK = this.vs || !this.isSanta;
    if (doS) {
      owner = this.vs ? 'santa' : null;
      if (this.tasks.has('letters')) this.kids.forEach(k => {
        const L = this.letterSpots[k.name];
        I({ id: 'letter-' + k.name, x: L.x, z: L.z, r: 0.75, label: () => `Read ${k.name}'s letter`, can: () => !f.letters[k.name], act: () => {
          f.letters[k.name] = true; L.glow.visible = false; sfx.rustle(); this.paused = true; ui.letter(k, GIFTS[k.wish], () => { this.paused = false; }); this.updateObjectives();
        } });
      });
      if (this.tasks.has('gifts')) I({ id: 'gift', x: this.GIFT.x, z: this.GIFT.z, r: 1.2, label: () => `Leave a present for ${this.nextGiftKid().name}`, can: () => !!this.nextGiftKid(), act: () => this.giftPicker(this.nextGiftKid()) });
      if (this.tasks.has('cookies')) I({ id: 'cookies', x: this.COOKIES.x, z: this.COOKIES.z, r: 1.15, hold: 2.2 * hand, label: () => 'Eat the cookies & milk (hold E)', can: () => this.flags.cookies < 1, tick: (p) => this.eatTick(p) });
    }
    if (doK) {
      owner = this.vs ? 'krampus' : null;
      I({ id: 'socks', x: this.SOCKS.x, z: this.SOCKS.z, r: 1.1, label: () => 'Wrap your chains in socks (quieter)', can: () => !f.socks, act: () => { f.socks = true; this.socks.forEach(s => s.visible = false); sfx.rustle(); ui.toast('Chains muffled. Much sneakier.', 2); this.updateObjectives(); } });
      if (this.tasks.has('gifts')) I({ id: 'steal', x: this.GIFT.x, z: this.GIFT.z, r: 1.2, label: () => 'Raid the presents', can: () => this.pile.children.length > 0, act: () => this.stealPicker() });
      if (this.tasks.has('cookies')) I({ id: 'cookies', x: this.COOKIES.x, z: this.COOKIES.z, r: 2.4, hold: 1.4 * hand, label: () => 'Snatch the cookies with your tongue (hold E)', can: () => this.flags.cookies < 1, tick: (p) => this.eatTick(p) });
    }
    owner = null;
    if (!this.tasks.has('letters')) for (const k in this.letterSpots) this.letterSpots[k].glow.visible = false;
    if (!this.tasks.has('cookies')) { this.cookies.forEach(c => c.visible = false); this.milk.visible = false; }
    if (!this.tasks.has('stockings')) this.stockings.forEach(s => s.visible = false);
    else this.stockings.forEach(s => {
      const k = s.userData.kid;
      I({ id: 'st-' + k.name, x: s.userData.ix, z: s.userData.iz, r: 0.42, label: () => this.isSanta ? `Fill ${k.name}'s stocking` : `Swap ${k.name}'s stocking treats for coal`, can: () => !f.stock[k.name], act: () => this.stockingAct(s) });
    });
    I({ id: 'escape', x: this.HEARTH.x, z: this.HEARTH.z, r: 0.55, label: () => 'Escape up the chimney', can: () => !this.hidden, act: () => this.escape() });
  }

  // ---------------------------------------------------------------- missions
  missionDone(label, pts, msg) {
    const f = this.flags; f.mdone = f.mdone || [];
    if (f.mission || f.mdone.some(x => x[0] === label)) return;
    f.mdone.push([label, pts]); f.mission = f.mdone.length >= this.missions.length; if (this.vs) f.missionBy = this.who;
    this.award(label, pts); this.ctx.sfx.good(); this.ctx.ui.flash('#ffe8a0');
    this.ctx.ui.toast(`⭐ ${msg}${this.vs ? ` (+${pts} ${this.isSanta ? 'Santa' : 'Krampus'})` : ` (+${pts})`}`, 3.4); this.updateObjectives();
  }
  briefing() {
    const T = this.tasks, nice = this.kids.filter(k => k.nice), bad = this.kids.filter(k => !k.nice), jobs = [];
    if (this.vs) jobs.push('🎅 Santa: presents + treats for the nice kids', '👹 Krampus: raid the naughty kids + coal', '🍪 Cookies and ⭐ the golden candy cane: first one there');
    else if (this.isSanta) {
      if (T.has('letters')) jobs.push('📜 Read the letters on the kids\' desks');
      if (T.has('gifts') && nice.length) jobs.push(`🎁 The right present for ${nice.map(k => k.name).join(' & ')}`);
      if (T.has('stockings')) jobs.push(this.spy ? '🧦 Stockings: send the 🧝 elves (they know the list), or fill them yourself' : '🧦 Fill the stockings — treats for nice, coal for naughty');
      if (T.has('cookies')) jobs.push('🍪 Cookies & milk');
    } else {
      if (T.has('gifts') && bad.length) jobs.push(`💰 Raid ${bad.map(k => k.name).join(' & ')}'s presents`);
      if (T.has('stockings') && bad.length) jobs.push('⚫ Coal in the naughty stockings');
      if (T.has('cookies')) jobs.push('🍪 Snatch the cookies');
      if (!bad.length) jobs.push(`<small>Nobody naughty lives here. Leave them alone${this.missions.length ? ' — but there\'s still a job to do' : ''}.</small>`);
    }
    return { family: this.fam.family, layout: this.layoutName, jobs, missions: this.missions.map(m => ({ title: m.title, text: m.brief })) };
  }

  // ---------------------------------------------------------------- actions
  nextGiftKid() { return this.kids.find(k => k.nice && !this.flags.gifts[k.name]); }
  giftPicker(k) {
    const f = this.flags, ui = this.ctx.ui, sfx = this.ctx.sfx, read = f.letters[k.name] || !this.tasks.has('letters');
    const pk = this.packOf(); let pool;
    if (pk) { pool = Object.keys(pk.gifts).map(Number).filter(i => pk.gifts[i] > 0).slice(0, 9); if (!pool.length) { sfx.bad(); return ui.toast('Your sack is empty! Nothing left to give.', 2.2); } }
    else pool = [k.wish, ...GIFTS.map((g, i) => i).filter(i => i !== k.wish).sort(() => Math.random() - 0.5).slice(0, 3)];
    const opts = pool.sort(() => Math.random() - 0.5).map(i => ({ i, col: GIFTS[i].col, label: GIFTS[i].wrap, sub: (read ? GIFTS[i].what : '???') + (pk ? ` · ×${pk.gifts[i]}` : '') }));
    const missing = pk && read && !(pk.gifts[k.wish] > 0) ? ` <span style="color:#ff8060">You didn't pack one!</span>` : '';
    this.paused = true;
    ui.picker({ title: 'Santa\'s Sack', hint: read ? `${k.name} asked for: <b>${GIFTS[k.wish].what}</b>${missing}` : `You haven't read ${k.name}'s letter (it's on the desk in their room). Pick by the paper and hope…`, opts }, this.bind((o) => {
      this.paused = false;
      if (o.i === k.wish) {
        f.gifts[k.name] = true; if (pk) pk.gifts[k.wish]--; sfx.good(); ui.toast(`The ${GIFTS[k.wish].what}! ${k.name} is going to flip.`, 2); this.award(`Present for ${k.name}`, 40);
        const p = present(0.42, 0.32, 0.36, new THREE.Color(GIFTS[k.wish].col).getHex()); const a = Object.keys(f.gifts).length * 1.3;
        p.position.set(this.GIFT.x + Math.cos(a) * 0.45, 0, this.GIFT.z + Math.sin(a) * 0.3); p.rotation.y = a; p.userData.kid = k.name; p.userData.santa = true; this.pile.add(p);
        if (!this.nextGiftKid()) this.giftGlow.visible = false;
      } else { f.wrongGift++; this.makeNoise(22, this.GIFT.x, this.GIFT.z); sfx.bad(); this.ctx.G.canes = Math.max(0, this.ctx.G.canes - 15); ui.toast(`Wrong present! Rustle rustle… (−15). ${read ? '' : 'Read the letter!'}`, 2.5); this.award('Wrong present', -15); }
      this.updateObjectives();
    }));
  }
  stockingAct(s) {
    const f = this.flags, k = s.userData.kid, ui = this.ctx.ui, sfx = this.ctx.sfx;
    const apply = (coal) => this.fillStocking(s, coal);
    if (!this.isSanta) { const pk = this.packOf(); if (pk) { if (pk.coal <= 0) { sfx.bad(); return ui.toast('Out of coal! You should have packed more.', 2.2); } pk.coal--; } return apply(true); }
    this.paused = true;
    ui.picker({ title: `${k.name}'s stocking`, hint: 'Nice list → treats. Naughty list → coal. (Press <b>L</b> any time to check the list.)', opts: [
      { col: '#c01020', label: 'Treats & a candy cane', sub: 'for the nice list', coal: false }, { col: '#1a1a1a', label: 'A lump of coal', sub: 'for the naughty list', coal: true }] }, this.bind((o) => { this.paused = false; apply(o.coal); }));
  }
  fillStocking(s, coal, elf = false) {
    const f = this.flags, k = s.userData.kid, ui = this.ctx.ui, sfx = this.ctx.sfx;
    if (f.stock[k.name]) return;
    {
      f.stock[k.name] = coal ? 'coal' : 'treats';
      const right = this.isSanta ? (coal ? !k.nice : k.nice) : !k.nice;
      if (right) { f.listRight++; sfx.good(); this.award(`${k.name}'s stocking`, 15); } else { f.listWrong++; sfx.bad(); this.ctx.G.canes = Math.max(0, this.ctx.G.canes - 20); this.award(`Wrong stocking (${k.name})`, -20); }
      if (coal) { s.userData.coal.visible = true; s.userData.treat.visible = false; } else { s.userData.treat.visible = true; s.scale.set(1.2, 1.1, 1.2); }
      this.makeNoise(6, s.position.x, s.position.z); sfx.rustle();
      const msg = this.isSanta
        ? (right ? (coal ? `Coal for ${k.name}. The list doesn't lie.` : `${k.name}'s stocking: stuffed!`) : (coal ? `Coal for ${k.name}?! ${k.name} was NICE. (−20)` : `Treats for ${k.name}… who is on the NAUGHTY list. (−20)`))
        : (right ? `Heh. ${k.name} gets coal.` : `${k.name} was NICE! Santa is going to hear about this. (−20)`);
      ui.toast(elf ? `🧝 ${coal ? `Coal for ${k.name} — the elf checked the list.` : `The elf stuffed ${k.name}'s stocking!`}` : msg, 2.2); this.updateObjectives();
    }
  }
  stealPicker() {
    const f = this.flags, ui = this.ctx.ui, sfx = this.ctx.sfx;
    const names = [...new Set(this.pile.children.map(p => p.userData.kid))], pk = this.packOf();
    if (pk && pk.loot <= 0) { sfx.bad(); return ui.toast('Your loot sacks are full! Pack more sacks next time.', 2.2); }
    this.paused = true;
    ui.picker({ title: 'The present pile', hint: 'Every tag has a name. Take only the NAUGHTY kids\' presents (<b>L</b> = list).', opts: names.map(nm => ({ col: '#5a3a1a', label: `${nm}'s presents`, sub: `${this.pile.children.filter(p => p.userData.kid === nm).length} boxes${this.pile.children.some(p => p.userData.kid === nm && p.userData.santa) ? ' · incl. Santa\'s!' : ''}`, nm })) }, this.bind((o) => {
      this.paused = false;
      const k = this.kids.find(x => x.name === o.nm);
      if (this.vs && f.gifts[o.nm]) { delete f.gifts[o.nm]; this.pls[0].ledger.push([`Krampus stole ${o.nm}'s present!`, -40]); this.giftGlow.visible = true; ui.toast(`👹 Krampus swiped ${o.nm}'s present from Santa! (Santa −40)`, 2.6); }
      this.pile.children.filter(p => p.userData.kid === o.nm).forEach(p => { this.pile.remove(p); this.addLoot(p.children[0].material.color.getHex()); });
      f.stolen[o.nm] = true; if (pk) pk.loot--; this.makeNoise(10, this.GIFT.x, this.GIFT.z); sfx.rustle();
      if (k.nice) { f.niceStolen++; f.listWrong++; sfx.bad(); this.ctx.G.canes = Math.max(0, this.ctx.G.canes - 30); ui.toast(`${o.nm} is on the NICE list! Even Krampus has rules. (−30)`, 2.5); this.award(`Robbed nice ${o.nm}`, -30); }
      else { f.listRight++; ui.toast(`${o.nm}'s presents: yoink.`, 1.5); this.award(`Raided ${o.nm}`, 35); }
      this.updateObjectives();
    }));
  }
  addLoot(color) {
    const rig = this.player.userData.rig, n = rig.loot.children.length;
    const b = present(0.22, 0.2, 0.22, color); b.position.set(rand(-0.15, 0.15), n * 0.12, rand(-0.12, 0.12)); b.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(-0.4, 0.4)); rig.loot.add(b);
  }
  eatTick(p) {
    const f = this.flags, n = this.cookies.length, gone = Math.floor(p * n);
    this.cookies.forEach((c, i) => { c.visible = i >= gone; });
    this.milk.scale.y = Math.max(0.05, 1 - p); this.milk.position.y = 0.48 + 0.075 * this.milk.scale.y;
    if (gone > (this._lastBite ?? -1)) { this._lastBite = gone; this.ctx.sfx.crunch(); this.makeNoise(9, -7.2, 4); if (!this.isSanta) { const t = this.player.userData.rig.tongue; t.visible = true; setTimeout(() => t.visible = false, 250); } }
    if (p >= 1) { f.cookies = 1; this.award('Cookies & milk', 30); this.ctx.ui.toast(this.isSanta ? 'Mmm. Mrs. Claus can\'t know about this.' : 'SLURP. Delicious.', 1.8); this.ctx.sfx.good(); this.updateObjectives(); }
  }
  hide(h) {
    this.hidden = h; this.hidePrev = this.player.position.clone();
    this.player.position.set(h.x, 0, h.z);
    if (h.pose === 'inside') this.player.visible = false;
    else { this.player.rotation.y = h.ry; this.player.scale.set(this.pScale, this.pScale * 0.72, this.pScale); }
    this.ctx.sfx.rustle(); this.ctx.ui.toast(`Hidden ${h.name}. People can't see you. (Dogs can still smell you!)`, 2);
  }
  unhide() {
    if (!this.hidden) return; this.hidden = null;
    this.player.visible = true; this.player.scale.setScalar(this.pScale);
    this.player.position.copy(this.hidePrev);
  }
  makeNoise(n, x, z, fromDog = false) {
    if (this.freezeT > 0) return;
    this.lastNoise = { x, z };
    const room = roomAt(x, z);
    for (const p of this.npcs) {
      if (p.state !== 'sleep' || p.immune || this.inCloud(p.root.position)) continue;
      const d = Math.hypot(p.root.position.x - x, p.root.position.z - z);
      const att = THREE.MathUtils.clamp(1.5 - d / 9, 0.15, 1.5) * (roomAt(p.bed.stand.x, p.bed.stand.z) === room ? 1 : 0.5) * (p.kind === 'parent' ? 0.6 : 1);
      p.wake += n * att * this.sens;
    }
    if (this.dog && !fromDog && this.dog.state === 'sleep' && !this.inCloud(this.dog.root.position)) {
      const d = Math.hypot(this.dog.root.position.x - x, this.dog.root.position.z - z);
      this.dog.wake += n * THREE.MathUtils.clamp(1.4 - d / 8, 0.2, 1.4) * this.sens;
    }
  }
  escape() {
    if (this.vs) return this.knockOut('escaped');
    if (this.finished) return; this.finished = true;
    const f = this.flags, lines = [];
    let earned = 0; const add = (label, v) => { if (v) { lines.push([label, v]); earned += v; } };
    const nice = this.kids.filter(k => k.nice), naughty = this.kids.filter(k => !k.nice);
    if (this.isSanta) {
      add(`Right presents ×${Object.keys(f.gifts).length}`, Object.keys(f.gifts).length * 40);
      add(`Stockings matched the list ×${f.listRight}`, f.listRight * 15);
      add(`Stockings wrong ×${f.listWrong}`, -f.listWrong * 20);
      add('Cookies & milk', f.cookies ? 30 : 0); add(`Believers ×${f.believers.length}`, f.believers.length * 50);
    } else {
      const got = naughty.filter(k => f.stolen[k.name]).length, coal = naughty.filter(k => f.stock[k.name]).length;
      add(`Naughty kids raided ×${got}`, got * 35); add(`Coal matched the list ×${coal}`, coal * 15);
      add(`Nice kids wronged ×${f.listWrong}`, -f.listWrong * 25); add('Cookies snatched', f.cookies ? 30 : 0);
    }
    (f.mdone || []).forEach(([l, p]) => add(`⭐ ${l}`, p));
    add('Golden candy cane', f.golden ? 25 : 0); add(`Santa traps disarmed ×${f.disarmed}`, f.disarmed * 10);
    add('Ghost bonus (nobody woke up)', !f.woke && !f.seen ? 40 : 0);
    add('Speed bonus', Math.max(0, Math.round((180 - this.time) * 0.4)));
    const T = this.tasks, ok = (task, cond) => !T.has(task) || cond;
    const complete = (this.isSanta ? ok('gifts', nice.every(k => f.gifts[k.name])) && ok('stockings', this.kids.every(k => f.stock[k.name]))
      : ok('gifts', naughty.every(k => f.stolen[k.name])) && ok('stockings', naughty.every(k => f.stock[k.name]))) && ok('cookies', !!f.cookies) && (!this.missions.length || !!f.mission);
    const stars = Math.max(1, Math.min(3, 1 + (complete ? 1 : 0) + (!f.woke && !f.seen && f.listWrong === 0 ? 1 : 0)));
    this.ctx.sfx.freeze(); this.ctx.sfx.bells(); this.ctx.ui.prompt(''); if (this.mini) this.mini.close();
    this.startExit();
    setTimeout(() => this.ctx.onEscape({ earned, lines, time: this.time, stars, complete, flags: f, kids: this.kids }), 2700);
  }
  // up the chimney by magic: time slows, sparkles swirl, and you spin up the flue
  startExit() {
    this.exitAnim = 0; const K = !this.isSanta;
    document.body.classList.remove('fp', 'aim'); document.body.classList.add('magic'); document.body.classList.toggle('krampus', K);
    this.player.visible = true; this.marker.visible = false; if (this.hidden) this.unhide(); this.player.visible = true;
    const N = 260, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.exitParts = Array.from({ length: N }, () => ({ a: Math.random() * 6.28, r: 0.3 + Math.random() * 0.9, y: Math.random() * 3, s: 0.5 + Math.random() * 1.5 }));
    this.exitSpark = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.glow, size: 0.2, color: K ? 0x60ff9a : 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.exitSpark.frustumCulled = false; this.scene.add(this.exitSpark);
    this.exitLight = new THREE.PointLight(K ? 0x50ff90 : 0xffd080, 0, 7, 1.4); this.scene.add(this.exitLight);
    this.exitFrom = this.player.position.clone(); this.exitYaw = this.camMode === 'fp' ? this.yaw + Math.PI : Math.atan2(this.camera.position.x - this.exitFrom.x, this.camera.position.z - this.exitFrom.z);
    if (this.camMode === 'fp') this.camera.fov = 62, this.camera.updateProjectionMatrix();
    setTimeout(() => this.ctx.sfx.whoosh(), 900); setTimeout(() => { this.ctx.ui.flash(K ? '#60ff90' : '#fff0c0'); this.ctx.sfx.bells(); }, 2100);
  }
  exitTick(dt) {
    const a = this.exitAnim += dt, P = this.player.position, C = this.chimneyPt, up = THREE.MathUtils.smoothstep(a, 0.8, 2.2);
    P.x = this.exitFrom.x + (C.x - this.exitFrom.x) * Math.min(1, a * 1.5); P.z = this.exitFrom.z + (C.z - this.exitFrom.z) * Math.min(1, a * 1.5);
    P.y = up * 4.2; this.player.rotation.y += dt * (2 + up * 14);
    this.player.scale.setScalar((this.pScale || 1) * (1 - up * 0.85));
    const op = Math.min(1, a / 0.5) * (a > 2.1 ? Math.max(0, 1 - (a - 2.1) * 3) : 1);
    this.exitSpark.material.opacity = op; this.exitLight.intensity = 9 * op; this.exitLight.position.set(P.x, P.y + 1, P.z);
    const arr = this.exitSpark.geometry.attributes.position.array;
    this.exitParts.forEach((q, i) => { q.a += dt * q.s * (2 + up * 6); q.y += dt * q.s * (0.3 + up * 4); if (q.y > 3.4) q.y -= 3.4;
      const r = q.r * (1 - up * 0.5); arr[i * 3] = P.x + Math.cos(q.a) * r; arr[i * 3 + 1] = P.y * 0.6 + q.y; arr[i * 3 + 2] = P.z + Math.sin(q.a) * r; });
    this.exitSpark.geometry.attributes.position.needsUpdate = true;
  }
  busted(n) {
    if (this.vs) return this.knockOut('busted', n);
    if (this.finished) return;
    if (this.spy && (this.caught = (this.caught || 0) + 1) < 3) return this.poofAway(n); this.finished = true; this.ctx.sfx.bad(); this.ctx.ui.flash('#ffffff');
    this.ctx.ui.prompt('');
    setTimeout(() => this.ctx.onBusted({ by: n.name, family: this.fam.family }), 700);
  }

  // Santa magic: a grown-up sees you, poof, you're back at the fireplace and they think it was a dream
  poofAway(n) {
    const ui = this.ctx.ui, P = this.player.position, F = this.living.FP;
    if (this.hidden) this.unhide(); if (this.camo > 0) this.endCamo(); if (this.mini) this.mini.close();
    this.spy.burst(new THREE.Vector3(P.x, 1, P.z), 0xffe0a0, 40);
    P.set(this.HEARTH.x + F.nx * 0.6, 0, this.HEARTH.z + F.nz * 0.6); this.yaw = F.ry; this.pitch = -0.12; this.player.rotation.y = F.ry;
    this.spy.burst(new THREE.Vector3(P.x, 1, P.z), 0xffe0a0, 40); ui.flash('#fff4d0'); this.ctx.sfx.freeze(); this.ctx.sfx.bells();
    this.ctx.G.canes = Math.max(0, this.ctx.G.canes - 20); this.flags.seen = true;
    for (const p of this.npcs) { p.alert = false; p.sight = 0; p.wake = 0; if (p.state !== 'sleep' && p.state !== 'happy') { p.speed = p.kind === 'kid' ? 1.2 : 1.0; p.path = navPath(p.root.position, p.bed.stand); p.state = 'dream'; this.setIcon(p, 'yawn…', '#d8b0ff'); } }
    if (this.dog) this.dustDog(); if (this.cat) { this.cat.sight = 0; this.cat.state = 'nap'; this.cat.t = 30; }
    ui.toast(`✨ POOF! Santa magic! ${n.name} rubs their eyes: "…must have been a dream." <small>(−20 🍬 · ${3 - this.caught === 1 ? 'one more and' : 'two more and'} you're busted)</small>`, 3.6);
  }

  // ---------------------------------------------------------------- input
  onKey(code) { return this.vs ? this.vsKey(code) : this._onKey(code); }
  _onKey(code) {
    const ui = this.ctx.ui, sfx = this.ctx.sfx, G = this.ctx.G;
    if (this.belief) {
      const map = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', KeyW: '↑', KeyS: '↓', KeyA: '←', KeyD: '→' };
      if (!map[code]) return;
      if (map[code] === this.belief.seq[this.belief.i]) { this.belief.i++; sfx.tone(600 + this.belief.i * 200, 0.15, { gain: 0.1 }); ui.belief(this.belief.seq, this.belief.i, this.belief.n.name); if (this.belief.i >= this.belief.seq.length) this.endBelief(true); }
      else this.endBelief(false);
      return;
    }
    if (this.mini && this.mini.owner === this.cur && !this.paused) { if (code === 'Escape' || code === 'Backspace') return this.mini.close(); return this.mini.key(code); }
    if (this.paused || this.finished) return;
    if (code === 'KeyC') {
      const order = this.vs ? ['house', 'close'] : ['fp', 'house', 'close'], next = order[(order.indexOf(this.camMode) + 1) % order.length];
      this.setView(next); ui.toast({ fp: 'View: first person', house: 'View: whole house', close: 'View: close-up' }[next], 1); return;
    }
    if (this.hidden) { if (['KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) this.unhide(); return; }
    if (this.spy && this.spy.key(code)) return;
    if (code === 'KeyE' && this.near && !this.near.hold) this.near.act();
    if (code === 'Digit1' || code === 'Numpad1') return this.useGadget('camo');
    if (code === 'Digit2' || code === 'Numpad2') return this.useGadget('dust');
    if (code === 'Digit3' || code === 'Numpad3') return this.useGadget('decoy');
    if (this.vs && (code === 'KeyQ' || code === 'KeyF')) return;
    if (code === 'KeyQ') {
      if (this.freezeT > 0) return;
      if (G.canes < 50) return ui.toast('Time Freeze needs 50 candy canes', 1.5);
      G.canes -= 50; this.freezeT = 6; sfx.freeze(); ui.freeze(true); ui.toast('TIME FREEZE! 6 seconds', 1.5);
    }
    if (code === 'KeyF') {
      if (G.canes < 30) return ui.toast('Dream Dust needs 30 candy canes', 1.5);
      G.canes -= 30; sfx.freeze(); ui.flash('#c8a0ff');
      for (const n of this.npcs) { n.wake = 0; if (!n.alert && ['stir', 'look', 'walk'].includes(n.state)) { if (n.state === 'stir') this.layDown(n); else { n.path = navPath(n.root.position, n.bed.stand); n.state = 'return'; } } }
      if (this.dog) { this.dog.wake = 0; if (this.dog.state !== 'sleep') { this.dog.state = 'return'; this.dog.path = navPath(this.dog.root.position, this.dog.home); } }
      ui.toast('Dream Dust: the whole house sinks into deep sleep', 2);
    }
    if (code === 'KeyT') {
      const D = this.dog;
      if (this.cat && Math.hypot(this.cat.root.position.x - this.player.position.x, this.cat.root.position.z - this.player.position.z) < 3 && (!D || D.state === 'sleep')) return ui.toast(`${this.cat.name} sniffs the biscuit and looks insulted. Cats hate biscuits — try a Jingle Decoy or Sleepy Dust.`, 2.4);
      if (!D) return ui.toast('No dog in this house', 1.2);
      if (D.state === 'sleep') return ui.toast(`${D.name} is asleep — save the treat`, 1.2);
      const d = Math.hypot(D.root.position.x - this.player.position.x, D.root.position.z - this.player.position.z);
      if (d > 4.5) return ui.toast(`Get closer to ${D.name} to toss a treat`, 1.2);
      if (this.treats <= 0) return ui.toast('Out of treats!', 1.2);
      this.treats--; D.state = 'eat'; D.eatT = 3; sfx.crunch(); ui.toast(this.isSanta ? `A biscuit for ${D.name}. Good dog…` : `A sausage. Good doggy…`, 1.8);
    }
  }
  startBelief(n) {
    const keys = ['↑', '↓', '←', '→'], seq = Array.from({ length: 4 }, () => keys[Math.floor(Math.random() * 4)]);
    this.belief = { seq, i: 0, t: 3.2, n, p: this.cur }; this.ctx.sfx.gasp();
    this.ctx.ui.belief(seq, 0, n.name);
  }
  endBelief(ok) {
    const ui = this.ctx.ui, n = this.belief.n; this.belief = null; ui.belief(null);
    if (ok) {
      this.flags.believers.push(n.name); n.immune = true; this.award(`Believer: ${n.name}`, 50); this.ctx.sfx.good(); this.setIcon(n, '♥', '#ff9ab0');
      n.path = navPath(n.root.position, n.bed.stand); n.state = 'happy';
      ui.toast(`${n.name} whispers: "I KNEW you were real!" and tiptoes back to bed. +Believer`, 3.5);
    } else this.kidYells(n, `"MOM! DAD! SANTA'S IN THE HOUSE!"`);
  }
  kidYells(n, msg) {
    this.ctx.sfx.bad(); this.ctx.ui.toast(msg, 2.6);
    n.immune = true; n.path = navPath(n.root.position, n.bed.stand); n.state = 'flee'; n.speed = 3; this.setIcon(n, '!!', '#ff6040');
    const at = { x: this.player.position.x, z: this.player.position.z };
    for (const p of this.npcs) if (p.kind === 'parent') this.stir(p, at, 'alert');
  }
  spotted(n) {
    n.sight = 0;
    if (n.kind === 'parent') return this.busted(n);
    if (this.isSanta) {
      if (n.nice) return this.startBelief(n);
      this.ctx.ui.flash('#ffffff'); return this.kidYells(n, `📸 ${n.name} (naughty list!) snapped a photo and is yelling for the grown-ups!`);
    }
    this.stunT = 2.2; this.ctx.ui.flash('#ffffff'); this.kidYells(n, `"I'VE BEEN GOOD!!" — ${n.name} stuns Krampus and screams for help!`);
  }

  // ---------------------------------------------------------------- spy gadgets
  buildGadgets() {
    const S = this.scene;
    const bag = new THREE.MeshStandardMaterial({ color: this.isSanta ? 0x8a6a4a : 0x7a8a9a, roughness: 1 });
    this.sackProp = new THREE.Group(); S.add(this.sackProp); this.sackProp.visible = false;
    const b = mesh(new THREE.SphereGeometry(0.55, 16, 12), bag, 0, 0.45, 0, this.sackProp); b.scale.set(1, 0.85, 0.9);
    mesh(new THREE.SphereGeometry(0.3, 12, 10), bag, 0.25, 0.3, 0.3, this.sackProp);
    mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.22, 10), bag, 0, 0.95, 0, this.sackProp);
    mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc8a060 }), 0, 0.86, 0, this.sackProp).rotation.x = Math.PI / 2;
    const sock = mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), new THREE.MeshStandardMaterial({ color: 0xd03040, roughness: 1 }), -0.3, 0.75, 0.25, this.sackProp); sock.rotation.z = 1.1;
  }
  spend(id, cost) {
    const G = this.ctx.G;
    if (this.kit[id] > 0) { this.kit[id]--; return true; }
    const pk = this.packOf(); if (pk && pk.kit[id] > 0) { pk.kit[id]--; return true; }
    if (G.canes >= cost) { G.canes -= cost; return true; }
    this.ctx.ui.toast(`Out of that gadget — a spare costs ${cost} candy canes`, 1.6); return false;
  }
  useGadget(id) {
    const ui = this.ctx.ui, sfx = this.ctx.sfx, P = this.player.position;
    if (this.hidden) return ui.toast('Come out of hiding first', 1.2);
    if (id === 'camo') {
      if (this.camo > 0) return this.endCamo('Camouflage off');
      if (!this.spend('camo', 20)) return;
      this.camo = 18; this.player.visible = false; this.sackProp.visible = true;
      this.sackProp.position.set(P.x, 0, P.z); this.sackProp.rotation.y = Math.random() * 6;
      sfx.rustle(); ui.toast('🎒 CAMO SACK: you\'re a lumpy laundry bag. People walk right past — as long as you <b>don\'t move</b>. (Dogs still smell you.)', 3);
    }
    if (id === 'dust') {
      if (!this.spend('dust', 15)) return;
      const R = 3.8, g = new THREE.Group(); g.position.set(P.x, 0, P.z); this.scene.add(g);
      const ring = mesh(new THREE.RingGeometry(R - 0.12, R, 48), new THREE.MeshBasicMaterial({ color: 0xc8a0ff, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.03, 0, g); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
      const motes = [];
      for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xd8b0ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * R; sp.position.set(Math.cos(a) * r, rand(0.2, 1.8), Math.sin(a) * r); sp.scale.setScalar(rand(0.15, 0.35)); sp.userData.b = sp.position.y; g.add(sp); motes.push(sp); }
      this.clouds.push({ x: P.x, z: P.z, r: R, t: 25, g, motes, ring });
      sfx.freeze(); ui.flash('#c8a0ff');
      let n = 0;
      for (const p of this.npcs) if (Math.hypot(p.root.position.x - P.x, p.root.position.z - P.z) < R) { if (this.dustNPC(p)) n++; else p.wake = 0; }
      if (this.dog && Math.hypot(this.dog.root.position.x - P.x, this.dog.root.position.z - P.z) < R) this.dustDog();
      ui.toast(`✨ SLEEPY DUST: for 25 s nobody in the purple circle can be woken${n ? ` — and ${n} sleepy head${n > 1 ? 's' : ''} yawn${n > 1 ? '' : 's'} back to bed` : ''}.`, 3);
    }
    if (id === 'decoy') {
      if (!this.spend('decoy', 10)) return;
      const a = this.player.rotation.y, dx = Math.sin(a), dz = Math.cos(a);
      const d = Math.max(1.2, Math.min(7, this.rayDist(P.x, P.z, dx, dz, 7) - 0.4));
      const x = THREE.MathUtils.clamp(P.x + dx * d, -9.5, 9.5), z = THREE.MathUtils.clamp(P.z + dz * d, -6.5, 6.5);
      const toy = new THREE.Group(); toy.position.set(P.x, 1, P.z); this.scene.add(toy);
      mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xc02030, roughness: 0.4 }), 0, 0.12, 0, toy);
      mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8b040, metalness: 0.8, roughness: 0.3 }), 0, 0.3, 0, toy);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(1.6); gl.position.y = 0.3; toy.add(gl);
      const lab = this.decoyLabel || (this.decoyLabel = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g2 = c.getContext('2d'); g2.font = 'bold 64px Georgia'; g2.textAlign = 'center'; g2.fillStyle = '#ffe080'; g2.strokeStyle = '#000'; g2.lineWidth = 8; g2.strokeText('♪ jingle ♪', 256, 80); g2.fillText('♪ jingle ♪', 256, 80); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
      const ls = new THREE.Sprite(new THREE.SpriteMaterial({ map: lab, transparent: true, depthTest: false })); ls.scale.set(1.6, 0.4, 1); ls.position.y = 1.0; ls.renderOrder = 11; toy.add(ls);
      this.decoys.push({ x, z, t: 7, fly: 0, from: P.clone(), g: toy, lured: false });
      sfx.whoosh(); ui.toast('🔔 JINGLE DECOY thrown! Anyone awake will go check it out — slip away the other way.', 2.6);
    }
    if (this.spy) this.spy.draw(true); else if (!this.vs) this.ctx.ui.gadgets(this.kitView(), this.ctx.G.canes);
  }
  fire() { this.spy?.fire(); }
  dustNPC(p) {
    if (!['stir', 'walk', 'look'].includes(p.state)) return false;
    if (p.state === 'stir') { this.layDown(p); p.wake = 0; return true; }
    p.alert = false; p.sight = 0; p.wake = 0; p.speed = p.kind === 'kid' ? 1.2 : 1.0; p.path = navPath(p.root.position, p.bed.stand); p.state = 'return';
    this.setIcon(p, 'yawn…', '#d8b0ff'); return true;
  }
  dustDog() { const D = this.dog; D.wake = 0; if (D.state !== 'sleep' && D.state !== 'return') { D.state = 'return'; D.path = navPath(D.root.position, D.home); this.ctx.ui.toast(`${D.name} yawns and trots back to bed`, 1.6); } }
  inCloud(pos) { return this.clouds.some(c => Math.hypot(pos.x - c.x, pos.z - c.z) < c.r); }
  endCamo(msg) { this.camo = 0; this.player.visible = true; this.sackProp.visible = false; if (msg) this.ctx.ui.toast(msg, 1.2); }
  lure(x, z) {
    let n = 0;
    for (const p of this.npcs) {
      if (!['walk', 'look', 'return'].includes(p.state) || p.immune) continue;
      p.goal = { x, z }; p.path = navPath(p.root.position, p.goal); p.state = 'walk'; p.why = 'decoy'; p.alert = false; this.setIcon(p, '?', '#ffe080'); n++;
    }
    const D = this.dog;
    if (D && ['run', 'bark', 'sniff', 'wake'].includes(D.state)) { D.state = 'decoy'; D.path = navPath(D.root.position, { x, z }); n++; }
    if (this.cat && this.cat.state !== 'nap') { const C = this.cat; C.state = 'chase'; C.path = navPath(C.root.position, { x, z }); C.sight = 0; C.t = 6; n++; }
    if (n) this.ctx.ui.toast('"What was that?" — they\'re heading for the jingle', 1.8);
  }
  tickCamo(dt) { if (this.camo > 0) { this.camo -= dt; this.sackProp.scale.y = 1 + Math.sin(this.t * 1.5) * 0.02; if (this.camo <= 0) this.endCamo('The camo sack slips off!'); } }
  updateGadgets(dt, frozen) {
    if (!this.vs) this.tickCamo(dt);
    for (const c of this.clouds) {
      c.t -= dt; c.ring.material.opacity = Math.min(0.5, c.t / 4) * (0.7 + Math.sin(this.t * 3) * 0.3);
      c.motes.forEach((m, i) => { m.position.y = m.userData.b + Math.sin(this.t * 1.2 + i) * 0.15; m.material.opacity = Math.min(0.7, c.t / 4); });
      if (!frozen) for (const p of this.npcs) if (Math.hypot(p.root.position.x - c.x, p.root.position.z - c.z) < c.r) { if (p.state === 'sleep') p.wake = 0; else if (!p.immune && ['walk', 'look', 'stir'].includes(p.state) && p.why !== 'decoy') this.dustNPC(p); }
      if (!frozen && this.dog && Math.hypot(this.dog.root.position.x - c.x, this.dog.root.position.z - c.z) < c.r) this.dustDog();
      if (!frozen && this.cat && this.cat.state !== 'nap' && Math.hypot(this.cat.root.position.x - c.x, this.cat.root.position.z - c.z) < c.r) { this.cat.state = 'nap'; this.cat.t = 45; this.cat.sight = 0; this.ctx.ui.toast(`${this.cat.name} curls up for a nap 💤`, 1.6); }
      if (c.t <= 0) this.scene.remove(c.g);
    }
    this.clouds = this.clouds.filter(c => c.t > 0);
    for (const d of this.decoys) {
      if (d.fly < 1) { d.fly = Math.min(1, d.fly + dt * 2.2); const f = d.fly; d.g.position.set(d.from.x + (d.x - d.from.x) * f, 0.9 * Math.sin(f * Math.PI) + (1 - f) * 0.8, d.from.z + (d.z - d.from.z) * f); if (d.fly >= 1) { d.g.position.set(d.x, 0, d.z); this.lure(d.x, d.z); } continue; }
      d.t -= dt; d.g.rotation.y += dt * 6; d.g.position.y = Math.abs(Math.sin(this.t * 10)) * 0.05;
      d.ring = (d.ring || 0) - dt; if (d.ring <= 0) { d.ring = 0.5; this.ctx.sfx.tone(1400 + Math.random() * 400, 0.12, { gain: 0.05 }); }
      if (d.t <= 0) this.scene.remove(d.g);
    }
    this.decoys = this.decoys.filter(d => d.fly < 1 || d.t > 0);
  }

  // ---------------------------------------------------------------- update
  update(dt, keys) {
    const ui = this.ctx.ui; this.t += dt * (this.exitAnim !== undefined ? 0.2 : 1);   // time slows while the magic happens
    this.flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(this.t * 14 + i * 2) * 0.2 + Math.random() * 0.1; });
    this.fireLight.intensity = 26 + Math.sin(this.t * 13) * 5 + Math.random() * 4;
    this.giftGlow.material.opacity = 0.15 + Math.sin(this.t * 3) * 0.1;
    for (const k in this.letterSpots) this.letterSpots[k].glow.material.opacity = 0.2 + Math.sin(this.t * 3) * 0.12;
    this.updateCamera(dt);
    const P = this.player.position, Ps = this.vs ? this.pls.filter(p => !p.out).map(p => p.player.position) : [P];
    const nearP = (x, z) => Math.min(99, ...Ps.map(q => Math.hypot(q.x - x, q.z - z)));
    if (this.vs) this.pls.forEach(p => { if (p === this.cur) p.hidden = this.hidden; p.marker.position.set(p.player.position.x, 0.02, p.player.position.z); p.marker.visible = !p.hidden && !p.out; });
    else { this.marker.position.set(P.x, 0.02, P.z); this.marker.visible = !this.hidden; }
    this.hideMarks.forEach(({ ring, lab }, i) => { const d = nearP(this.hides[i].x, this.hides[i].z); const near = d < 5; ring.material.opacity = near ? 0.55 + Math.sin(this.t * 4) * 0.2 : 0.18; lab.visible = near && !this.hidden; });
    for (const n of this.npcs) n.icon.position.set(n.root.position.x, n.state === 'sleep' ? 1.3 : n.kind === 'kid' ? 1.75 : 2.35, n.root.position.z + (n.state === 'sleep' && n.bed.ry === 0 ? -0.9 : 0));
    this.squeaks.forEach(q => { q.cool -= dt; if (q.cool <= 0) q.g.scale.y = 1; });
    if (this.golden) { this.golden.g.rotation.y += dt * 2; this.golden.sp.material.opacity = 0.6 + Math.sin(this.t * 5) * 0.4; }
    this.traps.forEach(t => { t.sign.visible = t.armed && (this.up.spyglass || nearP(t.x, t.z) < 3.2); });
    if (this.exitAnim !== undefined) { this.exitTick(dt); return; }
    if ((this.belief || this.finished) && this.mini) this.mini.close();
    if (this.belief) { this.belief.t -= dt; ui.beliefTimer(this.belief.t / 3.2); if (this.belief.t <= 0) { if (this.vs) this.as(this.belief.p, () => this.endBelief(false)); else this.endBelief(false); } return; }
    if (this.paused || this.finished) return;
    this.time += dt;
    const frozen = this.freezeT > 0;
    if (frozen) { this.freezeT -= dt; if (this.freezeT <= 0) { ui.freeze(false); ui.toast('Time resumes…', 1); } }
    if (this.vs) {
      for (const p of this.pls) if (!p.out) this.as(p, () => { const k = this.mapKeys(keys, p.who); this.movePlayer(dt, k); this.tickCamo(dt); this.updateInteract(dt, k); });
      const pr = this.pls.filter(p => !p.out && p.prompt); ui.prompt(pr.map(p => p.prompt).join(' &nbsp;&nbsp;·&nbsp;&nbsp; '), Math.max(0, ...pr.map(p => p.prog || 0)));
      this.updateGadgets(dt, frozen);
      if (this.finished) return;
    } else {
    this.movePlayer(dt, keys);
    this.updateGadgets(dt, frozen);
    this.updateInteract(dt, keys);
    }
    for (const m of this.missions) m.update?.(dt);
    this.spy?.update(dt);
    if (!frozen) {
      this.schedule(dt);
      for (const n of this.npcs) { this.updateNPC(n, dt); if (this.finished || this.belief) break; }
      if (this.dog && !this.finished) { if (this.vs) this.use(this.nearest(this.dog.root.position)); this.updateDog(dt); }
      if (this.cat && !this.finished) { if (this.vs) this.use(this.nearest(this.cat.root.position)); this.updateCat(dt); }
    }
    if (this.vs) { for (const p of this.pls) if (p !== this.cur) p.noise = Math.max(0, p.noise - 30 * dt); }
    this.noise = Math.max(0, this.noise - 30 * dt);
    const sleepers = this.npcs.filter(n => n.state === 'sleep' && !n.immune);
    const wake = Math.max(0, ...sleepers.map(n => n.wake), this.dog && this.dog.state === 'sleep' ? this.dog.wake : 0);
    const sight = Math.max(0, ...this.npcs.map(n => n.sight), this.cat ? this.cat.sight : 0);
    const awake = this.npcs.filter(n => n.state !== 'sleep' && n.state !== 'happy' && n.state !== 'flee');
    let alarm = null;
    const searching = awake.find(n => n.kind === 'parent' && n.alert), up = awake.find(n => n.kind === 'parent'), kid = awake.find(n => n.kind === 'kid');
    if (searching) alarm = `${searching.name.toUpperCase()} IS SEARCHING — HIDE!`;
    else if (up) alarm = `${up.name.toUpperCase()} IS UP — STAY OUT OF THE LIGHT`;
    else if (kid) alarm = `${kid.name.toUpperCase()} IS AWAKE`;
    else if (this.dog && ['run', 'bark', 'sniff'].includes(this.dog.state)) alarm = `${this.dog.name.toUpperCase()} IS BARKING — TREAT (T)`;
    else if (this.cat && this.cat.state === 'meow') alarm = `${this.cat.name.toUpperCase()} IS MEOWING AT YOU`;
    if (this.vs) { this.save(this.cur); this.pls.forEach(p => { p.kv = this.kitView(p.kit, p.who); }); ui.vsBar(this.pls); }
    ui.updateHouse({ camo: this.vs ? 0 : this.camo, kit: this.vs || this.spy ? null : this.kitView(), canes: this.ctx.G.canes, clock: this.ctx.G.night.clock, noise: this.vs ? Math.max(...this.pls.map(p => p.noise)) : this.noise, wake, sight, alarm, freeze: this.freezeT, treats: this.treats, hidden: !this.vs && this.hidden && this.hidden.name, dog: this.dog });
  }

  schedule(dt) {
    this.kidCheckT -= dt; this.parentTripT -= dt;
    if (this.kidCheckT <= 0) {
      this.kidCheckT = rand(45, 65);
      const k = this.npcs.filter(n => n.kind === 'kid' && n.state === 'sleep' && !n.immune);
      if (k.length) this.stir(k[Math.floor(Math.random() * k.length)], { x: this.livingMid.x + rand(-0.6, 0.6), z: this.livingMid.z + rand(-0.6, 0.6) }, 'check');
    }
    if (this.parentTripT <= 0) {
      this.parentTripT = rand(70, 95);
      const p = this.npcs.filter(n => n.kind === 'parent' && n.state === 'sleep');
      if (p.length) this.stir(p[0], this.FRIDGE, 'trip');
    }
  }

  follow(n, dt, anim = true) {
    const tgt = n.path[0]; if (!tgt) return true;
    const pos = n.root.position, dx = tgt.x - pos.x, dz = tgt.z - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.06) { n.path.shift(); return n.path.length === 0; }
    const step = Math.min(d, n.speed * dt); pos.x += dx / d * step; pos.z += dz / d * step;
    const want = Math.atan2(dx, dz), cur = n.root.rotation.y, diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
    n.root.rotation.y = cur + diff * Math.min(1, dt * 8);
    if (anim && n.rig) { n.walk = (n.walk || 0) + dt * n.speed * 5; const s = Math.sin(n.walk) * 0.5; n.rig.legs[0].rotation.x = s; n.rig.legs[1].rotation.x = -s; n.rig.arms[0].rotation.x = -s * 0.5; n.rig.arms[1].rotation.x = n.spot ? -0.9 : s * 0.5; }
    return false;
  }

  updateNPC(n, dt) {
    switch (n.state) {
      case 'sleep': n.wake = Math.max(0, n.wake - 4 * dt); if (n.wake >= 100 && !n.immune) this.stir(n, this.lastNoise || this.livingMid, 'noise'); break;
      case 'stir': n.stirT -= dt; n.model.rotation.x = -Math.PI / 2 + Math.min(1, n.stirMax - n.stirT) * 0.6;
        if (n.stirT <= 0) { this.getUp(n); n.path = navPath(n.root.position, n.goal); n.state = 'walk'; this.setIcon(n, n.alert ? '!' : '?', n.alert ? '#ff8060' : '#ffe080'); } break;
      case 'walk': if (this.follow(n, dt)) { n.state = 'look'; n.lookT = n.alert ? 7 : n.why === 'trip' ? 3 : 4.5; n.lookBase = n.root.rotation.y; } break;
      case 'look': n.lookT -= dt; n.root.rotation.y = n.lookBase + Math.sin(this.t * 1.4) * 1.1; if (n.lookT <= 0) { n.path = navPath(n.root.position, n.bed.stand); n.state = 'return'; this.setIcon(n, '…', '#cccccc'); } break;
      case 'return': case 'happy': case 'flee': case 'dream':
        if (this.follow(n, dt)) { const st = n.state; this.layDown(n); n.wake = 30; n.alert = false; n.speed = n.kind === 'kid' ? 1.5 : 1.25; if (st === 'happy') this.setIcon(n, '♥', '#ff9ab0'); }
        break;
    }
    n.icon.material.opacity = n.state === 'sleep' ? 0.45 + Math.sin(this.t * 2 + n.root.position.x) * 0.25 : 1;
    const looking = n.state === 'walk' || n.state === 'look' || n.state === 'return';
    n.cone.material.opacity += ((looking ? (n.kind === 'kid' ? 0.22 : 0.18) : 0) - n.cone.material.opacity) * Math.min(1, dt * 6);
    if (looking) {
      this.drawCone(n);
      const d = this.seeAny(n);
      if (d) { n.sight += (50 + (n.range - d) * 16) * dt * (this.spy ? 0.7 : 1); this.flags.seen = true; } else n.sight = Math.max(0, n.sight - 30 * dt);
      if (n.sight >= 100) this.spotted(n);
    } else n.sight = Math.max(0, n.sight - 30 * dt);
  }
  rayDist(ox, oz, dx, dz, max) {
    if (!this._occ) this._occ = this.colliders.filter(c => c.wall || c.cover);
    let t = max; for (const c of this._occ) { const h = rayBox(ox, oz, dx, dz, c); if (h < t) t = h; } return t;
  }
  drawCone(n) {
    const pos = n.root.position, a0 = n.root.rotation.y, arr = n.cone.geometry.attributes.position.array;
    arr[0] = pos.x; arr[1] = 0.03; arr[2] = pos.z;
    for (let i = 0; i <= 25; i++) {
      const a = a0 - n.half + (i / 25) * n.half * 2, dx = Math.sin(a), dz = Math.cos(a), r = this.rayDist(pos.x, pos.z, dx, dz, n.range);
      arr[(i + 1) * 3] = pos.x + dx * r; arr[(i + 1) * 3 + 1] = 0.03; arr[(i + 1) * 3 + 2] = pos.z + dz * r;
    }
    n.cone.geometry.attributes.position.needsUpdate = true;
  }
  canSee(n) {
    if (this.hidden || this.camo > 0) return 0;
    const P = this.player.position, o = n.root.position, dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz);
    if (d < 0.9) return 0.9;
    if (d > n.range) return 0;
    const fx = Math.sin(n.root.rotation.y), fz = Math.cos(n.root.rotation.y);
    if ((dx * fx + dz * fz) / d < Math.cos(n.half)) return 0;
    if (this.rayDist(o.x, o.z, dx / d, dz / d, d) < d - 0.35) return 0;
    return d;
  }

  updateDog(dt) {
    const D = this.dog, P = this.player.position, ui = this.ctx.ui, sfx = this.ctx.sfx, pos = D.root.position;
    switch (D.state) {
      case 'sleep':
        D.wake = Math.max(0, D.wake - 5 * dt); this.zzz.visible = true; this.zzz.material.opacity = 0.5 + Math.sin(this.t * 2) * 0.3;
        if (Math.hypot(pos.x - P.x, pos.z - P.z) < 0.8 && !this.hidden) { D.wake = 100; ui.toast(`You stepped on ${D.name}'s tail!`, 1.5); }
        if (D.wake >= 100) { D.state = 'wake'; D.stateT = 0.8; this.flags.woke = true; this.zzz.visible = false; ui.toast(`${D.name} woke up! Toss a treat (T) or use Dream Dust (F)!`, 2.5); sfx.bark(); }
        break;
      case 'wake': D.stateT -= dt; if (D.stateT <= 0) D.state = 'run'; break;
      case 'run': case 'bark': case 'sniff': {
        const tgt = this.hidden ? { x: this.hidden.x, z: this.hidden.z } : { x: P.x, z: P.z };
        const d = Math.hypot(tgt.x - pos.x, tgt.z - pos.z);
        D.repath = (D.repath || 0) - dt; if (D.repath <= 0) { D.repath = 0.5; D.path = navPath(pos, tgt); }
        if (d > 1.2) { D.state = 'run'; this.follow(D, dt, false); }
        else { D.state = this.hidden ? 'sniff' : 'bark'; D.root.rotation.y = Math.atan2(tgt.x - pos.x, tgt.z - pos.z); }
        if (D.state !== 'run' || d < 4) { D.barkT = (D.barkT || 0) - dt; if (D.barkT <= 0) { D.barkT = 0.8; sfx.bark(); this.makeNoise(12, pos.x, pos.z, true); } }
        break;
      }
      case 'decoy': if (this.follow(D, dt, false)) { D.state = 'sniffDecoy'; D.eatT = 4; } break;
      case 'sniffDecoy': D.eatT -= dt; if (D.eatT <= 0) { D.state = 'return'; D.path = navPath(pos, D.home); } break;
      case 'eat': D.eatT -= dt; if (D.eatT <= 0) { D.state = 'return'; D.path = navPath(pos, D.home); } break;
      case 'return': if (this.follow(D, dt, false)) { D.state = 'sleep'; D.wake = 20; D.root.rotation.y = -0.6; } break;
    }
    poseDog(D.root, D.state === 'sleep' ? 'sleep' : ['run', 'return', 'decoy'].includes(D.state) ? 'run' : D.state === 'sniffDecoy' ? 'sniff' : D.state, this.t);
  }

  updateCat(dt) {
    const C = this.cat, pos = C.root.position, P = this.player.position, ui = this.ctx.ui, sfx = this.ctx.sfx;
    C.cool -= dt;
    switch (C.state) {
      case 'sit': C.t -= dt; C.root.rotation.y += Math.sin(this.t * 0.8) * dt * 0.6;
        if (C.t <= 0) {
          const w = this.wander[Math.floor(Math.random() * this.wander.length)];
          const pt = w.living ? w.F.P(rand(-2, 2.5), rand(1.6, Math.min(w.r.depthN - 0.8, 5))) : w.F.P(rand(-w.r.w / 2 + 0.8, w.r.w / 2 - 0.8), rand(1.8, 4.6));
          C.path = navPath(pos, pt); C.state = 'walk';
        } break;
      case 'walk': if (this.follow(C, dt, false)) { C.state = 'sit'; C.t = rand(3, 6); } break;
      case 'meow': {
        C.t -= dt; const d = Math.hypot(P.x - pos.x, P.z - pos.z);
        C.repath = (C.repath || 0) - dt; if (C.repath <= 0) { C.repath = 0.6; C.path = navPath(pos, { x: P.x, z: P.z }); }
        if (d > 1.0) this.follow(C, dt, false); else C.root.rotation.y = Math.atan2(P.x - pos.x, P.z - pos.z);
        C.meowT = (C.meowT || 0) - dt; if (C.meowT <= 0) { C.meowT = 1.2; sfx.tone(780, 0.4, { type: 'triangle', gain: 0.12, glide: 520 }); this.makeNoise(16, pos.x, pos.z); }
        if (C.t <= 0 || this.hidden) { C.state = 'sit'; C.t = 3; C.cool = 5; C.speed = 1.1; ui.toast(`${C.name} gets bored and wanders off`, 1.4); }
        break;
      }
      case 'chase': C.speed = 2.6; if (!C.path.length || this.follow(C, dt, false)) { C.t -= dt; C.root.rotation.y += dt * 4; if (C.t <= 0) { C.state = 'sit'; C.t = 2; C.speed = 1.1; } } break;
      case 'nap': C.t -= dt; if (C.t <= 0) { C.state = 'sit'; C.t = 2; } break;
    }
    const looking = C.state === 'sit' || C.state === 'walk';
    C.cone.visible = looking;
    if (looking) {
      this.drawCone(C);
      if (this.canSee(C) && C.cool <= 0) C.sight += 90 * dt; else C.sight = Math.max(0, C.sight - 40 * dt);
      if (C.sight >= 100) { C.sight = 0; C.state = 'meow'; C.t = 6; C.speed = 1.8; C.meowT = 0; this.flags.seen = true; ui.toast(`🐈 ${C.name} spotted you! MEOW! MEOW! — a Jingle Decoy or Sleepy Dust will distract ${C.name}`, 2.6); }
    } else C.sight = Math.max(0, C.sight - 40 * dt);
    poseCat(C.root, C.state === 'walk' ? 'walk' : C.state === 'chase' ? (C.path.length ? 'chase' : 'sit') : C.state === 'meow' ? 'meow' : C.state === 'nap' ? 'nap' : 'sit', this.t);
  }

  // ---------------------------------------------------------------- first person
  setView(mode) {
    this.camMode = mode; const fp = mode === 'fp', s = fp ? 1 : WH / WF;
    for (const m of this.walls) { m.scale.y = s; m.position.y = WF * s / 2; }
    for (const h of this.headers) h.visible = fp;
    this.camera.fov = fp ? 72 : 45; this.camera.near = fp ? 0.05 : 0.1; this.camera.updateProjectionMatrix();
    if (!fp) this.camera.rotation.set(0, 0, 0, 'XYZ');
    document.body.classList.toggle('fp', fp);
  }
  wantsPointer() { return this.camMode === 'fp' && !this.paused && !this.finished && !this.mini; }
  look(dx, dy) {
    if (this.camMode !== 'fp' || this.paused || this.finished) return;
    this.yaw -= dx * 0.0032; this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0028, -1.1, 0.85);
  }
  buildMap() {
    const W = this.W;
    this.mapCam = new THREE.OrthographicCamera(-W - 1, W + 1, 8, -8, 1, 80); this.mapCam.position.set(0, 40, 0); this.mapCam.up.set(0, 0, -1); this.mapCam.lookAt(0, 0, 0);
    const g = new THREE.Group(); g.visible = false; this.scene.add(g); this.mapArrow = g;
    const wedge = mesh(new THREE.CircleGeometry(3.2, 16, Math.PI / 2 - 0.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.22, depthWrite: false }), 0, 3.4, 0, g); wedge.rotation.x = -Math.PI / 2; wedge.castShadow = false;
    const tri = new THREE.Shape(); tri.moveTo(0, 0.75); tri.lineTo(0.45, -0.45); tri.lineTo(0, -0.2); tri.lineTo(-0.45, -0.45); tri.closePath();
    const ar = mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: this.isSanta ? 0xffd060 : 0x80ffb0 }), 0, 3.5, 0, g); ar.rotation.x = -Math.PI / 2; ar.castShadow = false;
    this.mapEl = document.getElementById('minimap'); this.peekEl = document.getElementById('peek');
  }
  // labels and icons are drawn through walls in the map views; in first person they hide behind walls
  labelSprites() {
    if (!this._spr || (this._sprT = (this._sprT || 0) + 1) % 60 === 0) { this._spr = []; this.scene.traverse(o => { if (o.isSprite && o.renderOrder >= 10) this._spr.push(o); }); }
    return this._spr;
  }
  beforeRender() {
    if (this.camMode !== 'fp' || this.exitAnim !== undefined) return;
    this._pv = this.player.visible; this.player.visible = false; this.marker.visible = false; this.ceiling.visible = true;
    if (this.sackProp) { this._sv = this.sackProp.visible; this.sackProp.visible = false; }
    for (const s of this.labelSprites()) s.material.depthTest = true;
  }
  afterRender(renderer) {
    if (this.camMode !== 'fp' || this.exitAnim !== undefined) return;
    this.ceiling.visible = false; this.player.visible = this._pv; this.marker.visible = !this.hidden;
    if (this.sackProp) this.sackProp.visible = this._sv;
    for (const s of this.labelSprites()) s.material.depthTest = false;
    const r = this.mapEl && this.mapEl.getBoundingClientRect(); if (!r || r.width < 20) return;
    const asp = r.width / r.height, hw = this.W + 0.8, hh = 7.6, C = this.mapCam;
    if (hw / hh > asp) { C.left = -hw; C.right = hw; C.top = hw / asp; C.bottom = -hw / asp; } else { C.top = hh; C.bottom = -hh; C.left = -hh * asp; C.right = hh * asp; }
    C.updateProjectionMatrix();
    const P = this.player.position; this.mapArrow.position.set(P.x, 0, P.z); this.mapArrow.rotation.y = this.yaw; this.mapArrow.visible = true;
    this.hideMarks.forEach(m => { m._v = m.lab.visible; m.lab.visible = false; });
    if (this.spy) { for (const id in this.spy.vm) this.spy.vm[id].visible = false; this.spy.rope.visible = false; }
    const prev = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setScissorTest(true); renderer.setScissor(r.left, innerHeight - r.bottom, r.width, r.height); renderer.setViewport(r.left, innerHeight - r.bottom, r.width, r.height);
    renderer.setClearColor(0x05070c, 1); renderer.clear(); renderer.render(this.scene, C);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.setClearColor(prev, pa); renderer.shadowMap.autoUpdate = au;
    this.mapArrow.visible = false; this.hideMarks.forEach(m => { m.lab.visible = m._v; });
  }

  updateCamera(dt) {
    if (this.spy?.camHook(dt)) return;
    if (this.camMode === 'fp' && this.exitAnim === undefined) {
      const P = this.player.position, h = this.hidden, moving = !h && this.player.userData.rig.legs[0].rotation.x !== 0;
      const eye = h ? (h.pose === 'crouch' ? 0.78 : 1.45) : 1.66, bob = moving ? Math.sin((this.walkT || 0) * 2) * 0.035 : 0;
      this.camera.position.set(P.x, eye + bob, P.z);
      this.camera.rotation.set(this.pitch, this.yaw + Math.PI, this.stunT > 0 ? Math.sin(this.t * 40) * 0.05 : 0, 'YXZ');
      if (this.peekEl) this.peekEl.className = h ? h.pose : this.camo > 0 ? 'camo' : this.spy?.xrayT > 0 ? 'xray' : '';
      return;
    }
    if (this.peekEl && this.peekEl.className) this.peekEl.className = '';
    if (this.exitAnim !== undefined && !this.vs) {
      const P = this.player.position, A = this.exitYaw + this.exitAnim * 0.35, R = 2.6 + this.exitAnim * 0.3;
      const want = new THREE.Vector3(P.x + Math.sin(A) * R, 1.5 + this.exitAnim * 0.9, P.z + Math.cos(A) * R);
      if (this.camMode === 'fp' && this.exitAnim < dt * 1.5) this.camera.position.copy(want); else this.camera.position.lerp(want, Math.min(1, dt * 5));
      this.camera.lookAt(P.x, P.y + 1.1, P.z); return;
    }
    const p = this.vs ? this.mid() : this.player.position; let want, look;
    if (this.camMode === 'house') { const W = this.W; want = new THREE.Vector3(p.x * 0.3 + 0.6, 11.5 + W * 0.75, 9 + W * 0.5 + p.z * 0.1); look = new THREE.Vector3(p.x * 0.3 + 0.6, 0, -0.3 + p.z * 0.1); }
    else { want = new THREE.Vector3(p.x, 7.5, p.z + 6.8); look = new THREE.Vector3(p.x, 0.7, p.z - 0.4); }
    this.camera.position.lerp(want, Math.min(1, dt * 3)); this.camLook.lerp(look, Math.min(1, dt * 3));
    if (this.stunT > 0) this.camera.position.x += Math.sin(this.t * 50) * 0.05;
    this.camera.lookAt(this.camLook);
  }

  movePlayer(dt, keys) {
    const ui = this.ctx.ui, sfx = this.ctx.sfx;
    if (this.stunT > 0) { this.stunT -= dt; return; }
    if (this.spy?.busy) { this.player.userData.rig.legs.forEach(l => l.rotation.x = 0); return; }
    if (this.hidden) { this.noise = Math.max(0, this.noise - 40 * dt); return; }
    if (this.mini && this.mini.owner === this.cur) { this.player.userData.rig.legs.forEach(l => l.rotation.x = 0); return; }
    let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const run = keys.ShiftLeft || keys.ShiftRight, fp = this.camMode === 'fp' && !this.vs;
    if (fp) {
      const fwd = -iz, locked = !!document.pointerLockElement, side = locked ? ix : 0;
      if (!locked) this.yaw -= ix * 2.2 * dt;
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      ix = sy * fwd - cy * side; iz = cy * fwd + sy * side;
    }
    const len = Math.hypot(ix, iz), P = this.player.position, rig = this.player.userData.rig;
    if (len > 0) {
      if (this.camo > 0) this.endCamo('You moved — camouflage off');
      const sp = (run ? 4.6 : 2.3) * (this.isSanta ? 1 : 1.1);
      const nx = P.x + ix / len * sp * dt, nz = P.z + iz / len * sp * dt, r = 0.36;
      if (!this.blocked(nx, P.z, r)) P.x = THREE.MathUtils.clamp(nx, -this.W + 0.4, this.W - 0.4);
      if (!this.blocked(P.x, nz, r)) P.z = THREE.MathUtils.clamp(nz, -6.6, 6.6);
      if (fp) this.player.rotation.y = this.yaw;
      else { const target = Math.atan2(ix, iz); let d = target - this.player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.player.rotation.y += d * Math.min(1, dt * 12); }
      this.walkT = (this.walkT || 0) + dt * (run ? 13 : 8);
      const s = Math.sin(this.walkT) * (run ? 0.7 : 0.45);
      rig.legs[0].rotation.x = s; rig.legs[1].rotation.x = -s; rig.arms[0].rotation.x = -s * 0.6; rig.arms[1].rotation.x = s * 0.6;
      P.y = Math.abs(Math.sin(this.walkT)) * 0.04;
      const boots = this.up.boots ? (run ? 0.7 : 0.5) : 1;
      const rate = (this.isSanta ? (run ? 26 : 2) : (run ? 34 : (this.flags.socks ? 2.5 : 10))) * boots;
      this.noise = Math.min(100, this.noise + rate * 1.6 * dt); this.makeNoise(rate * dt, P.x, P.z);
      if (!this.isSanta && !this.flags.socks && Math.floor(this.walkT / Math.PI) !== this._lastStep) { this._lastStep = Math.floor(this.walkT / Math.PI); if (this._lastStep % 2 === 0) sfx.chains(); rig.bells.forEach((b, i) => b.rotation.z = Math.sin(this.walkT * 2 + i) * 0.4); }
      if (run && Math.floor(this.walkT / Math.PI) !== this._lastThud) { this._lastThud = Math.floor(this.walkT / Math.PI); sfx.noise(0.08, 180, { type: 'lowpass', gain: 0.25 }); }
      const onCreak = this.creaks.findIndex(({ x, z }) => Math.abs(P.x - x) < 0.45 && Math.abs(P.z - z) < 0.2);
      if (onCreak >= 0 && onCreak !== this._creak) { this._creak = onCreak; sfx.creak(); this.noise = Math.min(100, this.noise + 40); this.makeNoise(28 * (this.up.boots ? 0.6 : 1), P.x, P.z); ui.toast('*CREEEAK*', 0.8); }
      if (onCreak < 0) this._creak = -1;
      for (const q of this.squeaks) if (q.cool <= 0 && Math.hypot(P.x - q.x, P.z - q.z) < 0.32) {
        q.cool = 1.6; sfx.tone(1500, 0.12, { type: 'square', gain: 0.08, glide: 2200 }); sfx.tone(2200, 0.1, { type: 'square', gain: 0.07, when: 0.12, glide: 1400 });
        this.noise = Math.min(100, this.noise + 45); this.makeNoise(26, P.x, P.z); ui.toast('*SQUEEEAK!* (watch out for toys)', 1); q.g.scale.y = 0.5;
      }
      for (const t of this.traps) if (t.armed && Math.abs(P.x - t.x) < 0.62 && Math.abs(P.z - t.z) < 0.16) {
        t.armed = false; this.flags.sprung++; sfx.bells(); sfx.bells(); setTimeout(() => sfx.bells(), 180); ui.flash('#ffd060');
        t.g.children[0].visible = false; this.noise = 100; this.makeNoise(60, P.x, P.z);
        ui.toast(`🔔 JINGLE-JANGLE! ${this.vs ? (this.isSanta ? 'Santa' : 'Krampus') : 'You'} walked into ${t.who}'s Santa trap!`, 2.6); this.award('Walked into a trap', -10);
        const k = this.npcs.find(n => n.name === t.who && n.state === 'sleep'); if (k) this.stir(k, { x: P.x, z: P.z }, 'noise');
      }
      if (this.golden && Math.hypot(P.x - this.golden.x, P.z - this.golden.z) < 0.6) {
        this.scene.remove(this.golden.g); this.golden = null; this.flags.golden = true; sfx.pickup(); ui.flash('#ffd040');
        ui.toast('⭐ GOLDEN CANDY CANE! (+25 when you escape)', 2.4); this.award('Golden candy cane', 25); this.updateObjectives();
      }
    } else {
      if (fp) this.player.rotation.y = this.yaw;
      rig.legs.forEach(l => { l.rotation.x *= 0.8; if (Math.abs(l.rotation.x) < 0.01) l.rotation.x = 0; }); rig.arms.forEach(a => a.rotation.x *= 0.8); P.y = 0;
    }
  }
  blocked(x, z, r) { return this.colliders.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1); }

  updateInteract(dt, keys) {
    const P = this.player.position; let best = null, bd = 1e9;
    if ((this.mini && this.mini.owner === this.cur) || this.spy?.busy) { this.near = null; this._prompt(''); return; }
    if (this.hidden) { this.near = null; this._prompt(`Hidden ${this.hidden.name} — press <b>${this.keyAct}</b> or move to come out`); return; }
    for (const it of this.inter) {
      if (this.vs && it.who && it.who !== this.who) continue;
      if (!it.can()) continue;
      const raw = Math.hypot(P.x - it.x, P.z - it.z), d = raw + (it.id.startsWith('hide') ? 0.3 : 0);
      let score = d;
      if (this.camMode === 'fp' && !this.vs && raw > 0.05) { const dot = (Math.sin(this.yaw) * (it.x - P.x) + Math.cos(this.yaw) * (it.z - P.z)) / raw; score += (1 - dot) * 0.9; }
      if (d < it.r + (it.id.startsWith('hide') ? 0.3 : 0) && score < bd) { bd = score; best = it; }
    }
    this.near = best;
    if (best && best.hold) {
      if (keys.KeyE) { best.prog = (best.prog || 0) + dt / best.hold; best.tick(Math.min(1, best.prog)); }
      this._prompt(`<b>${this.keyAct}</b> — ${best.label()}`, best.prog || 0);
    } else this._prompt(best ? `<b>${this.keyAct}</b> — ${best.label()}` : '');
  }

  updateObjectives() {
    const f = this.flags, nice = this.kids.filter(k => k.nice), naughty = this.kids.filter(k => !k.nice), list = [];
    const ml = this.missions.flatMap(m => m.lines()).map(([d, t]) => [d || (this.vs && f.mission), `⭐ ${t}`]);
    if (this.vs) {
      if (ml.length) list.push(...ml.map(([d, t], i) => [d, i === 0 ? `${t} <small>+60 to whoever finishes it${f.missionBy ? ` · ${f.missionBy === 'santa' ? '🎅' : '👹'} did!` : ''}</small>` : t]));
      list.push([nice.every(k => f.gifts[k.name]), `🎅 Presents for nice kids (${nice.filter(k => f.gifts[k.name]).length}/${nice.length}) <small>+40 each</small>`]);
      list.push([nice.every(k => f.stock[k.name]), `🎅 Treats in nice stockings <small>+15</small>`]);
      list.push([naughty.every(k => f.stolen[k.name]), `👹 Raid naughty kids' presents (${naughty.filter(k => f.stolen[k.name]).length}/${naughty.length}) <small>+35</small>`]);
      list.push([naughty.every(k => f.stock[k.name]), `👹 Coal in naughty stockings <small>+15</small>`]);
      list.push([f.cookies === 1, '🍪 Cookies: first one there gets +30']);
      list.push([f.golden, '⭐ Golden candy cane: +25 to whoever finds it']);
      if (this.traps.length) list.push([this.traps.every(t => !t.armed), `<small>🔔 Traps: +10 to disarm, −10 if you walk into one</small>`]);
      list.push([false, '<small>Caught by a grown-up: −50 and you\'re out · Escape up the chimney: +20</small>']);
      return this.ctx.ui.objectives(list);
    }
    list.push(...ml); const T = this.tasks;
    if (this.isSanta) {
      if (T.has('gifts')) nice.forEach(k => list.push([f.gifts[k.name], `Present for ${k.name} <small>(${f.letters[k.name] || !T.has('letters') ? GIFTS[k.wish].what : 'letter on their desk'})</small>`]));
      if (T.has('stockings')) this.kids.forEach(k => list.push([!!f.stock[k.name], `${k.name}'s stocking <small>(treats or coal?)</small>`]));
      if (T.has('cookies')) list.push([f.cookies === 1, 'Cookies & milk']);
      if (T.has('gifts') && naughty.length) list.push([false, `<small>No presents for the naughty list (${naughty.map(k => k.name).join(', ')})</small>`]);
    } else {
      list.push([f.socks, 'Muffle your chains <small>(laundry basket)</small>']);
      if (T.has('gifts') && naughty.length) list.push([naughty.every(k => f.stolen[k.name]), `Raid the NAUGHTY kids' presents (${naughty.filter(k => f.stolen[k.name]).length}/${naughty.length})`]);
      if (T.has('stockings') && naughty.length) list.push([naughty.every(k => f.stock[k.name]), `Coal in NAUGHTY stockings (${naughty.filter(k => f.stock[k.name]).length}/${naughty.length})`]);
      if (T.has('cookies')) list.push([f.cookies === 1, 'Snatch the cookies']);
      if (nice.length) list.push([false, `<small>Leave the nice ones alone: ${nice.map(k => k.name).join(', ')}</small>`]);
    }
    if (this.traps.length) list.push([this.traps.every(t => !t.armed), `<small>Santa traps: ${this.traps.filter(t => !t.armed).length}/${this.traps.length} dealt with</small>`]);
    list.push([f.golden, '<small>⭐ Bonus: find the golden candy cane</small>']);
    list.push([false, 'Escape up the chimney']);
    this.ctx.ui.objectives(list);
  }

  packOf(who) { const P = this.ctx.G.pack; return P ? P[who || (this.isSanta ? 'santa' : 'krampus')] || null : null; }
  kitView(kit = this.kit, who) { const pk = this.packOf(who); return pk ? { camo: kit.camo + pk.kit.camo, dust: kit.dust + pk.kit.dust, decoy: kit.decoy + pk.kit.decoy } : kit; }
  // ---------------------------------------------------------------- head-to-head (2 players, one keyboard)
  mkPlayer(who) {
    const extra = this.up.pockets ? 1 : 0;
    const p = { who, isSanta: who === 'santa', keyAct: who === 'santa' ? 'E' : 'Enter', hidden: null, hidePrev: null, camo: 0, stunT: 0, near: null, noise: 0,
      treats: (this.up.tin ? 4 : 2) + (this.ctx.G.pack?.[who]?.treats || 0), kit: { camo: 1 + extra, dust: 1 + extra, decoy: 1 + extra }, canes: this.ctx.G.vs ? this.ctx.G.vs[who].canes : 30, ledger: [], out: null, prompt: '' };
    this.use(p); this.buildPlayer(); this.buildGadgets();
    const F = this.living.FP, s = F.P(who === 'santa' ? 0.75 : -0.75, 1.6); this.player.position.set(s.x, 0, s.z);
    if (this.blocked(s.x, s.z, 0.36)) { const q = F.P(0, 2.2); this.player.position.set(q.x, 0, q.z); }
    this.save(p); return p;
  }
  use(p) {
    if (this.cur === p) return;
    if (this.cur) this.save(this.cur);
    for (const k of PF) this[k] = p[k];
    this.ctx.G.canes = p.canes; this.cur = p;
  }
  save(p) { for (const k of PF) p[k] = this[k]; p.canes = this.ctx.G.canes; }
  as(p, fn) { const prev = this.cur; this.use(p); const r = fn(); if (prev) this.use(prev); return r; }
  bind(fn) { if (!this.vs) return fn; const p = this.cur; return (...a) => this.as(p, () => fn(...a)); }
  award(label, v) { if (this.vs && this.cur) this.cur.ledger.push([label, v]); }
  _prompt(html, prog = 0) {
    if (!this.vs) return this.ctx.ui.prompt(html, prog);
    this.cur.prompt = html ? `${this.isSanta ? '🎅' : '👹'} ${html}` : ''; this.cur.prog = prog;
  }
  mapKeys(k, who) {
    return who === 'santa' ? { KeyW: k.KeyW, KeyA: k.KeyA, KeyS: k.KeyS, KeyD: k.KeyD, ShiftLeft: k.ShiftLeft, KeyE: k.KeyE }
      : { KeyW: k.ArrowUp, KeyS: k.ArrowDown, KeyA: k.ArrowLeft, KeyD: k.ArrowRight, ShiftLeft: k.ShiftRight, KeyE: k.Enter || k.NumpadEnter };
  }
  vsKey(code) {
    if (this.belief) { if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) this.as(this.belief.p, () => this._onKey(code)); return; }
    if (this.paused || this.finished) return;
    if (code === 'KeyC') return this._onKey('KeyC');
    const S = { KeyE: 'KeyE', KeyW: 'KeyW', KeyA: 'KeyA', KeyS: 'KeyS', KeyD: 'KeyD', Digit1: 'Digit1', Digit2: 'Digit2', Digit3: 'Digit3', KeyT: 'KeyT' };
    const K = { Enter: 'KeyE', NumpadEnter: 'KeyE', ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', Digit8: 'Digit1', Digit9: 'Digit2', Digit0: 'Digit3', KeyP: 'KeyT', Numpad1: 'Digit1', Numpad2: 'Digit2', Numpad3: 'Digit3' };
    const p = S[code] ? this.pls[0] : K[code] ? this.pls[1] : null;
    if (!p || p.out) return;
    this.as(p, () => this._onKey(S[code] || K[code]));
  }
  active() { return this.pls.filter(p => !p.out); }
  nearest(pos) { let best = null, bd = 1e9; for (const p of this.active()) { const q = p === this.cur ? this.player.position : p.player.position, d = Math.hypot(q.x - pos.x, q.z - pos.z); if (d < bd) { bd = d; best = p; } } return best || this.cur; }
  mid() { const a = this.active(); if (!a.length) return this.player.position; const v = new THREE.Vector3(); a.forEach(p => v.add(p.player.position)); return v.divideScalar(a.length); }
  seeAny(n) {
    if (!this.vs) return this.canSee(n);
    let best = 0, bp = null;
    for (const p of this.active()) { const d = this.as(p, () => this.canSee(n)); if (d && (!best || d < best)) { best = d; bp = p; } }
    if (bp) this.use(bp);
    return best;
  }
  knockOut(kind, n) {
    const p = this.cur, ui = this.ctx.ui, sfx = this.ctx.sfx, name = this.isSanta ? 'Santa' : 'Krampus';
    if (p.out) return;
    if (this.camo > 0) this.endCamo();
    this.hidden = null; p.out = kind; this.player.visible = false; this.marker.visible = false;
    if (kind === 'escaped') { this.award('Escaped up the chimney', 20); sfx.whoosh(); ui.toast(`${this.isSanta ? '🎅' : '👹'} ${name} is up the chimney and out!`, 2); }
    else {
      this.award(`Caught by ${n.name}`, -50); sfx.bad(); ui.flash('#ffffff');
      ui.toast(`📸 ${n.name} caught ${name}! ${name} is out of this house (−50). ${this.active().length ? 'The other one is still in there…' : ''}`, 3);
      for (const m of this.npcs) { m.sight = 0; if (m.kind === 'parent' && m.state !== 'sleep') { m.alert = false; m.path = navPath(m.root.position, m.bed.stand); m.state = 'return'; } }
    }
    this.save(p);
    if (!this.active().length) this.finishVs();
    else this.use(this.active()[0]);
  }
  finishVs() {
    if (this.finished) return; this.finished = true; this.ctx.ui.prompt(''); this.ctx.sfx.bells();
    const res = {}; for (const p of this.pls) { const total = p.ledger.reduce((a, [, v]) => a + v, 0); res[p.who] = { ledger: p.ledger, total, out: p.out, canes: p.canes }; }
    setTimeout(() => this.ctx.onVersus({ ...res, flags: this.flags, kids: this.kids, time: this.time }), 1300);
  }
}
