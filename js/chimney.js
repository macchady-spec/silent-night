// Chimney drop: Santa = timing ring (3 taps). Krampus = horns stuck, mash Space.
import * as THREE from 'three';
import { TEX, mesh } from './models.js';
import { makeSnow } from './flight.js';

export class Chimney {
  constructor(ctx) {
    this.ctx = ctx; this.mode = ctx.G.mode === 'krampus' ? 'krampus' : 'santa';
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x05070d);
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 200);
    const brick = TEX.brick.clone(); brick.repeat.set(3, 14); brick.needsUpdate = true;
    const shaft = mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 4, 1, true), new THREE.MeshStandardMaterial({ map: brick, side: THREE.BackSide, roughness: 0.95 }), 0, -15, 0);
    shaft.rotation.y = Math.PI / 4; this.scene.add(shaft);
    const fire = new THREE.PointLight(0xff7020, 120, 40, 1.4); fire.position.set(0, -29, 0); this.scene.add(fire); this.fire = fire;
    const glow = mesh(new THREE.CircleGeometry(1.0, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.4, 0.3), toneMapped: false }), 0, -30, 0); glow.rotation.x = -Math.PI / 2; this.scene.add(glow);
    const moon = new THREE.PointLight(0x8fa8ff, 8, 12); moon.position.set(0, 1, 0); this.scene.add(moon);
    this.scene.add(new THREE.AmbientLight(0x221a18, 1));
    this.snow = makeSnow(400, [3, 10, 3], 0.6, 0x332822); this.scene.add(this.snow);
    this.depth = 0; this.targetDepth = 0; this.t = 0; this.stage = 0; this.soot = 0;
    this.camera.position.set(0, 0, 0); this.camera.lookAt(0, -10, 0.01);
    this.ring = { r: 1, speed: 1.1 };
    this.horns = 0; this.hornT = 7;
    const t = document.body.classList.contains('touch'), key = t ? 'the screen' : '<b>SPACE</b>';
    ctx.ui.chimney(true, this.mode === 'santa' ? `Tap ${key} when the ring hits the green zone — 3 drops` : `Horns stuck! ${t ? 'Tap the screen fast' : 'Mash <b>SPACE</b>'} to wiggle free!`);
    this.onKey = (code) => {
      if (code !== 'Space' || this.finished) return;
      if (this.mode === 'santa') {
        const ok = this.ring.r > 0.28 && this.ring.r < 0.45;
        if (ok) { ctx.sfx.good(); ctx.ui.toast('Perfect drop!', 1); } else { this.soot++; ctx.sfx.crunch(); ctx.ui.toast('Thud! Soot everywhere (+noise)', 1.2); ctx.ui.flash('#3a2a1a'); }
        this.stage++; this.targetDepth = this.stage * 9; this.ring.r = 1; this.ring.speed = 1.1 + this.stage * 0.35;
        if (this.stage >= 3) this.finish();
      } else {
        this.horns = Math.min(100, this.horns + 9); ctx.sfx.chains();
        if (this.horns >= 100) { ctx.sfx.whoosh(); ctx.ui.toast('POP! Free!', 1.2); this.targetDepth = 28; this.finish(); }
      }
    };
  }
  finish() { this.finished = true; setTimeout(() => { this.ctx.ui.chimney(false); this.ctx.onDone(this.soot); }, 1400); }
  update(dt) {
    this.t += dt;
    this.depth += (this.targetDepth - this.depth) * Math.min(1, dt * 3);
    this.camera.position.set(Math.sin(this.t * 13) * 0.03 * (this.finished ? 0 : 1), -this.depth, 0); this.camera.lookAt(0, -this.depth - 10, 0.01);
    this.fire.intensity = 100 + Math.sin(this.t * 17) * 20 + Math.sin(this.t * 7) * 15;
    this.snow.material.uniforms.uTime.value = this.t; this.snow.material.uniforms.uCam.value.copy(this.camera.position);
    if (this.mode === 'santa') {
      if (!this.finished) { this.ring.r -= this.ring.speed * dt * 0.6; if (this.ring.r < 0.05) { this.ring.r = 1; } }
      this.ctx.ui.drawRing(this.ring.r, null);
    } else {
      if (!this.finished) {
        this.horns = Math.max(0, this.horns - 22 * dt); this.hornT -= dt;
        if (this.hornT <= 0) { this.horns = 100; this.soot = 2; this.ctx.ui.toast('Finally! That was LOUD (+noise)', 1.5); this.targetDepth = 28; this.finish(); }
        this.camera.rotation.z = Math.sin(this.t * 30) * 0.03 * (this.horns / 100);
      }
      this.ctx.ui.drawRing(null, this.horns / 100);
    }
  }
}
