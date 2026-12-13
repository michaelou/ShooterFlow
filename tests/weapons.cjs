// Same three soldiers, no gates or permanent upgrades. Compare 10 seconds
// of sustained fire on a boss-sized target and on a stationary, packed wave.
const F = require('../game.js');
function damage(gun, evolved, pack) {
  const r = new F.Run(
    F.load(),
    () => {},
    () => 0.5,
  );
  r.gates = [];
  r.nextBarrel = r.nextWave = r.nextGate = Infinity;
  r.gun = gun;
  if (evolved) {
    r.perks[F.evolutions[gun].card] = 1;
    r.evolved[gun] = true;
  }
  const place = (x, z, type) => {
    const e = r.spawnEnemy(x, z, type);
    e.hp = e.max = 1e9;
    e.stage = 1;
  };
  if (pack) {
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 5; j++) place(i * 1.12, 12 + j * 1.5, 0);
  } else place(0, 15, 3);
  let start;
  for (let i = 0; i < 720; i++) {
    if (i === 120) start = r.damageDealt;
    r.time = i / 60;
    r.reload -= 1 / 60;
    if (r.reload <= 0) r.fire();
    r.updateShots(1 / 60);
    r.special(1 / 60);
    r.spin = Math.min(1, r.spin + 1 / 108);
  }
  return Math.round((r.damageDealt - start) / 10);
}
console.table(
  F.weapons.map(({ name }, gun) => ({
    name,
    boss: damage(gun, false, false),
    pack: damage(gun, false, true),
    evolvedBoss: damage(gun, true, false),
    evolvedPack: damage(gun, true, true),
  })),
);
