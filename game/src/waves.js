// waves.js — the 30 named wave patterns with spawn scheduling, the
// Gilded surge spawns that a long graze chain calls down, and the
// 5 bosses (every 5th wave) with their named attack-phase functions.

import { spawnEnemy } from './enemies.js';
import { angleTo } from './random.js';

export const WAVE_PATTERNS = [
  { wave: 1, name: 'FIRST FLUTTER', groups: [['mite', 6]] },
  { wave: 2, name: 'DARTWING DRILL', groups: [['mite', 5], ['dartwing', 4]] },
  { wave: 3, name: 'CROSSFIRE', groups: [['dartwing', 6], ['spitter', 2]] },
  { wave: 4, name: 'BULWARK LINE', groups: [['bulwark', 2], ['mite', 6]] },
  { wave: 5, name: 'BOSS — SHARDMOTHER', boss: 'shardmother', groups: [['mite', 4]] },
  { wave: 6, name: 'SPLITTER SWARM', groups: [['splitter', 5], ['mite', 6]] },
  { wave: 7, name: 'ORCHARD PRESSURE', groups: [['mite', 6], ['dartwing', 4], ['bulwark', 2], ['splitter', 3], ['spitter', 2], ['orbiter', 3]] },
  { wave: 8, name: 'SPITTER RING', groups: [['spitter', 5], ['orbiter', 4]] },
  { wave: 9, name: 'BURROW AMBUSH', groups: [['burrower', 4], ['mite', 6], ['dartwing', 3]] },
  { wave: 10, name: 'BOSS — GLASS LEVIATHAN', boss: 'leviathan', groups: [['dartwing', 4]] },
  { wave: 11, name: 'WEAVER WEBS', groups: [['weaver', 4], ['mite', 8]] },
  { wave: 12, name: 'EMBER RUSH', groups: [['kamikaze', 6], ['dartwing', 5]] },
  { wave: 13, name: 'SHIELDED ADVANCE', groups: [['shieldbearer', 2], ['bulwark', 3], ['mite', 6]] },
  { wave: 14, name: 'MENDER ESCORT', groups: [['mender', 2], ['spitter', 3], ['orbiter', 4]] },
  { wave: 15, name: 'BOSS — PRISM TYRANT', boss: 'tyrant', groups: [['splitter', 3]] },
  { wave: 16, name: 'PINCER GATES', groups: [['dartwing', 8], ['kamikaze', 4]] },
  { wave: 17, name: 'ELITE RUSH', groups: [['elite', 3], ['mite', 8]] },
  { wave: 18, name: 'WEB AND BURROW', groups: [['weaver', 3], ['burrower', 4], ['spitter', 3]] },
  { wave: 19, name: 'BULWARK SIEGE', groups: [['bulwark', 5], ['shieldbearer', 2], ['mender', 1]] },
  { wave: 20, name: 'BOSS — HOLLOW MOTH KING', boss: 'mothking', groups: [['weaver', 2]] },
  { wave: 21, name: 'STARFALL WARNING', groups: [['kamikaze', 8], ['orbiter', 6]] },
  { wave: 22, name: 'GILDED STORM', groups: [['elite', 4], ['dartwing', 6]] },
  { wave: 23, name: 'ORCHARD LAST STAND', groups: [['burrower', 5], ['splitter', 5], ['spitter', 4]] },
  { wave: 24, name: 'MENDER COURT', groups: [['mender', 3], ['shieldbearer', 3], ['bulwark', 3]] },
  { wave: 25, name: 'BOSS — STARFALL MATRIARCH', boss: 'matriarch', groups: [['elite', 2]] },
  { wave: 26, name: 'TEMPEST GATE', groups: [['dartwing', 10], ['kamikaze', 6], ['orbiter', 6]] },
  { wave: 27, name: 'SHATTERING HOUR', groups: [['splitter', 7], ['bulwark', 4], ['weaver', 3]] },
  { wave: 28, name: 'GOLDEN SIEGE', groups: [['elite', 5], ['mender', 2], ['shieldbearer', 2]] },
  { wave: 29, name: 'THE LONG NIGHT', groups: [['mite', 12], ['spitter', 5], ['burrower', 5], ['kamikaze', 5]] },
  { wave: 30, name: 'BOSS — STARFALL MATRIARCH RETURNS', boss: 'matriarch', groups: [['elite', 3], ['kamikaze', 4]] },
];

export function wavePatternFor(wave) {
  if (wave <= WAVE_PATTERNS.length) return WAVE_PATTERNS[wave - 1];
  const base = WAVE_PATTERNS[(wave - 1) % WAVE_PATTERNS.length];
  const cycle = Math.floor((wave - 1) / WAVE_PATTERNS.length);
  return {
    wave,
    name: `${base.name} +${cycle}`,
    boss: base.boss,
    groups: base.groups.map(([id, n]) => [id, n + cycle * 2]),
  };
}

export const SPAWN_GATES = [
  { x: 640, y: 128 }, { x: 640, y: 680 }, { x: 70, y: 400 }, { x: 1210, y: 400 },
  { x: 200, y: 140 }, { x: 1080, y: 140 }, { x: 200, y: 660 }, { x: 1080, y: 660 },
];

export function buildSpawnQueue(pattern, rng) {
  const queue = [];
  for (const [species, count] of pattern.groups) {
    for (let i = 0; i < count; i++) queue.push(species);
  }
  return rng.shuffle(queue);
}

export function gateForSpawn(state, index) {
  const gate = SPAWN_GATES[index % SPAWN_GATES.length];
  return {
    x: gate.x + state.rng.range(-24, 24),
    y: gate.y + state.rng.range(-16, 16),
    gate,
  };
}

export function gildedSurgeGate(state) {
  const gate = SPAWN_GATES[(state.gildedSurgeCount || 0) % SPAWN_GATES.length];
  return {
    x: gate.x + state.rng.range(-24, 24),
    y: gate.y + state.rng.range(-16, 16),
    gate,
  };
}

export function gildedSurgeSpawn(state) {
  const spot = gildedSurgeGate(state);
  const enemy = spawnEnemy('elite', spot.x, spot.y, state.rng, state.difficulty);
  enemy.gildedSurge = true;
  enemy.huntsPlayer = true;
  return enemy;
}

export const BOSSES = {
  shardmother: {
    id: 'shardmother', name: 'SHARDMOTHER', hp: 220, speed: 42, radius: 52, score: 3000,
    damage: 16, colour: { body: '#ff5e7a', dark: '#8f1d33', glow: 'rgba(255,94,122,0.6)' },
    deathCause: 'Shattered by the Shardmother',
  },
  leviathan: {
    id: 'leviathan', name: 'GLASS LEVIATHAN', hp: 300, speed: 55, radius: 56, score: 4000,
    damage: 20, colour: { body: '#39e6ff', dark: '#0d6d8f', glow: 'rgba(57,230,255,0.6)' },
    deathCause: 'Ramshackled by the Glass Leviathan',
  },
  tyrant: {
    id: 'tyrant', name: 'PRISM TYRANT', hp: 380, speed: 48, radius: 54, score: 5000,
    damage: 18, colour: { body: '#c86bff', dark: '#5e2396', glow: 'rgba(200,107,255,0.6)' },
    deathCause: 'Dethroned by the Prism Tyrant',
  },
  mothking: {
    id: 'mothking', name: 'HOLLOW MOTH KING', hp: 460, speed: 60, radius: 54, score: 6000,
    damage: 20, colour: { body: '#7dffd4', dark: '#14685a', glow: 'rgba(125,255,212,0.6)' },
    deathCause: 'Snared by the Hollow Moth King',
  },
  matriarch: {
    id: 'matriarch', name: 'STARFALL MATRIARCH', hp: 580, speed: 52, radius: 58, score: 8000,
    damage: 22, colour: { body: '#ffd700', dark: '#8a6d00', glow: 'rgba(255,215,0,0.7)' },
    deathCause: 'Felled by the Starfall Matriarch',
  },
};

let nextBossId = 100000;

export function spawnBoss(bossId, state) {
  const base = BOSSES[bossId];
  const hp = Math.round(base.hp * state.difficulty.enemyHp * (1 + (state.wave - 5) * 0.04));
  return {
    id: nextBossId++,
    species: bossId,
    name: base.name,
    x: 640, y: 190,
    vx: 0, vy: 0,
    hp, maxHp: hp,
    speed: base.speed,
    radius: base.radius,
    score: base.score,
    damage: base.damage,
    treeBite: 10,
    behaviour: 'boss',
    colour: base.colour,
    age: 0,
    state: 'enter',
    stateTimer: 2,
    shootTimer: 1.4,
    summonTimer: 4,
    phase: 1,
    phaseFlash: 0,
    spiralAngle: 0,
    shielded: false,
    slowedUntil: 0,
    flash: 0,
    knockX: 0, knockY: 0,
    facing: Math.PI / 2,
    burrowed: false,
    biteTimer: 0,
    dead: false,
    isBoss: true,
    bossStartedAt: state.time,
  };
}

export function bossShardmotherRadialBurst(state, boss, events) {
  const count = boss.phase === 2 ? 18 : 12;
  for (let i = 0; i < count; i++) {
    events.push({ type: 'enemyShoot', enemy: boss, angle: (i / count) * Math.PI * 2 + boss.age, speed: 190, damage: 12, kind: 'shard' });
  }
}

export function bossShardmotherSummonMites(state, boss, events) {
  events.push({ type: 'bossSummon', species: 'mite', count: 3, x: boss.x, y: boss.y });
}

export function bossLeviathanSweepCharge(state, boss, dt, events) {
  if (boss.state !== 'charge') {
    boss.state = 'charge';
    boss.stateTimer = 1.1;
    boss.chargeAngle = angleTo(boss.x, boss.y, state.player.x, state.player.y);
    events.push({ type: 'bossAlarm', boss });
  }
  boss.vx = Math.cos(boss.chargeAngle) * 330;
  boss.vy = Math.sin(boss.chargeAngle) * 330;
  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;
  if (boss.stateTimer <= 0) { boss.state = 'cruise'; boss.stateTimer = 2.4; }
}

export function bossLeviathanShardWall(state, boss, events) {
  const base = angleTo(boss.x, boss.y, state.player.x, state.player.y);
  for (let i = -3; i <= 3; i++) {
    events.push({ type: 'enemyShoot', enemy: boss, angle: base + i * 0.12, speed: 210, damage: 13, kind: 'shard' });
  }
}

export function bossPrismTyrantSpiral(state, boss, events) {
  boss.spiralAngle += 0.42;
  for (const offset of [0, Math.PI]) {
    events.push({ type: 'enemyShoot', enemy: boss, angle: boss.spiralAngle + offset, speed: 200, damage: 12, kind: 'shard' });
  }
}

export function bossPrismTyrantShieldPhase(state, boss, events) {
  boss.shielded = true;
  boss.shieldUntil = state.time + 2.4;
  events.push({ type: 'bossSummon', species: 'shieldbearer', count: 1, x: boss.x, y: boss.y });
}

export function bossMothKingTeleport(state, boss, events) {
  boss.x = 200 + state.rng.next() * 880;
  boss.y = 180 + state.rng.next() * 380;
  events.push({ type: 'bossTeleport', boss });
}

export function bossMothKingWebTraps(state, boss, events) {
  for (let i = 0; i < 3; i++) {
    events.push({ type: 'layWeb', x: boss.x + state.rng.range(-160, 160), y: boss.y + state.rng.range(-120, 120) });
  }
}

export function bossMatriarchMeteorMarkers(state, boss, events) {
  for (let i = 0; i < 4; i++) {
    events.push({
      type: 'meteorMarker',
      x: state.player.x + state.rng.range(-220, 220),
      y: state.player.y + state.rng.range(-160, 160),
    });
  }
}

export function bossMatriarchEliteEscorts(state, boss, events) {
  events.push({ type: 'bossSummon', species: 'elite', count: 2, x: boss.x, y: boss.y });
}

export function updateBoss(state, boss, dt, events) {
  boss.age += dt;
  boss.flash = Math.max(0, boss.flash - dt * 6);
  boss.phaseFlash = Math.max(0, boss.phaseFlash - dt * 2);
  if (boss.phase === 1 && boss.hp <= boss.maxHp / 2) {
    boss.phase = 2;
    boss.phaseFlash = 1;
    events.push({ type: 'bossPhaseTwo', boss });
  }
  if (boss.shieldUntil && state.time > boss.shieldUntil) boss.shielded = false;
  boss.stateTimer -= dt;
  boss.shootTimer -= dt;
  boss.summonTimer -= dt;
  const p = state.player;
  const drift = () => {
    const a = angleTo(boss.x, boss.y, p.x, p.y);
    boss.vx = Math.cos(a) * boss.speed;
    boss.vy = Math.sin(a) * boss.speed;
    boss.facing = a;
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;
  };
  switch (boss.species) {
    case 'shardmother':
      drift();
      if (boss.shootTimer <= 0) { boss.shootTimer = boss.phase === 2 ? 1.7 : 2.3; bossShardmotherRadialBurst(state, boss, events); }
      if (boss.summonTimer <= 0) { boss.summonTimer = 6; bossShardmotherSummonMites(state, boss, events); }
      break;
    case 'leviathan':
      if (boss.state === 'charge') bossLeviathanSweepCharge(state, boss, dt, events);
      else {
        drift();
        if (boss.stateTimer <= 0) bossLeviathanSweepCharge(state, boss, dt, events);
      }
      if (boss.shootTimer <= 0) { boss.shootTimer = 2.6; bossLeviathanShardWall(state, boss, events); }
      break;
    case 'tyrant':
      drift();
      if (boss.shootTimer <= 0) { boss.shootTimer = 0.28; bossPrismTyrantSpiral(state, boss, events); }
      if (boss.summonTimer <= 0) { boss.summonTimer = 9; bossPrismTyrantShieldPhase(state, boss, events); }
      break;
    case 'mothking':
      drift();
      if (boss.stateTimer <= 0) { boss.stateTimer = 3.2; bossMothKingTeleport(state, boss, events); bossMothKingWebTraps(state, boss, events); }
      if (boss.shootTimer <= 0) { boss.shootTimer = 1.5; events.push({ type: 'enemyShoot', enemy: boss, angle: angleTo(boss.x, boss.y, p.x, p.y), speed: 240, damage: 14, kind: 'glob' }); }
      break;
    case 'matriarch':
      drift();
      if (boss.shootTimer <= 0) { boss.shootTimer = boss.phase === 2 ? 2.2 : 3; bossMatriarchMeteorMarkers(state, boss, events); }
      if (boss.summonTimer <= 0) { boss.summonTimer = 10; bossMatriarchEliteEscorts(state, boss, events); }
      break;
    default:
      drift();
  }
  boss.x = Math.min(1200, Math.max(80, boss.x));
  boss.y = Math.min(650, Math.max(150, boss.y));
}
