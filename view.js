'use strict';
const T = THREE;
function texture(canvas) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  return texture(c);
}
const gateColors = {
  ...Object.fromEntries(Object.entries(Flow.tactical).map(([id, info]) => [id, info.slice(2, 4)])),
  multi: ['#0072ff', '#24eaff'],
  add: ['#00ba68', '#46ffae'],
  loss: ['#f5184e', '#ff6779'],
};
function gateArt(kind, n, wide, menu, excess = 0, rate = 1, alternate = false) {
  const [col, rim] = gateColors[kind];
  return paint(640, 448, (g) => {
    g.shadowColor = col;
    g.shadowBlur = 27;
    g.fillStyle = col + (menu ? 'bd' : '27');
    g.fillRect(46, 45, 548, 378);
    g.shadowBlur = 0;
    const a = g.createLinearGradient(0, 40, 0, 420);
    a.addColorStop(0, col + (menu ? 'ee' : '80'));
    a.addColorStop(0.7, col + (menu ? '77' : '1c'));
    a.addColorStop(1, rim + '8a');
    g.fillStyle = a;
    g.fillRect(46, 45, 548, 378);
    g.fillStyle = '#ffffff12';
    for (let i = 50; i < 420; i += 8) g.fillRect(50, i, 540, 2);
    g.lineWidth = 7;
    g.strokeStyle = rim;
    g.strokeRect(46, 45, 548, 378);
    g.lineWidth = 3;
    g.strokeStyle = 'white';
    g.strokeRect(43, 42, 554, 384);
    for (let x of [44, 596]) {
      g.fillStyle = '#272058';
      g.fillRect(x - 14, 37, 28, 396);
      g.fillStyle = rim;
      g.shadowBlur = 22;
      g.fillRect(x - 9, 38, 18, 394);
      g.fillStyle = 'white';
      g.fillRect(x - 4, 38, 8, 394);
      for (let y of [26, 378]) {
        g.fillStyle = '#221d59';
        g.fillRect(x - 23, y, 46, 57);
        g.fillStyle = rim;
        g.fillRect(x - 17, y + 8, 34, 11);
        g.fillRect(x - 17, y + 26, 34, 6);
      }
    }
    g.shadowBlur = 0;
    g.save();
    g.translate(320, 217);
    g.scale(wide ? 0.84 : 1.13, 1);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (Flow.tactical[kind]) {
      const [name, effect] = Flow.tactical[kind];
      const line = alternate ? (kind === 'evolution' ? '+1 shield' : 'Need 3 squad') : effect;
      g.fillStyle = '#100c30dd';
      g.fillRect(wide ? -306 : -225, -87, wide ? 612 : 450, 195);
      g.fillStyle = 'white';
      g.font = 'italic 900 99px Display, Arial';
      g.fillText(name.toUpperCase(), 0, -28, wide ? 565 : 420);
      g.fillStyle = rim;
      g.font = '900 72px Heavy, Arial';
      g.fillText(line.toUpperCase(), 0, 65, wide ? 540 : 415);
    } else {
      g.font = 'italic 900 193px Heavy, Arial';
      const label =
        (kind === 'add' ? '+' : kind === 'loss' ? '−' : '×') +
        (excess === n ? n * Flow.recruitValue * rate : n - excess);
      if (excess) {
        g.translate(0, -38);
        g.font = 'italic 900 163px Heavy, Arial';
      }
      g.lineWidth = 11;
      g.strokeStyle = '#14144760';
      g.strokeText(label, 0, 9, 482);
      g.fillStyle = excess === n ? '#ffe068' : 'white';
      g.fillText(label, 0, 0, 482);
      if (excess) {
        g.font = 'italic 900 78px Display, Arial';
        const coins = excess === n ? 'COINS' : '+' + excess * Flow.recruitValue * rate + ' COINS';
        g.strokeStyle = '#11233b';
        g.strokeText(coins, 0, 131, 447);
        g.fillStyle = '#ffde57';
        g.fillText(coins, 0, 131, 447);
      }
    }
    g.restore();
    g.fillStyle = rim;
    for (let i = 0; i < 3; i++) g.fillRect(268 + 38 * i, 387, 28, 7);
  });
}
class View {
  constructor(canvas, overlay, skin) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.gl.info.autoReset = true;
    this.overlay = overlay;
    this.hud = overlay.getContext('2d');
    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2(0x9b4299, 0.017);
    this.camera = new T.PerspectiveCamera(50, 1, 0.1, 131);
    this.dummy = new T.Object3D();
    this.v = new T.Vector3();
    this.color = new T.Color();
    this.batches = [];
    this.gateBatches = {};
    this.particles = new Flow.Pool(580);
    this.texts = new Flow.Pool(48);
    this.loot = new Flow.Pool(14);
    this.clean();
    this.clock = 0;
    const plain = { vertexColors: true, side: T.DoubleSide };
    this.setSkin(skin);
    this.rings = this.batch(
      new T.RingGeometry(0.977, 1, 48),
      { transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide },
      100,
      3,
    );
    this.bubbles = this.batch(
      new T.SphereGeometry(1, 16, 10),
      { transparent: true, opacity: 0.14, depthWrite: false },
      32,
      2,
    );
    this.cans = this.batch(canModel(), plain, 6);
    this.palms = this.batch(palmModel(), plain, 28);
    this.trees = this.batch(Outbreak.tree(), plain, 28);
    this.scenery = Array.from({ length: 6 }, (_, i) => this.batch(Worlds.prop(i), plain, 20));
    this.motes = this.batch(new T.IcosahedronGeometry(1, 0), {}, 96);
    this.batWings = this.batch(Outbreak.wing(false), plain, 2 * Flow.enemyCapacity);
    this.wyvernWings = this.batch(Outbreak.wing(true), plain, 2);
    this.blocks = this.batch(new T.BoxGeometry(), {}, 600);
    this.magic = this.batch(new T.IcosahedronGeometry(1, 0), { fog: false }, 160);
    this.flames = this.batch(new T.ConeGeometry(1, 1, 7), { fog: false }, 32);
    this.spark = this.batch(new T.BoxGeometry(), { fog: false }, 600);
    const plate = new T.PlaneGeometry();
    const spot = paint(128, 128, (g) => {
      const a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let [k, v] of [
        [0, 1],
        [0.22, 0.66],
        [0.6, 0.15],
        [1, 0],
      ])
        a.addColorStop(k, 'rgba(255,255,255,' + v + ')');
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 128);
    });
    this.glows = this.batch(
      plate,
      { map: spot, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false },
      3000,
      6,
    );
    this.shadows = this.batch(
      plate,
      { map: spot, transparent: true, depthWrite: false, opacity: 0.94 },
      Flow.enemyCapacity + 15,
      1,
    );
    this.trails = this.batch(new T.BoxGeometry(), { fog: false }, 2200);
    this.reflections = this.batch(
      plate,
      { map: spot, transparent: true, depthWrite: false, blending: T.AdditiveBlending },
      120,
      2,
    );
    this.warning = this.batch(plate, { transparent: true, depthWrite: false, opacity: 0.62 }, 3, 2);
    const road = texture(roadTexture());
    road.wrapT = T.RepeatWrapping;
    road.repeat.y = 10;
    road.anisotropy = 4;
    this.road = new T.Mesh(new T.PlaneGeometry(12.4, 124), new T.MeshBasicMaterial({ map: road }));
    this.road.rotation.x = -Math.PI / 2;
    this.road.position.z = -52;
    this.scene.add(this.road);
    this.banner = paint(128, 128, (g) => {
      g.fillStyle = '#ffce26';
      g.beginPath();
      g.moveTo(60, 4);
      g.lineTo(16, 76);
      g.lineTo(56, 76);
      g.lineTo(45, 124);
      g.lineTo(110, 47);
      g.lineTo(70, 47);
      g.lineTo(95, 4);
      g.fill();
    });
    this.bolts = this.batch(plate, { map: this.banner, transparent: true, depthWrite: false }, 6, 4);
  }
  setSkin(skin) {
    if (this.roster && this.skin === skin) return;
    this.skin = skin;
    this.roster = Flow.roster(skin);
    this.outbreak = skin === 'outbreak';
    this.portraits?.clear();
    this.theme = null;
    const make = this.outbreak ? Outbreak.fighter : fighter;
    const plain = { vertexColors: true, side: T.DoubleSide };
    // Keep instance buffers and draw counts stable while swapping body parts.
    const swap = (old, geo, capacity) => {
      if (!old) return this.batch(geo, plain, capacity);
      old.geometry.dispose();
      old.geometry = geo;
      return old;
    };
    const pair = (old, type, variant, capacity) =>
      make(type, variant).map((geo, j) => swap(old?.[j], geo, capacity * (j + 1)));
    this.robots = Array.from({ length: Flow.enemies.length + 1 }, (_, i) =>
      i === 8 ? null : pair(this.robots?.[i], i - 1, 0, i === 0 ? 15 : i === 4 ? 1 : Flow.enemyCapacity),
    );
    this.bossModels = this.roster.bosses.map((_, i) =>
      i === 0 ? this.robots[4] : pair(this.bossModels?.[i], 3, i, 1),
    );
    this.commanders = Flow.captains.map((_, i) => pair(this.commanders?.[i], -1, i + 1, 1));
    this.drones = swap(this.drones, this.outbreak ? Outbreak.bat() : droneModel(), Flow.enemyCapacity);
  }
  batch(geometry, material, n, order = 0) {
    const b = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(material), n);
    b.count = 0;
    b.frustumCulled = false;
    b.renderOrder = order;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.batches.push(b);
    this.scene.add(b);
    return b;
  }
  put(b, x, y, z, w = 1, h = 1, d = 1, col = 0xffffff, rx = 0, ry = 0, rz = 0) {
    if (b.count >= b.instanceMatrix.count) return;
    const o = this.dummy;
    o.position.set(x, y, -z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(w, h, d);
    o.updateMatrix();
    b.setMatrixAt(b.count, o.matrix);
    b.setColorAt(b.count++, this.color.set(col));
  }
  resize(menu, theme) {
    this.theme = theme;
    this.menu = menu;
    const w = innerWidth,
      h = innerHeight,
      ratio = w / h;
    this.width = w;
    this.height = h;
    this.scale = Math.min(1.6, devicePixelRatio, Math.sqrt(3000000 / (w * h)));
    this.gl.setPixelRatio(this.scale);
    this.gl.setSize(w, h, false);
    this.overlay.width = w * this.scale;
    this.overlay.height = h * this.scale;
    this.hud.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    const center = menu ? (ratio < 0.87 ? 0.77 : ratio < 1.33 ? 0.71 : 0.655) : 0.5;
    this.camera.aspect = ratio;
    this.camera.fov = ratio < 1.08 && !menu ? 50 + Math.min(26, (1.08 - ratio) * 44) : 50;
    this.pitch = 0.229;
    this.camera.setViewOffset(w, h, (0.5 - center) * w, 0, w, h);
    this.camera.updateProjectionMatrix();
    const horizon = 0.5 - Math.tan(this.pitch) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.scene.background?.dispose();
    this.scene.background = texture(
      landscape(
        Math.round(w * this.scale),
        Math.round(h * this.scale),
        center,
        horizon,
        8 + theme * 121,
        theme,
        this.outbreak,
      ),
    );
    const palette = Worlds.palette(theme);
    this.road.material.color.set(palette?.[4] ?? 0xffffff);
    this.scene.fog.color.set(
      palette?.[1] ??
        [0x9b4299, 0x405bc2, 0xbc4a72, 0x4c3393, 0x334580, 0xb34691, 0x448bab, 0xd66a52, 0x152870, 0xae2152][
          theme
        ],
    );
    this.railColor =
      palette?.[3] ??
      [0xff359e, 0x39ffdf, 0xff8821, 0xfa43ff, 0x8077ff, 0xff6a69, 0x59ddff, 0xffcb45, 0x478eff, 0xff3059][
        theme
      ];
  }
  clean() {
    this.terrain = this.beam = this.impact = null;
    this.hitSide = 0;
    this.finaleTime = 0;
    this.loot.clear();
    this.coinDelay = 0;
    this.airHits = [];
    this.arcs = [];
    this.pulse = null;
    this.splashCooldown = 0;
    this.strike = null;
    this.shake = this.flash = this.hit = 0;
    this.particles.clear();
    this.texts.clear();
  }
  burst(x, z, color, size = 1, n = 14, y = 1) {
    for (let i = 0; i < n; i++) {
      const p = this.particles.take();
      if (!p) break;
      Object.assign(p, {
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * size * 10,
        vy: Math.random() * size * 7,
        vz: (Math.random() - 0.5) * size * 9,
        life: 0.25 + Math.random() * 0.42,
        size: size * (0.045 + Math.random() * 0.14),
        color: Math.random() > 0.8 ? 0xffefb8 : color,
      });
    }
  }
  event(type, val, x, z, kind, critical = false) {
    if (type === 'coins' && this.coinDelay <= 0) {
      const p = this.loot.take();
      if (p) {
        const v = this.project(x, 1.3, z);
        p.x = v.x;
        p.y = v.y;
        p.t = 0;
        p.size = val >= 10 ? 9 : 5;
        this.coinDelay = 0.07;
      }
    }
    if (type === 'break' || type === 'summon' || type === 'legend')
      this.burst(
        x,
        z,
        type === 'break' ? 0x9ecaff : type === 'summon' ? 0xda95ff : 0xffe445,
        1.35,
        type === 'legend' ? 50 : 16,
      );
    if (type === 'fire' || type === 'evoFire') this.flash = 0.08;
    if (type === 'ability') {
      const color = Flow.captains[val].color;
      this.pulse = { life: 0.8, color };
      this.burst(x, z, color, 1.45, 62);
    }
    if (type === 'evolve') {
      const color = Flow.evolutions[val].color;
      this.pulse = { life: 0.8, color };
      this.burst(x, z, color, 1.65, 78);
    }
    if (type === 'cast') {
      this.shake = val === 'charge' ? 0.39 : 0.13;
      if (val !== 'venom')
        this.burst(x, 0, val === 'gaze' ? 0xf2ff47 : val === 'bite' ? 0xff3275 : 0xff9f21, 1.1, 26, 0.36);
    }
    if (type === 'interrupt') this.burst(x, z, 0xeaff54, 1.44, 42, 4.5);
    if (type === 'meteor') {
      this.burst(x, z, 0xff4841, 1.85, 36);
      this.shake = 0.13;
    }
    if (type === 'splash' && this.splashCooldown <= 0) {
      this.burst(x, z, 0xffac20, 0.65, 9);
      this.splashCooldown = 0.055;
    }
    if (type === 'pick' || type === 'block') this.burst(x, z, 0x60ffff, 1.3, 36);
    if (type === 'orbital') {
      this.strike = { x, z, life: 0.45 };
      this.shake = 0.25;
      this.burst(x, z, 0xffd747, 2, 64);
    }
    if (
      (type === 'chain' || type === 'bounce' || type === 'shard' || type === 'plasma') &&
      this.arcs.length < 32
    ) {
      this.arcs.push({ x, z, target: val, type, chain: type === 'chain' || type === 'plasma', life: 0.18 });
      if (type === 'shard') this.burst(val.x, val.z, 0x68eeff, 0.52, 3);
    }
    if (type === 'phase' || type === 'blink') {
      this.burst(x, z, this.roster.bosses[val].color, 2, 58, 2);
      this.shake = 0.16;
    }
    if (type === 'elite' || type === 'dash') this.burst(x, z, 0xffd359, 1, 18);
    if (type === 'terrain') {
      this.terrain = { lanes: val, life: 0.36 };
      for (const lane of val) this.burst(lane.x, 1.6, this.railColor, 1.36, 20);
    }
    if (type === 'beam') {
      if (!this.beam) this.beam = { lanes: [], life: 0.27 };
      this.beam.lanes.push({ x, width: val });
    }
    if (type === 'hit' && kind === 7 && this.airHits.length < 8) {
      this.airHits.push({ x, z, life: 0.13 });
      this.burst(x, z, 0xff58cb, 0.6, 6, 3.15);
    }
    if (
      type === 'hit' &&
      this.texts.n < (critical ? 14 : 9) &&
      (critical || kind === 3 || Math.random() < 0.42)
    ) {
      for (let i = 0; i < this.texts.n; i++) {
        const old = this.texts.items[i];
        if (
          old.critical === critical &&
          old.life > 0.4 &&
          Math.abs(old.x - x) < (critical ? 2.8 : 1.65) &&
          Math.abs(old.z - z) < 3.5
        ) {
          old.label += val;
          return;
        }
      }
      const p = this.texts.take();
      if (p)
        Object.assign(p, {
          x: x + Math.random() - 0.5,
          z,
          y: kind === 3 ? 4.7 : kind === 7 ? 3.9 : z > 14 ? 2.7 : 2,
          life: critical ? 0.67 : 0.55,
          critical,
          label: val,
        });
    }
    if (type === 'hurt') {
      this.hitSide = Math.abs(kind) > 0.3 ? Math.sign(kind) : 0;
      this.hit = 0.42;
      this.shake = 0.2;
      this.burst(x, z, 0xff2456);
    }
    if (type === 'reward' || type === 'boom' || type === 'kill') {
      const big = type === 'kill' && val === 3;
      if (big) {
        this.impact = { x, z, life: 0.56 };
        this.texts.clear();
        // Keep room for the finishing burst even at the particle limit.
        this.particles.n = Math.min(290, this.particles.n);
        this.burst(x, z, 0xffd661, 2.1, 120, 2);
        this.burst(x, z, 0xff438b, 3.8, 60, 1.7);
      }
      if (type === 'kill' && kind >= 0 && !big) {
        const crowded = this.particles.n > 110;
        const tint = [0xffde55, 0xff9832, 0x71ddff, 0x28fff2, 0xff4229][kind];
        const from = this.particles.n;
        this.burst(x, z, tint, [0.78, 0.64, 1.3, 1, 1.45][kind], crowded ? 4 : [9, 7, 15, 11, 19][kind]);
        for (let i = from; i < this.particles.n; i++) {
          const p = this.particles.items[i];
          if (kind === 1) {
            p.vz += 5;
            p.life *= 0.65;
          }
          if (kind === 2) {
            p.vx *= 1.6;
            p.vy *= 0.52;
          }
          if (kind === 3) {
            p.vx *= 0.24;
            p.vz *= 0.2;
            p.vy += 4;
          }
        }
        return;
      }
      const scale = big ? 3 : type === 'kill' ? 1 : 1.55;
      if (big || type !== 'kill')
        this.shake = Math.max(this.shake, big ? 0.58 : type === 'boom' && val === 1 ? 0.06 : 0.16);
      const crowded = this.particles.n > 95;
      this.burst(
        x,
        z,
        0xff7626,
        crowded && !big ? scale * 0.75 : scale,
        big ? 110 : type === 'kill' ? (crowded ? 4 : 12) : crowded ? 8 : 25,
      );
    }
    if (type === 'gate') {
      for (let j = 0; j < 12; j++)
        this.burst(x + (Math.random() - 0.5) * val.w, z, gateColors[val.kind][1], 0.86, 5, 0);
    }
  }
  drawSkills(run, dt) {
    const g = this.hud;
    g.save();
    g.globalCompositeOperation = 'lighter';
    this.coinDelay -= dt;
    if (this.loot.n) {
      if (this.walletWidth !== this.width || this.walletHeight !== this.height) {
        const rect = document.querySelector('.wallet svg').getBoundingClientRect();
        this.walletTarget = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        this.walletWidth = this.width;
        this.walletHeight = this.height;
      }
      g.save();
      g.globalCompositeOperation = 'source-over';
      for (let i = this.loot.n - 1; i >= 0; i--) {
        const p = this.loot.items[i],
          t = (p.t += dt * 1.65);
        if (t >= 1) {
          this.loot.remove(i);
          continue;
        }
        const x = p.x + (this.walletTarget.x - p.x) * t * t,
          y = p.y + (this.walletTarget.y - p.y) * t - 60 * Math.sin(t * Math.PI);
        g.fillStyle = '#ffbd17';
        g.strokeStyle = '#fff4a8';
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(x, y, p.size * (0.25 + 0.75 * Math.abs(Math.cos(t * 10))), p.size, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.restore();
    }
    this.splashCooldown -= dt;
    for (let i = this.airHits.length - 1; i >= 0; i--) {
      const a = this.airHits[i];
      if ((a.life -= dt) <= 0) {
        this.airHits.splice(i, 1);
        continue;
      }
      const { x, y } = this.project(a.x, 1.1, a.z - 3.3),
        end = this.project(a.x, 3.15, a.z);
      g.globalAlpha = a.life / 0.13;
      g.strokeStyle = '#ffeca1';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(end.x, end.y);
      g.stroke();
    }
    if (this.pulse) {
      const a = this.pulse,
        center = this.project(run.x, 0.18, 0);
      g.globalAlpha = a.life / 0.8;
      g.lineWidth = 4;
      g.strokeStyle = a.color;
      for (let j = 0; j < 2; j++) {
        const size = this.height * (0.8 - a.life) * (0.34 + j * 0.17);
        g.beginPath();
        g.ellipse(center.x, center.y, size, size * 0.37, 0, 0, Math.PI * 2);
        g.stroke();
      }
      if ((a.life -= dt) <= 0) this.pulse = null;
    }
    for (const m of run.meteors) {
      const { x, y } = this.project(m.x, 0, m.z),
        r = (2.35 * this.height) / (11 + m.z);
      g.globalAlpha = 0.78;
      g.strokeStyle = '#ff623c';
      g.lineWidth = 2.4;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2);
      g.stroke();
      const f = m.left / m.delay,
        mx = x + f * this.height * 0.18,
        my = y - f * this.height * 0.65;
      const size = Math.max(6, r * 0.17);
      g.save();
      g.translate(mx, my);
      g.rotate(0.27);
      const trail = g.createLinearGradient(0, 0, 0, -size * 9);
      trail.addColorStop(0, '#fff6b8');
      trail.addColorStop(0.24, '#ff6526');
      trail.addColorStop(1, '#ed104000');
      g.fillStyle = trail;
      g.beginPath();
      g.moveTo(-size, 0);
      g.lineTo(0, -size * 9);
      g.lineTo(size, 0);
      g.fill();
      const core = g.createRadialGradient(0, 0, 0, 0, 0, size * 2.7);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.23, '#fffa94');
      core.addColorStop(0.38, '#ff7b08');
      core.addColorStop(1, '#fb261000');
      g.fillStyle = core;
      g.fillRect(-3 * size, -3 * size, 6 * size, 6 * size);
      g.restore();
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      if ((a.life -= dt) <= 0) {
        this.arcs.splice(i, 1);
        continue;
      }
      const { x, y } = this.project(a.x, 1, a.z);
      const end = this.project(a.target.x, 1, a.target.z);
      g.globalAlpha = a.life / 0.18;
      g.strokeStyle = { chain: '#70ecff', bounce: '#ffb765', shard: '#84dbff', plasma: '#d07aff' }[a.type];
      g.lineWidth = a.type === 'plasma' ? 5 : a.chain ? 3 : a.type === 'shard' ? 2.6 : 1.6;
      g.beginPath();
      g.moveTo(x, y);
      if (a.chain)
        for (let k = 1; k < 6; k++)
          g.lineTo(
            x + ((end.x - x) * k) / 6 + Math.sin(k * 7.9) * 5,
            y + ((end.y - y) * k) / 6 + Math.cos(k * 10) * 6,
          );
      g.lineTo(end.x, end.y);
      g.stroke();
    }
    if (this.strike) {
      const s = this.strike;
      const { x, y } = this.project(s.x, 0, s.z),
        r = (4 * this.height) / (s.z + 11);
      g.globalAlpha = s.life / 0.45;
      const beam = g.createLinearGradient(x - r * 0.5, 0, x + r * 0.5, 0);
      for (const [k, col] of [
        [0, '#ff912500'],
        [0.46, '#ffcf52'],
        [0.5, 'white'],
        [0.54, '#ffcf52'],
        [1, '#ff912500'],
      ])
        beam.addColorStop(k, col);
      g.fillStyle = beam;
      g.fillRect(x - r * 0.5, 0, r, y);
      g.beginPath();
      g.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
      g.strokeStyle = '#ffcb53';
      g.lineWidth = 4;
      g.stroke();
      if ((s.life -= dt) <= 0) this.strike = null;
    }
    if (run.vortex) {
      const v = run.vortex,
        { x, y } = this.project(v.x, 0.85, v.z);
      const r = (2.3 * this.height) / (v.z + 11);
      g.translate(x, y);
      g.scale(r, r * 0.62);
      g.rotate(run.time * 5);
      g.globalAlpha = Math.min(1, v.life * 3);
      g.globalCompositeOperation = 'source-over';
      g.beginPath();
      g.arc(0, 0, 0.54, 0, Math.PI * 2);
      g.fillStyle = '#100725';
      g.fill();
      g.globalCompositeOperation = 'lighter';
      g.lineWidth = 0.055;
      for (let j = 0; j < 7; j++) {
        g.beginPath();
        g.arc(0, 0, 0.53 + j * 0.14, j, j + 3.8);
        g.strokeStyle = j % 2 ? '#bd65ff' : '#7a56ff';
        g.stroke();
      }
    }
    g.restore();
  }
  // Reuse the game meshes to render the field guide without replacing the paused frame.
  portrait(type, variant = 0) {
    this.portraits ??= new Map();
    const key = type + ':' + variant;
    if (this.portraits.has(key)) return this.portraits.get(key);
    const stage = new T.Scene(),
      size = type === -1 ? 320 : 144,
      target = new T.WebGLRenderTarget(size, size);
    target.texture.colorSpace = T.SRGBColorSpace;
    const span =
      type === 3 ? (this.outbreak ? (variant === 3 ? 2.12 : 1.68) : variant === 3 ? 1.83 : 1.42) : 1.42;
    const camera = new T.OrthographicCamera(-span, span, span, -span, 0.01, 20);
    const y = type === 7 ? 0 : this.outbreak && type === 3 ? 1.4 : 1.15;
    camera.position.set(1.9, 1.35 + y, type === 7 ? 6 : -6);
    camera.lookAt(0, y, 0);
    const add = (batch, x, h) => {
      const mesh = new T.Mesh(batch.geometry, batch.material);
      mesh.position.set(x, h, 0);
      stage.add(mesh);
    };
    if (type === 7) {
      add(this.drones, 0, 0);
      if (!this.outbreak)
        for (const s of [-1, 1]) {
          const rotor = new T.Mesh(this.blocks.geometry, this.blocks.material);
          rotor.position.set(0.94 * s, 0.32, 0);
          rotor.scale.set(1.1, 0.035, 0.15);
          stage.add(rotor);
        }
    } else {
      const [body, leg] =
        type === -1
          ? this.commanders[variant]
          : type === 3
            ? this.bossModels[variant]
            : this.robots[type + 1];
      add(body, 0, 0);
      add(leg, -0.2, 0.64);
      add(leg, 0.2, 0.64);
    }
    if (this.outbreak && (type === 7 || (type === 3 && variant === 3))) {
      const dragon = type === 3,
        wing = dragon ? this.wyvernWings : this.batWings;
      for (const side of [0, Math.PI]) {
        const mesh = new T.Mesh(wing.geometry, wing.material);
        mesh.position.set(0, dragon ? 1.354 : -0.086, dragon ? 0.289 : -0.035);
        mesh.rotation.y = side;
        stage.add(mesh);
      }
    }
    const pixels = new Uint8Array(size * size * 4),
      gl = this.gl;
    const prior = gl.getRenderTarget(),
      clear = gl.getClearColor(new T.Color()),
      alpha = gl.getClearAlpha();
    try {
      gl.setRenderTarget(target);
      gl.setClearColor(0, 0);
      gl.render(stage, camera);
      gl.readRenderTargetPixels(target, 0, 0, size, size, pixels);
    } finally {
      gl.setRenderTarget(prior);
      gl.setClearColor(clear, alpha);
      target.dispose();
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'),
      img = ctx.createImageData(size, size);
    for (let i = 0; i < size; i++)
      img.data.set(pixels.subarray(i * size * 4, (i + 1) * size * 4), (size - 1 - i) * size * 4);
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL();
    this.portraits.set(key, url);
    return url;
  }
  track(dist) {
    this.road.material.map.offset.y = dist / 12.4;
    if (this.theme >= 10) Worlds.scenery(this, dist);
    for (let s of [-1, 1]) {
      this.put(this.blocks, s * 6.28, 0.14, 48, 0.36, 0.33, 113, 0x211844);
      this.put(this.blocks, s * 6.23, 0.31, 48, 0.21, 0.062, 113, this.railColor);
      this.put(this.blocks, s * 6.23, 0.351, 48, 0.065, 0.028, 113, 0xffedff);
      for (let j = 0; j < 27; j++) {
        const z = j * 4 - (dist % 4) - 4;
        this.put(this.blocks, s * 6.36, 0.41, z, 0.36, 0.58, 1.22, 0x302264);
        this.put(this.blocks, s * 6.36, 0.72, z, 0.27, 0.065, 1.12, 0x4eedff);
        this.put(this.glows, s * 6.36, 0.74, z, 1.55, 0.62, 1, 0x136bff);
        this.put(this.reflections, s * 5.96, 0.012, z, 2.4, 5, 1, 0x6a174b, -Math.PI / 2);
      }
      if (this.theme >= 10) continue;
      for (let j = 0; j < 10; j++) {
        const z = j * 11 - ((dist + (s === 1 ? 2 : 6)) % 11);
        if (this.outbreak) {
          const size = 1 + 0.088 * Math.sin(j * 11 + s);
          this.put(this.trees, s * 9.31, -1.7, z, size, size, size, 0xffffff, 0, s * 0.32);
        } else if (this.theme === 0 || this.theme === 3 || this.theme === 5) {
          this.put(this.palms, s * 8.6, -1.6, z, 1.08, 1.12, 1.1, 0xffffff, 0, s * 0.27);
        } else if (this.theme === 6 || this.theme === 7) {
          // Faceted crystal outcrops.
          for (let k = 0; k < 3; k++) {
            const tilt = s * (k - 1) * 0.27;
            this.put(
              this.blocks,
              s * (10 + k * 1.35),
              -0.6,
              z + k,
              1.9,
              10 - k,
              2,
              0x241e58,
              0,
              k * 0.46,
              tilt,
            );
            this.put(
              this.blocks,
              s * (10 + k * 1.35) - Math.cos(k * 0.46) * Math.sin(tilt) * (5 - k / 2),
              -0.6 + Math.cos(tilt) * (5 - k / 2),
              z + k - Math.sin(k * 0.46) * Math.sin(tilt) * (5 - k / 2),
              1.94,
              0.18,
              2.1,
              this.railColor,
              0,
              k * 0.46,
              tilt,
            );
          }
        } else {
          // Neon bridge pylons. Keep the crosspieces outside the combat lanes.
          const slope = this.theme === 9 ? 0.42 : 0.18;
          this.put(this.blocks, s * 9, 0, z, 1.35, 12, 1.4, 0x161645, 0, 0, s * slope);
          this.put(this.blocks, s * 9, 0, z - 0.72, 0.14, 11.8, 0.05, this.railColor, 0, 0, s * slope);
          for (let h = 0; h < 3; h++)
            this.put(
              this.blocks,
              s * (9 - Math.sin(slope) * (4 + h * 0.6)),
              Math.cos(slope) * (4 + h * 0.6),
              z,
              1.42,
              0.16,
              1.48,
              this.railColor,
              0,
              0,
              s * slope,
            );
        }
        this.put(this.blocks, s * 7.14, -1, z, 0.16, 8.8, 0.22, 0x1d1747);
        this.put(this.blocks, s * 7.14, 2.22, z, 0.11, 2.14, 0.24, this.railColor);
        this.put(this.glows, s * 7.14, 2.22, z, 0.89, 4.6, 1, this.railColor);
      }
    }
  }
  robot(type, x, z, phase, scale, flash = 0, lean = 0, variant = 0, altitude = 0, rush = 0) {
    const commander = type === -1 && variant > 0;
    const [body, leg] = commander
        ? this.commanders[variant - 1]
        : type === 3
          ? this.bossModels[variant]
          : this.robots[type + 1],
      ally = type === -1;
    const tint = flash > 0 ? this.color.setRGB(2.4, 2.8, 3.2) : 0xffffff;
    const y = (0.105 + 0.078 * Math.sin(phase * 2)) * scale + altitude;
    const yaw = ally ? -lean * 0.26 : Math.PI + Math.sin(phase) * 0.1;
    const shamble = this.outbreak && !ally && type !== 3;
    this.put(
      body,
      x,
      y,
      z,
      scale,
      scale,
      scale,
      tint,
      shamble ? -0.13 + 0.055 * Math.cos(phase) : -0.07 + rush * 0.36,
      yaw,
      shamble ? 0.104 * Math.sin(phase) : -lean * 0.18,
    );
    for (const s of [-1, 1]) {
      this.put(
        leg,
        x + 0.204 * s * scale,
        y + 0.637 * scale,
        z,
        scale,
        scale,
        scale,
        tint,
        s * Math.sin(phase) * 0.81,
        yaw,
      );
    }
    this.put(this.shadows, x, 0.016, z, 2.38 * scale, 1.32 * scale, 1, 0x01031b, -Math.PI / 2);
    if (this.outbreak && !ally) return;
    if (ally) {
      this.put(this.reflections, x, 0.018, z, 1.8 * scale, 3.9 * scale, 1, 0x064caa, -Math.PI / 2);
      if (!this.outbreak)
        this.put(
          this.glows,
          x + 0.22 * lean,
          y + 1.6 * scale,
          z - 0.47 * scale,
          1.3 * scale,
          0.44 * scale,
          1,
          commander ? Flow.captains[variant - 1].color : 0x0b9eff,
        );
    } else {
      const color =
        type === 3 ? this.roster.bosses[variant].color : type >= 4 ? Flow.enemies[type].color : 0xff4b17;
      this.put(this.glows, x, y + 1.59 * scale, z - 0.54 * scale, 1.2 * scale, 0.34 * scale, 1, color);
    }
  }
  enemy(run, e) {
    const { x, z, type } = e,
      t = run.time;
    const { color } = Flow.enemies[type];
    const scale = Flow.enemies[type].scale * (e.mini ? 1.86 : e.mutation ? 1.32 : type < 2 ? 1.12 : 1);
    const boss = type === 3,
      drone = type === 7;
    const y = drone
      ? 3.15 + 0.22 * Math.sin(t * 5 + e.phase)
      : boss && e.variant === 3
        ? 0.64 + 0.35 * Math.sin(t * 4)
        : 0;
    if (this.outbreak && (drone || (boss && e.variant === 3))) {
      const k = drone ? 1 : scale,
        wings = drone ? this.batWings : this.wyvernWings;
      const height = drone ? y - 0.086 : y + (1.46 + 0.078 * Math.sin((e.phase + t * 4) * 2)) * k;
      const flap = Math.sin(t * (drone ? 13 : 4) + e.phase) * 0.38 - 0.12;
      for (const angle of [0, Math.PI])
        this.put(wings, x, height, z + (drone ? 0.035 : 0.33 * k), k, k, k, 0xffffff, 0, angle, flap);
    }
    if (drone) {
      this.put(this.drones, x, y, z, 1, 1, 1, 0xffffff, 0, 0, 0.14 * Math.cos(t * 3 + e.phase));
      this.put(this.shadows, x, 0.016, z, 2.4, 1.3, 1, 0x01031b, -Math.PI / 2);
      if (!this.outbreak)
        for (const s of [-1, 1]) {
          this.put(this.blocks, x + s * 0.94, y + 0.32, z, 1.22, 0.037, 0.14, 0xff93ef, 0, t * 24 * s);
          this.put(this.glows, x + s * 0.94, y - 0.4, z, 0.66, 1.1, 1, color);
        }
      this.put(this.rings, x, 0.04, z, 0.66, 0.66, 1, color, -Math.PI / 2);
      if (run.warning?.owner === e) this.put(this.glows, x, y, z - 0.58, 1.9, 1.6, 1, 0xff182c);
    } else {
      this.robot(
        type,
        x,
        z,
        e.phase + t * (boss ? 4 : type === 1 ? 15 : 9),
        scale,
        e.flash,
        e.dash > 0 ? 0.6 : 0,
        e.variant,
        y,
        boss && run.warning?.spell === 'charge'
          ? Math.min(1, (run.warning.duration - run.warning.time) * 3)
          : 0,
      );
    }
    if (type === 4) {
      if (!e.escort)
        this.put(this.rings, x, 0.045, z, Flow.shieldRadius, Flow.shieldRadius, 1, color, -Math.PI / 2);
      this.put(this.bubbles, x, 1, z, 1.03, 1.23, 1.03, color);
      if (e.escort && run.boss) {
        const dx = run.boss.x - x,
          dz = run.boss.z - z;
        this.put(
          this.blocks,
          x + dx / 2,
          1.46,
          z + dz / 2,
          0.055,
          0.055,
          Math.hypot(dx, dz),
          color,
          0,
          -Math.atan2(dx, dz),
        );
      }
    }
    if (e.mutation || e.mini) {
      const tint = e.mini ? '#ffcd5b' : Flow.mutations[e.mutation][1];
      this.put(this.rings, x, 0.09, z, scale, scale, 1, tint, -Math.PI / 2);
      this.put(this.glows, x, scale * 1.22, z + 0.3, scale * 3, scale * 3, 1, tint);
      if (e.armor) this.put(this.bubbles, x, scale, z, scale, scale * 1.27, scale, tint);
      if (e.mini)
        for (let i = 0; i < 5; i++) {
          const a = t * 1.7 + i * Math.PI * 0.4;
          this.put(
            this.blocks,
            x + Math.sin(a) * 1.32,
            4.76,
            z + Math.cos(a) * 1.32,
            0.32,
            0.62,
            0.32,
            tint,
            0,
            a,
            0.55,
          );
        }
    }
    if (run.freezeTime > 0 && !boss && !e.mini && z < 26)
      this.put(this.rings, x, 0.14, z, scale * 0.68, scale * 0.68, 1, 0x66eeff, -Math.PI / 2);
    if (type === 6 && !e.mini) {
      this.put(this.rings, x, 2.82, z, 0.52, 0.52, 1, 0xffda30, -Math.PI / 2);
      if (e.dash > 0.36) {
        this.put(this.blocks, (e.dashX + x) / 2, 0.1, z, Math.abs(x - e.dashX) + 0.4, 0.06, 0.22, color);
        this.put(this.glows, x, 1, z - 0.5, 3, 3, 1, color);
      }
    }
    const guard = run.protectedBy(e);
    if (boss) {
      const hue = this.roster.bosses[e.variant].color;
      if (guard) this.put(this.bubbles, x, 2.4, z, 3.3, 3.2, 2.3, 0x4becff);
      if (e.variant === 4 || e.stage === 2) {
        const r = e.variant === 4 ? 3.75 : 3.35;
        this.put(this.rings, x, 2.95 + y, z + 0.85, r, r, 1, hue);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + t * (e.stage === 2 ? 1.7 : 0.6);
          this.put(
            this.blocks,
            x + r * Math.cos(a),
            2.95 + y + r * Math.sin(a),
            z + 0.85,
            0.3,
            0.3,
            0.3,
            hue,
            a,
            0,
            a,
          );
        }
      }
      if (e.stage === 2) this.put(this.reflections, x, 0.045, z, 8, 7, 1, hue, -Math.PI / 2);
      if (e.exposed > 0) {
        this.put(this.rings, x, 0.09, z, 2.7, 2.7, 1, 0x55ffbc, -Math.PI / 2);
        this.put(this.reflections, x, 0.075, z, 6, 6, 1, 0x16e589, -Math.PI / 2);
      }
    } else if (e.mutation && z < 26) {
      const m = Flow.mutations[e.mutation],
        h = scale * (type === 6 ? 2.95 : 2.55);
      this.bar(e, h, 1.4, m[1]);
      const v = this.project(x, h, z),
        ctx = this.hud;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = m[1];
      ctx.strokeStyle = '#150e30';
      ctx.lineWidth = 3;
      ctx.font = '900 ' + Math.max(12, Math.min(18, (this.height * 0.45) / (z + 12))) + 'px Heavy';
      const glyph = { explosive: '✹', regen: '+', summon: '◆', armored: '⬟' }[e.mutation];
      const text =
        z < 15 && !run.warning && run.enemies.n < 55
          ? { explosive: 'BOOM', regen: 'HEAL', summon: 'CALL', armored: 'ARMOR' }[e.mutation]
          : glyph;
      const maxWidth = (this.height * 1.25) / (z + 12);
      ctx.strokeText(text, v.x, v.y - 5, maxWidth);
      ctx.fillText(text, v.x, v.y - 5, maxWidth);
      ctx.restore();
    } else if (!e.mini && (e.hp < e.max || z < 9 || (type >= 4 && type !== 8))) {
      // Prioritize nearby and special enemies over distant overlapping bars.
      if (z > 6 && (type < 2 || type === 8) && (run.warning || run.enemies.n > 55)) return;
      if (z > 22 && (type === 2 || type === 5)) return;
      this.bar(
        e,
        drone ? y + 0.86 : scale * (type === 6 ? 2.95 : 2.55),
        type === 6 ? 1.7 : 1,
        guard ? '#59efff' : type >= 4 ? color : '#ff496a',
      );
    }
  }
  gate(g, squad = 0, run = null) {
    const alternate =
      (g.kind === 'berserker' && squad < 3) || (g.kind === 'evolution' && run?.evolved[run.gun]);
    const excess = g.kind === 'add' ? Math.max(0, squad + g.value - 15) : 0;
    const rate = excess && run?.goldTime > 0 ? 2 : 1;
    const key = g.kind + g.value + g.w + this.menu + excess + rate + !!alternate;
    let mesh = this.gateBatches[key];
    if (!mesh)
      mesh = this.gateBatches[key] = this.batch(
        new T.PlaneGeometry(),
        {
          map: gateArt(g.kind, g.value, g.w > 4, this.menu, excess, rate, alternate),
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        },
        4,
        3,
      );
    const color = gateColors[g.kind][0],
      h = g.w > 4 ? 3.58 : 3.15;
    this.put(mesh, g.x, h * 0.45, g.z, g.w * 1.073, h, 1, g.flash > 0 ? 0xffffff : 0xefefef);
    this.put(this.reflections, g.x, 0.026, g.z, g.w * 1.52, 6, 1, color, -Math.PI / 2);
    this.put(this.glows, g.x, 0.06, g.z, g.w * 1.22, 1.1, 1, color);
    if (g.flash > 0) this.put(this.glows, g.x, 1, g.z - 0.1, 2.8, 2, 1, 0x59ddff);
    for (let s of [-1, 1]) {
      this.put(this.blocks, g.x + s * g.w * 0.46, 0.16, g.z, 0.32, 0.32, 0.64, 0x302659);
      this.put(this.glows, g.x + s * g.w * 0.46, h * 0.846, g.z - 0.1, 1.25, 1.25, 1, color);
    }
  }
  tracer(x, z, gun, vx = 0, density = 1, evolved = false, pulse = false) {
    const color = evolved
        ? Flow.evolutions[gun].color
        : [0xffeb69, 0xffb33e, 0xff7b33, 0x42ffff, 0xff6540][gun],
      len = evolved ? [1.3, pulse ? 2 : 0.78, 0.52, 4.6, 2.1][gun] : [0.94, 1.15, 0.66, 3, 1.35][gun],
      r = evolved ? [0.073, pulse ? 0.12 : 0.066, 0.126, 0.091, 0.2][gun] : gun === 4 ? 0.17 : 0.068;
    const width = r * Math.sqrt(density),
      length = len * density;
    this.put(
      this.trails,
      x,
      1.1,
      z,
      width,
      width,
      length,
      evolved ? [0x96ffde, 0xffc239, 0xa7efff, 0xf4bcff, 0xff9666][gun] : gun === 3 ? 0xc7ffff : 0xfff9c2,
      0,
      -vx / Flow.weapons[gun].speed,
    );
    this.put(this.glows, x, 1.1, z, (0.39 + 2 * r) * density, length * 1.25, 1, color, -1.05, 0, -vx * 0.026);
  }
  project(x, y, z) {
    const v = this.v.set(x, y, -z).project(this.camera);
    v.x = (v.x + 1) * this.width * 0.5;
    v.y = (1 - v.y) * this.height * 0.5;
    return v;
  }
  bar(e, height, width, color) {
    const g = this.hud,
      v = this.project(e.x, height, e.z),
      w = (width * this.height) / (10 + e.z),
      h = Math.max(2, w * 0.11);
    if (e.z > 40) return;
    g.fillStyle = '#120e35';
    g.fillRect(v.x - w / 2 - 1, v.y - 1, w + 2, h + 2);
    g.fillStyle = color;
    g.fillRect(v.x - w / 2, v.y, (w * e.hp) / e.max, h);
    if (e.armor) {
      g.fillStyle = 'white';
      g.fillRect(v.x - w / 2, v.y + h + 1, (w * e.armor) / (e.max * 0.65), 2);
    }
  }
  barrelLabel(b, run) {
    if (b.z < 1 || b.z > 28 || run.warning || (this.width < 480 && b.z > 20)) return;
    const g = this.hud,
      { x, y } = this.project(b.x, 2.12, b.z);
    const size = Math.max(12, Math.min(this.height * 0.019, this.width * 0.032));
    const rate = run.goldTime > 0 ? 2 : 1;
    const extra = Math.max(0, run.squad + 3 - 15);
    const label =
      b.kind === 'weapon'
        ? ['', 'Machine guns', 'Shotguns', 'Lasers', 'Rockets'][b.gun]
        : b.kind === 'power'
          ? '+25% damage'
          : b.kind === 'coins'
            ? '+' + 30 * rate + ' coins'
            : extra
              ? (extra < 3 ? '+' + (3 - extra) + ' squad · ' : '') +
                '+' +
                extra * Flow.recruitValue * rate +
                ' coins'
              : '+3 recruits';
    const tone =
      b.kind === 'weapon'
        ? '#ffc547'
        : b.kind === 'power'
          ? '#ff88e4'
          : b.kind === 'coins' || run.squad === 15
            ? '#ffe461'
            : '#7affbe';
    g.save();
    g.font = 'italic 900 ' + size + 'px Display';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const text = label.toUpperCase(),
      w = g.measureText(text).width + size,
      h = size * 1.35;
    const cx = Flow.clamp(x, w / 2 + 4, this.width - w / 2 - 4);
    g.fillStyle = '#0b092df2';
    g.beginPath();
    g.roundRect(cx - w / 2, y - h, w, h, size * 0.23);
    g.fill();
    g.strokeStyle = tone;
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = tone;
    g.fillText(text, cx, y - h * 0.47);
    g.restore();
  }
  // Match each effect to the simulation clock so pauses and low frame rates
  // cannot move a visible attack ahead of its collision.
  spellFX(w, t) {
    const b = w.owner,
      lane = w.lanes[0],
      p = w.active ? 1 : 1 - w.time / w.duration;
    const phase = b.phase + 4 * t,
      bob = 2.34 * (0.105 + 0.078 * Math.sin(2 * phase));
    const glow = (x, y, z, r, color) => this.put(this.glows, x, y, z, r, r, 1, color);
    const orb = (x, y, z, r, color) => this.put(this.magic, x, y, z, r, r, r, color, t * 2, t * 3);
    const ground = (x, z, r, color) => this.put(this.rings, x, 0.141, z, r, r, 1, color, -Math.PI / 2);
    if (w.spell === 'charge') {
      const dashing = w.startZ !== undefined;
      this.put(this.bubbles, b.x, 2.4, b.z, 2.98, 2.75, 2.84, 0xff9430);
      for (const s of [-1, 1]) {
        glow(b.x + s * 2.35, bob + 5.9, b.z - 1.6, 1.8 + p, 0xff6e14);
        for (let i = 0; i < 9; i++) {
          const u = (t * 2 + i / 9) % 1;
          const x = b.x + s * (1.12 + u * 0.88);
          this.put(
            this.magic,
            x,
            0.12 + u * u,
            b.z + u * (dashing ? 9 : 2),
            0.19,
            0.15,
            dashing ? 1.54 : 0.29,
            i % 2 ? 0xff6623 : 0xffcb58,
            t * 0.1,
          );
        }
      }
      return;
    }
    if (w.spell === 'gaze') {
      const y = bob + 4.64,
        z = b.z - 2.59;
      glow(b.x, y, z, 1.5 + 3 * p, 0xeeff25);
      orb(b.x, y, z, 0.14 + 0.26 * p, 0xffffbf);
      if (!w.active) {
        this.put(this.rings, b.x, y, z, 0.45 + 0.98 * (1 - p), 0.45 + 0.98 * (1 - p), 1, 0xf5ff61);
        this.bar({ x: b.x, z: b.z, hp: w.guard, max: w.maxGuard }, 3, 2.9, '#f1ff62');
        return;
      }
      const end = w.beam.x;
      for (let j = 0; j <= 54; j++) {
        const f = j / 54,
          x = b.x + (end - b.x) * f,
          h = y * (1 - f) + 0.14,
          d = z * (1 - f);
        orb(x, h, d, 0.235 + 0.04 * Math.sin(t * 35 + j), 0xfaff9f);
        if (j % 2 === 0) glow(x, h, d, 1.15, 0x85e900);
      }
      this.put(this.blocks, end, 0.16, 0, w.beam.width, 0.18, 2.2, 0xeaff43);
      ground(end, 0, w.beam.width / 2, 0xffffff);
      glow(end, 0.34, 0, 3.8, 0xddff18);
      return;
    }
    if (w.spell === 'venom') {
      for (let i = 0; i < 3; i++) {
        const l = w.lanes[i],
          s = i - 1,
          r = l.width / 2;
        ground(l.x, 0, r, 0x9cff36);
        if (!w.active) {
          const u = Math.max(0, (p - 0.27) / 0.73);
          for (let j = 0; j < 7; j++) {
            const f = Math.max(0, u - j * 0.023);
            const x = (b.x + s * 1.9) * (1 - f) + l.x * f,
              y = (bob + (s ? 4 : 5)) * (1 - f) + 8 * f * (1 - f) + 0.21;
            const z = (b.z - (s ? 1.95 : 3.1)) * (1 - f);
            orb(x, y, z, j ? 0.32 - j * 0.038 : 0.45, j ? 0x12d87f : 0xbaff2d);
            if (!j) glow(x, y, z, 2.12, 0x73f721);
          }
        } else {
          this.put(this.magic, l.x, 0.112, 0, r, 0.12, 1.54, 0x38dc51);
          this.put(this.reflections, l.x, 0.18, 0, 3 * r, 4.2, 1, 0x69ff07, -Math.PI / 2);
          for (let j = 0; j < 11; j++) {
            const f = (t * 1.72 + j * 0.236) % 1;
            orb(
              l.x + Math.sin(j * 4) * r * 0.69,
              0.21 + 0.64 * f,
              Math.cos(j * 2.42),
              0.15 * (1 - f),
              0xc7ff3c,
            );
          }
        }
      }
      return;
    }
    if (w.spell === 'fire') {
      const z = b.z - 3.1,
        y = bob + 4.78 + 0.35 * Math.sin(4 * t),
        radius = lane.width * 0.5;
      const front = w.active ? 1 : Flow.clamp((p - 0.64) / 0.36, 0, 1);
      glow(b.x, y, z, 1.8 + 2.42 * p, 0xff4b03);
      orb(b.x, y, z, 0.14 + 0.28 * p, 0xffd828);
      // Three layers of moving flame with a hot core and cooler edges.
      for (let j = 0; j < 140; j++) {
        const f = (j * 0.618034 + t * 1.63) % 1;
        if (f > front) continue;
        const angle = j * 1.712 + t * 4,
          outer = j % 3 !== 0;
        const x = b.x + (lane.x - b.x) * f + Math.sin(angle) * radius * f * (outer ? 0.74 : 0.29);
        const h = y * (1 - f) + 0.46 * f + Math.cos(angle) * f * 0.47;
        const d = z * (1 - f),
          r = 0.16 + f * (0.36 + 0.14 * Math.sin(j + t * 8));
        orb(x, h, d, r, outer ? (j % 2 ? 0xff4908 : 0xff801a) : 0xffe071);
        if (j % 5 === 0) glow(x, h, d, r * 4, 0xff5204);
      }
      if (w.active) {
        for (let i = 0; i < 21; i++) {
          const u = (t * 2.1 + i * 0.36) % 1,
            x = lane.x + radius * (i / 11 - 0.91),
            h = 0.67 + 1.23 * (1 - u);
          this.put(
            this.flames,
            x,
            h / 2,
            Math.cos(i * 2) * 0.49,
            0.38,
            h,
            0.41,
            i % 2 ? 0xff5816 : 0xffbf22,
            0,
            0,
            0.31 * Math.sin(i + t * 7),
          );
          glow(x, 0.44, 0, 1.72, 0xe73600);
        }
      }
      return;
    }
    if (w.spell === 'bite') {
      const side = [-1, 1, 0][w.head];
      const x = b.x + side * 1.9,
        y = bob + (side ? 3.07 : 4),
        z = b.z - (side ? 1.94 : 3);
      glow(x, y, z, 2.92, 0xff2863);
      const f = Flow.clamp((p - 0.42) / 0.55, 0, 1);
      for (const l of w.lanes) {
        const cx = x + (l.x - x) * f,
          cy = y * (1 - f) + 1.15 * f,
          cz = z * (1 - f);
        const radius = l.width * 0.46,
          opening = (1 - Math.max(0, (p - 0.8) * 5)) * 0.86;
        ground(l.x, 0, radius, 0xff617a);
        for (const s of [-1, 1]) {
          for (let j = -3; j <= 3; j++) {
            const a = j * radius * 0.3,
              h = cy + s * (opening + 0.29),
              d = cz + j * j * 0.061;
            orb(cx + a, h, d, 0.224, 0xb51743);
            const size = Math.abs(j) === 2 ? 0.82 : 0.48;
            this.put(
              this.flames,
              cx + a,
              h - s * size * 0.49,
              d - 0.074,
              0.154,
              size,
              0.16,
              0xffebaf,
              0,
              0,
              s === 1 ? Math.PI : 0,
            );
          }
          glow(cx, cy + s * opening, cz, 2.16, 0xff1839);
        }
      }
    }
  }
  draw(run, dt, menu, shake, finale = 0) {
    const theme = menu
      ? 0
      : run.mode === 3
        ? (Flow.routes[run.routeId]?.zone ?? 2)
        : run.mode === 0
          ? run.level - 1
          : run.mode === 1
            ? 1
            : 3;
    if (
      this.menu !== menu ||
      this.width !== innerWidth ||
      this.height !== innerHeight ||
      theme !== this.theme
    )
      this.resize(menu, theme);
    for (const b of this.batches) b.count = 0;
    const hud = this.hud;
    hud.clearRect(0, 0, this.width, this.height);
    this.clock += dt;
    const t = this.clock;
    this.shake = Math.max(0, this.shake - dt);
    this.hit = Math.max(0, this.hit - dt);
    this.flash -= dt;
    const zoom = 1 - (1 - finale) ** 3;
    if (finale) this.finaleTime += dt;
    const amount = shake ? this.shake * (finale ? 0.21 : 0.62) : 0;
    const rand = () => amount * (Math.random() - 0.5);
    this.camera.position.set(
      rand() + (menu ? 0 : run.x * 0.125),
      6.1 + rand() - zoom * 0.7,
      menu ? 10 : 11.55 + Math.max(0, run.squad - 4) * 0.068 - 2 * zoom,
    );
    this.camera.rotation.set(-this.pitch, 0, rand() * 0.082);
    this.camera.updateMatrixWorld();
    this.track(menu ? t * 2 : run.distance);
    if (this.impact) {
      const fx = this.impact;
      fx.life -= dt;
      const radius = (0.56 - fx.life) * 18;
      this.put(this.rings, fx.x, 1.6, fx.z, radius, radius, 1, 0xffdf77);
      this.put(this.rings, fx.x, 0.2, fx.z, radius * 1.6, radius * 1.6, 1, 0xff7299, -Math.PI / 2);
      this.put(this.glows, fx.x, 1.6, fx.z, fx.life * 20, fx.life * 18, 1, 0xff8024);
      if (fx.life <= 0) this.impact = null;
    }
    if (menu) {
      if (this.outbreak) this.robot(3, 0, 20, t * 3, 3.54);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 1.24 + Math.sin(j * 23 + i) * 0.16;
          this.robot(
            j % 3 === 2 ? 2 : this.outbreak && i % 4 === 0 ? 1 : 0,
            x,
            13 + j * 3 + 0.36 * Math.sin(t * 2 + i),
            t * 7 + j + i,
            j % 3 === 2 ? 1.19 : 1.02,
          );
        }
      this.gate({ x: -4, w: 4, z: 9, kind: 'add', value: 2 });
      this.gate({ x: 0, w: 4, z: 9, kind: 'multi', value: 3 });
      this.gate({ x: 4, w: 4, z: 9, kind: 'loss', value: 1 });
      for (let i = -1; i <= 1; i++) {
        const x = i * 1.88,
          z = i === 0 ? -0.74 : 1.08;
        this.robot(-1, x, z, t * 8 + i * 2, i === 0 ? 1.22 : 1.04, 0, 0, i === 0 ? run.data.captain + 1 : 0);
        for (let j = 0; j < 4; j++)
          this.tracer(x + 0.52 + i * 0.15, z + 1.44 + ((t * 17 + j * 3.2) % 12.8), 0);
        this.put(this.glows, x + 0.52, 1.11, z + 1.2, 0.82, 0.82, 1, 0xffb433);
      }
    } else {
      for (let i = 0; i < run.enemies.n; i++) {
        const e = run.enemies.items[i];
        if (e.hp <= 0) continue;
        this.enemy(run, e);
      }
      for (const b of run.barrels) {
        if (b.hp <= 0) continue;
        this.put(this.cans, b.x, 0, b.z, 1, 1, 1, b.flash > 0 ? 0xfffe99 : 0xffffff);
        this.put(this.bolts, b.x, 0.8, b.z - 0.67, 0.62, 0.62, 1);
        this.put(this.reflections, b.x, 0.018, b.z, 2.5, 2.7, 1, 0xbd4e04, -Math.PI / 2);
        this.bar(b, 1.93, 1.15, '#ffca44');
      }
      for (const g of run.gates) this.gate(g, run.squad, run);
      // Stable sampling keeps a shot visible across pool swaps, even when
      // thousands are in flight. All projectiles still simulate collisions.
      const density = Math.max(0.38, Math.min(1, Math.sqrt(88 / (run.shots.n || 1))));
      const fraction = (run.warning ? 160 : 325) / Math.max(1, run.shots.n);
      for (let i = 0; i < run.shots.n; i++) {
        const p = run.shots.items[i];
        if (fraction < 1 && Math.imul(p.tracerId, 2654435761) >>> 0 >= fraction * 4294967296) continue;
        this.tracer(
          p.x + p.vx * this.finaleTime,
          p.z + p.speed * this.finaleTime,
          p.gun,
          p.vx,
          density * (run.warning ? 0.78 : 1) * Math.min(1, (Flow.shotRange - p.z) / 3 + 0.12),
          p.evolved,
          p.pulse,
        );
      }
      if (run.warning) {
        const { time, duration, active, spell, spent } = run.warning;
        if (spell) this.spellFX(run.warning, run.time);
        if (run.warning.regional) Worlds.hazard(this, run.warning.lanes, time / duration, false);
        // The squad center, not the outer soldiers, determines a lane hit.
        const marked = !spent && run.warning.lanes.some((l) => Math.abs(run.x - l.x) < l.width / 2);
        const pointer = marked ? 0xff365a : 0x52ffbf;
        this.put(this.flames, run.x, 2.95, 0, 0.22, 0.38, 0.22, pointer, 0, 0, Math.PI);
        this.put(this.glows, run.x, 2.97, 0, 0.85, 0.85, 1, pointer);
        for (const { x, width } of run.warning.lanes) {
          this.put(
            this.warning,
            x,
            0.055,
            7,
            width,
            20,
            1,
            active
              ? spent
                ? 0x462e54
                : spell === 'venom'
                  ? 0x365a2d
                  : spell === 'fire'
                    ? 0xad270a
                    : 0x9b3632
              : Math.sin(time * 11) > 0
                ? 0xff1649
                : 0xd6063b,
            -Math.PI / 2,
          );
          for (const s of [-1, 1])
            this.put(this.blocks, x + (s * width) / 2, 0.067, 7, 0.053, 0.024, 20, 0xff4a63);
          if (active) continue;
          const front = 17 - 17 * (1 - time / duration);
          this.put(this.blocks, x, 0.085, front, width, 0.05, 0.22, 0xffde9c);
          for (let j = 0; j < 7; j++)
            for (const s of [-1, 1])
              this.put(
                this.blocks,
                x + s * 0.26,
                0.088,
                j * 2.7 - 1,
                0.64,
                0.04,
                0.11,
                0xff8094,
                0,
                s * 0.48,
              );
        }
      }
      if (this.terrain) {
        this.terrain.life -= dt;
        if (this.terrain.life <= 0) this.terrain = null;
        else Worlds.hazard(this, this.terrain.lanes, this.terrain.life / 0.36, true);
      }
      if (this.beam) {
        const { life } = this.beam;
        for (const { x, width } of this.beam.lanes) {
          const w = (width * life) / 0.27;
          this.put(this.blocks, x, 0.3, 7, w, 0.26, 20, 0xff4274);
          this.put(this.blocks, x, 0.48, 7, w * 0.52, 0.14, 20, 0xffecdf);
          this.put(this.reflections, x, 0.52, 7, w * 3, 26, 1, 0xff3159, -Math.PI / 2);
        }
        this.beam.life -= dt;
        if (this.beam.life <= 0) this.beam = null;
      }
      if (run.active > 0) {
        const color = run.leader.color;
        const radius = 1.4 + Math.min(1.7, run.squad * 0.145),
          center = -Math.floor(run.squad / 4) * 0.52;
        if (run.captain === 0)
          this.put(this.bubbles, run.x, 0.55, center, radius, 2.7, radius + 0.45, 0x21eaff);
        this.put(this.rings, run.x, 0.12, center, radius, radius, 1, color, -Math.PI / 2);
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + t * 3;
          const x = run.x + Math.cos(a) * radius,
            z = center + Math.sin(a) * radius;
          const h = run.captain === 1 ? ((k + t * 3) % 1) * 1.45 : 1 + Math.sin(a * 2) * 0.3;
          this.put(this.glows, x, h, z, 0.48, 0.68, 1, color);
          this.put(this.blocks, x, h, z, 0.055, run.captain === 1 ? 0.7 : 0.16, 0.07, color, 0, a, 0.25);
        }
      }
      let j = 0;
      for (const [offset, z] of Flow.slots[run.squad]) {
        const x = run.x + offset;
        this.robot(
          -1,
          x,
          z,
          run.time * 10 + j * 1.8,
          j === 0 ? 0.91 : 0.82,
          run.hitTime % 0.2 > 0.1 ? 1 : 0,
          run.velocity / 15,
          j++ === 0 ? run.captain + 1 : 0,
        );
        if (this.flash > 0)
          this.put(
            this.glows,
            x + 0.32,
            1,
            z + 0.96,
            0.72,
            0.72,
            1,
            run.evolved[run.gun] ? Flow.evolutions[run.gun].color : run.gun === 3 ? 0x00eeff : 0xffce33,
          );
      }
    }
    for (let i = this.particles.n - 1; i >= 0; i--) {
      const p = this.particles.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.remove(i);
        continue;
      }
      p.x += dt * p.vx;
      p.y += dt * p.vy;
      p.z += dt * p.vz;
      p.vy -= dt * 16;
      const s = p.size * Math.min(1, p.life * 5);
      this.put(this.spark, p.x, p.y, p.z, s, s * 1.5, s, p.color, p.life * 8, p.life * 12);
      this.put(this.glows, p.x, p.y, p.z, s * 5, s * 5, 1, p.color);
    }
    if (!menu) this.drawSkills(run, dt);
    hud.textAlign = 'center';
    const normal = 'italic 900 ' + Math.max(15, this.height * 0.024) + 'px Heavy';
    const crit = 'italic 900 ' + Math.max(21, this.height * 0.038) + 'px Display';
    hud.lineJoin = 'round';
    if (!run.data.numbers) this.texts.clear();
    let labels = run.warning ? 2 : run.enemies.n > 55 ? 4 : 8;
    for (let i = this.texts.n - 1; i >= 0; i--) {
      const p = this.texts.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.texts.remove(i);
        continue;
      }
      p.y += dt * 3.3;
      const v = this.project(p.x, p.y, p.z);
      // Keep damage text above the enemy line. Prefer fresh hits in a crowd.
      p.screenX = v.x;
      p.screenY = v.y;
      if (!labels || (run.warning && !p.critical)) {
        p.drawn = false;
        continue;
      }
      p.drawn = true;
      for (let j = i + 1; j < this.texts.n; j++) {
        const other = this.texts.items[j];
        const spacing = this.height * (p.critical || other.critical ? 0.12 : 0.057);
        if (
          other.drawn &&
          Math.abs(other.screenX - v.x) < spacing &&
          Math.abs(other.screenY - v.y) < this.height * 0.035
        ) {
          p.drawn = false;
          break;
        }
      }
      if (!p.drawn) continue;
      labels--;
      hud.globalAlpha = Math.min(1, p.life * 4);
      hud.font = p.critical ? crit : normal;
      hud.lineWidth = p.critical ? 5 : 3;
      hud.strokeStyle = p.critical ? '#732036' : '#1b134a';
      hud.fillStyle = p.critical ? '#ffe440' : '#fff';
      const text = p.critical ? 'CRIT ' + p.label : p.label;
      hud.strokeText(text, v.x, v.y);
      hud.fillText(text, v.x, v.y);
    }
    hud.globalAlpha = 1;
    if (!menu) for (const b of run.barrels) if (b.hp > 0) this.barrelLabel(b, run);
    if (this.hit > 0) {
      hud.save();
      hud.globalAlpha = Math.min(1, this.hit * 3);
      for (const side of [-1, 1]) {
        if (this.hitSide && this.hitSide !== side) continue;
        hud.save();
        hud.translate(side === 1 ? this.width : 0, this.height * 0.54);
        hud.scale(-side, 1);
        const size = this.height * 0.035;
        const a = hud.createLinearGradient(0, 0, this.width * 0.22, 0);
        a.addColorStop(0, '#ff1544ce');
        a.addColorStop(1, '#ff004400');
        hud.fillStyle = a;
        hud.fillRect(0, -this.height, this.width * 0.22, 2 * this.height);
        hud.strokeStyle = '#ffdadc';
        hud.lineWidth = size * 0.23;
        for (let i = 0; i < 2; i++) {
          const left = size * (0.72 + i * 0.68);
          hud.beginPath();
          hud.moveTo(left + size * 0.6, -size);
          hud.lineTo(left, 0);
          hud.lineTo(left + size * 0.6, size);
          hud.stroke();
        }
        hud.restore();
      }
      hud.restore();
    }
    for (const b of this.batches)
      if (b.count) {
        b.instanceMatrix.needsUpdate = true;
        b.instanceColor.needsUpdate = true;
      }
    this.gl.render(this.scene, this.camera);
  }
}
