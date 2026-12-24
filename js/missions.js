// One special mission per house, on top of the usual jobs, so no two houses play the same.
// Each mission builds its own props into the house, adds interactables, and opens small puzzles in #mini.
import * as THREE from 'three';
import { TEX, M, mesh, rand, canvasTex } from './models.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const BULB = [[3, 0.4, 0.3], [0.4, 3, 0.6], [0.4, 0.8, 3.2], [3.2, 2.4, 0.4], [2.6, 0.5, 2.8]];

// ------------------------------------------------------------------ props
export function makeTree(lit = true) {
  const g = new THREE.Group(), needle = std(0x3a8a50, { roughness: 0.8, emissive: 0x0a2412 }), dark = std(0x2c7440, { roughness: 0.85, emissive: 0x08200f });
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 8), std(0x5a3a20), 0, 0.2, 0, g);
  mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.26, 16), std(0xa01a24, { roughness: 0.5 }), 0, 0.13, 0, g);
  const tiers = [[0.78, 0.9, 0.55], [0.64, 0.8, 1.0], [0.5, 0.7, 1.42], [0.34, 0.6, 1.8], [0.2, 0.45, 2.12]];
  tiers.forEach(([r, h, y], i) => { const c = mesh(new THREE.ConeGeometry(r, h, 14), i % 2 ? dark : needle, 0, y, 0, g); c.rotation.y = i * 0.4; });
  const lights = [], balls = [];
  for (let i = 0; i < 30; i++) {
    const t = i / 30, y = 0.35 + t * 1.85, r = 0.74 * (1 - t * 0.86) + 0.03, a = i * 2.4;
    const b = mesh(new THREE.SphereGeometry(0.035, 8, 6), glowMat(new THREE.Color(0.15, 0.15, 0.15)), Math.cos(a) * r, y, Math.sin(a) * r, g); b.castShadow = false;
    b.userData.on = new THREE.Color(...BULB[i % BULB.length]); lights.push(b);
  }
  const star = mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat(new THREE.Color(0.3, 0.25, 0.1)), 0, 2.42, 0, g); star.scale.set(1, 1.3, 0.5);
  const glow = new THREE.PointLight(0xffc070, 0, 4, 1.6); glow.position.set(0, 1.3, 0); g.add(glow);
  const tree = { g, lights, balls, star, glow, on: false };
  tree.setLit = (on) => { tree.on = on; lights.forEach(b => b.material.color.copy(on ? b.userData.on : new THREE.Color(0.15, 0.15, 0.15))); star.material.color.setRGB(...(on ? [4, 3, 0.8] : [0.3, 0.25, 0.1])); glow.intensity = on ? 3.5 : 0; };
  tree.addBalls = (n = 12) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 0.45 + t * 1.6, r = 0.7 * (1 - t * 0.85) + 0.05, a = i * 1.9 + 0.7; balls.push(mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshPhysicalMaterial({ color: [0xc01020, 0xd8b040, 0x2050c0, 0xe0e0e8][i % 4], metalness: 0.6, roughness: 0.2, clearcoat: 1 }), Math.cos(a) * r, y, Math.sin(a) * r, g)); } };
  tree.setLit(lit);
  return tree;
}
function glint(h, x, z, color = 0xfff0c0, y = 0.12) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z); s.scale.setScalar(0.5); h.scene.add(s); return s;
}
function treeSpot(h) { const F = h.living.FP; return h.fam.dog ? F.P(-2.2, 1.0) : F.P(2.3, 1.35); }
export function placeTree(h, lit) {
  const T = makeTree(lit), p = treeSpot(h); T.g.position.set(p.x, 0, p.z); h.scene.add(T.g);
  h.addCol(p.x - 0.32, p.x + 0.32, p.z - 0.32, p.z + 0.32, { cover: true }); return { T, p };
}
// free floor spots spread around the house (not the golden cane's spot)
export function spots(h, n, avoid = []) {
  const pool = h.goldSpots.filter(s => !h.golden || Math.hypot(s.x - h.golden.x, s.z - h.golden.z) > 0.5).filter(s => !avoid.some(a => Math.hypot(a.x - s.x, a.z - s.z) < 1.5));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  while (pool.length < n) pool.push({ x: rand(-h.W + 1.5, h.W - 1.5), z: rand(-0.6, 0.6) });
  return pool.slice(0, n);
}

// ------------------------------------------------------------------ the small puzzle window
const $mini = () => document.getElementById('mini');
function openMini(h, { title, body, hint, key, onOpen, keep }) {
  const M = $mini(); M.classList.remove('hidden');
  const touch = document.body.classList.contains('touch');
  M.innerHTML = `<div class="mbox panel"><button class="mx" title="Close">✕</button><h3>${title}</h3><div class="mbody">${body}</div><div class="mhint">${hint || ''} <span class="mesc">${touch ? 'Tap ✕ to step away — the house keeps moving!' : '<b>Esc</b> steps away — the house keeps moving!'}</span></div></div>`;
  const mini = { owner: h.cur, key: key || (() => {}), close: () => { M.classList.add('hidden'); M.innerHTML = ''; if (h.mini === mini) h.mini = null; } };
  M.querySelector('.mx').onclick = () => mini.close();
  h.mini = mini; h.ctx.sfx.rustle(); onOpen && onOpen(M, mini);
  return mini;
}

// ------------------------------------------------------------------ missions
const MISSIONS = {
  // Arsenault: the cat knocked the tree over. Stand it up, find the ornaments, hang them.
  tree(h) {
    const { T, p } = placeTree(h, false), F = h.living.FP;
    const pivot = new THREE.Group(); pivot.position.set(p.x, 0, p.z); pivot.rotation.y = F.ry; h.scene.add(pivot); T.g.position.set(0, 0, 0); pivot.add(T.g);
    T.g.rotation.x = Math.PI / 2 - 0.08;     // lying on its side, pointing into the room
    const cat = h.cat ? h.cat.name : 'The cat';
    const orn = spots(h, 5, [p]).map((s, i) => { const b = mesh(new THREE.SphereGeometry(0.08, 14, 10), new THREE.MeshPhysicalMaterial({ color: [0xc01020, 0xd8b040, 0x2050c0, 0xe0e0e8, 0x20a060][i], metalness: 0.6, roughness: 0.2, clearcoat: 1 }), s.x, 0.08, s.z, h.scene); return { x: s.x, z: s.z, b, gl: glint(h, s.x, s.z, 0xffe0a0), got: false }; });
    const m = { stage: 0, got: 0, title: `${cat} knocked over the tree!` };
    m.brief = `${cat} the cat knocked the Christmas tree over. <b>Stand it back up</b>, find the <b>5 ornaments</b> ${cat} batted all over the house, and <b>hang them</b> before morning.`;
    m.lines = () => [[m.stage >= 1, 'Stand the tree back up <small>(hold ACT — slowly, it rustles)</small>'], [m.got >= 5, `Find the ornaments ${cat} batted away (${m.got}/5)`], [m.stage >= 2, 'Hang them on the tree']];
    h.inter.push({ id: 'm-raise', x: p.x, z: p.z, r: 1.6, hold: 2.6, label: () => 'Stand the tree back up (hold E)', can: () => m.stage === 0, tick: (q) => {
      T.g.rotation.x = (Math.PI / 2 - 0.08) * (1 - q); if (Math.floor(q * 4) > (m._n ?? 0)) { m._n = Math.floor(q * 4); h.makeNoise(5, p.x, p.z); h.ctx.sfx.rustle(); }
      if (q >= 1 && m.stage === 0) { m.stage = 1; T.g.rotation.x = 0; h.ctx.sfx.good(); h.ctx.ui.toast(`Tree's up! Now find the ${5 - m.got} missing ornaments.`, 2.2); h.updateObjectives(); }
    } });
    h.inter.push({ id: 'm-hang', x: p.x, z: p.z, r: 1.6, label: () => 'Hang the ornaments on the tree', can: () => m.stage === 1 && m.got >= 5, act: () => {
      m.stage = 2; T.addBalls(14); T.setLit(true); h.ctx.sfx.bells(); h.missionDone('Fixed the tree', 60, `The tree sparkles like nothing happened. ${cat} will get the blame anyway.`);
    } });
    m.update = (dt) => {
      const P = h.player.position;
      for (const o of orn) {
        if (o.got) continue; const d = Math.hypot(P.x - o.x, P.z - o.z);
        o.gl.material.opacity = d < 5 ? 0.5 + Math.sin(h.t * 4 + o.x) * 0.35 : 0; o.b.rotation.y += dt;
        if (d < 0.85) { o.got = true; m.got++; h.scene.remove(o.b, o.gl); h.ctx.sfx.pickup(); h.ctx.ui.toast(`Ornament ${m.got}/5`, 1); h.updateObjectives(); }
      }
    };
    return m;
  },

  // Nguyen: the elves didn't finish a toy. Build it from memory at the workbench.
  simon(h) {
    const r = h.rooms.find(x => x.type === 'den') || h.rooms.find(x => x.type === 'play'), F = r ? r.F : h.living.FP;
    const u = r ? -r.w / 2 + 1.05 : -2.3, v = r ? 2.7 : 4.6, wood = std(0x8a5a30, { roughness: 0.5 });
    h.fbox(F, u, v, 1.1, 0.6, 0.06, wood, 0.78, { cover: false });
    for (const [a, b] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) h.fbox(F, u + a, v + b, 0.05, 0.05, 0.76, wood, 0.38);
    const bits = []; for (let i = 0; i < 6; i++) { const q = F.P(u + rand(-0.4, 0.4), v + rand(-0.18, 0.18)); bits.push(h.box(0.1, 0.08, 0.1, std([0xc02030, 0x2060c0, 0xe0b030, 0x30a050][i % 4], { roughness: 0.4 }), q.x, 0.85, q.z, 0.02)); }
    const robot = new THREE.Group(), q = F.P(u, v); robot.position.set(q.x, 0.81, q.z); robot.visible = false; h.scene.add(robot);
    const tin = std(0xb8c0c8, { metalness: 0.7, roughness: 0.3 });
    mesh(new THREE.BoxGeometry(0.2, 0.22, 0.14), tin, 0, 0.2, 0, robot); mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), tin, 0, 0.38, 0, robot);
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.02, 8, 6), glowMat(new THREE.Color(3, 0.6, 0.3)), s * 0.035, 0.39, 0.065, robot); mesh(new THREE.BoxGeometry(0.05, 0.1, 0.05), tin, s * 0.06, 0.05, 0, robot); }
    mesh(new THREE.SphereGeometry(0.03, 8, 6), glowMat(new THREE.Color(0.4, 2.5, 0.6)), 0, 0.48, 0, robot);
    const ip = F.P(u, v + 0.75), kid = h.kids[h.kids.length - 1].name;
    const m = { title: 'The unfinished toy', done: false, round: 0 };
    m.brief = `The elves ran out of time on <b>${kid}'s toy robot</b>. The parts are on the workbench${r ? ' in the ' + (r.type === 'den' ? 'den' : 'playroom') : ''}. Follow the elf's build order from memory: <b>3 steps</b> to finish it. Fumble a step and it clanks!`;
    m.lines = () => [[m.done, `Build ${kid}'s toy robot at the workbench <small>(${m.round}/3 steps)</small>`]];
    const COLS = [['#d83040', 'Red gear'], ['#3070e0', 'Blue bolt'], ['#f0c040', 'Gold spring'], ['#40b060', 'Green chip']];
    h.inter.push({ id: 'm-simon', x: ip.x, z: ip.z, r: 1.2, label: () => `Build ${kid}'s toy robot`, can: () => !m.done && !h.mini, act: () => {
      let seq = [], input = 0, showing = false;
      const len = () => 3 + m.round;
      const mini = openMini(h, { title: `🔧 ${kid}'s toy robot — step ${m.round + 1} of 3`, hint: 'Watch the elf\'s order, then press the parts in the same order.',
        body: `<div class="simon">${COLS.map(([c, n], i) => `<button class="sp" data-i="${i}" style="--c:${c}"><b>${i + 1}</b><small>${n}</small></button>`).join('')}</div><div class="smsg">Watch…</div>`,
        key: (code) => { const n = parseInt(code.replace(/\D/g, '')); if (n >= 1 && n <= 4) press(n - 1); },
        onOpen: (M) => { M.querySelectorAll('.sp').forEach(b => b.onclick = () => press(+b.dataset.i)); setTimeout(newRound, 500); } });
      const pads = () => [...$mini().querySelectorAll('.sp')], msg = (t) => { const e = $mini().querySelector('.smsg'); if (e) e.innerHTML = t; };
      const flash = (i, ms = 380) => { const b = pads()[i]; if (!b) return; b.classList.add('lit'); h.ctx.sfx.tone([330, 415, 494, 587][i], ms / 1000 * 0.8, { gain: 0.07 }); setTimeout(() => b.classList.remove('lit'), ms); };
      function newRound() {
        if (h.mini !== mini) return;
        seq = Array.from({ length: len() }, () => Math.floor(Math.random() * 4)); input = 0; showing = true; msg('Watch the elf…');
        seq.forEach((i, k) => setTimeout(() => flash(i), 300 + k * 620));
        setTimeout(() => { showing = false; msg('Your turn!'); }, 300 + seq.length * 620);
        const t = $mini().querySelector('h3'); if (t) t.textContent = `🔧 ${kid}'s toy robot — step ${m.round + 1} of 3`;
      }
      function press(i) {
        if (showing || h.mini !== mini || m.done) return;
        flash(i, 200);
        if (i !== seq[input]) { h.ctx.sfx.bad(); h.makeNoise(14, ip.x, ip.z); h.ctx.ui.toast('*CLANK!* Wrong part. The elf starts over…', 1.6); msg('Clank! Watch again…'); setTimeout(newRound, 900); return; }
        if (++input >= seq.length) {
          m.round++; h.updateObjectives(); bits.splice(0, 2).forEach(b => h.scene.remove(b));
          if (m.round >= 3) { m.done = true; robot.visible = true; mini.close(); h.missionDone(`Built ${kid}'s robot`, 60, `Beep boop. ${kid}'s robot is ready — eyes glowing and everything.`); }
          else { h.ctx.sfx.good(); msg('Nice! Next step…'); setTimeout(newRound, 900); }
        }
      }
    } });
    m.update = () => { if (robot.visible) robot.rotation.y += 0.01; };
    return m;
  },

  // Doucet: Sam hid every TV remote "for science". Find them and put them back.
  remotes(h) {
    const F = h.living.FP, cv = Math.min(4.3, h.living.depthN - 1.65), seat = F.P(0.3, cv - 0.1), ip = F.P(0.3, cv - 0.85);
    const basket = h.box(0.34, 0.1, 0.22, M.wicker, seat.x, 0.52, seat.z, 0.03);
    const rems = spots(h, 4).map(s => { const g = new THREE.Group(); g.position.set(s.x, 0.02, s.z); g.rotation.y = rand(0, 6); h.scene.add(g);
      mesh(new THREE.BoxGeometry(0.06, 0.025, 0.2), std(0x18181c, { roughness: 0.4 }), 0, 0.012, 0, g); mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 8), glowMat(new THREE.Color(2.5, 0.2, 0.2)), 0, 0.03, -0.06, g);
      return { ...s, g, gl: glint(h, s.x, s.z, 0xff9080, 0.1), got: false }; });
    const kid = h.kids[0].name, m = { title: 'Operation: Remotes', got: 0, back: false };
    m.brief = `${kid} hid every TV remote in the house "for science". The parents will be furious in the morning. <b>Find all 4 remotes</b> (look for a red blink near the floor) and <b>put them back</b> in the basket on the couch.`;
    m.lines = () => [[m.got >= 4, `Find ${kid}'s hidden TV remotes (${m.got}/4)`], [m.back, 'Put them back in the basket on the couch']];
    h.inter.push({ id: 'm-basket', x: ip.x, z: ip.z, r: 1.3, label: () => 'Put the remotes back in the basket', can: () => m.got >= 4 && !m.back, act: () => {
      m.back = true; for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.05, 0.03, 0.18), std(0x18181c), seat.x - 0.1 + i * 0.065, 0.6, seat.z, h.scene);
      h.missionDone('Remotes returned', 60, `All four remotes, back where they belong. Science is over, ${kid}.`);
    } });
    m.update = () => {
      const P = h.player.position;
      for (const r of rems) { if (r.got) continue; const d = Math.hypot(P.x - r.x, P.z - r.z); r.gl.material.opacity = d < 4.5 ? (Math.sin(h.t * 6 + r.x) > 0.4 ? 0.9 : 0.15) : 0;
        if (d < 0.85) { r.got = true; m.got++; h.scene.remove(r.g, r.gl); h.ctx.sfx.pickup(); h.ctx.ui.toast(`📺 Remote ${m.got}/4${m.got === 4 ? ' — now back to the couch!' : ''}`, 1.4); h.updateObjectives(); } }
    };
    return m;
  },

  // LeBlanc: Mémère's gift chest is locked. Rose drew the code on the walls, one number per room.
  lock(h) {
    const pr = h.rooms.find(r => r.type === 'parents'), F = pr.F, code = [0, 0, 0].map(() => 1 + Math.floor(Math.random() * 9));
    const rooms = h.rooms.filter(r => ['kid', 'play', 'kitchen', 'den', 'bath'].includes(r.type)).sort(() => Math.random() - 0.5).slice(0, 3);
    const rose = (h.kids.find(k => !k.nice) || h.kids[0]).name;
    const art = ['reindeer', 'tree', 'snowman'];
    const found = [false, false, false];
    rooms.forEach((r, i) => {
      const tex = canvasTex(256, 192, (g, w, hh) => {
        g.fillStyle = 'rgba(255,255,255,0)'; g.fillRect(0, 0, w, hh); g.lineWidth = 7; g.lineCap = 'round';
        const col = ['#d02030', '#2060d0', '#20a040'][i]; g.strokeStyle = col;
        if (art[i] === 'tree') { g.beginPath(); g.moveTo(60, 160); g.lineTo(100, 40); g.lineTo(140, 160); g.closePath(); g.stroke(); }
        else if (art[i] === 'snowman') { for (const [x, y, rr] of [[100, 140, 34], [100, 82, 24]]) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); } }
        else { g.beginPath(); g.ellipse(95, 120, 40, 22, 0, 0, 7); g.moveTo(130, 110); g.lineTo(150, 70); g.moveTo(150, 70); g.lineTo(140, 45); g.moveTo(150, 70); g.lineTo(165, 50); for (const x of [70, 85, 110, 120]) { g.moveTo(x, 138); g.lineTo(x, 170); } g.stroke(); g.fillStyle = '#ff3030'; g.beginPath(); g.arc(152, 72, 7, 0, 7); g.fill(); }
        g.font = 'bold 30px Comic Sans MS, Georgia'; g.fillStyle = '#7a3ab0'; g.fillText(['1st', '2nd', '3rd'][i], 12, 36);
        g.font = 'bold 88px Comic Sans MS, Georgia'; g.fillStyle = col; g.fillText(String(code[i]), 182, 150);
      });
      const p = r.F.P(r.type === 'kid' ? 0.4 : -0.6, 0.115); const pic = mesh(new THREE.PlaneGeometry(0.95, 0.71), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1 }), p.x, 1.25, p.z, h.scene);
      pic.rotation.y = r.F.ry; pic.castShadow = false;
      const lp = r.F.P(r.type === 'kid' ? 0.4 : -0.6, 1.0);
      h.inter.push({ id: 'm-art' + i, x: lp.x, z: lp.z, r: 1.4, label: () => `Look at ${rose}'s crayon drawing`, can: () => !found[i], act: () => {
        found[i] = true; h.ctx.sfx.rustle(); h.ctx.ui.toast(`A crayon ${art[i]}… and a big <b>${code[i]}</b>. "${['1st', '2nd', '3rd'][i]}" is written in the corner.`, 3); h.updateObjectives();
      } });
    });
    const chest = h.fbox(F, 0, 2.75, 1.0, 0.5, 0.5, std(0x6a3a1e, { roughness: 0.55 }), 0.25, { cover: false }, 0.03);
    const lid = h.fbox(F, 0, 2.75, 1.04, 0.54, 0.08, std(0x7a4422, { roughness: 0.5 }), 0.54, null, 0.03);
    const lk = F.P(0, 2.48); mesh(new THREE.BoxGeometry(0.1, 0.12, 0.04), std(0xd8b040, { metalness: 0.9, roughness: 0.3 }), lk.x, 0.4, lk.z, h.scene);
    const ip = F.P(0, 3.35), m = { title: "Mémère's gift chest", open: false };
    m.brief = `Mémère's present for the family is locked in a chest at the foot of the <b>parents' bed</b> — right next to the sleeping grown-ups. ${rose} drew the 3-digit code on the walls, <b>one number in three different rooms</b>. Find the drawings, then open the lock quietly.`;
    m.lines = () => [[found.every(Boolean), `Find ${rose}'s crayon drawings <small>(code: ${code.map((c, i) => found[i] ? c : '_').join(' ')})</small>`], [m.open, "Open Mémère's chest in the parents' room"]];
    h.inter.push({ id: 'm-chest', x: ip.x, z: ip.z, r: 1.1, label: () => "Try the lock on Mémère's chest", can: () => !m.open && !h.mini, act: () => {
      const dial = [0, 0, 0]; let sel = 0;
      const draw = () => { const D = $mini().querySelector('.dials'); if (!D) return; D.innerHTML = dial.map((d, i) => `<div class="dial ${i === sel ? 'sel' : ''}"><button data-i="${i}" data-d="1">▲</button><b>${d}</b><button data-i="${i}" data-d="-1">▼</button></div>`).join(''); D.querySelectorAll('button').forEach(b => b.onclick = () => { sel = +b.dataset.i; turn(+b.dataset.d); }); };
      const turn = (d) => { dial[sel] = (dial[sel] + d + 10) % 10; h.ctx.sfx.tone(1800, 0.03, { gain: 0.04 }); draw(); };
      const tryOpen = () => {
        if (dial.every((d, i) => d === code[i])) { m.open = true; mini.close(); lid.rotation.x = -1.1; lid.position.y += 0.2; h.ctx.sfx.bells(); h.missionDone("Opened Mémère's chest", 60, 'Click. Inside: a hand-knit blanket and a note in Mémère\'s handwriting. It goes under the tree.'); return; }
        h.ctx.sfx.bad(); h.makeNoise(11, ip.x, ip.z); h.ctx.ui.toast('*CLUNK* Wrong code… the grown-ups stir.', 1.6); sel = 0; draw();
      };
      const mini = openMini(h, { title: "🔒 Mémère's chest", hint: found.every(Boolean) ? `${rose}'s drawings said ${code.join(' ')}.` : `You haven't found all of ${rose}'s drawings yet.`,
        body: `<div class="dials"></div><button class="btn plain mopen">Open</button>`,
        key: (code2) => { if (code2 === 'ArrowLeft' || code2 === 'KeyA') { sel = (sel + 2) % 3; draw(); } else if (code2 === 'ArrowRight' || code2 === 'KeyD') { sel = (sel + 1) % 3; draw(); } else if (code2 === 'ArrowUp' || code2 === 'KeyW') turn(1); else if (code2 === 'ArrowDown' || code2 === 'KeyS') turn(-1); else if (code2 === 'KeyE' || code2 === 'Enter') tryOpen(); else { const n = parseInt(code2.replace(/\D/g, '')); if (!isNaN(n) && /Digit|Numpad/.test(code2)) { dial[sel] = n; sel = (sel + 1) % 3; draw(); } } },
        onOpen: (M) => { draw(); M.querySelector('.mopen').onclick = tryOpen; } });
    } });
    return m;
  },

  // Singh: the tree's up but the lights are dead. Each bulb flips itself and its neighbours.
  lights(h) {
    const { T, p } = placeTree(h, false); T.addBalls(12);
    const N = 7, st = Array(N).fill(true), flip = (i) => { for (const j of [i - 1, i, i + 1]) st[(j + N) % N] = !st[(j + N) % N]; };
    do { for (let k = 0; k < 4; k++) flip(Math.floor(Math.random() * N)); } while (st.every(Boolean));
    const m = { title: 'Dead tree lights', done: false };
    m.brief = `The ${h.fam.family}s' tree lights blew out. Fix the string: <b>every bulb you twist flips itself and the two next to it</b>. Get all 7 glowing.`;
    m.lines = () => [[m.done, 'Fix the tree lights <small>(all 7 bulbs on)</small>']];
    const ip = h.living.FP; const q = { x: p.x + (h.HEARTH.x - p.x) * 0.25, z: p.z + (h.HEARTH.z - p.z) * 0.25 };
    h.inter.push({ id: 'm-lights', x: p.x, z: p.z, r: 1.5, label: () => 'Fix the tree lights', can: () => !m.done && !h.mini, act: () => {
      const pos = [[50, 14], [36, 34], [64, 34], [26, 56], [50, 56], [74, 56], [50, 80]];
      const draw = () => { const B = $mini().querySelector('.lt'); if (!B) return; B.querySelectorAll('.bulb').forEach((b, i) => b.classList.toggle('on', st[i])); };
      const twist = (i) => { flip(i); h.ctx.sfx.tone(st[i] ? 900 : 500, 0.06, { gain: 0.05 }); draw();
        if (st.every(Boolean)) { m.done = true; setTimeout(() => { mini.close(); T.setLit(true); h.ctx.sfx.bells(); h.missionDone('Fixed the tree lights', 60, 'The whole room glows. Somebody is going to wake up to magic.'); }, 450); } };
      const mini = openMini(h, { title: '💡 Fix the tree lights', hint: 'Twist a bulb: it flips itself and the bulbs on each side (they go round in a ring).',
        body: `<div class="lt"><svg viewBox="0 0 100 100"><polygon points="50,4 92,92 8,92" fill="#1f5a32" stroke="#174a28" stroke-width="2"/><polyline points="50,14 36,34 64,34 26,56 50,56 74,56 50,80 50,14" fill="none" stroke="#2a2a1a" stroke-width="1.2" stroke-dasharray="2 2"/></svg>${pos.map(([x, y], i) => `<button class="bulb" data-i="${i}" style="left:${x}%;top:${y}%"><b>${i + 1}</b></button>`).join('')}</div>`,
        key: (code) => { const n = parseInt(code.replace(/\D/g, '')); if (n >= 1 && n <= N) twist(n - 1); },
        onOpen: (M) => { M.querySelectorAll('.bulb').forEach(b => b.onclick = () => twist(+b.dataset.i)); draw(); } });
    } });
    m.update = () => { if (m.done) T.lights.forEach((b, i) => { const k = 0.6 + 0.4 * Math.sin(h.t * 3 + i); b.material.color.copy(b.userData.on).multiplyScalar(k); }); };
    return m;
  },

  // Cormier: Jake told Ella Santa isn't real. Leave proof: eat Rudolph's carrot, a note, sooty boot prints.
  believe(h) {
    const ella = h.kids.find(k => k.nice) || h.kids[0], jake = h.kids.find(k => !k.nice), kr = h.rooms.find(r => r.type === 'kitchen'), F = h.living.FP;
    const cp = kr ? kr.F.P(-1.4, 0.35) : F.P(-0.6, 2.5), cy = kr ? 0.96 : 0.5, ci = kr ? kr.F.P(-1.4, 1.05) : F.P(-0.6, 3.1);
    const carrot = mesh(new THREE.ConeGeometry(0.035, 0.22, 10), std(0xf07020, { roughness: 0.6 }), cp.x, cy, cp.z, h.scene); carrot.rotation.z = Math.PI / 2;
    mesh(new THREE.ConeGeometry(0.03, 0.08, 6), std(0x30a040), cp.x - 0.13, cy, cp.z, h.scene).rotation.z = -Math.PI / 2;
    const room = ella._room, door = { x: room.door, z: room.s * 1.7 }, L = h.letterSpots[ella.name] || { x: room.cx, z: room.s * 4 };
    const ash = F.P(0.85, 0.75);
    const m = { title: `Prove it to ${ella.name}`, carrot: false, note: false, trail: false, trailT: 0, prints: [] };
    m.brief = `${jake ? jake.name : 'Someone'} told ${ella.name} Santa isn't real. Leave her proof: <b>eat the carrot</b> she left for Rudolph${kr ? ' (kitchen counter)' : ''}, <b>leave a note</b> on her desk, and step in the fireplace ashes to leave <b>sooty boot prints</b> from the hearth to her bedroom door — without stopping.`;
    m.lines = () => [[m.carrot, "Eat Rudolph's carrot"], [m.note, `Leave ${ella.name} a note on her desk`], [m.trail, `Sooty boot prints from the hearth to ${ella.name}'s door <small>(${m.trailT > 0 ? Math.ceil(m.trailT) + 's left!' : 'step in the ashes'})</small>`]];
    const check = () => { h.updateObjectives(); if (m.carrot && m.note && m.trail && !m.done) { m.done = true; h.missionDone(`${ella.name} will believe`, 60, `Carrot gone, note signed, boot prints to her door. ${ella.name} is going to lose her mind. ${jake ? `Sorry, ${jake.name}.` : ''}`); } };
    h.inter.push({ id: 'm-carrot', x: ci.x, z: ci.z, r: 1.1, label: () => "Eat Rudolph's carrot", can: () => !m.carrot, act: () => { m.carrot = true; h.scene.remove(carrot); h.ctx.sfx.crunch(); h.makeNoise(7, ci.x, ci.z); h.ctx.ui.toast('*crunch* Rudolph says thanks.', 1.6); check(); } });
    h.inter.push({ id: 'm-note', x: L.x, z: L.z, r: 0.95, label: () => `Leave ${ella.name} a note from Santa`, can: () => !m.note, act: () => {
      h.paused = true;
      h.ctx.ui.picker({ title: `A note for ${ella.name}`, hint: 'Pick what Santa writes:', opts: [
        { col: '#c01020', label: '"Rudolph LOVED the carrot!"', sub: '— S.' }, { col: '#1a6a30', label: '"Keep believing. I\'m real."', sub: '— Santa' }, { col: '#d0a020', label: '"Tell your brother I said hi."', sub: '— S.C.' }] }, h.bind(() => {
        h.paused = false; m.note = true; const n = mesh(new THREE.PlaneGeometry(0.22, 0.16), std(0xfff8e0, { roughness: 1 }), L.x, 0.78, L.z, h.scene); n.rotation.x = -Math.PI / 2; h.ctx.sfx.rustle(); check();
      }));
    } });
    h.inter.push({ id: 'm-ash', x: ash.x, z: ash.z, r: 0.7, label: () => 'Step in the ashes (boot prints!)', can: () => !m.trail && m.trailT <= 0, act: () => {
      m.trailT = 14; m.last = { x: h.player.position.x, z: h.player.position.z }; h.ctx.sfx.noise(0.2, 400, { type: 'lowpass', gain: 0.2 }); h.ctx.ui.toast(`Sooty boots! Walk to ${ella.name}'s door — 14 seconds, don't stop!`, 2.4); h.updateObjectives();
    } });
    const printMat = new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.75, depthWrite: false });
    m.update = (dt) => {
      if (m.trailT <= 0 || m.trail) return;
      const P = h.player.position; m.trailT -= dt;
      if (Math.hypot(P.x - m.last.x, P.z - m.last.z) > 0.42) {
        const side = (m.prints.length % 2 ? 1 : -1) * 0.1, a = h.player.rotation.y, pr = mesh(new THREE.CircleGeometry(0.07, 10), printMat, P.x + Math.cos(a) * side, 0.012, P.z - Math.sin(a) * side, h.scene);
        pr.rotation.x = -Math.PI / 2; pr.scale.set(1, 1.7, 1); pr.rotation.z = -a; pr.castShadow = false; m.prints.push(pr); m.last = { x: P.x, z: P.z };
      }
      if (Math.hypot(P.x - door.x, P.z - door.z) < 1.1) { m.trail = true; m.trailT = 0; h.ctx.sfx.good(); h.ctx.ui.toast(`Boot prints right to ${ella.name}'s door. 👣`, 2); check(); }
      else if (m.trailT <= 0) { m.prints.forEach(p => h.scene.remove(p)); m.prints = []; h.ctx.ui.toast('The soot wore off. Step in the ashes and try again.', 2); h.updateObjectives(); }
      if (Math.floor(m.trailT) !== m._s) { m._s = Math.floor(m.trailT); h.updateObjectives(); }
    };
    return m;
  },

  // Boudreau: Grandpa's model train under the tree is off its tracks. Turn the pieces to close the loop.
  train(h) {
    const { T, p } = placeTree(h, true); T.addBalls(12);
    const ring = mesh(new THREE.TorusGeometry(1.15, 0.025, 6, 48), std(0x6a6a70, { metalness: 0.7, roughness: 0.4 }), p.x, 0.02, p.z, h.scene); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    const cars = [0, 1, 2].map(i => { const c = h.box(0.18, 0.12, 0.1, std([0x202024, 0xb01a20, 0x1a5ab0][i], { roughness: 0.4, metalness: 0.3 }), p.x, 0.08, p.z, 0.02); return c; });
    const place = (a) => cars.forEach((c, i) => { const b = a - i * 0.22; c.position.set(p.x + Math.cos(b) * 1.15, 0.08, p.z + Math.sin(b) * 1.15); c.rotation.y = -b; });
    place(1.0); cars[0].position.y = 0.06; cars[0].rotation.z = 0.5;    // derailed engine
    // 3x3 ring: corners are curves, edges are straights. target rotations make one loop.
    const TILES = [['c', 1], ['s', 0], ['c', 2], ['s', 1], null, ['s', 1], ['c', 0], ['s', 0], ['c', 3]];
    const rot = TILES.map(t => t ? (t[1] + 1 + Math.floor(Math.random() * 3)) % 4 : 0);
    const ok = (i) => { const t = TILES[i]; return t[0] === 's' ? rot[i] % 2 === t[1] % 2 : rot[i] === t[1]; };
    const m = { title: "Grandpa's train", done: false, ang: 1.0 };
    m.brief = `Grandpa Boudreau's model train under the tree came off its track. <b>Turn the track pieces</b> until they make one loop. Careful: once it's fixed, that train <b>toots</b>.`;
    m.lines = () => [[m.done, "Fix Grandpa's train track"]];
    h.inter.push({ id: 'm-train', x: p.x, z: p.z, r: 1.8, label: () => "Fix Grandpa's train track", can: () => !m.done && !h.mini, act: () => {
      const svg = (i) => { const t = TILES[i]; if (!t) return '<div class="tt c"></div>'; const path = t[0] === 's' ? 'M50 0 L50 100' : 'M50 0 Q50 50 100 50';
        return `<button class="tt ${ok(i) ? 'ok' : ''}" data-i="${i}"><svg viewBox="0 0 100 100" style="transform:rotate(${rot[i] * 90}deg)"><path d="${path}" stroke="#8a6a4a" stroke-width="26" fill="none"/><path d="${path}" stroke="#c8c8d0" stroke-width="6" stroke-dasharray="1 0" fill="none" transform="translate(-9,0)"/><path d="${path}" stroke="#c8c8d0" stroke-width="6" fill="none" transform="translate(9,0)"/></svg></button>`; };
      const draw = () => { const B = $mini().querySelector('.track'); if (!B) return; B.innerHTML = TILES.map((_, i) => svg(i)).join(''); B.querySelectorAll('button').forEach(b => b.onclick = () => turn(+b.dataset.i)); };
      const order = [0, 1, 2, 5, 8, 7, 6, 3];
      const turn = (i) => { rot[i] = (rot[i] + 1) % 4; h.ctx.sfx.tone(700, 0.04, { gain: 0.05 }); draw();
        if (TILES.every((t, j) => !t || ok(j))) { m.done = true; setTimeout(() => { mini.close(); cars[0].rotation.z = 0; h.ctx.sfx.tone(520, 0.35, { type: 'square', gain: 0.09 }); h.ctx.sfx.tone(660, 0.45, { type: 'square', gain: 0.09, when: 0.4 }); h.makeNoise(18, p.x, p.z); h.missionDone("Fixed Grandpa's train", 60, 'TOOT TOOOOT! It runs! …that was loud. Maybe go hide for a second.'); }, 400); } };
      const mini = openMini(h, { title: "🚂 Grandpa's train track", hint: 'Tap a piece to turn it. Make one loop all the way around.', body: '<div class="track"></div>',
        key: (code) => { const n = parseInt(code.replace(/\D/g, '')); if (n >= 1 && n <= 8) turn(order[n - 1]); }, onOpen: draw });
    } });
    m.update = (dt) => { if (m.done) { m.ang += dt * 0.9; place(m.ang); } };
    return m;
  },
};

export function setupMission(h) {
  const id = h.fam.mission; if (!id || !MISSIONS[id]) return null;
  if (id === 'believe' && !h.isSanta && !h.vs) return null;     // a note from Santa makes no sense from Krampus
  const m = MISSIONS[id](h); m.id = id; return m;
}
