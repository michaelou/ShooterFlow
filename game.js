'use strict';
const Flow = (() => {
  const weapons = [
    { name: 'Pistols', role: 'Bosses & elites', rate: 4, power: 12, speed: 38, priorityBonus: 0.45 },
    { name: 'Machine guns', role: 'Sustained fire', rate: 9, power: 10, speed: 44 },
    { name: 'Shotguns', role: 'Close range', rate: 2.7, power: 14, speed: 36, count: 4, spread: 3.85 },
    { name: 'Laser cannons', role: 'Deep rows', rate: 5, power: 18, speed: 64, pierce: 3 },
    { name: 'Rocket launchers', role: 'Tight clusters', rate: 2, power: 44, speed: 32, radius: 2.6 },
  ];
  // Recipes use the same weapon index as projectiles and barrel pickups.
  const evolutions = [
    {
      name: 'Bullet Storm',
      card: 'multi',
      color: '#53ffbf',
      desc: 'Twin streams sweep across the road with every volley.',
    },
    {
      name: 'Gatling Overdrive',
      card: 'rapid',
      color: '#ffbe39',
      desc: 'Build up to 40% extra fire rate. Every fourth volley pierces.',
    },
    {
      name: 'Shatter Cannon',
      card: 'bounce',
      color: '#5bdfff',
      desc: 'Each hit scatters icy shards to three nearby enemies.',
    },
    {
      name: 'Plasma Arc',
      card: 'chain',
      color: '#d097ff',
      desc: 'Pierce five targets and arc through up to five more.',
    },
    {
      name: 'Meteor Barrage',
      card: 'blast',
      color: '#ff7167',
      desc: 'Rocket impacts call down a delayed spread of three meteors.',
    },
  ];
  const tactical = {
    evolution: [
      'Evolution',
      'Evolve now',
      '#9329f5',
      '#e3adff',
      'Evolve your equipped weapon instantly. An evolved weapon earns one shield.',
    ],
    golden: [
      'Golden',
      '2× coins · 10s',
      '#d99106',
      '#ffe354',
      'Double all coins for 10 seconds. Stacks with Gold Rush.',
    ],
    berserker: [
      'Berserker',
      '−2 for +50%',
      '#ef5906',
      '#ffb04e',
      'Trade two soldiers for 50% more weapon damage this run. Requires at least three.',
    ],
    freeze: [
      'Freeze',
      'Slow · 5s',
      '#0088ae',
      '#9ffaff',
      'Slow enemy movement and mutations by 65% for five seconds. Bosses and attack warnings keep their timing.',
    ],
    shield: [
      'Shield',
      'Block 2 hits',
      '#8892be',
      '#ffffff',
      'Block the next two hits. Unused shields carry over.',
    ],
    cursed: [
      'Cursed',
      '×10 + horde',
      '#bb0637',
      '#ff5366',
      'Gain a ×10 volley boost for 3.25 seconds and call in a pack of elites.',
    ],
  };
  const mutations = {
    explosive: ['Explosive', '#ff7944', 'Explodes on defeat, damaging nearby enemies.'],
    regen: [
      'Regenerator',
      '#5bff8a',
      'Heals 14% of maximum health per second after a brief break from hits.',
    ],
    summon: ['Summoner', '#da95ff', 'Spawns a pair of small enemies every two seconds.'],
    armored: [
      'Armored',
      '#9ecaff',
      'Break the outer armor to deal health damage. Excess damage carries through.',
    ],
  };
  const mutationKeys = Object.keys(mutations);
  const zones = [
    'Neon Causeway',
    'Voltage Bay',
    'Astro Circuit',
    'Sunset Strip',
    'Pulse Bridge',
    'Afterglow',
    'Chrome Valley',
    'Solar Drift',
    'Midnight Run',
    'Final Overdrive',
    'Glacier Run',
    'Aurora Lake',
    'Whiteout Pass',
    'Crystal Fjord',
    'Crown of Ice',
    'Cinder Road',
    'Obsidian Falls',
    'The Caldera',
    'Magma Foundry',
    'Inferno Peak',
    'Orbit Break',
    'Twin Moons',
    'Nebula Drift',
    'Gravity Well',
    'Event Horizon',
  ];
  const regions = [
    { name: 'Neon Coast', color: '#51f7ff', tip: 'Build your squad and collect weapon evolutions.' },
    { name: 'Afterglow', color: '#ff86ce', tip: 'Use the wider gap in every fourth wave to regroup.' },
    {
      name: 'Frostlands',
      color: '#8deaff',
      hazard: 'Icefall',
      tip: 'Icefall locks onto your lane. Move once the warning appears.',
    },
    {
      name: 'Ember Peaks',
      color: '#ff9d59',
      hazard: 'Lava surge',
      tip: 'Two vents erupt at once. Look for an open lane between them.',
    },
    {
      name: 'Starfall',
      color: '#c3a0ff',
      hazard: 'Rift collapse',
      tip: 'Move through the single gap between the two rift walls.',
    },
  ];
  const regionFor = (level) => regions[Math.floor((level - 1) / 5)];
  const grades = ['D', 'C', 'B', 'A', 'S', 'S+'];
  const bosses = [
    {
      name: 'The Warden',
      color: '#f06cff',
      tip: 'Move out of the marked lane. At half health, dodge a second lock-on.',
    },
    {
      name: 'Hex Titan',
      color: '#ffad39',
      tip: 'Break the two shield guards and move into the opening between walls.',
    },
    {
      name: 'Overlord',
      color: '#ff4565',
      tip: 'Three blasts sweep the road in order. Cross behind the first blast.',
    },
    {
      name: 'Tempest',
      color: '#4ceaff',
      tip: 'Dodge alternating air strikes. Destroy drones to cancel their attacks.',
    },
    {
      name: 'Eclipse',
      color: '#fada61',
      tip: 'After a blink, find the narrow opening. At half health, the safe lane flips.',
    },
  ];
  // Stable indices keep pooled enemies, model batches and reward rules in sync.
  const enemies = [
    {
      name: 'Grunt',
      hp: 24,
      r: 0.45,
      speed: 2.3,
      score: 100,
      xp: 10,
      coins: 1,
      scale: 0.73,
      color: '#ff4166',
      tip: 'Marches toward the squad.',
    },
    {
      name: 'Runner',
      hp: 15,
      r: 0.38,
      speed: 5.3,
      score: 140,
      xp: 12,
      coins: 1,
      scale: 0.61,
      color: '#ff8839',
      tip: 'Zigzags and sprints through the last stretch.',
    },
    {
      name: 'Tank',
      hp: 108,
      r: 0.69,
      speed: 1.55,
      score: 300,
      xp: 21,
      coins: 3,
      scale: 1.02,
      color: '#d65454',
      tip: 'Heavy armor and slow movement. Costs two soldiers on contact.',
    },
    { name: 'Boss', r: 1.72, speed: 0, score: 3000, xp: 150, coins: 65, scale: 2.34 },
    {
      name: 'Shield unit',
      hp: 58,
      r: 0.54,
      speed: 2.3,
      score: 320,
      xp: 23,
      coins: 4,
      scale: 0.85,
      color: '#42e7ff',
      tip: 'Cuts damage to nearby allies by 60%. Destroy the cyan emitter to drop the field.',
    },
    {
      name: 'Swarmer',
      hp: 26,
      r: 0.48,
      speed: 3.1,
      score: 135,
      xp: 11,
      coins: 1,
      scale: 0.68,
      color: '#a2fa44',
      tip: 'Splits into two fast mites when defeated. The mites cannot split again.',
    },
    {
      name: 'Elite',
      hp: 165,
      r: 0.68,
      speed: 2.8,
      score: 850,
      xp: 45,
      coins: 20,
      scale: 1.07,
      color: '#ffda44',
      tip: 'Dashes toward your lane. Defeat it to collect 20 coins.',
    },
    {
      name: 'Drone',
      hp: 48,
      r: 0.63,
      speed: 2.5,
      score: 350,
      xp: 24,
      coins: 4,
      scale: 0.94,
      color: '#fc77dd',
      tip: 'Marks an air strike. Line up underneath to hit it before the countdown ends.',
    },
    { name: 'Mite', hp: 11, r: 0.32, speed: 5.5, score: 65, xp: 4, coins: 1, scale: 0.43, color: '#bcff63' },
  ];
  const BOSS = 3,
    GUARD = 4,
    SWARM = 5,
    ELITE = 6,
    DRONE = 7,
    MITE = 8;
  const shieldRadius = 3.45;
  const prices = [50, 60, 120],
    limits = [10, 10, 5];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const price = (id, n) => Math.round((prices[id] * (1 + n * 0.75 + n * n * 0.14)) / 5) * 5;
  const key = 'shooterflow.v1';
  const comboWindow = 2.5;
  const recruitValue = 5;
  // Let formations approach the foreground before the main volley reaches them.
  const shotRange = 24;
  const rarities = ['Common', 'Rare', 'Epic', 'Legendary'];
  const cards = [
    { id: 'rapid', name: 'Rapid Fire', tier: 0, max: 3, desc: '+25% fire rate for every soldier.' },
    { id: 'recruits', name: 'Reinforcements', tier: 0, desc: 'Add 3 soldiers to your squad.' },
    { id: 'power', name: 'Power Surge', tier: 0, desc: '+20% damage for every weapon.' },
    {
      id: 'multi',
      name: 'Multishot',
      tier: 1,
      max: 2,
      desc: 'Fire 2 extra shots per soldier at 35% damage each.',
    },
    {
      id: 'blast',
      name: 'Explosive Damage',
      tier: 1,
      max: 1,
      desc: 'Every fourth volley deals 35% splash damage. Rockets gain a wider blast.',
    },
    { id: 'shield', name: 'Force Field', tier: 1, desc: 'Block the next hit, including red gates.' },
    { id: 'bounty', name: 'Gold Rush', tier: 1, desc: 'Double the coins from your next 40 kills.' },
    {
      id: 'chain',
      name: 'Chain Lightning',
      tier: 2,
      max: 2,
      desc: 'Hits send lightning through 3 nearby enemies every 0.3s.',
    },
    {
      id: 'bounce',
      name: 'Ricochet',
      tier: 2,
      max: 2,
      desc: 'Shots bounce to another enemy for 50% damage.',
    },
    { id: 'hole', name: 'Black Hole', tier: 3, max: 1, desc: 'Pull enemies into a vortex every 7 seconds.' },
    {
      id: 'orbital',
      name: 'Orbital Strike',
      tier: 3,
      max: 1,
      desc: 'Blast a cluster of enemies every 5 seconds.',
    },
    {
      id: 'gates',
      name: 'Gate Master',
      tier: 3,
      max: 1,
      desc: 'Double the value of all blue and green gates.',
    },
  ];
  const captains = [
    {
      name: 'Atlas',
      role: 'Guardian',
      color: '#54f4ff',
      base: '#177dff',
      trim: '#122a80',
      icon: 'shield',
      ability: 'Aegis',
      desc: 'Block all damage for 4 seconds, including red gates.',
      duration: 4,
      talents: [
        ['Lifeline', 'Restore 2 soldiers on activation.'],
        ['Bastion', 'Extend Aegis to 6 seconds.'],
      ],
    },
    {
      name: 'Blaze',
      role: 'Striker',
      color: '#ffbd42',
      base: '#ff651c',
      trim: '#8c2352',
      icon: 'rapid',
      ability: 'Overdrive',
      desc: 'Double your squad’s fire rate for 4 seconds.',
      duration: 4,
      talents: [
        ['Hot streak', 'Every Overdrive volley is critical.'],
        ['Afterburn', 'Extend Overdrive to 6 seconds.'],
      ],
    },
    {
      name: 'Echo',
      role: 'Conductor',
      color: '#e4a0ff',
      base: '#9742ff',
      trim: '#442886',
      icon: 'chain',
      ability: 'Arc storm',
      desc: 'Strike the nearest enemy every 0.4s for 4 seconds. Arcs jump to 4 more targets.',
      duration: 4,
      talents: [
        ['Surge', 'Arc damage increases by 60%.'],
        ['Cascade', 'Arcs jump to 9 more targets.'],
      ],
    },
  ];
  const milestones = [75, 300, 900];
  const talents = [
    [
      ['Head start', 'Begin with full ability charge.'],
      ['Reinforce', 'Start with 2 extra soldiers.'],
    ],
    [
      ['Capacitor', 'Gain 30% more charge.'],
      ['Salvage', 'Earn 1 extra coin per barrel and every 5th kill.'],
    ],
  ];
  function train(data, tier, choice) {
    if (
      !Number.isInteger(tier) ||
      tier < 0 ||
      tier >= milestones.length ||
      ![1, 2].includes(choice) ||
      data.mastery[data.captain] < milestones[tier]
    )
      return false;
    data.builds[data.captain][tier] = choice;
    return true;
  }
  // Deal two distinct routes at each stop. The reward stays for the entire expedition.
  const routes = [
    {
      zone: 1,
      icon: 'shield',
      risk: 'Extra air strikes',
      reward: 'Gain 2 shields',
      desc: 'A drone joins every wave.',
    },
    {
      zone: 2,
      icon: 'rapid',
      risk: 'Armored column',
      reward: '+15% fire rate',
      desc: 'Three extra tanks per wave.',
    },
    {
      zone: 5,
      icon: 'recruits',
      risk: 'Swarm nest',
      reward: 'Recruit 4 soldiers',
      desc: 'Two extra swarmers per wave.',
    },
    {
      zone: 6,
      icon: 'power',
      risk: 'Guard patrol',
      reward: '+30% damage',
      desc: 'An extra shield guard joins every wave.',
    },
    {
      zone: 8,
      icon: 'bolt',
      risk: 'Blackout',
      reward: '+40% ability charge rate',
      desc: 'No blue gates in this sector.',
    },
    {
      zone: 9,
      icon: 'bounty',
      risk: 'Elite convoy',
      reward: '+200 coins on sector clear',
      desc: 'An elite joins every wave.',
    },
  ];
  // Cosmetic overrides only. Combat continues to use the same type IDs and stats.
  const classic = { bosses, enemies, routes };
  const outbreak = {
    bosses: bosses.map((boss, i) => ({
      ...boss,
      name: ['Minotaur', 'Cyclops', 'Hydra', 'Ember Wyvern', 'Cerberus'][i],
      color: ['#ff965a', '#e6fb53', '#41ffc9', '#ff793e', '#ffbd47'][i],
      cue: [
        'Sidestep the charge',
        'Break the gaze or dodge',
        'Avoid the venom pools',
        'Stay out of the flames',
        'Dodge all three bites',
      ][i],
      tip: [
        'Armored while charging. Sidestep, then deal 50% more damage as he retreats. Watch for a second rush in phase two.',
        'Each guard blocks 30% damage. Dodge or interrupt the beam for a brief 50% damage bonus.',
        'Three heads lob venom. Stay between the pools until they fade. The pools grow in phase two.',
        'Avoid the entire breath to deal 50% more damage afterward. The cone widens in phase two.',
        'Each head targets you in turn. Keep moving. In phase two the last bite also strikes a second lane.',
      ][i],
    })),
    enemies: enemies.map((unit, i) => ({
      ...unit,
      name: [
        'Zombie',
        'Runner',
        'Brute',
        'Monster',
        'Grave guard',
        'Spore host',
        'Revenant',
        'Plague bat',
        'Spawn',
      ][i],
      tip:
        {
          0: 'Shambles toward the squad with arms outstretched.',
          2: 'A hulking zombie. Costs two soldiers on contact.',
          4: 'Shields nearby undead from 60% of damage. Defeat the guard to drop the field.',
          5: 'Splits into two fast spawn when defeated. They cannot split again.',
        }[i] ?? unit.tip,
    })),
    routes: routes.map((route, i) => ({
      ...route,
      risk: ['Bat swarm', 'Brute pack', 'Spore nest', 'Guard patrol', 'Blackout', 'Revenant hunt'][i],
      desc: [
        'A plague bat joins every wave.',
        'Three extra brutes per wave.',
        'Two extra spore hosts per wave.',
        'A grave guard joins every wave.',
        route.desc,
        'A revenant joins every wave.',
      ][i],
    })),
  };
  function roster(skin) {
    return skin === 'outbreak' ? outbreak : classic;
  }
  const enemyCapacity = 400;
  const presets = [
    { id: 'easy', name: 'Easy', color: '#68ffc0', rows: -1, interval: 1.15, bossHP: 0.7, reinforcements: -2 },
    { id: 'normal', name: 'Normal', color: '#45f2ff', rows: 0, interval: 1, bossHP: 1, reinforcements: 0 },
    { id: 'hard', name: 'Hard', color: '#ffbe4a', rows: 1, interval: 0.9, bossHP: 1.6, reinforcements: 2 },
    {
      id: 'nightmare',
      name: 'Nightmare',
      color: '#ff638e',
      rows: 3,
      interval: 0.8,
      bossHP: 2.5,
      reinforcements: 4,
    },
  ];
  // Keep the original four scores in their original save field.
  function scoresFor(data, id = data.preset) {
    return id === 'normal' ? data.best : data.records[id];
  }
  function load(storage) {
    const data = {
      coins: 0,
      levels: 1,
      cleared: 0,
      grades: Object.fromEntries(presets.map((p) => [p.id, zones.map(() => '')])),
      up: [0, 0, 0],
      best: [0, 0, 0, 0],
      preset: 'normal',
      skin: 'outbreak',
      records: { easy: [0, 0, 0, 0], hard: [0, 0, 0, 0], nightmare: [0, 0, 0, 0] },
      captain: 0,
      mastery: captains.map(() => 0),
      builds: captains.map(() => [0, 0, 0]),
      discovered: weapons.map(() => false),
      music: 0.25,
      sfx: 0.55,
      muted: false,
      shake: true,
      numbers: true,
    };
    try {
      const o = JSON.parse(storage.getItem(key));
      const num = (value, max = 1e10) => (Number.isInteger(value) ? clamp(value, 0, max) : 0);
      if (o) {
        data.coins = num(o.coins);
        if (o.skin === 'robots') data.skin = 'robots';
        if (presets.some((p) => p.id === o.preset)) data.preset = o.preset;
        for (const [id, scores] of Object.entries(data.records)) {
          data.records[id] = scores.map((_, i) => num(o.records?.[id]?.[i]));
        }
        data.captain = num(o.captain, captains.length - 1);
        for (let i = 0; i < captains.length; i++) {
          data.mastery[i] = num(o.mastery?.[i]);
          data.builds[i] = milestones.map((goal, j) =>
            data.mastery[i] >= goal && [1, 2].includes(o.builds?.[i]?.[j]) ? o.builds[i][j] : 0,
          );
        }
        data.best[3] = num(o.best?.[3]);
        data.discovered = weapons.map((_, i) => o.discovered?.[i] === true);
        data.cleared = num(o.cleared, zones.length);
        data.levels = Math.min(data.cleared + 1, zones.length);
        for (const p of presets)
          for (let i = 0; i < data.cleared; i++) {
            const grade = o.grades?.[p.id]?.[i];
            if (grades.includes(grade)) data.grades[p.id][i] = grade;
          }
        for (let i = 0; i < 3; i++) {
          data.up[i] = num(o.up?.[i], limits[i]);
          data.best[i] = num(o.best?.[i]);
        }
        for (const k of ['music', 'sfx']) if (Number.isFinite(o[k])) data[k] = clamp(o[k], 0, 1);
        for (const k of ['muted', 'shake', 'numbers']) if (typeof o[k] === 'boolean') data[k] = o[k];
      }
    } catch {}
    return data;
  }
  function save(storage, data) {
    try {
      storage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }
  function buy(data, i) {
    const n = data.up[i],
      cost = price(i, n);
    if (!(n < limits[i]) || data.coins < cost) return false;
    data.coins -= cost;
    data.up[i]++;
    return true;
  }
  class Pool {
    constructor(cap) {
      this.items = Array.from({ length: cap }, () => ({}));
      this.n = 0;
    }
    take() {
      if (this.n < this.items.length) return this.items[this.n++];
    }
    remove(i) {
      const obj = this.items[i];
      this.items[i] = this.items[--this.n];
      this.items[this.n] = obj;
    }
    clear() {
      this.n = 0;
    }
  }
  // Forward distances are relative to the squad. The renderer maps +z to camera-forward.
  function formation(i, n) {
    if (n === 1) return [0, 0];
    if (n === 2) return [i === 0 ? -0.55 : 0.55, 0];
    if (i === 0) return [0, 0];
    if (i < 3) return [i === 1 ? -1.08 : 1.08, -0.78];
    const row = Math.floor((i - 3) / 4),
      count = Math.min(4, n - 3 - row * 4);
    return [(((i - 3) % 4) - (count - 1) / 2) * 0.94, -1.7 - row * 0.86];
  }
  const slots = Array.from({ length: 16 }, (_, n) => Array.from({ length: n }, (_, i) => formation(i, n)));
  class Run {
    constructor(data, emit = () => {}, random = Math.random) {
      this.data = data;
      this.emit = emit;
      this.rand = random;
      // Reserve space beyond the visual budget for unsplit volleys at maximum fire rate.
      this.shots = new Pool(8000);
      this.enemies = new Pool(enemyCapacity);
      this.reset(0, 1);
    }
    reset(mode, level) {
      this.shots.clear();
      this.enemies.clear();
      Object.assign(this, {
        mode,
        level,
        region: mode === 0 ? regionFor(level) : null,
        nextHazard: 9,
        hazards: 0,
        // Permanent upgrades cap near the original finale. Keep new regions
        // challenging without compounding boss health and XP costs 15 more times.
        stagePower: Math.min(level - 1, 9) + Math.max(0, level - 10) * 0.18,
        captain: this.data.captain,
        build: this.data.builds[this.data.captain].slice(),
        masteryStart: this.data.mastery[this.data.captain],
        activations: 0,
        charge: 50,
        active: 0,
        arcTimer: 0,
        chargeRate: 1,
        haste: 1,
        routeOptions: null,
        routeDeck: [],
        routeId: -1,
        journey: [],
        time: 0,
        distance: 0,
        score: 0,
        coins: 0,
        kills: 0,
        preset: presets.find((p) => p.id === this.data.preset),
        previousBest: scoresFor(this.data)[mode],
        damageDealt: 0,
        weaponDamage: weapons.map(() => 0),
        perkDamage: {},
        lost: 0,
        deathCause: '',
        bossTimes: [],
        mini: null,
        miniSpawned: false,
        legendPicks: 0,
        legendDraft: false,
        goldTime: 0,
        freezeTime: 0,
        rage: 0,
        cursedBoost: false,
        gateDeck: [],
        blasts: [],
        criticalHits: 0,
        barrelsOpened: 0,
        overflowCoins: 0,
        gatesTaken: 0,
        rank: 1,
        xp: 0,
        choices: null,
        perks: Object.fromEntries(cards.map((c) => [c.id, 0])),
        shields: 0,
        bounty: 0,
        combo: 0,
        comboTime: 0,
        peakCombo: 0,
        chainReady: 0,
        orbitalReady: 0,
        holeReady: 0,
        vortex: null,
        bosses: 0,
        elites: 0,
        guards: [],
        splits: [],
        squad: 3 + this.data.up[2],
        x: 0,
        target: 0,
        velocity: 0,
        gun: 0,
        arsenal: [0],
        evolved: weapons.map(() => false),
        offered: new Set(),
        volleys: 0,
        spin: 0,
        meteors: [],
        meteorReady: 0,
        reload: 0,
        boost: 1,
        boostTime: 0,
        hitTime: 0,
        bonus: 1,
        cycle: 0,
        round: 0,
        wave: 0,
        gateRow: 0,
        barrelRow: 0,
        spawnId: 0,
        tracerId: 0,
        nextWave: mode === 2 ? Infinity : 0,
        nextGate: mode === 2 ? Infinity : 1.6,
        nextBarrel: mode === 2 ? 2 : 0,
        boss: null,
        warning: null,
        outcome: '',
        gates: [],
        barrels: [],
      });
      if (this.build[0] === 1) this.charge = 100;
      if (this.build[0] === 2) this.squad += 2;
      this.initialSquad = this.squad;
      if (this.build[1] === 1) this.chargeRate = 1.3;
      if (mode === 3) {
        this.routeDeck = routes.map((_, i) => i);
        for (let i = routes.length - 1; i > 0; i--) {
          const j = Math.floor(this.rand() * (i + 1));
          [this.routeDeck[i], this.routeDeck[j]] = [this.routeDeck[j], this.routeDeck[i]];
        }
        this.routeOptions = this.routeDeck.splice(0, 2);
      } else if (mode !== 2) this.row(16);
      else this.spawnBoss();
    }
    get leader() {
      return captains[this.captain];
    }
    get abilityDuration() {
      return this.leader.duration + (this.build[2] === 2 && this.captain !== 2 ? 2 : 0);
    }
    recharge(amount) {
      if (this.active > 0 || this.charge >= 100) return;
      this.charge = Math.min(100, this.charge + amount * this.chargeRate);
      if (this.charge === 100) this.emit('ready', this.captain);
    }
    activate() {
      if (this.outcome || this.routeOptions || this.active > 0 || this.charge < 100) return false;
      this.charge = this.arcTimer = 0;
      this.active = this.abilityDuration;
      this.activations++;
      if (this.captain === 0 && this.build[2] === 1) this.squad = Math.min(15, this.squad + 2);
      this.emit('ability', this.captain, this.x, 0);
      return true;
    }
    tickAbility(dt) {
      if (this.active <= 0) {
        this.recharge(dt * 5);
        return;
      }
      if (this.captain === 2 && (this.arcTimer -= dt) <= 0) {
        this.arcTimer += 0.4;
        let first = null;
        for (let i = 0; i < this.enemies.n; i++) {
          const e = this.enemies.items[i];
          if (e.hp > 0 && e.z >= 0 && e.z < shotRange + 4 && (!first || e.z < first.z)) first = e;
        }
        if (first) {
          const power = (90 + 30 * this.difficulty) * (this.build[2] === 1 ? 1.6 : 1);
          this.emit('plasma', { x: first.x, z: first.z }, this.x, 0);
          this.damage(first, power);
          this.link(first, power * 0.65, this.build[2] === 2 ? 9 : 4, 'plasma');
        }
      }
      this.active = this.active <= dt + 1e-8 ? 0 : this.active - dt;
    }
    selectRoute(index) {
      const id = this.routeOptions?.[index];
      if (this.outcome || ![0, 1].includes(index) || id === undefined) return false;
      this.routeOptions = null;
      this.routeId = id;
      this.journey.push(id);
      // Clear world references together before reusing pooled enemies.
      this.shots.clear();
      this.enemies.clear();
      this.gates = [];
      this.barrels = [];
      this.guards = [];
      this.splits = [];
      this.blasts.length = 0;
      this.meteors = [];
      this.warning = this.vortex = null;
      this.combo = this.comboTime = this.wave = this.cycle = this.round = this.gateRow = 0;
      this.x = this.target = this.velocity = this.hitTime = this.reload = this.nextWave = 0;
      this.boost = 1;
      this.boostTime = 0;
      this.nextGate = 1.6;
      this.nextStrike = this.bosses > 0 ? 6 : Infinity;
      this.nextBarrel = this.time;
      if (id === 0) this.shields += 2;
      if (id === 1) this.haste += 0.15;
      if (id === 2) this.squad = Math.min(15, this.squad + 4);
      if (id === 3) this.bonus += 0.3;
      if (id === 4) this.chargeRate += 0.4;
      this.row(16);
      this.deal();
      return true;
    }
    get xpGoal() {
      return this.goalAt(this.rank);
    }
    get pendingPicks() {
      let left = this.xp,
        count = 0;
      while (count < 99) {
        left -= this.goalAt(this.rank + count);
        if (left < 0) break;
        count++;
      }
      return count + this.legendPicks;
    }
    goalAt(rank) {
      // Later stages spawn much larger packs. Keep choices several waves apart.
      const scale = this.mode === 3 ? 1.45 : this.mode === 0 ? 1 + Math.min(this.level - 1, 9) * 0.34 : 1;
      // Keep the first pick and Boss Rush drops consistent. More enemies on Hard
      // and Nightmare should not trivialize those modes with a flood of cards.
      const growth =
        this.mode === 2 ? 1 : { easy: 0.86, normal: 1, hard: 1.16, nightmare: 1.35 }[this.preset.id];
      return Math.round((20 + (rank - 1) * 13 * growth) * scale) * 10;
    }
    get scoreFactor() {
      return this.combo >= 35 ? 5 : this.combo >= 20 ? 4 : this.combo >= 10 ? 3 : this.combo >= 5 ? 2 : 1;
    }
    get weaponName() {
      return (this.evolved[this.gun] ? evolutions : weapons)[this.gun].name;
    }
    equip(gun) {
      if (this.gun === gun || !this.arsenal.includes(gun) || this.outcome) return false;
      this.gun = gun;
      this.spin = 0;
      // Preserve the cooldown so switching cannot create free shots.
      return true;
    }
    cycleWeapon(dir) {
      const n = this.arsenal.length;
      return this.equip(this.arsenal[(this.arsenal.indexOf(this.gun) + dir + n) % n]);
    }
    checkEvolution(gun, force = false) {
      if (!this.arsenal.includes(gun) || this.evolved[gun] || (!force && !this.perks[evolutions[gun].card]))
        return;
      this.evolved[gun] = true;
      this.data.discovered[gun] = true;
      this.equip(gun);
      this.emit('evolve', gun, this.x, 0);
    }
    get gatesRemaining() {
      const lastSector = this.mode === 0 || (this.mode === 3 && this.bosses === 2);
      return (
        this.mode !== 2 &&
        (!lastSector ||
          (!this.boss && (this.gates.length > 0 || this.nextGate < this.duration - 35 / this.speed - 3.7)))
      );
    }
    deal() {
      if (this.outcome || this.choices || this.routeOptions) return;
      if (this.legendPicks) {
        this.legendDraft = true;
        this.choices = cards.filter(
          (c) => c.tier === 3 && !this.perks[c.id] && (c.id !== 'gates' || this.gatesRemaining),
        );
        for (const [id, name, desc] of [
          ['shield', 'Citadel', 'Block three hits'],
          ['power', 'Overkill', '+60% damage'],
          ['bounty', 'Treasure Vault', '2× coins · 120 kills'],
        ]) {
          if (this.choices.length === 3) break;
          this.choices.push({ id, name, desc, stacks: 3, tier: 3 });
        }
        this.emit('level', this.rank);
        return;
      }
      if (this.xp < this.xpGoal) return;
      const pool = cards.filter(
        (c) =>
          (!c.max || this.perks[c.id] < c.max) &&
          !(c.id === 'recruits' && this.squad > 12) &&
          !(c.id === 'gates' && !this.gatesRemaining),
      );
      this.choices = [];
      // Give each collected weapon one guaranteed opportunity, then use weighted draws.
      const candidate = [this.gun, ...this.arsenal].find(
        (g) => !this.evolved[g] && !this.offered.has(g) && !this.perks[evolutions[g].card],
      );
      if (candidate !== undefined) {
        this.offered.add(candidate);
        const index = pool.findIndex((c) => c.id === evolutions[candidate].card);
        this.choices.push(...pool.splice(index, 1));
      }
      while (this.choices.length < 3) {
        const needRare = this.choices.length === 2 && this.choices.every((c) => c.tier === 0);
        const weights = [50, 30, 15, 5].map((w, t) =>
          pool.some((c) => c.tier === t) && (!needRare || t > 0) ? w : 0,
        );
        let roll = this.rand() * weights.reduce((a, b) => a + b, 0);
        const tier = weights.findIndex((w) => (roll -= w) < 0);
        const available = pool.filter((c) => c.tier === tier);
        const card = available[Math.floor(this.rand() * available.length)];
        this.choices.push(card);
        pool.splice(pool.indexOf(card), 1);
      }
      if (candidate !== undefined) {
        const position = Math.floor(this.rand() * 3);
        [this.choices[0], this.choices[position]] = [this.choices[position], this.choices[0]];
      }
      this.emit('level', this.rank + 1);
    }
    choose(index) {
      const card = this.choices?.[index];
      if (!card || this.outcome || this.routeOptions) return false;
      this.choices = null;
      if (this.legendDraft) {
        this.legendPicks--;
        this.legendDraft = false;
      } else {
        this.xp -= this.xpGoal;
        this.rank++;
      }
      const stacks = card.stacks || 1;
      const id = card.id;
      this.perks[id] += stacks;
      if (id === 'recruits') {
        // A green gate may fill the formation while this pick is pending.
        if (this.squad === 15) this.shields++;
        else this.squad = Math.min(15, this.squad + 3);
      }
      if (id === 'shield') this.shields += stacks;
      if (id === 'bounty') this.bounty += 40 * stacks;
      if (id === 'gates') {
        if (!this.gatesRemaining && this.boost <= 1) this.shields++;
        for (const gate of this.gates) if (gate.kind === 'multi' || gate.kind === 'add') gate.value *= 2;
        if (this.boost > 1 && !this.cursedBoost) this.boost *= 2;
      }
      this.emit('pick', card, this.x, 0);
      const gun = evolutions.findIndex((e) => e.card === id);
      if (gun !== -1) this.checkEvolution(gun);
      this.deal();
      return true;
    }
    get difficulty() {
      return (
        (this.mode === 3 ? 1 + this.bosses * 3.1 : this.mode === 0 ? this.stagePower : this.bosses * 1.35) +
        this.time * 0.009
      );
    }
    get duration() {
      return this.mode === 3
        ? 22 + this.bosses * 3
        : this.mode === 2
          ? 0
          : 34 +
            Math.min(16, (this.level - 1) * 2) +
            (this.region?.hazard ? 2 * Math.ceil((this.level - 10) / 5) : 0);
    }
    get speed() {
      return 5.7 + Math.min(4, this.difficulty * 0.32);
    }
    get progress() {
      return Math.min(1, this.cycle / (this.duration || 1));
    }
    row(z) {
      const n = this.gateRow++;
      const triple = n % 3 === 0;
      const options = [
        ['multi', n === 0 ? 3 : [2, 3, 5, 10][Math.floor(this.rand() * 4)]],
        ['add', 2 + Math.floor(this.rand() * 3)],
      ];
      if (this.routeId === 4) options[0] = ['add', 1];
      if (triple) options.push(['loss', n === 0 ? 1 : 1 + Math.floor(this.rand() * 3)]);
      else if (n % 3 === 2 && this.squad > 2) options[1] = ['loss', 2];
      if (n > 0 && n % 3 !== 1) {
        if (!this.gateDeck.length) this.gateDeck = Object.keys(tactical);
        const kind = this.gateDeck.splice(Math.floor(this.rand() * this.gateDeck.length), 1)[0];
        if (!triple && this.squad <= 2) options.push([kind, 1]);
        else if (triple && n % 2 === 0) options[0] = [kind, 1];
        else options[options.length - 1] = [kind, 1];
      }
      if (n === 0) options.unshift(options.splice(1, 1)[0]);
      else
        for (let i = options.length - 1; i > 0; i--) {
          let j = Math.floor(this.rand() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }
      const width = 12 / options.length;
      options.forEach(([kind, value], i) =>
        this.gates.push({
          kind,
          value: this.perks.gates && (kind === 'add' || kind === 'multi') ? value * 2 : value,
          x: -6 + width * (i + 0.5),
          w: width,
          z,
          flash: 0,
          id: n,
        }),
      );
    }
    // Only durable gains affect incoming waves. Sample once at spawn so a
    // pickup cannot heal living enemies, and never counter a temporary boost.
    get pressure() {
      const p = this.perks;
      const size = clamp((this.squad - 6) / 9, 0, 1);
      const upgrades =
        this.data.up[0] * 0.032 +
        this.data.up[1] * 0.024 +
        (this.bonus - 1 + this.rage) * 0.32 +
        (this.haste - 1) +
        p.power * 0.09 +
        p.rapid * 0.08 +
        p.multi * 0.13 +
        (p.chain + p.bounce + p.blast + p.hole + p.orbital) * 0.07 +
        (this.evolved.some(Boolean) ? 0.22 : 0);
      return clamp(size * (0.42 + 0.44 * Math.min(1, upgrades)) + 0.24 * Math.max(0, upgrades - 0.35), 0, 1);
    }
    spawnEnemy(x, z, type = 0, pressure = this.pressure) {
      const e = this.enemies.take();
      if (!e) return;
      const d = this.difficulty;
      const stats = enemies[type];
      const bossHP =
        this.mode === 2 ? 2150 * (1 + d * 1.02 + d * d * 0.14) : 8800 * (1 + d * 0.72 + d * d * 0.047);
      const hp =
        type === BOSS
          ? bossHP *
            (1 + 1.25 * pressure + 0.36 * pressure ** 3 - 0.12 * (1 - pressure) * Math.min(1, d / 3)) *
            this.preset.bossHP
          : stats.hp * (1 + d * 0.29 + this.time * 0.003) * (1 + pressure * (type === 2 ? 3.5 : 2.6));
      if (type === GUARD) this.guards.push(e);
      return Object.assign(e, {
        spawnId: ++this.spawnId,
        x,
        z,
        type,
        hp,
        max: hp,
        phase: this.rand() * 6.28,
        flash: 0,
        r: stats.r,
        speed: stats.speed + this.rand() * 1.1,
        age: 0,
        escort: 0,
        mini: false,
        mutation: null,
        armor: 0,
        healDelay: 0,
        summonIn: 1.55,
        recoil: 0,
        stagger: 0,
        spent: false,
        dashX: null,
        dash: 0,
        home: x,
      });
    }
    mutate(e, id) {
      e.mutation = id;
      if (id === 'armored') e.armor = e.max * 0.65;
      return e;
    }
    spawnMini() {
      const e = this.spawnEnemy(0, 27, ELITE);
      if (!e) return;
      this.miniSpawned = e.mini = true;
      this.mini = e;
      e.name = this.data.skin === 'outbreak' ? 'Gravekeeper' : 'Siege Sentinel';
      e.hp = e.max =
        1150 * (1 + 0.48 * this.difficulty) * (1 + 1.6 * this.pressure) * Math.sqrt(this.preset.bossHP);
      e.r = 1.36;
      e.attack = 1.5;
      this.emit('mini', e.name, e.x, e.z);
    }
    spawnWave() {
      const start = this.enemies.n;
      const d = this.difficulty,
        pressure = this.pressure;
      // Leave space for a boss, escorts, special formations and swarmer splits.
      const capacity = Math.floor((this.enemies.items.length - 32 - this.enemies.n) / 10);
      if (capacity < 2) {
        this.nextWave = this.cycle + 0.35;
        return;
      }
      // Add rows after the adaptive cap so even a maxed squad sees the difference.
      const baseRows = Math.min(
        10,
        2 + ((this.wave + 1) % 3) + Math.floor(d * 0.52) + Math.round(pressure * 3),
      );
      const rows = Math.min(capacity, baseRows + this.preset.rows);
      // Give dense waves a rhythm. Every fourth pack opens a wider passage.
      const relief = d >= 3 && this.wave % 4 === 3;
      const gap = (this.rand() - 0.5) * (relief ? 6.6 : 10);
      const gapHalf = relief ? 1.64 : 0.92;
      const tankChance = (Math.min(0.29, 0.048 * d + 0.04) + pressure * 0.09) * (relief ? 0.65 : 1);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < 10; i++) {
          const x = (i - 4.5) * 1.12 + (this.rand() - 0.5) * 0.24;
          if (Math.abs(x - gap) < gapHalf || this.rand() < 0.1) continue;
          const type = this.wave < 1 ? 0 : this.rand() < tankChance ? 2 : this.rand() < 0.19 ? 1 : 0;
          this.spawnEnemy(x, this.wave === 0 ? 26 + j * 1.5 : 39 + j * 1.5 + this.rand(), type, pressure);
        }
      }
      // Mutate a few ordinary units, leaving the opening wave and the escape lane intact.
      const count = this.enemies.n - start;
      if (this.wave > 0 && count > 0) {
        const picks = Math.min(count, 1 + Math.floor(d * 0.36 + pressure * 2));
        for (let i = 0; i < picks; i++) {
          const index = start + Math.floor(((i + this.rand()) * count) / picks);
          // Regional packs have a signature mutation, with the other rolls left random.
          const mutation =
            i === 0 && this.region?.hazard && this.wave % 2 === 1
              ? this.level <= 15
                ? 'armored'
                : this.level <= 20
                  ? 'explosive'
                  : 'summon'
              : mutationKeys[Math.floor(this.rand() * 4)];
          this.mutate(this.enemies.items[index], mutation);
        }
      }
      // Add small, readable formations rather than rolling every slot independently.
      if (this.wave > 0) {
        const side = this.wave % 2 === 0 ? 1 : -1;
        const x = side * (1.6 + this.rand() * 2.2);
        if (this.wave % 3 === 1 || d >= 4) this.spawnEnemy(x, 42, GUARD);
        if (this.wave % 3 === 2 || d >= 2)
          for (const offset of [-0.7, 0.7]) this.spawnEnemy(-x + offset, 39, SWARM);
        if (this.wave % 4 === 3 || (d >= 5 && this.wave % 2 === 1)) this.spawnEnemy(x, 35, DRONE);
        if (this.wave % 4 === 0) this.spawnEnemy(-x, 38, ELITE);
        if (d > 6) this.spawnEnemy(-x, 46, GUARD);
      }
      const side = this.wave % 2 === 0 ? 1 : -1;
      if (this.routeId === 0) this.spawnEnemy(3 * side, 35, DRONE);
      if (this.routeId === 1) for (const x of [-3, 0, 3]) this.spawnEnemy(x, 34, 2);
      if (this.routeId === 2) for (const x of [-2, 2]) this.spawnEnemy(x, 35, SWARM);
      if (this.routeId === 3) this.spawnEnemy(2 * side, 34, GUARD);
      if (this.routeId === 5) this.spawnEnemy(-2 * side, 35, ELITE);
      this.wave++;
      const interval = Math.max(1.6, Math.max(1.85, 3.8 - 0.17 * d) * (1 - 0.24 * pressure));
      this.nextWave = this.cycle + (interval + (relief ? 0.48 : 0)) * this.preset.interval;
    }
    spawnBoss() {
      this.boss = this.spawnEnemy(0, 32, 3);
      if (!this.boss) return;
      const b = this.boss;
      b.variant = this.mode === 3 ? this.bosses * 2 : (this.level - 1 + this.bosses) % bosses.length;
      b.name = roster(this.data.skin).bosses[b.variant].name;
      b.mythic = this.data.skin === 'outbreak';
      b.recovery = 0;
      b.exposed = 0;
      b.attack = b.mythic ? 1.32 - 0.55 * this.pressure : 1.55;
      b.adds = 3.8 * this.preset.interval;
      b.stage = 1;
      b.turn = 0;
      b.follow = 0;
      b.side = 1;
      this.warning = null;
      if (b.variant === 1) this.escorts(b);
      if (b.variant === 3) this.spawnEnemy(-3.8, 25, DRONE);
      this.emit('boss', this.boss.name);
    }
    spawnBarrel(z) {
      const i = this.barrelRow++;
      let kind = i % 3 === 0 ? 'weapon' : ['squad', 'power', 'coins'][(Math.floor(i / 3) + (i % 3) - 1) % 3];
      if (kind === 'coins' && this.squad <= 2) kind = 'squad';
      const hp = 51 + this.difficulty * 9;
      this.barrels.push({
        spawnId: ++this.spawnId,
        x: i === 0 ? -3.5 : (this.rand() - 0.5) * 9.6,
        z,
        kind,
        max: hp,
        hp,
        flash: 0,
        gun: 1 + ((Math.floor(i / 3) + this.level - 1) % 4),
      });
      this.nextBarrel = this.time + (this.mode === 2 ? 4 : 5.25);
    }
    recruit(n) {
      const added = Math.min(n, 15 - this.squad);
      this.squad += added;
      const coins = this.earn((n - added) * recruitValue);
      this.overflowCoins += coins;

      return [added ? '+' + added + ' squad' : '', coins ? '+' + coins + ' coins' : '']
        .filter(Boolean)
        .join(' · ');
    }
    reward(b) {
      this.barrelsOpened++;
      if (this.build[1] === 2) this.earn(1);
      let label;
      if (b.kind === 'weapon') {
        if (!this.arsenal.includes(b.gun)) this.arsenal.push(b.gun);
        if (!this.evolved[this.gun] || this.evolved[b.gun]) {
          this.equip(b.gun);
          this.reload = 0;
        }
        label = this.gun === b.gun ? this.weaponName : weapons[b.gun].name + ' · Q / E to equip';
      }
      if (b.kind === 'squad') label = this.recruit(3);
      if (b.kind === 'power') {
        this.bonus += 0.25;
        label = '+25% damage';
      }
      if (b.kind === 'coins') {
        label = '+' + this.earn(30) + ' coins';
      }
      this.emit('reward', label, b.x, b.z);
      if (b.kind === 'weapon') this.checkEvolution(b.gun);
    }
    earn(n) {
      if (this.goldTime > 0) n *= 2;
      this.coins += n;
      this.data.coins += n;
      return n;
    }
    get recruited() {
      return this.squad + this.lost - this.initialSquad;
    }
    get grade() {
      const progress =
        this.outcome === 'win'
          ? 1
          : this.mode === 2
            ? this.bosses / 5
            : this.mode === 3
              ? (this.bosses + this.progress * 0.7) / 3
              : this.mode === 1
                ? Math.min(1, this.bosses / 3)
                : this.progress * 0.7;
      const score =
        65 * progress +
        Math.min(20, this.peakCombo * 0.4) +
        15 * Math.max(0, 1 - this.lost / Math.max(1, this.initialSquad + this.recruited));
      return score >= 96
        ? 'S+'
        : score >= 90
          ? 'S'
          : score >= 78
            ? 'A'
            : score >= 60
              ? 'B'
              : score >= 40
                ? 'C'
                : 'D';
    }
    get topPerk() {
      const best = Object.keys(this.perkDamage).sort((a, b) => this.perkDamage[b] - this.perkDamage[a])[0];
      return cards.find((c) => c.id === best)?.name || (best === 'rage' ? 'Berserker' : '—');
    }
    hurt(n, sourceX = this.x, reason = 'Enemy hit') {
      if (this.hitTime > 0 || this.outcome) return;
      if (this.active > 0 && this.captain === 0) {
        this.hitTime = 0.18;
        this.emit('block', 1, this.x, 0);
        return;
      }
      if (this.shields) {
        this.shields--;
        this.hitTime = 0.72;
        this.emit('block', 1, this.x, 0);
        return;
      }
      this.combo = this.comboTime = 0;
      n = Math.min(this.squad, n);
      this.squad -= n;
      this.lost += n;
      this.hitTime = 0.72;
      this.emit('hurt', n, this.x, 0, sourceX - this.x);
      if (!this.squad) {
        this.deathCause = reason;
        this.finish(false);
      }
    }
    cross(g) {
      if (g.kind === 'loss') {
        this.hitTime = 0;
        this.hurt(g.value, g.x, 'Red gate');
        return;
      }
      if (g.kind === 'berserker' && this.squad < 3) {
        g.reward = 'Need 3 soldiers';
        this.emit('gate', g, g.x, 0);
        return;
      }
      this.gatesTaken++;
      this.recharge(8);
      if (g.kind === 'add') g.reward = this.recruit(g.value);
      else if (g.kind === 'golden') {
        this.goldTime = 10;
        g.reward = 'Double coins · 10s';
      } else if (g.kind === 'freeze') {
        this.freezeTime = 5;
        g.reward = 'Enemies slowed · 5s';
      } else if (g.kind === 'shield') {
        this.shields += 2;
        g.reward = '+2 shields';
      } else if (g.kind === 'evolution') {
        if (this.evolved[this.gun]) {
          this.shields++;
          g.reward = 'Already evolved · +1 shield';
        } else {
          this.checkEvolution(this.gun, true);
          g.reward = this.weaponName;
        }
      } else if (g.kind === 'berserker') {
        this.squad -= 2;
        this.lost += 2;
        this.rage += 0.5;
        g.reward = '−2 squad · +50% damage';
      } else {
        this.cursedBoost = g.kind === 'cursed';
        if (this.cursedBoost) {
          g.reward = '×10 volley · Elite horde';
          for (let i = 0; i < 8; i++) {
            const unit = this.spawnEnemy(((i % 4) - 1.5) * 2.65, 26 + Math.floor(i / 4) * 4, ELITE);
            if (unit && i % 2 === 0) this.mutate(unit, mutationKeys[i / 2]);
          }
        }
        this.boost = this.cursedBoost ? 10 : g.value;
        this.boostTime = 3.25;
      }
      this.emit('gate', g, g.x, 0);
    }
    fire() {
      const w = weapons[this.gun],
        evolved = this.evolved[this.gun],
        storm = evolved && this.gun === 0,
        gatling = evolved && this.gun === 1,
        base = w.count || 1,
        normal = base + this.perks.multi * 2,
        count = normal + (storm ? 2 : 0);
      const pulse = ++this.volleys % 4 === 0;
      const turbo = this.captain === 1 && this.active > 0;
      const rate =
        w.rate * this.haste * (turbo ? 2 : 1) * (1 + this.data.up[1] * 0.1) * (1 + this.perks.rapid * 0.25);
      // Pack rates above the simulation tick into tracer damage. Never accumulate
      // cooldown debt that would keep firing at turbo speed after Overdrive ends.
      const effectiveRate = rate * (gatling ? 1 + 0.4 * this.spin : 1);
      const packed = Math.max(1, effectiveRate / 60);
      this.reload += 1 / Math.min(60, effectiveRate);
      for (const [offset, z] of slots[this.squad]) {
        for (let i = 0; i < count; i++) {
          const p = this.shots.take();
          if (!p) break;
          const fan = i >= normal;
          const vx = fan
            ? (i === normal ? -1 : 1) * (3.7 + 2.9 * Math.sin(this.volleys * 0.92))
            : i < base
              ? (i - (base - 1) / 2) * (w.spread || 0)
              : (i - base < 2 ? 2 : 4) * ((i - base) % 2 ? 1 : -1);
          Object.assign(p, {
            tracerId: ++this.tracerId,
            x: this.x + offset + 0.17,
            z: z + 0.43,
            vx,
            evolved,
            extra: i >= base && !fan,
            pulse,
            critical: this.volleys % 8 === 0 || (turbo && this.build[2] === 1),
            splash: !!this.perks.blast && (pulse || this.gun === 4),
            speed: w.speed,
            gun: this.gun,
            power:
              w.power *
              packed *
              (1 + this.data.up[0] * 0.15) *
              this.bonus *
              (1 + this.rage) *
              (1 + 0.2 * this.perks.power) *
              (fan ? 0.5 : i < base ? 1 : 0.35),
            pierce: evolved && this.gun === 3 ? 5 : gatling && pulse ? 2 : w.pierce || 1,
            hit1: 0,
            hit2: 0,
            hit3: 0,
            hit4: 0,
            gate: null,
            mult: 1,
          });
          if (this.boost > 1) this.multiply(p, this.boost);
        }
      }
      this.emit(evolved ? 'evoFire' : 'fire', this.gun);
    }
    multiply(p, m) {
      // Conserve damage when extremely dense volleys have to share a visual tracer.
      // Reserve room for the rest of the squad before splitting a dense volley.
      const free = 2200 - this.shots.n;
      const count = Math.max(1, Math.min(m, Math.floor(10 / p.mult), Math.floor(free / 96)));
      const vx = p.vx;
      p.mult *= m;
      p.power *= m / count;
      for (let i = 1; i < count; i++) {
        const child = this.shots.take();
        Object.assign(child, p, { tracerId: ++this.tracerId, vx: vx + ((i - (count - 1) / 2) * 8) / count });
      }
      p.vx = vx - ((count - 1) * 4) / count;
    }
    protectedBy(e) {
      if (e.type === GUARD || e.type === DRONE) return null;
      for (const guard of this.guards) {
        if (guard.hp <= 0 || guard.type !== GUARD) continue;
        if (e.type === BOSS) {
          if (guard.escort) return guard;
        } else if ((guard.x - e.x) ** 2 + (guard.z - e.z) ** 2 <= shieldRadius ** 2) return guard;
      }
      return null;
    }
    get escortCount() {
      let n = 0;
      for (const guard of this.guards) if (guard.escort && guard.hp > 0) n++;
      return n;
    }
    expose(b) {
      b.exposed = 1.5;
      this.emit('exposed', b.variant, b.x, b.z);
    }
    credit(id, n) {
      if (n > 0) this.perkDamage[id] = (this.perkDamage[id] || 0) + n;
    }
    damage(e, power, critical = false, gun = -1, perk = null) {
      if (e.hp <= 0 || this.outcome || this.routeOptions) return;
      if (critical) {
        power *= 1.5;
        this.criticalHits++;
      }
      if (e.type === BOSS && e.variant === 1 && e.mythic) power *= 1 - 0.3 * this.escortCount;
      else if (this.protectedBy(e)) power *= 0.4;
      if (this.warning?.owner === e && this.warning.spell === 'charge') power *= 0.4;
      if (e.type === BOSS && (e.recovery > 0 || e.exposed > 0)) power *= 1.5;
      const absorbed = Math.min(e.armor, power);
      if (absorbed) {
        e.armor -= absorbed;
        if (!e.armor) this.emit('break', 1, e.x, e.z);
      }
      const dealt = Math.min(e.hp + absorbed, power);
      this.damageDealt += dealt;
      if (gun >= 0) {
        this.weaponDamage[gun] += dealt;
        // Marginal estimates for passive bonuses, capped by actual health removed.
        if (this.perks.power) this.credit('power', dealt * (1 - 1 / (1 + 0.2 * this.perks.power)));
        if (this.perks.rapid) this.credit('rapid', dealt * (1 - 1 / (1 + 0.25 * this.perks.rapid)));
        if (this.rage) this.credit('rage', (dealt * this.rage) / (1 + this.rage));
      }
      if (perk) this.credit(perk, dealt);
      if (
        !e.mini &&
        !e.escort &&
        e.type !== BOSS &&
        e.type !== DRONE &&
        e.stagger <= 0 &&
        (critical || gun === 4 || power >= e.max * 0.32)
      ) {
        e.recoil = 0.65;
        e.stagger = 0.58;
      }
      e.healDelay = 0.42;
      power -= absorbed;
      e.hp -= power;
      e.flash = 0.065;
      this.emit('hit', Math.ceil(power + absorbed), e.x, e.z, e.type, critical);
      if (e.hp > 0) {
        const w = this.warning;
        if (
          w?.owner === e &&
          w.spell === 'gaze' &&
          !w.active &&
          !this.protectedBy(e) &&
          (w.guard -= power) <= 0
        ) {
          this.warning = null;
          this.expose(e);
          this.emit('interrupt', e.variant, e.x, e.z);
        }
        if (e.type === BOSS && e.stage === 1 && e.hp <= e.max * 0.5) {
          e.stage = 2;
          if (!e.mythic) e.attack = Math.min(e.attack, e.age + 0.5);
          e.adds = Math.min(e.adds, e.age + 0.9);
          if (e.variant === 1) this.escorts(e);
          this.emit('phase', e.variant, e.x, e.z);
        }
        return;
      }
      if (e.mutation === 'explosive') {
        this.blasts.push({ x: e.x, z: e.z, power: e.max * 1.35 });
        this.emit('boom', 1, e.x, e.z);
      }
      if (e.mini) {
        this.mini = null;
        this.legendPicks++;
        this.bossTimes.push({ name: e.name, seconds: e.age });
        this.emit('legend', e.name, e.x, e.z);
      }
      if (e.type === SWARM) this.splits.push({ x: e.x, z: Math.max(3, e.z) });
      if (e.type === ELITE) {
        this.elites++;
      }
      if (this.warning?.owner === e) this.warning = null;
      const stats = enemies[e.type];
      this.kills++;
      this.recharge(0.35);
      if (this.build[1] === 2 && this.kills % 5 === 0) this.earn(1);
      const before = this.data.mastery[this.captain];
      const after = before + (e.type === BOSS ? 50 : e.type === ELITE ? 5 : 1);
      this.data.mastery[this.captain] = after;
      if (milestones.some((goal) => before < goal && after >= goal)) this.emit('mastery', this.captain);
      this.combo++;
      this.comboTime = comboWindow;
      this.peakCombo = Math.max(this.combo, this.peakCombo);
      this.score += stats.score * this.scoreFactor;
      if ([5, 10, 20, 35].includes(this.combo)) this.emit('combo', this.scoreFactor);
      this.xp += stats.xp;
      if (e.type === 3 && this.mode === 2) this.xp = Math.max(this.xp, this.xpGoal);
      const coins = this.earn(stats.coins * (this.bounty ? 2 : 1));
      if (coins) this.emit('coins', coins, e.x, e.z);
      if (e.type === ELITE && !e.mini) this.emit('elite', coins, e.x, e.z);

      if (this.bounty) this.bounty--;
      this.emit('kill', e.type, e.x, e.z, gun);
      if (e.type === 3) {
        this.bossTimes.push({ name: e.name, seconds: e.age });
        this.bosses++;
        if (this.routeId === 5) this.earn(200);
        for (const guard of this.guards) if (guard.escort) guard.hp = 0;
        this.boss = null;
        this.warning = null;
        if (this.mode === 3 && this.bosses < 3) {
          this.routeOptions = this.routeDeck.splice(0, 2);
          return;
        }
        if (this.mode === 0 || this.mode === 3 || (this.mode === 2 && this.bosses === 5)) {
          this.finish(true);
          return;
        }
        this.cycle = 0;
        this.nextWave = this.mode === 2 ? Infinity : 1;
        this.nextGate = this.mode === 2 ? Infinity : 0;
        this.round = 1.5;
      }
    }
    // Secondary hits cannot recursively trigger another chain or ricochet.
    link(first, power, count, kind, gun = -1, perk = null) {
      const visited = [first];
      let from = first;
      for (let hop = 0; hop < count && !this.outcome; hop++) {
        let best = null,
          dist = kind === 'shard' ? 11 : kind === 'chain' ? 23 : 40;
        for (let i = 0; i < this.enemies.n; i++) {
          const e = this.enemies.items[i];
          if (e.hp <= 0 || e.z < 0 || visited.includes(e)) continue;
          const d = (e.x - from.x) ** 2 + (e.z - from.z) ** 2;
          if (d < dist) {
            dist = d;
            best = e;
          }
        }
        if (!best) break;
        this.emit(kind, { x: best.x, z: best.z }, from.x, from.z);
        this.damage(best, power, false, gun, perk);
        visited.push(best);
        if (kind !== 'shard') from = best;
      }
    }
    cluster() {
      let center = null,
        most = 0;
      for (let i = 0; i < this.enemies.n; i++) {
        const a = this.enemies.items[i];
        if (a.hp <= 0 || a.z < 1 || a.z > shotRange + 4) continue;
        let count = 0;
        for (let j = 0; j < this.enemies.n; j++) {
          const b = this.enemies.items[j];
          if (b.hp > 0 && (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 12) count++;
        }
        if (count > most) {
          most = count;
          center = a;
        }
      }
      return center;
    }
    queueMeteors(x, z) {
      if (this.time < this.meteorReady) return;
      this.meteorReady = this.time + 0.85;
      for (let i = 0; i < 3; i++) {
        const delay = 0.32 + i * 0.115;
        this.meteors.push({
          x: clamp(x + (i - 1) * 2.1, -5.7, 5.7),
          z: Math.max(1, z - (this.boss ? 0 : delay * (this.speed + 2))),
          delay,
          left: delay,
        });
      }
    }
    special(dt) {
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        if ((m.left -= dt) > 0) continue;
        this.meteors.splice(i, 1);
        this.emit('meteor', 1, m.x, m.z);
        for (let j = 0; j < this.enemies.n; j++) {
          const e = this.enemies.items[j];
          if ((m.x - e.x) ** 2 + (m.z - e.z) ** 2 < (2.35 + e.r) ** 2)
            this.damage(
              e,
              70 * (1 + this.data.up[0] * 0.15) * this.bonus * (1 + this.rage) * (1 + 0.2 * this.perks.power),
              false,
              4,
            );
        }
      }
      if (this.perks.hole && this.time >= this.holeReady) {
        const c = this.cluster();
        this.holeReady = this.time + (c ? 7 : 0.25);
        if (c) {
          this.vortex = { x: c.x, z: c.z, life: 2.4 };
          this.emit('hole');
        }
      }
      const v = this.vortex;
      if (v) {
        v.z = Math.max(5, v.z - dt * this.speed * 0.58);
        for (let i = 0; i < this.enemies.n; i++) {
          const e = this.enemies.items[i];
          if (e.hp <= 0 || e.mini || e.type === 3 || e.z < 0 || (v.x - e.x) ** 2 + (v.z - e.z) ** 2 > 49)
            continue;
          e.x += (v.x - e.x) * dt * 4;
          e.z += (v.z - e.z) * dt * 5;
          this.damage(e, dt * e.max * 0.38, false, -1, 'hole');
        }
        if ((v.life -= dt) <= 0) this.vortex = null;
      }
      if (this.perks.orbital && this.time >= this.orbitalReady) {
        const c = this.cluster();
        this.orbitalReady = this.time + (c ? 5 : 0.25);
        if (!c) return;
        this.emit('orbital', 1, c.x, c.z);
        for (let i = 0; i < this.enemies.n; i++) {
          const e = this.enemies.items[i];
          if ((c.x - e.x) ** 2 + (c.z - e.z) ** 2 < 16)
            this.damage(e, e.type === 3 || e.mini ? e.max * 0.12 : e.max, false, -1, 'orbital');
        }
      }
    }
    updateShots(dt) {
      const pool = this.shots,
        foes = this.enemies;
      // Most tracers are still well short of the front row.
      let front = Infinity;
      for (let j = 0; j < foes.n; j++) {
        const e = foes.items[j];
        if (e.hp > 0) front = Math.min(front, e.z - e.r);
      }
      for (let i = pool.n - 1; i >= 0 && !this.outcome && !this.routeOptions; i--) {
        const p = pool.items[i],
          old = p.z;
        p.z += dt * p.speed;
        p.x += dt * p.vx;
        if (p.z > shotRange || Math.abs(p.x) > 7) {
          pool.remove(i);
          continue;
        }
        for (const g of this.gates) {
          if (
            g.kind === 'multi' &&
            g.z > 0 &&
            old < g.z + dt * this.speed &&
            p.z >= g.z &&
            Math.abs(g.x - p.x) < g.w / 2 &&
            p.gate !== g
          ) {
            p.gate = g;
            this.multiply(p, g.value);
            g.flash = 0.14;
          }
        }
        let target = null,
          near = Infinity,
          barrel = false;
        for (const b of this.barrels) {
          if (
            b.hp > 0 &&
            b.z > 0 &&
            b.z < near &&
            old <= b.z + 0.66 &&
            p.z >= b.z - 0.66 &&
            Math.abs(p.x - b.x) < 0.72 &&
            !this.alreadyHit(p, b)
          ) {
            target = b;
            near = b.z;
            barrel = true;
          }
        }
        if (p.z >= front)
          for (let j = 0; j < foes.n; j++) {
            const e = foes.items[j];
            if (
              e.hp <= 0 ||
              e.z >= near ||
              e.z < old - e.r ||
              e.z > p.z + e.r ||
              Math.abs(p.x - e.x) > e.r + 0.1 ||
              this.alreadyHit(p, e)
            )
              continue;
            target = e;
            near = e.z;
            barrel = false;
          }
        if (!target) continue;
        if (barrel) {
          target.hp -= p.power;
          target.flash = 0.08;
          if (target.hp <= 0) this.reward(target);
        } else {
          const priority = p.gun === 0 && (target.type === BOSS || target.type === ELITE);
          this.damage(
            target,
            priority ? p.power * (1 + weapons[0].priorityBonus) : p.power,
            p.critical,
            p.gun,
            p.extra ? 'multi' : null,
          );
          if ((this.perks.chain || (p.evolved && p.gun === 3)) && this.time >= this.chainReady) {
            const plasma = p.evolved && p.gun === 3;
            this.chainReady = this.time + (plasma ? 0.12 : 0.3);
            this.link(
              target,
              p.power * (plasma ? 1.15 : 0.85) * (this.perks.chain || 1),
              plasma ? 5 : 3,
              plasma ? 'plasma' : 'chain',
              p.gun,
              this.perks.chain ? 'chain' : null,
            );
          }
          if (this.perks.bounce)
            this.link(target, p.power * 0.5, this.perks.bounce, 'bounce', p.gun, 'bounce');
          if (p.evolved && p.gun === 2) this.link(target, p.power * 0.38, 3, 'shard', p.gun);
        }
        if (p.evolved && p.gun === 4) this.queueMeteors(p.x, near);
        const rocket = p.gun === 4;
        const r = rocket ? weapons[4].radius + (p.splash ? 0.9 : 0) : p.splash ? 1.85 : 0;
        if (r) {
          for (let j = 0; j < foes.n; j++) {
            const e = foes.items[j];
            const dist2 = (e.x - p.x) ** 2 + (e.z - near) ** 2;
            if (e === target || e.hp <= 0 || dist2 >= r * r) continue;
            // Full rocket splash in the core. Reduce damage toward the rim.
            const falloff = clamp((Math.sqrt(dist2) - 1.55) / (r - 1.55), 0, 1);
            this.damage(
              e,
              p.power * (rocket ? 0.75 - 0.6 * falloff : 0.35),
              false,
              p.gun,
              !rocket || dist2 >= weapons[4].radius ** 2 ? 'blast' : null,
            );
          }
          this.emit(rocket ? 'boom' : 'splash', 1, p.x, near);
        }
        if (--p.pierce <= 0) pool.remove(i);
        else {
          // Five pierces at most. Store the four prior contacts directly on
          // the pooled shot, so split shots copy their history by value.
          p.hit4 = p.hit3;
          p.hit3 = p.hit2;
          p.hit2 = p.hit1;
          p.hit1 = target.spawnId;
        }
      }
    }
    alreadyHit(p, target) {
      const id = target.spawnId;
      return p.hit1 !== 0 && (p.hit1 === id || p.hit2 === id || p.hit3 === id || p.hit4 === id);
    }
    escorts(b) {
      for (const side of [-1, 1]) {
        if (this.guards.some((g) => g.hp > 0 && g.escort === side)) continue;
        const g = this.spawnEnemy(b.x + side * 2.15, b.z - 2, GUARD);
        if (g) {
          g.escort = side;
          g.max = g.hp = Math.max(g.max, b.max * 0.035);
        }
      }
    }
    warn(owner, label, lanes, duration, damage) {
      if (this.warning) return false;
      this.warning = { owner, label, lanes, time: duration, duration, damage };
      this.emit('alarm', owner?.type);
      return true;
    }
    resolveWarning(dt) {
      const w = this.warning;
      if (!w) return;
      if (w.owner && w.owner.hp <= 0) {
        this.warning = null;
        return;
      }
      if (w.spell) return this.advanceSpell(w, dt);
      if ((w.time -= dt) > 0) return;
      this.warning = null;
      const hit = w.lanes.find((l) => Math.abs(this.x - l.x) < l.width / 2);
      if (hit) this.hurt(w.damage, hit.x, w.label);
      if (w.regional) this.emit('terrain', w.lanes);
      else for (const lane of w.lanes) this.emit('beam', lane.width, lane.x, 0);
      this.emit('boom', 2, w.lanes[0].x, 0);
    }
    regionStrike() {
      if (!this.region?.hazard || this.warning || this.boss || this.mini) return;
      const aim = clamp(this.x, -4.25, 4.25);
      const rank = (this.level - 1) % 5;
      let lanes;
      if (this.level <= 15) lanes = [{ x: aim, width: 3.1 + rank * 0.25 }];
      else if (this.level <= 20) {
        const other = aim > 0 ? Math.min(-1.6, aim - 5.8) : Math.max(1.6, aim + 5.8);
        lanes = [
          { x: aim, width: 2.55 },
          { x: clamp(other, -4.65, 4.65), width: 2.55 },
        ];
      } else {
        const gap = [-3.45, 0, 3.45][(this.hazards * 2 + rank) % 3],
          half = 1.65 - rank * 0.09;
        const left = gap - half,
          right = gap + half;
        lanes = [
          { x: (left - 6) / 2, width: 6 + left },
          { x: (right + 6) / 2, width: 6 - right },
        ];
      }
      this.warn(null, this.region.hazard, lanes, 1.65 - rank * 0.06, 2);
      this.warning.regional = true;
      this.hazards++;
      this.nextHazard = this.cycle + 12 - rank * 0.8;
    }
    sectorStrike() {
      // The road targets the lane at the start of the warning. Keep an escape
      // lane open even if the second strike mirrors a player near the edge.
      const x = clamp(this.x, -4.2, 4.2);
      const lanes = [{ x, width: 3 }];
      if (this.bosses === 2) lanes.push({ x: Math.abs(x) < 1.6 ? (x < 0 ? 3.7 : -3.7) : -x, width: 2.6 });
      if (this.warn(null, lanes.length === 1 ? 'Sector strike' : 'Twin strike', lanes, 1.45, 2))
        this.nextStrike = this.cycle + 7.5;
    }
    // Warnings show the entire footprint before the impact. Lingering spells
    // keep the warning slot until the last dangerous frame, even after a block.
    mythicAttack(e) {
      const fury = e.stage === 2;
      const aim = clamp(this.x, -4.35, 4.35);
      const lane = (x, width) => ({ x, width });
      const cast = (spell, label, lanes, windup, hold = 0, damage = 2) => {
        this.warn(e, label, lanes, windup, damage);
        const w = this.warning;
        Object.assign(w, { spell, hold, active: false, spent: false, originX: e.x });
        e.attack = e.age + windup + hold + Math.max(1.05, 1.96 - this.difficulty * 0.055 - (fury ? 0.26 : 0));
        return w;
      };
      switch (e.variant) {
        case 0: {
          const w = cast(
            'charge',
            e.follow ? 'Second charge' : 'Bull rush',
            [lane(aim, fury ? 3.9 : 3.45)],
            e.follow ? 1.12 : 1.44,
          );
          if (fury && !e.follow) {
            e.follow = 1;
            e.attack = e.age + w.duration + 1;
          } else e.follow = 0;
          break;
        }
        case 1: {
          // Project from the occupied side, leaving the opposite shoulder open.
          const side = this.x === 0 ? (e.turn % 2 ? 1 : -1) : Math.sign(this.x);
          const width = fury ? 8.35 : 7.55;
          const w = cast(
            'gaze',
            'Eye sweep',
            [lane(side * (6 - width / 2), width)],
            fury ? 1.27 : 1.48,
            fury ? 0.93 : 1.14,
          );
          w.side = side;
          w.beam = lane(0, fury ? 2 : 1.55);
          w.guard = w.maxGuard = e.max * 0.15;
          break;
        }
        case 2: {
          const offset = e.turn % 2 ? 0.46 : -0.46;
          cast(
            'venom',
            'Venom volley',
            [-3.72, 0, 3.72].map((x) => lane(x + offset, fury ? 2.45 : 1.94)),
            fury ? 1.18 : 1.42,
            fury ? 1.68 : 1.25,
          );
          break;
        }
        case 3: {
          const width = fury ? 6.25 : 4.85;
          const edge = 6 - width / 2;
          cast(
            'fire',
            'Fire breath',
            [lane(clamp(aim, -edge, edge), width)],
            fury ? 1.22 : 1.41,
            fury ? 1.75 : 1.35,
          );
          break;
        }
        case 4: {
          const head = e.follow,
            lanes = [lane(aim, head === 2 ? 3.45 : 2.86)];
          if (fury && head === 2) lanes.push(lane(Math.abs(aim) < 1.9 ? (aim < 0 ? 3.7 : -3.7) : -aim, 2.7));
          const w = cast(
            'bite',
            'Fang ' + (head + 1) + '/3',
            lanes,
            head === 0 ? 1.22 : head === 2 ? 1.12 : 0.94,
            0,
            head === 2 ? 2 : 1,
          );
          w.head = head;
          e.follow = (head + 1) % 3;
          if (e.follow) e.attack = e.age + w.duration + 0.23;
          break;
        }
      }
      e.turn++;
    }
    advanceSpell(w, dt) {
      const b = w.owner,
        lane = w.lanes[0];
      w.time -= dt;
      if (!w.active) {
        if (w.spell === 'charge') {
          const aim = clamp((w.duration - w.time) / (w.duration - 0.56), 0, 1);
          b.x = w.originX + (lane.x - w.originX) * aim;
          if (w.time <= 0.56) {
            if (w.startZ === undefined) {
              w.startZ = b.z;
              this.emit('rush', 0, b.x, b.z);
            }
            const step = clamp(1 - w.time / 0.56, 0, 1);
            b.z = w.startZ + (2.65 - w.startZ) * step * step;
          }
        }
        if (w.time > 0) return;
        w.active = true;
        w.time = w.hold;
        if (w.spell === 'charge') b.recovery = 0.86;
        this.emit('cast', w.spell, lane.x, 0);
      }
      if (w.spell === 'gaze') {
        const progress = clamp(1 - w.time / w.hold, 0, 1);
        w.beam.x = w.side * (6 - w.beam.width / 2 - progress * (lane.width - w.beam.width));
      }
      const hit = (w.beam ? [w.beam] : w.lanes).find((l) => Math.abs(this.x - l.x) < l.width / 2);
      if (hit && !w.spent) {
        w.spent = true;
        this.hurt(w.damage, hit.x, w.label);
      }
      if (w.time <= 0) {
        this.warning = null;
        if (!w.spent && (w.spell === 'fire' || w.spell === 'gaze')) this.expose(b);
      }
    }
    bossAttack(e) {
      if (this.warning) return;
      if (e.mythic) return this.mythicAttack(e);
      const hard = e.stage === 2;
      const lane = (x, width) => ({ x, width });
      // Two danger zones leave a single gap, always reachable at maximum squad size.
      const walls = (center, half) => {
        const left = center - half,
          right = center + half;
        return [lane((left - 6) / 2, left + 6), lane((right + 6) / 2, 6 - right)];
      };
      const side = e.turn % 2 ? 1 : -1;
      const alert = (name, lanes, time) => this.warn(e, name, lanes, time, hard && e.variant === 4 ? 3 : 2);
      let cooldown = Math.max(2.4, 3.8 - this.difficulty * 0.1) - (hard ? 0.4 : 0);
      switch (e.variant) {
        case 0:
          alert(
            e.follow ? 'Echo strike' : 'Lock-on',
            [lane(clamp(this.x, -4.35, 4.35), 3.3)],
            e.follow ? 1 : 1.4,
          );
          if (hard && !e.follow) {
            e.follow = 1;
            cooldown = 1.65;
          } else e.follow = 0;
          break;
        case 1:
          alert('Crush walls', walls(side * 2.4, hard ? 1.38 : 1.8), hard ? 1.3 : 1.65);
          break;
        case 2: {
          if (!e.follow) e.side = side;
          const time = hard ? 0.84 : 1.08;
          alert(e.side === 1 ? 'Sweep left' : 'Sweep right', [lane(e.side * (4 - 4 * e.follow), 4.12)], time);
          e.follow = (e.follow + 1) % 3;
          if (e.follow) cooldown = time + 0.12;
          break;
        }
        case 3:
          alert(
            'Air raid',
            e.turn % 2 ? [lane(0, hard ? 6.6 : 5.5)] : [lane(-4, 4), lane(4, 4)],
            hard ? 1 : 1.28,
          );
          break;
        case 4:
          e.side = side;
          e.x = side * 3.55;
          this.emit('blink', e.variant, e.x, e.z);
          alert(
            e.follow ? 'Polarity flip' : 'Rift shift',
            walls(side * 2.9, hard ? 1.5 : 1.95),
            e.follow ? 1.06 : 1.35,
          );
          if (hard && !e.follow) {
            e.follow = 1;
            cooldown = 1.57;
          } else e.follow = 0;
          break;
      }
      e.turn++;
      e.attack = e.age + cooldown;
    }
    updateBoss(e, dt) {
      const hard = e.stage === 2;
      e.age += dt;
      const casting = this.warning?.owner === e && this.warning.spell;
      if (e.exposed > 0) e.exposed = Math.max(0, e.exposed - dt);
      if (e.recovery > 0) {
        e.recovery = Math.max(0, e.recovery - dt);
        e.z = 2.65 + 12.35 * (1 - e.recovery / 0.86) ** 2;
      } else if (!casting || this.warning.startZ === undefined) {
        e.z = Math.max(15, e.z - (this.speed + 1) * dt);
        const t = e.age;
        if (!casting) {
          const lastX = e.x;
          switch (e.variant) {
            case 0:
              e.x = Math.sin(t * 1.02) * 3.7;
              break;
            case 1:
              e.x = Math.sin(t * 0.72) * 2.65;
              break;
            case 2:
              e.x = Math.sin(t * 1.22) * 3.7;
              break;
            case 3:
              e.x = Math.sin(t * 1.36) * 3.9;
              e.z += Math.sin(t * 2) * dt * 2;
              break;
            case 4:
              if (e.mythic) e.x = Math.sin(t * 0.92) * 3;
              else e.x += dt * (e.side * 2 - e.x) * 1.1;
              break;
          }
          if (e.mythic) e.x = lastX + clamp(e.x - lastX, -dt * 5, dt * 5);
        }
      }
      if (e.age >= e.attack && !this.warning && !e.exposed) this.bossAttack(e);
      if (e.age >= e.adds) {
        const formations = [
          [0, 1, 0, 1, 0, 1, 0],
          [2, 0, 2, 0, 2],
          [5, 1, 5, 1, 5],
          [7, 1, 1, 1, 7],
          [6, 5, 1, 4, 1, 5, 6],
        ];
        const group = formations[e.variant];
        const extra = this.preset.reinforcements;
        const line = extra < 0 ? group.slice(1, -1) : group;
        line.forEach((type, i) => this.spawnEnemy(-4.65 + (i * 9.3) / (line.length - 1), 18, type));
        // Put the second line behind the boss's usual formation.
        for (let i = 0; i < extra; i++) this.spawnEnemy((i - (extra - 1) / 2) * 2.5, 21, i % 2);
        e.adds += Math.max(3.2, 5.6 - this.difficulty * 0.12 - (hard ? 0.85 : 0)) * this.preset.interval;
      }
    }
    advanceEnemy(e, dt) {
      if (this.freezeTime > 0 && !e.mini) dt *= 0.35;
      e.age += dt;
      if (e.mini) {
        e.z = Math.max(14, e.z - dt * 10);
        e.x = 2.7 * Math.sin(e.age * 0.86);
        if (e.age >= e.attack && !this.warning) {
          this.warn(
            e,
            this.data.skin === 'outbreak' ? 'Grave rupture' : 'Siege pulse',
            [{ x: clamp(this.x, -4.5, 4.5), width: 3.2 }],
            1.35,
            2,
          );
          e.attack = e.age + 3.8;
        }
        return;
      }
      e.stagger -= dt;
      if (e.recoil > 0) {
        const step = Math.min(e.recoil, dt * 13);
        e.z += step;
        e.recoil -= step;
      }
      if (e.mutation === 'regen' && (e.healDelay -= dt) <= 0)
        e.hp = Math.min(e.max, e.hp + dt * e.max * 0.14);
      if (
        e.mutation === 'summon' &&
        (e.summonIn -= dt) <= 0 &&
        e.z > 3 &&
        this.enemies.n < enemyCapacity - 12
      ) {
        this.splits.push({ x: e.x, z: e.z });
        e.summonIn = 2;
        this.emit('summon', 1, e.x, e.z);
      }
      if (e.escort && this.boss) {
        e.x = this.boss.x + e.escort * 2.15;
        e.z = this.boss.z - 2;
        return;
      }
      if (e.type === DRONE) {
        e.x = clamp(e.home + Math.sin(e.phase + e.age * 2) * 1.15, -5.45, 5.45);
        if (
          !e.spent &&
          e.z <= 21 &&
          !this.warning &&
          (!this.boss || (!this.boss.exposed && this.boss.attack - this.boss.age > 1.45))
        ) {
          e.spent = this.warn(
            e,
            this.data.skin === 'outbreak' ? 'Bat strike' : 'Drone strike',
            [{ x: clamp(this.x, -4.8, 4.8), width: 2.35 }],
            1.28,
            1,
          );
        }
        if (this.warning?.owner === e || (!e.spent && e.z < 13 && e.age < 5)) return;
        e.z -= dt * (this.speed + e.speed);
        return;
      }
      if (e.type === 1) {
        e.x = clamp(e.x + dt * 4.6 * Math.cos(e.age * 5 + e.phase), -5.55, 5.55);
        if (e.z < 10) e.z -= dt * 2;
      }
      if (e.type === ELITE) {
        if (e.dashX === null && e.z <= 18) {
          e.dashX = this.x;
          e.dash = 0.85;
          this.emit('dash', 1, e.x, e.z);
        }
        if (e.dash > 0) {
          e.dash -= dt;
          if (e.dash < 0.36) {
            e.x += clamp(e.dashX - e.x, -16 * dt, 16 * dt);
            e.z -= dt * 4;
          } else return;
        }
      }
      e.z -= dt * (this.speed + e.speed);
      e.x = clamp(e.x + clamp(this.x - e.x, -1, 1) * dt * (e.z < 12 ? 0.98 : 0.12), -5.6, 5.6);
    }
    removeEnemy(i) {
      const e = this.enemies.items[i];
      if (e.type === GUARD) {
        const index = this.guards.indexOf(e);
        if (index !== -1) this.guards.splice(index, 1);
      }
      if (this.warning?.owner === e) this.warning = null;
      this.enemies.remove(i);
    }
    step(dt) {
      if (this.outcome || this.routeOptions) return;
      if ((this.comboTime = Math.max(0, this.comboTime - dt)) === 0) this.combo = 0;
      this.time += dt;
      this.distance += dt * this.speed;
      this.round = Math.max(0, this.round - dt);
      if (!this.round) this.cycle += dt;
      this.hitTime = Math.max(0, this.hitTime - dt);
      this.goldTime = Math.max(0, this.goldTime - dt);
      this.freezeTime = Math.max(0, this.freezeTime - dt);
      if ((this.boostTime -= dt) <= 0) this.boost = 1;
      const max = this.squad > 3 ? 4.4 : this.squad > 1 ? 4.95 : 5.55;
      const dx = clamp(this.target, -max, max) - this.x;
      this.velocity = clamp(dx * 16, -15, 15);
      this.x += this.velocity * dt;
      if (!this.boss && !this.round) {
        if (
          this.mode === 0 &&
          this.level >= 4 &&
          !this.miniSpawned &&
          this.progress >= 0.5 &&
          this.progress < 1
        )
          this.spawnMini();
        if (this.cycle >= this.duration && !this.mini) this.spawnBoss();
        else {
          if (
            this.mode === 3 &&
            !this.warning &&
            this.cycle >= this.nextStrike &&
            this.cycle < this.duration - 2
          )
            this.sectorStrike();
          if (
            this.region?.hazard &&
            this.cycle >= this.nextHazard &&
            this.cycle < this.duration - 4 &&
            Math.abs(this.cycle - this.duration / 2) > 3
          )
            this.regionStrike();
          if (
            this.cycle >= this.nextWave &&
            (!this.mini || this.mini.age > 3) &&
            this.cycle < this.duration - 4
          )
            this.spawnWave();
          if (this.cycle >= this.nextGate && this.cycle < this.duration - 35 / this.speed - 3.7) {
            this.row(35);
            this.nextGate += 4.75;
          }
        }
      }
      if (this.time >= this.nextBarrel) this.spawnBarrel(this.time < 0.1 ? 26 : 29);
      for (const g of this.gates) {
        g.z -= dt * this.speed;
        g.flash = Math.max(0, g.flash - dt);
        if (g.z <= 0 && g.z + dt * this.speed > 0 && this.x >= g.x - g.w / 2 && this.x < g.x + g.w / 2)
          this.cross(g);
      }
      while (this.gates.length && this.gates[0].z <= 0) this.gates.shift();
      if (this.outcome) return;
      for (let i = this.barrels.length - 1; i >= 0; i--) {
        const b = this.barrels[i];
        b.z -= dt * this.speed;
        b.flash -= dt;
        if (b.z < 0 || b.hp <= 0) this.barrels.splice(i, 1);
      }
      if (this.boss) this.updateBoss(this.boss, dt);
      for (let i = this.enemies.n - 1; i >= 0; i--) {
        const e = this.enemies.items[i];
        e.flash -= dt;
        if (e.hp <= 0) {
          this.removeEnemy(i);
          continue;
        }
        if (e.type === BOSS) continue;
        this.advanceEnemy(e, dt);
        if (
          e.type !== DRONE &&
          e.z < 0.68 &&
          e.z > -0.7 &&
          Math.abs(e.x - this.x) < e.r + 0.53 + Math.min(0.95, this.squad * 0.1)
        ) {
          this.hurt(e.type === 2 ? 2 : 1, e.x, roster(this.data.skin).enemies[e.type].name);
          this.emit('kill', e.type, e.x, e.z);
          this.removeEnemy(i);
        } else if (e.z < -3) this.removeEnemy(i);
      }
      if (!this.outcome) this.resolveWarning(dt);
      if (this.outcome) return;
      if (this.gun === 1 && this.evolved[1]) this.spin = Math.min(1, this.spin + dt / 1.8);
      this.reload -= dt;
      if (this.reload <= 0) this.fire();
      this.updateShots(dt);
      if (!this.outcome && !this.routeOptions) this.tickAbility(dt);
      if (!this.outcome && !this.routeOptions) this.special(dt);
      // Resolve chain reactions iteratively, without recursing through pooled enemies.
      for (const blast of this.blasts) {
        for (let i = 0; i < this.enemies.n; i++) {
          const e = this.enemies.items[i];
          if ((e.x - blast.x) ** 2 + (e.z - blast.z) ** 2 < 10.24) this.damage(e, blast.power);
        }
      }
      this.blasts.length = 0;
      // Split only after all impacts resolve so the original explosion cannot erase the offspring.
      if (!this.outcome)
        for (const spawn of this.splits) {
          for (const s of [-1, 1]) this.spawnEnemy(clamp(spawn.x + s * 0.55, -5.5, 5.5), spawn.z, MITE);
        }
      this.splits.length = 0;
      // Keep the offer stable while further kills bank XP for later picks.
      this.deal();
    }
    recordBest() {
      const scores = scoresFor(this.data, this.preset.id);
      scores[this.mode] = Math.max(this.score, scores[this.mode]);
    }
    finish(win) {
      if (this.outcome) return;
      this.outcome = win ? 'win' : 'loss';
      if (win) {
        this.earn(100);
        this.score += 5000;
        if (this.mode === 0) {
          this.data.cleared = Math.max(this.level, this.data.cleared);
          this.data.levels = Math.min(zones.length, this.data.cleared + 1);
          const records = this.data.grades[this.preset.id];
          if (grades.indexOf(this.grade) > grades.indexOf(records[this.level - 1]))
            records[this.level - 1] = this.grade;
        }
      }
      this.recordBest();
      this.emit('end', this.outcome);
    }
  }
  return {
    Run,
    tactical,
    mutations,
    Pool,
    enemyCapacity,
    roster,
    presets,
    scoresFor,
    load,
    save,
    buy,
    clamp,
    slots,
    limits,
    price,
    zones,
    regions,
    regionFor,
    weapons,
    enemies,
    bosses,
    shieldRadius,
    evolutions,
    cards,
    rarities,
    comboWindow,
    recruitValue,
    shotRange,
    captains,
    milestones,
    talents,
    train,
    routes,
  };
})();
if (typeof module !== 'undefined') module.exports = Flow;
