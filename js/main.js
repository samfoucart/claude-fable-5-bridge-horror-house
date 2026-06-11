import * as THREE from 'three';
import { buildWorld, CELL } from './map.js';
import { Player } from './player.js';
import { Ghost } from './ghost.js';
import { AudioEngine } from './audio.js';
import { UI } from './ui.js';
import { Scares } from './scares.js';

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x010102);
scene.fog = new THREE.FogExp2(0x010103, 0.052);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 120);

// ---------- systems ----------
const world = buildWorld(scene);
const audio = new AudioEngine();
const ui = new UI();
const player = new Player(camera, world, audio);
player.addTo(scene);
const ghost = new Ghost(scene, world, audio);
const scares = new Scares({ player, ghost, audio, ui });

const state = {
  mode: 'title',          // title | playing | paused | dead | won
  keys: 0,
  startedAt: 0,
  doorOpening: false,
  doorOpen: false,
  heartbeatT: 0,
};

// ---------- title screen camera (slow drift down the corridor) ----------
const titleCam = { t: 0 };
function updateTitleCamera(dt) {
  titleCam.t += dt;
  const z = 50 - (titleCam.t * 0.5) % 24;
  camera.position.set(42, 1.7, z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(0.02 * Math.sin(titleCam.t * 0.3), Math.PI, 0);
}

// ---------- start / pause / restart ----------
const $ = id => document.getElementById(id);

function startGame() {
  audio.init();
  ui.hide('title');
  ui.show('hud');
  ui.setKeys(0);
  state.mode = 'playing';
  state.startedAt = performance.now();
  player.enabled = true;
  renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
  ui.objective('Find a way out. The front door is locked.', 6000);
}

$('startbtn').addEventListener('click', startGame);
$('resumebtn').addEventListener('click', () => {
  ui.hide('pause');
  state.mode = 'playing';
  player.enabled = true;
  renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
});
$('retrybtn').addEventListener('click', () => location.reload());
$('againbtn').addEventListener('click', () => location.reload());

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === null && state.mode === 'playing') {
    state.mode = 'paused';
    player.enabled = false;
    ui.show('pause');
  }
});

// ---------- pickups ----------
function checkPickups() {
  for (const it of world.items) {
    if (it.taken) continue;
    if (it.pos.distanceTo(player.pos) < 1.4) {
      it.taken = true;
      it.mesh.visible = false;
      if (it.type === 'key') {
        state.keys++;
        ui.setKeys(state.keys);
        scares.onKeyPickup(state.keys);
      } else {
        player.battery = Math.min(100, player.battery + 50);
        audio.chime();
        ui.objective('Battery restored.', 2500);
      }
    }
  }
}

// ---------- exit door ----------
function updateDoor(dt) {
  const distToDoor = player.pos.distanceTo(world.exitPos);
  if (!state.doorOpening && state.keys >= 3 && distToDoor < 5) {
    state.doorOpening = true;
    audio.creakDoorOpen();
    const [c, r] = world.exitCell;
    world.grid[r][c] = 0; // walkable
  }
  if (state.doorOpening && !state.doorOpen) {
    world.door.position.y += dt * 1.4;
    if (world.door.position.y > 5.6) state.doorOpen = true;
  }
  // crossing the threshold = escape
  if (state.doorOpening && player.pos.z > world.exitPos.z + 0.5) {
    state.mode = 'won';
    player.enabled = false;
    document.exitPointerLock?.();
    ui.win((performance.now() - state.startedAt) / 1000);
  }
}

// ---------- house light flicker ----------
function updateFlicker(dt, t) {
  const flickers = scene.userData.flickers || [];
  for (const f of flickers) {
    f.t += dt;
    let v = f.base * (0.75 + 0.25 * Math.sin(f.t * 9.3) * Math.sin(f.t * 3.7));
    if (Math.random() < 0.012) v *= 0.1;                 // occasional dropout
    if (scares.flickerBurst > 0) v *= Math.random() < 0.5 ? 0.05 : 1.6; // scare burst
    f.light.intensity = v;
  }
}

// ---------- heartbeat by ghost proximity ----------
function updateHeartbeat(dt, ghostDist) {
  if (ghostDist === Infinity || ghostDist > 22) return;
  state.heartbeatT -= dt;
  if (state.heartbeatT <= 0) {
    audio.heartbeat();
    state.heartbeatT = Math.max(0.34, Math.min(1.35, ghostDist / 13));
  }
}

// ---------- dust drift ----------
function updateDust(dt, t) {
  const pos = world.dust.geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 7) { // update a subset per frame, cheap shimmer
    pos.setY(i, pos.getY(i) + Math.sin(t * 0.6 + i) * 0.0006);
  }
  pos.needsUpdate = true;
}

// ---------- main loop ----------
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (state.mode === 'title') {
    updateTitleCamera(dt);
  } else if (state.mode === 'playing') {
    player.update(dt);
    scares.update(dt);
    checkPickups();
    updateDoor(dt);

    const { caught, dist } = ghost.update(dt, player.pos, player.forward);
    updateHeartbeat(dt, dist);

    if (caught && state.mode === 'playing') {
      state.mode = 'dead';
      player.enabled = false;
      audio.sting(1.3);
      audio.slam();
      document.exitPointerLock?.();
      ui.death();
    }

    ui.setBars(player.battery, player.stamina);

    // spin the keys
    for (const it of world.items)
      if (!it.taken && it.type === 'key') {
        it.mesh.rotation.y += dt * 2;
        it.mesh.position.y = 1.0 + Math.sin(t * 2 + it.pos.x) * 0.08;
      }
  } else {
    // paused/dead/won — keep ghost idle anim only
    ghost.update(0, player.pos, player.forward);
  }

  updateFlicker(dt, t);
  updateDust(dt, t);
  renderer.render(scene, camera);
}
loop();

// debug handle (used by automated tests; harmless in production)
window.__BHH = { player, ghost, state, world, scares };

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
