const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('request', (req) => {
      if (!req.url().startsWith('file:')) errors.push(req.url());
    });
    page.setDefaultTimeout(7500);
    const click = (id) => page.click('[data-act="' + id + '"]:visible');
    const shot = (name) => page.screenshot({ path: 'tests/' + name + '.png' });
    await page.goto(pathToFileURL(process.cwd() + '/index.html').href);
    await page.waitForFunction(() => scene?.width);
    await shot('front');
    const skin = () => page.locator('#skins [aria-pressed=true]').textContent();
    assert.equal(await skin(), 'Soldiers vs Zombies');
    const original = await page.locator('#commander img').getAttribute('src');
    const batchCount = await page.evaluate(() => scene.batches.length);
    await click('skin-robots');
    assert.equal(await skin(), 'Robots vs Robots');
    assert.notEqual(await page.locator('#commander img').getAttribute('src'), original);
    await page.reload();
    await page.waitForFunction(() => scene?.width);
    assert.equal(await skin(), 'Robots vs Robots');
    await shot('classic');
    await click('rush');
    assert.equal(await page.evaluate(() => run.boss.name), 'The Warden');
    await click('pause');
    await click('home');
    for (let i = 0; i < 2; i++) {
      await click('skin-outbreak');
      await click('skin-robots');
    }
    await click('skin-outbreak');
    assert.equal(await page.evaluate(() => scene.batches.length), batchCount);
    assert.equal(await page.locator('#commander img').getAttribute('src'), original);
    const chosen = () => page.locator('#presets [aria-pressed=true]').textContent();
    assert.equal(await chosen(), 'Normal');
    for (const name of ['Easy', 'Hard', 'Nightmare']) {
      await click('difficulty-' + name.toLowerCase());
      assert.equal(await chosen(), name);
    }
    await shot('difficulty');
    await page.reload();
    await page.waitForFunction(() => scene?.width);
    assert.equal(await chosen(), 'Nightmare');
    assert.equal(await skin(), 'Soldiers vs Zombies');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('smallMenu');
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll('#skins button, #presets button, #menu footer button')].every((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            r.bottom <= innerHeight &&
            b.scrollWidth <= b.clientWidth + 1
          );
        }),
      ),
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await click('rush');
    assert.equal(await page.evaluate(() => run.boss.name), 'Minotaur');
    assert.equal(await page.locator('#runPreset').textContent(), 'Nightmare');
    assert.equal(await page.evaluate(() => run.boss.max), 2150 * 2.5);
    assert.ok(
      await page.evaluate(() => {
        for (const score of [888888, 8888888, 888888888, 10000000000]) {
          run.score = score;
          drawHud();
          if ($('score').scrollWidth > $('score').clientWidth + 1) return false;
        }
        run.score = 0;
        return true;
      }),
    );
    await page.evaluate(() => {
      run.score = 2345;
    });
    await click('pause');
    await click('home');
    assert.match(await page.locator('.red small').textContent(), /Best score/);
    await click('difficulty-normal');
    assert.equal(await page.locator('.red small').textContent(), 'Defeat 5 bosses');
    assert.deepEqual(await page.evaluate(() => [data.best[2], data.records.nightmare[2]]), [0, 2345]);
    await click('commanders');
    await click('hero1');
    assert.equal(await page.locator('.skillRow button:disabled').count(), 6);
    await shot('commanders');
    await click('hero0');
    await click('close');
    await click('expedition');
    assert.match(await page.locator('.stops').textContent(), /Minotaur.*Hydra.*Cerberus/);
    await shot('routes');
    await click('close');
    assert.equal(await page.evaluate(() => screen), 'menu');
    await click('evolutions');
    assert.equal(await page.locator('.recipe').count(), 5);
    await shot('guide');
    await click('close');
    await click('help');
    await click('enemies');
    assert.equal(await page.locator('.foe').count(), 7);
    assert.equal(await page.locator('.foe strong').first().textContent(), 'Zombie');
    await shot('enemies');
    await click('tactics');
    assert.equal(await page.locator('.tactic').count(), 10);
    await shot('tactics');
    await click('bosses');
    assert.equal(await page.locator('.foe').count(), 5);
    assert.deepEqual(await page.locator('.foe strong').allTextContents(), [
      'Minotaur',
      'Cyclops',
      'Hydra',
      'Ember Wyvern',
      'Cerberus',
    ]);
    await shot('bossguide');
    await click('close');
    await click('settings');
    await page.locator('[data-option=numbers]').uncheck();
    assert.equal(await page.evaluate(() => data.numbers), false);
    await page.locator('[data-option=music]').fill('38');
    await click('close');
    await click('mute');
    await click('mute');
    await click('full');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await click('full');
    await page.waitForFunction(() => !document.fullscreenElement);
    await click('campaign');
    assert.equal(await page.locator('.levels button').count(), 25);
    await click('level25');
    assert.ok(await page.locator('[data-act=start]').isDisabled());
    await shot('lockedFinale');
    await click('level1');
    await click('start');
    await page.keyboard.down('KeyD');
    await page.waitForFunction(() => run.x > 2);
    await page.keyboard.up('KeyD');
    const stop = await page.evaluate(() => run.x);
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => run.x), stop);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => run.x < 0);
    await page.keyboard.up('ArrowLeft');
    await page.mouse.move(380, 550);
    await page.waitForFunction(() => run.x < -3);
    await page.keyboard.press('Escape');
    const t = await page.evaluate(() => run.time);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => run.time), t);
    await click('restart');
    await page.waitForFunction(() => run.time > 0);
    assert.ok(await page.evaluate(() => run.time < 0.5));
    await shot('supply');
    await page.mouse.move(470, 600);
    await page.waitForFunction(() => run.gun === 1);
    await page.waitForFunction(() => run.time > 3.5);
    await shot('wave');
    assert.equal(await page.evaluate(() => scene.texts.n), 0);
    await click('settings');
    await page.locator('[data-option=numbers]').check();
    await click('close');
    if (await page.evaluate(() => screen === 'paused')) await click('resume');
    await click('pause');
    await click('resume');
    await page.waitForFunction(() => !!run.choices && !$('draft').hidden, {}, { timeout: 14000 });
    const before = await page.evaluate(() => [run.time, run.distance, run.volleys, run.x]);
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(380);
    await page.keyboard.up('KeyD');
    const after = await page.evaluate(() => [run.time, run.distance, run.volleys, run.x]);
    assert.ok(after.every((n, i) => n > before[i]));
    assert.equal(await page.evaluate(() => screen === 'playing' && !dialog), true);
    await shot('cards');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    await shot('smallPicks');
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll('.offer')].every((c) => c.getBoundingClientRect().right <= innerWidth),
      ),
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.equal(await page.locator('.offer:visible').count(), 3);
    const choices = await page.evaluate(() => run.choices.map((c) => c.id));
    await page.keyboard.press('Escape');
    await click('review');
    const pausedAt = await page.evaluate(() => run.time);
    await page.waitForTimeout(180);
    assert.equal(await page.evaluate(() => run.time), pausedAt);
    await page.keyboard.press('Escape');
    await click('resume');
    assert.deepEqual(await page.evaluate(() => run.choices.map((c) => c.id)), choices);
    const match = choices.indexOf('rapid');
    assert.notEqual(match, -1);
    await page.keyboard.press('Digit' + (match + 1));
    assert.deepEqual(await page.evaluate(() => [run.rank, run.perks.rapid, screen, run.weaponName]), [
      2,
      1,
      'playing',
      'Gatling Overdrive',
    ]);
    await page.waitForTimeout(330);
    await shot('evolution');
    await page.keyboard.press('KeyQ');
    assert.equal(await page.evaluate(() => run.gun), 0);
    await click('cycle');
    assert.equal(await page.evaluate(() => run.gun), 1);
    await click('pause');
    await click('evolutions');
    await click('equip0');
    await click('close');
    await click('resume');
    assert.equal(await page.evaluate(() => run.gun), 0);
    await page.keyboard.press('KeyE');
    assert.equal(await page.evaluate(() => run.gun), 1);
    await page.evaluate(() => {
      run.xp = run.xpGoal;
    });
    await page.waitForFunction(() => !!run.choices && !$('draft').hidden);
    await click('pick0');
    assert.equal(await page.evaluate(() => run.rank), 3);
    await page.waitForTimeout(350);
    await shot('upgraded');
    await page.evaluate(() => {
      // Fast-forward a real campaign battle with a steering policy, preserving all collisions.
      for (let i = 0; i < 5400 && !run.outcome; i++) {
        if (run.choices) run.choose(0);
        if (i % 12 === 0) {
          const gates = run.gates.filter((g) => g.z < 13);
          const pickup = run.barrels.find((b) => b.hp > 0 && b.z < 23);
          if (run.warning) {
            const safe = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) =>
              run.warning.lanes.every((l) => Math.abs(x - l.x) > l.width / 2 + 0.24),
            );
            const goal = run.boss?.x ?? run.x;
            run.target = safe.sort((a, b) => Math.abs(a - goal) - Math.abs(b - goal))[0];
          } else if (gates.length) {
            run.target = (
              gates.find((g) => g.kind === 'add' && run.squad < 11) || gates.find((g) => g.kind === 'multi')
            ).x;
          } else if (pickup) run.target = pickup.x;
          else if (run.boss) run.target = run.boss.x;
          else if (i % 84 === 0) run.target = -run.x || 3;
        }
        run.step(1 / 60);
      }
      if (run.outcome !== 'win') throw Error('Campaign battle did not finish successfully.');
    });
    await page.waitForFunction(() => screen === 'finishing');
    await page.waitForTimeout(540);
    await shot('victory');
    await page.waitForFunction(() => dialog === 'end');
    await page.waitForFunction(() => $('finalScore').textContent === format(run.score));
    await shot('results');
    await page.locator('.report summary').click();
    assert.equal(await page.locator('.reportGrid section:first-child div').count(), 6);
    await shot('breakdown');
    await page.locator('.report summary').click();
    assert.equal(await page.locator('.metrics div').count(), 9);
    assert.ok(
      await page.evaluate(
        () => !!document.querySelector('.record') && run.criticalHits > 0 && run.damageDealt > 0,
      ),
    );
    await click('shop');
    await click('buy0');
    assert.equal(await page.locator('.upgradeSteps .owned').count(), 1);
    assert.equal(await page.locator('.upgradeSteps .next').count(), 3);
    await shot('shop');
    await click('close');
    await click('next');
    assert.equal(await page.evaluate(() => run.level), 2);
    await page.reload();
    await page.waitForFunction(() => scene?.width);
    assert.deepEqual(await page.evaluate(() => [data.up[0], data.levels, data.music, data.best[0] > 0]), [
      1,
      2,
      0.38,
      true,
    ]);
    assert.equal(await page.evaluate(() => data.discovered[1]), true);
    await click('campaign');
    await shot('campaign');
    await click('level1');
    await click('start');
    await click('pause');
    await click('home');
    await click('rush');
    await page.waitForTimeout(420);
    assert.equal(await page.locator('#intro').isVisible(), true);
    await shot('intro');
    await page.waitForFunction(() => !!run.warning && $('intro').hidden);
    await shot('boss');
    assert.equal(await page.locator('#intro').isVisible(), false);
    await page.waitForFunction(() => run.boss?.recovery > 0);
    await click('pause');
    await click('home');
    await click('difficulty-nightmare');
    await click('endless');
    assert.equal(await page.evaluate(() => run.mode), 1);
    await page.evaluate(() => {
      run.reset(0, 4);
      run.cycle = run.duration / 2;
      run.nextWave = run.nextBarrel = run.nextGate = Infinity;
      run.gates = ['evolution', 'cursed'].map((kind, i) => ({
        kind,
        value: 1,
        x: i * 6 - 3,
        w: 6,
        z: 14,
        flash: 0,
      }));
      run.squad = 7;
      for (const x of [-4, -2, 2, 4]) run.mutate(run.spawnEnemy(x, 24, 2), x > 0 ? 'regen' : 'armored');
    });
    await page.waitForFunction(() => run.mini?.z <= 17);
    await shot('tactical');
    await page.evaluate(() => run.damage(run.mini, 1e9));
    await page.waitForFunction(() => run.legendDraft && !$('draft').hidden);
    assert.equal(await page.locator('.legend .tier3').count(), 3);
    const tacticalTime = await page.evaluate(() => run.time);
    await page.waitForTimeout(240);
    await shot('legend');
    assert.ok((await page.evaluate(() => run.time)) > tacticalTime);
    await click('pick0');
    assert.equal(await page.evaluate(() => run.rank), 1);
    await page.evaluate(() => run.reset(1, 1));
    await page.evaluate(() => {
      run.squad = 15;
      run.gates = [
        { x: -3, w: 6, z: 10, kind: 'add', value: 4, flash: 0 },
        { x: 3, w: 6, z: 10, kind: 'multi', value: 3, flash: 0 },
      ];
      run.nextGate = run.nextBarrel = Infinity;
      run.barrels = [];
    });
    await page.waitForTimeout(170);
    await shot('reserve');
    await page.evaluate(() => {
      run.x = run.target = -3;
      run.gates[0].z = 0.04;
    });
    await page.waitForFunction(() => run.overflowCoins === 20);
    assert.match(await page.locator('#toast').textContent(), /20 coins/);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      run.reset(0, 10);
      run.squad = 15;
      run.reward({ kind: 'weapon', gun: 1 });
      run.boost = 10;
      run.boostTime = 8;
      data.up = [10, 10, 5];
      run.nextWave = 0;
      run.wave = 2;
      Object.assign(run.perks, { chain: 2, bounce: 2, orbital: 1, hole: 1, rapid: 3, multi: 2 });
      run.checkEvolution(1);
      run.rank = 12;
    });
    await page.waitForFunction(() => run.shots.n > 900);
    await shot('stress');
    await page.waitForFunction(() => run.time > 1.55);
    await page.evaluate(() => {
      run.xp = run.goalAt(run.rank) + run.goalAt(run.rank + 1);
    });
    await page.waitForFunction(() => !!run.choices && run.pendingPicks >= 2 && !$('draft').hidden);
    await page.waitForTimeout(280);
    await shot('fullSquad');
    // Keep the screenshot readback outside the frame-time sample.
    await page.waitForTimeout(300);
    const report = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let count = 0,
            maxShots = 0,
            maxEnemies = 0,
            maxDraws = 0,
            worst = 0;
          let start = performance.now(),
            last = start;
          function sample(now) {
            count++;
            maxShots = Math.max(maxShots, run.shots.n);
            maxEnemies = Math.max(maxEnemies, run.enemies.n);
            maxDraws = Math.max(maxDraws, scene.gl.info.render.calls);
            worst = Math.max(worst, now - last);
            last = now;
            if (now - start < 3000) requestAnimationFrame(sample);
            else
              resolve({
                fps: Math.round((count * 1000) / (now - start)),
                worst,
                maxShots,
                maxEnemies,
                maxDraws,
                context: audio.ctx.state,
              });
          }
          requestAnimationFrame(sample);
        }),
    );
    console.log(report);
    assert.ok(report.fps > 0 && report.maxShots >= 900 && report.maxEnemies > 0);
    assert.equal(await page.evaluate(() => screen), 'playing');
    assert.equal(report.context, 'running');
    assert.ok(report.maxEnemies >= 50 && report.maxEnemies < (await page.evaluate(() => Flow.enemyCapacity)));
    const queued = await page.evaluate(() => run.pendingPicks);
    assert.ok(queued >= 2);
    await page.keyboard.press('Digit2');
    assert.ok(await page.evaluate(() => !!run.choices && screen === 'playing'));
    await page.keyboard.press('Escape');
    await click('review');
    await page.locator('#panel [data-act="pick0"]').click();
    assert.equal(await page.evaluate(() => screen), 'paused');
    if (await page.evaluate(() => dialog === 'cards')) await page.keyboard.press('Escape');
    await click('resume');
    assert.equal(await page.evaluate(() => screen), 'playing');
    await page.evaluate(() => {
      data.preset = 'normal';
    });
    for (let i = 0; i < 5; i++) {
      await page.evaluate((gun) => {
        start(1);
        run.rank = 12;
        if (gun) run.reward({ kind: 'weapon', gun });
        run.perks[Flow.evolutions[gun].card] = 1;
        run.checkEvolution(gun);
        run.nextWave = run.nextBarrel = Infinity;
        run.gates = [];
        for (let j = 0; j < 20; j++) run.spawnEnemy((j % 5) - 2, 14 + Math.floor(j / 5) * 2, 2);
      }, i);
      await page.waitForTimeout(550);
      assert.equal(await page.evaluate(() => run.evolved[run.gun]), true);
      if (i === 4) await shot('meteors');
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    for (let i = 0; i < 5; i++) {
      await page.evaluate((variant) => {
        start(0, variant + 1);
        run.gates = [];
        run.enemies.clear();
        run.nextBarrel = Infinity;
        run.cycle = run.duration;
        run.squad = 7;
        run.step(1 / 60);
        run.boss.z = 15;
        run.boss.attack = 0;
        run.reload = 5;
        run.shots.clear();
        run.boss.adds = Infinity;
        run.damage(run.boss, run.boss.max * 0.55);
        run.step(1 / 60);
      }, i);
      assert.equal(
        await page.evaluate(() => run.warning.spell),
        ['charge', 'gaze', 'venom', 'fire', 'bite'][i],
      );
      await page.evaluate(() => {
        run.target = 4;
      });
      if (i === 1 || i === 3)
        await page.waitForFunction(() => run.warning?.active && run.warning.time < run.warning.hold - 0.35);
      else
        await page.waitForFunction(
          () => run.warning && run.warning.time < (run.boss.variant === 0 ? 0.12 : 0.29),
        );
      await shot('boss' + i);
      if (i === 3) {
        await click('pause');
        const remaining = await page.evaluate(() => run.warning.time);
        await page.waitForTimeout(180);
        assert.equal(await page.evaluate(() => run.warning.time), remaining);
        await click('resume');
      }
      assert.equal(await page.evaluate(() => run.boss.variant), i);
    }
    await page.evaluate(() => {
      start(1);
      run.enemies.clear();
      run.gates = [];
      run.nextWave = run.nextGate = run.nextBarrel = Infinity;
      run.reload = 3;
      [1, 2, 4, 0, 5, 6, 7].forEach((type, i) => run.spawnEnemy((i - 3) * 1.6, 11 + (i % 2) * 2, type));
    });
    await page.waitForTimeout(350);
    await shot('lineup');
    await page.evaluate(() => {
      run.hurt(1, run.x - 1);
      run.damage(run.enemies.items[3], 12, true);
      drawHud();
    });
    await shot('impact');
    assert.equal(await page.evaluate(() => scene.hitSide), -1);
    await page.evaluate(() => {
      run.hitTime = 0;
      run.hurt(99);
    });
    await page.waitForFunction(() => screen === 'finishing');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => dialog === 'end');
    assert.equal(await page.locator('#heading').textContent(), 'Squad down');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(700);
    await shot('defeat');
    await click('restart');
    await page.waitForTimeout(400);
    await shot('small');
    assert.ok(
      await page.evaluate(
        () => $('readout').getBoundingClientRect().right < $('toolbar').getBoundingClientRect().left,
      ),
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (let n = 1; n <= 25; n++) {
      await page.evaluate((n) => {
        start(0, n);
        run.squad = 6;
        run.boost = 3;
        run.boostTime = 3.25;
        run.perks.multi = 2;
        run.perks.rapid = 2;
        run.perks.power = 2;
        run.perks.blast = 1;
        drawHud();
      }, n);
      await page.waitForFunction((n) => scene.theme === n - 1 && run.time > 0.13, n);
      assert.ok(await page.evaluate(() => scene.batches.every((b) => b.count <= b.instanceMatrix.count)));
      if (n > 10) {
        assert.ok(
          await page.evaluate(
            () => scene.scenery.reduce((sum, b) => sum + b.count, 0) === 20 && scene.motes.count === 96,
          ),
        );
      }
      if ([3, 7, 10, 11, 13, 15, 16, 19, 20, 21, 22, 25].includes(n)) await shot('stage' + n);
      if (n === 10) {
        await page.evaluate(() => run.finish(true));
        await page.waitForFunction(() => dialog === 'end');
        assert.equal(await page.locator('#heading').textContent(), 'Level cleared');
        await click('next');
        assert.equal(await page.evaluate(() => run.level), 11);
      }
      if ([12, 18, 24].includes(n)) {
        await page.evaluate(() => {
          run.warning = null;
          run.regionStrike();
          drawHud();
        });
        await page.waitForFunction(() => $('danger').textContent.includes(run.region.hazard));
        await shot('hazard' + n);
        await click('pause');
        const timer = await page.evaluate(() => run.warning.time);
        await page.waitForTimeout(80);
        assert.equal(await page.evaluate(() => run.warning.time), timer);
        await click('resume');
        await page.waitForFunction(() => scene.terrain?.life > 0);
        await shot('impact' + n);
      }
    }
    await page.evaluate(() => run.finish(true));
    await page.waitForFunction(() => dialog === 'end');
    assert.equal(await page.locator('#heading').textContent(), 'Campaign cleared');
    assert.equal(await page.evaluate(() => $('finalScore').textContent === format(run.score)), true);
    assert.equal(await page.locator('[data-act=next]').count(), 0);
    await click('home');
    await page.reload();
    await page.waitForFunction(() => scene?.width);
    await click('campaign');
    assert.equal(await page.evaluate(() => data.levels), 25);
    assert.ok(await page.evaluate(() => data.grades[data.preset][24]));
    await shot('atlas');
    await click('level16');
    await shot('emberMap');
    await click('close');
    await click('skin-robots');
    await click('campaign');
    await click('level22');
    await click('start');
    await page.waitForFunction(() => scene.theme === 21 && run.time > 0.3);
    await shot('twinMoons');
    await click('pause');
    await click('home');
    await click('skin-outbreak');
    await page.setViewportSize({ width: 390, height: 844 });
    await click('campaign');
    await click('level11');
    await shot('smallMap');
    assert.ok(await page.evaluate(() => $('panel').scrollWidth <= $('panel').clientWidth));
    await click('close');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(() => {
      data.mastery[2] = 1000;
    });
    await click('commanders');
    await click('hero2');
    await click('skill01');
    await click('skill11');
    await click('skill22');
    await shot('skills');
    await click('close');
    await page.reload();
    await page.waitForFunction(() => scene?.width);
    assert.deepEqual(await page.evaluate(() => [data.captain, ...data.builds[2]]), [2, 1, 1, 2]);
    await click('expedition');
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => screen === 'playing' && run.time > 0.12);
    await page.keyboard.press('Space');
    await page.waitForTimeout(330);
    await shot('echo');
    assert.ok(await page.evaluate(() => run.active > 0 && run.activations === 1 && run.kills > 0));
    await click('pause');
    const active = await page.evaluate(() => run.active);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => run.active), active);
    await click('resume');
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        while (run.choices) run.choose(0);
        run.spawnBoss();
        run.damage(run.boss, 1e9);
      });
      if (i < 2) {
        await page.waitForFunction(() => dialog === 'routes');
        if (!i) {
          await page.keyboard.press('Escape');
          await click('resume');
        }
        await click('route1');
        await page.waitForFunction(() => dialog !== 'routes');
        while (await page.evaluate(() => !!run.choices)) await click('pick0');
        await page.waitForFunction(() => screen === 'playing');
        assert.equal(await page.evaluate(() => run.journey.length), i + 2);
        await page.evaluate(() => {
          run.nextStrike = 0;
          run.warning = null;
        });
        await page.waitForFunction(() => run.warning && !run.warning.owner);
        assert.equal(await page.evaluate(() => run.warning.lanes.length), i + 1);
        if (i === 1) await shot('twin');
      }
    }
    await page.waitForFunction(() => dialog === 'end');
    assert.equal(await page.locator('#heading').textContent(), 'Expedition cleared');
    await shot('expClear');
    assert.ok(await page.evaluate(() => data.best[3] === run.score && run.bosses === 3));
    await click('home');
    await click('endless');
    await click('ability');
    assert.equal(await page.evaluate(() => run.activations), 1);
    await click('pause');
    await click('home');
    await page.setViewportSize({ width: 390, height: 844 });
    await click('commanders');
    await shot('smallCommand');
    await click('close');
    await click('expedition');
    await shot('smallRoute');
    assert.deepEqual(errors, []);
    console.log('Offline controls, fullscreen, upgrade cards, UI, local saves, audio and rendering passed.');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
