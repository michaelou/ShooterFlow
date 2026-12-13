const Flow = require('../game.js');
function test(mode, level, seed, style, up, captain = 0, preset = 'normal') {
  const data = Flow.load();
  data.up = up;
  data.captain = captain;
  data.preset = preset;
  const fights = [];
  let fight;
  const run = new Flow.Run(
    data,
    (type, val) => {
      if (type === 'boss') {
        fight = { name: val, start: run.time, attacks: 0 };
        fights.push(fight);
      }
      if (type === 'interrupt' && fight) fight.interrupted = true;
      if (type === 'cast' || (type === 'beam' && run.boss && !run.boss.mythic && run.time !== fight?.last)) {
        if (fight) {
          fight.attacks++;
          fight.last = run.time;
        }
      }
      if (type === 'kill' && val === 3 && fight) fight.seconds = run.time - fight.start;
    },
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
  run.reset(mode, level);
  let enemies = 0,
    shots = 0,
    gun = 0;
  for (let i = 0; i < 60 * 200 && !run.outcome; i++) {
    if (run.routeOptions) run.selectRoute((seed + run.bosses) % 2);
    if (mode === 3 && style && run.charge === 100 && (run.warning || run.enemies.n > 10 || run.boss))
      run.activate();
    if (style && i % 12 === 0) {
      const b = run.barrels.find((x) => x.hp > 0 && x.z < 24);
      const gs = run.gates.filter((g) => g.z < 13);
      if (run.warning) {
        const safe = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) =>
          run.warning.lanes.every((l) => Math.abs(x - l.x) > l.width / 2 + 0.24),
        );
        const goal = run.boss?.x ?? run.x;
        run.target = safe.sort((a, b) => Math.abs(a - goal) - Math.abs(b - goal))[0];
      } else if (gs.length)
        run.target = (
          gs.find((x) => x.kind === 'add' && run.squad < 9) ||
          gs.find((x) => x.kind === 'multi') ||
          gs[0]
        ).x;
      else if (b) run.target = b.x;
      else if (run.boss) run.target = run.boss.x;
      else if (i % 84 === 0) run.target = -run.x || 3;
    }
    if (run.choices) run.choose(i % 3);
    run.step(1 / 60);
    enemies = Math.max(enemies, run.enemies.n);
    shots = Math.max(shots, run.shots.n);
    gun = Math.max(gun, run.gun);
  }
  if (process.argv.includes('--campaign'))
    return {
      stage: level,
      outcome: run.outcome || 'timeout',
      bossTime: fights[0]?.seconds,
      gun: run.weaponName,
      squad: run.squad,
    };
  if (process.argv.includes('--bosses')) return fights;
  return [
    run.outcome === 'win' ? 1 : 0,
    run.time,
    run.coins,
    run.kills,
    run.bosses,
    run.squad,
    enemies,
    shots,
    gun,
    run.rank,
    run.peakCombo,
    run.activations,
  ];
}
if (process.argv.includes('--campaign')) {
  for (let stage = 1; stage <= Flow.zones.length; stage++) {
    const up = Math.min(Flow.limits[0], Math.floor(stage * 0.75));
    const rows = Array.from({ length: 10 }, (_, i) => test(0, stage, i + 1, 1, [up, up, Math.floor(up / 2)]));
    const wins = rows.filter((r) => r.outcome === 'win');
    console.log(
      stage,
      up,
      wins.length,
      Math.round(wins.reduce((n, r) => n + r.bossTime, 0) / wins.length),
      rows
        .filter((r) => r.bossTime > 32 || r.outcome === 'timeout')
        .map((r) => [r.gun, Math.round(r.bossTime), r.squad]),
    );
  }
  return;
}
if (process.argv.includes('--bosses')) {
  for (const [mode, up] of [
    [0, 0],
    [0, 10],
    [2, 5],
    [2, 10],
  ]) {
    const fights = [];
    for (let i = 1; i <= 10; i++)
      for (let level = 1; level <= (mode === 0 ? 5 : 1); level++)
        fights.push(...test(mode, level, i, 1, [up, up, Math.floor(up / 2)]));
    const won = fights.filter((f) => f.seconds);
    console.log(mode === 0 ? 'Campaign 1–5' : 'Boss Rush', up, {
      reached: fights.length,
      defeated: won.length,
      interrupted: won.filter((f) => f.interrupted && !f.attacks).length,
      noAttack: won.filter((f) => !f.attacks && !f.interrupted).map((f) => f.name),
      meanSeconds: (won.reduce((n, f) => n + f.seconds, 0) / won.length).toFixed(2),
    });
  }
  return;
}
if (process.argv.includes('--difficulty')) {
  for (const p of Flow.presets) {
    for (const [mode, level, up] of [
      [0, 1, 0],
      [0, 10, 10],
      [2, 1, 5],
    ]) {
      const samples = Array.from({ length: 10 }, (_, i) =>
        test(mode, level, i + 1, 1, [up, up, Math.floor(up / 2)], 0, p.id),
      );
      const avg = (k) =>
        Math.round((samples.reduce((sum, row) => sum + row[k], 0) / samples.length) * 10) / 10;
      console.log(p.name, mode === 2 ? 'Boss Rush' : 'Campaign ' + level, {
        wins: samples.filter((s) => s[0]).length,
        seconds: avg(1),
        kills: avg(3),
        peak: Math.max(...samples.map((s) => s[6])),
      });
    }
  }
  return;
}
console.log(
  'mode lvl bot up commander => win-rate time coins kills bosses squad peak-enemies peak-shots gun rank combo activations',
);
for (const [mode, level, bot, up, captain = 0] of [
  [0, 1, 0, 0],
  [0, 1, 1, 0],
  [0, 2, 1, 1],
  [0, 4, 1, 3],
  [0, 7, 1, 4],
  [0, 10, 1, 7],
  [0, 10, 1, 10],
  [2, 1, 1, 0],
  [2, 1, 1, 5],
  [2, 1, 0, 0],
  [1, 1, 1, 0],
  [3, 1, 1, 0, 0],
  [3, 1, 1, 0, 1],
  [3, 1, 1, 0, 2],
  [3, 1, 1, 5, 0],
  [3, 1, 0, 5, 0],
]) {
  const total = Array(12).fill(0);
  for (let i = 1; i <= 10; i++)
    test(mode, level, i, bot, [up, up, Math.floor(up / 2)], captain).forEach((v, i) => (total[i] += v));
  console.log(
    mode,
    level,
    bot,
    up,
    Flow.captains[captain].name,
    '=>',
    total.map((x) => Math.round(x) / 10).join(' '),
  );
}
