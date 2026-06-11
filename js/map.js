// Tile-based house. Each cell is CELL x CELL meters.
// '#' wall   '.' floor   'P' player start   'E' exit door (locked)
// '1','2','3' keys   'B' battery
import * as THREE from 'three';
import { floorTexture, wallTexture, ceilingTexture, portraitTexture } from './textures.js';

export const CELL = 4;
export const WALL_H = 4;

export const MAP = [
  '#####################',
  '#........#.#........#',
  '#...1....#.#........#',
  '#..........#....3...#',
  '#........#.#........#',
  '#........#..........#',
  '##########.##########',
  '#........#.#........#',
  '#..B.....#.#........#',
  '#..........#...2....#',
  '#........#..........#',
  '#........#.#........#',
  '##########.##########',
  '#...................#',
  '#.........P.........#',
  '#.B.................#',
  '##########E##########',
];

export const ROWS = MAP.length;
export const COLS = MAP[0].length;

export function cellCenter(col, row) {
  return new THREE.Vector3((col + 0.5) * CELL, 0, (row + 0.5) * CELL);
}

export function buildWorld(scene) {
  // collision grid: 1 = solid
  const grid = MAP.map(r => [...r].map(ch => (ch === '#' || ch === 'E') ? 1 : 0));
  const solid = (col, row) =>
    col < 0 || row < 0 || col >= COLS || row >= ROWS || grid[row][col] === 1;

  const W = COLS * CELL, D = ROWS * CELL;

  // floor + ceiling
  const fTex = floorTexture(); fTex.repeat.set(COLS, ROWS);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(W / 2, 0, D / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  const cTex = ceilingTexture(); cTex.repeat.set(COLS, ROWS);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: cTex, roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(W / 2, WALL_H, D / 2);
  scene.add(ceil);

  // instanced walls
  const wallCells = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (MAP[r][c] === '#') wallCells.push([c, r]);

  const wTex = wallTexture();
  const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
  const wallMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.95 });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, wallCells.length);
  const m = new THREE.Matrix4();
  wallCells.forEach(([c, r], i) => {
    m.makeTranslation((c + 0.5) * CELL, WALL_H / 2, (r + 0.5) * CELL);
    walls.setMatrixAt(i, m);
  });
  walls.castShadow = true;
  walls.receiveShadow = true;
  scene.add(walls);

  // exit door (slides up when unlocked)
  let exitCell = null, startCell = null;
  const items = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = MAP[r][c];
      if (ch === 'E') exitCell = [c, r];
      if (ch === 'P') startCell = [c, r];
      if (ch === '1' || ch === '2' || ch === '3') items.push({ type: 'key', cell: [c, r] });
      if (ch === 'B') items.push({ type: 'battery', cell: [c, r] });
    }
  }

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3a1410, roughness: 0.7 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.92, WALL_H * 0.92, 0.5), doorMat);
  const doorPos = cellCenter(exitCell[0], exitCell[1]);
  door.position.set(doorPos.x, WALL_H * 0.46, doorPos.z - CELL * 0.2);
  door.castShadow = true;
  scene.add(door);
  // brass handle
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x8a6d2f, metalness: 0.8, roughness: 0.35 }));
  handle.position.set(doorPos.x - 1.1, 1.1, doorPos.z - CELL * 0.2 - 0.3);
  scene.add(handle);

  // pickups
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xd9b94a, emissive: 0x8a6d1a, emissiveIntensity: 1.6,
    metalness: 0.7, roughness: 0.3,
  });
  const batMat = new THREE.MeshStandardMaterial({
    color: 0x3a7a4a, emissive: 0x1d4a28, emissiveIntensity: 1.4, roughness: 0.5,
  });
  for (const it of items) {
    const p = cellCenter(it.cell[0], it.cell[1]);
    let mesh;
    if (it.type === 'key') {
      mesh = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 18), keyMat);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), keyMat);
      shaft.position.y = -0.26;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), keyMat);
      tooth.position.set(0.06, -0.38, 0);
      mesh.add(ring, shaft, tooth);
      const glow = new THREE.PointLight(0xd9b94a, 1.6, 3.5, 2);
      mesh.add(glow);
    } else {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), batMat);
      mesh.rotation.z = Math.PI / 2;
    }
    mesh.position.set(p.x, 1.0, p.z);
    scene.add(mesh);
    it.mesh = mesh;
    it.pos = new THREE.Vector3(p.x, 1.0, p.z);
    it.taken = false;
  }

  addProps(scene);
  addHouseLights(scene);
  const dust = addDust(scene, W, D);

  return {
    grid, solid, items, door,
    playerStart: cellCenter(startCell[0], startCell[1]),
    exitCell,
    exitPos: doorPos,
    dust,
  };
}

function addProps(scene) {
  const dark = new THREE.MeshStandardMaterial({ color: 0x17120c, roughness: 0.9 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x202028, roughness: 1 });
  const box = (w, h, d, x, z, mat = dark) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2, z);
    b.castShadow = true; b.receiveShadow = true;
    scene.add(b);
  };

  // library shelves (left-top room) against north wall
  box(6, 3.2, 0.7, 14, 4.6);
  box(3, 3.2, 0.7, 6, 4.6);
  // library reading table
  box(2.2, 0.9, 1.2, 16, 14);
  // nursery (right-top): small bed + dresser
  box(2.4, 0.7, 4.2, 70, 9, cloth);
  box(1.8, 1.6, 0.8, 63, 4.8);
  // study (left-middle): desk
  box(2.6, 1.0, 1.3, 12, 34);
  // kitchen (right-middle): counter + table
  box(7, 1.1, 1.0, 64, 29);
  box(2.6, 0.95, 2.6, 60, 38);
  // foyer: covered furniture shapes
  box(2.2, 1.9, 2.2, 10, 56, cloth);
  box(1.6, 2.6, 1.6, 73, 58, cloth);

  // creepy portraits on corridor + foyer walls
  const pTex = portraitTexture();
  const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.85 });
  const portrait = (x, z, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), pMat);
    p.position.set(x, 2.0, z);
    p.rotation.y = ry;
    scene.add(p);
  };
  portrait(40.06, 18, Math.PI / 2);    // corridor west wall
  portrait(43.94, 38, -Math.PI / 2);   // corridor east wall
  portrait(20, 52.06, 0);              // foyer north wall, left of corridor
  portrait(62, 52.06, 0);              // foyer north wall, right of corridor
}

function addHouseLights(scene) {
  scene.add(new THREE.AmbientLight(0x2a3045, 0.9));

  // dying warm bulbs — these get flickered from main.js
  const flickers = [];
  const bulb = (x, z, color = 0xff944a, intensity = 14) => {
    const l = new THREE.PointLight(0xff9944, intensity, 15, 2);
    l.position.set(x, WALL_H - 0.5, z);
    scene.add(l);
    flickers.push({ light: l, base: intensity, t: Math.random() * 10 });
  };
  bulb(42, 38);   // corridor middle
  bulb(42, 58);   // foyer
  bulb(42, 10, 0xff9944, 9); // corridor top
  scene.userData.flickers = flickers;
}

function addDust(scene, W, D) {
  const N = 350;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = Math.random() * W;
    pos[i * 3 + 1] = 0.2 + Math.random() * (WALL_H - 0.5);
    pos[i * 3 + 2] = Math.random() * D;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x9aa0b5, size: 0.035, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return points;
}
