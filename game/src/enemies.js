// enemies.js — the 12 shard-moth species: data table plus one named
// behaviour function per species. Every species differs in shape, colour
// and size so a still frame tells them apart.

import { SPECIES_COLOURS } from './config.js';
import { angleTo, clamp, distance } from './random.js';

export const ENEMY_SPECIES = {
  mite: {
    id: 'mite', name: 'Sprout Mite', hp: 3, speed: 62, radius: 13, score: 50,
    damage: 8, treeBite: 4, behaviour: 'miteChase', dropsGem: 0.35,
    deathCause: 'Swarmed by a Sprout Mite',
  },
  dartwing: {
    id: 'dartwing', name: 'Dartwing', hp: 2, speed: 150, radius: 11, score: 80,
    damage: 10, treeBite: 3, behaviour: 'dartwingDive', dropsGem: 0.3,
    deathCause: 'Shattered by a Dartwing dive',
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark Beetle', hp: 26, speed: 34, radius: 24, score: 200,
    damage: 16, treeBite: 9, behaviour: 'bulwarkAdvance', dropsGem: 0.6,
    deathCause: 'Crushed by a Bulwark Beetle',
  },
  splitter: {
    id: 'splitter', name: 'Splitter Pod', hp: 8, speed: 55, radius: 17, score: 120,
    damage: 8, treeBite: 5, behaviour: 'splitterDrift', dropsGem: 0.4,
    deathCause: 'Buried under a Splitter Pod burst',
  },
  spitter: {
    id: 'spitter', name: 'Spitter Moth', hp: 6, speed: 70, radius: 14, score: 150,
    damage: 12, treeBite: 4, behaviour: 'spitterStrafe', dropsGem: 0.45,
    deathCause: 'Melted by a Spitter Moth glob',
  },
  orbiter: {
    id: 'orbiter', name: 'Orbiter Wasp', hp: 5, speed: 105, radius: 12, score: 160,
    damage: 11, treeBite: 3, behaviour: 'orbiterCircleDive', dropsGem: 0.4,
    deathCause: 'Stung by an Orbiter Wasp dive',
  },
  kamikaze: {
    id: 'kamikaze', name: 'Ember Kamikaze', hp: 3, speed: 128, radius: 12, score: 180,
    damage: 22, treeBite: 12, behaviour: 'kamikazeRush', dropsGem: 0.25,
    deathCause: 'Caught in an Ember Kamikaze blast',
  },
  weaver: {
    id: 'weaver', name: 'Weaver', hp: 7, speed: 58, radius: 14, score: 170,
    damage: 7, treeBite: 4, behaviour: 'weaverLayWeb', dropsGem: 0.4,
    deathCause: 'Tangeld in a Weaver web',
  },
  shieldbearer: {
    id: 'shieldbearer', name: 'Shieldbearer', hp: 16, speed: 46, radius: 17, score: 250,
    damage: 9, treeBite: 5, behaviour: 'shieldbearerGuard', dropsGem: 0.55,
    deathCause: 'Pinned by a Shieldbearer',
  },
  mender: {
    id: 'mender', name: 'Bloom Mender', hp: 9, speed: 66, radius: 14, score: 280,
    damage: 6, treeBite: 3, behaviour: 'menderHealAllies', dropsGem: 0.5,
    deathCause: 'Outlasted by a Bloom Mender',
  },
  burrower: {
    id: 'burrower', name: 'Burrower', hp: 10, speed: 78, radius: 15, score: 220,
    damage: 12, treeBite: 8, behaviour: 'burrowerAmbush', dropsGem: 0.45,
    deathCause: 'Ambushed by a Burrower',
  },
  elite: {
    id: 'elite', name: 'Gilded Elite', hp: 18, speed: 118, radius: 15, score: 500,
    damage: 14, treeBite: 6, behaviour: 'eliteHunt', dropsGem: 1,
    deathCause: 'Outflown by a Gilded Elite',
  },
};

export const SPECIES_IDS = Object.keys(ENEMY_SPECIES);

let nextEnemyId = 1;

export function spawnEnemy(speciesId, x, y, rng, difficulty) {
  const base = ENEMY_SPECIES[speciesId];
  const hp = Math.max(1, Math.round(base.hp * difficulty.enemyHp));
  return {
    id: nextEnemyId++,
    species: speciesId,
    name: base.name,
    x, y,
    vx: 0, vy: 0,
    hp,
    maxHp: hp,
    speed: base.speed * difficulty.enemySpeed * rng.range(0.9, 1.1),
    radius: base.radius,
    score: base.score,
    damage: base.damage,
    treeBite: base.treeBite,
    behaviour: base.behaviour,
    colour: SPECIES_COLOURS[speciesId],
    age: rng.range(0, 10),
    state: 'enter',
    stateTimer: rng.range(0.4, 1.2),
    targetTree: null,
    shootTimer: rng.range(1.2, 2.4),
    webTimer: rng.range(2, 3.5),
    healTimer: rng.range(1.5, 2.5),
    shielded: false,
    slowedUntil: 0,
    flash: 0,
    knockX: 0, knockY: 0,
    facing: 0,
    burrowed: false,
    biteTimer: 0,
    dead: false,
    isBoss: false,
  };
}

export function nearestLivingTree(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const tree of state.trees) {
    if (tree.hp <= 0) continue;
    const d = distance(x, y, tree.x, tree.y);
    if (d < bestDist) { bestDist = d; best = tree; }
  }
  return best;
}

function steerToward(enemy, tx, ty, speed, dt) {
  const a = angleTo(enemy.x, enemy.y, tx, ty);
  enemy.vx = Math.cos(a) * speed;
  enemy.vy = Math.sin(a) * speed;
  enemy.facing = a;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

function biteTreeIfClose(state, enemy, dt, events) {
  const tree = nearestLivingTree(state, enemy.x, enemy.y);
  if (!tree) return false;
  if (distance(enemy.x, enemy.y, tree.x, tree.y) < enemy.radius + 30) {
    enemy.biteTimer -= dt;
    if (enemy.biteTimer <= 0) {
      enemy.biteTimer = 0.7;
      tree.hp = Math.max(0, tree.hp - enemy.treeBite);
      events.push({ type: 'treeBitten', tree, enemy });
      if (tree.hp <= 0) events.push({ type: 'treeFallen', tree });
    }
    return true;
  }
  return false;
}

function chaseTarget(state, enemy, dt, events) {
  const p = state.player;
  const tree = nearestLivingTree(state, enemy.x, enemy.y);
  const dPlayer = distance(enemy.x, enemy.y, p.x, p.y);
  const dTree = tree ? distance(enemy.x, enemy.y, tree.x, tree.y) : Infinity;
  const huntsPlayer = enemy.huntsPlayer !== undefined ? enemy.huntsPlayer : dPlayer < dTree * 1.15;
  if (huntsPlayer) steerToward(enemy, p.x, p.y, enemy.speed, dt);
  else if (tree) steerToward(enemy, tree.x, tree.y, enemy.speed, dt);
  biteTreeIfClose(state, enemy, dt, events);
}

export function miteChase(state, enemy, dt, events) {
  const wobble = Math.sin(enemy.age * 6) * 14;
  const p = state.player;
  const a = angleTo(enemy.x, enemy.y, p.x, p.y) + wobble * 0.004;
  enemy.vx = Math.cos(a) * enemy.speed;
  enemy.vy = Math.sin(a) * enemy.speed;
  enemy.facing = a;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  biteTreeIfClose(state, enemy, dt, events);
}

export function dartwingDive(state, enemy, dt, events) {
  enemy.stateTimer -= dt;
  if (enemy.state === 'enter' || enemy.state === 'hover') {
    chaseTarget(state, enemy, dt * 0.6, events);
    if (enemy.stateTimer <= 0) {
      enemy.state = 'dive';
      enemy.stateTimer = 0.55;
      const p = state.player;
      enemy.diveAngle = angleTo(enemy.x, enemy.y, p.x, p.y);
    }
  } else if (enemy.state === 'dive') {
    enemy.vx = Math.cos(enemy.diveAngle) * enemy.speed * 2.5;
    enemy.vy = Math.sin(enemy.diveAngle) * enemy.speed * 2.5;
    enemy.facing = enemy.diveAngle;
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    if (enemy.stateTimer <= 0) { enemy.state = 'hover'; enemy.stateTimer = 0.9; }
  }
}

export function bulwarkAdvance(state, enemy, dt, events) {
  chaseTarget(state, enemy, dt, events);
}

export function splitterDrift(state, enemy, dt, events) {
  chaseTarget(state, enemy, dt, events);
}

export function spitterStrafe(state, enemy, dt, events) {
  const p = state.player;
  const d = distance(enemy.x, enemy.y, p.x, p.y);
  const a = angleTo(enemy.x, enemy.y, p.x, p.y);
  const strafe = Math.sin(enemy.age * 2.2) > 0 ? 1 : -1;
  if (d > 300) steerToward(enemy, p.x, p.y, enemy.speed, dt);
  else if (d < 210) steerToward(enemy, enemy.x - Math.cos(a) * 100, enemy.y - Math.sin(a) * 100, enemy.speed, dt);
  else {
    enemy.vx = Math.cos(a + Math.PI / 2) * enemy.speed * 0.7 * strafe;
    enemy.vy = Math.sin(a + Math.PI / 2) * enemy.speed * 0.7 * strafe;
    enemy.facing = a;
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
  }
  enemy.shootTimer -= dt;
  if (enemy.shootTimer <= 0) {
    enemy.shootTimer = 2.1;
    events.push({ type: 'enemyShoot', enemy, angle: a, speed: 230, damage: enemy.damage, kind: 'glob' });
  }
  biteTreeIfClose(state, enemy, dt, events);
}

export function orbiterCircleDive(state, enemy, dt, events) {
  const p = state.player;
  enemy.stateTimer -= dt;
  if (enemy.state !== 'dive') {
    const orbitAngle = enemy.age * 2.4 + enemy.id;
    const tx = p.x + Math.cos(orbitAngle) * 150;
    const ty = p.y + Math.sin(orbitAngle) * 110;
    steerToward(enemy, tx, ty, enemy.speed * 1.25, dt);
    if (enemy.stateTimer <= 0) {
      enemy.state = 'dive';
      enemy.stateTimer = 0.5;
      enemy.diveAngle = angleTo(enemy.x, enemy.y, p.x, p.y);
    }
  } else {
    enemy.vx = Math.cos(enemy.diveAngle) * enemy.speed * 2.3;
    enemy.vy = Math.sin(enemy.diveAngle) * enemy.speed * 2.3;
    enemy.facing = enemy.diveAngle;
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    if (enemy.stateTimer <= 0) { enemy.state = 'circle'; enemy.stateTimer = 2.2; }
  }
}

export function kamikazeRush(state, enemy, dt, events) {
  const p = state.player;
  const d = distance(enemy.x, enemy.y, p.x, p.y);
  enemy.blinkRate = d < 170 ? 14 : 5;
  steerToward(enemy, p.x, p.y, enemy.speed * (d < 170 ? 1.5 : 1), dt);
  if (d < 44) events.push({ type: 'kamikazeDetonate', enemy });
}

export function weaverLayWeb(state, enemy, dt, events) {
  chaseTarget(state, enemy, dt, events);
  enemy.webTimer -= dt;
  if (enemy.webTimer <= 0) {
    enemy.webTimer = 3.2;
    events.push({ type: 'layWeb', x: enemy.x, y: enemy.y });
  }
}

export function shieldbearerGuard(state, enemy, dt, events) {
  chaseTarget(state, enemy, dt * 0.8, events);
}

export function menderHealAllies(state, enemy, dt, events) {
  let wounded = null;
  let worst = 1;
  for (const ally of state.enemies) {
    if (ally === enemy || ally.dead) continue;
    const frac = ally.hp / ally.maxHp;
    if (frac < worst && distance(enemy.x, enemy.y, ally.x, ally.y) < 340) { worst = frac; wounded = ally; }
  }
  if (wounded) steerToward(enemy, wounded.x, wounded.y, enemy.speed, dt);
  else chaseTarget(state, enemy, dt * 0.7, events);
  enemy.healTimer -= dt;
  if (enemy.healTimer <= 0) {
    enemy.healTimer = 1.8;
    events.push({ type: 'menderPulse', enemy, radius: 130, amount: 3 });
  }
}

export function burrowerAmbush(state, enemy, dt, events) {
  enemy.stateTimer -= dt;
  if (enemy.state === 'burrowed') {
    enemy.burrowed = true;
    if (enemy.stateTimer <= 0) {
      const tree = nearestLivingTree(state, enemy.x, enemy.y);
      if (tree) {
        enemy.x = tree.x + Math.cos(enemy.id * 2.1) * 70;
        enemy.y = tree.y + Math.sin(enemy.id * 2.1) * 70;
      }
      enemy.burrowed = false;
      enemy.state = 'surfaced';
      enemy.stateTimer = 3.5;
      events.push({ type: 'burrowerSurfaces', enemy });
    }
    return;
  }
  chaseTarget(state, enemy, dt, events);
  if (enemy.stateTimer <= 0) {
    enemy.state = 'burrowed';
    enemy.stateTimer = 1.6;
    events.push({ type: 'burrowerDives', enemy });
  }
}

export function eliteHunt(state, enemy, dt, events) {
  const p = state.player;
  const weave = Math.sin(enemy.age * 5) * 0.5;
  const a = angleTo(enemy.x, enemy.y, p.x, p.y) + weave;
  enemy.vx = Math.cos(a) * enemy.speed;
  enemy.vy = Math.sin(a) * enemy.speed;
  enemy.facing = a;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  enemy.shootTimer -= dt;
  if (enemy.shootTimer <= 0) {
    enemy.shootTimer = 1.7;
    events.push({ type: 'enemyShoot', enemy, angle: angleTo(enemy.x, enemy.y, p.x, p.y), speed: 260, damage: enemy.damage, kind: 'shard' });
  }
  biteTreeIfClose(state, enemy, dt, events);
}

export const BEHAVIOURS = {
  miteChase,
  dartwingDive,
  bulwarkAdvance,
  splitterDrift,
  spitterStrafe,
  orbiterCircleDive,
  kamikazeRush,
  weaverLayWeb,
  shieldbearerGuard,
  menderHealAllies,
  burrowerAmbush,
  eliteHunt,
};

export function updateEnemy(state, enemy, dt, events) {
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt * 6);
  const slowFactor = state.time < enemy.slowedUntil ? 0.45 : 1;
  const behaviour = BEHAVIOURS[enemy.behaviour] || miteChase;
  behaviour(state, enemy, dt * slowFactor, events);
  enemy.x += enemy.knockX * dt;
  enemy.y += enemy.knockY * dt;
  enemy.knockX *= Math.pow(0.0015, dt);
  enemy.knockY *= Math.pow(0.0015, dt);
  enemy.x = clamp(enemy.x, 46, 1234);
  enemy.y = clamp(enemy.y, 114, 694);
}

export function refreshShieldAuras(state) {
  for (const e of state.enemies) e.shielded = false;
  for (const bearer of state.enemies) {
    if (bearer.species !== 'shieldbearer' || bearer.dead) continue;
    for (const ally of state.enemies) {
      if (ally !== bearer && !ally.dead && distance(bearer.x, ally.x, bearer.y, ally.y) < 120) ally.shielded = true;
    }
  }
}

export function splitIntoMites(state, enemy, rng, difficulty) {
  const mites = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + enemy.age;
    const mite = spawnEnemy('mite', enemy.x + Math.cos(a) * 22, enemy.y + Math.sin(a) * 22, rng, difficulty);
    mite.knockX = Math.cos(a) * 160;
    mite.knockY = Math.sin(a) * 160;
    mites.push(mite);
  }
  return mites;
}
