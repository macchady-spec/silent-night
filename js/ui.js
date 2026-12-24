// DOM HUD + screens.
import { fmtClock, fmtLeft, UPGRADES } from './night.js';
import { LAYOUTS } from './layouts.js';
const $ = (id) => document.getElementById(id);
const isTouch = () => document.body.classList.contains('touch');
const K = (desk, touch) => isTouch() ? touch : desk;     // the control name for whatever the player is holding

export class UI {
  hideAll() { document.body.classList.remove('vs', 'race', 'fp', 'magic', 'aim'); this._vs = ''; ['hud', 'chimneyUI', 'picker', 'belief', 'letterUI', 'screen', 'streetUI', 'howtoUI', 'listUI', 'packUI'].forEach(id => $(id).classList.add('hidden')); this.prompt(''); this.freeze(false); }
  screen(html) { const s = $('screen'); s.innerHTML = html; s.classList.remove('hidden'); }
  hideScreen() { $('screen').className = 'hidden'; }

  toast(msg, sec = 2) {
    const box = $('toasts');
    if ([...box.children].some(c => c.dataset.msg === msg)) return;
    while (box.children.length >= 3) box.firstChild.remove();
    const d = document.createElement('div'); d.className = 'toast'; d.dataset.msg = msg; d.innerHTML = msg; box.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, sec * 1000);
  }
  prompt(html, prog = 0) {
    const p = $('prompt');
    if (html && document.body.classList.contains('touch')) html = html.replace(/Press <b>E<\/b> to land/g, 'Tap <b>LAND</b>').replace(/<b>(E|Enter)<\/b> to land/g, '<b>LAND</b>').replace(/<b>(E|Enter)<\/b>/g, '<b>ACT</b>').replace(/press <b>ACT<\/b> or move/g, 'tap ACT or move').replace(/hold (E|Enter)\b/g, 'hold ACT');
    if (!html) { p.classList.add('hidden'); return; }
    p.classList.remove('hidden'); if (p._h !== html) { p.querySelector('.txt').innerHTML = html; p._h = html; }
    p.querySelector('.bar').style.width = (prog * 100) + '%';
  }
  flash(color) { const f = $('flash'); f.style.background = color; f.style.opacity = 0.55; setTimeout(() => f.style.opacity = 0, 80); }
  bump() { const c = $('canes'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  freeze(on) { document.body.classList.toggle('frozen', !!on); }
  clock(min) { return `<span class="clk">🕑 ${fmtClock(min)}</span><span class="dim2"> · sunrise in ${fmtLeft(min)}</span>`; }

  // ------------------------------------------------ flight
  flightHUD(dest) {
    this.hideAll(); $('hud').classList.remove('hidden'); $('hud').className = 'flight';
    $('objList').innerHTML = `<li>Fly to <b>${dest}</b> — follow the golden beacon</li><li>Dodge planes, storm clouds &amp; gulls</li><li>Grab candy canes</li><li>Land on the street (${K('<b>E</b>', '<b>LAND</b>')} inside the ring)</li>`;
    $('objTitle').textContent = 'Christmas Eve · the Maritimes';
    $('controls').innerHTML = '<b>W/S</b> climb/dive · <b>A/D</b> turn · <b>Shift</b> boost · <b>E</b> land · <b>L</b> list';
  }
  updateFlight(s) {
    $('canesN').textContent = s.canes;
    $('right1').innerHTML = '❤'.repeat(Math.max(0, s.hearts)) + '<span class="dim">' + '❤'.repeat(Math.max(0, 3 - s.hearts)) + '</span>';
    $('right2').innerHTML = `${this.clock(s.clock)}<br>ALT ${s.alt} m · ${s.dist} m to go`;
    $('meterA').style.setProperty('--v', s.boost); $('meterALabel').textContent = 'BOOST';
    $('meterB').style.setProperty('--v', s.spotted); $('meterBLabel').textContent = 'LIGHTHOUSE';
    $('alarm').classList.toggle('hidden', !s.storm); $('alarm').textContent = 'SNOWSTORM';
  }

  // ------------------------------------------------ chimney
  chimney(show, text) {
    this.hideAll(); if (!show) return;
    $('chimneyUI').classList.remove('hidden'); $('chimneyText').innerHTML = text;
  }
  drawRing(r, mash) {
    const c = $('ring'), g = c.getContext('2d'), W = c.width, cx = W / 2, R = W * 0.36;
    g.clearRect(0, 0, W, W);
    g.lineWidth = 6; g.strokeStyle = '#e8c070'; g.shadowColor = '#ffb040'; g.shadowBlur = 18;
    g.beginPath(); g.arc(cx, cx, R, 0, 7); g.stroke(); g.shadowBlur = 0;
    if (r !== null) {
      g.lineWidth = R * 0.17; g.strokeStyle = 'rgba(80,230,110,0.55)'; g.beginPath(); g.arc(cx, cx, R * 0.365, 0, 7); g.stroke();
      g.lineWidth = 4; g.strokeStyle = '#fff'; g.beginPath(); g.arc(cx, cx, Math.max(2, R * r), 0, 7); g.stroke();
      g.fillStyle = '#ffe8b0'; g.font = 'bold 34px Georgia'; g.textAlign = 'center'; g.fillText('DROP!', cx, cx + R + 40);
    } else {
      g.lineWidth = R * 0.2; g.strokeStyle = '#ff6a3a'; g.beginPath(); g.arc(cx, cx, R * 0.75, -Math.PI / 2, -Math.PI / 2 + mash * Math.PI * 2); g.stroke();
      g.fillStyle = '#ffe8b0'; g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillText('WIGGLE!', cx, cx + 10);
    }
  }

  // ------------------------------------------------ street
  streetHUD(isSanta) {
    this.hideAll(); $('hud').classList.remove('hidden'); $('hud').className = 'street';
    $('streetUI').classList.remove('hidden');
    $('controls').innerHTML = `<b>←/→</b> pick a house · <b>E</b> down the chimney · <b>U</b> Elf Workshop · <b>T</b> next town · <b>L</b> list`;
    $('objTitle').textContent = 'Tonight';
    $('objList').innerHTML = isSanta
      ? '<li>Pick a house, slip down the chimney</li><li>Nice kids → presents + treats</li><li>Naughty kids → coal</li><li>Skip houses if you\'re short on time</li><li>Gone before sunrise (6:30)</li>'
      : '<li>Pick a house, squeeze down the chimney</li><li>Raid the NAUGHTY kids only</li><li>Coal in their stockings</li><li>Gone before sunrise (6:30)</li>';
  }
  updateStreet(s) {
    $('canesN').textContent = s.canes;
    $('right1').innerHTML = this.clock(s.clock);
    $('right2').innerHTML = `${s.town} · ${s.street} · ${s.doneCount}/${s.total} done`;
  }
  streetCard(h, state, isSanta, nextLabel) {
    const kids = h.kids.map(k => `<div class="kidrow"><span class="badge ${k.nice ? 'nice' : 'naughty'}">${k.nice ? 'NICE' : 'NAUGHTY'}</span><b>${k.name}</b>, ${k.age} <small>— ${k.reason}</small></div>`).join('');
    const status = state === 'done' ? `<div class="stamp ok">${isSanta ? '✓ Delivered' : '✓ Raided'}</div>` : state === 'busted' ? '<div class="stamp bad">BUSTED — lights on, everyone awake</div>' : '';
    $('streetUI').innerHTML = `<div class="panel scard"><div class="fam">The ${h.family} family</div>
      <div class="meta">${LAYOUTS[h.layout || 0].name} · ${h.parents.join(' & ')} · ${h.kids.length} kid${h.kids.length > 1 ? 's' : ''} · ${h.dog ? `🐕 <b>${h.dog.name}</b>` : 'no dog'}${h.cat ? ` · 🐈 <b>${h.cat.name}</b>` : ''}${h.kids.some(k => !k.nice) ? ' · 🔔 expect Santa traps' : ''}</div>${kids}${status}
      <div class="btns"><button class="btn ${isSanta ? 'santa' : 'krampus'}" id="sEnter" ${state ? 'disabled' : ''}>E · Down the chimney</button>
      <button class="btn plain" id="sShop">U · Elf Workshop</button><button class="btn plain" id="sLeave">T · ${nextLabel}</button></div></div>`;
    if (document.body.classList.contains('touch')) $('streetUI').querySelectorAll('.btn').forEach(b => b.textContent = b.textContent.replace(/^[A-Z] · /, ''));
  }

  shop(G, cb) {
    const H = $('howtoUI'); H.classList.remove('hidden'); this.shopOpen = true;
    const draw = () => {
      H.innerHTML = `<div class="panel box"><h2>🛠 The Elf Workshop</h2><p style="text-align:center;margin:0 0 10px">You have <b>🍬 ${G.canes}</b> candy canes. Upgrades last all night.</p>
        ${UPGRADES.map((u, i) => { const own = G.upgrades[u.id], can = !own && G.canes >= u.cost; return `<div class="hrow shoprow ${own ? 'own' : can ? '' : 'off'}" data-i="${i}"><span class="ic">${u.icon}</span><div style="flex:1"><b>${i + 1} · ${u.name}</b><br><small>${u.desc}</small></div><div class="price">${own ? '✓ owned' : '🍬 ' + u.cost}</div></div>`; }).join('')}
        <button class="btn plain" id="shopGo">Done (U)</button></div>`;
      H.querySelectorAll('.shoprow').forEach(r => r.onclick = () => buy(+r.dataset.i));
      $('shopGo').onclick = close;
    };
    const buy = (i) => { const u = UPGRADES[i]; if (!u || G.upgrades[u.id]) return; if (G.canes < u.cost) return this.toast(`Need ${u.cost - G.canes} more candy canes`, 1.4); G.canes -= u.cost; G.upgrades[u.id] = true; this.toast(`${u.icon} ${u.name}!`, 1.4); draw(); };
    const close = () => { H.classList.add('hidden'); window.removeEventListener('keydown', k, true); this.shopOpen = false; cb && cb(); };
    const k = (e) => { e.stopImmediatePropagation(); if (['KeyU', 'Escape', 'Enter', 'KeyE'].includes(e.code)) close(); const n = parseInt(e.key); if (n >= 1 && n <= UPGRADES.length) buy(n - 1); };
    draw(); setTimeout(() => window.addEventListener('keydown', k, true), 150);
  }

  // ------------------------------------------------ house
  houseHUD(isSanta, title) {
    this.hideAll(); $('hud').classList.remove('hidden'); $('hud').className = 'house';
    $('objTitle').textContent = title;
    $('controls').innerHTML = `<b>WASD</b> move · <b>Shift</b> run (loud) · <b>E</b> interact / hide · <b>L</b> list · <b>C</b> camera<br><b>1 2 3</b> spy gadgets · <b>Q</b> Time Freeze (50) · <b>F</b> Dream Dust (30) · <b>T</b> ${isSanta ? 'dog biscuit' : 'sausage'}`;
    $('meterALabel').textContent = 'WAKING'; $('meterBLabel').textContent = 'SEEN';
  }
  gadgets(kit, canes) {
    const G = document.getElementById('gadgets'); if (!G) return;
    const it = [['1', '🎒', 'Camo Sack', 'camo', 20], ['2', '✨', 'Sleepy Dust', 'dust', 15], ['3', '🔔', 'Jingle Decoy', 'decoy', 10]];
    G.innerHTML = it.map(([k, ic, name, id, cost]) => `<div class="gd ${kit[id] > 0 || canes >= cost ? '' : 'off'}"><span class="gk">${k}</span><span class="gi">${ic}</span><b>${name}</b><small>${kit[id] > 0 ? `×${kit[id]} free` : `🍬 ${cost}`}</small></div>`).join('');
    this._kit = JSON.stringify(kit) + canes;
  }
  objectives(list) { $('objList').innerHTML = list.map(([done, t]) => `<li class="${done ? 'done' : ''}">${done ? '✔' : '◻'} ${t}</li>`).join(''); }
  updateHouse(s) {
    $('canesN').textContent = s.canes;
    $('right1').innerHTML = this.clock(s.clock);
    $('right2').innerHTML = s.dog ? `Treats: ${s.treats} · ${s.dog.name}: ${({ sleep: 'asleep 💤', wake: 'WAKING', run: 'CHASING!', bark: 'BARKING!', sniff: 'SNIFFING YOU OUT', eat: 'eating', return: 'going back to bed' })[s.dog.state]}` : 'No dog in this house';
    $('noise').style.setProperty('--v', s.noise / 100);
    $('meterA').style.setProperty('--v', s.wake / 100);
    $('meterB').style.setProperty('--v', s.sight / 100);
    const al = $('alarm');
    if (s.alarm) { al.classList.remove('hidden'); al.textContent = s.alarm; } else al.classList.add('hidden');
    $('status').innerHTML = s.freeze > 0 ? `❄ ${s.freeze.toFixed(1)}s` : s.hidden ? `🫥 HIDDEN` : s.camo > 0 ? `🎒 CAMO ${s.camo.toFixed(0)}s — don't move` : '';
    if (s.kit && this._kit !== JSON.stringify(s.kit) + s.canes) this.gadgets(s.kit, s.canes);
  }
  vsHouse() {
    document.body.classList.add('vs');
    $('controls').innerHTML = `<span class="cS">🎅 <b>WASD</b> move · <b>L-Shift</b> run · <b>E</b> act · <b>1 2 3</b> gadgets · <b>T</b> biscuit</span><br><span class="cK">👹 <b>Arrows</b> move · <b>R-Shift</b> run · <b>Enter</b> act · <b>8 9 0</b> gadgets · <b>P</b> sausage</span><br><b>C</b> camera · <b>L</b> list`;
  }
  vsBar(pls) {
    const kit = (k) => `🎒${k.camo} ✨${k.dust} 🔔${k.decoy}`;
    const html = pls.map(p => { const sc = p.ledger.reduce((a, [, v]) => a + v, 0); return `<div class="vsp ${p.who} ${p.out ? 'out' : ''}"><b>${p.who === 'santa' ? '🎅 SANTA' : '👹 KRAMPUS'}</b><span class="sc">${sc}</span><small>🍬 ${p.canes} · ${kit(p.kv || p.kit)} · 🦴${p.treats}${p.hidden ? ' · 🫥 hidden' : ''}${p.camo > 0 ? ` · 🎒 camo ${p.camo.toFixed(0)}s` : ''}${p.out === 'escaped' ? ' · ✔ ESCAPED' : p.out === 'busted' ? ' · ✖ CAUGHT' : ''}</small></div>`; }).join('<div class="vsx">VS</div>');
    if (html !== this._vs) { this._vs = html; $('vsbar').innerHTML = html; }
  }
  raceHUD() {
    document.body.classList.add('vs', 'race'); this._vs = '';
    $('controls').innerHTML = `<span class="cS">🎅 <b>W/S</b> climb/dive · <b>A/D</b> turn · <b>L-Shift</b> boost · <b>E</b> land</span><br><span class="cK">👹 <b>↑/↓</b> climb/dive · <b>←/→</b> turn · <b>R-Shift</b> boost · <b>Enter</b> land</span>`;
  }
  raceBar(rs, clock) {
    const html = rs.map(r => `<div class="vsp ${r.who} ${r.done === 'crashed' ? 'out' : ''}"><b>${r.who === 'santa' ? '🎅 SANTA' : '👹 KRAMPUS'}</b><span class="sc">${r.place >= 0 ? (r.place === 0 ? '1st!' : '2nd') : r.dist + ' m'}</span><small>${'❤'.repeat(Math.max(0, r.hearts))}<span class="dim">${'❤'.repeat(Math.max(0, 3 - r.hearts))}</span> · boost ${Math.round(r.boost * 100)}% · 🍬 ${r.canes}${r.heavy > 0 ? ' · HEAVY' : ''}${r.done === 'crashed' ? ' · CRASHED (towed in last)' : ''}</small></div>`).join(`<div class="vsx">${fmtClock(clock)}</div>`);
    if (html !== this._vs) { this._vs = html; $('vsbar').innerHTML = html; }
  }
  vsScore(V) {
    document.body.classList.add('vs'); this._vs = '';
    $('vsbar').innerHTML = `<div class="vsp santa"><b>🎅 SANTA</b><span class="sc">${V.santa.score}</span><small>🍬 ${V.santa.canes} · houses won ${V.santa.wins}</small></div><div class="vsx">VS</div><div class="vsp krampus"><b>👹 KRAMPUS</b><span class="sc">${V.krampus.score}</span><small>🍬 ${V.krampus.canes} · houses won ${V.krampus.wins}</small></div>`;
  }
  brief(b, mode, cb) {
    const H = $('howtoUI'); H.classList.remove('hidden');
    H.innerHTML = `<div class="panel box brief"><div class="bsub">Tonight at</div><h2>The ${b.family}s</h2><div class="bsub">${b.layout}</div>
      ${b.missions.length ? b.missions.map((m, i) => `<div class="bmission ${i ? 'two' : ''}"><div class="btag">${mode === 'santa' ? '🕵️ Mission ' + (i + 1) : "⭐ This house's mission"}</div><h3>${m.title}</h3><p>${m.text}</p></div>`).join('') : '<div class="bmission classic"><div class="btag">The classic visit</div><p>Everything Santa does in every house. Learn it here.</p></div>'}
      ${b.jobs.length ? `<div class="bjobs"><b>Also here:</b><ul>${b.jobs.map(j => `<li>${j}</li>`).join('')}</ul></div>` : ''}
      <button class="btn ${mode === 'versus' ? 'versus' : mode}" id="howGo">${K("Let's go (E)", "Let's go")}</button></div>`;
    const close = () => { H.classList.add('hidden'); window.removeEventListener('keydown', k, true); cb(); };
    const k = (e) => { if (['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) { e.stopImmediatePropagation(); close(); } };
    setTimeout(() => window.addEventListener('keydown', k, true), 250); $('howGo').onclick = close;
  }
  vsHowto(cb) {
    const H = $('howtoUI'); H.classList.remove('hidden');
    H.innerHTML = `<div class="panel box"><h2>🎅 Head-to-head 👹</h2>
      <div class="hrow"><span class="ic">🎅</span><div><b>Santa</b> (${K('WASD to move, E to act', 'left side: stick + ACT')}): read letters, leave the right present for each NICE kid (+40), treats in nice stockings (+15). Get seen by a nice kid? Win the arrow test ${K('with <b>WASD</b>', 'by tapping the arrows')} to make a Believer (+50).</div></div>
      <div class="hrow"><span class="ic">👹</span><div><b>Krampus</b> (${K('arrow keys to move, Enter to act', 'right side: stick + ACT')}): raid the NAUGHTY kids' presents (+35), coal in naughty stockings (+15). Muffle your chains with socks from the laundry.</div></div>
      ${isTouch() ? '<div class="hrow"><span class="ic">🎮</span><div><b>Buttons:</b> hold <b>ACT</b> for cookies and traps · <b>RUN</b> is fast but loud · 🎒 camo sack · ✨ sleepy dust · 🔔 jingle decoy · 🦴/🌭 treat for the dog · 📷 camera.</div></div>' : ''}
      <div class="hrow"><span class="ic">⚔️</span><div><b>Race for the shared stuff:</b> one plate of cookies (+30), one golden candy cane (+25), and the stockings: first one there decides what goes in. Krampus can swipe a present Santa already left (Santa −40, Krampus −30). Santa can coal a naughty stocking before Krampus gets there.</div></div>
      <div class="hrow"><span class="ic">🤫</span><div><b>You share one sleeping family.</b> Every noise either of you makes wakes the same people. Throw a Jingle Decoy next to your rival and the grown-ups go look… right at them. Caught = −50 and you're out of that house.</div></div>
      <div class="hrow"><span class="ic">🏁</span><div>Escape up the chimney (+20). The house ends when you're both out. Most points at sunrise wins the night.</div></div>
      <button class="btn plain" id="howGo">${K("Let's go (E / Enter)", "Let's go")}</button></div>`;
    const close = () => { H.classList.add('hidden'); window.removeEventListener('keydown', k, true); cb(); };
    const k = (e) => { if (['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) { e.stopImmediatePropagation(); close(); } };
    setTimeout(() => window.addEventListener('keydown', k, true), 200); $('howGo').onclick = close;
  }
  letter(kid, gift, cb) {
    const L = $('letterUI'); L.classList.remove('hidden');
    const c = document.createElement('canvas'); c.width = 512; c.height = 640; const g = c.getContext('2d');
    g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 512, 640);
    g.strokeStyle = 'rgba(80,110,170,0.25)'; for (let y = 120; y < 620; y += 52) { g.beginPath(); g.moveTo(30, y + 12); g.lineTo(482, y + 12); g.stroke(); }
    g.fillStyle = '#2a3a8a'; g.font = 'bold 44px Georgia'; g.fillText('Dear Santa,', 40, 90);
    g.font = '32px Georgia';
    const lines = ['I have been REALLY good', 'this year. Can I please', `have a ${gift.what.toUpperCase()}?`, `(${gift.wrap.toLowerCase()}`, 'please!)', '', `— ${kid.name}, age ${kid.age}`];
    lines.forEach((l, i) => g.fillText(l, 40, 170 + i * 52));
    g.fillStyle = '#d0101e'; g.beginPath(); g.arc(420, 570, 30, 0, 6.28); g.fill();
    L.querySelector('img').src = c.toDataURL();
    const close = () => { L.classList.add('hidden'); window.removeEventListener('keydown', k); cb(); };
    const k = (e) => { if (['KeyE', 'Escape', 'Space', 'Enter'].includes(e.code)) close(); };
    setTimeout(() => window.addEventListener('keydown', k), 150); L.onclick = close;
  }
  picker({ title, hint, opts }, cb) {
    const P = $('picker'); P.classList.remove('hidden');
    P.querySelector('h2').textContent = title; P.querySelector('.hint').innerHTML = isTouch() ? hint.replace(/\(Press <b>L<\/b> any time to check the list\.\)/, '(📜 checks the list.)').replace(/\(<b>L<\/b> = list\)/, '(📜 = list)') : hint;
    const box = P.querySelector('.opts'); box.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'gift';
      b.innerHTML = `<span class="sw" style="background:${o.col}"></span>${isTouch() ? '' : `<span class="k">${i + 1}</span>`}<b>${o.label}</b><small>${o.sub || ''}</small>`;
      b.onclick = () => done(o); box.appendChild(b);
    });
    const done = (o) => { P.classList.add('hidden'); window.removeEventListener('keydown', k); cb(o); };
    const k = (e) => { const n = parseInt(e.key); if (n >= 1 && n <= opts.length) done(opts[n - 1]); };
    window.addEventListener('keydown', k);
  }
  belief(seq, i = 0, name) {
    const B = $('belief');
    if (!seq) { B.classList.add('hidden'); return; }
    B.classList.remove('hidden'); if (name) B.querySelector('.who').textContent = name;
    const lead = B.querySelector('.who').nextSibling; if (lead && lead.nodeType === 3) lead.textContent = isTouch() ? ' sees you! Wink, finger to your lips — tap the arrows in order:' : ' sees you! Wink, finger to your lips — enter the keys:';
    B.querySelector('.keys').innerHTML = seq.map((k, j) => `<span class="${j < i ? 'hit' : ''}">${k}</span>`).join('');
  }
  beliefTimer(f) { $('belief').querySelector('.tbar').style.width = Math.max(0, f * 100) + '%'; }

  howto(isSanta, cb) {
    const H = $('howtoUI'), t = isTouch(); H.classList.remove('hidden');
    H.innerHTML = `<div class="panel box"><h2>${isSanta ? 'Agent Claus: how to play' : 'How not to get caught'}</h2>
      <div class="hrow"><span class="ic">🎮</span><div><b>You see through ${isSanta ? 'Santa' : 'Krampus'}'s eyes.</b> ${t ? 'The left stick walks and turns (push it all the way to run). <b>Drag anywhere</b> on the screen to look around. Tap <b>ACT</b> to use things; hold it for cookies and traps.' : '<b>W/S</b> walk, <b>A/D</b> turn, <b>Shift</b> runs. <b>Click the game</b> to look with the mouse (then A/D step sideways; <b>Esc</b> lets go). <b>E</b> uses things; hold it for cookies and traps.'} The <b>map</b> in the corner shows everyone; ${t ? 'tap it' : 'press <b>C</b>'} for the whole-house view.</div></div>
      <div class="hrow"><span class="ic">👂</span><div><b>Noise wakes people.</b> Walk, don't run. Avoid the pale <b>creaky boards</b>.${isSanta ? '' : ' Your chains are LOUD until you wrap them in socks (laundry basket, kitchen).'} The <b>WAKING</b> bar shows how close someone is to getting up.</div></div>
      <div class="hrow"><span class="ic">🔦</span><div><b>Awake people see in a cone</b> of light on the floor. Walls and big furniture block it. The <b>SEEN</b> bar fills while they can see you.</div></div>
      ${isSanta ? `<div class="hrow"><span class="ic">🕵️</span><div><b>You're Agent Claus.</b> Your spy belt (${t ? 'the cards at the bottom' : 'keys <b>1–6</b>'}): <b>🎯 Ornament Blaster</b> decorates trees and strings lights · <b>🪝 Grapple</b> zips you up to high gold hooks · <b>🥽 Goggles</b> see everyone and hidden things through walls · <b>🧝 Elves</b> run off and do jobs for you (3 at a time) · <b>✨ Sleepy Dust</b> · <b>🔔 Decoy</b>. Pick the Blaster or Grapple, aim, and ${t ? 'tap <b>🎯 FIRE</b>' : 'press <b>Space</b> or click'}.</div></div>
      <div class="hrow"><span class="ic">✨</span><div><b>Caught by a grown-up?</b> Santa magic poofs you back to the fireplace and they think it was a dream (−20 🍬). Get caught <b>3 times</b> in one house and you're busted.</div></div>` : ''}
      <div class="hrow"><span class="ic">🫥</span><div><b>HIDE spots</b> have blue rings: wardrobes, the coat closet, the pantry, behind the couch or armchair, under the kitchen table. ${K('Press <b>E</b>', 'Tap <b>ACT</b>')} on one, peek out, and wait until they go back to bed.</div></div>
      ${isSanta ? '' : `<div class="hrow"><span class="ic">🕵️</span><div><b>Spy gadgets</b> (one of each free per house, ${t ? 'tap the cards at the bottom' : 'keys <b>1 2 3</b>'}): <b>🎒 Camo Sack</b> turns you into a laundry bag while you stand still · <b>✨ Sleepy Dust</b> makes a purple circle where nobody can wake up · <b>🔔 Jingle Decoy</b> throws a jingling toy the way you're facing — anyone awake goes to check it.</div></div>`}
      <div class="hrow"><span class="ic">🔔</span><div><b>Kids set Santa traps</b>: jingle-bell tripwires across doorways (red string). Hold ${K('<b>E</b>', '<b>ACT</b>')} to disarm one. Squeaky toys are loud too. <b>Cats</b> meow if they see you. Every house hides a <b>golden candy cane</b>.</div></div>
      <div class="hrow"><span class="ic">🐕</span><div><b>Dogs can smell you</b> even when you're hidden. Toss a treat (${K('<b>T</b>', 'the 🦴 button')}) or use Dream Dust (${K('<b>F</b>', '💤 at the top')}).</div></div>
      <div class="hrow"><span class="ic">📜</span><div><b>The list</b> (${K('<b>L</b>', 'the 📜 button')}) says who's nice and who's naughty. ${isSanta ? 'Nice → present + treats. Naughty → coal.' : 'Only raid the NAUGHTY kids. Touch a nice kid\'s stuff and you pay for it.'} <b>Every house has its own mission</b> too.</div></div>
      <div class="hrow"><span class="ic">🌅</span><div>The clock is always running. Sunrise is at <b>6:30</b>. Leave by the fireplace when you're done.</div></div>
      <button class="btn ${isSanta ? 'santa' : 'krampus'}" id="howGo">${K('Got it (E)', 'Got it')}</button></div>`;
    const close = () => { H.classList.add('hidden'); window.removeEventListener('keydown', k); cb(); };
    const k = (e) => { if (['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) close(); };
    setTimeout(() => window.addEventListener('keydown', k), 200); $('howGo').onclick = close;
  }

  list(streets, cur, mode, houses, cb) {
    const L = $('listUI'); L.classList.remove('hidden');
    const col = (s, si) => `<div class="lcol ${si === cur ? 'cur' : ''}"><h3>${s.town} · ${s.street}</h3>` + s.houses.map((h, hi) => {
      const st = houses[`${si}-${hi}`];
      return `<div class="lfam">The ${h.family}s${st ? ` <span class="lst">${st === 'done' ? '✓' : 'BUSTED'}</span>` : ''}</div>` + h.kids.map(k => `<div class="lkid ${k.nice ? 'n' : 'x'}"><span>${k.nice ? '✔ Nice' : '✖ Naughty'}</span> <b>${k.name}</b> <small>${k.reason}</small></div>`).join('');
    }).join('') + '</div>';
    L.innerHTML = `<div class="scroll"><h2>The Naughty or Nice List</h2><div class="sub">Christmas Eve · checked twice</div>
      <div class="lcols">${streets.map(col).join('')}</div><button class="btn plain dark" id="listGo">${K('Close (L)', 'Close')}</button></div>`;
    const close = () => { L.classList.add('hidden'); window.removeEventListener('keydown', k, true); this.listOpen = false; cb && cb(); };
    const k = (e) => { if (['KeyL', 'Escape', 'Enter', 'KeyE'].includes(e.code)) { e.stopImmediatePropagation(); close(); } };
    setTimeout(() => window.addEventListener('keydown', k, true), 150); $('listGo').onclick = close;
    this.listOpen = true;
  }
}
