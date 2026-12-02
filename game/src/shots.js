// shots.js — deterministic screenshot states (?shot=cover|boss|upgrade|
// gameover&seed=7). Each state freezes a dense, attractive moment with
// fixed entities, bullets mid-flight and popups visible, so the four
// screenshots reproduce exactly.

import { spawnEnemy } from './enemies.js';
import { spawnBoss, wavePatternFor } from './waves.js';
import { draftUpgradeChoices } from './weapons.js';
import { burstShards, burstSparks, spawnDamageNumber, spawnScorePopup, addDashTrailPoint } from './particles.js';
import { angleTo } from './random.js';

function place(state, species, x, y, overrides = {}) {
  const enemy = spawnEnemy(species, x, y, state.rng, state.difficulty);
  enemy.age = state.rng.range(1, 6);
  enemy.facing = angleTo(x, y, state.player.x, state.player.y);
  Object.assign(enemy, overrides);
  state.enemies.push(enemy);
  return enemy;
}

function midFlightBullets(state, count, spread = 0.16) {
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const t = 0.25 + (i % 4) * 0.22;
    const a = p.aimAngle + ((i % 3) - 1) * spread;
    state.bullets.push({
      x: p.x + Math.cos(a) * 260 * t,
      y: p.y + Math.sin(a) * 260 * t,
      vx: Math.cos(a) * 620,
      vy: Math.sin(a) * 620,
      angle: a,
      radius: 5,
      damage: 1,
      crit: false,
      pierce: 0,
      ricochet: 0,
      chill: false,
      colour: '#ff4fd8',
      life: 1,
      fromPlayer: true,
      hitIds: new Set(),
      grazed: false,
    });
  }
}

function enemyBullet(state, x, y, angle, speed = 200, kind = 'shard') {
  state.enemyBullets.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: kind === 'glob' ? 7 : 5,
    damage: 12,
    kind,
    colour: '#ff5e7a',
    life: 4,
    fromPlayer: false,
    grazed: false,
    sourceSpecies: 'spitter',
    sourceName: 'Spitter Moth',
  });
}

function baseShotState(state) {
  state.mode = 'playing';
  state.time = 42;
  state.player.x = 600;
  state.player.y = 440;
  state.player.aimAngle = -0.6;
  state.player.hp = 78;
  state.player.lives = 3;
  state.player.novas = 2;
  state.player.dashChargesLeft = 1;
  state.trees[0].hp = 96;
  state.trees[1].hp = 64;
  state.trees[2].hp = 112;
  state.trees[3].hp = 82;
  state.trees[4].hp = 38;
}

export function shotCover(state) {
  baseShotState(state);
  state.wave = 11;
  state.waveName = wavePatternFor(11).name;
  state.waveBannerTimer = 0;
  state.score = 41280;
  state.combo = 10;
  state.bestCombo = 11;
  state.comboTimer = 3.4;
  state.kills = 171;
  state.gemsCollected = 34;
  state.shotsFired = 690;
  state.shotsHit = 512;
  state.grazeCount = 19;
  state.chainKillCount = 12;
  state.riskRingPips = 4;
  state.riskRingIgnitions = 2;
  state.riskRingFlash = 0.7;
  state.player.x = 560;
  state.player.y = 450;
  state.player.aimAngle = -0.55;
  state.player.weapon = 'triFan';
  state.player.weaponTimer = 14;
  state.player.muzzleFlash = 0.9;
  place(state, 'mite', 430, 320);
  place(state, 'mite', 475, 275);
  place(state, 'mite', 390, 385);
  place(state, 'dartwing', 820, 290);
  place(state, 'dartwing', 885, 365);
  place(state, 'bulwark', 950, 470, { hp: 14 });
  place(state, 'splitter', 300, 500);
  place(state, 'spitter', 1000, 240);
  place(state, 'spitter', 215, 245);
  place(state, 'orbiter', 740, 170);
  place(state, 'kamikaze', 365, 575);
  place(state, 'elite', 1085, 525);
  place(state, 'mender', 165, 365);
  place(state, 'weaver', 245, 610);
  place(state, 'shieldbearer', 1090, 400);
  place(state, 'burrower', 640, 625);
  midFlightBullets(state, 16, 0.14);
  // One enemy shard frozen inside the RISK RING: the graze moment itself.
  enemyBullet(state, 532, 420, 2.35, 210, 'shard');
  enemyBullet(state, 950, 285, 2.6, 200, 'glob');
  enemyBullet(state, 915, 315, 2.75, 200, 'glob');
  enemyBullet(state, 705, 235, 1.9, 230, 'shard');
  enemyBullet(state, 285, 300, 0.5, 200, 'glob');
  enemyBullet(state, 780, 430, 2.9, 220, 'shard');
  state.gems.push({ x: 500, y: 530, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 545, y: 555, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 705, y: 505, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 335, y: 425, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 660, y: 390, vx: 0, vy: 0, value: 30, age: 1 });
  state.pickups.push({ x: 805, y: 565, weapon: 'ricochetShard', age: 2, radius: 16 });
  state.webs.push({ x: 470, y: 605, radius: 52, life: 8 });
  spawnScorePopup(state.fx, 820, 256, '+1,200 x10', '#ffffff');
  spawnScorePopup(state.fx, 950, 425, '+2,000 x10', '#ffd75e', true);
  spawnScorePopup(state.fx, 560, 388, 'GRAZE +25', '#7dffd4');
  spawnDamageNumber(state.fx, 852, 282, 3, true);
  spawnDamageNumber(state.fx, 950, 452, 2, false);
  burstShards(state.fx, 700, 360, '#ff5e7a', 10, state.rng, 200);
  state.spawnQueue = ['mite', 'dartwing', 'orbiter', 'splitter'];
  return state;
}

export function shotBoss(state) {
  baseShotState(state);
  state.wave = 15;
  state.waveName = wavePatternFor(15).name;
  state.waveBannerTimer = 0;
  state.score = 58740;
  state.combo = 9;
  state.bestCombo = 11;
  state.comboTimer = 3.6;
  state.kills = 233;
  state.gemsCollected = 44;
  state.shotsFired = 980;
  state.shotsHit = 726;
  state.grazeCount = 27;
  state.chainKillCount = 18;
  state.riskRingPips = 0;
  state.riskRingIgnitions = 4;
  state.riskRingFlash = 1;
  state.player.x = 520;
  state.player.y = 520;
  state.player.aimAngle = -0.85;
  state.player.weapon = 'piercingLance';
  state.player.weaponTimer = 16;
  state.player.muzzleFlash = 0.9;
  state.player.dashTimer = 0.1;
  state.player.dashDx = 0.7;
  state.player.dashDy = -0.7;
  state.player.invulnerableUntil = state.time + 0.2;
  for (let i = 0; i < 8; i++) addDashTrailPoint(state.fx, 520 - i * 16, 520 + i * 16);
  const boss = spawnBoss('tyrant', state);
  boss.x = 850;
  boss.y = 300;
  boss.hp = Math.round(boss.maxHp * 0.46);
  boss.phase = 2;
  boss.phaseFlash = 0.6;
  boss.age = 4.2;
  boss.facing = angleTo(850, 300, 520, 520);
  state.boss = boss;
  state.enemies.push(boss);
  place(state, 'mite', 700, 435);
  place(state, 'mite', 965, 445);
  place(state, 'dartwing', 1045, 250);
  place(state, 'spitter', 295, 220);
  place(state, 'splitter', 1120, 480);
  place(state, 'shieldbearer', 730, 205);
  // The Tyrant's spiral: two readable arcs turning around the boss.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    enemyBullet(state, 850 + Math.cos(a) * 125, 300 + Math.sin(a) * 125, a + 0.35, 200, 'shard');
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.55;
    enemyBullet(state, 850 + Math.cos(a) * 195, 300 + Math.sin(a) * 195, a + 0.35, 200, 'shard');
  }
  midFlightBullets(state, 6, 0.02);
  state.gems.push({ x: 640, y: 580, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 680, y: 600, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 600, y: 560, vx: 0, vy: 0, value: 30, age: 1 });
  spawnScorePopup(state.fx, 520, 462, '+1,350 x9 RING IGNITION', '#ffd75e', true);
  spawnScorePopup(state.fx, 700, 400, '+450 x9', '#ffffff');
  spawnDamageNumber(state.fx, 850, 232, 4, true);
  spawnDamageNumber(state.fx, 700, 415, 3, false);
  burstSparks(state.fx, 850, 300, '#c86bff', 8, state.rng);
  state.spawnQueue = ['splitter', 'splitter'];
  return state;
}

export function shotUpgrade(state) {
  baseShotState(state);
  state.wave = 11;
  state.waveName = wavePatternFor(11).name;
  state.score = 41280;
  state.combo = 1;
  state.bestCombo = 11;
  state.kills = 171;
  state.gemsCollected = 34;
  state.shotsFired = 690;
  state.shotsHit = 512;
  state.grazeCount = 19;
  state.chainKillCount = 12;
  state.riskRingPips = 3;
  state.riskRingIgnitions = 2;
  state.player.weapon = 'triFan';
  state.player.weaponTimer = 9;
  state.mods.taken = ['damage', 'crit'];
  state.mods.damageBonus = 1;
  state.mods.critChance = 0.15;
  place(state, 'mite', 420, 320);
  place(state, 'dartwing', 880, 300);
  place(state, 'bulwark', 960, 470);
  place(state, 'spitter', 260, 240);
  state.draftChoices = [
    { id: 'multishot', name: 'SPLIT LIGHT', icon: 'split', effect: '+1 shard per volley', apply: (m) => { m.multishot += 1; } },
    { id: 'regrowth', name: 'ORCHARD BLOOM', icon: 'tree', effect: 'Trees regrow +18 HP each wave', apply: (m) => { m.treeRegrowth += 18; } },
    { id: 'nova', name: 'STARFALL CACHE', icon: 'star', effect: '+1 Nova bomb', apply: (m, s) => { s.player.novas += 1; } },
  ];
  state.mode = 'draft';
  return state;
}

export function shotGameOver(state) {
  baseShotState(state);
  state.wave = 16;
  state.score = 84120;
  state.bestScore = 84120;
  state.bestCombo = 12;
  state.kills = 318;
  state.shotsFired = 1420;
  state.shotsHit = 1055;
  state.gemsCollected = 71;
  state.grazeCount = 38;
  state.chainKillCount = 27;
  state.riskRingIgnitions = 6;
  state.trees[0].hp = 88;
  state.trees[1].hp = 34;
  state.trees[2].hp = 104;
  state.trees[3].hp = 0;
  state.trees[4].hp = 57;
  state.gems.push({ x: 520, y: 560, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 760, y: 540, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 350, y: 420, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 920, y: 430, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 640, y: 620, vx: 0, vy: 0, value: 30, age: 1 });
  state.deathCause = 'Shattered by a Dartwing dive';
  state.killerSpecies = 'dartwing';
  state.player.lives = 0;
  state.player.hp = 0;
  state.mode = 'gameover';
  return state;
}

export const SHOT_BUILDERS = {
  cover: shotCover,
  boss: shotBoss,
  upgrade: shotUpgrade,
  gameover: shotGameOver,
};

export function applyShotState(state, shotName) {
  const builder = SHOT_BUILDERS[shotName];
  if (!builder) return false;
  builder(state);
  state.shotMode = shotName;
  return true;
}
