'use strict';
// Faceted silhouettes, tapered limbs and curved horns. Coordinates face -Z.
// Bake the shading once so the whole horde can share instanced meshes.
const Outbreak = (() => {
  const ink = '#16132c',
    ivory = '#fff0c8',
    gold = '#ffa322',
    bone = '#e7c288';
  class Sculpt extends Model {
    // A profile consists of [height, half width, half depth, x offset, z offset].
    loft(x, y, z, profile, color, n = 8) {
      let prev;
      for (const [h, a, b = a, dx = 0, dz = 0] of profile) {
        const ring = Array.from({ length: n }, (_, i) => {
          const u = ((i + 0.5) * Math.PI * 2) / n;
          return [x + dx + Math.sin(u) * a, y + h, z + dz - Math.cos(u) * b];
        });
        if (prev)
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const p = prev[i],
              q = ring[i];
            const tilt = Math.atan2(
              Math.hypot(p[0] - x, p[2] - z) - Math.hypot(q[0] - x, q[2] - z),
              q[1] - p[1],
            );
            const shade = 0.96 + 0.32 * Math.cos(((i + 1) * Math.PI * 2) / n - 0.8) + 0.54 * Math.sin(tilt);
            this.quad(p, prev[j], ring[j], q, color, shade);
          }
        prev = ring;
      }
    }
    oval(x, y, z, a, b, c, col, n = 8) {
      this.loft(
        x,
        y,
        z,
        [
          [-b, 0],
          [-b * 0.6, a * 0.86, c * 0.86],
          [b * 0.28, a, c],
          [b * 0.82, a * 0.73, c * 0.73],
          [b, 0],
        ],
        col,
        n,
      );
    }
    // Segment perpendicular to the line between joints.
    limb(a, b, r, s, col, n = 7) {
      const start = new THREE.Vector3(...a),
        end = new THREE.Vector3(...b);
      const axis = end.clone().sub(start).normalize();
      const u = new THREE.Vector3(0, 0, 1);
      if (Math.abs(axis.z) > 0.94) u.set(0, 1, 0);
      u.cross(axis).normalize();
      const v = axis.clone().cross(u);
      const ring = (p, r) =>
        Array.from({ length: n }, (_, i) => {
          const t = (i * Math.PI * 2) / n;
          return p
            .clone()
            .addScaledVector(u, r * Math.cos(t))
            .addScaledVector(v, r * Math.sin(t))
            .toArray();
        });
      const lo = ring(start, r),
        hi = ring(end, s);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const shade =
          1 +
          0.38 * Math.cos(((i + 0.5) * Math.PI * 2) / n) * u.y +
          0.38 * Math.sin(((i + 0.5) * Math.PI * 2) / n) * v.y +
          0.16 * Math.sin(i);
        this.quad(lo[i], lo[j], hi[j], hi[i], col, shade);
        if (s) this.triangle(hi[i], hi[j], b, col, 1.15);
        if (r) this.triangle(lo[i], lo[j], a, col, 0.75);
      }
    }
    curve(points, col) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i];
        this.limb(a.slice(0, 3), b.slice(0, 3), a[3], b[3], col);
      }
    }
    fang(x, y, z, h, col = ivory) {
      this.limb([x, y, z], [x, y + h, z - 0.028], Math.abs(h) * 0.35, 0, col, 5);
    }
  }
  function boots(color, sole = ink) {
    const l = new Sculpt();
    l.limb([0, 0, 0], [0, -0.43, 0], 0.176, 0.126, color);
    l.limb([0, -0.32, 0], [0, -0.55, 0], 0.155, 0.14, sole);
    l.box(0, -0.54, -0.068, 0.3, 0.2, 0.44, sole, 0.056);
    return l.geometry();
  }
  function soldier(variant) {
    const m = new Sculpt();
    const hero = variant ? Flow.captains[variant - 1] : null;
    const cloth = ['#477cc5', '#1671d4', '#df4333', '#8355df'][variant],
      trim = hero?.color || '#8bd6ff',
      vest = '#273357',
      pack = '#856342',
      leather = '#452e32',
      skin = ['#cc8252', '#edaa70', '#985339', '#f4bd86'][variant],
      hair = variant === 3 ? '#893826' : '#40242e';
    m.loft(
      0,
      0,
      0,
      [
        [0.54, 0],
        [0.57, 0.32, 0.21],
        [1.14, 0.42, 0.29],
        [1.25, 0.25, 0.19],
        [1.26, 0],
      ],
      cloth,
    );
    m.box(0, 0.69, 0, 0.68, 0.15, 0.46, leather)
      .box(0, 0.7, -0.245, 0.19, 0.115, 0.06, gold)
      .box(0, 1, -0.17, 0.54, 0.42, 0.23, vest)
      .box(0, 1.22, 0, 0.68, 0.138, 0.57, trim, 0.06);
    // Face, fringe, ears and brows under a flared field helmet.
    m.oval(0, 1.57, 0, 0.447, 0.42, 0.406, skin, 10);
    m.oval(0, 1.59, 0.094, 0.468, 0.358, 0.39, hair);
    m.box(0, 1.49, -0.397, 0.088, 0.098, 0.08, skin);
    if (variant === 1) m.box(0, 1.405, -0.35, 0.265, 0.056, 0.073, hair);
    else m.box(0, 1.377, -0.34, 0.138, 0.028, 0.05, hair);
    for (const s of [-1, 1]) {
      m.oval(s * 0.42, 1.49, 0, 0.078, 0.115, 0.066, skin);
      m.box(s * 0.157, 1.565, -0.38, 0.074, 0.11, 0.041, ink).box(
        s * 0.157,
        1.59,
        -0.405,
        0.026,
        0.026,
        0.013,
        ivory,
      );
      m.limb([s * 0.07, 1.644, -0.41], [s * 0.27, 1.68, -0.34], 0.027, 0.04, hair);
      m.box(s * 0.35, 1.455, -0.213, 0.045, 0.268, 0.074, leather);
      m.limb([s * 0.326, 1.144, 0], [s * 0.484, 0.9, -0.08], 0.167, 0.135, cloth);
      m.oval(s * 0.439, 1.105, 0, 0.18, 0.18, 0.191, cloth);
      m.limb([s * 0.478, 0.92, -0.1], [s * 0.42, 0.987, -0.48], 0.121, 0.097, skin);
      m.oval(s * 0.42, 0.983, -0.48, 0.126, 0.14, 0.133, leather);
      m.box(s * 0.212, 1.023, -0.292, 0.101, 0.351, 0.08, pack);
      m.box(s * 0.28, 0.946, 0.278, 0.119, 0.45, 0.21, leather);
    }
    m.loft(
      0,
      0,
      0,
      [
        [1.695, 0],
        [1.695, 0.569, 0.563],
        [1.764, 0.574, 0.57],
        [1.8, 0.52, 0.515],
        [1.986, 0.491, 0.477],
        [2.12, 0.363, 0.346],
        [2.19, 0.166, 0.154],
        [2.2, 0],
      ],
      cloth,
      12,
    );
    m.loft(
      0,
      0,
      0,
      [
        [1.787, 0.536, 0.529],
        [1.864, 0.532, 0.523],
      ],
      vest,
      12,
    );
    for (const s of [-1, 1]) {
      m.box(s * 0.44, 1.837, 0.21, 0.122, 0.179, 0.116, pack);
      m.box(s * 0.182, 0.93, 0.499, 0.075, 0.43, 0.045, leather);
    }
    // Packs, rolled blankets, identification patch and rank stripes.
    m.box(0, 0.947, 0.362, 0.607, 0.514, 0.304, pack, 0.08)
      .box(0, 1.048, 0.501, 0.602, 0.183, 0.09, '#aa8251')
      .box(0, 0.942, 0.558, 0.09, 0.167, 0.04, gold);
    m.limb([-0.36, 1.236, 0.361], [0.36, 1.236, 0.361], 0.11, 0.11, vest, 10);
    for (const s of [-1, 1]) m.limb([s * 0.19, 1.236, 0.361], [s * 0.244, 1.236, 0.361], 0.117, 0.117, bone);
    for (const z of [-1, 1]) {
      m.box(0, 1.944, z * 0.476, 0.234, 0.172, 0.037, vest);
      m.box(0, 1.95, z * 0.499, 0.16, 0.045, 0.023, trim);
      m.box(0, 1.95, z * 0.499, 0.046, 0.128, 0.023, trim);
    }
    if (variant === 1) {
      for (const s of [-1, 1])
        m.curve(
          [
            [s * 0.105, 2.053, -0.398, 0.039],
            [s * 0.105, 2.17, -0.219, 0.041],
            [s * 0.105, 2.197, 0, 0.04],
            [s * 0.105, 2.17, 0.219, 0.041],
            [s * 0.105, 2.053, 0.398, 0.039],
          ],
          ivory,
        );
      m.box(0, 1.818, -0.555, 0.37, 0.11, 0.057, gold);
    }
    if (variant === 2) {
      m.box(0, 1.854, -0.488, 0.68, 0.212, 0.167, leather);
      for (const s of [-1, 1]) m.box(s * 0.156, 1.854, -0.556, 0.239, 0.147, 0.072, gold);
      m.limb([-0.2, 1.22, 0.164], [-0.64, 1.044, 0.527], 0.108, 0, trim);
    }
    if (variant === 3) {
      m.curve(
        [
          [0, 1.551, 0.326, 0.175],
          [0.094, 1.45, 0.568, 0.148],
          [0.252, 1.15, 0.653, 0.03],
        ],
        hair,
      );
      for (const s of [-1, 1]) m.oval(s * 0.468, 1.565, 0, 0.103, 0.188, 0.18, vest);
    }
    m.box(0.46, 1.055, -0.705, 0.16, 0.18, 0.714, vest).box(0.46, 1.054, -1.05, 0.112, 0.127, 0.266, ink);
    return [m.geometry(), boots(vest)];
  }
  function zombie(type) {
    const m = new Sculpt(),
      heavy = type === 2,
      host = type === 5 || type === 8;
    const flesh = ['#8cce54', '#b1e54b', '#699954', null, '#58c8bb', '#c1ef4e', '#9b8ddd', null, '#bde554'][
        type
      ],
      shirt = ['#892841', '#df4a1f', '#522743', null, '#164674', '#67458a', '#5a2c64', null, '#673472'][type],
      hair = type === 1 ? '#e04321' : '#27302d',
      pants = '#272344';
    const width = heavy ? 0.59 : 0.356;
    m.loft(
      0,
      0,
      0,
      [
        [0.58, 0],
        [0.59, 0.34, 0.23],
        [0.76, width, 0.254],
        [1.176, width * 1.14, 0.31, 0, -0.09],
        [1.29, 0.21, 0.22, 0, -0.095],
        [1.3, 0],
      ],
      shirt,
    );
    m.limb([0, 1.1, -0.09], [0, 1.505, -0.26], 0.166, 0.152, flesh);
    for (let i = -1; i <= 1; i++)
      m.triangle(
        [i * 0.18 - 0.105, 0.76, -0.267],
        [i * 0.168, 0.54 + (i + 1) * 0.056, -0.221],
        [i * 0.18 + 0.105, 0.76, -0.267],
        shirt,
      );
    m.triangle([-0.229, 1.215, -0.387], [0.145, 1.225, -0.389], [0.076, 0.902, -0.37], flesh);
    // Reaching arms with torn sleeves and clawed hands.
    for (const s of [-1, 1]) {
      const x = s * (width + 0.085),
        h = s === 1 ? 1.32 : 1.04,
        r = heavy ? 0.204 : 0.13;
      m.limb([width * 0.82 * s, 1.127, -0.088], [x, h, -0.411], r * 1.29, r, shirt);
      m.limb([x, h, -0.405], [x + s * 0.093, h + 0.058, -0.867], r * 0.95, r * 0.63, flesh);
      m.oval(x + s * 0.093, h + 0.058, -0.884, r * 0.968, r * 1.01, 0.135, flesh, 6);
      for (const d of [-1, 1])
        m.limb(
          [x + s * 0.093 + d * 0.053, h + 0.093, -0.923],
          [x + s * 0.086 + d * 0.078, h + 0.135, -1.054],
          0.041,
          0.023,
          flesh,
          5,
        );
    }
    m.oval(0, 1.641, -0.275, 0.477, 0.452, 0.421, flesh);
    m.oval(0, 1.942, -0.176, 0.452, 0.192, 0.383, hair);
    m.box(0, 1.373, -0.435, 0.495, 0.224, 0.348, flesh, 0.07);
    m.box(0, 1.421, -0.621, 0.378, 0.128, 0.04, ink);
    for (const s of [-1, 1]) {
      m.box(s * 0.133, 1.458, -0.647, 0.067, 0.067, 0.027, ivory);
      m.oval(s * 0.457, 1.599, -0.247, 0.085, 0.109, 0.072, flesh, 6);
      m.oval(s * 0.185, 1.692, -0.626, 0.166, 0.16, 0.075, '#342332', 7);
      const r = s === 1 ? 0.101 : 0.081;
      m.oval(s * 0.185, 1.684, -0.68, r, r, 0.045, '#ffb529', 6);
      m.oval(s * 0.185, 1.7, -0.708, r * 0.55, r * 0.62, 0.029, '#fff7b2', 6);
      m.limb([s * 0.042, 1.771, -0.681], [s * 0.345, 1.866, -0.531], 0.045, 0.056, heavy ? ink : '#47783a');
    }
    m.box(0.018, 1.381, -0.65, 0.075, 0.062, 0.032, ivory);
    m.limb([-0.212, 2.025, -0.386], [-0.295, 1.892, -0.62], 0.105, 0, hair);
    if (type === 1)
      for (let i = 0; i < 4; i++)
        m.limb([0, 1.992, -0.48 + i * 0.16], [0, 2.325, -0.396 + i * 0.16], 0.159, 0, hair);
    if (heavy)
      for (const s of [-1, 1]) {
        m.oval(s * 0.554, 1.271, -0.074, 0.301, 0.325, 0.302, flesh);
        m.fang(s * 0.592, 1.484, -0.094, 0.33);
        m.fang(s * 0.219, 1.354, -0.645, 0.223);
      }
    if (type === 4) {
      m.box(0, 0.959, -0.883, 0.95, 0.717, 0.11, '#194665', 0.065);
      for (const s of [-1, 1])
        m.curve(
          [
            [0, 1.221, -0.968, 0.05],
            [s * 0.277, 1.034, -0.968, 0.05],
            [0, 0.717, -0.968, 0.05],
          ],
          '#89ffff',
        );
    }
    if (host)
      for (const [x, y, r] of [
        [-0.27, 2.082, 0.139],
        [0.055, 2.132, 0.173],
        [0.35, 1.993, 0.117],
      ]) {
        m.oval(x, y, -0.177, r, r, r, '#ec4d95');
        m.oval(x, y + r * 0.5, -0.177 - r * 0.72, r * 0.34, r * 0.34, r * 0.34, ivory, 5);
      }
    if (type === 6) {
      m.loft(
        0,
        0,
        -0.26,
        [
          [1.942, 0.511, 0.439],
          [2.075, 0.54, 0.47],
        ],
        gold,
      );
      for (let i = -2; i <= 2; i++)
        m.fang(i * 0.22, 2.018, -0.638 + 0.05 * i * i, i === 0 ? 0.42 : 0.312, gold);
    }
    return [m.geometry(), boots(pants)];
  }

  // A scalloped membrane with raised finger bones.
  function wing(dragon) {
    const m = new Sculpt(),
      span = dragon ? 1.993 : 1.3,
      edge = dragon ? '#681437' : '#3b184c',
      web = dragon ? '#ff8b23' : '#e64499';
    const p = (u, v, w = 0) => [u * span, v * span, w * span];
    const root = p(0.13, 0),
      joint = p(0.55, 0.45, 0.04),
      tip = p(1, 0.51, 0.096);
    m.curve(
      [
        [...root, 0.069 * span],
        [...joint, 0.052 * span],
        [...tip, 0],
      ],
      edge,
    );
    const points = [
      tip,
      p(0.884, 0.263),
      p(0.869, 0.051),
      p(0.711, 0.122),
      p(0.587, -0.091),
      p(0.494, 0.039),
      p(0.31, -0.124),
      root,
    ];
    for (let j = 1; j < points.length; j++) {
      m.triangle(joint, points[j - 1], points[j], web, j % 2 ? 1.16 : 0.66);
      if (!(j % 2)) m.limb(joint, points[j], 0.028 * span, 0, edge, 5);
    }
    m.limb(joint, p(0.586, 0.6), 0.044 * span, 0, ivory);
    return m.geometry();
  }
  function bat() {
    const m = new Sculpt();
    m.oval(0, -0.077, 0, 0.353, 0.452, 0.365, '#48205b');
    for (const s of [-1, 1]) {
      m.limb([s * 0.187, 0.149, 0], [s * 0.386, 0.52, 0], 0.164, 0, '#742868');
      m.oval(s * 0.138, 0.051, 0.306, 0.088, 0.088, 0.056, '#ffe460');
      m.fang(s * 0.09, -0.103, 0.343, -0.178);
    }
    return m.geometry();
  }
  function monster(v) {
    const m = new Sculpt(),
      bull = v === 0,
      giant = v === 1,
      hydra = v === 2,
      dragon = v === 3,
      dog = v === 4;
    const hide = ['#984029', '#92ab36', '#088e75', '#d7371e', '#312040'][v],
      mane = ['#442137', '#444035', '#104363', '#681437', '#b32b1d'][v],
      accent = ['#ff5522', '#ffb412', '#7df034', '#ffcb36', '#ff8909'][v];
    m.loft(
      0,
      0,
      0,
      [
        [0.436, 0],
        [0.536, 0.486, 0.389],
        [0.803, 0.563, 0.446],
        [1.33, 0.79, 0.544],
        [1.537, 0.467, 0.388],
        [1.54, 0],
      ],
      hide,
      10,
    );
    if (bull || giant) {
      m.loft(
        0,
        0,
        0,
        [
          [0.504, 0.552, 0.476],
          [0.756, 0.578, 0.48],
        ],
        mane,
      );
      m.box(0, 0.633, -0.464, 0.272, 0.211, 0.085, gold);
    }
    for (const s of [-1, 1]) {
      m.oval(s * 0.635, 1.304, 0, 0.407, 0.398, 0.43, bull ? mane : hide);
      m.limb([s * 0.693, 1.296, 0], [s * 0.831, 0.75, -0.149], 0.292, 0.252, hide);
      m.limb([s * 0.831, 0.808, -0.14], [s * 0.737, 0.611, -0.456], 0.292, 0.221, mane);
      m.oval(s * 0.724, 0.537, -0.45, 0.242, 0.234, 0.236, hide);
      if (bull || giant) {
        m.limb([s * 0.838, 0.754, -0.198], [s * 0.812, 0.71, -0.262], 0.307, 0.3, gold);
        m.oval(s * 0.288, 1.122, -0.414, 0.346, 0.23, 0.197, hide);
      } else for (let j = -1; j <= 1; j++) m.fang(s * 0.726 + j * 0.109, 0.476, -0.605, -0.221);
    }
    if (giant) {
      // A single concentric, sunken eye and rock pauldrons.
      m.oval(0, 1.788, -0.203, 0.674, 0.739, 0.532, hide, 12);
      m.oval(0, 1.917, -0.654, 0.445, 0.393, 0.173, mane, 12);
      m.oval(0, 1.916, -0.718, 0.372, 0.327, 0.16, ivory, 12);
      m.oval(0, 1.928, -0.843, 0.206, 0.217, 0.092, accent, 12);
      m.oval(0, 1.927, -0.924, 0.112, 0.154, 0.034, ink);
      m.oval(0.042, 2.008, -0.957, 0.056, 0.055, 0.022, ivory);
      m.box(0, 1.389, -0.656, 0.611, 0.172, 0.07, ink);
      m.limb([0, 2.342, -0.262], [0, 2.865, -0.321], 0.219, 0, bone);
      for (const s of [-1, 1]) {
        m.fang(s * 0.239, 1.291, -0.732, 0.304);
        for (let i = 0; i < 3; i++) {
          const x = s * (0.654 + i * 0.191);
          m.oval(x, 1.354 - i * 0.116, -0.202, 0.296, 0.341, 0.41, '#49456a', 6);
          m.limb(
            [x, 1.4 - i * 0.115, -0.292],
            [x + s * 0.22, 1.971 - i * 0.186, -0.228],
            0.151,
            0,
            '#d7f63c',
            5,
          );
        }
      }
    } else if (bull) {
      m.oval(0, 1.731, -0.312, 0.683, 0.673, 0.602, mane, 10);
      m.oval(0, 1.738, -0.567, 0.579, 0.531, 0.456, hide);
      m.oval(0, 1.486, -0.928, 0.481, 0.296, 0.287, '#df8051');
      for (const s of [-1, 1]) {
        m.limb([s * 0.38, 1.874, -0.397], [s * 0.977, 1.961, -0.547], 0.224, 0, hide);
        m.curve(
          [
            [s * 0.451, 2.079, -0.246, 0.212],
            [s * 0.901, 2.144, -0.253, 0.166],
            [s * 1.126, 2.417, -0.244, 0.098],
            [s * 1.06, 2.87, -0.423, 0],
          ],
          ivory,
        );
        m.oval(s * 0.155, 1.543, -1.167, 0.092, 0.057, 0.045, ink);
        m.oval(s * 0.256, 1.884, -0.933, 0.144, 0.082, 0.064, '#ffb531');
        m.limb([s * 0.068, 1.928, -1.01], [s * 0.52, 2.093, -0.78], 0.092, 0.138, mane);
        for (let j = 0; j < 3; j++)
          m.limb(
            [s * (0.355 + j * 0.169), 1.63, -0.435],
            [s * (0.497 + j * 0.237), 1.125 + j * 0.072, -0.579],
            0.195,
            0,
            mane,
          );
        m.curve(
          [
            [s * 0.126, 1.496, -1.199, 0.035],
            [s * 0.131, 1.339, -1.234, 0.038],
            [0, 1.282, -1.232, 0.039],
          ],
          gold,
        );
        m.fang(s * 0.791, 1.53, -0.093, 0.361);
      }
    } else {
      // Three snake necks, a single ember wyvern, or a three-headed hound.
      for (const k of dragon ? [0] : [-1, 1, 0]) {
        const x = k * 0.811,
          y = (hydra ? 2.36 : dragon ? 1.981 : 1.961) - Math.abs(k) * 0.391,
          z = k ? -0.297 : -0.685,
          f = k ? 0.79 : 1;
        m.curve(
          [
            [k * 0.316, 1.063, 0.01, 0.309],
            [x * 0.87, y - 0.368, z + 0.35, 0.266],
            [x, y, z, 0.314],
          ],
          hide,
        );
        const point = (a, b, c) => [x + a * f, y + b * f, z + c * f];
        if (dog) {
          m.oval(x, y - 0.05, z + 0.1, 0.633 * f, 0.661 * f, 0.462 * f, mane);
          for (let j = -2; j <= 2; j++)
            m.limb(
              point(0.227 * j, 0.236, 0.09),
              point(0.346 * j, 0.991 - Math.abs(j) * 0.201, 0.21),
              0.181 * f,
              0,
              j % 2 ? accent : mane,
            );
        }
        m.oval(x, y, z, 0.52 * f, 0.446 * f, 0.416 * f, hide);
        m.oval(...point(0, -0.11, -0.349), 0.398 * f, 0.195 * f, 0.355 * f, dog ? '#583443' : hide);
        m.box(...point(0, -0.263, -0.428), 0.631 * f, 0.228 * f, 0.35 * f, ink);
        m.box(...point(0, -0.393, -0.392), 0.632 * f, 0.123 * f, 0.408 * f, hide);
        if (dog) m.oval(...point(0, -0.023, -0.649), 0.194 * f, 0.127 * f, 0.111 * f, ink);
        for (const s of [-1, 1]) {
          m.limb(
            point(0.279 * s, 0.212, 0.049),
            point(0.547 * s, dog ? 0.742 : 0.681, dog ? 0.047 : 0.509),
            0.186 * f,
            0,
            dog ? ink : accent,
          );
          if (!dog) m.limb(point(0.327 * s, 0.08, 0), point(0.734 * s, 0.211, 0.224), 0.182 * f, 0, mane);
          m.oval(
            ...point(0.218 * s, 0.098, -0.355),
            0.129 * f,
            0.074 * f,
            0.083 * f,
            dog ? '#ffbf2c' : ivory,
          );
          m.limb(point(0.049 * s, 0.112, -0.43), point(0.45 * s, 0.283, -0.218), 0.06 * f, 0.092 * f, mane);
          m.fang(...point(0.219 * s, -0.165, -0.59), -0.227 * f);
          m.fang(...point(0.117 * s, -0.352, -0.607), 0.126 * f);
          if (!dog) m.oval(...point(0.126 * s, -0.069, -0.648), 0.045, 0.033, 0.055, ink);
        }
      }
    }
    const l = new Sculpt();
    l.limb([0, 0, 0], [0, -0.5, 0.056], 0.259, 0.18, hide);
    l.box(0, -0.505, -0.062, 0.409, 0.272, 0.61, mane, 0.086);
    if (!bull)
      for (let i = -1; i <= 1; i++)
        l.limb([i * 0.116, -0.484, -0.261], [i * 0.147, -0.584, -0.503], 0.087, 0, bone);
    return [m.geometry(), l.geometry()];
  }
  function tree() {
    const m = new Sculpt(),
      bark = '#211336';
    m.curve(
      [
        [0, 0, 0, 0.41],
        [-0.26, 2, 0, 0.31],
        [0.24, 3.54, 0, 0.23],
        [-0.31, 5.11, 0, 0.164],
        [0.43, 6.37, 0, 0.061],
        [0.31, 7.15, 0, 0],
      ],
      bark,
    );
    for (const s of [-1, 1]) {
      const h = 3.63 + s * 0.66;
      m.curve(
        [
          [0, h - 0.51, 0, 0.213],
          [s * 1.35, h + 0.21, 0.06, 0.147],
          [s * 1.63, h + 1.35, 0.27, 0.078],
          [s * 2.15, h + 1.87, 0.4, 0],
        ],
        bark,
      );
      m.curve(
        [
          [s * 1.35, h + 0.21, 0.06, 0.137],
          [s * 2.22, h + 0.46, 0.17, 0.054],
          [s * 2.63, h + 0.96, 0.37, 0],
        ],
        bark,
      );
      m.curve(
        [
          [s * 1.59, h + 1.2, 0.23, 0.087],
          [s * 1.15, h + 1.79, -0.08, 0.055],
          [s * 1.18, h + 2.35, -0.087, 0],
        ],
        bark,
      );
      m.curve(
        [
          [0, 5.58, 0, 0.109],
          [s * 0.76, 6.07, -0.63, 0.092],
          [s * 0.87, 6.91, -0.9, 0],
        ],
        bark,
      );
    }
    m.limb([-1.81, 3.65, 0.145], [-1.81, 2.88, 0.145], 0.02, 0.02, bark);
    m.box(-1.81, 2.7, 0.145, 0.269, 0.382, 0.26, '#ff9348')
      .box(-1.81, 2.93, 0.145, 0.39, 0.128, 0.39, bark)
      .box(-1.81, 2.48, 0.145, 0.323, 0.093, 0.323, bark);
    return m.geometry();
  }
  return {
    fighter: (type, variant = 0) =>
      type === -1 ? soldier(variant) : type === 3 ? monster(variant) : zombie(type),
    bat,
    wing,
    tree,
  };
})();
