'use strict';
// Each skyline is painted once into the scene backdrop and reused for the briefing.
const Worlds = (() => {
  // Zenith, haze, horizon, rail light, road tint
  const palettes = [
    ['#050e3a', '#276ab2', '#adfff5', '#41ffff', '#b1eeff'],
    ['#0c1242', '#057d96', '#97ffcc', '#48ffc2', '#96fff1'],
    ['#192970', '#909fe1', '#fffaff', '#d4eaff', '#cfdeff'],
    ['#210c5f', '#664acb', '#ffb9ec', '#c88aff', '#e9cfff'],
    ['#070b26', '#145b99', '#84efff', '#86faff', '#9cdcfe'],
    ['#310e44', '#b53a37', '#ffbe47', '#ff9d33', '#ffbb94'],
    ['#200928', '#741249', '#ff6974', '#ff487a', '#ff98bd'],
    ['#2b103b', '#c93429', '#ffed92', '#ffcc3b', '#ffd082'],
    ['#0b102c', '#742f47', '#ff883c', '#ff694f', '#f3abaf'],
    ['#270523', '#a41222', '#ff592d', '#ff4c29', '#ff9295'],
    ['#040925', '#293889', '#389bdc', '#6af6ff', '#b3dcff'],
    ['#0b0826', '#593787', '#dc78cb', '#fc93ef', '#ffc6ff'],
    ['#030f2d', '#074465', '#1fb3ac', '#61ffd1', '#91fff6'],
    ['#04051c', '#322874', '#8873ff', '#9864ff', '#cdbbff'],
    ['#06041e', '#411449', '#d73485', '#ff5ba7', '#ffb6e2'],
  ];
  function palette(theme) {
    return palettes[theme - 10];
  }
  function paint(g, w, c, h, theme, random, { grad, rect, shape, halo }) {
    const [sky, haze, light, accent] = palette(theme);
    const night = theme >= 20,
      ice = theme < 15,
      n = theme % 5,
      sea = h + 0.086;
    const disc = (x, y, r, col) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = col;
      g.fill();
    };
    rect(0, 0, w, 1, grad(0, sea, sky, haze, light));
    if (night) {
      rect(0, sea, w, 1, grad(sea, 0.92, light, haze, sky, sky));
      for (let j = 0; j < 90; j++) {
        const x = random() * w,
          y = h - 0.12 + Math.sin((x - c) * 3 + n) * 0.094 + random() * 0.08;
        halo(x, y, 0.04 + random() * 0.12, j % 3 ? accent + '17' : '#d18dff28');
      }
    }
    for (let i = 0; i < (night ? 1800 : 520); i++) {
      const x = random() * w,
        y = random() * (night ? 1 : h),
        r = 0.0004 + 0.0011 * random() ** 6;
      rect(x, y, r, r, '#ffffffaa');
      if (i % 30 === 0) {
        halo(x, y, 0.012, light + 'bb');
        rect(x - 0.004, y, 0.009, 0.0008, '#ffffffe0');
        rect(x, y - 0.006, 0.0008, 0.013, '#ffffffcc');
      }
    }
    if (ice) {
      // Aurora ribbons with pleated, fading edges.
      for (let i = 0; i < 3; i++) {
        const a = i === 1 ? '#79f8ff' : n === 3 ? '#fb88ff' : '#55ffb9';
        const shade = grad(0, h * 0.74, a + '00', a + '52', a + '00');
        for (let x = 0; x < w; x += 0.002) {
          const y = 0.088 + 0.043 * Math.sin(5 * x + i + n) + 0.02 * Math.sin(x * 11 - i) + i * 0.014;
          rect(x, 0, 0.0021, y + 0.018 * random(), shade);
          rect(x, y, 0.0021, random() * 0.004, a + '60');
        }
      }
    }
    const sunY = h - 0.078;
    function planet(x, y, r, tilt, ringed, dark = false) {
      const orbit = (front) => {
        for (const [k, thick, colour] of [
          [1.63, 0.085, accent + 'ad'],
          [1.79, 0.018, '#fff6df'],
          [1.52, 0.014, '#eeeeff'],
          [1.96, 0.008, light],
        ]) {
          g.beginPath();
          g.ellipse(x, y, r * k, r * k * 0.19, tilt, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI);
          g.strokeStyle = colour;
          g.lineWidth = r * thick;
          g.stroke();
        }
      };
      halo(x, y, r * 1.72, dark ? '#ff8b38' : light);
      if (ringed) orbit(false);
      disc(x, y, r * 1.025, dark ? '#fff5b4' : '#c6fbff');
      g.save();
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.clip();
      const p = g.createRadialGradient(x + r * 0.36, y + r * 0.45, 0.01 * r, x, y, r);
      p.addColorStop(0, sky);
      p.addColorStop(0.7, haze);
      p.addColorStop(1, light);
      disc(x, y, r, dark ? '#09051c' : p);
      if (!dark) {
        g.translate(x, y);
        g.rotate(tilt);
        for (let j = 0; j < 38; j++)
          rect(-r, random() * 2 * r - r, 2 * r, r * random() * 0.09, j % 3 ? '#fff6cd18' : '#22074618');
      }
      g.restore();
      if (ringed) orbit(true);
    }
    if (night) {
      const r = [0.12, 0.093, 0.132, 0.102, 0.136][n],
        x = c + [0, -0.076, 0.042, 0, 0][n];
      if (n === 1 || n === 2) planet(c + (n === 1 ? 0.108 : -0.176), sunY - 0.043, 0.055, 0.17, false);
      planet(x, sunY + 0.02, r, n % 2 ? 0.28 : -0.24, n !== 1, n >= 3);
      if (n === 4) {
        for (let i = 0; i < 120; i++) {
          const a = random() * Math.PI * 2,
            s = r * (1.04 + random() ** 2 * 0.65);
          g.beginPath();
          g.arc(x, sunY + 0.02, s, a, a + random() * 0.44);
          g.strokeStyle = i % 3 ? '#ff97406e' : '#ffeba589';
          g.lineWidth = 0.0004 + random() * 0.0018;
          g.stroke();
        }
      }
      for (let j = 0; j < 92; j++) {
        const x = random() * w,
          y = random() * 0.89,
          r = 0.004 + random() ** 4 * 0.027;
        if (Math.abs(x - c) < 0.22) continue;
        shape(
          [
            [x - r, y],
            [x - r * 0.6, y - r * 0.61],
            [x + r * 0.25, y - r],
            [x + r, y],
            [x + r * 0.25, y + r],
          ],
          '#171039',
        );
        shape(
          [
            [x - r, y],
            [x + r * 0.25, y - r],
            [x + r * 0.44, y - r * 0.21],
          ],
          haze,
        );
        shape(
          [
            [x - r, y],
            [x - r * 0.6, y - r * 0.61],
            [x + r * 0.25, y - r],
          ],
          accent + 'aa',
        );
      }
      return;
    }
    const r = ice ? 0.068 + n * 0.007 : 0.109;
    halo(c, sunY, r * 2.6, ice ? '#b9ffffb9' : '#ff944aff');
    disc(c, sunY, r, grad(sunY - r, sunY + r, '#fffae5', ice ? '#99efff' : '#ffbd42', light));
    if (theme === 19) disc(c + 0.002, sunY, r * 0.94, grad(0, h, '#12062a', '#700f31'));
    const mountains = ice ? ['#4872ac', '#2c4e88', '#14295a'] : ['#ae4053', '#702144', '#371436'];
    for (let layer = 0; layer < 3; layer++) {
      const col = mountains[layer];
      for (let x = -0.09; x < w + 0.33; ) {
        const radius = 0.1 + random() * 0.16;
        const height = (0.12 + random() * 0.17 - layer * 0.036) * Math.min(1, 0.18 + Math.abs(x - c) * 2.65);
        const y = sea - height,
          neck = ice ? 0 : radius * 0.15;
        shape(
          [
            [x - radius, sea],
            [x - neck, y],
            [x + neck, y],
            [x + radius, sea],
          ],
          col,
        );
        shape(
          [
            [x, y],
            [x + neck, y],
            [x + radius, sea],
            [x + radius * 0.24, sea],
          ],
          '#080d374a',
        );
        if (ice) {
          shape(
            [
              [x, y],
              [x + radius * 0.33, y + height * 0.33],
              [x + radius * 0.14, y + height * 0.24],
              [x + radius * 0.04, y + height * 0.39],
              [x - radius * 0.14, y + height * 0.19],
              [x - radius * 0.34, y + height * 0.34],
            ],
            layer === 2 ? '#91bdf1' : '#deffff',
          );
          shape(
            [
              [x, y],
              [x + radius * 0.04, y + height * 0.39],
              [x + radius * 0.14, y + height * 0.24],
              [x + radius * 0.33, y + height * 0.33],
            ],
            '#729bd0',
          );
        } else {
          halo(x, y, neck * 3, '#ff5028dd');
          rect(x - neck, y, neck * 2, 0.004, '#ffdb68');
          for (const s of [-1, 1]) {
            let u = x,
              v = y;
            for (let j = 1; j <= 7; j++) {
              const a = x + s * radius * (j / 7) * (0.3 + random() * 0.28),
                b = y + (height * j) / 7;
              shape(
                [
                  [u - 0.0016, v],
                  [u + 0.0016, v],
                  [a + 0.002, b],
                  [a - 0.002, b],
                ],
                j % 2 ? '#ff7532' : '#ff491d',
              );
              u = a;
              v = b;
            }
          }
          for (let j = 0; j < 35; j++)
            rect(x + (random() - 0.5) * neck * 3, y - random() ** 3 * 0.068, 0.002, 0.003, '#ffda67');
        }
        x += radius * (0.75 + random() * 0.46);
      }
    }
    rect(0, sea, w, 1, grad(sea, 0.96, ice ? '#5eaacf' : '#ff5925', ice ? '#18366d' : '#7d1637', sky));
    for (let j = 0; j < 1150; j++) {
      const x = random() * w,
        y = sea + random() ** 2 * 0.66;
      rect(x, y, 0.005 + random() * 0.075, 0.001 + random() * 0.002, j % 3 ? accent + '58' : '#ffeeb450');
    }
    for (let j = 0; j < 135; j++) {
      const x = random() * w,
        y = sea + random() * 0.66,
        s = 0.01 + (y - sea) * random() * 0.4;
      shape(
        [
          [x - s, y],
          [x, y - s * 0.12],
          [x + s, y],
          [x + s * 0.52, y + s * 0.12],
          [x - s * 0.82, y + s * 0.1],
        ],
        ice ? '#90dfff99' : '#300d29dc',
      );
    }
  }

  // Bake each roadside silhouette once. The meshes are shared across stages and skins.
  function prop(kind) {
    const m = new Model();
    function taper(x, y, z, r, top, height, color, sides = 6, lean = 0) {
      const point = (i, upper) => {
        const angle = (i * Math.PI * 2) / sides;
        return [
          x + upper * lean + (upper ? top : r) * Math.cos(angle),
          y + height * upper,
          z + (upper ? top : r) * Math.sin(angle),
        ];
      };
      for (let i = 0; i < sides; i++) {
        const a = point(i, 0),
          b = point(i + 1, 0),
          c = point(i + 1, 1),
          d = point(i, 1);
        m.quad(a, b, c, d, color, [0.53, 0.81, 1.35, 0.67, 1, 0.75][i % 6]);
        if (top) m.triangle(d, c, [x, y + height, z], color, 1.65);
      }
    }
    if (kind === 0) {
      taper(0, -3, 0, 1.7, 1.4, 3, '#294c83');
      taper(0, -0.22, 0, 1.5, 1.52, 0.24, '#a8e7ff');
      taper(0, 0, 0, 0.24, 0.14, 4, '#291d4d');
      for (let i = 0; i < 4; i++) {
        const r = 1.6 - i * 0.26,
          y = 0.7 + i * 1.04;
        taper(0, y, 0, r, 0.01, 2.4, '#136681', 8);
        taper(0, y + 0.34, 0, r * 0.91, 0.01, 2.22, '#acddff', 8);
      }
    } else if (kind === 1) {
      for (const [x, z, r, h, s] of [
        [0, 0, 1.18, 7, 0],
        [-1, 0.3, 0.62, 4, -0.78],
        [0.83, 0.72, 0.68, 4.7, 0.74],
      ]) {
        taper(x, -2, z, r, r * 0.75, h, '#149dda', 5, s);
        taper(x + s, h - 2, z, r * 0.75, 0.01, 1.7, '#8deeff', 5, s * 0.16);
        taper(x + s, h - 2.06, z, r * 0.775, r * 0.775, 0.12, '#cdffff', 5);
      }
    } else if (kind === 2) {
      for (let i = -1; i <= 1; i++) {
        const h = 5.1 - 1.6 * Math.abs(i) + i * 0.5;
        taper(i * 1.17, -3, i * 0.3, 0.98, 0.79, h + 2, '#311633');
        taper(i * 1.17, h - 1, i * 0.3, 0.79, 0.79, 0.18, '#ff4322');
        taper(i * 1.17, h - 0.82, i * 0.3, 0.8, 0.82, 0.65, '#521a37');
        taper(i * 1.17, h - 0.17, i * 0.3, 0.79, 0.68, 0.17, '#ff7b32');
      }
    } else if (kind === 3) {
      taper(0, -3, 0, 1.32, 0.82, 6, '#361437', 8);
      for (const y of [0, 2.5, 2.92]) taper(0, y, 0, 1.08, 1.08, 0.16, '#ff9229', 8);
      taper(0, 3.2, 0, 0.92, 1.75, 0.92, '#652544', 8);
      taper(0, 4.12, 0, 1.72, 1.63, 0.18, '#ffc450', 8);
      for (let i = -1; i <= 1; i++)
        taper(i * 0.74, 4.3, 0, 0.52, 0.01, 2.7 - Math.abs(i) * 1.3, '#ff4316', 5, 0.4 * i);
    } else if (kind === 4) {
      taper(0, -2.8, 0, 0.05, 1.95, 2.95, '#412463', 7, -0.3);
      taper(-0.3, 0.15, 0, 1.95, 1.66, 0.25, '#57dfff', 7);
      taper(-0.3, 0.4, 0, 1.66, 1.68, 0.22, '#271d53', 7);
      for (const i of [-1, 0, 1]) {
        const h = i ? 1.32 : 3.24;
        taper(i, 0.62, 0, 0.46, 0.39, h, '#734cd6', 5);
        taper(i, 0.62 + h, 0, 0.39, 0.01, 0.8, '#ff82df', 5);
      }
    } else {
      taper(0, -3, 0, 1.65, 0.53, 5.6, '#302459', 5);
      for (const y of [1.4, 2, 2.54]) taper(0, y, 0, 0.82, 0.84, 0.13, '#d7adff', 5);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          b = a + Math.PI / 6;
        const edge = (a, r) => [r * Math.cos(a), 4.6 + r * Math.sin(a), 0];
        m.quad(edge(a, 1.53), edge(b, 1.53), edge(b, 1.85), edge(a, 1.85), '#9f6bff', i % 3 ? 1 : 1.75);
        m.quad(edge(a, 1.42), edge(b, 1.42), edge(b, 1.49), edge(a, 1.49), '#92ffff');
      }
      taper(0, 3.45, 0, 0.01, 0.63, 1.15, '#8471ff', 5);
      taper(0, 4.6, 0, 0.63, 0.01, 1.15, '#ffa1ef', 5);
    }
    return m.geometry();
  }
  function scenery(v, dist) {
    const t = v.clock,
      theme = v.theme,
      region = Math.floor((theme - 10) / 5);
    const accent = v.railColor;
    for (const s of [-1, 1]) {
      const travel = dist + (s === 1 ? 2 : 7);
      for (let j = 0; j < 10; j++) {
        // Keep the prop, rotation and height attached to the same world location as it scrolls past.
        const cell = j + Math.floor(travel / 11);
        const z = cell * 11 - travel;
        const alt = (cell + theme + s) % 3 === 0 || theme % 5 === 4;
        const kind = region * 2 + Number(alt);
        const x = s * (9.6 + 0.7 * Math.sin(cell * 13));
        const size = 0.92 + 0.15 * Math.sin(cell * 3.7);
        const y = region === 2 ? 1 + 0.55 * Math.sin(t * 1.6 + cell) : -0.9;
        v.put(v.scenery[kind], x, y, z, size, size, size, 0xffffff, 0, kind === 5 ? s * 0.31 : cell * 1.75);
        if (kind !== 0) v.put(v.glows, x, y + size * [0, 5, 5, 4.8, 1, 4.6][kind], z - 0.4, 4, 4, 1, accent);
      }
    }
    // Ambient particles stay outside the aiming lane. No simulation objects required.
    for (let i = 0; i < 96; i++) {
      const side = i % 2 ? 1 : -1,
        z = ((i * 19.73 + 80 - ((dist * 0.55) % 80)) % 80) - 4;
      const x = side * (6.9 + ((i * 5.49) % 12) + Math.sin(i + t));
      const y = (i * 8.15 + t * (region === 0 ? 2.45 : 1.82)) % 14;
      const size = 0.019 + (i % 6) * 0.008;
      v.put(
        v.motes,
        x,
        region === 0 ? 11 - y : y - 3,
        z,
        size,
        region === 1 ? size * 2.7 : size,
        size,
        i % 3 ? accent : 0xffffff,
        t,
        i,
        t * 0.34,
      );
    }
  }
  // The target area is fixed by the simulation. Keep the red floor visible
  // during the warning, then collapse the geometry exactly at impact.
  function hazard(v, lanes, remaining, after) {
    const region = Math.floor((v.theme - 10) / 5);
    const p = 1 - remaining;
    for (const { x, width } of lanes) {
      const count = Math.ceil(width * 1.35);
      for (let j = 0; j < count; j++) {
        const u = x + width * ((j + 0.5) / count - 0.5);
        const z = 1.2 + (j % 3) * 1.3;
        const size = 0.27 + 0.08 * Math.sin(j * 12.7);
        if (region === 0) {
          const y = 1.1 + 7.5 * (1 - p ** 5) + 0.2 * Math.sin(j);
          if (!after) {
            v.put(v.flames, u, y, z, size, 1.9, size, 0x68ddff, 0, 0, Math.PI);
            v.put(v.magic, u, y + 1, z, size, 0.4, size, 0xebffff);
            v.put(v.rings, u, 0.12, z, 0.37, 0.37, 1, 0x86eeff, -Math.PI / 2);
          } else
            v.put(
              v.magic,
              u,
              0.35 + 1.6 * Math.sin(p * Math.PI),
              z,
              size * remaining,
              size * remaining,
              size * remaining,
              0xabffff,
              p * 7,
              j,
            );
        } else if (region === 1) {
          const ht = after ? (3.2 + Math.sin(j * 13)) * remaining : 0.09 + 0.38 * p;
          v.put(v.rings, u, 0.115, z, 0.44, 0.44, 1, 0xffcb29, -Math.PI / 2);
          v.put(v.flames, u, ht * 0.5, z, 0.38, ht, 0.38, 0xff671e);
          v.put(v.flames, u, ht * 0.31, z - 0.11, 0.28, ht * 0.6, 0.28, 0xffeb50);
          v.put(v.glows, u, ht * 0.55, z, 1.5, ht + 1, 1, 0xff5717);
        } else {
          const ht = after ? 3 * remaining : 0.18 + p * 0.45;
          v.put(v.blocks, u, ht * 0.5, 1.5, 0.075, ht, 0.13, 0xffadff);
          v.put(v.glows, u, ht * 0.5, 1.5, 0.6, ht * 2.7, 1, 0xab30ff);
          v.put(v.magic, u, ht + 0.06, 1.5, 0.095, 0.15, 0.095, 0xffc4ff, 0, p * 7);
        }
      }
    }
  }
  return { palette, paint, prop, scenery, hazard };
})();
