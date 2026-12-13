'use strict';
const $ = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const paths = {
  route:
    '<path d="M5 18V8a4 4 0 0 1 8 0v7a3 3 0 0 0 6 0V6"/><circle cx="5" cy="19" r="2"/><path d="m16 7 3-4 3 4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<path d="m3 13 6 6L21 5" stroke-width="3"/>',
  trophy: '<path d="M6 3h12v5a6 6 0 0 1-12 0zm0 2H2q0 7 6 7m10-7h4q0 7-6 7m-4 2v5m-5 2h10"/>',
  blast: '<path d="M12 1l2 7 7-5-4 8 6 2-7 2 3 7-7-5-6 5 1-7-6-2 6-3-3-7 6 5Z"/>',
  evolve: '<path d="m12 2 9 5-9 5-9-5zm-9 10 9 5 9-5M3 17l9 5 9-5"/>',
  evo0: '<path d="M12 22V2m-3 3 3-3 3 3M8 19 3 6l5 3M3 6l-1 6m14 7 5-13-5 3m5-3 1 6M2 16l3 5m17-5-3 5"/>',
  evo1: '<path d="m3 18 7-6-7-6m7 12 7-6-7-6m7 12 5-6-5-6"/>',
  evo2: '<path d="m12 1 3 8-3 7-3-7zM1 7l6 3 2 6-6-3zm22 0-6 3-2 6 6-3zM6 17l6 5 6-5"/>',
  evo3: '<ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-39 12 12)"/><path d="m14 1-9 13h6l-1 9 9-13h-6z" fill="currentColor"/>',
  evo4: '<path d="m16 2-12 11a5 5 0 0 0 7 7L22 8M21 3l-9 9m2 9 6-6M3 9l5-5"/><circle cx="8" cy="16" r="2" fill="currentColor"/>',
  rapid: '<path d="M1 7h8M1 12h5m-5 5h4M16 2 7 14h6l-2 8 11-13h-7z"/>',
  recruits: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M19 5v8m-4-4h8"/>',
  power: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="m11 12 1-1 1 1-1 1z"/>',
  multi: '<path d="M12 21V2m-4 4 4-4 4 4M8 20 2 8l5 2M2 8l-1 5m15 7 6-12-5 2m5-2 1 5"/>',
  shield: '<path d="m12 2 9 4v5q0 7-9 11Q3 18 3 11V6Z"/><path d="m8 12 3 3 5-6"/>',
  bounty: '<circle cx="12" cy="12" r="9"/><path d="m14 6-6 7h5l-2 5 6-8h-5z"/>',
  chain: '<path d="M15 1 7 13h5l-3 10 9-13h-5zM4 5 1 10h3l-1 4M21 10l-2 5h3l-2 4"/>',
  bounce: '<path d="m2 18 6-13 6 14 8-15m-7 2 7-2v7M4 2h8m-2 20h8"/>',
  hole: '<circle cx="12" cy="12" r="5" fill="currentColor"/><ellipse cx="12" cy="12" rx="12" ry="3" transform="rotate(-32 12 12)"/><path d="M4 9Q6 1 15 3M9 21q9 2 11-6"/>',
  orbital: '<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6M10 12l2-2 2 2-2 2z"/>',
  gates: '<path d="M3 21V4h18v17M1 21h5m12 0h5M8 16l8-8M8 8l8 8"/>',
  flag: '<path d="M5 22V3m0 1C11 0 13 8 21 3l-2 5 2 5c-8 5-10-3-16 1" fill="currentColor"/>',
  infinite:
    '<path stroke-width="2.8" d="M12 12C8 6 6 6 4 7c-4 2-4 8 0 10 5 3 10-13 16-10 4 2 4 8 0 10-2 1-4 1-8-5Z"/>',
  play: '<path fill="currentColor" d="M6 3l14 9-14 9z"/>',
  arrow: '<path d="m9 5 7 7-7 7" stroke-width="3"/>',
  skull:
    '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 1C5 1 1 5 1 11c0 4 2 6 5 7v4h3v-3h2v3h2v-3h2v3h3v-4c3-1 5-3 5-7C23 5 19 1 12 1ZM5 9l6 2c-1 5-7 5-6-2Zm14 0-6 2c1 5 7 5 6-2Zm-7 5 2 3h-4Z"/>',
  up: '<path d="m4 12 8-7 8 7M4 20l8-7 8 7" stroke-width="3.3"/>',
  pad: '<path d="M7 6h10q4 0 5 11c0 3-3 3-5 0l-2-2H9l-2 2c-2 3-5 3-5 0Q3 6 7 6Z"/><path d="M6 11h4m-2-2v4m7-1h.1m2-2h.1"/>',
  coin: '<circle cx="12" cy="12" r="10" fill="#ffb512" stroke="#ffe76c"/><circle cx="12" cy="12" r="7" stroke="#e88209" stroke-width="1.5"/><path d="m13 5-6 8h4l-1 6 7-9h-5z" fill="#fff689" stroke="none"/>',
  sound: '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="m16 9 6 6m-6 0 6-6"/>',
  gear: '<path d="m10 2-.7 2.5-2 .9-2.5-.9L2.5 9l2 1.8v2.4l-2 1.8 2.3 4.5 2.5-.9 2 .9L10 22h4l.7-2.5 2-.9 2.5.9 2.3-4.5-2-1.8v-2.4l2-1.8-2.3-4.5-2.5.9-2-.9L14 2z"/><circle cx="12" cy="12" r="3.3"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  bolt: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
  squad:
    '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0M3 6a4 4 0 0 1 0 7l-2 4M21 6a4 4 0 0 0 0 7l2 4"/>',
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">' +
  paths[k] +
  '</svg>';
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
const pad = (n) => String(n).padStart(2, '0'),
  format = (n) => n.toLocaleString('en-US');
let storage;
try {
  storage = localStorage;
} catch {}
const data = Flow.load(storage),
  audio = new ArcadeAudio(data);
let scene,
  screen = 'menu',
  dialog = '',
  resultTime = 0,
  level = data.levels,
  previewLevel = data.levels,
  toastTime = 0,
  evolutionTime = 0,
  noticeTimer;
const keys = new Set(),
  modes = ['Campaign', 'Endless', 'Boss Rush', 'Expedition'];
function notify(s) {
  $('notice').textContent = s;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 3200);
}
function persist() {
  if (screen === 'playing' || screen === 'paused') run.recordBest();
  if (!Flow.save(storage, data)) notify('Browser storage unavailable. Progress lasts for this session.');
}
function toast(text, seconds = 1.35) {
  $('toast').textContent = text;
  toastTime = seconds;
  hudTimer = 0;
}
const run = new Flow.Run(data, (type, val, x, z, kind, critical) => {
  scene.event(type, val, x, z, kind, critical);
  audio.play(type, val);
  if (type === 'alarm' || type === 'evolve' || type === 'boss' || type === 'cast') hudTimer = 0;
  if (type === 'exposed') hudTimer = 0;
  if (type === 'interrupt') toast('Gaze broken!', 1.1);
  if (type === 'level' || type === 'ready' || type === 'ability') hudTimer = 0;
  if (type === 'mastery') {
    toast(run.leader.name + ' · Skill unlocked');
    persist();
  }
  if (type === 'ability') toast(run.leader.ability, 0.8);
  if (type === 'hurt') toast('−' + val + ' squad', 0.7);
  if (type === 'gate') toast(val.reward || '×' + val.value + ' volley');
  if (type === 'mini') toast('Mini-boss · ' + val);
  if (type === 'legend') toast('Legendary pick earned');
  if (type === 'reward') toast(val);
  if (type === 'boss') {
    const intro = $('intro'),
      variant = run.boss.variant;
    intro.style.setProperty('--tone', scene.roster.bosses[variant].color);
    const cue =
      scene.roster.bosses[variant].cue ??
      ['Dodge the lock-on', 'Break both guards', 'Watch the sweep', 'Bring down the drones', 'Find the gap'][
        variant
      ];
    intro.innerHTML = `<img alt="" src="${scene.portrait(3, variant)}"><div><small>Boss incoming</small><strong>${val}</strong><span>${cue}</span></div>`;
    intro.hidden = false;
  }
  if (type === 'phase') toast('Phase 2 · ' + scene.roster.bosses[val].name, 1.25);
  if (type === 'elite') toast('Elite · +' + val + ' coins', 1.25);
  if (type === 'block') toast('Hit blocked');
  if (type === 'pick') toast(val.name);
  if (type === 'evolve') {
    const evo = Flow.evolutions[val],
      banner = $('evolution');
    banner.style.setProperty('--beam', evo.color);
    banner.innerHTML = `${icon('evo' + val)}<span><small>Weapon evolved</small>${evo.name}</span>`;
    evolutionTime = 2;
    toastTime = 0;
    banner.hidden = false;
    persist();
  }
  if (type === 'end') persist();
});
function availableSkills(id) {
  return Flow.milestones.filter((goal, i) => data.mastery[id] >= goal && !data.builds[id][i]).length;
}
function commanderMenu() {
  const id = data.captain,
    c = Flow.captains[id],
    n = availableSkills(id);
  const el = $('commander');
  el.style.setProperty('--tone', c.color);
  markup(
    'commander',
    `<img alt="" src="${scene.portrait(-1, id)}"><span><small>Commander · ${c.role}</small>${c.name} <em>/ ${c.ability}</em></span><b>${n ? 'Skill ready' : 'Change'} ${icon('arrow')}</b>`,
  );
}
function commanderPanel() {
  const id = data.captain,
    c = Flow.captains[id],
    xp = data.mastery[id],
    next = Flow.milestones.find((n) => xp < n);
  const buttons = Flow.captains
    .map(
      (unit, i) => `<button data-act="hero${i}" style="--tone:${unit.color}" aria-pressed="${id === i}">
    <img alt="" src="${scene.portrait(-1, i)}"><span><small>${unit.role}</small>${unit.name}</span>${id === i ? icon('check') : availableSkills(i) ? icon('up') : ''}</button>`,
    )
    .join('');
  const ranks = Flow.milestones
    .map((goal, i) => {
      const locked = xp < goal;
      const pair = i === 2 ? c.talents : Flow.talents[i];
      const row = pair.map(
        (
          [name, desc],
          j,
        ) => `<button data-act="skill${i}${j + 1}" aria-pressed="${data.builds[id][i] === j + 1}" ${locked ? 'disabled' : ''}>
      <strong>${name}</strong><small>${desc}</small></button>`,
      );
      return `<div class="skillRow">${row[0]}<b>${icon(locked ? 'lock' : data.builds[id][i] ? 'check' : 'up')}${goal}</b>${row[1]}</div>`;
    })
    .join('');
  return `<div class="rosterPick">${buttons}</div>
    <div class="commandSpec" style="--tone:${c.color}">
      <div class="powerInfo">${icon(c.icon)}<div><strong>${c.ability} <kbd>Space</kbd></strong><span>${c.desc}</span></div></div>
      <div class="masteryLine">${c.name} mastery <b>${format(xp)} ${next ? '/ ' + next : ' · Max tier'}</b></div>
      <div class="meter"><div style="width:${next ? (100 * xp) / next : 100}%"></div></div>
      <p>Gain 1 point per enemy, 5 per elite and 50 per boss. Pick one skill per tier. Switch freely between runs.</p>
      ${ranks}
    </div>${action('close', 'Continue with ' + c.name, true)}`;
}
function routePanel() {
  const n = run.bosses;
  const hint = [
    'Choose a route and defeat all three bosses. Your squad, weapons and cards carry over.',
    'Sector cleared. Dodge targeted lane strikes in this sector.',
    'Last sector. Watch for twin strikes that mark two lanes at once.',
  ][n];
  return `<div class="stops">${[0, 1, 2].map((i) => `<b class="${i === n ? 'current' : ''}">${i < n ? icon('check') : pad(i + 1)} ${scene.roster.bosses[i * 2].name}</b>`).join('')}</div>
    <p>${hint}</p>
    <div class="routeChoices">${run.routeOptions
      .map((id, i) => {
        const r = scene.roster.routes[id];
        return `<button data-act="route${i}"><div class="horizon"><img alt="" src="${scene.portrait(3, n * 2)}"><strong>${Flow.zones[r.zone]}</strong></div>
      <div class="terms"><b>${icon('skull')}${r.risk}</b><span>${r.desc}</span><b>${icon(r.icon)}${r.reward}</b></div>
      <div class="takeRoute"><kbd>${i + 1}</kbd> Take route ${icon('arrow')}</div></button>`;
      })
      .join('')}</div>`;
}
function showRoutes() {
  screen = 'paused';
  keys.clear();
  acc = 0;
  persist();
  panel('routes');
}
function difficultyText(p) {
  const count =
    p.rows === 0 ? 'Standard waves' : p.rows === -1 ? '−1 row' : p.rows === 1 ? '+1 row' : `+${p.rows} rows`;
  return count + ' · ' + p.bossHP + '× boss HP';
}
function difficultyMenu() {
  const el = $('presets');
  if (!el.children.length) {
    el.innerHTML = Flow.presets
      .map(
        (p) =>
          `<button data-act="difficulty-${p.id}" style="--tone:${p.color}" title="${difficultyText(p)}">${p.name}</button>`,
      )
      .join('');
  }
  Flow.presets.forEach((p, i) => {
    const selected = data.preset === p.id;
    el.children[i].setAttribute('aria-pressed', String(selected));
    if (selected) {
      $('difficultyStats').textContent = difficultyText(p);
      $('difficultyStats').style.color = p.color;
    }
  });
  const scores = Flow.scoresFor(data);
  const label = (index, fallback) => (scores[index] ? 'Best score · ' + format(scores[index]) : fallback);
  $('expLabel').textContent = label(3, 'Choose a route · 3 sectors');
  document.querySelector('.violet small').textContent = label(1, 'Survive endless waves');
  document.querySelector('.red small').textContent = label(2, 'Defeat 5 bosses');
}
function refresh() {
  if (screen === 'menu') {
    difficultyMenu();
    for (const button of $('skins').children)
      button.setAttribute('aria-pressed', String(button.dataset.act === 'skin-' + data.skin));
    if (scene) commanderMenu();
  }
  $('coins').textContent = format(data.coins);
  $('sound').innerHTML = icon(data.muted ? 'mute' : 'sound');
  $('levelLabel').textContent =
    'Level ' + pad(level) + ' / ' + Flow.zones.length + '  ·  ' + Flow.zones[level - 1];
  $('dot').hidden = !data.up.some((n, i) => n < Flow.limits[i] && data.coins >= Flow.price(i, n));
  $('menu').hidden = $('shade').hidden = screen !== 'menu';
  $('hud').hidden = (screen !== 'playing' && screen !== 'paused') || !!run.routeOptions;
  $('finish').hidden = screen !== 'finishing';
  $('pause').hidden = screen !== 'playing';
  $('toolbar').hidden = !!dialog || screen === 'finishing';
  $('modal').hidden = !dialog;
}
function action(id, label, accent = false, disabled = false) {
  return (
    '<button class="action ' +
    (accent ? 'accent' : '') +
    '" data-act="' +
    id +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
const currency = (n) => '<span class="currency">' + icon('coin') + format(n) + '</span>';
const stat = (key, val) => '<div class="stat">' + key + '<strong>' + val + '</strong></div>';
function cardDescription(card) {
  if (card.stacks) return card.desc;
  if (card.id === 'gates' && !run.gatesRemaining && run.boost <= 1)
    return 'No gates ahead. Gain a shield instead.';
  if (card.id === 'recruits' && run.squad === 15) return 'Squad full. Gain a shield instead.';
  if (card.id === 'recruits') return 'Add ' + Math.min(3, 15 - run.squad) + ' soldiers to your squad.';
  if (card.id === 'chain' && run.perks.chain) return 'Double the damage of each lightning arc.';
  if (card.id === 'bounce' && run.perks.bounce) return 'Bounce to a second enemy for 50% damage.';
  if (card.id === 'bounty' && run.bounty) return 'Extend double coin rewards by 40 kills.';
  return card.desc;
}
function evolutionHint(card) {
  const i = Flow.evolutions.findIndex((e) => e.card === card.id);
  if (i === -1 || run.evolved[i]) return '';
  const evo = Flow.evolutions[i],
    owned = run.arsenal.includes(i);
  return `<span class="recipeHint ${owned ? 'ready' : ''}" style="--beam:${evo.color}">
    ${icon('evo' + i)}${owned ? 'Evolve into ' + evo.name : 'Pairs with ' + Flow.weapons[i].name}</span>`;
}
function evolutionGuide() {
  const active = screen === 'paused';
  const found = data.discovered.filter(Boolean).length;
  return `<div class="discovery"><span>${active ? 'Current run' : 'Collection'}</span><b>${found} / 5 discovered</b></div>
    <p>Collect a weapon and its matching card in either order. The evolution lasts for this run.</p>
    <div class="recipes">${Flow.evolutions
      .map((e, i) => {
        const card = Flow.cards.find((c) => c.id === e.card);
        const owned = active && run.arsenal.includes(i);
        const equipped = owned && run.gun === i;
        const title = active
          ? equipped
            ? 'Equipped'
            : owned
              ? 'Equip'
              : 'Find weapon'
          : data.discovered[i]
            ? 'Discovered'
            : 'Unseen';
        return `<div class="recipe" style="--beam:${e.color}">
        <i>${icon('evo' + i)}</i>
        <div><strong>${e.name}</strong>
        <div class="parts"><span class="${owned ? 'have' : ''}">${Flow.weapons[i].name}</span> + <span class="${active && run.perks[e.card] ? 'have' : ''}">${card.name}</span></div>
        <small><em>${Flow.weapons[i].role}</em> · ${e.desc}</small></div>
        ${owned && !equipped ? `<button data-act="equip${i}">Equip</button>` : `<b class="${equipped || (!active && data.discovered[i]) ? 'have' : ''}">${title}</b>`}
      </div>`;
      })
      .join('')}</div>
    <p>Q / E cycles through collected weapons. You can also click the weapon name during play.</p>
    ${action('close', active ? 'Back to pause' : 'Done', true)}`;
}
function compactEffect(card) {
  if (card.stacks) return card.desc;
  const effects = {
    rapid: '+25% fire rate',
    power: '+20% damage',
    multi: '+2 shots per soldier',
    blast: 'Splash every 4th volley',
    shield: 'Block one hit',
    bounty: '2× coins · 40 kills',
    chain: run.perks.chain ? 'Double arc damage' : 'Zap 3 nearby enemies',
    bounce: run.perks.bounce ? 'Hit a second target' : 'Bounce for 50% damage',
    recruits: run.squad === 15 ? 'Full squad · +1 shield' : '+' + Math.min(3, 15 - run.squad) + ' squad',
    gates: !run.gatesRemaining && run.boost <= 1 ? 'No gates · +1 shield' : 'Double blue & green gates',
    hole: 'Pull enemies every 7s',
    orbital: 'Blast a group every 5s',
  };
  return effects[card.id];
}
function drawChoices() {
  const el = $('draft');
  el.hidden = !run.choices || !!run.outcome;
  if (el.hidden) return;
  const n = run.pendingPicks;
  el.querySelector('.draftTitle span').textContent = run.legendDraft ? 'Legendary' : 'Level up';
  el.classList.toggle('legend', run.legendDraft);
  $('bank').textContent = n > 1 ? n + ' picks ready' : 'Pick one';
  // Update labels when a pickup changes a recipe. Keep the buttons stable
  // between updates so moving the pointer onto a card doesn't lose a click.
  const signature = [
    run.arsenal.length,
    run.evolved.join(),
    Math.min(3, 15 - run.squad),
    run.gatesRemaining || run.boost > 1,
  ].join('/');
  const fresh = el.offer !== run.choices;
  if (!fresh && el.dataset.state === signature) return;
  el.offer = run.choices;
  el.dataset.state = signature;
  const offers = $('offers');
  if (fresh) offers.replaceChildren();
  run.choices.forEach((card, i) => {
    const gun = Flow.evolutions.findIndex((e) => e.card === card.id);
    const evo = run.arsenal.includes(gun) && !run.evolved[gun] ? Flow.evolutions[gun] : null;
    const btn = offers.children[i] || document.createElement('button');
    btn.className = 'offer tier' + card.tier;
    btn.dataset.act = 'pick' + i;
    btn.title = Flow.rarities[card.tier] + ' · ' + cardDescription(card);
    btn.innerHTML = `<i>${icon(card.id)}</i><span><strong>${card.name}</strong><small>${compactEffect(card)}</small>
      ${evo ? `<em>${icon('evolve')}${evo.name}</em>` : ''}</span><kbd>${i + 1}</kbd>`;
    if (fresh) offers.append(btn);
  });
}
function showChoices() {
  screen = 'paused';
  dialog = 'cards';
  keys.clear();
  acc = 0;
  const panel = $('panel');
  panel.className = 'picking';
  panel.innerHTML = `<div class="levelTag">${run.legendDraft ? 'Mini-boss defeated' : 'Run level ' + pad(run.rank + 1)}</div>
    <h2 id="heading">${run.legendDraft ? 'Legendary reward' : 'Level up!'}</h2><p>Choose one upgrade for this run</p>
    <div class="deck">${run.choices
      .map((card, i) => {
        const rank = run.perks[card.id] + 1;
        return `<button class="card tier${card.tier}" data-act="pick${i}">
        <span class="rarity">${Flow.rarities[card.tier]}</span>
        <span class="emblem">${icon(card.id)}</span>
        <strong>${card.name}</strong>
        <span class="effect">${cardDescription(card)}${evolutionHint(card)}</span>
        <span class="pickLine"><kbd>${i + 1}</kbd>${rank > 1 ? 'Upgrade ' + rank : 'Select'} ${icon('arrow')}</span>
      </button>`;
      })
      .join('')}</div>
    <div class="guide">Paused · Click a card or press 1, 2 or 3 <span>·</span> Esc for pause menu</div>`;
  refresh();
}
function perkList(detail = false) {
  return Flow.cards
    .map((c) => {
      let n = run.perks[c.id];
      if (c.id === 'shield') n = run.shields;
      if (c.id === 'bounty') n = run.bounty;
      if (!n || c.id === 'recruits') return '';
      return `<span class="perk tier${c.tier}">${icon(c.id)}${detail ? c.name : ''}${n > 1 || c.id === 'bounty' ? '<b>' + n + '</b>' : ''}</span>`;
    })
    .join('');
}
function fieldGuide(showBosses, tactics = false) {
  const tabs = `<div class="guideTabs"><button data-act="enemies" aria-pressed="${!showBosses && !tactics}">Enemies</button>
    <button data-act="bosses" aria-pressed="${showBosses}">Bosses</button><button data-act="tactics" aria-pressed="${tactics}">Tactics</button></div>`;
  if (tactics) {
    const row = (name, color, desc) =>
      `<div class="tactic"><strong style="color:${color}">${name}</strong>${desc}</div>`;
    return (
      tabs +
      '<div class="tactics"><h3>Tactical gates</h3>' +
      Object.values(Flow.tactical)
        .map(([name, , , color, desc]) => row(name, color, desc))
        .join('') +
      '<h3>Mutations</h3>' +
      Object.values(Flow.mutations)
        .map((info) => row(...info))
        .join('') +
      '<h3>Mini-bosses</h3>Defeat the mini-boss halfway through Campaign levels 4–25 for a free legendary pick. If a choice is open, finish it first.</div>' +
      action('close', screen === 'menu' ? 'Done' : 'Back to pause', true)
    );
  }
  const list = showBosses ? scene.roster.bosses : scene.roster.enemies;
  const rows = list
    .map((unit, i) => {
      if (!showBosses && (i === 3 || i === 8)) return '';
      const img = scene.portrait(showBosses ? 3 : i, showBosses ? i : 0);
      return `<div class="foe" style="--hue:${unit.color}">
      <img width="72" height="72" alt="" src="${img}">
      <div><strong>${unit.name}</strong><small>${unit.tip}</small></div>
      <b>${showBosses ? '#' + pad(i + 1) : currency(unit.coins)}</b>
    </div>`;
    })
    .join('');
  return `${tabs}<div class="roster">${rows}</div>
    ${action('close', screen === 'menu' ? 'Done' : 'Back to pause', true)}`;
}
function runReport() {
  const damage = run.weaponDamage.slice();
  damage.push(Math.max(0, run.damageDealt - damage.reduce((a, b) => a + b, 0)));
  const line = (name, value) => `<div><span>${name}</span><b>${value}</b></div>`;
  return `<details class="report"><summary><strong>Grade ${run.grade}</strong>${run.deathCause ? 'Lost to ' + run.deathCause : 'Run complete'}<span>Breakdown</span></summary>
  <div class="reportGrid"><section><h3>Damage dealt</h3>${damage.map((d, i) => `<div style="--pct:${(100 * d) / Math.max(1, run.damageDealt)}%"><span>${Flow.weapons[i]?.name || 'Other sources'}</span><b>${format(Math.round(d))}</b></div>`).join('')}</section>
  <section><h3>Squad</h3>${line('Recruited', run.recruited)}${line('Lost', run.lost)}${line('Top damage perk¹', run.topPerk)}
  <h3>Boss times</h3>${run.bossTimes.map((b) => line(b.name, b.seconds.toFixed(1) + 's')).join('') || 'No defeats'}</section></div>
  <small>¹ Estimated bonus damage. Grade considers progress, best combo and squad survival.</small></details>`;
}
function resultSummary(won) {
  const best = run.score > run.previousBest;
  const route =
    run.mode === 0
      ? pad(run.level) + ' · ' + Flow.zones[run.level - 1]
      : modes[run.mode] + (run.mode === 1 ? ' · Wave ' + pad(Math.max(1, run.wave)) : '');
  const metrics = [
    ['skull', 'Enemies', run.kills],
    ['bolt', 'Best combo', run.peakCombo],
    ['blast', 'Critical hits', run.criticalHits],
    ['power', 'Damage', Math.round(run.damageDealt)],
    ['gates', 'Bonus gates', run.gatesTaken],
    ['bounty', 'Barrels', run.barrelsOpened],
    ['up', 'Run level', run.rank],
    ['orbital', 'Elites', run.elites],
    ['flag', 'Bosses', run.bosses],
  ];
  const kit = run.evolved
    .map((active, i) =>
      active
        ? `<span style="color:${Flow.evolutions[i].color}">${icon('evo' + i)} ${Flow.evolutions[i].name}</span>`
        : '',
    )
    .join('');
  return `<div class="route">${icon(won ? 'trophy' : 'skull')}${route} <span style="color:${run.preset.color}">${run.preset.name}</span> <b>${pad(Math.floor(run.time / 60))}:${pad(Math.floor(run.time % 60))}</b></div>
  <div class="tally"><div><small>${modes[run.mode]} score</small><strong id="finalScore">${format(run.score)}</strong></div>
    <div class="${best ? 'record' : ''}"><small>${best ? 'New best!' : 'Personal best'}</small><strong>${format(Flow.scoresFor(data, run.preset.id)[run.mode])}</strong></div>
    <div><small>Coins earned</small><strong>${currency(run.coins)}</strong>${run.overflowCoins ? '<small class="overflow">+' + run.overflowCoins + ' from recruits</small>' : ''}</div></div>
  ${runReport()}<div class="metrics">${metrics.map(([key, label, n]) => `<div>${icon(key)}${label}<b>${format(n)}</b></div>`).join('')}</div>
  <div class="runHero" style="--tone:${run.leader.color}">${icon(run.leader.icon)} ${run.leader.name} · ${run.activations} activation${run.activations === 1 ? '' : 's'} · +${format(data.mastery[run.captain] - run.masteryStart)} mastery ${availableSkills(run.captain) ? ' · Skill ready' : ''}</div>
  <div class="kit">Evolutions · ${run.evolved.filter(Boolean).length} / 5 ${kit}</div>`;
}
function countScore() {
  const node = $('finalScore'),
    start = performance.now(),
    total = run.score;
  if (reducedMotion.matches) return;
  function tick(now) {
    if (!node.isConnected) return;
    const t = Flow.clamp((now - start) / 650, 0, 1);
    node.textContent = format(Math.round(total * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(tick);
  }
  tick(start);
}
function campaignMap() {
  const grades = data.grades[data.preset];
  const rows = Flow.regions
    .map(({ name, color }, i) => {
      const start = i * 5;
      const buttons = Flow.zones
        .slice(start, start + 5)
        .map((zone, j) => {
          const n = start + j + 1,
            done = n <= data.cleared,
            locked = n > data.levels;
          const mark = locked ? icon('lock') : grades[n - 1] || (done ? '✓' : icon('play'));
          return `<button data-act="level${n}" aria-label="Level ${n} · ${zone}${locked ? ' · locked' : done ? ' · cleared' : ''}" class="${locked ? 'locked' : done ? 'cleared' : 'nextStage'}">${pad(n)}<small>${mark}</small></button>`;
        })
        .join('');
      return `<div class="chapter" style="--region:${color}"><div>${name}<span>${Flow.clamp(data.cleared - start, 0, 5)} / 5</span></div><div class="levels">${buttons}</div></div>`;
    })
    .join('');
  return `<div class="atlas"><div class="chapters">${rows}</div><div class="briefing" aria-live="polite"></div></div>`;
}
function brief(n) {
  previewLevel = n;
  const region = Flow.regionFor(n),
    unlocked = n <= data.levels,
    boss = (n - 1) % scene.roster.bosses.length,
    grade = data.grades[data.preset][n - 1],
    difficulty = Flow.presets.find((p) => p.id === data.preset);
  const el = document.querySelector('.briefing');
  document
    .querySelectorAll('.levels button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.act === 'level' + n)));
  el.style.setProperty('--region', region.color);
  el.innerHTML = `<div id="preview"><span>Boss · ${scene.roster.bosses[boss].name}</span><img alt="" src="${scene.portrait(3, boss)}"></div>
  <div class="stageKicker">${region.name} &nbsp; / &nbsp; Level ${pad(n)}</div>
  <h3>${Flow.zones[n - 1]}</h3><p>${region.tip}</p>
  <div class="briefStats"><b style="color:${difficulty.color}">${difficulty.name}</b>${grade ? 'Grade ' + grade : 'Best score · ' + format(Flow.scoresFor(data)[0])}</div>
  ${action('start', unlocked ? icon('play') + 'Play level ' + pad(n) : icon('lock') + 'Clear level ' + pad(n - 1) + ' to unlock', unlocked, !unlocked)}`;
  $('preview').prepend(landscape(800, 450, 0.38, 0.42, 8 + (n - 1) * 121, n - 1, scene.outbreak));
}
function panel(id) {
  $('panel').className = '';
  const openingResults = id === 'end' && !dialog;
  dialog = id;
  keys.clear();
  let title = '',
    body = '';
  if (id === 'commanders') {
    title = 'Commanders';
    $('panel').className = 'commandCenter';
    body = commanderPanel();
  } else if (id === 'routes') {
    title = 'Expedition · Sector ' + pad(run.bosses + 1);
    $('panel').className = 'routePanel';
    body = routePanel();
  } else if (id === 'pause') {
    title = 'Paused';
    body =
      stat(modes[run.mode] + ' · ' + run.preset.name, format(run.score) + ' pts') +
      (run.region?.hazard
        ? '<p><b style="color:' +
          run.region.color +
          '">' +
          run.region.name +
          ' · ' +
          Flow.zones[run.level - 1] +
          '</b><br>' +
          run.region.tip +
          '</p>'
        : '') +
      `<p><b style="color:${run.leader.color}">${run.leader.name} · ${run.leader.ability} · Space</b><br>${run.leader.desc}</p>` +
      (run.mode === 3 && run.journey.length
        ? `<p>Route rewards · ${run.journey.map((id) => Flow.routes[id].reward).join(' / ')}</p>`
        : '') +
      '<div class="summary">' +
      perkList(true) +
      '</div>' +
      action('resume', 'Resume', true) +
      (run.choices && !run.routeOptions ? action('review', 'Review power-ups · ' + run.pendingPicks) : '') +
      action('evolutions', 'Weapon evolutions') +
      action('enemies', 'Field guide') +
      action('restart', 'Restart') +
      action('settings', 'Settings') +
      action('home', 'Main menu');
  } else if (id === 'evolutions') {
    $('panel').className = 'evoGuide';
    title = 'Weapon evolutions';
    body = evolutionGuide();
  } else if (id === 'enemies' || id === 'bosses' || id === 'tactics') {
    title = 'Field guide';
    $('panel').className = 'fieldGuide';
    body = fieldGuide(id === 'bosses', id === 'tactics');
  } else if (id === 'settings') {
    title = 'Settings';
    for (const k of ['music', 'sfx'])
      body +=
        '<label>' +
        (k === 'music' ? 'Music' : 'Sound effects') +
        '<input type="range" min="0" max="100" data-option="' +
        k +
        '" value="' +
        Math.round(data[k] * 100) +
        '"></label>';
    body +=
      '<label>Sound on<input type="checkbox" data-option="muted" ' +
      (data.muted ? '' : 'checked') +
      '></label><label>Camera shake<input type="checkbox" data-option="shake" ' +
      (data.shake ? 'checked' : '') +
      '></label><label>Damage numbers<input type="checkbox" data-option="numbers" ' +
      (data.numbers ? 'checked' : '') +
      '></label>' +
      action('close', 'Done', true);
  } else if (id === 'shop') {
    title = 'Upgrades';
    body = stat('Available coins', currency(data.coins));
    ['Damage', 'Fire rate', 'Starting squad'].forEach((label, i) => {
      const n = data.up[i],
        cost = Flow.price(i, n),
        max = n === Flow.limits[i];
      const unit = i === 2 ? 3 + n + ' soldiers' : '+' + n * (i ? 10 : 15) + '%';
      const next = i === 2 ? 4 + n + ' soldiers' : '+' + (n + 1) * (i ? 10 : 15) + '%';
      body +=
        '<div class="upgrades"><div><strong>' +
        label +
        '</strong><small>Lv. ' +
        n +
        ' / ' +
        Flow.limits[i] +
        ' · ' +
        unit +
        '</small>' +
        '<div class="upgradeSteps" aria-hidden="true">' +
        Array.from(
          { length: Flow.limits[i] },
          (_, j) => '<i class="' + (j < n ? 'owned' : j === n ? 'next' : '') + '"></i>',
        ).join('') +
        '</div>' +
        (max ? 'Maxed out' : 'Next level · ' + next) +
        '</div>' +
        action('buy' + i, max ? 'Max' : icon('coin') + cost, true, max || data.coins < cost) +
        '</div>';
    });
    body += '<p>Permanent across all four modes.</p>' + action('close', 'Done', true);
  } else if (id === 'help') {
    title = 'How to play';
    body =
      '<p>Choose your skin, commander and difficulty on the main menu. Higher difficulties add more enemies, shorten the time between waves and increase boss health. Best scores are separate for each difficulty. Kills, gates and time charge your ability. Press Space or click its meter when ready.</p><p>Move the mouse, drag, or use A / D or ← / → to steer. Your squad runs and fires automatically. Every eighth volley deals 50% extra damage on direct enemy hits. Look for gold CRIT numbers.</p><p><b style="color:#50dcff">Blue</b> multiplies shots passing through. Cross it for a 3-second boost. <b style="color:#52ffac">Green</b> adds soldiers, up to 15. Extra recruits from gates and barrels pay 5 coins each. <b style="color:#ff658a">Red</b> takes soldiers away.</p><p>Visit the Tactics tab in the field guide to learn the six special gates and four mutations. Barrel labels show their rewards. Pistols deal 45% more direct damage to bosses and elites. Dodge enemies and red boss lanes. Losing the last soldier ends the run.</p><p>Defeat enemies to earn XP. At level up, click a card or press 1–3 while you play. Picks stay available until the run ends. Pause to review them. Cards reset after each run. Keep kills within 2.5 seconds and avoid hits to earn up to 5× score.</p><p>Esc or P pauses · F fullscreen · M sound</p>' +
      '<p>Pair a weapon with its matching card to evolve it. Q and E cycle through your weapons. Check Evolutions in the pause menu for recipes.</p>' +
      action('enemies', 'Enemy & boss guide') +
      action('close', 'Got it', true);
  } else if (id === 'levels') {
    $('panel').className = 'mapPanel';
    title = 'Campaign <small>' + data.cleared + ' / ' + Flow.zones.length + ' cleared</small>';
    body = campaignMap();
  } else if (id === 'end') {
    const won = run.outcome === 'win',
      next = won && run.mode === 0 && run.level < Flow.zones.length;
    title = !won
      ? 'Squad down'
      : run.mode === 3
        ? 'Expedition cleared'
        : run.mode === 2
          ? 'Boss rush cleared'
          : next
            ? 'Level cleared'
            : 'Campaign cleared';
    $('panel').className = 'results ' + (won ? 'won' : 'lost');
    body = resultSummary(won) + '<div class="resultsActions">';
    if (next) body += action('next', 'Next level ' + icon('arrow'), true);
    body +=
      action('restart', won ? 'Play again' : 'Retry', !next) +
      action('shop', icon('up') + ' Upgrades') +
      action('home', 'Main menu') +
      '</div>' +
      (availableSkills(run.captain) ? action('commanders', 'Choose skills') : '');
  }
  $('panel').innerHTML =
    '<h2 id="heading">' +
    title +
    '</h2>' +
    (id === 'end'
      ? ''
      : '<button class="close" aria-label="Close" data-act="close">' + icon('close') + '</button>') +
    body;
  $('panel').scrollTop = 0;
  if (id === 'routes')
    document.querySelectorAll('.horizon').forEach((el, i) => {
      const t = Flow.routes[run.routeOptions[i]].zone;
      el.prepend(landscape(640, 400, 0.37, 0.31, 8 + t * 121, t, scene.outbreak));
    });
  if (openingResults) countScore();
  if (id === 'levels') brief(level);
  refresh();
}
function home() {
  screen = 'menu';
  dialog = '';
  level = data.levels;
  scene.clean();
  persist();
  refresh();
}
function start(mode, stage = 1) {
  if (!scene) return;
  keys.clear();
  screen = 'playing';
  dialog = '';
  toastTime = evolutionTime = 0;
  $('evolution').hidden = $('intro').hidden = true;
  scene.clean();
  run.reset(mode, stage);
  $('runPreset').textContent = run.preset.name;
  $('runPreset').style.color = run.preset.color;
  if (mode === 3) return showRoutes();
  if (mode !== 2) toast(mode === 0 ? Flow.zones[stage - 1] : 'Endless', 1.45);
  refresh();
  drawHud();
  last = performance.now();
  acc = 0;
}
function pause() {
  if (screen === 'playing') {
    screen = 'paused';
    persist();
    panel('pause');
  }
}
function resume() {
  if (run.routeOptions) return showRoutes();
  screen = 'playing';
  dialog = '';
  keys.clear();
  last = performance.now();
  refresh();
}
function close() {
  if (dialog === 'routes') return run.bosses ? panel('pause') : home();
  if (dialog === 'cards') return panel('pause');
  if (dialog === 'pause') return resume();
  if (dialog === 'end') return home();
  if (screen === 'paused') return panel('pause');
  if (screen === 'result') return panel('end');
  dialog = '';
  refresh();
}
function act(id) {
  if (!scene && ['campaign', 'enemies', 'bosses', 'commanders'].includes(id)) return;
  audio.start();
  audio.play('click');
  if (id === 'skin-robots' || id === 'skin-outbreak') {
    if (screen !== 'menu' || dialog || !scene) return;
    data.skin = id.slice(5);
    scene.setSkin(data.skin);
    persist();
    refresh();
    return;
  }
  if (id.startsWith('difficulty-')) {
    if (screen !== 'menu' || dialog) return;
    const preset = Flow.presets.find((p) => 'difficulty-' + p.id === id);
    if (preset) {
      data.preset = preset.id;
      persist();
      difficultyMenu();
    }
    return;
  }
  if (id === 'ability') {
    if (screen === 'playing' && run.activate()) drawHud();
    return;
  }
  if (id === 'expedition') return start(3);
  if (dialog === 'commanders' && (/^hero[0-2]$/.test(id) || /^skill[0-2][12]$/.test(id))) {
    const oldScroll = $('panel').scrollTop;
    if (id.startsWith('hero')) data.captain = Number(id.slice(-1));
    else if (!Flow.train(data, +id[5], +id[6])) return;
    persist();
    panel('commanders');
    $('panel').scrollTop = oldScroll;
    $('panel')
      .querySelector('[data-act="' + id + '"]')
      .focus({ preventScroll: true });
    return;
  }
  if (dialog === 'routes' && /^route[01]$/.test(id)) {
    if (run.selectRoute(+id[5])) {
      scene.clean();
      evolutionTime = 0;
      const r = Flow.routes[run.routeId];
      toast(Flow.zones[r.zone] + ' · ' + r.reward, 1.8);
      drawHud();
      persist();
      resume();
    }
    return;
  }
  if (id === 'skip' && screen === 'finishing') return showResults();
  if (id === 'cycle' || id === 'previous') {
    if (screen === 'playing' && run.cycleWeapon(id === 'cycle' ? 1 : -1)) {
      evolutionTime = 0;
      toast(run.weaponName, 0.9);
      drawHud();
    }
    return;
  }
  if (id.startsWith('equip') && screen === 'paused' && dialog === 'evolutions') {
    if (run.equip(Number(id.slice(5)))) {
      evolutionTime = 0;
      drawHud();
      panel('evolutions');
    }
    return;
  }
  if (id === 'review' && dialog === 'pause' && run.choices && !run.routeOptions) return showChoices();
  if (id.startsWith('pick')) {
    if ((screen === 'playing' || dialog === 'cards') && run.choose(Number(id.slice(4)))) {
      drawHud();
      persist();
      if (dialog === 'cards') return run.choices ? showChoices() : panel('pause');
    }
    return;
  }
  if (id === 'campaign') return panel('levels');
  if (id === 'endless') return start(1);
  if (id === 'rush') return start(2);
  if (id === 'start') {
    if (dialog === 'levels' && previewLevel <= data.levels) {
      level = previewLevel;
      start(0, level);
    }
    return;
  }
  if (id === 'restart') {
    persist();
    return start(run.mode, run.level);
  }
  if (id === 'next') return start(0, run.level + 1);
  if (id === 'home') return home();
  if (id === 'resume') return resume();
  if (id === 'pause') return pause();
  if (id === 'close') return close();
  if (id.startsWith('level')) {
    const n = Number(id.slice(5));
    if (dialog === 'levels' && Number.isInteger(n) && n > 0 && n <= Flow.zones.length) brief(n);
    return;
  }
  if (id.startsWith('buy')) {
    if (Flow.buy(data, Number(id.slice(3)))) {
      audio.play('buy');
      persist();
      panel('shop');
    }
    return;
  }
  if (id === 'mute') {
    data.muted = !data.muted;
    audio.update();
    persist();
    refresh();
    if (dialog === 'settings') panel(dialog);
    return;
  }
  if (id === 'full') {
    const result = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
    result?.catch(() => notify('Press F11 to use browser fullscreen.'));
    return;
  }
  if (id === 'settings') pause();
  panel(id);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b && !b.disabled) {
    b.blur();
    act(b.dataset.act);
  } else if (e.target === $('modal') && dialog !== 'end') close();
});
document.addEventListener('input', (e) => {
  const k = e.target.dataset.option;
  if (!k) return;
  data[k] =
    k === 'muted'
      ? !e.target.checked
      : e.target.type === 'checkbox'
        ? e.target.checked
        : e.target.value / 100;
  audio.update();
  persist();
  refresh();
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const k = e.code;
  if (screen === 'playing' && k === 'Space') {
    e.preventDefault();
    return act('ability');
  }
  if (dialog === 'routes' && /^(Digit|Numpad)[12]$/.test(k)) return act('route' + (Number(k.slice(-1)) - 1));
  if (screen === 'finishing' && (k === 'Enter' || k === 'Space' || k === 'Escape')) {
    e.preventDefault();
    return showResults();
  }
  if (dialog === 'cards' || (screen === 'playing' && run.choices)) {
    if (/^(Digit|Numpad)[1-3]$/.test(k)) return act('pick' + (Number(k.slice(-1)) - 1));
  }
  if (screen === 'playing' && (k === 'KeyQ' || k === 'KeyE')) return act(k === 'KeyQ' ? 'previous' : 'cycle');
  keys.add(k);
  if (k === 'KeyM') act('mute');
  if (k === 'KeyF') act('full');
  if (k === 'Escape' || k === 'KeyP') {
    if (dialog) close();
    else pause();
  }
  if (k === 'Enter' && screen === 'menu' && !dialog && e.target === document.body) act('campaign');
});
document.addEventListener('keyup', (e) => {
  const held = keys.delete(e.code);
  // Stop on this lane instead of drifting toward the last keyboard target.
  if (held && screen === 'playing' && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    run.target = run.x;
});
function point(e) {
  if (screen !== 'playing' || e.target.closest('button, #draft') || (e.pointerType === 'touch' && !e.buttons))
    return;
  const span = Math.min(innerWidth * 0.48, innerHeight * 0.435);
  run.target = Flow.clamp(((e.clientX - innerWidth * 0.5) * 5.5) / span, -5.5, 5.5);
}
document.addEventListener('pointermove', point);
document.addEventListener('pointerdown', point);
window.addEventListener('blur', () => {
  keys.clear();
  pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    audio.ctx?.suspend();
  } else if (audio.ctx) audio.start();
});
window.addEventListener('pagehide', persist);
// Preserve existing nodes and animations between HUD updates.
function markup(id, html) {
  const el = $(id);
  if (el.dataset.content !== html) {
    el.innerHTML = html;
    el.dataset.content = html;
  }
}
function drawAbility() {
  const el = $('ability'),
    hero = run.leader,
    ready = run.charge >= 100,
    active = run.active > 0;
  if (el.dataset.name !== hero.name) {
    el.dataset.name = hero.name;
    el.querySelector('i').innerHTML = icon(hero.icon);
    el.querySelector('strong').textContent = hero.ability;
    el.style.setProperty('--tone', hero.color);
    el.title = hero.name + ' · ' + hero.desc + ' (Space)';
  }
  el.disabled = !ready;
  el.classList.toggle('ready', ready);
  el.classList.toggle('active', active);
  el.querySelector('.meter div').style.width =
    (active ? (100 * run.active) / run.abilityDuration : run.charge) + '%';
  el.querySelector('small').textContent = active
    ? 'Active · ' + run.active.toFixed(1) + 's'
    : ready
      ? 'Ready'
      : hero.name + ' · ' + Math.floor(run.charge) + '%';
}
function drawHud() {
  drawAbility();
  drawChoices();
  $('rankLevel').textContent = 'Lv ' + pad(run.rank);
  $('xpText').textContent = format(Math.min(run.xp, run.xpGoal)) + ' / ' + format(run.xpGoal) + ' XP';
  $('xpFill').style.width = Math.min(100, (run.xp / run.xpGoal) * 100) + '%';
  $('combo').hidden = run.combo < 2;
  if (run.combo >= 2) {
    markup('comboValue', run.combo + ' <small>combo</small> <b>×' + run.scoreFactor + '</b>');
    if ($('combo').dataset.factor !== String(run.scoreFactor)) {
      $('combo').dataset.factor = run.scoreFactor;
      if (!reducedMotion.matches)
        $('combo').animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], 240);
    }
    $('comboFill').style.width = (100 * run.comboTime) / Flow.comboWindow + '%';
    $('combo').classList.toggle('maxed', run.scoreFactor === 5);
  }
  markup(
    'perks',
    perkList() +
      (run.goldTime > 0 ? '<span class="timeBuff">2× coins · ' + Math.ceil(run.goldTime) + 's</span>' : '') +
      (run.freezeTime > 0
        ? '<span class="timeBuff ice">Slow · ' + Math.ceil(run.freezeTime) + 's</span>'
        : '') +
      (run.rage ? '<span class="timeBuff rage">+' + Math.round(run.rage * 100) + '% DMG</span>' : ''),
  );
  $('coins').textContent = format(data.coins);
  $('points').textContent = format(run.score);
  // Leave room for the difficulty label on long Endless runs.
  $('points').style.fontSize =
    run.score >= 1e9 ? '0.8em' : run.score >= 1e7 ? '1em' : run.score >= 1e6 ? '1.22em' : '';
  const boss = run.boss || run.mini,
    shielded = boss && run.protectedBy(boss);
  $('intro').hidden = !run.boss || boss.age >= 1.4 || boss.stage > 1 || !!run.warning;
  const percent = boss ? (100 * boss.hp) / boss.max : 100 * run.progress;
  $('stageName').textContent = run.mini
    ? boss.name + ' · Mini-boss'
    : boss
      ? boss.name +
        (run.mode === 2 ? ' ' + (run.bosses + 1) + '/5' : '') +
        ' · Phase ' +
        boss.stage +
        (shielded
          ? boss.mythic
            ? ' · ' + run.escortCount * 30 + '% shield'
            : ' · Shielded'
          : run.warning?.spell === 'charge'
            ? ' · Armored'
            : '')
      : run.mode === 0
        ? 'Level ' + pad(run.level) + ' · ' + Flow.zones[run.level - 1]
        : run.mode === 1
          ? 'Endless · Wave ' + pad(Math.max(1, run.wave))
          : run.mode === 3
            ? 'Sector ' + pad(run.journey.length) + ' · ' + Flow.zones[Flow.routes[run.routeId].zone]
            : 'Boss Rush';
  markup('stageIcon', icon(shielded ? 'shield' : boss ? 'skull' : run.mode === 1 ? 'infinite' : 'flag'));
  $('distance').textContent = (boss ? Math.ceil(percent) : Math.floor(percent)) + '%';
  $('progress').classList.toggle('boss', !!boss);
  $('progress').classList.toggle('phases', !!run.boss);
  $('progress').style.setProperty(
    '--boss',
    run.mini
      ? '#ffcd5b'
      : !boss
        ? 'var(--aqua)'
        : shielded
          ? '#4ce7ff'
          : scene.roster.bosses[boss.variant].color,
  );
  $('progress').lastElementChild.firstElementChild.style.width = percent + '%';
  const equipped = run.evolved[run.gun],
    loadout = $('loadout');
  loadout.classList.toggle('evolved', equipped);
  loadout.style.setProperty('--beam', Flow.evolutions[run.gun].color);
  loadout.disabled = run.arsenal.length < 2;
  const label =
    '<i>' +
    icon(equipped ? 'evo' + run.gun : 'bolt') +
    '</i><span><small>' +
    (equipped ? 'Evolved · ' : '') +
    Flow.weapons[run.gun].role +
    '</small>' +
    run.weaponName +
    '</span>' +
    (run.boost > 1 ? '<b>×' + run.boost + '</b>' : '') +
    (loadout.disabled ? '' : '<kbd>Q / E</kbd>');
  if (loadout.dataset.label !== label) {
    loadout.innerHTML = label;
    loadout.dataset.label = label;
  }
  loadout.style.setProperty('--duration', (Math.max(0, run.boostTime) / 3.25) * 100 + '%');
  $('evolution').hidden = evolutionTime <= 0 || !$('intro').hidden || !!run.warning;
  $('soldiers').textContent = run.squad;
  $('team').classList.toggle('low', run.squad <= 2);
  $('squadFill').style.width = (run.squad / 15) * 100 + '%';
  $('toast').style.opacity = toastTime > 0 ? 1 : 0;
  const recovering = boss?.recovery > 0 || boss?.exposed > 0;
  $('danger').hidden = !run.warning && !recovering;
  if (recovering) {
    $('danger').classList.add('clear');
    $('danger').textContent = 'Exposed · +50% damage';
  }
  if (run.warning) {
    const w = run.warning,
      threat = w.lanes.some((l) => Math.abs(l.x - run.x) < l.width / 2);
    $('danger').classList.toggle('clear', !threat || w.spent);
    const cue = w.spent ? 'Safe' : threat ? 'Dodge' : w.active ? 'Stay clear' : 'Clear';
    $('danger').textContent = w.label + ' · ' + cue + ' ' + (Math.ceil(w.time * 10) / 10).toFixed(1) + 's';
  }
}
let last = 0,
  acc = 0,
  hudTimer = 0,
  saveTimer = 0;
function showResults() {
  screen = 'result';
  panel('end');
}
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  audio.tick(screen === 'playing');
  if (screen === 'playing') {
    acc += dt;
    toastTime -= dt;
    if (!run.warning && $('intro').hidden) evolutionTime -= dt;
    hudTimer -= dt;
    saveTimer -= dt;
    while (acc >= 1 / 60 && !run.outcome && !run.routeOptions) {
      const dir =
        +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
      if (dir) run.target = Flow.clamp(run.x + dir * 0.72, -5.5, 5.5);
      run.step(1 / 60);
      acc -= 1 / 60;
    }
    if (hudTimer <= 0 || run.outcome) {
      drawHud();
      hudTimer = 0.09;
    }
    if (saveTimer <= 0) {
      persist();
      saveTimer = 2;
    }
    if (run.routeOptions) {
      showRoutes();
    } else if (run.outcome) {
      screen = 'finishing';
      const victory = run.outcome === 'win';
      resultTime = victory ? 1.45 : 0.62;
      $('finish').querySelector('strong').textContent = victory ? 'Victory!' : 'Squad down';
      $('finish').classList.toggle('win', victory);
      if (reducedMotion.matches) showResults();
      else refresh();
    }
  } else if (screen === 'finishing') {
    resultTime -= dt;
    if (resultTime <= 0) showResults();
  }
  if (
    (screen !== 'paused' && screen !== 'result') ||
    scene.width !== innerWidth ||
    scene.height !== innerHeight
  ) {
    const slow = screen === 'finishing' && run.outcome === 'win';
    const progress = slow ? 1 - resultTime / 1.45 : 0;
    scene.draw(run, slow ? dt * (0.14 + 0.32 * progress) : dt, screen === 'menu', data.shake, progress);
  }
  requestAnimationFrame(frame);
}
refresh();
Promise.all([document.fonts.load('italic 900 60px Heavy'), document.fonts.ready]).then(() => {
  try {
    scene = new View($('world'), $('effects'), data.skin);
    refresh();
    requestAnimationFrame(frame);
  } catch (err) {
    $('notice').hidden = false;
    $('notice').textContent =
      'WebGL initialization failed. Enable hardware acceleration and reopen the game.';
    console.error(err);
  }
});
