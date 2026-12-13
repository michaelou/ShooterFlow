'use strict';
// Bake faceted armor and its rim lighting into one mesh per animated body part.
class Model {
  constructor() {
    this.pos = [];
    this.colors = [];
  }
  triangle(a, b, c, color, shade = 1) {
    this.pos.push(...a, ...b, ...c);
    const col = new THREE.Color(color).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) this.colors.push(col.r, col.g, col.b);
  }
  quad(a, b, c, d, col, shade) {
    this.triangle(a, b, c, col, shade);
    this.triangle(c, d, a, col, shade);
  }
  box(x, y, z, w, h, d, color, bevel = 0.035) {
    const r = Math.min(bevel, w * 0.27, h * 0.27, d * 0.27),
      a = w / 2,
      b = h / 2,
      c = d / 2;
    const ring = (Y, t) => {
      const u = a - t,
        v = c - t,
        k = Math.max(0.0001, r - t * 0.65);
      return [
        [-u + k, v],
        [u - k, v],
        [u, v - k],
        [u, -v + k],
        [u - k, -v],
        [-u + k, -v],
        [-u, -v + k],
        [-u, v - k],
      ].map(([X, Z]) => [x + X, y + Y, z + Z]);
    };
    const loops = [ring(-b, r * 0.65), ring(-b + r, 0), ring(b - r, 0), ring(b, r * 0.65)];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++) {
        const n = (i + 1) % 8,
          l = loops[j],
          m = loops[j + 1];
        this.quad(
          l[i],
          l[n],
          m[n],
          m[i],
          color,
          [0.49, 1, 1.52][j] * [0.94, 0.77, 0.53, 0.73, 0.86, 1, 1.13, 1.25][i],
        );
      }
    for (let i = 1; i < 7; i++) {
      this.triangle(loops[3][0], loops[3][i], loops[3][i + 1], color, 1.65);
      this.triangle(loops[0][0], loops[0][i + 1], loops[0][i], color, 0.4);
    }
    return this;
  }
  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    return geo;
  }
}
function fighter(type, variant = 0) {
  const hero = type === -1 && variant ? Flow.captains[variant - 1] : null;
  const ally = type === -1,
    boss = type === 3;
  const dark = '#101337',
    joint = '#25244d',
    base = ally
      ? hero?.base || '#1372ff'
      : boss
        ? ['#ab32ef', '#f77919', '#c51946', '#2379cf', '#3a255d'][variant]
        : ['#f32b58', '#ff7335', '#a12540', null, '#1392c5', '#71ba28', '#ffc02f', '#ff42bf', '#98ce24'][
            type
          ],
    mid = ally
      ? hero?.trim || '#1737bb'
      : boss
        ? ['#5821b3', '#52303c', '#461743', '#244888', '#19142c'][variant]
        : type >= 4
          ? '#302653'
          : '#7a1945',
    lit = ally
      ? hero?.color || '#35deff'
      : boss
        ? Flow.bosses[variant].color
        : type >= 4
          ? Flow.enemies[type].color
          : '#ffb040',
    white = ally || type >= 4 ? '#eaffff' : '#fff79e';
  const m = new Model(),
    leg = new Model();
  m.box(0, 0.68, 0, 0.62, 0.34, 0.46, dark, 0.08)
    .box(0, 1.02, 0, 0.8, 0.58, 0.54, mid, 0.1)
    .box(0, 1.12, -0.16, 0.85, 0.29, 0.34, base, 0.065)
    .box(0, 1.04, -0.35, 0.24, 0.1, 0.04, lit)
    .box(0, 1.32, 0, 0.51, 0.22, 0.46, dark)
    .box(0, 1.64, 0, 1.01, 0.8, 0.86, base, 0.21)
    .box(0, 1.57, -0.18, 0.99, 0.47, 0.65, dark, 0.125)
    .box(0, 1.59, -0.442, 0.8, 0.18, 0.16, lit, 0.055)
    .box(0, 1.6, -0.53, 0.61, 0.068, 0.025, white)
    .box(0, 1.33, -0.36, 0.53, 0.16, 0.22, mid)
    .box(0, 1.54, 0.404, 0.78, 0.17, 0.074, mid)
    .box(0, 1.57, 0.448, 0.5, 0.067, 0.038, lit)
    .box(0, 1.05, 0.321, 0.61, 0.59, 0.28, dark, 0.084)
    .box(0, 1.06, 0.394, 0.508, 0.476, 0.22, base, 0.06)
    .box(0, 1.1, 0.512, 0.35, 0.245, 0.04, mid);
  for (const s of [-1, 1]) {
    m.box(0.482 * s, 1.57, 0, 0.15, 0.37, 0.31, mid, 0.06)
      .box(0.548 * s, 1.59, -0.02, 0.051, 0.23, 0.17, lit)
      .box(s * 0.48, 1.06, 0, 0.33, 0.365, 0.54, base, 0.083)
      .box(s * 0.47, 0.88, -0.17, 0.28, 0.29, 0.53, dark, 0.056)
      .box(s * 0.49, 0.9, -0.35, 0.27, 0.25, 0.32, mid)
      .box(s * 0.22, 0.68, 0.233, 0.165, 0.178, 0.13, joint);
    if (ally) m.box(0.132 * s, 2.035, 0, 0.075, 0.022, 0.49, lit);
    if (boss || type === 2)
      m.box(s * 0.61, 1.3, 0, 0.38, 0.55, 0.63, mid, 0.07).box(s * 0.6, 1.34, -0.324, 0.16, 0.35, 0.08, lit);
  }
  for (let i = 0; i < 2; i++) m.box(0, 1.04 + 0.117 * i, 0.541, 0.256, 0.052, 0.026, lit);
  if (ally)
    m.box(0.478, 1.05, -0.65, 0.23, 0.28, 0.82, joint)
      .box(0.48, 1.08, -1.02, 0.158, 0.17, 0.35, dark)
      .box(0.478, 1.2, -0.61, 0.12, 0.07, 0.5, lit);
  if (hero) {
    for (const s of [-1, 1]) {
      if (variant === 1) {
        // Heavy pauldrons, raised helmet ridge and shield pack.
        m.box(s * 0.58, 1.26, 0, 0.42, 0.49, 0.62, base, 0.09)
          .box(s * 0.6, 1.31, 0, 0.46, 0.085, 0.64, white)
          .box(s * 0.485, 1.84, 0, 0.14, 0.53, 0.45, mid)
          .box(s * 0.49, 1.91, 0.02, 0.15, 0.08, 0.46, lit)
          .box(s * 0.3, 1.2, 0.46, 0.1, 0.64, 0.18, white);
      } else if (variant === 2) {
        // Twin exhaust stacks and a swept crest.
        m.box(s * 0.42, 1.25, 0.36, 0.25, 0.72, 0.24, mid)
          .box(s * 0.42, 1.61, 0.36, 0.21, 0.08, 0.23, lit)
          .box(s * 0.42, 0.86, 0.36, 0.18, 0.13, 0.22, lit)
          .box(s * 0.54, 1.65, 0.05, 0.12, 0.19, 0.65, lit);
      } else {
        // Forked antennae and ringed capacitors.
        m.box(s * 0.43, 2.1, 0.09, 0.16, 0.53, 0.26, mid)
          .box(s * 0.43, 2.3, 0.09, 0.17, 0.14, 0.27, lit)
          .box(s * 0.64, 1.28, 0.04, 0.21, 0.54, 0.42, base);
        for (let i = 0; i < 3; i++) m.box(s * 0.64, 1.17 + 0.115 * i, 0.04, 0.24, 0.048, 0.44, lit);
      }
    }
    if (variant === 1) m.box(0, 2, 0.02, 0.26, 0.18, 0.8, white);
    if (variant === 2)
      for (let i = 0; i < 4; i++)
        m.box(0, 2.04, 0.2 * i - 0.28, 0.21, 0.22 + 0.095 * i, 0.21, i % 2 ? lit : base);
    m.box(0, 1.14, 0.55, 0.3, 0.3, 0.05, mid).box(0, 1.14, 0.59, 0.19, 0.19, 0.05, lit);
  }
  if (type === 1) m.box(0, 2.1, 0, 0.13, 0.27, 0.68, '#ffe071');
  if (type === 2)
    m.box(0, 1.03, -0.36, 1.08, 0.67, 0.25, dark, 0.1).box(0, 1.03, -0.5, 0.74, 0.15, 0.07, lit);
  if (type === 4)
    m.box(0, 1.08, -0.52, 1.25, 1.31, 0.16, mid, 0.13)
      .box(0, 1.1, -0.62, 1.1, 1.19, 0.08, base)
      .box(0, 1.12, -0.68, 0.74, 0.14, 0.08, lit)
      .box(0, 1.12, -0.68, 0.14, 0.74, 0.08, lit);
  if (type === 6) m.box(0, 2.19, 0, 0.2, 0.4, 0.32, lit);
  for (const s of [-1, 1]) {
    if (type === 5 || type === 8)
      m.box(s * 0.3, 2.12, 0, 0.09, 0.38, 0.1, mid).box(s * 0.3, 2.32, 0, 0.2, 0.2, 0.2, lit);
    if (type === 6)
      m.box(0.35 * s, 2.07, 0, 0.16, 0.28, 0.32, lit).box(0.74 * s, 1.24, 0, 0.26, 0.68, 0.35, base);
    if (!boss) continue;
    if (variant === 0) {
      m.box(0.45 * s, 2, 0, 0.18, 0.52, 0.33, lit)
        .box(0.82 * s, 1.08, -0.29, 0.21, 0.23, 0.62, dark)
        .box(0.76 * s, 1.74, 0.23, 0.22, 0.85, 0.39, mid)
        .box(0.76 * s, 1.94, 0.01, 0.095, 0.35, 0.08, lit);
    } else if (variant === 1) {
      m.box(0.84 * s, 1.19, -0.29, 0.64, 1.31, 0.6, dark, 0.12).box(
        0.84 * s,
        1.19,
        -0.64,
        0.57,
        1.18,
        0.16,
        base,
        0.06,
      );
      for (let j = 0; j < 3; j++) m.box(0.84 * s, 0.9 + j * 0.27, -0.73, 0.4, 0.085, 0.04, lit);
      m.box(0.31 * s, 2.06, 0, 0.42, 0.18, 0.54, mid);
    } else if (variant === 2) {
      for (let j = 0; j < 4; j++)
        m.box(
          (0.48 + j * 0.12) * s,
          1.75 + j * 0.17,
          0.08,
          0.32 - j * 0.045,
          0.32,
          0.28,
          j === 3 ? lit : mid,
        );
      m.box(0.91 * s, 0.9, -0.15, 0.42, 0.92, 0.6, base).box(0.91 * s, 0.53, -0.17, 0.52, 0.32, 0.69, lit);
    } else if (variant === 3) {
      for (let j = 0; j < 4; j++)
        m.box((0.74 + j * 0.28) * s, 1.5 + j * 0.23, 0.26, 0.35, 0.95 - j * 0.14, 0.25, j % 2 ? lit : base);
      m.box(0.86 * s, 1, -0.22, 0.39, 1, 0.46, mid).box(0.86 * s, 0.48, -0.22, 0.31, 0.3, 0.36, lit);
    } else {
      m.box(0.42 * s, 2.16, 0, 0.2, 0.58, 0.35, lit).box(0.21 * s, 2.05, 0, 0.18, 0.38, 0.31, base);
      m.box(0.84 * s, 1.38, 0, 0.56, 0.67, 0.75, mid).box(0.84 * s, 1.41, -0.38, 0.42, 0.13, 0.04, lit);
    }
  }
  leg
    .box(0, -0.235, 0, 0.253, 0.46, 0.28, joint)
    .box(0, -0.362, 0, 0.284, 0.215, 0.33, base)
    .box(0, -0.52, -0.082, 0.34, 0.26, 0.484, dark, 0.056)
    .box(0, -0.493, 0.158, 0.22, 0.075, 0.028, lit);
  return [m.geometry(), leg.geometry()];
}
function droneModel() {
  const m = new Model();
  m.box(0, 0, 0, 1.2, 0.62, 0.78, '#b52f9b', 0.15)
    .box(0, 0, 0.35, 0.95, 0.48, 0.27, '#30124e', 0.1)
    .box(0, 0, 0.5, 0.49, 0.21, 0.09, '#ffb4f2');
  for (const s of [-1, 1]) {
    m.box(s * 0.69, 0.03, 0, 0.55, 0.18, 0.27, '#47276e')
      .box(s * 0.94, 0, 0, 0.36, 0.52, 0.5, '#fc50aa')
      .box(s * 0.94, -0.29, 0, 0.26, 0.1, 0.35, '#ffc6ef');
  }
  return m.geometry();
}
function canModel() {
  const m = new Model();
  for (let i = 0; i < 12; i++) {
    const v = (j, y, r) => [Math.cos((j * Math.PI) / 6) * r, y, Math.sin((j * Math.PI) / 6) * r];
    for (const [a, b, r, col] of [
      [0, 1.55, 0.62, '#fb841c'],
      [0, 0.13, 0.67, '#342355'],
      [1.42, 1.57, 0.67, '#342355'],
      [0.25, 0.33, 0.64, '#ffe85c'],
      [1.23, 1.31, 0.64, '#ffe85c'],
      [0.42, 1.13, 0.636, '#6a2b48'],
    ]) {
      m.quad(v(i, a, r), v(i, b, r), v(i + 1, b, r), v(i + 1, a, r), col, 0.86 + 0.28 * Math.cos(i * 0.52));
    }
    m.triangle([0, 1.57, 0], v(i, 1.57, 0.665), v(i + 1, 1.57, 0.665), '#ffbd50');
  }
  return m.geometry();
}
function palmModel() {
  const m = new Model();
  for (let i = 0; i < 13; i++)
    m.box(Math.sin(i * 0.18) * 0.58, i * 0.47, 0, 0.42 - i * 0.014, 0.54, 0.37, '#251346', 0.07);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 2.2 + (i % 4) * 0.34;
    const point = (t, b = 0) => [
      0.48 + Math.cos(a) * t * r + Math.sin(a) * b,
      5.55 + Math.sin(t * 2.9) * (1 + (i % 3) * 0.35) - ((i % 5) * 0.68 - 1) * t * t - 0.66 * Math.abs(b),
      Math.sin(a) * t * r - Math.cos(a) * b,
    ];
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      for (let s of [-1, 1]) {
        m.triangle(
          point(t),
          point(t + 0.1),
          point(t + 0.108, s * 0.46 * Math.sin(t * 2.82 + 0.24)),
          '#19113b',
        );
        m.triangle(point(t), point(t + 0.1), point(t + 0.055, s * 0.22), s === 1 ? '#471863' : '#221347');
      }
    }
  }
  return m.geometry();
}
