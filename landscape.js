'use strict';
// A painted horizon, generated once per layout. World-space rails and palms scroll in front.
function landscape(w, h, center, horizon, seed = 8, theme = 0, outbreak = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const grad = (y, end, ...colors) => {
    let a = g.createLinearGradient(0, y, 0, end);
    colors.forEach((v, i) => a.addColorStop(i / (colors.length - 1), v));
    return a;
  };
  const rect = (x, y, b, d, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, b, d);
  };
  function shape(points, color) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function halo(x, y, r, color) {
    const a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, color);
    a.addColorStop(1, '#ff227700');
    rect(x - r, y - r, 2 * r, 2 * r, a);
  }
  g.scale(h, h);
  w /= h;
  center *= w;
  if (theme >= 10) {
    Worlds.paint(g, w, center, horizon, theme, random, { grad, rect, shape, halo });
    return c;
  }
  const palette = theme % 5;
  const cold = palette === 1 || theme === 4 || theme === 8;
  const seaLight = cold ? '#46eaff' : '#ff52bc';
  const skies = [
    ['#160d4c', '#472187', '#ab3396', '#ff6088', '#ffac63'],
    ['#0b144b', '#173897', '#326bce', '#42dbe3', '#a0fbee'],
    ['#260c43', '#84255e', '#ed424b', '#ff944e', '#ffdd75'],
    ['#100934', '#271162', '#6e23ab', '#d13dd9', '#ff82cc'],
    ['#040923', '#0d194e', '#302685', '#5451b1', '#9889ff'],
  ];
  const lateSkies = [
    ['#180935', '#531c7e', '#dc4b9d', '#ff9381', '#ffe896'],
    ['#06132b', '#174480', '#2396be', '#79efe9', '#ecffff'],
    ['#380c32', '#97312e', '#ff7e42', '#ffc65b', '#fff5a2'],
    ['#030621', '#080d38', '#142581', '#4550a7', '#c86adb'],
    ['#160826', '#39133d', '#9e1b54', '#ff344e', '#ffb04e'],
  ];
  rect(0, 0, w, 1, grad(0, horizon + 0.07, ...(theme >= 5 ? lateSkies[theme - 5] : skies[palette])));
  halo(
    center,
    horizon - 0.05,
    0.58,
    ['#ff5d43df', '#1fa3ff77', '#ffc42399', '#b53cff88', '#6a7fff77'][palette],
  );
  for (let i = 0; i < 580; i++) {
    let x = random() * w,
      y = random() * horizon,
      r = random() ** 5 * 0.0016 + 0.0004;
    g.globalAlpha = random() * 0.85;
    rect(x, y, r, r, '#ffffff');
    if (r > 0.00195) {
      rect(x - r * 1.6, y + r * 0.35, r * 4, r * 0.3, 'white');
      rect(x + r * 0.35, y - r * 1.6, r * 0.3, 4 * r, 'white');
    }
  }
  g.globalAlpha = 1;
  if ([1, 6, 8].includes(theme)) {
    // Layered curtains of light behind the skyline.
    for (let i = 0; i < 3; i++) {
      const glow = grad(0.015, horizon, '#51ffff00', '#36ffe137', '#71fffa08');
      for (let x = 0; x < w; x += 0.003) {
        const y = 0.1 + 0.049 * Math.sin(x * 6 + i * 0.8) + 0.02 * Math.sin(x * 14 + i) + i * 0.018;
        rect(x, 0, 0.0031, y + 0.012 * random(), glow);
      }
    }
  }
  const sunY = horizon - 0.063,
    sunR = theme === 8 ? 0.082 : 0.132;
  const ringed = !outbreak && (theme === 2 || theme === 4 || theme === 7);
  function orbit(front) {
    for (const [size, width, color] of [
      [0.27, 0.004, '#ffffffaa'],
      [0.25, 0.017, '#fff2c885'],
      [0.23, 0.003, '#fff'],
    ]) {
      g.beginPath();
      g.ellipse(
        center,
        sunY,
        size,
        size * 0.2,
        theme === 7 ? 0.23 : -0.23,
        front ? 0 : Math.PI,
        front ? Math.PI : Math.PI * 2,
      );
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
  }
  if (ringed) orbit(false);
  if (theme === 5 || theme === 8 || theme === 6) {
    const x = center + (theme === 6 ? -0.215 : 0.21);
    halo(x, sunY - 0.06, 0.083, '#ccabffcc');
    g.beginPath();
    g.arc(x, sunY - 0.06, 0.042, 0, Math.PI * 2);
    g.fillStyle = grad(sunY - 0.102, sunY - 0.018, '#fcfcff', '#8875d9');
    g.fill();
  }
  halo(center, sunY, 0.234, cold && theme !== 9 ? '#51ebff85' : '#ffbc4abf');
  g.save();
  g.beginPath();
  g.arc(center, sunY, sunR, 0, Math.PI * 2);
  g.clip();
  const sun =
    palette === 4 || palette === 1
      ? grad(sunY - sunR, sunY + sunR, '#edffff', '#96faff', '#59bbff', '#ad84ff')
      : grad(sunY - sunR, sunY + sunR, '#fffac2', '#ffdd68', '#ff9254', '#ff3485', '#fe3292');
  if (outbreak) {
    const moon = grad(
      sunY - sunR,
      sunY + sunR,
      '#fffae5',
      cold ? '#99f7ff' : '#ffce87',
      cold ? '#3979f1' : '#ff4967',
    );
    rect(center - sunR, sunY - sunR, 2 * sunR, 2 * sunR, moon);
    for (let i = 0; i < 38; i++) {
      g.beginPath();
      g.arc(
        center + (random() * 2 - 1) * sunR,
        sunY + (random() * 2 - 1) * sunR,
        sunR * (0.03 + 0.132 * random()),
        0,
        Math.PI * 2,
      );
      g.fillStyle = '#91346216';
      g.fill();
    }
  } else if (theme === 9) {
    rect(center - sunR, sunY - sunR, sunR * 2, sunR * 2, '#ffec92');
    g.beginPath();
    g.arc(center, sunY, sunR * 0.95, 0, Math.PI * 2);
    g.fillStyle = grad(sunY - sunR, sunY + sunR, '#110925', '#460b3d');
    g.fill();
  } else if (ringed || theme === 8) {
    rect(center - sunR, sunY - sunR, sunR * 2, sunR * 2, sun);
    for (let i = 0; i < 18; i++)
      rect(center - sunR, sunY - sunR + random() * sunR * 2, 0.28, 0.009 * random(), '#fff7dd36');
  } else {
    rect(center - sunR, sunY - sunR, sunR * 2, sunR * 0.84, sun);
    for (let j = 0; j < 10; j++)
      rect(center - sunR, sunY - sunR * 0.14 + j * 0.016, 2 * sunR, 0.0138 - j * 0.0011, sun);
  }
  g.restore();
  if (ringed) orbit(true);
  for (let i = 0; i < 52; i++) {
    const x = random() * w,
      y = 0.04 + random() * 0.21,
      l = 0.025 + random() * 0.19;
    if (Math.abs(x - center) < 0.17) continue;
    shape(
      [
        [x - l, y],
        [x, y - 0.003],
        [x + 0.024, y - 0.009],
        [x + 0.07, y - 0.002],
        [x + l, y],
      ],
      random() > 0.5 ? '#ff8b9829' : '#8c378235',
    );
  }
  for (let k = 0; k < 3; k++) {
    let x = -0.16,
      y = horizon;
    while (x < w) {
      const X = x + 0.03 + random() * 0.1,
        Y =
          horizon + 0.034 + k * 0.028 - (random() * 0.125 + 0.038) * Math.min(1, Math.abs(X - center) * 3.1);
      const base = horizon + 0.11;
      shape(
        [
          [x, base],
          [x, y],
          [X, Y],
          [X, base],
        ],
        (cold ? ['#315499', '#30367e', '#191e53'] : ['#ab468c', '#663179', '#382367'])[k],
      );
      shape(
        [
          [x, y],
          [X, Y],
          [X - 0.05, base],
        ],
        ['#ff809224', '#a63c9438', '#6c36954a'][k],
      );
      x = X;
      y = Y;
    }
  }
  const sea = horizon + 0.088;
  if (outbreak) {
    // Clusters of spires, backlit battlements and bats around the moon.
    const tower = (x, y, r, col) => {
      rect(x - r, y, r * 2, sea - y, col);
      rect(x + r * 0.36, y, r * 0.64, sea - y, '#0b102b66');
      shape(
        [
          [x - r * 1.35, y],
          [x, y - r * 3.58],
          [x + r * 1.35, y],
        ],
        col,
      );
      rect(x - 0.0009, y - r * 4.12, 0.0018, r, col);
      rect(x - r * 1.08, y + r * 0.48, r * 2.16, 0.003, col);
      for (let j = y + 0.01; j < sea; j += 0.029)
        for (const s of [-1, 1])
          if (random() > 0.31)
            rect(x + s * r * 0.47 - 0.0018, j, 0.0036, 0.011, random() > 0.45 ? '#ffb455' : '#ff605d');
    };
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = center + s * (0.31 + 0.42 * j + random() * 0.09),
          y = horizon - 0.09 - random() * 0.05;
        const dark = cold ? '#141c48' : '#241342';
        for (let i = -2; i <= 2; i++)
          tower(x + 0.043 * i, y + Math.abs(i) * 0.032 + random() * 0.032, 0.017 + random() * 0.016, dark);
        rect(x - 0.124, y + 0.067, 0.248, sea - y - 0.067, dark);
        for (let i = -7; i <= 7; i++) rect(x + i * 0.016, y + 0.059, 0.008, 0.01, dark);
        for (let i = -2; i <= 2; i++) tower(x + 0.059 * i, y + 0.106 + random() * 0.026, 0.014, '#100d31');
      }
      for (let i = 0; i < 10; i++) {
        const x = center + s * (0.088 + random() * 0.242),
          y = 0.051 + random() * 0.138,
          r = 0.005 + random() * 0.013;
        shape(
          [
            [-1, -0.38],
            [-0.35, -0.28],
            [0, 0.09],
            [0.43, -0.4],
            [1, -0.51],
            [0.46, -0.04],
            [0.18, 0.08],
            [0, 0.44],
            [-0.27, 0.063],
            [-0.63, 0.02],
          ].map(([u, v]) => [x + u * r, y + v * r]),
          '#170d32',
        );
      }
    }
  }
  for (let layer = 0; layer < (outbreak || theme === 6 ? 0 : theme === 7 ? 1 : 3); layer++) {
    let x = 0;
    while (x < w) {
      const bw = 0.008 + random() * 0.033,
        ht = (0.045 + random() ** 3 * 0.23) * Math.min(1, 0.17 + Math.abs(x - center) * 1.95);
      const y = sea - ht * (0.8 + layer * 0.13);
      let color = (cold ? ['#314791', '#192761', '#111743'] : ['#703485', '#412371', '#211854'])[layer],
        light = random() > 0.62 ? '#49edff' : '#ff56be';
      rect(x, y, bw, sea - y, color);
      rect(x, y, bw, 0.0016, light);
      if (random() > 0.6) {
        rect(x + bw * 0.24, y - 0.012, bw * 0.55, 0.014, color);
        rect(x + bw * 0.52, y - 0.036, 0.001, 0.025, color);
        rect(x + bw * 0.515, y - 0.036, 0.0024, 0.0024, '#ff4a99');
      }
      rect(x + bw * 0.86, y, bw * 0.14, sea - y, '#0e144655');
      if (random() > 0.65) rect(x + bw * 0.12, y + 0.004, 0.0016, ht * 0.55, light);
      else
        for (let j = y + 0.005; j < sea; j += 0.006) {
          if (random() > 0.42)
            rect(x + 0.002, j, bw * (0.2 + random() * 0.55), 0.0017, random() > 0.48 ? light : '#9151cd');
        }
      x += bw + random() * 0.022;
    }
  }
  rect(
    0,
    sea,
    w,
    1,
    grad(sea, 0.84, cold ? '#2268ab' : '#8439a3', cold ? '#182f74' : '#351c75', '#111539', '#090b23'),
  );
  for (let i = 0; i < 1900; i++) {
    const x = random() * w,
      y = sea + random() ** 2 * 0.64;
    rect(x, y, random() * 0.075, 0.0005 + random() * 0.002, random() > 0.63 ? seaLight + '40' : '#8267ff35');
  }
  return c;
}
function roadTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  const rect = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  function glow(x, width, color) {
    const a = g.createLinearGradient(x - width, 0, x + width, 0);
    a.addColorStop(0, color + '00');
    a.addColorStop(0.5, color + '68');
    a.addColorStop(1, color + '00');
    rect(x - width, 0, width * 2, 1024, a);
  }
  rect(0, 0, 1024, 1024, '#191943');
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      rect(i * 128, j * 128, 126, 126, (i + j) % 2 ? '#242457' : '#222255');
      rect(i * 128, j * 128, 126, 1.8, '#3a3673');
      rect(i * 128, j * 128, 1.5, 126, '#3c3972');
    }
    for (const x of [342, 682]) {
      rect(x - 1, i * 128, 2, 128, '#555197');
      rect(x - 3, i * 128 + 36, 6, 54, '#978cff');
    }
    for (const x of [42, 976]) {
      rect(x, i * 128, 6, 54, '#ff5aca');
      rect(x + 1, i * 128, 4, 50, '#ffe7ff');
    }
  }
  for (let x of [16, 1008]) {
    glow(x, 130, '#db1aab');
    rect(x - 5, 0, 10, 1024, '#ff5ad4');
    rect(x - 2, 0, 4, 1024, '#ffc6fa');
  }
  glow(512, 350, '#743996');
  for (let i = 0; i < 9500; i++)
    rect(Math.random() * 1024, Math.random() * 1024, Math.random() * 8, 1, '#cac9ff0a');
  return c;
}
