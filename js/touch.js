// Touch controls: an on-screen stick and buttons that send the same key codes as the keyboard.
// Turns on with the first touch (or ?touch in the URL). Nothing else in the game needs to know.

const KEYNAME = { Digit1: '1', Digit2: '2', Digit3: '3', Digit8: '8', Digit9: '9', Digit0: '0', Enter: 'Enter', Space: ' ', Backspace: 'Backspace', Slash: '/', Period: '.' };
const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: KEYNAME[code] || code.replace(/^Key/, '').toLowerCase(), bubbles: true }));
const tap = (code) => { send('keydown', code); setTimeout(() => send('keyup', code), 60); };

// Key sets: P1 = Santa (or the single player), P2 = Krampus in head-to-head.
const P1 = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', act: 'KeyE', g1: 'Digit1', g2: 'Digit2', g3: 'Digit3', treat: 'KeyT', rot: 'KeyR', next: 'KeyQ', done: 'KeyF' };
const P2 = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', run: 'ShiftRight', act: 'Enter', g1: 'Digit8', g2: 'Digit9', g3: 'Digit0', treat: 'KeyP', rot: 'ShiftRight', next: 'Slash', done: 'Backspace' };

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shown = (id) => { const e = document.getElementById(id); return e && !e.classList.contains('hidden'); };

// A button that holds its key while pressed (hold-to-act works), or taps it once.
function button(label, code, { hold = true, cls = '' } = {}) {
  const b = el('button', 'tb ' + cls, label);
  let down = false;
  const up = () => { if (down) { down = false; b.classList.remove('on'); if (hold) send('keyup', code()); } };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {}
    down = true; b.classList.add('on');
    if (hold) send('keydown', code()); else tap(code());
  });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}

// Thumb stick. Holds direction keys; pushed far it also holds run. `repeat` re-sends taps for grid/menu moves.
class Stick {
  constructor(keys) {
    this.keys = keys; this.run = false; this.repeat = false;
    this.root = el('div', 'tstick'); this.knob = el('div', 'tknob'); this.root.appendChild(this.knob);
    this.held = new Set(); this.id = null;
    const move = (e) => {
      const r = this.root.getBoundingClientRect(), R = r.width / 2;
      let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      this.knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
      const want = new Set();
      if (m > 0.3) {
        if (dy < -0.38) want.add('up'); if (dy > 0.38) want.add('down');
        if (dx < -0.38) want.add('left'); if (dx > 0.38) want.add('right');
        if (this.run && m > 0.92) want.add('run');
      }
      this.set(want);
    };
    this.root.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.id = e.pointerId; try { this.root.setPointerCapture(e.pointerId); } catch {} this.root.classList.add('on'); move(e); });
    this.root.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) move(e); });
    const end = (e) => { if (e.pointerId !== this.id) return; this.id = null; this.root.classList.remove('on'); this.knob.style.transform = ''; this.set(new Set()); };
    this.root.addEventListener('pointerup', end); this.root.addEventListener('pointercancel', end); this.root.addEventListener('lostpointercapture', end);
    setInterval(() => { if (this.repeat) for (const d of this.held) if (d !== 'run') tap(this.keys[d]); }, 220);
  }
  set(want) {
    for (const d of this.held) if (!want.has(d)) { send('keyup', this.keys[d]); this.held.delete(d); }
    for (const d of want) if (!this.held.has(d)) { send('keydown', this.keys[d]); this.held.add(d); }
  }
  release() { this.set(new Set()); }
}

// One player's controls: a stick plus a column of buttons. Rebuilt when the screen changes.
class Pad {
  constructor(keys, side) {
    this.keys = keys; this.side = side;
    this.root = el('div', `tpad ${side}`);
    this.stick = new Stick(keys);
    this.btns = el('div', 'tbtns');
    this.root.append(this.stick.root, this.btns);
  }
  build(kind, opts) {
    const k = this.keys, B = this.btns; B.innerHTML = '';
    this.stick.release(); this.stick.run = kind === 'house'; this.stick.repeat = kind === 'pack' || kind === 'street';
    this.stick.root.style.display = ['house', 'flight'].includes(kind) ? '' : 'none';
    const add = (label, code, o) => B.appendChild(button(label, () => code, o));
    if (kind === 'house') {
      add('<b>ACT</b><small>hold</small>', k.act, { cls: 'big' });
      add('<b>RUN</b>', k.run, { cls: 'mid' });
      if (opts.spy) add('<b>🎯</b><small>fire</small>', 'Space', { hold: false, cls: 'mid fire' });
      if (opts.vs) { add('🎒', k.g1, { hold: false }); add('✨', k.g2, { hold: false }); add('🔔', k.g3, { hold: false }); }
      add(opts.santa ? '🦴' : '🌭', k.treat, { hold: false });
    } else if (kind === 'flight') {
      add('<b>LAND</b>', k.act, { cls: 'big' });
      add('<b>BOOST</b>', k.run, { cls: 'mid' });
    } else if (kind === 'pack' || kind === 'packvs') {   // tap the grid to place, tap the shelf to choose
      add('<b>⟳</b><small>rotate</small>', k.rot, { hold: false, cls: 'mid' });
    } else if (kind === 'street') {
      add('◀', k.left, { hold: false, cls: 'mid' }); add('▶', k.right, { hold: false, cls: 'mid' });
    }
  }
}

export function initTouch() {
  let on = false, last = '';
  const root = el('div', 'hidden'); root.id = 'touch';
  const p1 = new Pad(P1, 'L'), p2 = new Pad(P2, 'R');
  const extra = el('div', 'textra');                 // single-player extras along the top-right
  const dpad = el('div', 'tdpad');                   // arrow buttons for the Belief Moment
  for (const [d, s] of [['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']]) { const b = button(s, () => P1[d], { hold: false, cls: d }); dpad.appendChild(b); }
  const mash = el('div', 'tmash', '<span>👆 tap anywhere</span>');     // chimney: tap anywhere = Space
  mash.addEventListener('pointerdown', (e) => { e.preventDefault(); tap('Space'); mash.classList.remove('hit'); void mash.offsetWidth; mash.classList.add('hit'); });
  const turn = el('div', 'tturn', '<div>📱↻<br>Turn your device sideways to play</div>');
  // first person: drag anywhere that isn't a button to look around
  const lookPad = el('div', 'tlook', '<span>drag to look</span>'); let lp = null;
  lookPad.addEventListener('pointerdown', (e) => { e.preventDefault(); lp = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { lookPad.setPointerCapture(e.pointerId); } catch {} lookPad.classList.add('used'); });
  lookPad.addEventListener('pointermove', (e) => { if (!lp || e.pointerId !== lp.id) return; window.__look?.((e.clientX - lp.x) * 1.5, (e.clientY - lp.y) * 1.5); lp.x = e.clientX; lp.y = e.clientY; });
  const lend = (e) => { if (lp && e.pointerId === lp.id) lp = null; };
  lookPad.addEventListener('pointerup', lend); lookPad.addEventListener('pointercancel', lend);
  root.append(lookPad, p1.root, p2.root, extra, dpad, mash);
  document.body.append(root, turn);

  // Tap the mini-map to switch views.
  document.getElementById('minimap').addEventListener('pointerdown', (e) => { if (on) { e.preventDefault(); tap('KeyC'); } });
  // Tap the objectives title to open or close the list.
  document.getElementById('obj').addEventListener('pointerdown', (e) => { if (on) { e.preventDefault(); e.currentTarget.classList.toggle('open'); } });
  // Tapping a gadget card on the HUD uses it.
  document.getElementById('gadgets').addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.gd'); if (!c || !on) return;
    e.preventDefault(); tap('Digit' + ([...c.parentNode.children].indexOf(c) + 1));
  });

  const state = () => {
    const L = window.__G?.level, G = window.__G?.G;
    if (!L) return 'none';
    if (shown('picker') || shown('screen') || shown('howtoUI') || shown('listUI') || shown('letterUI') || shown('mini')) return 'none';
    if (shown('belief')) return 'belief';
    const n = L.constructor.name, vs = !!L.vs;
    if (n === 'Pack') return vs ? 'packvs' : 'pack';
    if (n === 'Chimney') return 'chimney';
    if (n === 'House') return 'house' + (vs ? ':vs' : '') + (G.mode === 'krampus' ? ':k' : '') + (L.camMode === 'fp' ? ':fp' : '') + (L.spy ? ':spy' : '');
    if (n === 'Flight') return 'flight' + (vs ? ':vs' : '');
    if (n === 'Street') return 'street';
    return 'none';
  };
  const apply = (s) => {
    const [kind, ...f] = s.split(':'), vs = f.includes('vs') || kind === 'packvs';
    root.className = `k-${kind}${vs ? ' vs' : ''}`;
    document.body.dataset.touch = kind;
    p1.build(kind, { vs, santa: !f.includes('k'), spy: f.includes('spy') }); p2.build(kind, { vs, santa: false });
    p2.root.style.display = vs && ['house', 'flight', 'packvs'].includes(kind) ? '' : 'none';
    p1.root.style.display = ['house', 'flight', 'pack', 'packvs', 'street'].includes(kind) ? '' : 'none';
    extra.innerHTML = '';
    const x = (label, code) => extra.appendChild(button(label, () => code, { hold: false }));
    if (kind === 'house' || kind === 'street') x('📜', 'KeyL');
    if (kind === 'house') { x('📷', 'KeyC'); if (!vs) { x('⏸ Freeze 50', 'KeyQ'); x('💤 Dream 30', 'KeyF'); } }
    dpad.style.display = kind === 'belief' ? '' : 'none';
    lookPad.style.display = kind === 'house' && f.includes('fp') ? '' : 'none';
    mash.style.display = kind === 'chimney' ? '' : 'none';
  };
  // Shrink the packing screen so it fits a phone.
  const fitPack = () => {
    const P = document.getElementById('packUI');
    if (!/pack/.test(last) || P.classList.contains('hidden')) return;
    P.style.setProperty('--pz', 1);
    const pks = [...P.querySelectorAll('.pk')], w = pks.reduce((a, e) => a + e.offsetWidth + parseFloat(getComputedStyle(e).marginRight || 0), 0) + 16 * (pks.length - 1) + 28;
    const z = Math.min(1, innerWidth / w, (innerHeight - 8) / P.scrollHeight);
    P.style.setProperty('--pz', Math.max(0.45, z).toFixed(3));
  };
  // Shrink pop-up cards (list, how-to, results, gift picker) so their buttons stay on screen.
  const fitCards = () => {
    for (const sel of ['#listUI > *', '#howtoUI > *', '#screen > .card', '#screen > .panel', '#picker .box', '#belief .box', '.pguide .box', '#mini .mbox']) {
      const e = document.querySelector(sel); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
      const sig = e.innerHTML.length + 'x' + innerWidth + 'x' + innerHeight; if (e._fit === sig) continue; e._fit = sig;
      e.style.zoom = 1; e.style.maxHeight = 'none'; const r = e.getBoundingClientRect();
      const z = Math.min(1, (innerHeight - 16) / r.height, (innerWidth - 16) / r.width);
      e.style.zoom = Math.max(0.4, z).toFixed(3);
    }
  };
  const enable = () => {
    if (on) return; on = true; document.body.classList.add('touch'); document.documentElement.classList.add('touchon'); root.classList.remove('hidden');
    let m = document.querySelector('meta[name=viewport]'); m.content = 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';
    setInterval(() => { const s = state(); if (s !== last) { last = s; apply(s); } fitPack(); fitCards(); }, 150);
  };
  addEventListener('touchstart', enable, { passive: true, once: true });
  if (new URLSearchParams(location.search).has('touch') || matchMedia('(pointer: coarse)').matches) enable();
  // Stop double-tap zoom and pinch on the game itself.
  // iPad Safari ignores user-scalable=no, so block every zoom gesture by hand.
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  // two fingers = pinch: never let the page zoom (the game reads its own pointer events, so the stick + look still work)
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale !== undefined && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  // fast repeated taps = double-tap zoom: swallow the zoom but still press the button
  let lastEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = e.timeStamp; if (now - lastEnd < 350 && e.changedTouches.length === 1 && !e.target.closest('input, textarea, select')) {
      e.preventDefault(); const p = e.changedTouches[0], t = document.elementFromPoint(p.clientX, p.clientY) || e.target;
      t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: p.clientX, clientY: p.clientY }));
    }
    lastEnd = now;
  }, { passive: false });
  // if a zoom ever sneaks through, snap straight back to normal size
  const vv = window.visualViewport;
  if (vv) vv.addEventListener('resize', () => {
    if (vv.scale > 1.01) {
      const m = document.querySelector('meta[name=viewport]'), c = m.content;
      m.content = 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';
      setTimeout(() => { m.content = c + ' '; scrollTo(0, 0); }, 60);
    }
  });
}
