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
  state.wave = 7;
  state.waveName = wavePatternFor(7).name;
  state.waveBannerTimer = 0;
  state.score = 24860;
  state.combo = 8;
  state.bestCombo = 9;
  state.comboTimer = 3.1;
  state.kills = 96;
  state.gemsCollected = 23;
  state.shotsFired = 412;
  state.shotsHit = 301;
  state.player.weapon = 'triFan';
  state.player.weaponTimer = 14;
  state.player.muzzleFlash = 0.9;
  place(state, 'mite', 430, 330);
  place(state, 'mite', 470, 290);
  place(state, 'dartwing', 830, 300);
  place(state, 'bulwark', 965, 480, { hp: 14 });
  place(state, 'splitter', 300, 480);
  place(state, 'spitter', 1010, 250);
  place(state, 'orbiter', 760, 180);
  place(state, 'kamikaze', 380, 560);
  place(state, 'elite', 1100, 520);
  place(state, 'mender', 180, 230);
  place(state, 'weaver', 250, 600);
  place(state, 'shieldbearer', 1080, 380);
  place(state, 'burrower', 560, 620);
  midFlightBullets(state, 12);
  enemyBullet(state, 950, 280, 2.6, 200, 'glob');
  enemyBullet(state, 920, 310, 2.75, 200, 'glob');
  enemyBullet(state, 700, 230, 1.9, 230, 'shard');
  state.gems.push({ x: 520, y: 520, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 560, y: 545, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 700, y: 500, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 330, y: 420, vx: 0, vy: 0, value: 30, age: 1 });
  state.pickups.push({ x: 820, y: 560, weapon: 'ricochetShard', age: 2, radius: 16 });
  state.webs.push({ x: 480, y: 600, radius: 52, life: 8 });
  spawnScorePopup(state.fx, 830, 268, '+640 x8', '#ffffff');
  spawnScorePopup(state.fx, 965, 428, '+1,600 x8', '#ffd75e', true);
  spawnScorePopup(state.fx, 600, 396, 'GRAZE +25', '#7dffd4');
  spawnDamageNumber(state.fx, 862, 292, 2, true);
  spawnDamageNumber(state.fx, 965, 452, 1, false);
  burstShards(state.fx, 700, 360, '#ff5e7a', 10, state.rng, 200);
  state.spawnQueue = ['mite', 'dartwing', 'mite', 'orbiter', 'splitter'];
  return state;
}

export function shotBoss(state) {
  baseShotState(state);
  state.wave = 10;
  state.waveName = wavePatternFor(10).name;
  state.waveBannerTimer = 0;
  state.score = 38420;
  state.combo = 6;
  state.bestCombo = 8;
  state.comboTimer = 2.4;
  state.kills = 151;
  state.gemsCollected = 31;
  state.shotsFired = 640;
  state.shotsHit = 470;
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
  const boss = spawnBoss('shardmother', state);
  boss.x = 820;
  boss.y = 300;
  boss.hp = Math.round(boss.maxHp * 0.62);
  boss.age = 3.4;
  boss.facing = angleTo(820, 300, 520, 520);
  state.boss = boss;
  state.enemies.push(boss);
  place(state, 'mite', 700, 420);
  place(state, 'mite', 940, 430);
  place(state, 'mite', 860, 480);
  place(state, 'dartwing', 1060, 260);
  place(state, 'spitter', 300, 210);
  place(state, 'splitter', 1120, 470);
  place(state, 'kamikaze', 210, 520);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.4;
    enemyBullet(state, 820 + Math.cos(a) * 130, 300 + Math.sin(a) * 130, a, 190, 'shard');
  }
  midFlightBullets(state, 6, 0.02);
  state.gems.push({ x: 640, y: 580, vx: 0, vy: 0, value: 30, age: 1 });
  state.gems.push({ x: 680, y: 600, vx: 0, vy: 0, value: 30, age: 1 });
  spawnScorePopup(state.fx, 700, 386, '+400 x6', '#ffffff');
  spawnDamageNumber(state.fx, 820, 236, 3, true);
  spawnDamageNumber(state.fx, 700, 400, 3, false);
  burstSparks(state.fx, 820, 300, '#ff5e7a', 8, state.rng);
  state.spawnQueue = ['mite', 'mite'];
  return state;
}

export function shotUpgrade(state) {
  baseShotState(state);
  state.wave = 7;
  state.waveName = wavePatternFor(7).name;
  state.score = 24860;
  state.combo = 1;
  state.bestCombo = 9;
  state.kills = 118;
  state.gemsCollected = 27;
  state.shotsFired = 520;
  state.shotsHit = 388;
  state.grazeCount = 14;
  state.chainKillCount = 9;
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
  state.wave = 12;
  state.score = 61240;
  state.bestScore = 61240;
  state.bestCombo = 11;
  state.kills = 264;
  state.shotsFired = 1180;
  state.shotsHit = 861;
  state.gemsCollected = 58;
  state.grazeCount = 31;
  state.chainKillCount = 22;
  state.trees[4].hp = 0;
  state.trees[1].hp = 22;
  state.trees[3].hp = 47;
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
