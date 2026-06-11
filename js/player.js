import * as THREE from 'three';
import { CELL, COLS, ROWS } from './map.js';

const EYE = 1.65;
const RADIUS = 0.42;
const WALK = 3.2;
const SPRINT = 5.2;

export class Player {
  constructor(camera, world, audio) {
    this.camera = camera;
    this.world = world;
    this.audio = audio;

    this.pos = world.playerStart.clone();
    this.pos.y = EYE;
    this.yaw = 0;                 // face the corridor (north)
    this.pitch = 0;
    this.vel = new THREE.Vector3();

    this.battery = 100;
    this.stamina = 100;
    this.lightOn = true;
    this.bobT = 0;
    this.stepT = 0;
    this.shake = 0;

    this.keys = Object.create(null);
    this.enabled = false;

    // flashlight — the main light source of the game
    this.flash = new THREE.SpotLight(0xffe6b8, 85, 28, 0.52, 0.7, 1.7);
    this.flash.castShadow = true;
    this.flash.shadow.mapSize.set(1024, 1024);
    this.flash.shadow.camera.near = 0.3;
    this.flash.shadow.camera.far = 28;
    this.flash.shadow.bias = -0.004;
    this.flashTarget = new THREE.Object3D();
    this.flash.target = this.flashTarget;

    // tiny glow around the player so a dead battery isn't pure black
    this.glow = new THREE.PointLight(0x4a5266, 1.1, 4.5, 2);

    document.addEventListener('keydown', e => { this.keys[e.code] = true; });
    document.addEventListener('keyup', e => { this.keys[e.code] = false; });
    document.addEventListener('mousemove', e => {
      if (!this.enabled || document.pointerLockElement === null) return;
      this.yaw -= e.movementX * 0.0021;
      this.pitch -= e.movementY * 0.0021;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    });
    document.addEventListener('keydown', e => {
      if (e.code === 'KeyF' && this.enabled) this.toggleLight();
    });
  }

  addTo(scene) {
    scene.add(this.flash, this.flashTarget, this.glow);
  }

  toggleLight() {
    this.lightOn = !this.lightOn;
    this.audio?.click();
  }

  collide(x, z) {
    const minC = Math.floor((x - RADIUS) / CELL), maxC = Math.floor((x + RADIUS) / CELL);
    const minR = Math.floor((z - RADIUS) / CELL), maxR = Math.floor((z + RADIUS) / CELL);
    for (let r = minR; r <= maxR; r++)
      for (let c = minC; c <= maxC; c++)
        if (this.world.solid(c, r)) return true;
    return false;
  }

  update(dt) {
    const k = this.keys;
    let fwd = 0, str = 0;
    if (this.enabled) {
      if (k['KeyW'] || k['ArrowUp']) fwd += 1;
      if (k['KeyS'] || k['ArrowDown']) fwd -= 1;
      if (k['KeyA'] || k['ArrowLeft']) str -= 1;
      if (k['KeyD'] || k['ArrowRight']) str += 1;
    }
    const moving = fwd !== 0 || str !== 0;
    const wantSprint = (k['ShiftLeft'] || k['ShiftRight']) && moving && this.stamina > 5;
    const speed = wantSprint ? SPRINT : WALK;

    if (wantSprint) this.stamina = Math.max(0, this.stamina - 30 * dt);
    else this.stamina = Math.min(100, this.stamina + 12 * dt);

    // movement in yaw space
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const dx = (sin * -fwd + cos * str);
    const dz = (cos * -fwd - sin * str);
    const len = Math.hypot(dx, dz) || 1;
    const vx = (dx / len) * speed, vz = (dz / len) * speed;

    if (moving) {
      const nx = this.pos.x + vx * dt;
      if (!this.collide(nx, this.pos.z)) this.pos.x = nx;
      const nz = this.pos.z + vz * dt;
      if (!this.collide(this.pos.x, nz)) this.pos.z = nz;

      // footsteps
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.audio?.footstep(wantSprint);
        this.stepT = wantSprint ? 0.32 : 0.5;
      }
      this.bobT += dt * (wantSprint ? 11 : 7.5);
    }

    // battery
    if (this.lightOn && this.enabled) this.battery = Math.max(0, this.battery - 0.55 * dt);

    // camera placement: bob + scare shake
    const bob = Math.sin(this.bobT) * (moving ? 0.045 : 0);
    let shx = 0, shy = 0;
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.2);
      shx = (Math.random() - 0.5) * 0.12 * this.shake;
      shy = (Math.random() - 0.5) * 0.12 * this.shake;
    }
    this.camera.position.set(this.pos.x + shx, EYE + bob + shy, this.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    // flashlight follows view, slightly lagged target feels handheld
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    this.flash.position.copy(this.camera.position);
    this.flash.position.y -= 0.15;
    this.flashTarget.position.copy(this.camera.position).addScaledVector(dir, 8);
    const on = this.lightOn && this.battery > 0;
    // dying battery flicker under 18%
    let inten = on ? 85 : 0;
    if (on && this.battery < 18 && Math.random() < 0.08) inten *= Math.random() * 0.5;
    this.flash.intensity = inten;
    this.glow.position.copy(this.camera.position);
  }

  get forward() {
    const d = new THREE.Vector3();
    this.camera.getWorldDirection(d);
    return d;
  }
}
