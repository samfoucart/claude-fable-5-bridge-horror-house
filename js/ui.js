import { scareFaceDataURL } from './textures.js';

const $ = id => document.getElementById(id);

export class UI {
  constructor() {
    this.objTimer = null;
    $('scareimg').src = scareFaceDataURL();
  }

  show(id) { $(id).classList.remove('hidden'); }
  hide(id) { $(id).classList.add('hidden'); }

  setKeys(n) {
    for (let i = 0; i < 3; i++)
      $('key' + i).classList.toggle('got', i < n);
  }

  setBars(battery, stamina) {
    $('batteryfill').style.width = battery + '%';
    $('staminafill').style.width = stamina + '%';
  }

  objective(text, holdMs = 5000) {
    const el = $('objective');
    el.textContent = text;
    el.style.opacity = 1;
    clearTimeout(this.objTimer);
    this.objTimer = setTimeout(() => { el.style.opacity = 0; }, holdMs);
  }

  scareFlash(ms = 420) {
    const el = $('scare');
    el.style.opacity = 1;
    setTimeout(() => { el.style.opacity = 0; }, ms);
  }

  redFlash(hold = false) {
    const el = $('redflash');
    el.style.opacity = 1;
    if (!hold) setTimeout(() => { el.style.opacity = 0; }, 220);
  }

  death() {
    this.redFlash(true);
    this.hide('hud');
    this.show('death');
  }

  win(seconds) {
    this.hide('hud');
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    $('wintime').textContent = `You escaped in ${m}:${String(s).padStart(2, '0')}.`;
    this.show('win');
  }
}
