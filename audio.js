'use strict';
class ArcadeAudio {
  constructor(data) {
    this.data = data;
    this.step = 0;
    this.next = 0;
    this.limits = {};
  }
  start() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      this.music = ctx.createGain();
      this.music.connect(ctx.destination);
      this.effects = ctx.createGain();
      this.effects.connect(ctx.destination);
      const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.65, ctx.sampleRate));
      const wave = noise.getChannelData(0);
      for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
      this.update();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  update() {
    if (!this.ctx) return;
    for (let [bus, value] of [
      [this.music, this.data.music],
      [this.effects, this.data.sfx],
    ]) {
      bus.gain.setTargetAtTime(this.data.muted ? 0 : value, this.ctx.currentTime, 0.017);
    }
  }
  voice(hz, to, time, vol, shape, when = this.ctx.currentTime, bus = this.effects) {
    const c = this.ctx,
      amp = c.createGain(),
      noise = shape === 'noise';
    const source = noise ? c.createBufferSource() : c.createOscillator();
    if (noise) {
      source.buffer = this.noise;
      const tone = c.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = hz;
      source.connect(tone);
      tone.connect(amp);
    } else {
      source.type = shape;
      source.frequency.setValueAtTime(hz, when);
      source.frequency.exponentialRampToValueAtTime(to, when + time);
      source.connect(amp);
    }
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(vol, when + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + time);
    amp.connect(bus);
    source.start(when);
    source.stop(when + time + 0.015);
  }
  play(type, val) {
    if (!this.ctx || this.data.muted) return;
    const t = this.ctx.currentTime;
    if (this.limits[type] > t) return;
    this.limits[type] = t + (type === 'kill' ? 0.07 : 0.035);
    const v = (...args) => this.voice(...args);
    if (type === 'rush') {
      v(82, 39, 0.63, 0.24, 'sawtooth');
      v(470, 1, 0.6, 0.22, 'noise');
    }
    if (type === 'exposed') v(520, 970, 0.28, 0.12, 'triangle');
    if (type === 'interrupt') v(1140, 280, 0.38, 0.16, 'triangle');
    if (type === 'cast') {
      if (val === 'charge') {
        v(132, 28, 0.55, 0.44, 'sine');
        v(850, 1, 0.53, 0.24, 'noise');
      } else if (val === 'fire') {
        for (let i = 0; i < 5; i++) v(930 + i * 270, 1, 0.62, 0.18, 'noise', t + i * 0.18);
        v(128, 47, 1.2, 0.19, 'triangle');
      } else if (val === 'venom') {
        for (let i = 0; i < 5; i++) v(225 + i * 90, 99, 0.21, 0.11, 'sine', t + i * 0.067);
      } else if (val === 'gaze') {
        v(1140, 140, 0.95, 0.1, 'sawtooth');
        v(2070, 920, 0.89, 0.11, 'triangle');
      } else if (val === 'bite') {
        v(3300, 1, 0.18, 0.22, 'noise');
        v(177, 41, 0.26, 0.23, 'triangle');
      }
    }
    if (type === 'ready') [660, 990].forEach((f, i) => v(f, f, 0.21, 0.11, 'triangle', t + 0.08 * i));
    if (type === 'mastery') [494, 740, 988].forEach((f, i) => v(f, f, 0.28, 0.14, 'sine', t + 0.09 * i));
    if (type === 'ability') {
      v([90, 160, 240][val], [440, 70, 1200][val], 0.62, 0.24, 'triangle');
      for (let i = 0; i < 4; i++) v(330 + i * 110, 660 + i * 140, 0.19, 0.08, 'sine', t + 0.05 * i);
    }
    if (type === 'level')
      [440, 554, 659, 880, 1109].forEach((f, i) => v(f, f, 0.46, 0.18, 'triangle', t + i * 0.076));
    if (type === 'combo') v(330 * val, 440 * val, 0.17, 0.1, 'sine');
    if (type === 'pick' || type === 'block') v(392, 1175, 0.3, 0.2, 'triangle');
    if (type === 'hole') v(650, 55, 1, 0.13, 'sine');
    if (type === 'orbital') v(800, 40, 0.5, 0.26, 'triangle');
    if (type === 'chain') v(1470, 180, 0.15, 0.08, 'sawtooth');
    if (type === 'evolve') {
      [330, 494, 660, 988, 1320].forEach((f, i) => v(f, f, 0.49, 0.18, 'triangle', t + i * 0.085));
      v(80, 660, 0.6, 0.11, 'sine');
    }
    if (type === 'evoFire') {
      if (val === 0) {
        v(860, 330, 0.11, 0.14, 'triangle');
        v(1160, 450, 0.12, 0.08, 'sine', t + 0.04);
      }
      if (val === 1) {
        v(195, 58, 0.062, 0.17, 'square');
        v(2100, 1, 0.08, 0.08, 'noise');
      }
      if (val === 2) {
        v(3800, 1, 0.24, 0.13, 'noise');
        v(1250, 1880, 0.19, 0.09, 'sine');
      }
      if (val === 3) {
        v(1650, 160, 0.23, 0.15, 'sine');
        v(835, 70, 0.15, 0.095, 'triangle');
      }
      if (val === 4) {
        v(250, 46, 0.35, 0.29, 'triangle');
        v(900, 1, 0.38, 0.16, 'noise');
      }
    }
    if (type === 'meteor') {
      v(160, 28, 0.32, 0.27, 'sine');
      v(1180, 1, 0.27, 0.11, 'noise');
    }
    if (type === 'fire') {
      v([590, 290, 168, 1320, 185][val], 58, 0.115, 0.18, val === 3 ? 'sine' : 'triangle');
      v(2600, 1, val === 4 ? 0.31 : 0.11, 0.11, 'noise');
    }
    if (type === 'kill' || type === 'boom' || type === 'hurt') {
      const heavy = type !== 'kill' || val === 3;
      v(heavy ? 124 : 232, 26, heavy ? 0.45 : 0.16, 0.32, 'sine');
      v(heavy ? 1250 : 2000, 1, heavy ? 0.53 : 0.16, 0.19, 'noise');
    }
    if (type === 'gate' || type === 'reward' || type === 'buy' || type === 'end') {
      const notes =
        val === 'loss'
          ? [330, 247, 165, 110]
          : type === 'end'
            ? [392, 494, 587, 784, 988, 1175]
            : [523, 659, 784, 1046];
      notes.forEach((f, i) => v(f, f, 0.34, 0.15, 'triangle', t + i * 0.073));
    }
    if (type === 'elite') [660, 990, 1320].forEach((f, i) => v(f, f, 0.19, 0.12, 'triangle', t + 0.055 * i));
    if (type === 'phase') {
      v(90, 40, 0.75, 0.32, 'triangle');
      v(190, 750, 0.48, 0.1, 'sawtooth');
    }
    if (type === 'dash' || type === 'blink') v(210, 770, 0.27, 0.12, 'triangle');
    if (type === 'alarm' && val === 7) {
      v(1100, 480, 0.31, 0.14, 'sine');
      return;
    }
    if (type === 'alarm' || type === 'boss')
      for (let i = 0; i < 2; i++) v(330, 165, 0.32, 0.13, 'sawtooth', t + 0.28 * i);
    if (type === 'click') v(550, 950, 0.095, 0.13, 'triangle');
  }
  tick(active) {
    if (!this.ctx || this.data.muted || this.data.music === 0) return;
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now;
    while (this.next < now + 0.14) {
      const s = this.step++,
        i = s % 16,
        t = this.next;
      const base = [55, 43.65, 65.41, 49][Math.floor(s / 16) % 4];
      const v = (f, end, len, vol, shape) => this.voice(f, end, len, vol, shape, t, this.music);
      if (i % 4 === 0) v(148, 35, 0.3, 0.52, 'sine');
      if (i % 8 === 4) v(1560, 1, 0.21, 0.23, 'noise');
      if (i % 2) v(7100, 1, 0.063, 0.071, 'noise');
      if (i % 2 === 0 || i === 11) v(base, base, 0.26, 0.24, 'triangle');
      const note = base * [4, 6, 8, 12, 8, 6, 9, 8][Math.floor(i / 2)];
      if (i % 2 === 0) v(note, note, 0.42, 0.13, 'sine');
      if (active && [1, 6, 11, 14].includes(i)) v(note * 2, note * 2, 0.24, 0.064, 'triangle');
      this.next += active ? 0.122 : 0.15;
    }
  }
}
