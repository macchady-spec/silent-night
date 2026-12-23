// Down the chimney by magic: a finger beside the nose, a swirl of sparkles, a dive down the flue,
// then time slows right above the fire. One tap in the green lands without a sound.
import * as THREE from 'three';
import { TEX, mesh } from './models.js';
import { makeSnow } from './flight.js';

export class Chimney {
  constructor(ctx) {
    this.ctx = ctx; this.mode = ctx.G.mode === 'krampus' ? 'krampus' : 'santa'; const K = this.mode === 'krampus';
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x05070d);
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 200);
    const brick = TEX.brick.clone(); brick.repeat.set(3, 14); brick.needsUpdate = true;
    const shaft = mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 4, 1, true), new THREE.MeshStandardMaterial({ map: brick, side: THREE.BackSide, roughness: 0.95 }), 0, -15, 0);
    shaft.rotation.y = Math.PI / 4; this.scene.add(shaft);
    const fire = new THREE.PointLight(0xff7020, 120, 40, 1.4); fire.position.set(0, -29, 0); this.scene.add(fire); this.fire = fire;
    const glow = mesh(new THREE.CircleGeometry(1.0, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.4, 0.3), toneMapped: false }), 0, -30, 0); glow.rotation.x = -Math.PI / 2; this.scene.add(glow);
    const moon = new THREE.PointLight(0x8fa8ff, 8, 12); moon.position.set(0, 1, 0); this.scene.add(moon);
    this.scene.add(new THREE.AmbientLight(0x221a18, 1));
    this.magicLight = new THREE.PointLight(K ? 0x50ff90 : 0xffd080, 0, 6, 1.5); this.scene.add(this.magicLight);
    this.snow = makeSnow(400, [3, 10, 3], 0.6, 0x332822); this.scene.add(this.snow);
    // the sparkle swirl that carries you down
    const N = 320, pos = new Float32Array(N * 3); this.parts = [];
    for (let i = 0; i < N; i++) this.parts.push({ a: Math.random() * 6.28, r: 0.25 + Math.random() * 0.75, y: Math.random() * 8, s: 0.6 + Math.random() * 1.4 });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.spark = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.glow, size: 0.22, color: K ? 0x60ff9a : 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.spark.frustumCulled = false; this.scene.add(this.spark);
    this.t = 0; this.st = 0; this.depth = 0; this.vel = 0; this.ts = 1; this.soot = 0; this.phase = 'magic'; this.ring = 1;
    this.camera.position.set(0, 0, 0); this.camera.lookAt(0, -10, 0.01);
    document.body.classList.add('magic'); document.body.classList.toggle('krampus', K);
    this.touch = document.body.classList.contains('touch');
    ctx.ui.chimney(true, K ? '👹 Krampus melts into green smoke…' : '✨ A finger beside the nose…'); this.clearRing();
    document.body.classList.add('magic');
    ctx.sfx.freeze(); setTimeout(() => ctx.sfx.bells(), 250);
    this.onKey = (code) => {
      if (code !== 'Space' && code !== 'KeyE' && code !== 'Enter') return;
      if (this.phase !== 'land') return;
      if (this.ring > 0.28 && this.ring < 0.45) { ctx.sfx.good(); ctx.ui.toast(K ? 'Not a sound. Creepy.' : 'Soft as snow. Not a sound.', 1.4); }
      else { this.soot = 1; ctx.sfx.crunch(); ctx.ui.toast('THUD. Soot everywhere (+noise)', 1.4); ctx.ui.flash('#3a2a1a'); }
      this.land();
    };
  }
  clearRing() { const c = document.getElementById('ring'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  land() {
    this.phase = 'out'; this.ts = 1; this.clearRing();
    this.ctx.ui.flash(this.mode === 'krampus' ? '#60ff90' : '#ffe8a0'); this.ctx.sfx.whoosh();
    setTimeout(() => { document.body.classList.remove('magic', 'krampus'); this.ctx.ui.chimney(false); this.ctx.onDone(this.soot); }, 700);
  }
  update(dt) {
    this.t += dt; const sdt = dt * this.ts; this.st += sdt; const K = this.mode === 'krampus';
    if (this.phase === 'magic') {          // sparkles gather, you start to sink
      this.spark.material.opacity = Math.min(1, this.t / 0.6); this.magicLight.intensity = 6 * this.spark.material.opacity;
      if (this.t > 1.0) { this.phase = 'dive'; this.ctx.ui.chimney(true, K ? 'Down the flue like smoke…' : 'Down the chimney!'); document.body.classList.add('magic'); this.clearRing(); this.ctx.sfx.whoosh(); }
    } else if (this.phase === 'dive') {    // accelerate down the shaft
      this.vel = Math.min(14, this.vel + sdt * 16); this.depth += this.vel * sdt;
      if (this.depth > 21) {
        this.phase = 'land'; this.ts = 0.16; this.ring = 1; this.ctx.sfx.tone(110, 1.2, { gain: 0.12, glide: 70 });
        this.ctx.ui.chimney(true, `⏳ Time slows… ${this.touch ? 'tap' : 'press <b>SPACE</b>'} when the ring hits green to land without a sound`); document.body.classList.add('magic');
      }
    } else if (this.phase === 'land') {    // slow motion above the embers
      this.depth += 2.2 * sdt; this.ring -= dt * 0.42;
      this.ctx.ui.drawRing(Math.max(0.02, this.ring), null);
      if (this.ring < 0.04) { this.soot = 1; this.ctx.sfx.crunch(); this.ctx.ui.toast('Too late — THUD! (+noise)', 1.4); this.ctx.ui.flash('#3a2a1a'); this.land(); }
    } else this.depth = Math.min(28.6, this.depth + dt * 12);
    // camera: spiral roll on the dive, wider lens at speed
    const speed = this.phase === 'dive' ? this.vel / 14 : 0;
    this.camera.fov = 70 + speed * 22 - (this.phase === 'land' ? 8 : 0); this.camera.updateProjectionMatrix();
    this.camera.position.set(0, -this.depth, 0); this.camera.lookAt(0, -this.depth - 10, 0.01); this.camera.rotateZ(this.st * 0.9);
    this.fire.intensity = 100 + Math.sin(this.st * 17) * 20 + Math.sin(this.st * 7) * 15;
    this.magicLight.position.set(0, -this.depth - 0.6, 0);
    this.snow.material.uniforms.uTime.value = this.st; this.snow.material.uniforms.uCam.value.copy(this.camera.position);
    const arr = this.spark.geometry.attributes.position.array;
    this.parts.forEach((p, i) => {
      p.a += sdt * p.s * (1.6 + speed * 3); p.y -= sdt * p.s * (0.6 + speed * 6); if (p.y < -2) p.y += 8;
      arr[i * 3] = Math.cos(p.a) * p.r; arr[i * 3 + 1] = -this.depth - p.y + 1.5; arr[i * 3 + 2] = Math.sin(p.a) * p.r;
    });
    this.spark.geometry.attributes.position.needsUpdate = true;
  }
}
