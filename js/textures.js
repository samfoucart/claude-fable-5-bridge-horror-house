// All textures are drawn procedurally on canvases — no asset files needed.
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function noiseOver(ctx, w, h, alpha, dark = true) {
  for (let i = 0; i < w * h * 0.08; i++) {
    const v = Math.random() * 255 | 0;
    ctx.fillStyle = dark
      ? `rgba(0,0,0,${Math.random() * alpha})`
      : `rgba(${v},${v},${v},${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

function tex(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repeat, repeat);
  return t;
}

export function floorTexture() {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const off = (y / plankH) % 2 ? 128 : 0;
    for (let x = -128; x < 512; x += 256) {
      const shade = 22 + Math.random() * 18;
      ctx.fillStyle = `rgb(${shade + 14},${shade + 2},${shade - 6})`;
      ctx.fillRect(x + off + 2, y + 2, 252, plankH - 4);
      // wood grain streaks
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      for (let g = 0; g < 5; g++) {
        ctx.beginPath();
        const gy = y + 6 + Math.random() * (plankH - 12);
        ctx.moveTo(x + off + 4, gy);
        ctx.bezierCurveTo(x + off + 80, gy + Math.random() * 6 - 3,
          x + off + 170, gy + Math.random() * 6 - 3, x + off + 250, gy);
        ctx.stroke();
      }
    }
  }
  noiseOver(ctx, 512, 512, 0.18);
  return tex(c);
}

export function wallTexture() {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = '#1d2026';
  ctx.fillRect(0, 0, 512, 512);
  // faded striped wallpaper
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = x % 64 ? 'rgba(48,52,66,0.5)' : 'rgba(30,32,40,0.5)';
    ctx.fillRect(x, 0, 32, 512);
  }
  // damask-ish diamonds
  ctx.strokeStyle = 'rgba(70,72,88,0.35)';
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 8); ctx.lineTo(x + 56, y + 32);
      ctx.lineTo(x + 32, y + 56); ctx.lineTo(x + 8, y + 32);
      ctx.closePath(); ctx.stroke();
    }
  }
  // grime stains
  for (let i = 0; i < 26; i++) {
    const g = ctx.createRadialGradient(
      Math.random() * 512, Math.random() * 512, 4,
      Math.random() * 512, Math.random() * 512, 50 + Math.random() * 110);
    g.addColorStop(0, 'rgba(8,7,5,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  noiseOver(ctx, 512, 512, 0.22);
  return tex(c);
}

export function ceilingTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#15161a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    const g = ctx.createRadialGradient(
      Math.random() * 256, Math.random() * 256, 2,
      Math.random() * 256, Math.random() * 256, 30 + Math.random() * 70);
    g.addColorStop(0, 'rgba(40,34,22,0.35)'); // water stains
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  noiseOver(ctx, 256, 256, 0.25);
  return tex(c);
}

export function ghostTexture() {
  const [c, ctx] = canvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  // body: layered soft blobs
  const body = ctx.createRadialGradient(128, 200, 10, 128, 230, 200);
  body.addColorStop(0, 'rgba(235,240,255,0.95)');
  body.addColorStop(0.45, 'rgba(190,200,225,0.45)');
  body.addColorStop(1, 'rgba(120,130,160,0)');
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, 256, 512);
  // head
  const head = ctx.createRadialGradient(128, 110, 5, 128, 115, 80);
  head.addColorStop(0, 'rgba(245,248,255,1)');
  head.addColorStop(1, 'rgba(200,210,235,0)');
  ctx.fillStyle = head;
  ctx.fillRect(0, 0, 256, 260);
  // hollow eyes + mouth
  ctx.fillStyle = 'rgba(5,5,12,0.95)';
  ctx.beginPath(); ctx.ellipse(100, 105, 13, 20, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(156, 105, 13, 20, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(128, 165, 14, 30, 0, 0, Math.PI * 2); ctx.fill();
  // trailing wisps
  ctx.strokeStyle = 'rgba(220,228,250,0.25)';
  ctx.lineWidth = 8;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const x = 60 + i * 34;
    ctx.moveTo(x, 300);
    ctx.bezierCurveTo(x - 20, 370, x + 25, 420, x - 10, 500);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function drawFace(ctx, S) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, S, S);
  // pale gaunt face
  const f = ctx.createRadialGradient(S / 2, S * 0.45, S * 0.05, S / 2, S * 0.48, S * 0.36);
  f.addColorStop(0, '#d8d4ce');
  f.addColorStop(0.7, '#9b948c');
  f.addColorStop(1, '#000');
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.ellipse(S / 2, S * 0.46, S * 0.26, S * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  // sunken eye sockets
  for (const sx of [-1, 1]) {
    const ex = S / 2 + sx * S * 0.11, ey = S * 0.38;
    const e = ctx.createRadialGradient(ex, ey, 2, ex, ey, S * 0.085);
    e.addColorStop(0, '#000');
    e.addColorStop(0.75, 'rgba(10,6,6,0.95)');
    e.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = e;
    ctx.beginPath(); ctx.ellipse(ex, ey, S * 0.085, S * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    // pinprick glint
    ctx.fillStyle = 'rgba(200,200,210,0.8)';
    ctx.fillRect(ex - 1, ey - 1, 3, 3);
  }
  // screaming mouth
  ctx.fillStyle = '#050202';
  ctx.beginPath();
  ctx.ellipse(S / 2, S * 0.62, S * 0.07, S * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // cracked skin streaks
  ctx.strokeStyle = 'rgba(20,12,12,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    const x = S / 2 + (Math.random() - 0.5) * S * 0.4;
    const y = S * 0.2 + Math.random() * S * 0.5;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 60, y + Math.random() * 70);
    ctx.stroke();
  }
}

export function scareFaceDataURL() {
  const [c, ctx] = canvas(512, 512);
  drawFace(ctx, 512);
  return c.toDataURL();
}

export function portraitTexture() {
  const [c, ctx] = canvas(256, 320);
  // frame
  ctx.fillStyle = '#2a2014';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#0c0a08';
  ctx.fillRect(18, 18, 220, 284);
  ctx.save();
  ctx.translate(18, 18);
  ctx.scale(220 / 512, 284 / 512);
  drawFace(ctx, 512);
  ctx.restore();
  // dim it down — it should barely read
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(18, 18, 220, 284);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
