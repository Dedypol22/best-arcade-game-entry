// shots.js — deterministic screenshot states (?shot=cover|boss|upgrade|
// gameover&seed=7). Each state freezes a dense, attractive moment with
// fixed entities, bullets mid-flight, graze-chain HUD state and popups
// visible, so the four screenshots reproduce exactly.

import { spawnEnemy } from './enemies.js';
import { spawnBoss, wavePatternFor } from './waves.js';
import { draftUpgradeChoices } from './weapons.js';
import { burstGrazeChain, burstShards, burstSparks, spawnDamageNumber, spawnHitstopRing, spawnNovaRing, spawnScorePopup, addDashTrailPoint } from './particles.js';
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

function enemyBullet(state, x, y, angle, speed = 200, kind = 'shard', grazed = false) {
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
    grazed,
    sourceSpecies: 'spitter',
    sourceName: 'Spitter Moth',
  });
}

function spreadFx(state, seconds) {
  for (const p of state.fx.particles) {
    p.x += p.vx * seconds;
    p.y += p.vy * seconds;
    p.rotation += p.spin * seconds;
    p.life = Math.max(0.12, p.life - seconds * 0.5);
  }
  for (const ring of state.fx.rings) {
    ring.radius = ring.maxRadius * 0.55;
    ring.life = ring.maxLife * 0.8;
  }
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
  state.grazeChain = 0;
  state.grazeChainTimer = 0;
  state.bestGrazeChain = 0;
  state.gildedSurgeCount = 0;
  state.hitstopTimer = 0;
}

export function shotCover(state) {
  baseShotState(state);
  state.wave = 17;
  state.waveName = wavePatternFor(17).name;
  state.waveBannerTimer = 0;
  state.score = 86420;
  state.combo = 12;
  state.bestCombo = 12;
  state.comboTimer = 3.6;
  state.grazeChain = 13;
  state.grazeChainTimer = 2.2;
  state.bestGrazeChain = 13;
  state.grazeCount = 48;
  state.chainKillCount = 31;
  state.kills = 342;
  state.gemsCollected = 47;
  state.shotsFired = 980;
  state.shotsHit = 760;
  state.player.x = 620;
  state.player.y = 430;
  state.player.aimAngle = -0.7;
  state.player.hp = 86;
  state.player.lives = 3;
  state.player.novas = 2;
  state.player.weapon = 'orbitBlades';
  state.player.weaponTimer = 12;
  state.player.orbitAngle = 0.7;
  state.player.muzzleFlash = 0.9;
  state.trees[0].hp = 88;
  state.trees[1].hp = 30;
  state.trees[2].hp = 104;
  state.trees[3].hp = 66;
  state.trees[4].hp = 92;
  place(state, 'mite', 360, 300);
  place(state, 'mite', 405, 340);
  place(state, 'mite', 330, 360);
  place(state, 'mite', 900, 560);
  place(state, 'mite', 150, 500);
  place(state, 'dartwing', 830, 230);
  place(state, 'dartwing', 520, 200);
  place(state, 'dartwing', 1050, 600);
  place(state, 'bulwark', 965, 470, { hp: 14 });
  place(state, 'bulwark', 250, 200);
  place(state, 'splitter', 300, 520);
  place(state, 'splitter', 760, 600);
  place(state, 'spitter', 1010, 240);
  place(state, 'spitter', 180, 330);
  place(state, 'orbiter', 760, 190);
  place(state, 'orbiter', 440, 580);
  place(state, 'kamikaze', 480, 260);
  place(state, 'kamikaze', 1120, 300);
  place(state, 'weaver', 250, 620);
  place(state, 'weaver', 900, 350);
  place(state, 'shieldbearer', 1015, 420);
  place(state, 'mender', 700, 280);
  place(state, 'burrower', 560, 620);
  place(state, 'elite', 1140, 470);
  place(state, 'elite', 118, 200);
  midFlightBullets(state, 26);
  enemyBullet(state, 980, 270, 2.6, 200, 'glob');
  enemyBullet(state, 940, 300, 2.75, 200, 'glob');
  enemyBullet(state, 960, 320, 2.4, 200, 'glob');
  enemyBullet(state, 210, 350, 0.5, 200, 'glob');
  enemyBullet(state, 230, 330, 0.3, 200, 'glob');
  enemyBullet(state, 250, 360, 0.7, 200, 'glob');
  for (let i = 0; i < 10; i++) {
    const a = -0.4 + i * 0.28;
    const r = 55 + (i % 3) * 10;
    enemyBullet(state, 620 + Math.cos(a) * r, 430 + Math.sin(a) * r, a + 1.2, 210, 'shard', i % 2 === 0);
  }
  for (const [gx, gy] of [[520, 520], [560, 545], [700, 500], [330, 420], [840, 420], [460, 470], [980, 540], [220, 560]]) {
    state.gems.push({ x: gx, y: gy, vx: 0, vy: 0, value: 30, age: 1 });
  }
  state.pickups.push({ x: 820, y: 560, weapon: 'ricochetShard', age: 2, radius: 16 });
  state.pickups.push({ x: 380, y: 430, weapon: 'emberScatter', age: 2, radius: 16 });
  state.webs.push({ x: 480, y: 600, radius: 52, life: 8 });
  state.webs.push({ x: 880, y: 300, radius: 52, life: 8 });
  burstShards(state.fx, 830, 230, '#39e6ff', 12, state.rng, 220);
  burstShards(state.fx, 360, 300, '#a8ff5e', 10, state.rng, 220);
  burstShards(state.fx, 965, 470, '#ff9a3d', 12, state.rng, 220);
  burstGrazeChain(state.fx, 620, 430, state.rng);
  spawnScorePopup(state.fx, 965, 410, '+2,400 x12', '#ffd700', true);
  spawnScorePopup(state.fx, 620, 360, 'GRAZE CHAIN x13', '#7dffd4', true);
  spawnScorePopup(state.fx, 430, 300, 'CHAIN +600', '#ffffff');
  spawnScorePopup(state.fx, 680, 390, 'GRAZE +85', '#7dffd4');
  spawnDamageNumber(state.fx, 850, 210, 4, true);
  spawnDamageNumber(state.fx, 960, 440, 2, false);
  spawnDamageNumber(state.fx, 340, 330, 3, true);
  spawnDamageNumber(state.fx, 760, 580, 2, false);
  spreadFx(state, 0.35);
  state.gateGlow = { x: 1210, y: 400 };
  state.spawnQueue = ['elite', 'dartwing', 'mite', 'kamikaze', 'orbiter', 'mite'];
  return state;
}

export function shotBoss(state) {
  baseShotState(state);
  state.wave = 20;
  state.waveName = wavePatternFor(20).name;
  state.waveBannerTimer = 0;
  state.score = 112480;
  state.combo = 9;
  state.bestCombo = 12;
  state.comboTimer = 2.6;
  state.grazeChain = 7;
  state.grazeChainTimer = 1.8;
  state.bestGrazeChain = 11;
  state.grazeCount = 52;
  state.chainKillCount = 28;
  state.kills = 438;
  state.gemsCollected = 63;
  state.shotsFired = 1210;
  state.shotsHit = 905;
  state.player.x = 500;
  state.player.y = 540;
  state.player.aimAngle = angleTo(500, 540, 830, 290);
  state.player.weapon = 'piercingLance';
  state.player.weaponTimer = 14;
  state.player.muzzleFlash = 0.9;
  state.player.dashTimer = 0.1;
  state.player.dashDx = 0.7;
  state.player.dashDy = -0.7;
  state.player.invulnerableUntil = state.time + 0.2;
  for (let i = 0; i < 8; i++) addDashTrailPoint(state.fx, 500 - i * 16, 540 + i * 14);
  spawnNovaRing(state.fx, 500, 540, '#ffffff');
  spawnHitstopRing(state.fx, 500, 540);
  state.banner = 'STARFALL NOVA — HITSTOP';
  state.bannerTimer = 0.8;
  state.bannerColour = '#ffffff';
  const boss = spawnBoss('mothking', state);
  boss.x = 830;
  boss.y = 290;
  boss.hp = Math.round(boss.maxHp * 0.42);
  boss.phase = 2;
  boss.phaseFlash = 0.25;
  boss.age = 4.2;
  boss.facing = angleTo(830, 290, 500, 540);
  state.boss = boss;
  state.enemies.push(boss);
  place(state, 'mite', 700, 420);
  place(state, 'mite', 940, 430);
  place(state, 'mite', 860, 480);
  place(state, 'mite', 300, 400);
  place(state, 'dartwing', 1060, 260);
  place(state, 'dartwing', 220, 240);
  place(state, 'spitter', 300, 210);
  place(state, 'splitter', 1120, 470);
  place(state, 'kamikaze', 210, 520);
  place(state, 'weaver', 640, 620);
  place(state, 'elite', 1140, 340);
  state.webs.push({ x: 700, y: 500, radius: 52, life: 8 });
  state.webs.push({ x: 900, y: 380, radius: 52, life: 8 });
  state.webs.push({ x: 400, y: 300, radius: 52, life: 8 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.3;
    enemyBullet(state, 830 + Math.cos(a) * 175, 290 + Math.sin(a) * 175, a, 190, 'shard', i % 4 === 0);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.55;
    enemyBullet(state, 830 + Math.cos(a) * 115, 290 + Math.sin(a) * 115, a, 190, 'shard', false);
  }
  for (let i = 0; i < 4; i++) {
    const a = angleTo(830, 290, 500, 540) + (i - 1.5) * 0.12;
    enemyBullet(state, 830 + Math.cos(a) * (180 + i * 40), 290 + Math.sin(a) * (180 + i * 40), a, 230, 'glob');
  }
  midFlightBullets(state, 8, 0.02);
  burstShards(state.fx, 640, 200, '#7dffd4', 14, state.rng, 240);
  burstSparks(state.fx, 830, 290, '#7dffd4', 10, state.rng);
  for (const [gx, gy] of [[640, 580], [680, 600], [560, 470], [760, 540]]) {
    state.gems.push({ x: gx, y: gy, vx: 0, vy: 0, value: 30, age: 1 });
  }
  spawnScorePopup(state.fx, 700, 386, '+900 x9', '#ffffff');
  spawnScorePopup(state.fx, 500, 470, 'GRAZE CHAIN x7', '#7dffd4', true);
  spawnDamageNumber(state.fx, 830, 226, 5, true);
  spawnDamageNumber(state.fx, 700, 400, 3, false);
  spreadFx(state, 0.4);
  state.spawnQueue = ['weaver', 'mite', 'mite'];
  return state;
}

export function shotUpgrade(state) {
  baseShotState(state);
  state.wave = 17;
  state.waveName = wavePatternFor(17).name;
  state.score = 86420;
  state.combo = 1;
  state.bestCombo = 12;
  state.bestGrazeChain = 13;
  state.kills = 360;
  state.gemsCollected = 49;
  state.shotsFired = 1010;
  state.shotsHit = 782;
  state.grazeCount = 48;
  state.chainKillCount = 31;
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
  state.wave = 19;
  state.waveName = wavePatternFor(19).name;
  state.score = 128940;
  state.bestScore = 128940;
  state.bestCombo = 12;
  state.bestGrazeChain = 16;
  state.kills = 512;
  state.shotsFired = 1640;
  state.shotsHit = 1279;
  state.gemsCollected = 96;
  state.grazeCount = 74;
  state.chainKillCount = 41;
  state.trees[0].hp = 96;
  state.trees[1].hp = 0;
  state.trees[2].hp = 64;
  state.trees[3].hp = 22;
  state.trees[4].hp = 0;
  burstShards(state.fx, 220, 300, '#ffd700', 20, state.rng, 280);
  burstShards(state.fx, 1060, 300, '#ffd700', 20, state.rng, 280);
  burstGrazeChain(state.fx, 640, 240, state.rng);
  burstSparks(state.fx, 640, 250, '#ffffff', 16, state.rng);
  burstShards(state.fx, 850, 470, '#39e6ff', 14, state.rng, 240);
  spreadFx(state, 0.45);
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
