const { test } = require('node:test');
const assert = require('node:assert/strict');
const F = require('../game.js');
const dt = 1 / 60;
function fresh(mode = 0, level = 1) {
  let seed = 5;
  const r = new F.Run(
    F.load(),
    () => {},
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
  r.reset(mode, level);
  return r;
}
function isolated() {
  const r = fresh();
  r.squad = 1;
  r.gates = [];
  r.nextWave = r.nextGate = r.nextBarrel = Infinity;
  return r;
}
function step(r, n) {
  for (let i = 0; i < n && !r.outcome; i++) r.step(dt);
}
test('campaign expands a cleared v2.6 save to level 11 and keeps every other record', () => {
  let raw = JSON.stringify({
    cleared: 10,
    levels: 10,
    coins: 1402,
    up: [10, 8, 4],
    best: [10203, 998, 784, 155],
    preset: 'hard',
    records: { hard: [789, 456, 321, 123] },
    skin: 'robots',
  });
  const storage = { getItem: () => raw, setItem: (_, s) => (raw = s) };
  const data = F.load(storage);
  assert.equal(F.zones.length, 25);
  assert.equal(new Set(F.zones).size, 25);
  assert.equal(data.cleared, 10);
  assert.equal(data.levels, 11);
  assert.deepEqual(F.scoresFor(data), [789, 456, 321, 123]);
  assert.equal(data.coins, 1402);
  assert.equal(data.skin, 'robots');
  assert.ok(data.grades.hard.every((x) => x === ''));
  F.save(storage, data);
  assert.deepEqual(F.load(storage), data);
});
test('all 25 stages unlock in sequence, retain wins and cap at the finale for both skins', () => {
  for (const skin of ['robots', 'outbreak']) {
    const r = fresh();
    r.data.skin = skin;
    let last = -1;
    for (let n = 1; n <= 25; n++) {
      assert.equal(r.data.levels, n);
      r.reset(0, n);
      assert.ok(r.difficulty > last);
      last = r.difficulty;
      assert.equal(r.region, F.regions[Math.floor((n - 1) / 5)]);
      r.spawnBoss();
      assert.equal(r.boss.name, F.roster(skin).bosses[(n - 1) % 5].name);
      r.damage(r.boss, 1e9);
      assert.equal(r.outcome, 'win');
      assert.equal(r.data.cleared, n);
      assert.equal(r.data.grades.normal[n - 1], r.grade);
    }
    assert.equal(r.data.levels, 25);
    r.reset(0, 1);
    r.finish(true);
    assert.equal(r.data.cleared, 25);
    const d = F.load({ getItem: () => JSON.stringify(r.data) });
    assert.equal(d.levels, 25);
    assert.deepEqual(d.grades, r.data.grades);
  }
});
test('level grades keep the best clear per difficulty, reject invalid save fields and ignore losses', () => {
  const r = fresh(0, 11);
  r.peakCombo = 60;
  r.finish(true);
  r.reset(0, 11);
  r.finish(true);
  assert.equal(r.data.grades.normal[10], 'S+');
  r.data.preset = 'easy';
  r.reset(0, 11);
  r.finish(false);
  assert.equal(r.data.grades.easy[10], '');
  r.reset(0, 11);
  r.finish(true);
  assert.equal(r.data.grades.easy[10], r.grade);
  assert.equal(r.data.grades.normal[10], 'S+');
  const data = F.load({ getItem: () => JSON.stringify({ cleared: 1, grades: { normal: ['bad', 'A'] } }) });
  assert.equal(data.grades.normal[0], '');
  assert.equal(data.grades.normal[1], '');
});
test('regional hazards are campaign-only and never overwrite a boss, mini-boss or drone attack', () => {
  for (const [mode, level] of [
    [0, 10],
    [1, 1],
    [2, 1],
    [3, 1],
  ]) {
    const r = fresh(mode, level);
    r.regionStrike();
    assert.equal(r.hazards, 0);
  }
  const r = fresh(0, 22);
  r.warn(null, 'Occupied', [{ x: 0, width: 2 }], 1, 1);
  r.regionStrike();
  assert.equal(r.warning.label, 'Occupied');
  r.warning = null;
  r.spawnMini();
  r.regionStrike();
  assert.equal(r.warning, null);
  r.damage(r.mini, 1e9);
  r.spawnBoss();
  r.regionStrike();
  assert.equal(r.warning, null);
});
test('all regional warnings permit a keyboard dodge after a 300 ms delay and deal at most one hit', () => {
  for (let n = 11; n <= 25; n++) {
    const r = fresh(0, n);
    for (const start of [-5.55, -4.4, -2, 0, 2, 4.4, 5.55]) {
      r.x = start;
      r.regionStrike();
      const w = r.warning;
      assert.ok(w.regional);
      assert.equal(w.label, r.region.hazard);
      const safe = [-4, -3.5, -3, -2, -1, 0, 1, 2, 3, 3.5, 4].filter((x) =>
        w.lanes.every((l) => Math.abs(x - l.x) > l.width / 2 + 0.24),
      );
      assert.ok(safe.length);
      const x = safe.sort((a, b) => Math.abs(a - start) - Math.abs(b - start))[0];
      assert.ok(Math.abs(start - x) / 10.8 + 0.3 < w.duration);
      r.x = x;
      r.resolveWarning(w.duration + 0.01);
      assert.equal(r.lost, 0);
    }
    r.regionStrike();
    r.x = r.warning.lanes[0].x;
    r.resolveWarning(2);
    r.resolveWarning(2);
    assert.equal(r.lost, 2);
  }
});
test('regional encounters fire on schedule, honor shields and reset between stages', () => {
  const r = fresh(0, 11);
  r.nextWave = r.nextGate = r.nextBarrel = Infinity;
  r.gates = [];
  r.shields = 1;
  step(r, 545);
  assert.equal(r.warning.label, 'Icefall');
  step(r, 105);
  assert.equal(r.shields, 0);
  assert.equal(r.lost, 0);
  r.reset(0, 25);
  assert.equal(r.hazards, 0);
  assert.equal(r.warning, null);
  assert.equal(r.nextHazard, 9);
});
test('each new region includes a signature mutation in odd waves', () => {
  for (const [level, id] of [
    [11, 'armored'],
    [16, 'explosive'],
    [21, 'summon'],
  ]) {
    const r = fresh(0, level);
    r.wave = 1;
    r.spawnWave();
    assert.ok(r.enemies.items.slice(0, r.enemies.n).some((e) => e.mutation === id));
    assert.ok(r.enemies.n < F.enemyCapacity);
  }
});
test('each gate splits every crossing shot once and leaves misses alone', () => {
  for (const value of [2, 3, 5, 10]) {
    const r = isolated();
    r.gates = [{ kind: 'multi', x: 0, w: 4, z: 1, value, flash: 0 }];
    r.fire();
    r.updateShots(dt);
    assert.equal(r.shots.n, value);
    r.updateShots(dt);
    assert.equal(r.shots.n, value);
    assert.equal(new Set(r.shots.items.slice(0, value).map((p) => p.vx)).size, value);
    r.shots.clear();
    r.x = 3;
    r.fire();
    r.updateShots(dt);
    assert.equal(r.shots.n, 1);
  }
});
test('crossing affects only the selected lane, damage cannot underflow', () => {
  const r = isolated();
  r.squad = 3;
  r.gateRow = 0;
  r.row(0.03);
  r.target = r.x = -4;
  const bonus = r.gates[0].value;
  step(r, 1);
  assert.equal(r.squad, 3 + bonus);
  assert.equal(r.boost, 1);
  step(r, 1);
  assert.equal(r.squad, 3 + bonus);
  r.cross({ kind: 'multi', value: 5 });
  assert.equal(r.boost, 5);
  step(r, 200);
  assert.equal(r.boost, 1);
  r.cross({ kind: 'loss', value: 2 });
  assert.equal(r.squad, 1 + bonus);
  r.cross({ kind: 'loss', value: 99 });
  assert.equal(r.squad, 0);
  assert.equal(r.outcome, 'loss');
});
test('swept shots hit the nearest valid target, award once, reuse slots', () => {
  const r = isolated(),
    far = r.spawnEnemy(0, 3),
    near = r.spawnEnemy(0, 1.3),
    miss = r.spawnEnemy(2, 1.3);
  r.fire();
  const p = r.shots.items[0];
  r.updateShots(0.1);
  assert.equal(near.hp, 12);
  assert.equal(far.hp, 24);
  assert.equal(miss.hp, 24);
  r.fire();
  assert.equal(r.shots.items[0], p);
  r.updateShots(0.1);
  assert.equal(r.coins, 1);
  assert.equal(r.kills, 1);
  assert.equal(r.score, 100);
  r.damage(near, 30);
  assert.equal(r.coins, 1);
  r.step(dt);
  assert.equal(r.spawnEnemy(0, 2), near);
});
test('enemy contact, immunity and missing the squad', () => {
  const r = isolated();
  r.squad = 4;
  r.spawnEnemy(0, 0.61);
  r.spawnEnemy(0, 0.61);
  r.spawnEnemy(4, 0.6);
  step(r, 1);
  assert.equal(r.squad, 3);
  step(r, 60);
  assert.equal(r.squad, 3);
  r.spawnEnemy(0, 0.6, 2);
  step(r, 1);
  assert.equal(r.squad, 1);
});
test('weapons change trajectories, piercing and splash', () => {
  const r = isolated();
  r.gun = 2;
  r.fire();
  assert.equal(r.shots.n, 4);
  r.shots.clear();
  r.gun = 3;
  const enemies = [1.6, 3.8, 5.9, 8].map((z) => r.spawnEnemy(0, z));
  r.fire();
  for (let i = 0; i < 9; i++) r.updateShots(dt);
  assert.deepEqual(
    enemies.map((e) => e.hp),
    [6, 6, 6, 24],
  );
  r.enemies.clear();
  r.gun = 4;
  r.spawnEnemy(0, 1.5);
  r.spawnEnemy(1.7, 1.5);
  r.fire();
  r.updateShots(dt);
  r.updateShots(dt);
  assert.equal(r.kills, 2);
});
test('destroying a barrel unlocks its reward only once', () => {
  const r = isolated();
  r.spawnBarrel(2);
  r.barrels[0].x = 0;
  r.barrels[0].hp = 12;
  r.fire();
  r.updateShots(0.05);
  assert.equal(r.gun, 1);
  r.reward({ kind: 'power' });
  assert.equal(r.bonus, 1.25);
  r.reward({ kind: 'squad' });
  assert.equal(r.squad, 4);
  r.reward({ kind: 'coins' });
  assert.equal(r.data.coins, 30);
});
test('upgrades persist and affect starting stats, failed purchases are atomic', () => {
  const d = F.load();
  d.coins = 230;
  for (let i = 0; i < 3; i++) assert.equal(F.buy(d, i), true);
  assert.equal(d.coins, 0);
  assert.equal(F.buy(d, 0), false);
  const r = new F.Run(d);
  assert.equal(r.squad, 4);
  r.fire();
  assert.ok(Math.abs(r.shots.items[0].power - 13.8) < 1e-6);
  assert.ok(r.reload < 0.25);
  r.finish(true);
  const storage = {
    getItem(k) {
      return this[k];
    },
    setItem(k, v) {
      this[k] = v;
    },
  };
  assert.equal(F.save(storage, d), true);
  assert.deepEqual(F.load(storage), d);
  assert.equal(d.levels, 2);
  assert.equal(d.best[0], r.score);
  assert.deepEqual(
    F.load({
      getItem() {
        return 'bad json';
      },
    }),
    F.load(),
  );
  assert.equal(F.save({}, d), false);
});
test('wave density scales, boss warnings allow dodging and survival continues', () => {
  const a = fresh(),
    b = fresh(0, 10);
  step(a, 1);
  step(b, 1);
  assert.ok(a.enemies.n > 10 && b.enemies.n > a.enemies.n);
  assert.ok(b.speed > a.speed);
  const r = fresh(1);
  r.gates = [];
  r.cycle = r.duration;
  step(r, 1);
  assert.ok(r.boss);
  r.boss.attack = 0;
  step(r, 1);
  assert.ok(r.warning);
  r.target = 4;
  step(r, 92);
  assert.equal(r.squad, 3);
  assert.equal(r.warning, null);
  r.damage(r.boss, 1e9);
  assert.equal(r.outcome, '');
  step(r, 180);
  assert.ok(r.wave > 0 && r.gates.length > 0);
});
test('boss rush ends after exactly five bosses', () => {
  const r = fresh(2);
  for (let i = 0; i < 5; i++) {
    assert.ok(r.boss);
    r.damage(r.boss, 1e9);
    step(r, 1);
    if (i < 4) {
      assert.equal(r.choices.length, 3);
      r.choose(0);
    }
    step(r, 100);
  }
  assert.equal(r.bosses, 5);
  assert.equal(r.outcome, 'win');
  assert.equal(r.data.levels, 1);
});
test('full squad, maximum fire rate and ×10 retain total damage under load', () => {
  const r = isolated();
  r.squad = 15;
  r.data.up[1] = 10;
  r.boost = 10;
  r.gun = 1;
  for (let j = 0; j < 90; j++) {
    const before = r.shots.n;
    r.fire();
    let total = 0;
    for (let i = before; i < r.shots.n; i++) total += r.shots.items[i].power;
    assert.ok(Math.abs(total - 15 * 10 * 10) < 0.001);
    for (let n = 0; n < 3; n++) r.updateShots(dt);
  }
});
function grant(r, id) {
  r.xp = r.xpGoal;
  r.choices = [F.cards.find((c) => c.id === id)];
  assert.equal(r.choose(0), true);
}
test('XP keeps gameplay moving, carries overflow, accepts one choice and resets on restart', () => {
  const r = isolated();
  const goal = r.xpGoal;
  for (let i = 0; i < 21; i++) r.damage(r.spawnEnemy(0, 5), 100);
  r.step(dt);
  assert.equal(r.xp, 210);
  assert.equal(new Set(r.choices).size, 3);
  assert.ok(r.choices.some((c) => c.tier > 0));
  const before = r.choices,
    volleys = r.volleys;
  r.target = 3;
  step(r, 300);
  assert.ok(r.time > 5 && r.x > 2 && r.distance > 25 && r.volleys > volleys);
  assert.equal(r.combo, 0);
  assert.equal(r.choices, before);
  assert.equal(r.choose(3), false);
  const old = r.choices[0];
  assert.ok(r.choose(0));
  assert.equal(r.choose(0), false);
  assert.equal(r.rank, 2);
  assert.equal(r.xp, 210 - goal);
  assert.equal(r.perks[old.id], 1);
  const bank = r.data.coins;
  r.reset(0, 1);
  assert.equal(r.data.coins, bank);
  assert.equal(r.rank, 1);
  assert.equal(r.xp, 0);
  assert.equal(r.perks[old.id], 0);
  assert.equal(r.combo, 0);
});
test('rarity pool stays useful after many picks and excludes impossible cards', () => {
  const r = fresh(2);
  r.squad = 15;
  for (const card of F.cards) if (card.max) r.perks[card.id] = card.max;
  for (let i = 0; i < 50; i++) {
    r.xp = r.xpGoal;
    r.deal();
    assert.deepEqual(r.choices.map((c) => c.id).sort(), ['bounty', 'power', 'shield']);
    r.choose(1);
  }
  const campaign = fresh(),
    tiers = new Set();
  for (let i = 0; i < 200; i++) {
    campaign.xp = campaign.xpGoal;
    campaign.deal();
    for (const c of campaign.choices) tiers.add(c.tier);
    campaign.choices = null;
  }
  assert.equal(tiers.size, 4);
});
test('combo scoring, expiry, damage reset, shields and double coins', () => {
  const r = isolated();
  r.squad = 4;
  grant(r, 'shield');
  grant(r, 'bounty');
  for (let i = 0; i < 5; i++) r.damage(r.spawnEnemy(0, 2), 100);
  assert.equal(r.score, 600);
  assert.equal(r.coins, 10);
  assert.equal(r.bounty, 35);
  r.hurt(2);
  assert.equal(r.combo, 5);
  assert.equal(r.squad, 4);
  assert.equal(r.shields, 0);
  step(r, 151);
  assert.equal(r.combo, 0);
  assert.equal(r.peakCombo, 5);
  for (let i = 0; i < 35; i++) r.damage(r.spawnEnemy(0, 2), 100);
  assert.equal(r.scoreFactor, 5);
  assert.equal(r.bounty, 0);
  r.hurt(1);
  assert.equal(r.squad, 3);
  assert.equal(r.combo, 0);
  assert.equal(r.peakCombo, 35);
});
test('Gate Master updates visible and future gates without increasing penalties', () => {
  const r = fresh(),
    values = r.gates.map((g) => g.value);
  grant(r, 'gates');
  assert.deepEqual(
    r.gates.map((g) => g.value),
    [values[0] * 2, 6, 1],
  );
  r.cross(r.gates[1]);
  assert.equal(r.boost, 6);
  r.gates = [];
  r.row(12);
  assert.ok(r.gates.every((g) => g.value % 2 === 0));
  grant(r, 'recruits');
  assert.equal(r.squad, 6);
});
test('chain lightning and ricochet hit distinct nearby targets without recursion', () => {
  for (const id of ['chain', 'bounce']) {
    const r = isolated();
    grant(r, id);
    for (let i = 0; i < 5; i++) r.spawnEnemy(1.2 * i, 1);
    r.fire();
    r.updateShots(dt);
    assert.equal(r.enemies.items.filter((e) => e.hp < e.max).length, id === 'chain' ? 4 : 2);
    assert.equal(r.enemies.items[0].hp, 12);
  }
});
test('vortex pulls regular enemies and orbital strike respects radius and cooldown', () => {
  const r = isolated();
  grant(r, 'hole');
  const a = r.spawnEnemy(0, 12),
    b = r.spawnEnemy(2, 12),
    far = r.spawnEnemy(5, 28);
  r.special(dt);
  assert.ok(b.x < 2 && a.hp < a.max);
  grant(r, 'orbital');
  r.special(dt);
  assert.equal(r.kills, 2);
  assert.ok(far.hp === far.max);
  r.special(dt);
  assert.ok(far.hp === far.max);
});
test('every weapon retains its full volley with all fire-rate and multishot stacks', () => {
  F.weapons.forEach((w, gun) => {
    const r = isolated();
    r.data.up[1] = 10;
    r.squad = 15;
    r.boost = 20;
    for (const id of ['rapid', 'rapid', 'rapid', 'multi', 'multi', 'power', 'chain', 'blast', 'bounce'])
      grant(r, id);
    if (gun) r.reward({ kind: 'weapon', gun });
    r.spin = 1;
    assert.equal(r.gun, gun);
    assert.ok(r.evolved[gun]);
    const expected = 15 * 20 * w.power * 1.2 * ((w.count || 1) + 1.4 + (gun === 0 ? 1 : 0));
    for (let j = 0; j < 300; j++) {
      r.reload -= dt;
      if (r.reload <= 0) {
        const before = r.shots.n;
        r.fire();
        let total = 0;
        for (let i = before; i < r.shots.n; i++) total += r.shots.items[i].power;
        assert.ok(Math.abs(total - expected) < 0.001, w.name + ' lost damage');
      }
      r.updateShots(dt);
    }
  });
});
test('each recipe works in either acquisition order and persists discovery only', () => {
  F.evolutions.forEach((recipe, gun) => {
    for (const cardFirst of [true, false]) {
      const r = isolated(),
        events = [];
      r.emit = (type) => events.push(type);
      if (cardFirst) grant(r, recipe.card);
      if (gun) r.reward({ kind: 'weapon', gun });
      if (!cardFirst) grant(r, recipe.card);
      assert.equal(r.weaponName, recipe.name);
      if (gun) r.reward({ kind: 'weapon', gun });
      assert.equal(events.filter((x) => x === 'evolve').length, 1);
      const saved = F.load({ getItem: () => JSON.stringify(r.data) });
      assert.equal(saved.discovered[gun], true);
      r.reset(0, 1);
      assert.equal(r.evolved.some(Boolean), false);
      assert.deepEqual(r.arsenal, [0]);
      assert.equal(r.data.discovered[gun], true);
    }
  });
  const old = F.load({ getItem: () => JSON.stringify({ coins: 111, cleared: 2, up: [3, 2, 1] }) });
  assert.equal(old.coins, 111);
  assert.equal(old.levels, 3);
  assert.deepEqual(old.up, [3, 2, 1]);
  assert.ok(!old.discovered.some(Boolean));
});
test('all modes offer a matching card without duplicating cards or eliminating rare choices', () => {
  for (let mode = 0; mode < 3; mode++)
    for (let gun = 0; gun < 5; gun++) {
      const r = fresh(mode);
      if (gun) r.reward({ kind: 'weapon', gun });
      r.xp = r.xpGoal;
      r.deal();
      assert.equal(new Set(r.choices).size, 3);
      assert.ok(r.choices.some((c) => c.id === F.evolutions[gun].card));
      assert.ok(r.choices.some((c) => c.tier > 0));
    }
});
test('switching keeps cooldown, evolution and in-flight projectiles intact', () => {
  const r = isolated();
  grant(r, 'multi');
  r.fire();
  const cooldown = r.reload;
  assert.equal(r.shots.n, 5);
  assert.ok(r.shots.items[3].vx < 0 && r.shots.items[4].vx > 0);
  r.reward({ kind: 'weapon', gun: 3 });
  assert.equal(r.gun, 0);
  assert.equal(r.equip(4), false);
  assert.equal(r.cycleWeapon(-1), true);
  assert.equal(r.gun, 3);
  assert.equal(r.reload, cooldown);
  assert.equal(r.shots.items[0].gun, 0);
  assert.ok(r.shots.items[0].evolved);
  r.cycleWeapon(1);
  assert.equal(r.weaponName, 'Bullet Storm');
});
test('Gatling Overdrive ramps up, pierces every fourth volley and resets on switch', () => {
  const r = isolated();
  r.reward({ kind: 'weapon', gun: 1 });
  grant(r, 'rapid');
  step(r, 111);
  assert.equal(r.spin, 1);
  r.shots.clear();
  r.volleys = 0;
  r.reload = 0;
  for (let i = 0; i < 4; i++) r.fire();
  assert.ok(Math.abs(r.reload - 4 / (9 * 1.25 * 1.4)) < 1e-6);
  assert.deepEqual(
    r.shots.items.slice(0, 4).map((p) => p.pierce),
    [1, 1, 1, 2],
  );
  r.equip(0);
  assert.equal(r.spin, 0);
});
test('Shatter Cannon sends shards to three distinct nearby enemies', () => {
  const r = isolated();
  r.reward({ kind: 'weapon', gun: 2 });
  grant(r, 'bounce');
  r.spawnEnemy(0, 1, 2);
  const targets = [1.4, 2.4, -1.7, 5].map((x) => r.spawnEnemy(x, 1, 2));
  r.fire();
  r.shots.n = 1;
  r.updateShots(dt);
  assert.ok(targets.slice(0, 3).every((e) => e.hp < e.max));
  assert.equal(targets[3].hp, targets[3].max);
});
test('Plasma Arc pierces five and chains through a pack', () => {
  const r = isolated();
  grant(r, 'chain');
  r.reward({ kind: 'weapon', gun: 3 });
  for (let i = 0; i < 7; i++) r.spawnEnemy(i, 1, 2);
  r.fire();
  assert.equal(r.shots.items[0].pierce, 5);
  r.updateShots(dt);
  assert.equal(r.enemies.items.filter((e) => e.hp < e.max).length, 6);
  assert.equal(r.chainReady, 0.12);
});
test('Explosive Damage applies splash only on the fourth normal volley', () => {
  const r = isolated();
  grant(r, 'blast');
  r.spawnEnemy(0, 1, 2);
  const near = r.spawnEnemy(1.3, 1, 2);
  for (let i = 0; i < 3; i++) {
    r.fire();
    r.updateShots(dt);
  }
  assert.equal(near.hp, near.max);
  r.fire();
  r.updateShots(dt);
  assert.ok(Math.abs(near.hp - (near.max - 12 * 0.35)) < 1e-6);
});
test('Meteor Barrage respects cooldown and advances during live choices', () => {
  const r = isolated();
  grant(r, 'blast');
  r.reward({ kind: 'weapon', gun: 4 });
  const target = r.spawnEnemy(0, 1, 2),
    near = r.spawnEnemy(3.2, 1, 2);
  r.fire();
  r.updateShots(dt);
  assert.ok(near.hp < near.max);
  assert.equal(r.meteors.length, 3);
  assert.ok(target.hp > 0);
  r.queueMeteors(1, 1);
  assert.equal(r.meteors.length, 3);
  r.xp = r.xpGoal;
  r.deal();
  step(r, 1);
  assert.equal(r.meteors[0].left, 0.32 - dt);
  r.choose(0);
  for (let i = 0; i < 36; i++) r.special(dt);
  assert.equal(r.meteors.length, 0);
  assert.equal(r.kills, 2);
});
test('wave schedule introduces the full roster without exhausting the pool', () => {
  const r = isolated(),
    seen = new Set();
  for (let i = 0; i < 5; i++) {
    r.spawnWave();
    for (let j = 0; j < r.enemies.n; j++) seen.add(r.enemies.items[j].type);
    while (r.enemies.n) r.removeEnemy(0);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 4, 5, 6, 7]);
  assert.equal(r.guards.length, 0);
});
test('shield units reduce nearby damage once, and the field drops immediately on defeat', () => {
  const r = isolated(),
    g = r.spawnEnemy(0, 7, 4),
    other = r.spawnEnemy(1, 7, 4);
  const a = r.spawnEnemy(0, 8),
    far = r.spawnEnemy(0, 15);
  r.damage(a, 10);
  r.damage(far, 10);
  assert.equal(a.hp, 20);
  assert.equal(far.hp, 14);
  r.damage(g, 1000);
  r.damage(other, 1000);
  r.damage(a, 10);
  assert.equal(a.hp, 10);
  step(r, 1);
  assert.equal(r.guards.length, 0);
  const reused = r.spawnEnemy(0, 8, 1);
  assert.ok([g, other].includes(reused));
  assert.equal(r.protectedBy(a), null);
});
test('swarmers split after splash resolution, exactly once', () => {
  const r = isolated();
  r.gun = 4;
  r.reload = 0;
  r.spawnEnemy(0, 1.3, 5);
  step(r, 3);
  const mites = r.enemies.items.slice(0, r.enemies.n).filter((e) => e.type === 8);
  assert.equal(mites.length, 2);
  assert.ok(mites.every((e) => e.hp === e.max));
  for (const e of mites) r.damage(e, 100);
  step(r, 1);
  assert.equal(r.enemies.n, 0);
  assert.equal(r.kills, 3);
});
test('runners change direction, tanks are durable, elites dash and pay only once', () => {
  const r = isolated();
  r.reload = 20;
  r.x = r.target = 3;
  const runner = r.spawnEnemy(0, 42, 1),
    tank = r.spawnEnemy(1, 42, 2),
    elite = r.spawnEnemy(-2, 17, 6);
  assert.ok(tank.hp >= 4 * r.spawnEnemy(3, 43).hp);
  const offsets = [];
  for (let i = 0; i < 66; i++) {
    const x = runner.x;
    r.step(dt);
    offsets.push(runner.x - x);
  }
  assert.ok(offsets.some((dx) => dx < 0) && offsets.some((dx) => dx > 0));
  assert.ok(elite.x > 2.7);
  assert.equal(elite.dashX, 3);
  r.damage(elite, 1000);
  r.damage(elite, 1000);
  assert.equal(r.elites, 1);
  assert.equal(r.coins, 20);
});
test('drone warning continues through level-ups, can be interrupted, and an uninterrupted strike hits once', () => {
  const r = isolated();
  r.squad = 5;
  r.reload = 10;
  const drone = r.spawnEnemy(3, 15, 7);
  step(r, 2);
  const time = r.warning.time;
  assert.equal(r.warning.owner, drone);
  r.xp = r.xpGoal;
  r.deal();
  step(r, 30);
  assert.ok(r.warning.time < time);
  r.choose(r.choices.findIndex((c) => !['shield', 'recruits', 'hole', 'orbital'].includes(c.id)));
  r.damage(drone, 1e4);
  assert.equal(r.warning, null);
  step(r, 85);
  assert.equal(r.squad, 5);
  r.spawnEnemy(3, 13, 7);
  step(r, 100);
  assert.equal(r.squad, 4);
  assert.equal(r.warning, null);
});
test('five robot bosses each have a second phase and their attacks always leave a reachable opening', () => {
  const names = new Set(),
    patterns = new Set();
  for (let variant = 0; variant < 5; variant++) {
    const r = fresh(0, variant + 1);
    r.data.skin = 'robots';
    r.spawnBoss();
    const b = r.boss;
    names.add(b.name);
    for (let stage = 1; stage <= 2; stage++) {
      if (stage === 2) r.damage(b, b.max * (variant === 1 ? 1.4 : 0.56));
      assert.equal(b.stage, stage);
      for (let j = 0; j < 8; j++) {
        r.x = [-4.4, 0, 4.4][j % 3];
        r.bossAttack(b);
        const w = r.warning;
        if (!j && stage === 1) patterns.add(w.label);
        const safe = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) =>
          w.lanes.every((l) => Math.abs(x - l.x) > l.width / 2 + 0.24),
        );
        assert.ok(safe.length > 0, b.name);
        r.squad = 15;
        r.target = safe[0];
        let x = r.x;
        for (let i = 0; i < Math.floor((w.time - 0.2) * 60); i++)
          x += F.clamp((r.target - x) * 16, -15, 15) * dt;
        r.x = x;
        r.resolveWarning(w.time + dt);
        assert.equal(r.squad, 15, b.name);
      }
    }
  }
  assert.equal(names.size, 5);
  assert.equal(patterns.size, 5);
});
test('Hex Titan loses armor with both escorts and restores them once at half health', () => {
  const r = fresh(0, 2);
  r.data.skin = 'robots';
  r.spawnBoss();
  const b = r.boss;
  assert.equal(r.guards.length, 2);
  r.damage(b, 100);
  assert.equal(b.max - b.hp, 40);
  for (const guard of r.guards) r.damage(guard, 1e6);
  r.damage(b, 100);
  assert.equal(b.max - b.hp, 140);
  r.damage(b, b.max * 0.5);
  assert.equal(r.guards.filter((g) => g.hp > 0).length, 2);
  r.damage(b, 1e6);
  assert.ok(r.guards.every((g) => g.hp <= 0));
  assert.equal(r.outcome, 'win');
});
test('Overlord sweeps three lanes and Eclipse reverses the opening after a blink', () => {
  const r = fresh(0, 3);
  r.data.skin = 'robots';
  r.spawnBoss();
  const centers = [];
  for (let i = 0; i < 3; i++) {
    r.bossAttack(r.boss);
    centers.push(r.warning.lanes[0].x);
    r.warning = null;
  }
  assert.deepEqual(
    centers.map((x) => Math.abs(x)),
    [4, 0, 4],
  );
  assert.equal(centers[0], -centers[2]);
  r.reset(0, 5);
  r.spawnBoss();
  r.damage(r.boss, r.boss.max * 0.55);
  r.bossAttack(r.boss);
  const first = r.boss.x;
  r.warning = null;
  r.bossAttack(r.boss);
  assert.equal(r.boss.x, -first);
  assert.equal(r.warning.label, 'Polarity flip');
  r.damage(r.boss, 1e8);
  assert.equal(r.warning, null);
});
test('every eighth volley produces critical direct hits even after splitting, and pooled shots reset', () => {
  const r = isolated(),
    hits = [];
  r.emit = (...args) => {
    if (args[0] === 'hit') hits.push(args);
  };
  for (let i = 1; i <= 8; i++) {
    r.shots.clear();
    r.fire();
    assert.equal(r.shots.items[0].critical, i === 8);
  }
  r.multiply(r.shots.items[0], 3);
  const target = r.spawnEnemy(0, 1, 2);
  target.hp = target.max = 100;
  r.updateShots(dt);
  assert.equal(target.hp, 46);
  assert.equal(r.criticalHits, 3);
  assert.equal(r.damageDealt, 54);
  assert.ok(hits.every((hit) => hit[1] === 18 && hit[5] === true));
  r.fire();
  assert.equal(r.shots.items[0].critical, false);
  r.damage(target, 9999);
  assert.equal(r.damageDealt, 100);
});
test('critical hits respect shielding and do not amplify splash damage', () => {
  const r = isolated();
  const foe = r.spawnEnemy(0, 1, 2);
  foe.hp = foe.max = 1000;
  const guard = r.spawnEnemy(1.7, 1, 4);
  guard.hp = guard.max = 1000;
  r.gun = 4;
  r.volleys = 7;
  r.fire();
  r.updateShots(dt);
  assert.equal(foe.hp, 1000 - 44 * 1.5 * 0.4);
  assert.equal(guard.hp, 1000 - 44 * 0.75);
  assert.equal(r.criticalHits, 1);
});
test('hit indicators reflect the source and only count actual squad losses', () => {
  const r = isolated(),
    events = [];
  r.emit = (...event) => events.push(event);
  r.squad = 3;
  r.x = 1;
  r.cross({ kind: 'loss', x: -1, value: 1 });
  assert.deepEqual(events[0], ['hurt', 1, 1, 0, -2]);
  r.hitTime = 0;
  r.warn(r.spawnEnemy(0, 15, 7), 'test', [{ x: 2, width: 3 }], dt, 4);
  r.resolveWarning(dt);
  assert.deepEqual(
    events.find((e) => e[0] === 'hurt' && e[4] > 0),
    ['hurt', 2, 1, 0, 1],
  );
  assert.equal(r.outcome, 'loss');
  assert.equal(r.gatesTaken, 0);
});
test('run report resets all counters while retaining the previous mode record', () => {
  const r = isolated();
  r.cross({ kind: 'multi', x: 0, value: 3 });
  r.reward({ kind: 'coins' });
  r.damage(r.spawnEnemy(0, 1, 0), 100, true);
  r.finish(true);
  assert.deepEqual([r.gatesTaken, r.barrelsOpened, r.criticalHits], [1, 1, 1]);
  const best = r.score;
  assert.equal(r.previousBest, 0);
  r.reset(0, 2);
  assert.equal(r.previousBest, best);
  assert.deepEqual([r.gatesTaken, r.barrelsOpened, r.criticalHits, r.damageDealt], [0, 0, 0, 0]);
  r.reset(1, 1);
  assert.equal(r.previousBest, 0);
});
test('v1.4 saves migrate and keep the three scores, upgrades, coins, unlocks and settings', () => {
  const legacy = {
    best: [123, 456, 789],
    coins: 2500,
    up: [3, 2, 1],
    cleared: 8,
    discovered: [true, false, true],
    muted: true,
  };
  const d = F.load({ getItem: () => JSON.stringify(legacy) });
  assert.deepEqual(d.best, [123, 456, 789, 0]);
  assert.equal(d.coins, 2500);
  assert.deepEqual(d.up, legacy.up);
  assert.equal(d.levels, 9);
  assert.ok(d.discovered[2] && d.muted);
  assert.deepEqual(d.mastery, [0, 0, 0]);
  assert.equal(d.captain, 0);
  const invalid = F.load({
    getItem: () =>
      JSON.stringify({
        captain: -5,
        mastery: [-1, 300],
        builds: [
          [1, 1, 1],
          [9, 2, 2],
        ],
      }),
  });
  assert.equal(invalid.captain, 0);
  assert.deepEqual(invalid.builds, [
    [0, 0, 0],
    [0, 2, 0],
    [0, 0, 0],
  ]);
});
test('mastery and mutually exclusive skills save independently and apply on the next deployment', () => {
  const r = isolated(),
    d = r.data;
  assert.equal(F.train(d, 0, 2), false);
  r.damage(r.spawnEnemy(0, 4, 6), 9999);
  assert.equal(d.mastery[0], 5);
  r.spawnBoss();
  r.damage(r.boss, 1e8);
  assert.equal(d.mastery[0], 55);
  d.mastery[0] = 300;
  assert.equal(F.train(d, 2, 2), false);
  assert.equal(F.train(d, 0, 1), true);
  assert.equal(F.train(d, 0, 2), true);
  assert.equal(F.train(d, 1, 1), true);
  assert.deepEqual(r.build, [0, 0, 0]);
  r.reset(0, 1);
  assert.equal(r.squad, 5);
  assert.equal(r.chargeRate, 1.3);
  assert.equal(r.charge, 50);
  d.captain = 1;
  r.reset(0, 1);
  assert.equal(r.squad, 3);
  assert.equal(r.chargeRate, 1);
  assert.deepEqual(F.load({ getItem: () => JSON.stringify(d) }), d);
});
test('abilities charge through time, gates and kills and can be used during choices', () => {
  const r = isolated();
  assert.equal(r.activate(), false);
  step(r, 60);
  assert.ok(Math.abs(r.charge - 55) < 1e-6);
  r.cross({ kind: 'add', value: 1 });
  r.damage(r.spawnEnemy(0, 8), 9999);
  assert.ok(Math.abs(r.charge - 63.35) < 1e-6);
  r.recharge(100);
  r.xp = r.xpGoal;
  r.deal();
  assert.equal(r.activate(), true);
  r.choose(0);
  assert.equal(r.activate(), false);
  r.xp = r.xpGoal;
  r.deal();
  step(r, 90);
  assert.ok(Math.abs(r.active - 2.5) < 1e-6);
  assert.equal(r.charge, 0);
  r.choose(0);
  step(r, 240);
  assert.equal(r.active, 0);
  r.finish(false);
  r.recharge(100);
  assert.equal(r.activate(), false);
});
function skilled(captain, signature) {
  const r = fresh();
  r.data.captain = captain;
  r.data.mastery[captain] = 900;
  F.train(r.data, 0, 1);
  F.train(r.data, 2, signature);
  r.reset(0, 1);
  r.gates = [];
  r.nextWave = r.nextGate = r.nextBarrel = Infinity;
  assert.equal(r.activate(), true);
  return r;
}
test('Aegis protects soldiers and existing shields, with distinct final tier choices', () => {
  const r = skilled(0, 1);
  assert.equal(r.squad, 5);
  r.shields = 1;
  r.cross({ kind: 'loss', value: 3 });
  assert.equal(r.squad, 5);
  assert.equal(r.shields, 1);
  step(r, 240);
  r.hurt(3);
  assert.equal(r.shields, 0);
  const other = skilled(0, 2);
  assert.equal(other.active, 6);
  assert.equal(other.squad, 3);
});
test('Overdrive doubles fire rate and preserves damage above 60 volleys per second', () => {
  const r = skilled(1, 1);
  r.fire();
  assert.equal(r.reload, 0.125);
  assert.ok(r.shots.items[0].critical);
  r.gun = 1;
  r.data.up[1] = 10;
  r.spin = 1;
  r.evolved[1] = true;
  r.perks.rapid = 3;
  r.reload = 0;
  r.shots.clear();
  r.fire();
  assert.equal(r.reload, dt);
  assert.ok(Math.abs(r.shots.items[0].power - (10 * 9 * 2 * 2 * 1.75 * 1.4) / 60) < 1e-6);
  assert.equal(skilled(1, 2).active, 6);
});
test('Arc storm prioritizes the nearest enemy and can trade damage for chain length', () => {
  for (const [tier, hits] of [
    [1, 5],
    [2, 10],
  ]) {
    const r = skilled(2, tier);
    for (let i = 11; i > 0; i--) r.spawnEnemy(0, i + 4);
    r.tickAbility(dt);
    assert.equal(r.kills, hits);
    assert.ok(r.enemies.items[10].hp <= 0);
    r.tickAbility(dt);
    assert.equal(r.kills, hits);
  }
});
test('Expedition offers six different routes, freezes between sectors and carries the build to Eclipse', () => {
  const r = fresh(3),
    offered = [];
  r.perks.multi = 1;
  r.reward({ kind: 'weapon', gun: 3 });
  for (let stage = 0; stage < 3; stage++) {
    const t = r.time;
    offered.push(...r.routeOptions);
    step(r, 120);
    assert.equal(r.time, t);
    assert.equal(r.activate(), false);
    assert.equal(r.selectRoute(2), false);
    assert.equal(r.selectRoute(0), true);
    assert.equal(r.selectRoute(0), false);
    assert.equal(r.perks.multi, 1);
    assert.equal(r.gun, 3);
    assert.equal(r.shots.n, 0);
    assert.equal(r.enemies.n, 0);
    assert.equal(r.guards.length, 0);
    while (r.choices) r.choose(0);
    r.spawnBoss();
    assert.equal(r.boss.variant, stage * 2);
    r.damage(r.boss, 1e9);
    assert.equal(r.bosses, stage + 1);
  }
  assert.equal(new Set(offered).size, 6);
  assert.equal(r.outcome, 'win');
  assert.equal(r.data.cleared, 0);
  assert.equal(r.score, r.data.best[3]);
  assert.equal(r.data.best[0], 0);
});
test('Expedition hazards apply only in the selected sector and coin reward requires a boss kill', () => {
  for (let id = 0; id < 6; id++) {
    const r = fresh(3);
    r.routeOptions = [id];
    r.selectRoute(0);
    assert.equal(r.coins, 0);
    r.spawnWave();
    const types = r.enemies.items.slice(0, r.enemies.n).map((e) => e.type);
    if (id === 0) {
      assert.equal(r.shields, 2);
      assert.ok(types.includes(7));
    }
    if (id === 1) {
      assert.equal(r.haste, 1.15);
      assert.equal(types.filter((x) => x === 2).length, 3);
    }
    if (id === 2) {
      assert.equal(r.squad, 7);
      assert.ok(types.includes(5));
    }
    if (id === 3) {
      assert.equal(r.bonus, 1.3);
      assert.ok(types.includes(4));
    }
    if (id === 4) {
      r.row(32);
      assert.equal(r.chargeRate, 1.4);
      assert.ok(r.gates.every((g) => g.kind !== 'multi'));
    }
    if (id === 5) {
      assert.ok(types.includes(6));
      r.spawnBoss();
      r.damage(r.boss, 1e8);
      assert.equal(r.coins, 200 + F.enemies[3].coins);
    }
  }
});
test('sector strikes lock early, always leave room to dodge and resolve exactly once', () => {
  for (const n of [1, 2])
    for (const x of [-4.4, -3, -1.6, -1, 0, 1, 1.6, 3, 4.4]) {
      const r = fresh(3);
      r.bosses = n;
      r.selectRoute(0);
      r.shields = 0;
      r.squad = 6;
      r.x = x;
      r.sectorStrike();
      const w = r.warning;
      assert.equal(w.lanes.length, n);
      assert.ok(w.lanes.some((l) => Math.abs(x - l.x) < l.width / 2));
      const safe = [-4, -3, -2, -1, 0, 1, 2, 3, 4].find((x) =>
        w.lanes.every((l) => Math.abs(x - l.x) > l.width / 2 + 0.24),
      );
      assert.notEqual(safe, undefined);
      r.x = safe;
      r.resolveWarning(2);
      assert.equal(r.squad, 6);
      r.sectorStrike();
      r.resolveWarning(2);
      assert.equal(r.squad, 4);
      assert.equal(r.warning, null);
    }
});
test('unspent levels queue without rerolling or overfilling a newly full squad', () => {
  const r = isolated();
  r.xp = r.goalAt(1) + r.goalAt(2) + r.goalAt(3) + 11;
  r.choices = [F.cards.find((c) => c.id === 'recruits')];
  r.squad = 15;
  assert.equal(r.pendingPicks, 3);
  assert.ok(r.choose(0));
  assert.equal(r.squad, 15);
  assert.equal(r.shields, 1);
  assert.equal(r.pendingPicks, 2);
  r.choose(0);
  r.choose(0);
  assert.equal(r.rank, 4);
  assert.equal(r.xp, 11);
  assert.equal(r.choices, null);
});
test('stronger squads get tougher, denser waves without changing existing enemies or countering boosts', () => {
  const weak = fresh(),
    full = fresh(),
    powered = fresh();
  full.squad = powered.squad = 15;
  Object.assign(powered.perks, { multi: 2, rapid: 3, power: 4, chain: 2 });
  for (const r of [weak, full, powered]) r.spawnWave();
  assert.ok(weak.enemies.n < full.enemies.n && full.enemies.n < powered.enemies.n);
  assert.ok(weak.nextWave > full.nextWave && full.nextWave > powered.nextWave);
  const hp = (r) => r.enemies.items[0].max;
  assert.ok(hp(weak) < hp(full) && hp(full) < hp(powered));
  const before = hp(full),
    pressure = full.pressure;
  full.boost = 20;
  full.active = 4;
  assert.equal(full.pressure, pressure);
  full.squad = 3;
  assert.equal(hp(full), before);
  assert.equal(full.spawnEnemy(0, 4).max, hp(weak));
  powered.perks.power = 999;
  assert.equal(powered.pressure, 1);
});
test('a maxed volley cannot erase a newly spawned wave at the horizon', () => {
  const r = isolated();
  r.squad = 15;
  r.gun = 1;
  r.boost = 20;
  r.boostTime = 8;
  r.data.up = [10, 10, 5];
  r.evolved[1] = true;
  Object.assign(r.perks, { multi: 2, rapid: 3, power: 4 });
  step(r, 80);
  r.wave = 3;
  r.spawnWave();
  const n = r.enemies.n;
  step(r, 45);
  assert.equal(r.enemies.n, n);
  assert.equal(r.kills, 0);
  assert.ok(r.enemies.items.slice(0, n).every((e) => e.hp === e.max));
  step(r, 120);
  assert.ok(r.kills > 0);
  assert.ok(r.shots.items.slice(0, r.shots.n).every((p) => p.z <= F.shotRange));
});
test('a Gate Master offer carried past the last gate grants protection and route picks stay separate', () => {
  const r = isolated();
  r.nextGate = Infinity;
  grant(r, 'gates');
  assert.equal(r.shields, 1);
  r.reset(3, 1);
  r.selectRoute(0);
  r.xp = r.xpGoal;
  r.deal();
  const pending = r.choices;
  r.spawnBoss();
  r.damage(r.boss, 1e9);
  assert.ok(r.routeOptions);
  assert.equal(r.choose(0), false);
  r.selectRoute(1);
  assert.equal(r.choices, pending);
  assert.equal(r.choose(0), true);
});

test('difficulty increases wave size and frequency for starter and upgraded squads', () => {
  for (const [mode, level] of [
    [0, 1],
    [0, 10],
    [1, 1],
    [3, 1],
  ]) {
    let lastSize = 0,
      lastDelay = Infinity;
    for (const preset of F.presets) {
      const r = fresh();
      r.data.preset = preset.id;
      if (level === 10) r.data.up = [10, 10, 5];
      r.reset(mode, level);
      if (mode === 3) r.selectRoute(0);
      if (level === 10) {
        r.squad = 15;
        r.perks.power = 3;
        r.perks.rapid = 3;
        r.wave = 1;
        assert.equal(r.pressure, 1);
      }
      r.spawnWave();
      assert.ok(r.enemies.n > lastSize);
      assert.ok(r.nextWave < lastDelay);
      lastSize = r.enemies.n;
      lastDelay = r.nextWave;
    }
  }
});
test('each mode scales boss health, reinforcement counts and timing', () => {
  for (let mode = 0; mode < 4; mode++) {
    let normalHP;
    for (const id of ['normal', 'easy', 'hard', 'nightmare']) {
      const r = fresh();
      r.data.preset = id;
      r.reset(mode, 1);
      if (mode === 3) r.selectRoute(0);
      if (mode !== 2) r.spawnBoss();
      const b = r.boss;
      if (id === 'normal') normalHP = b.max;
      const factor = { easy: 0.7, normal: 1, hard: 1.6, nightmare: 2.5 }[id];
      assert.equal(b.hp, normalHP * factor);
      assert.equal(b.adds, 3.8 * r.preset.interval);
      b.adds = 0;
      const n = r.enemies.n;
      r.updateBoss(b, dt);
      assert.equal(r.enemies.n - n, 7 + r.preset.reinforcements);
      assert.ok(b.adds > 0);
    }
  }
});
test('legacy records stay on Normal and other difficulties save independently', () => {
  let json = JSON.stringify({ best: [30, 40, 50, 60], coins: 90, cleared: 2 });
  const storage = {
    getItem: () => json,
    setItem: (_, s) => {
      json = s;
    },
  };
  const data = F.load(storage);
  assert.equal(data.preset, 'normal');
  const r = new F.Run(data, () => {});
  data.preset = 'hard';
  r.reset(0, 3);
  assert.equal(r.previousBest, 0);
  r.score = 120;
  r.finish(true);
  F.save(storage, data);
  const loaded = F.load(storage);
  assert.equal(loaded.preset, 'hard');
  assert.equal(loaded.levels, 4);
  assert.equal(loaded.coins, 190);
  assert.deepEqual(F.scoresFor(loaded), [5120, 0, 0, 0]);
  assert.deepEqual(F.scoresFor(loaded, 'normal'), [30, 40, 50, 60]);
  assert.deepEqual(F.scoresFor(loaded, 'nightmare'), [0, 0, 0, 0]);
  r.reset(0, 3);
  assert.equal(r.previousBest, 5120);
  json = JSON.stringify({ preset: 'unknown', records: { easy: [-1, 'bad', 3] } });
  const repaired = F.load(storage);
  assert.equal(repaired.preset, 'normal');
  assert.deepEqual(repaired.records.easy, [0, 0, 3, 0]);
});
test('skin selection survives reload and shares progress with older saves', () => {
  let json = JSON.stringify({ coins: 777, cleared: 6, preset: 'hard', records: { hard: [800, 0, 0, 0] } });
  const storage = {
    getItem: () => json,
    setItem: (_, s) => {
      json = s;
    },
  };
  const data = F.load(storage);
  assert.equal(data.skin, 'outbreak');
  for (const skin of ['robots', 'outbreak']) {
    data.skin = skin;
    F.save(storage, data);
    const saved = F.load(storage);
    assert.equal(saved.skin, skin);
    assert.equal(saved.coins, 777);
    assert.equal(saved.levels, 7);
    assert.equal(F.scoresFor(saved)[0], 800);
  }
  assert.equal(F.load({ getItem: () => '{"skin":"invalid"}' }).skin, 'outbreak');
});
test('mythical bosses retain robot health, hit areas and rewards with their own attacks', () => {
  for (let stage = 1; stage <= 5; stage++) {
    const simulate = (skin) => {
      const r = fresh(0, stage);
      r.data.skin = skin;
      r.spawnBoss();
      const boss = r.boss;
      assert.equal(boss.name, F.roster(skin).bosses[stage - 1].name);
      r.bossAttack(boss);
      assert.equal(!!r.warning.spell, skin === 'outbreak');
      r.damage(boss, 1e9);
      return [boss.max, boss.r, r.score, r.data.coins];
    };
    assert.deepEqual(simulate('outbreak'), simulate('robots'));
  }
});
function encounter(variant, stage = 1) {
  const r = fresh(0, variant + 1);
  r.spawnBoss();
  r.squad = 15;
  r.boss.z = 15;
  r.boss.stage = stage;
  r.boss.adds = Infinity;
  r.nextBarrel = Infinity;
  r.reload = 60;
  r.gates = [];
  return r;
}
test('a keyboard dodge works from either edge after 300 ms reaction time in both phases', () => {
  for (let i = 0; i < 5; i++)
    for (const stage of [1, 2])
      for (const x of [-4.4, -2, 0, 2, 4.4]) {
        const r = encounter(i, stage);
        r.target = r.x = x;
        for (let n = 0; n < 6; n++) {
          r.bossAttack(r.boss);
          const w = r.warning;
          const safe = [];
          for (let j = -22; j <= 22; j++) {
            const pos = j / 5;
            if (w.lanes.every((l) => Math.abs(pos - l.x) > l.width / 2 + 0.24)) safe.push(pos);
          }
          const start = r.x;
          const goal = safe.sort((a, b) => Math.abs(a - start) - Math.abs(b - start))[0];
          assert.ok(Number.isFinite(goal), w.label);
          for (let f = 0; r.warning && f < 240; f++) {
            if (f >= 18 && Math.abs(goal - r.x) > 0.11)
              r.target = F.clamp(r.x + Math.sign(goal - r.x) * 0.72, -4.4, 4.4);
            else r.target = r.x;
            r.x += F.clamp((r.target - r.x) * 16, -15, 15) * dt;
            r.resolveWarning(dt);
          }
          assert.equal(r.warning, null);
          assert.equal(r.squad, 15, w.label + ' from ' + start + ' to ' + goal);
        }
      }
});
test('bull rush locks on, gains armor, closes distance, hits once and exposes the retreat', () => {
  const r = encounter(0, 2),
    b = r.boss;
  r.x = r.target = 2;
  r.bossAttack(b);
  r.damage(b, 100);
  assert.equal(b.max - b.hp, 40);
  step(r, 76);
  assert.equal(b.x, 2);
  assert.ok(b.z < 15 && b.z > 2.65);
  step(r, 12);
  assert.ok(b.recovery > 0 && b.z < 3);
  assert.equal(r.squad, 13);
  r.damage(b, 100);
  assert.equal(b.max - b.hp, 190);
  r.target = -4;
  step(r, 65);
  assert.equal(b.z, 15);
  assert.equal(r.warning.label, 'Second charge');
  assert.equal(r.squad, 13);
  assert.ok(r.warning.lanes[0].x < -3);
});
test('eye sweep can be interrupted only after guards fall, otherwise the beam travels', () => {
  const r = encounter(1),
    b = r.boss;
  r.bossAttack(b);
  r.damage(b, b.max * 0.45);
  assert.ok(r.warning);
  for (const guard of r.guards) r.damage(guard, 1e8);
  r.damage(b, b.max * 0.16);
  assert.equal(r.warning, null);
  r.bossAttack(b);
  const w = r.warning;
  r.resolveWarning(w.time + dt);
  const x = w.beam.x;
  assert.equal(r.squad, 15);
  for (let i = 0; i < 75; i++) r.resolveWarning(dt);
  assert.ok(Math.abs(w.beam.x - x) > 5);
  assert.equal(r.squad, 13);
});
test('fire and venom remain dangerous after landing, with at most one hit or shield per cast', () => {
  for (const i of [2, 3])
    for (const shields of [0, 2]) {
      const r = encounter(i);
      r.bossAttack(r.boss);
      const w = r.warning;
      r.x = i === 2 ? 1.5 : 4;
      r.shields = shields;
      r.resolveWarning(w.time + dt);
      assert.ok(w.active);
      assert.equal(r.squad, 15);
      r.x = 0;
      for (let j = 0; j < 110; j++) {
        r.hitTime = Math.max(0, r.hitTime - dt);
        r.resolveWarning(dt);
      }
      assert.equal(r.warning, null);
      assert.equal(r.squad, shields ? 15 : 13);
      assert.equal(r.shields, shields ? 1 : 0);
    }
});
test('Cerberus retargets each bite and splits the last bite in phase two', () => {
  const r = encounter(4, 2);
  for (let j = 0; j < 3; j++) {
    r.x = j - 1;
    r.bossAttack(r.boss);
    assert.equal(r.warning.head, j);
    assert.equal(r.warning.lanes[0].x, j - 1);
    assert.equal(r.warning.lanes.length, j === 2 ? 2 : 1);
    r.hitTime = 0;
    r.resolveWarning(2);
  }
  assert.equal(r.squad, 11);
  assert.equal(r.boss.follow, 0);
});
test('boss death and restart clear active magic, recovery and queued hits', () => {
  for (let i = 0; i < 5; i++) {
    const r = encounter(i, 2);
    r.bossAttack(r.boss);
    if (i === 2 || i === 3) r.resolveWarning(1.3);
    r.damage(r.boss, 1e9);
    assert.equal(r.warning, null);
    r.reset(2, 1);
    assert.equal(r.warning, null);
    assert.equal(r.boss.recovery, 0);
    assert.equal(r.boss.follow, 0);
  }
});
test('piercing shots hit overlapping targets only once and can hit a reused enemy slot', () => {
  const r = isolated();
  r.gun = 3;
  r.evolved[3] = true;
  // Isolate piercing from the separate Plasma Arc proc.
  r.chainReady = Infinity;
  const a = r.spawnEnemy(0, 2, 2),
    b = r.spawnEnemy(0, 2, 2);
  r.fire();
  for (let i = 0; i < 5; i++) r.updateShots(dt / 2);
  assert.equal(a.hp, a.max - 18);
  assert.equal(b.hp, b.max - 18);
  r.removeEnemy(0);
  const c = r.spawnEnemy(0, 3.8, 2);
  assert.equal(c, a);
  r.updateShots(dt);
  assert.equal(c.hp, c.max - 18);
});
test('pistol bonus applies to bosses and elites only', () => {
  for (const type of [0, 2, 3, 6]) {
    const r = isolated();
    const e = r.spawnEnemy(0, 1, type);
    r.fire();
    r.updateShots(dt);
    assert.ok(Math.abs(e.max - e.hp - (type === 3 || type === 6 ? 17.4 : 12)) < 1e-6);
  }
});
test('rocket splash falls off at the rim and never damages outside the blast', () => {
  const r = isolated();
  r.gun = 4;
  r.spawnEnemy(0, 1, 2);
  const [inner, edge, out] = [1.4, 2.6, 3].map((x) => r.spawnEnemy(x, 1, 2));
  r.fire();
  r.updateShots(dt);
  assert.equal(inner.max - inner.hp, 33);
  assert.ok(edge.hp < edge.max && edge.hp > inner.hp);
  assert.equal(out.hp, out.max);
});
test('a full squad converts only excess gate and barrel recruits to coins', () => {
  const r = isolated();
  r.squad = 14;
  const gate = { kind: 'add', value: 3 };
  r.cross(gate);
  assert.equal(gate.reward, '+1 squad · +10 coins');
  assert.equal(r.squad, 15);
  r.reward({ kind: 'squad' });
  assert.equal(r.overflowCoins, 25);
  assert.equal(r.coins, 25);
  assert.equal(r.data.coins, 25);
  r.reset(0, 1);
  assert.equal(r.overflowCoins, 0);
  assert.equal(r.data.coins, 25);
});
test('at two soldiers the next coin barrel and otherwise missing green gate provide recruits', () => {
  for (const n of [2, 3]) {
    const r = isolated();
    r.squad = n;
    r.barrelRow = 5;
    r.spawnBarrel(20);
    assert.equal(r.barrels[0].kind, n === 2 ? 'squad' : 'coins');
    r.gateRow = 2;
    r.row(20);
    assert.equal(
      r.gates.some((g) => g.kind === 'add'),
      n === 2,
    );
  }
});
test('difficulty spaces later cards while preserving the first pick and Boss Rush', () => {
  const r = fresh();
  const costs = F.presets.map((p) => {
    r.data.preset = p.id;
    r.reset(0, 1);
    assert.equal(r.xpGoal, 200);
    const later = r.goalAt(6);
    r.reset(2, 1);
    assert.equal(r.goalAt(6), 850);
    return later;
  });
  assert.ok(costs.every((x, i) => !i || x > costs[i - 1]));
});
test('Cyclops loses half of its shield per guard and breaking its gaze opens a counterattack', () => {
  const r = encounter(1),
    b = r.boss;
  r.damage(r.guards[0], 1e6);
  r.damage(b, 100);
  assert.equal(b.max - b.hp, 70);
  r.damage(r.guards[1], 1e6);
  r.bossAttack(b);
  r.damage(b, 0.16 * b.max);
  assert.equal(b.exposed, 1.5);
  assert.equal(r.warning, null);
});
test('clean beam and fire dodges open a short damage window without moving the boss forward', () => {
  for (const variant of [1, 3])
    for (const dodge of [true, false]) {
      const r = encounter(variant);
      const b = r.boss;
      r.bossAttack(b);
      let steps = 0;
      while (r.warning && steps++ < 220) {
        r.x = dodge ? 4 : 0;
        r.resolveWarning(dt);
      }
      assert.equal(b.exposed, dodge ? 1.5 : 0);
      const before = b.hp;
      r.damage(b, 100);
      assert.equal(before - b.hp, (variant === 1 ? 40 : 100) * (dodge ? 1.5 : 1));
      for (let i = 0; i < 91; i++) r.updateBoss(b, dt);
      assert.equal(b.exposed, 0);
      assert.ok(b.z >= 14.9);
    }
});
test('damage number settings round-trip without changing older saves', () => {
  assert.equal(F.load().numbers, true);
  assert.equal(F.load({ getItem: () => '{"numbers":false}' }).numbers, false);
});
test('tactical rows rotate all six choices with a safe alternative', () => {
  const r = fresh();
  const seen = new Set();
  r.perks.gates = 1;
  for (let i = 1; i <= 9; i++) {
    r.gates = [];
    r.row(20);
    assert.ok(r.gates.some((g) => ['multi', 'add'].includes(g.kind)));
    for (const g of r.gates)
      if (F.tactical[g.kind]) {
        assert.equal(g.value, 1);
        seen.add(g.kind);
      }
  }
  assert.equal(seen.size, 6);
});
test('evolution gate gives the full arc without requiring a Chain Lightning pick', () => {
  const r = isolated();
  r.reward({ kind: 'weapon', gun: 3 });
  r.cross({ kind: 'evolution' });
  assert.ok(r.data.discovered[3]);
  assert.equal(r.perks.chain, 0);
  r.spawnEnemy(0, 1, 2);
  const b = r.spawnEnemy(2, 1, 2);
  r.fire();
  r.updateShots(dt);
  assert.ok(b.hp < b.max);
  assert.ok(r.weaponDamage[3] > 18);
  r.cross({ kind: 'evolution' });
  assert.equal(r.shields, 1);
});
test('golden gate stacks with bounty and doubles overflow for only ten seconds', () => {
  const r = isolated();
  r.cross({ kind: 'golden' });
  r.bounty = 1;
  r.damage(r.spawnEnemy(0, 9), 100);
  assert.equal(r.coins, 4);
  r.squad = 15;
  r.recruit(2);
  assert.equal(r.overflowCoins, 20);
  r.reward({ kind: 'coins' });
  assert.equal(r.coins, 84);
  step(r, 601);
  assert.equal(r.earn(1), 1);
  assert.equal(r.coins, 85);
});
test('berserker takes two soldiers once, preserves shields, and never trades the last soldier', () => {
  const r = fresh();
  r.cross({ kind: 'shield' });
  r.cross({ kind: 'berserker' });
  r.cross({ kind: 'berserker' });
  assert.equal(r.squad, 1);
  assert.equal(r.lost, 2);
  assert.equal(r.rage, 0.5);
  r.fire();
  assert.equal(r.shots.items[0].power, 18);
  for (let i = 0; i < 2; i++) r.cross({ kind: 'loss', value: 1 });
  assert.equal(r.shields, 0);
  assert.equal(r.squad, 1);
  r.cross({ kind: 'loss', value: 1 });
  assert.equal(r.deathCause, 'Red gate');
});
test('cursed gate summons eight elites and grants a temporary ×10 volley', () => {
  const r = isolated();
  r.cross({ kind: 'cursed' });
  r.fire();
  assert.equal(r.shots.n, 10);
  assert.equal(r.enemies.n, 8);
  assert.ok(r.enemies.items.slice(0, 8).every((e) => e.type === 6));
  r.enemies.clear();
  step(r, 196);
  assert.equal(r.boost, 1);
});
test('freeze slows enemies for five seconds without slowing attack warnings', () => {
  const r = isolated();
  r.cross({ kind: 'freeze' });
  const e = r.spawnEnemy(4, 40);
  const speed = r.speed + e.speed;
  r.advanceEnemy(e, 1);
  assert.ok(Math.abs(40 - e.z - speed * 0.35) < 1e-6);
  r.warn(null, 'Pulse', [{ x: -3, width: 2 }], 0.9, 1);
  step(r, 60);
  assert.equal(r.warning, null);
  r.enemies.clear();
  step(r, 241);
  assert.equal(r.freezeTime, 0);
});
test('armor breaks before health, overkill is capped and reused slots reset', () => {
  const r = isolated(),
    e = r.mutate(r.spawnEnemy(0, 9, 2), 'armored'),
    armor = e.armor;
  r.damage(e, 10, false, 4);
  assert.equal(e.hp, e.max);
  assert.equal(e.armor, armor - 10);
  r.damage(e, armor, false, 4);
  assert.equal(e.hp, e.max - 10);
  assert.ok(e.recoil > 0);
  r.damage(e, 1e7, false, 4);
  assert.equal(r.weaponDamage[4], e.max + armor);
  r.removeEnemy(0);
  const next = r.spawnEnemy(0, 10);
  assert.equal(e, next);
  assert.equal(next.mutation, null);
  assert.equal(next.recoil, 0);
  assert.equal(next.armor, 0);
});
test('regenerators heal after a delay and summoners spawn live pairs repeatedly', () => {
  const r = isolated(),
    e = r.mutate(r.spawnEnemy(5, 45, 2), 'regen');
  r.damage(e, 30);
  r.advanceEnemy(e, 0.25);
  assert.equal(e.hp, e.max - 30);
  r.advanceEnemy(e, 0.5);
  assert.ok(e.hp > e.max - 30 && e.hp <= e.max);
  r.mutate(r.spawnEnemy(-5, 47, 2), 'summon');
  step(r, 220);
  assert.equal(r.enemies.items.slice(0, r.enemies.n).filter((e) => e.type === 8).length, 4);
});
test('explosive mutations chain locally and credit each defeat once', () => {
  const r = isolated();
  const a = r.mutate(r.spawnEnemy(-4, 12), 'explosive');
  r.mutate(r.spawnEnemy(-1, 12), 'explosive');
  r.spawnEnemy(2, 12);
  const far = r.spawnEnemy(5, 12);
  r.damage(a, 100);
  step(r, 2);
  assert.equal(r.kills, 3);
  assert.equal(far.hp, far.max);
  assert.equal(r.blasts.length, 0);
});
test('mini-boss appears halfway from level 4, queues a free legendary without replacing a live choice', () => {
  for (const level of [3, 4, 10]) {
    const r = fresh(0, level);
    r.cycle = r.duration / 2;
    r.nextWave = r.nextGate = r.nextBarrel = Infinity;
    step(r, 1);
    if (level === 3) {
      assert.equal(r.mini, null);
      continue;
    }
    assert.ok(r.mini);
    r.xp = r.xpGoal;
    r.deal();
    const offer = r.choices;
    r.damage(r.mini, 1e7);
    step(r, 2);
    assert.equal(r.mini, null);
    assert.equal(r.choices, offer);
    assert.equal(r.pendingPicks, 2);
    r.choose(0);
    assert.ok(r.legendDraft);
    const xp = r.xp;
    const time = r.time;
    step(r, 12);
    assert.ok(r.time > time);
    assert.ok(r.choices.every((c) => c.tier === 3));
    r.choose(0);
    assert.equal(r.rank, 2);
    assert.equal(r.xp, xp);
    assert.equal(r.legendPicks, 0);
    assert.equal(r.bossTimes.length, 1);
    r.cycle = r.duration;
    step(r, 1);
    assert.ok(r.boss && !r.mini);
  }
});
test('legendary choices remain usable with every legendary perk already active', () => {
  const r = isolated();
  Object.assign(r.perks, { orbital: 1, hole: 1, gates: 1 });
  r.legendPicks = 1;
  r.deal();
  assert.equal(r.choices.length, 3);
  r.choose(0);
  assert.equal(r.shields, 3);
  assert.equal(r.rank, 1);
});
test('reports separate weapon damage from abilities, count recruits, record death and reset', () => {
  const r = fresh();
  r.recruit(6);
  assert.equal(r.recruited, 6);
  r.perks.power = 1;
  const e = r.spawnEnemy(0, 12, 2);
  r.damage(e, 30, false, 1);
  r.damage(e, 20);
  assert.equal(r.weaponDamage[1], 30);
  assert.equal(r.damageDealt, 50);
  assert.equal(r.topPerk, 'Power Surge');
  r.hurt(20, 0, 'Grave rupture');
  assert.equal(r.lost, 9);
  assert.equal(r.deathCause, 'Grave rupture');
  assert.equal(r.grade, 'D');
  r.reset(0, 1);
  assert.equal(r.recruited, 0);
  assert.equal(r.weaponDamage[1], 0);
  assert.equal(r.deathCause, '');
  r.peakCombo = 50;
  r.finish(true);
  assert.equal(r.grade, 'S+');
});
test('both mini-bosses telegraph a dodgeable lane, cancel it on defeat and never overlap the final boss', () => {
  for (const skin of ['robots', 'outbreak']) {
    const r = fresh(0, 5);
    r.data.skin = skin;
    r.gates = [];
    r.reload = r.nextWave = r.nextBarrel = r.nextGate = Infinity;
    r.cycle = r.duration / 2;
    step(r, 95);
    assert.equal(r.mini.name, skin === 'robots' ? 'Siege Sentinel' : 'Gravekeeper');
    assert.equal(r.warning.owner, r.mini);
    r.target = 4;
    step(r, 90);
    assert.equal(r.lost, 0);
    r.cycle = r.duration;
    step(r, 150);
    assert.equal(r.boss, null);
    assert.equal(r.warning.owner, r.mini);
    r.damage(r.mini, 1e9);
    assert.equal(r.warning, null);
    step(r, 1);
    assert.ok(r.boss);
    assert.equal(r.mini, null);
  }
});
test('all modes keep their encounter rules and Boss Rush stays gate free', () => {
  for (const mode of [0, 1, 2, 3]) {
    const r = fresh(mode, 1);
    if (mode === 3) r.selectRoute(0);
    if (mode === 2) {
      assert.equal(r.gates.length, 0);
      assert.ok(r.boss);
      continue;
    }
    r.row(22);
    r.row(29);
    assert.ok(r.gates.some((g) => F.tactical[g.kind]));
    r.cycle = r.duration / 2;
    step(r, 1);
    assert.equal(r.mini, null);
  }
});
