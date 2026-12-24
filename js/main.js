import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildTextures, buildMaterials } from './models.js';
import { Flight } from './flight.js';
import { Chimney } from './chimney.js';
import { House } from './house.js';
import { Street } from './street.js';
import { Pack } from './pack.js';
import { UI } from './ui.js';
import { Sfx } from './audio.js';
import { STREETS, LEGS, newNight, fmtClock, CLOCK_RATE, SUNRISE_MIN, HOUSE_ENTRY_MIN, BUSTED_PENALTY_MIN, SLED_TRAVEL_MIN } from './night.js';
import { initTouch } from './touch.js';

buildTextures(); buildMaterials();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('game').appendChild(renderer.domElement);
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.55, 0.85);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());

const ui = new UI(), sfx = new Sfx();
const G = { mode: 'santa', canes: 0, night: newNight('santa'), tutorialSeen: false, upgrades: {} };
const keys = {};
let level = null;

function setLevel(l) {
  level = l; renderPass.scene = l.scene; renderPass.camera = l.camera;
  l.camera.aspect = innerWidth / innerHeight; l.camera.updateProjectionMatrix();
}
const ctx = (extra) => ({ G, ui, sfx, ...extra });
const btn = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };

function menu() {
  level = null; ui.hideAll(); sfx.setWind(0); sfx.music(false);
  const s = document.getElementById('screen'); s.className = 'menu';
  ui.screen(`<div class="menuWrap">
    <button class="btn santa" id="bSanta">Deliver — play Santa</button>
    <button class="btn krampus" id="bKrampus">Raid — play Krampus</button>
    <button class="btn versus" id="bVs">Head-to-head — 2 players, 1 screen</button>
    <p>One night. Two towns, eight houses, one sunrise. Check the Naughty or Nice list, pick your houses, and don't get caught.</p></div>`);
  btn('bSanta', () => start('santa')); btn('bKrampus', () => start('krampus')); btn('bVs', () => start('versus'));
}
function start(mode) {
  sfx.init(); sfx.music(false); ui.hideScreen();
  G.mode = mode; G.night = newNight(mode); G.canes = mode === 'santa' ? 0 : 60; G.upgrades = {};
  G.pack = null;
  if (mode === 'versus') G.vs = { santa: { canes: 30, score: 0, wins: 0 }, krampus: { canes: 30, score: 0, wins: 0 } };
  ui.list(STREETS, 0, mode === 'versus' ? 'santa' : mode, G.night.houses, () => packing(() => {
    if (mode === 'versus') race(0);
    else if (mode === 'santa') flight(0);
    else street(0, 'Krampus and Sprocket skid into Halifax on a rattling old sled…');
  }));
}
function packing(next) {
  setLevel(new Pack(ctx({ onDone: (res) => {
    G.pack = res;
    for (const w in res) { if (G.vs) G.vs[w].canes += res[w].canes; else G.canes += res[w].canes; }
    sfx.music(false); next();
  } })));
}
function race(i) {
  G.night.street = i;
  setLevel(new Flight(ctx({
    leg: LEGS[i],
    onRaceDone: ({ order, crashed }) => {
      const win = order.find(w => !crashed.includes(w)), V = G.vs;
      if (win) { V[win].score += 30; V[win].canes += 20; }
      ui.hideAll(); sfx.music(true);
      ui.screen(`<div class="card panel"><h2>${win ? (win === 'santa' ? '🎅 Santa lands first!' : '👹 Krampus lands first!') : 'Both crashed!'}</h2>
        <p>${win ? `+30 points and +20 candy canes for touching down first on ${STREETS[i].street}.` : 'The elves tow you both in. Nobody gets the bonus.'}</p>
        <p style="font-size:20px">🎅 <b>${V.santa.score}</b> &nbsp;vs&nbsp; 👹 <b>${V.krampus.score}</b></p>
        <button class="btn versus" id="r1">To the street (E / Enter)</button></div>`);
      const go = () => { removeEventListener('keydown', k); sfx.music(false); street(i, `${STREETS[i].town}: ${STREETS[i].street}. Pick a house together.`); };
      const k = (e) => { if (e.code === 'KeyE' || e.code === 'Enter') go(); };
      setTimeout(() => addEventListener('keydown', k), 500); btn('r1', go);
    },
  })));
}
function flight(i) {
  G.night.street = i;
  const startCanes = G.canes;
  setLevel(new Flight(ctx({
    leg: LEGS[i],
    onLanded: () => { ui.toast(`Touchdown in ${STREETS[i].town}!`, 1.5); setTimeout(() => street(i), 900); },
    onCrash: () => setTimeout(() => {
      ui.hideAll(); ui.screen(`<div class="card panel"><h1>CRASHED!</h1><p>The reindeer are fine. Your dignity is not. (−15 minutes)</p>
      <button class="btn santa" id="r1">Try the flight again</button><button class="btn plain" id="r2">Main menu</button></div>`);
      btn('r1', () => { ui.hideScreen(); G.canes = startCanes; G.night.clock += 15; flight(i); }); btn('r2', menu);
    }, 1200),
  })));
}
function street(i, msg) {
  G.night.street = i; ui.hideScreen();
  setLevel(new Street(ctx({ street: STREETS[i], streetIdx: i, lastStreet: STREETS.length - 1, onEnter: (h) => enterHouse(i, h), onLeave: () => leaveStreet(i) })));
  if (msg) ui.toast(msg, 3.5);
}
function leaveStreet(i) {
  if (i + 1 >= STREETS.length) return endNight('done');
  if (G.mode === 'santa') return flight(i + 1);
  if (G.mode === 'versus') return race(i + 1);
  G.night.clock += SLED_TRAVEL_MIN;
  ui.hideAll(); ui.screen(G.mode === 'versus' ? `<div class="card panel"><h2>Race over the Cobequid Pass!</h2><p>Sleigh and sled, neck and neck. Sprocket barks at the reindeer the whole way. ${SLED_TRAVEL_MIN} minutes to ${STREETS[i + 1].town}.</p><p>🎅 <b>${G.vs.santa.score}</b> &nbsp;vs&nbsp; 👹 <b>${G.vs.krampus.score}</b></p></div>` : `<div class="card panel"><h2>Over the Cobequid Pass…</h2><p>The sled squeaks. Sprocket howls at the moon. You lose ${SLED_TRAVEL_MIN} minutes getting to ${STREETS[i + 1].town}.</p></div>`);
  level = null; setTimeout(() => street(i + 1, `${STREETS[i + 1].town}. Smell that? Naughty children.`), 2200);
}
function enterHouse(si, hi) {
  G.night.clock += HOUSE_ENTRY_MIN;
  setLevel(new Chimney(ctx({ onDone: (soot) => house(si, hi, soot) })));
}
function house(si, hi, soot) {
  const startCanes = G.canes, key = `${si}-${hi}`, fam = STREETS[si].houses[hi], N = G.night;
  setLevel(new House(ctx({
    soot, family: fam, street: STREETS[si], alert: !!N.alert?.[si],
    onEscape: (r) => {
      ui.hideAll(); sfx.music(true);
      N.houses[key] = 'done'; G.canes += r.earned; const st = N.stats;
      st.visited++; st.delivered += r.complete ? 1 : 0; st.listRight += r.flags.listRight; st.listWrong += r.flags.listWrong;
      st.believers += r.flags.believers.length; st.golden = (st.golden || 0) + (r.flags.golden ? 1 : 0); st.traps = (st.traps || 0) + r.flags.disarmed; st.canesEarned += r.earned; st.rightGifts += Object.keys(r.flags.gifts).length;
      const rows = r.lines.map(([l, v]) => `<tr><td>${l}</td><td class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v}</td></tr>`).join('');
      ui.screen(`<div class="card panel"><h2>${G.mode === 'santa' ? 'Delivered!' : 'Raided!'} — the ${fam.family}s</h2>
        <div class="stars">${'★'.repeat(r.stars)}<span style="opacity:.25">${'★'.repeat(3 - r.stars)}</span></div>
        <table>${rows}<tr><td><b>Candy canes</b></td><td><b>${r.earned >= 0 ? '+' : ''}${r.earned}</b></td></tr><tr><td>Total</td><td>${G.canes}</td></tr></table>
        <p>It's now <b>${fmtClock(N.clock)}</b>.${r.complete ? '' : ' <i>You left some things undone.</i>'}</p>
        <button class="btn ${G.mode}" id="r1">Back to the street (E)</button></div>`);
      const go = () => { removeEventListener('keydown', k); sfx.music(false); street(si); };
      const k = (e) => { if (e.code === 'KeyE' || e.code === 'Enter') go(); };
      setTimeout(() => addEventListener('keydown', k), 400); btn('r1', go);
    },
    onVersus: (r) => {
      ui.hideAll(); sfx.music(true);
      const V = G.vs, S = r.santa, K = r.krampus, st = N.stats;
      N.houses[key] = S.out === 'busted' && K.out === 'busted' ? 'busted' : 'done';
      V.santa.score += S.total; V.krampus.score += K.total;
      V.santa.canes = S.canes + Math.max(0, S.total); V.krampus.canes = K.canes + Math.max(0, K.total);
      const win = S.total === K.total ? null : S.total > K.total ? 'santa' : 'krampus'; if (win) V[win].wins++;
      st.visited++; st.golden = (st.golden || 0) + (r.flags.golden ? 1 : 0); st.traps = (st.traps || 0) + r.flags.disarmed;
      const col = (who, R) => `<div><h3>${who === 'santa' ? '🎅 Santa' : '👹 Krampus'}${R.out === 'busted' ? ' <small>(caught)</small>' : ''}</h3><table>${R.ledger.map(([l, v]) => `<tr><td>${l}</td><td class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v}</td></tr>`).join('') || '<tr><td><i>nothing</i></td><td>0</td></tr>'}<tr><td><b>House total</b></td><td><b>${R.total}</b></td></tr></table></div>`;
      ui.screen(`<div class="card panel" style="max-width:820px"><h2>The ${fam.family}s — ${win ? (win === 'santa' ? '🎅 Santa takes the house!' : '👹 Krampus takes the house!') : 'Dead heat!'}</h2>
        <div class="vsCols">${col('santa', S)}${col('krampus', K)}</div>
        <p style="font-size:20px">Night score: 🎅 <b>${V.santa.score}</b> &nbsp;vs&nbsp; 👹 <b>${V.krampus.score}</b> · houses won ${V.santa.wins}–${V.krampus.wins}</p>
        <p>It's now <b>${fmtClock(N.clock)}</b></p>
        <button class="btn versus" id="r1">Back to the street (E / Enter)</button></div>`);
      const go = () => { removeEventListener('keydown', k); sfx.music(false); street(si); };
      const k = (e) => { if (e.code === 'KeyE' || e.code === 'Enter') go(); };
      setTimeout(() => addEventListener('keydown', k), 400); btn('r1', go);
    },
    onBusted: (b) => {
      ui.hideAll(); N.houses[key] = 'busted'; N.stats.busted++; N.clock += BUSTED_PENALTY_MIN;
      N.alert = N.alert || {}; N.alert[si] = true;
      const santa = G.mode === 'santa', town = STREETS[si].town;
      const heads = santa
        ? [`SANTA SIGHTED IN ${town.toUpperCase()}; ${b.by.toUpperCase()} GETS BLURRY PHOTO`, `"HE WAS EATING OUR COOKIES IN HIS SOCKS"`]
        : [`HAIRY GREEN INTRUDER FLEES ${town.toUpperCase()} HOME`, `"IT HAD HORNS AND A BASKET," SAYS ${b.by.toUpperCase()}`];
      ui.screen(`<div class="paper"><div class="mast">THE MARITIME MORNING STAR · Christmas Day</div>
        <h1>${heads[0]}</h1><div class="photo ${santa ? '' : 'green'}"></div>
        <p>${heads[1]}. ${santa ? `The ${b.family} family were woken at ${fmtClock(N.clock - BUSTED_PENALTY_MIN)}` : `Police advise ${town} residents to lock their chimneys.`} <b>The whole street is on alert now — every house left on it will be lighter sleepers.</b> You lost ${BUSTED_PENALTY_MIN} minutes lying low.</p>
        <div style="text-align:center"><button class="btn ${G.mode}" id="r1">Back to the street (E)</button></div></div>`);
      const go = () => { removeEventListener('keydown', k); street(si, `${STREETS[si].street} is on alert. Tread lightly.`); };
      const k = (e) => { if (e.code === 'KeyE' || e.code === 'Enter') go(); };
      setTimeout(() => addEventListener('keydown', k), 400); btn('r1', go);
    },
  })));
}
function endNight(reason) {
  if (G.night.ended) return; G.night.ended = true;
  level = null; ui.hideAll(); sfx.music(true);
  const st = G.night.stats, total = STREETS.reduce((a, s) => a + s.houses.length, 0), santa = G.mode === 'santa';
  const done = Object.values(G.night.houses).filter(v => v === 'done').length;
  if (G.mode === 'versus') {
    const V = G.vs, win = V.santa.score === V.krampus.score ? null : V.santa.score > V.krampus.score ? 'santa' : 'krampus';
    ui.screen(`<div class="card panel"><h1>${win === 'santa' ? '🎅 SANTA WINS CHRISTMAS' : win === 'krampus' ? '👹 KRAMPUS WINS THE NIGHT' : 'A CHRISTMAS TIE'}</h1>
      <p>${reason === 'sunrise' ? 'The sky goes pink over the Bay of Fundy. Pencils down.' : `Every house done by ${fmtClock(G.night.clock)}.`}</p>
      <table><tr><td></td><td>🎅 Santa</td><td>👹 Krampus</td></tr>
      <tr><td>Points</td><td><b>${V.santa.score}</b></td><td><b>${V.krampus.score}</b></td></tr>
      <tr><td>Houses won</td><td>${V.santa.wins}</td><td>${V.krampus.wins}</td></tr></table>
      <p>Houses played: ${done} / ${total} · golden canes found: ${st.golden || 0}</p>
      <button class="btn versus" id="r1">Rematch</button><button class="btn plain" id="r2">Main menu</button></div>`);
    btn('r1', () => start('versus')); btn('r2', menu); return;
  }
  const stars = Math.max(1, Math.min(3, Math.round(done / total * 3 + (st.listWrong === 0 ? 0.5 : -0.5) - st.busted * 0.5)));
  ui.screen(`<div class="card panel"><h1>${reason === 'sunrise' ? 'SUNRISE' : 'NIGHT\'S WORK DONE'}</h1>
    <p>${reason === 'sunrise' ? 'The sky goes pink over the Bay of Fundy. Time to go.' : `Finished at ${fmtClock(G.night.clock)} — ahead of the sun.`}</p>
    <div class="stars">${'★'.repeat(stars)}<span style="opacity:.25">${'★'.repeat(3 - stars)}</span></div>
    <table><tr><td>Houses ${santa ? 'delivered' : 'raided'}</td><td>${done} / ${total}</td></tr>
    <tr><td>${santa ? 'Presents delivered' : 'Naughty kids raided'}</td><td>${santa ? st.rightGifts : st.listRight}</td></tr>
    <tr><td>List checked right / wrong</td><td>${st.listRight} / ${st.listWrong}</td></tr>
    ${santa ? `<tr><td>Believers made</td><td>${st.believers}</td></tr>` : ''}
    <tr><td>Golden candy canes</td><td>${st.golden || 0} / ${total}</td></tr><tr><td>Santa traps disarmed</td><td>${st.traps || 0}</td></tr><tr><td>Times busted</td><td>${st.busted}</td></tr><tr><td><b>Candy canes</b></td><td><b>${G.canes}</b></td></tr></table>
    <button class="btn ${G.mode}" id="r1">Play the night again</button><button class="btn plain" id="r2">Main menu</button></div>`);
  btn('r1', () => start(G.mode)); btn('r2', menu);
}

function openList() {
  if (!level || ui.listOpen) return;
  const l = level, was = l.paused; l.paused = true;
  ui.list(STREETS, G.night.street, G.mode === 'versus' ? 'santa' : G.mode, G.night.houses, () => { l.paused = was; });
}

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyL' && level && !(level instanceof Chimney)) return openList();
  if (level?.onKey) level.onKey(e.code);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  if (level) { level.camera.aspect = innerWidth / innerHeight; level.camera.updateProjectionMatrix(); }
});

// first-person look: click the game to steer with the mouse (Esc lets go); touch drags call __look too
const overlayOpen = () => ['picker', 'letterUI', 'howtoUI', 'listUI', 'screen', 'mini'].some(id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden'); });
window.__look = (dx, dy) => level?.look?.(dx, dy);
renderer.domElement.addEventListener('click', () => { if (level?.wantsPointer?.() && !document.body.classList.contains('touch') && !overlayOpen()) renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (document.pointerLockElement === renderer.domElement) level?.look?.(e.movementX, e.movementY); });
renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement === renderer.domElement && !overlayOpen()) level?.fire?.(); });
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  if (level) {
    if (level.clockTicks && !level.paused && !level.finished && !ui.listOpen && !G.night.ended) {
      G.night.clock += CLOCK_RATE * dt;
      if (G.night.clock >= SUNRISE_MIN) { endNight('sunrise'); return; }
    }
    if (!ui.listOpen) level.update(dt, keys);
    if (level.vs && level.render) level.render(renderer);
    else { level.beforeRender?.(); composer.render(); level.afterRender?.(renderer); }
    if (document.pointerLockElement && (!level.wantsPointer?.() || overlayOpen())) document.exitPointerLock();
  } else renderer.clear();
});

// debug: ?go=house|krampus|street|flight|chimney&h=0..3&s=0..1
const q = new URLSearchParams(location.search), go = q.get('go'), si = +(q.get('s') || 0), hi = +(q.get('h') || 0);
initTouch();
window.__G = { G, get level() { return level; }, start, house, street, flight, race, packing, endNight, renderer, composer, STREETS };
if (go) { sfx.init(); G.tutorialSeen = q.get('tut') !== '1'; }
if (go === 'house') { G.mode = 'santa'; G.canes = 120; house(si, hi, 0); }
else if (go === 'krampus') { G.mode = 'krampus'; G.night = newNight('krampus'); G.canes = 100; house(si, hi, 0); }
else if (go === 'versus') { G.mode = 'versus'; G.night = newNight('versus'); G.vs = { santa: { canes: 30, score: 0, wins: 0 }, krampus: { canes: 30, score: 0, wins: 0 } }; house(si, hi, 0); }
else if (go === 'pack') { G.mode = q.get('m') || 'santa'; G.night = newNight(G.mode); if (G.mode === 'versus') G.vs = { santa: { canes: 30, score: 0, wins: 0 }, krampus: { canes: 30, score: 0, wins: 0 } }; packing(() => ui.toast('packed', 2)); }
else if (go === 'race') { G.mode = 'versus'; G.night = newNight('versus'); G.vs = { santa: { canes: 30, score: 0, wins: 0 }, krampus: { canes: 30, score: 0, wins: 0 } }; race(si); }
else if (go === 'street') { G.mode = q.get('m') || 'santa'; G.night = newNight(G.mode); street(si); }
else if (go === 'chimney') { G.mode = 'santa'; enterHouse(si, hi); }
else if (go === 'flight') { G.mode = 'santa'; flight(si); }
else menu();
