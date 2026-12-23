// Before take-off: pack Santa's sleigh sack or Krampus's sled. A shape-fitting puzzle on a grid.
// Whatever you pack is all you get tonight; a full load flies heavy.
import * as THREE from 'three';
import { GIFTS, STREETS } from './night.js';
import { makeTeam, mesh, M, rand } from './models.js';
import { makeSnow, makeSledTeam } from './flight.js';

const SH = {
  D1: [[0, 0]], I2: [[0, 0], [1, 0]], I3: [[0, 0], [1, 0], [2, 0]], I4: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]], L3: [[0, 0], [0, 1], [1, 1]], L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  T4: [[0, 0], [1, 0], [2, 0], [1, 1]], S4: [[1, 0], [2, 0], [0, 1], [1, 1]], R6: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
};
export const GIFT_SHAPE = ['I3', 'I4', 'O', 'I2', 'L3', 'O', 'T4', 'R6', 'S4', 'L4'];
const GIFT_ICON = ['🔭', '🏒', '🦕', '🎨', '⛸', '🧪', '🚁', '🏰', '🦭', '🎻'];

const GADGETS = [
  { id: 'camo', name: 'Camo Sack', shape: 'I2', col: '#8a6a4a', max: 2, icon: '🎒', kit: 'camo', info: '+1 for the night' },
  { id: 'dust', name: 'Sleepy Dust', shape: 'D1', col: '#a070d0', max: 3, icon: '✨', kit: 'dust', info: '+1 for the night' },
  { id: 'decoy', name: 'Jingle Decoy', shape: 'D1', col: '#d0a020', max: 3, icon: '🔔', kit: 'decoy', info: '+1 for the night' },
  { id: 'cane', name: 'Candy canes', shape: 'I3', col: '#e04050', max: 2, icon: '🍬', cane: 25, info: '+25 canes' },
];
const ITEMS = {
  santa: [
    ...GIFTS.map((g, i) => ({ id: 'g' + i, gift: i, name: g.what, shape: GIFT_SHAPE[i], col: g.col, max: 3, icon: GIFT_ICON[i], info: 'present' })),
    { id: 'treat', name: 'Dog biscuits', shape: 'I2', col: '#c08850', max: 2, icon: '🦴', treat: 1, info: '+1 treat per house' },
    ...GADGETS,
  ],
  krampus: [
    { id: 'loot', name: 'Loot sack', shape: 'O', col: '#5a4a3a', max: 4, icon: '💰', loot: 2, info: 'carries 2 raids' },
    { id: 'coal', name: 'Lump of coal', shape: 'D1', col: '#222', max: 8, icon: '⚫', coal: 1, info: '1 naughty stocking' },
    { id: 'socks', name: 'Sock bundle', shape: 'I2', col: '#c03040', max: 1, icon: '🧦', socks: true, info: 'quiet chains all night' },
    { id: 'treat', name: 'Sausages', shape: 'I2', col: '#a04030', max: 2, icon: '🌭', treat: 1, info: '+1 treat per house' },
    ...GADGETS,
  ],
};
const SIZE = { santa: [8, 6], krampus: [7, 6] };
const rotate = (cells, r) => {
  let c = cells.map(([x, y]) => [x, y]);
  for (let i = 0; i < r; i++) c = c.map(([x, y]) => [-y, x]);
  const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]);
};
const KEYS = {
  santa: { move: { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, place: ['KeyE'], rot: ['KeyR'], next: ['KeyQ'], done: ['KeyF'] },
  krampus: { move: { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, place: ['Enter', 'NumpadEnter'], rot: ['ShiftRight'], next: ['Slash', 'Period'], done: ['Backspace'] },
};

export class Pack {
  constructor(ctx) {
    this.ctx = ctx; const G = ctx.G; this.vs = G.mode === 'versus'; this.clockTicks = false; this.t = 0; this.time = 90; this.finished = false;
    this.who = this.vs ? ['santa', 'krampus'] : [G.mode];
    this.P = this.who.map(w => this.mkPlayer(w));
    this.buildScene();
    ctx.ui.hideAll();
    const el = this.el = document.getElementById('packUI'); el.classList.remove('hidden'); el.className = this.vs ? 'two' : 'one';
    this.guide = !G.packGuideSeen; G.packGuideSeen = true;
    const kids = STREETS.flatMap(st => st.houses.flatMap(h => h.kids)); this.want = {}; kids.filter(k => k.nice).forEach(k => { this.want[k.wish] = (this.want[k.wish] || 0) + 1; });
    el.onclick = (e) => this.click(e); el.oncontextmenu = (e) => { const c = e.target.closest('.pc'); if (!c) return; e.preventDefault(); const p = this.byWho(c.dataset.p); p.rot = (p.rot + 1) % 4; this.draw(); };
    el.onmousemove = (e) => { const c = e.target.closest('.pc'); if (!c) return; const p = this.byWho(c.dataset.p), x = +c.dataset.x, y = +c.dataset.y; if (p.cx !== x || p.cy !== y) { p.cx = x; p.cy = y; this.draw(); } };
    this.draw();
    ctx.sfx.music(true);
  }
  byWho(w) { return this.P.find(p => p.who === w); }
  mkPlayer(who) {
    const [W, H] = SIZE[who], items = ITEMS[who];
    return { who, W, H, items, left: items.map(i => i.max), grid: Array.from({ length: H }, () => Array(W).fill(null)), pieces: [], cx: 0, cy: 0, rot: 0, sel: 0, done: false, nid: 1 };
  }
  buildScene() {
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0x0a0e1a); S.fog = new THREE.Fog(0x0a0e1a, 20, 60);
    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
    const ground = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xc8d4e8, roughness: 0.9 }), 0, 0, 0, S); ground.rotation.x = -Math.PI / 2;
    S.add(new THREE.HemisphereLight(0x8aa0d0, 0x202030, 0.9));
    const warm = new THREE.PointLight(0xffb060, 300, 40, 1.6); warm.position.set(0, 8, 6); S.add(warm);
    // workshop: a big barn door glowing behind
    const barn = mesh(new THREE.BoxGeometry(24, 10, 1), new THREE.MeshStandardMaterial({ color: 0x6a2a1a, roughness: 0.8 }), 0, 5, -12, S);
    mesh(new THREE.PlaneGeometry(8, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.6), toneMapped: false }), 0, 3.5, -11.4, S);
    for (let i = 0; i < 40; i++) { const b = mesh(new THREE.SphereGeometry(0.15, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(...[[3, 0.3, 0.2], [3, 2, 0.6], [0.4, 0.9, 3], [0.4, 3, 0.8]][i % 4]), toneMapped: false }), -12 + i * 0.6, 9.8 - Math.abs(Math.sin(i * 0.4)) * 0.5, -11.3, S); }
    this.rides = [];
    if (this.who.includes('santa')) { const t = makeTeam(); t.group.position.set(this.vs ? -5 : 0, 0.9, 0); t.group.rotation.y = -0.5; S.add(t.group); this.rides.push(t); }
    if (this.who.includes('krampus')) { const k = makeSledTeam(); k.group.position.set(this.vs ? 6 : 0, 0.2, 1); k.group.rotation.y = 0.5; S.add(k.group); this.rides.push(k); }
    this.snow = makeSnow(1500, [60, 30, 60], 0.3); S.add(this.snow);
    this.camera.position.set(0, 7, 16); this.camera.lookAt(0, 2, 0);
  }

  // ---------------------------------------------------------------- puzzle logic
  shapeOf(p) { return rotate(SH[p.items[p.sel].shape], p.rot); }
  fits(p, cells, ax, ay) { return cells.every(([x, y]) => { const gx = ax + x, gy = ay + y; return gx >= 0 && gy >= 0 && gx < p.W && gy < p.H && p.grid[gy][gx] === null; }); }
  act(p) {
    if (p.done) return;
    const sfx = this.ctx.sfx, occ = p.grid[p.cy][p.cx];
    if (occ !== null) { // pick a piece back up
      const pc = p.pieces.find(q => q.id === occ); pc.cells.forEach(([x, y]) => p.grid[y][x] = null);
      p.pieces = p.pieces.filter(q => q !== pc); p.left[pc.idx]++; p.sel = pc.idx; p.rot = pc.rot; sfx.rustle(); return this.draw();
    }
    if (p.left[p.sel] <= 0) { sfx.bad(); return this.flashMsg(p, 'None of those left on the shelf'); }
    const cells = this.shapeOf(p);
    if (!this.fits(p, cells, p.cx, p.cy)) { sfx.bad(); return this.flashMsg(p, "Doesn't fit there — rotate it or move it"); }
    const id = p.nid++, abs = cells.map(([x, y]) => [p.cx + x, p.cy + y]);
    abs.forEach(([x, y]) => p.grid[y][x] = id);
    p.pieces.push({ id, idx: p.sel, rot: p.rot, cells: abs }); p.left[p.sel]--;
    sfx.tone(520 + p.pieces.length * 30, 0.1, { gain: 0.08 });
    if (p.left[p.sel] <= 0) this.next(p);
    this.draw();
  }
  next(p, dir = 1) { const n = p.items.length; for (let i = 1; i <= n; i++) { const j = (p.sel + dir * i + n * 2) % n; if (p.left[j] > 0) { p.sel = j; p.rot = 0; return; } } }
  flashMsg(p, msg) { p.msg = msg; p.msgT = 1.6; this.draw(); }
  onKey(code) {
    if (this.finished) return;
    if (this.guide) { if (['KeyE', 'Enter', 'Space', 'KeyF'].includes(code)) { this.guide = false; this.draw(); } return; }
    for (const p of this.P) {
      const maps = this.vs ? [KEYS[p.who]] : [KEYS.santa, KEYS.krampus];
      for (const K of maps) {
        if (p.done) { if (K.done.includes(code)) { p.done = false; this.draw(); } continue; }
        if (K.move[code]) { const [dx, dy] = K.move[code]; p.cx = Math.max(0, Math.min(p.W - 1, p.cx + dx)); p.cy = Math.max(0, Math.min(p.H - 1, p.cy + dy)); this.draw(); return; }
        if (K.place.includes(code)) return this.act(p);
        if (K.rot.includes(code)) { p.rot = (p.rot + 1) % 4; this.draw(); return; }
        if (K.next.includes(code)) { this.next(p); this.draw(); return; }
        if (K.done.includes(code)) return this.markDone(p);
      }
    }
  }
  click(e) {
    const t = e.target; if (this.finished) return;
    if (this.guide) { if (t.closest('.pgo')) { this.guide = false; this.draw(); } return; }
    const d = t.closest('.pdone'); if (d) return this.markDone(this.byWho(d.dataset.p));
    const si = t.closest('.si'); if (si) { const p = this.byWho(si.dataset.p); if (p.done) return; p.sel = +si.dataset.i; p.rot = 0; return this.draw(); }
    const c = t.closest('.pc'); if (c) { const p = this.byWho(c.dataset.p); p.cx = +c.dataset.x; p.cy = +c.dataset.y; this.act(p); }
  }
  markDone(p) {
    p.done = true; this.ctx.sfx.bells(); this.draw();
    if (this.P.every(q => q.done)) this.finish();
  }
  summary(p) {
    const s = { gifts: {}, kit: { camo: 0, dust: 0, decoy: 0 }, treats: 0, canes: 0, loot: 0, coal: 0, socks: false, weight: 0 };
    let n = 0;
    for (const pc of p.pieces) {
      const it = p.items[pc.idx]; n += pc.cells.length;
      if (it.gift !== undefined) s.gifts[it.gift] = (s.gifts[it.gift] || 0) + 1;
      if (it.kit) s.kit[it.kit]++;
      if (it.treat) s.treats += it.treat;
      if (it.cane) s.canes += it.cane;
      if (it.loot) s.loot += it.loot;
      if (it.coal) s.coal += it.coal;
      if (it.socks) s.socks = true;
    }
    s.weight = n / (p.W * p.H); return s;
  }
  finish() {
    if (this.finished) return; this.finished = true;
    const res = {}; this.P.forEach(p => { res[p.who] = this.summary(p); });
    this.el.classList.add('hidden'); this.el.onclick = this.el.oncontextmenu = this.el.onmousemove = null;
    this.ctx.sfx.whoosh();
    this.ctx.onDone(res);
  }

  // ---------------------------------------------------------------- drawing
  needs(p) {
    const st = this.summary(p), kids = STREETS.flatMap(s => s.houses.flatMap(h => h.kids));
    if (p.who === 'santa') {
      const want = {}; kids.filter(k => k.nice).forEach(k => { (want[k.wish] = want[k.wish] || []).push(k.name); });
      return `<div class="pneed"><b>📜 Letters to the North Pole</b> <small>(nice kids only)</small>${Object.entries(want).map(([g, names]) => { const have = st.gifts[g] || 0, ok = have >= names.length; return `<div class="${ok ? 'ok' : ''}">${ok ? '✔' : '◻'} ${GIFT_ICON[g]} <b>${GIFTS[g].what}</b> ×${names.length} <small>${names.join(', ')}</small> <i>${have}/${names.length}</i></div>`; }).join('')}</div>`;
    }
    const bad = kids.filter(k => !k.nice), n = bad.length;
    return `<div class="pneed"><b>📜 The Naughty List</b> <small>${bad.map(k => k.name).join(', ')}</small>
      <div class="${st.loot >= n ? 'ok' : ''}">${st.loot >= n ? '✔' : '◻'} 💰 Loot-sack room for ${n} raids <i>${st.loot}/${n}</i></div>
      <div class="${st.coal >= n ? 'ok' : ''}">${st.coal >= n ? '✔' : '◻'} ⚫ Coal for ${n} stockings <i>${st.coal}/${n}</i></div>
      <div class="${st.socks ? 'ok' : ''}">${st.socks ? '✔' : '◻'} 🧦 Socks <small>(optional: skip the laundry stop in every house)</small></div></div>`;
  }
  mini(shape, col) {
    const c = SH[shape], w = Math.max(...c.map(p => p[0])) + 1, h = Math.max(...c.map(p => p[1])) + 1;
    return `<span class="mini" style="grid-template-columns:repeat(${w},8px);grid-template-rows:repeat(${h},8px)">${Array.from({ length: w * h }, (_, i) => `<i style="${c.some(([x, y]) => x === i % w && y === Math.floor(i / w)) ? `background:${col}` : ''}"></i>`).join('')}</span>`;
  }
  panel(p) {
    const shape = this.shapeOf(p), ok = p.left[p.sel] > 0 && this.fits(p, shape, p.cx, p.cy), ghost = new Set(shape.map(([x, y]) => `${p.cx + x},${p.cy + y}`));
    const touch = document.body.classList.contains('touch');
    const st = this.summary(p), heavy = st.weight > 0.7, keys = touch ? 'Tap an item on the shelf · tap the sack to drop it in · <b>⟳</b> turns it · tap a packed item to take it back out' : this.vs ? (p.who === 'santa' ? '<b>WASD</b> move · <b>E</b> place / pick up · <b>R</b> rotate · <b>Q</b> next item · <b>F</b> done' : '<b>Arrows</b> move · <b>Enter</b> place / pick up · <b>R-Shift</b> rotate · <b>/</b> next item · <b>Backspace</b> done')
      : '<b>WASD/Arrows</b> move · <b>E</b> place / pick up · <b>R</b> rotate · <b>Q</b> next · <b>F</b> done · or use the mouse (right-click rotates)';
    let cells = '';
    for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) {
      const id = p.grid[y][x], pc = id !== null ? p.pieces.find(q => q.id === id) : null, it = pc ? p.items[pc.idx] : null;
      const first = pc && pc.cells[0][0] === x && pc.cells[0][1] === y, g = ghost.has(`${x},${y}`) && !p.done;
      cells += `<div class="pc ${g ? (ok ? 'gok' : 'gbad') : ''} ${p.cx === x && p.cy === y && !p.done ? 'cur' : ''}" data-p="${p.who}" data-x="${x}" data-y="${y}" style="${it ? `background:${it.col}` : ''}">${first ? it.icon : ''}</div>`;
    }
    const tag = (it) => it.gift === undefined ? '' : this.want[it.gift] ? `<em class="wt">📜 ${this.want[it.gift]} on letters</em>` : '<em class="nw">nobody asked</em>';
    const shelf = p.items.map((it, i) => `<div class="si ${i === p.sel ? 'sel' : ''} ${p.left[i] ? '' : 'none'} ${it.gift !== undefined && !this.want[it.gift] ? 'nowant' : ''}" data-p="${p.who}" data-i="${i}">${this.mini(it.shape, it.col)}<span>${it.icon} ${it.name}${tag(it)}<small>${p.left[i]} left · ${it.info}</small></span></div>`).join('');
    return `<div class="pk ${p.who} ${p.done ? 'isdone' : ''}">
      <h3>${p.who === 'santa' ? "🎅 Pack Santa's sleigh" : "👹 Load Krampus's sled"}</h3>
      <div class="pkeys">${keys}</div>
      <div class="prow"><div class="pgrid" style="grid-template-columns:repeat(${p.W},40px)">${cells}</div><div class="shelf">${shelf}</div></div>
      <div class="pload">Load: <b>${Math.round(st.weight * 100)}%</b> ${heavy ? '<span class="heavy">HEAVY: slower flying, slower climbing</span>' : '<span class="light">light and fast</span>'}${p.msgT > 0 ? ` · <span class="heavy">${p.msg}</span>` : ''}</div>
      ${this.needs(p)}
      <button class="btn plain pdone" data-p="${p.who}">${p.done ? '✔ Ready! (press again to keep packing)' : `Done packing (${this.vs ? (p.who === 'santa' ? 'F' : 'Backspace') : 'F'})`}</button></div>`;
  }
  draw() {
    const touch = document.body.classList.contains('touch'), S = this.who.includes('santa'), Kr = this.who.includes('krampus');
    const guide = !this.guide ? '' : `<div class="pguide"><div class="panel box"><h2>📦 How to pack</h2>
      ${S ? '<div class="hrow"><span class="ic">📜</span><div><b>Only pack what the kids asked for.</b> The <b>Letters</b> list under the sack says which presents the nice kids want and how many. Shelf items marked <em class="wt">📜 on letters</em> are wanted; <em class="nw">nobody asked</em> is dead weight.</div></div>' : ''}
      ${Kr ? '<div class="hrow"><span class="ic">💰</span><div><b>Krampus packs for the naughty list:</b> a loot sack for every raid and a lump of coal for every naughty stocking. The list under the sled counts them for you.</div></div>' : ''}
      <div class="hrow"><span class="ic">⟳</span><div><b>Turn pieces to make them fit:</b> ${touch ? 'tap the <b>⟳</b> button' : 'press <b>R</b> or right-click'}. Green outline = it fits, red = it doesn't.</div></div>
      <div class="hrow"><span class="ic">✋</span><div>${touch ? 'Tap an item on the shelf, then tap the sack where it goes. Tap a packed item to take it back out.' : 'Pick an item on the shelf (click it, or <b>Q</b> for the next one), then click the sack — or move with WASD and press <b>E</b>. Click a packed item to take it back out.'}</div></div>
      <div class="hrow"><span class="ic">⚖️</span><div>Spare room? Gadgets and candy canes help later. But a <b>heavy</b> load flies slower. You have 90 seconds.</div></div>
      <button class="btn santa pgo">${touch ? 'Start packing' : 'Start packing (E)'}</button></div></div>`;
    this.el.innerHTML = `<div class="ptimer">⏱ <b id="packT">${Math.ceil(this.time)}</b> s until take-off · <small>Whatever you pack is all you have tonight.</small></div><div class="pcols">${this.P.map(p => this.panel(p)).join('')}</div>${guide}`;
  }

  update(dt) {
    this.t += dt; this.snow.material.uniforms.uTime.value = this.t;
    this.rides.forEach(r => r.update(this.t, 0.3));
    this.camera.position.set(Math.sin(this.t * 0.1) * 4, 7, 16); this.camera.lookAt(0, 2, 0);
    if (this.finished || this.guide) return;
    this.time -= dt;
    let redraw = false;
    for (const p of this.P) if (p.msgT > 0) { p.msgT -= dt; if (p.msgT <= 0) redraw = true; }
    if (redraw) this.draw();
    const T = document.getElementById('packT'); if (T) T.textContent = Math.max(0, Math.ceil(this.time));
    if (this.time <= 0) { this.ctx.ui.toast('Time! The reindeer won\'t wait.', 2); this.finish(); }
  }
}
