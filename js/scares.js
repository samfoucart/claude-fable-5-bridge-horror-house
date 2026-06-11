// Scripted, one-shot scare events + escalation on key pickups.
import { CELL, cellCenter } from './map.js';

export class Scares {
  constructor({ player, ghost, audio, ui }) {
    this.player = player;
    this.ghost = ghost;
    this.audio = audio;
    this.ui = ui;
    this.fired = new Set();
    this.flickerBurst = 0;     // main.js reads this to flicker house lights hard
    this.ambientT = 12;        // random creak timer
  }

  cellOf(pos) {
    return [Math.floor(pos.x / CELL), Math.floor(pos.z / CELL)];
  }

  once(id, fn) {
    if (this.fired.has(id)) return;
    this.fired.add(id);
    fn();
  }

  update(dt) {
    const [c, r] = this.cellOf(this.player.pos);

    // 1. first time stepping into the corridor — whisper + light flicker
    if (c === 10 && r <= 12 && r >= 6) {
      this.once('corridor', () => {
        this.audio.whisper();
        this.flickerBurst = 1.6;
        this.ui.objective('Something moved upstairs. Find the keys.');
      });
    }

    // 3. kitchen entry — THE jump scare (face flash + sting + shake)
    if (c >= 12 && c <= 19 && r >= 7 && r <= 11) {
      this.once('kitchen', () => {
        this.audio.sting(1);
        this.ui.scareFlash(430);
        this.player.shake = 1;
        this.flickerBurst = 2.2;
      });
    }

    // ambient random creaks, never closer than ~10s apart
    this.ambientT -= dt;
    if (this.ambientT <= 0) {
      this.ambientT = 10 + Math.random() * 15;
      Math.random() < 0.7 ? this.audio.creak() : this.audio.whisper();
    }

    if (this.flickerBurst > 0) this.flickerBurst -= dt;
  }

  onKeyPickup(count) {
    this.audio.chime();
    if (count === 1) {
      // 2. slam + glimpse at the far end of the corridor
      this.once('key1', () => {
        setTimeout(() => {
          this.audio.slam();
          this.ghost.glimpse(cellCenter(10, 1), 1.0);
          this.player.shake = 0.6;
        }, 700);
        this.ui.objective('1 of 3 keys. The house knows.');
      });
    } else if (count === 2) {
      // 4. the Entity begins to stalk
      this.once('key2', () => {
        this.audio.whisper();
        this.ghost.startStalk();
        this.flickerBurst = 1.4;
        this.ui.objective('2 of 3 keys. It is walking the halls. Staring it down banishes it.');
      });
    } else if (count === 3) {
      // 5. chase mode — RUN
      this.once('key3', () => {
        this.audio.sting(0.8);
        this.audio.swellDrone();
        this.ghost.startChase(this.player.pos);
        this.player.shake = 0.8;
        this.flickerBurst = 2.5;
        this.ui.objective('RUN. The front door is open to you now.', 8000);
      });
    }
  }
}
