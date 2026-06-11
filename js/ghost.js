import * as THREE from 'three';
import { ghostTexture } from './textures.js';
import { CELL, COLS, ROWS, cellCenter } from './map.js';

const HEIGHT = 1.45;

export class Ghost {
  constructor(scene, world, audio) {
    this.world = world;
    this.audio = audio;
    this.mode = 'hidden';     // hidden | glimpse | stalk | chase

    const mat = new THREE.MeshBasicMaterial({
      map: ghostTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
      fog: true,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.0), mat);
    this.mesh.visible = false;
    scene.add(this.mesh);

    // cold light it carries while hunting
    this.light = new THREE.PointLight(0xaecdff, 0, 7, 2);
    scene.add(this.light);

    this.pos = new THREE.Vector3();
    this.visible = false;
    this.timer = 0;        // generic state timer
    this.stareT = 0;
    this.floatT = Math.random() * 10;
    this.stuckT = 0;
    this.lastDist = Infinity;
  }

  randomCellNear(target, minD, maxD) {
    for (let tries = 0; tries < 80; tries++) {
      const c = 1 + Math.floor(Math.random() * (COLS - 2));
      const r = 1 + Math.floor(Math.random() * (ROWS - 2));
      if (this.world.solid(c, r)) continue;
      const p = cellCenter(c, r);
      const d = p.distanceTo(target);
      if (d >= minD && d <= maxD) return p;
    }
    return null;
  }

  appear(pos) {
    this.pos.copy(pos);
    this.visible = true;
    this.mesh.visible = true;
    this.stareT = 0;
  }

  vanish() {
    this.visible = false;
    this.mesh.visible = false;
    this.mesh.material.opacity = 0;
    this.light.intensity = 0;
  }

  glimpse(pos, duration = 0.9) {
    if (this.mode === 'chase') return;
    this.mode = 'glimpse';
    this.timer = duration;
    this.appear(pos);
  }

  startStalk() {
    this.mode = 'stalk';
    this.timer = 4 + Math.random() * 4; // first appearance soon
    this.vanish();
  }

  startChase(playerPos) {
    this.mode = 'chase';
    const p = this.randomCellNear(playerPos, 10, 16) ?? cellCenter(10, 2);
    this.appear(p);
    this.lastDist = Infinity;
    this.stuckT = 0;
  }

  tryMove(dt, target, speed) {
    const dir = target.clone().sub(this.pos);
    dir.y = 0;
    const dist = dir.length();
    if (dist < 0.01) return dist;
    dir.normalize();
    const r = 0.35;
    const step = (x, z) => {
      const minC = Math.floor((x - r) / CELL), maxC = Math.floor((x + r) / CELL);
      const minR = Math.floor((z - r) / CELL), maxR = Math.floor((z + r) / CELL);
      for (let rr = minR; rr <= maxR; rr++)
        for (let cc = minC; cc <= maxC; cc++)
          if (this.world.solid(cc, rr)) return false;
      return true;
    };
    const nx = this.pos.x + dir.x * speed * dt;
    if (step(nx, this.pos.z)) this.pos.x = nx;
    const nz = this.pos.z + dir.z * speed * dt;
    if (step(this.pos.x, nz)) this.pos.z = nz;
    return dist;
  }

  /** returns { caught, dist } — dist is Infinity when not visible */
  update(dt, playerPos, lookDir) {
    let caught = false;
    let dist = Infinity;

    if (this.mode === 'glimpse') {
      this.timer -= dt;
      if (this.timer <= 0) { this.mode = 'hidden'; this.vanish(); }
    }

    if (this.mode === 'stalk') {
      this.timer -= dt;
      if (!this.visible) {
        if (this.timer <= 0) {
          const p = this.randomCellNear(playerPos, 8, 14);
          if (p) {
            this.appear(p);
            this.timer = 7 + Math.random() * 5; // visible window
            this.audio?.creak();
          } else this.timer = 2;
        }
      } else {
        dist = this.tryMove(dt, playerPos, 0.8);
        // staring at it banishes it
        const toGhost = this.pos.clone().sub(playerPos).setY(0).normalize();
        const facing = lookDir.clone().setY(0).normalize();
        if (toGhost.dot(facing) > 0.93 && dist < 18) this.stareT += dt;
        if (this.stareT > 2 || this.timer <= 0) {
          this.vanish();
          this.timer = 7 + Math.random() * 7; // cooldown
          if (this.stareT > 2) this.audio?.whisper();
          this.stareT = 0;
        }
        if (dist < 1.15) caught = true;
      }
    }

    if (this.mode === 'chase') {
      dist = this.tryMove(dt, playerPos, 2.8);
      // relocate if it can't make progress (stuck on geometry)
      if (dist > this.lastDist - 0.05) this.stuckT += dt;
      else this.stuckT = 0;
      this.lastDist = dist;
      if (this.stuckT > 3.5) {
        const p = this.randomCellNear(playerPos, 6, 10);
        if (p) this.appear(p);
        this.stuckT = 0;
      }
      this.light.intensity = 3;
      if (dist < 1.1) caught = true;
    }

    // presentation
    if (this.visible) {
      this.floatT += dt;
      const bob = Math.sin(this.floatT * 1.7) * 0.12;
      this.mesh.position.set(this.pos.x, HEIGHT + bob, this.pos.z);
      this.light.position.copy(this.mesh.position);
      // billboard toward player
      this.mesh.lookAt(playerPos.x, HEIGHT, playerPos.z);
      // breathe opacity
      const target = this.mode === 'chase' ? 0.95 : 0.75;
      const pulse = 0.08 * Math.sin(this.floatT * 3.1);
      this.mesh.material.opacity +=
        ((target + pulse) - this.mesh.material.opacity) * Math.min(1, dt * 4);
      if (dist === Infinity) dist = this.pos.distanceTo(playerPos);
    }

    return { caught, dist: this.visible ? dist : Infinity };
  }
}
