// game.js — the state machine: combat, combo/risk scoring, lives and
// respawn, tree defence, wave flow, upgrade drafts, bosses, and
// win/lose with a named death cause for every death.

import {
  ARENA, BOSS_KILL_HITSTOP_SECONDS, CHAIN_KILL_SCORE, CHAIN_KILL_WINDOW, COLOURS, COMBO_MAX, COMBO_WINDOW_SECONDS,
  DASH_COOLDOWN_SECONDS, DASH_SECONDS, DASH_SPEED_MULTIPLIER, DIFFICULTIES, EXTRA_LIFE_EVERY,
  GEM_SCORE, GEM_STREAK_STEP, GRAZE_CHAIN_SCORE_STEP, GRAZE_CHAIN_STEP, GRAZE_CHAIN_SURGE_AT,
  GRAZE_CHAIN_WINDOW_SECONDS, GRAZE_DISTANCE, GRAZE_SCORE, MAX_WAVES_BEFORE_ENDLESS,
  NOVA_DAMAGE, NOVA_HITSTOP_SECONDS, NOVA_RADIUS, NO_HIT_WAVE_BONUS, PLAYER_BASE_HP, PLAYER_BASE_SPEED,
  PLAYER_RADIUS, PLAYER_START_LIVES, RESPAWN_INVULNERABLE_SECONDS, TREE_MAX_HP,
  TREE_PRESERVED_BONUS, TREE_SPOTS, BOSS_TIME_BONUS_PER_SECOND,
} from './config.js';
import { ENEMY_SPECIES, refreshShieldAuras, spawnEnemy, splitIntoMites, updateEnemy } from './enemies.js';
import {
  FIRE_FUNCTIONS, WEAPON_DROP_POOL, WEAPONS, applyUpgrade, draftUpgradeChoices,
  freshMods, orbitBladesTick,
} from './weapons.js';
import { buildSpawnQueue, gateForSpawn, gildedSurgeSpawn, spawnBoss, updateBoss, wavePatternFor } from './waves.js';
import {
  addDashTrailPoint, addScreenShake, burstGrazeChain, burstShards, burstSparks, makeParticleSystem,
  spawnDamageNumber, spawnHitstopRing, spawnNovaRing, spawnScorePopup, updateParticles,
} from './particles.js';
import * as sfx from './audio.js';
import { angleTo, clamp, distance, makeRng } from './random.js';

export function makeTrees() {
  return TREE_SPOTS.map((spot, i) => ({
    id: i, x: spot.x, y: spot.y, hp: TREE_MAX_HP, maxHp: TREE_MAX_HP,
    swayPhase: i * 1.7, flash: 0,
  }));
}

export function makePlayer() {
  return {
    x: 640, y: 430,
    vx: 0, vy: 0,
    radius: PLAYER_RADIUS,
    hp: PLAYER_BASE_HP,
    lives: PLAYER_START_LIVES,
    aimAngle: -Math.PI / 2,
    weapon: 'prismBolt',
    weaponTimer: 0,
    fireCooldown: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashChargesLeft: 1,
    invulnerableUntil: 0,
    novas: 1,
    orbitAngle: 0,
    orbitHitTimer: 0,
    muzzleFlash: 0,
    moving: false,
    dead: false,
  };
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    mode: 'title',
    time: 0,
    frame: 0,
    difficulty: DIFFICULTIES.guardian,
    player: makePlayer(),
    trees: makeTrees(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    gems: [],
    pickups: [],
    webs: [],
    meteors: [],
    spawnQueue: [],
    spawnTimer: 0,
    spawnIndex: 0,
    gateGlow: null,
    boss: null,
    wave: 0,
    waveName: '',
    waveBannerTimer: 0,
    score: 0,
    bestScore: 0,
    combo: 1,
    comboTimer: 0,
    bestCombo: 1,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    gemsCollected: 0,
    gemStreak: 0,
    grazeCount: 0,
    grazeChain: 0,
    grazeChainTimer: 0,
    bestGrazeChain: 0,
    gildedSurgeCount: 0,
    hitstopTimer: 0,
    chainKillCount: 0,
    lastKillAt: -10,
    hitThisWave: false,
    nextExtraLifeAt: EXTRA_LIFE_EVERY,
    draftChoices: [],
    draftRects: [],
    deathCause: '',
    killerSpecies: '',
    victoryShown: false,
    endless: false,
    paused: false,
    banner: '',
    bannerTimer: 0,
    bannerColour: '#ffffff',
    pickupBanner: '',
    pickupBannerTimer: 0,
    lowHpPulse: 0,
    frameInput: null,
    mods: freshMods(rng),
    fx: makeParticleSystem(),
    stars: makeStarfield(rng),
    spores: makeSpores(rng),
  };
}

export function makeStarfield(rng) {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({ x: rng.range(30, 1250), y: rng.range(100, 700), r: rng.range(0.6, 2.1), tw: rng.range(0, 6) });
  }
  return stars;
}

export function makeSpores(rng) {
  const spores = [];
  for (let i = 0; i < 26; i++) {
    spores.push({ x: rng.range(40, 1240), y: rng.range(110, 700), r: rng.range(1.5, 3.5), drift: rng.range(4, 14), phase: rng.range(0, 6) });
  }
  return spores;
}

export function startRun(state, difficultyId = 'guardian') {
  const fresh = createGame(state.seed);
  fresh.difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.guardian;
  fresh.bestScore = state.bestScore;
  Object.assign(state, fresh);
  state.mode = 'playing';
  startWave(state, 1);
  return state;
}

export function startWave(state, wave) {
  state.wave = wave;
  const pattern = wavePatternFor(wave);
  state.waveName = pattern.name;
  state.waveBannerTimer = 2.6;
  state.hitThisWave = false;
  state.spawnQueue = buildSpawnQueue(pattern, state.rng);
  state.spawnTimer = 0.8;
  state.spawnIndex = 0;
  state.boss = null;
  if (pattern.boss) {
    state.boss = spawnBoss(pattern.boss, state);
    state.enemies.push(state.boss);
    showBanner(state, state.boss.name, '#ff5e7a', 2.6);
  }
  for (const tree of state.trees) {
    if (tree.hp > 0) tree.hp = Math.min(tree.maxHp, tree.hp + state.mods.treeRegrowth);
  }
}

export function showBanner(state, text, colour = '#ffffff', seconds = 2) {
  state.banner = text;
  state.bannerColour = colour;
  state.bannerTimer = seconds;
}

export function addScore(state, base, x, y, label = '') {
  const gained = Math.round(base * state.combo * state.difficulty.score);
  state.score += gained;
  if (x !== undefined) {
    spawnScorePopup(state.fx, x, y, `+${gained}${state.combo > 1 ? ` x${state.combo}` : ''}${label ? ` ${label}` : ''}`, '#ffffff');
  }
  if (state.score >= state.nextExtraLifeAt) {
    state.nextExtraLifeAt += EXTRA_LIFE_EVERY;
    state.player.lives += 1;
    showBanner(state, 'EXTRA LIFE', '#ffd75e', 2);
    spawnScorePopup(state.fx, state.player.x, state.player.y - 40, 'EXTRA LIFE', '#ffd75e', true);
    sfx.sfxExtraLifeJingle(state.audio);
  }
  return gained;
}

export function registerGrazeChain(state) {
  const p = state.player;
  state.grazeChain += 1;
  state.grazeChainTimer = GRAZE_CHAIN_WINDOW_SECONDS;
  state.bestGrazeChain = Math.max(state.bestGrazeChain, state.grazeChain);
  state.grazeCount += 1;
  const base = GRAZE_SCORE + Math.min(60, (state.grazeChain - 1) * GRAZE_CHAIN_SCORE_STEP);
  addScore(state, base, p.x, p.y - 30, 'GRAZE');
  sfx.sfxGraze(state.audio);
  if (state.grazeChain % GRAZE_CHAIN_STEP === 0) {
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
    state.comboTimer = COMBO_WINDOW_SECONDS;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    spawnScorePopup(state.fx, p.x, p.y - 56, `GRAZE CHAIN x${state.grazeChain} — COMBO x${state.combo}`, COLOURS.grazeChain, true);
    burstGrazeChain(state.fx, p.x, p.y, state.rng);
  }
  if (state.grazeChain % GRAZE_CHAIN_SURGE_AT === 0) triggerGildedSurge(state);
}

export function triggerGildedSurge(state) {
  const elite = gildedSurgeSpawn(state);
  state.enemies.push(elite);
  state.gildedSurgeCount += 1;
  showBanner(state, 'GILDED ELITE — GRAZE SURGE!', COLOURS.gilded, 2);
  spawnScorePopup(state.fx, elite.x, elite.y - 40, 'GILDED!', COLOURS.gilded, true);
  burstShards(state.fx, elite.x, elite.y, COLOURS.gilded, 14, state.rng, 240);
  sfx.sfxBossAlarm(state.audio);
}

export function decayGrazeChain(state, dt) {
  if (state.grazeChain > 0) {
    state.grazeChainTimer -= dt;
    if (state.grazeChainTimer <= 0) state.grazeChain = 0;
  }
}

export function applyNovaHitstop(state, seconds) {
  state.hitstopTimer = Math.max(state.hitstopTimer, seconds);
  spawnHitstopRing(state.fx, state.player.x, state.player.y);
}

export function registerKillCombo(state, enemy) {
  state.kills += 1;
  const now = state.time;
  if (now - state.lastKillAt <= COMBO_WINDOW_SECONDS) {
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
  } else {
    state.combo = 1;
  }
  state.comboTimer = COMBO_WINDOW_SECONDS;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (now - state.lastKillAt <= CHAIN_KILL_WINDOW && state.lastKillAt > 0) {
    state.chainKillCount += 1;
    addScore(state, CHAIN_KILL_SCORE, enemy.x, enemy.y - 26, 'CHAIN');
  }
  state.lastKillAt = now;
}

export function killEnemy(state, enemy, events) {
  enemy.dead = true;
  registerKillCombo(state, enemy);
  addScore(state, enemy.score, enemy.x, enemy.y - 14);
  burstShards(state.fx, enemy.x, enemy.y, enemy.colour.body, enemy.isBoss ? 46 : 14, state.rng, enemy.isBoss ? 320 : 220);
  burstSparks(state.fx, enemy.x, enemy.y, '#ffffff', 6, state.rng);
  sfx.sfxEnemyShatter(state.audio);
  if (enemy.species === 'splitter') {
    for (const mite of splitIntoMites(state, enemy, state.rng, state.difficulty)) state.enemies.push(mite);
  }
  const dropChance = enemy.isBoss ? 1 : (ENEMY_SPECIES[enemy.species]?.dropsGem ?? 0.3);
  if (state.rng.chance(dropChance)) {
    state.gems.push({ x: enemy.x, y: enemy.y, vx: state.rng.range(-40, 40), vy: state.rng.range(-40, 40), value: GEM_SCORE, age: 0 });
  }
  if (enemy.species === 'elite' || enemy.isBoss) {
    const weaponId = state.rng.pick(WEAPON_DROP_POOL);
    state.pickups.push({ x: enemy.x, y: enemy.y, weapon: weaponId, age: 0, radius: 16 });
  }
  if (enemy.isBoss) {
    applyNovaHitstop(state, BOSS_KILL_HITSTOP_SECONDS);
    const seconds = Math.max(0, 60 - (state.time - enemy.bossStartedAt));
    addScore(state, Math.round(seconds * BOSS_TIME_BONUS_PER_SECOND), enemy.x, enemy.y - 44, 'SPEED');
    showBanner(state, `${enemy.name} SHATTERED`, '#ffd75e', 2.4);
    addScreenShake(state.fx, 10);
    sfx.sfxExplosion(state.audio);
    state.boss = null;
  }
  events.push({ type: 'enemyKilled', enemy });
}

export function damageEnemy(state, enemy, amount, angle, events, crit = false) {
  if (enemy.dead || enemy.burrowed) return;
  let dealt = amount;
  if (enemy.shielded) dealt = Math.max(1, Math.floor(amount / 2));
  if (enemy.species === 'bulwark' && angle !== undefined) {
    const facingDiff = Math.abs(((angle - enemy.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (facingDiff < 0.9) dealt = Math.max(1, Math.floor(amount / 2));
  }
  enemy.hp -= dealt;
  enemy.flash = 1;
  if (angle !== undefined) {
    enemy.knockX += Math.cos(angle) * 120;
    enemy.knockY += Math.sin(angle) * 120;
  }
  spawnDamageNumber(state.fx, enemy.x, enemy.y - enemy.radius - 6, dealt, crit);
  sfx.sfxHitTick(state.audio);
  if (enemy.hp <= 0) killEnemy(state, enemy, events);
}

export function hurtPlayer(state, amount, cause, speciesId, events) {
  const p = state.player;
  if (state.time < p.invulnerableUntil || p.dead || state.mode !== 'playing') return;
  p.hp -= amount;
  state.hitThisWave = true;
  state.combo = 1;
  state.comboTimer = 0;
  state.grazeChain = 0;
  state.grazeChainTimer = 0;
  p.invulnerableUntil = state.time + 0.7;
  addScreenShake(state.fx, 7);
  burstSparks(state.fx, p.x, p.y, '#ff4fd8', 10, state.rng);
  sfx.sfxPlayerHurt(state.audio);
  if (p.hp <= 0) loseLife(state, cause, speciesId, events);
}

export function loseLife(state, cause, speciesId, events) {
  const p = state.player;
  p.lives -= 1;
  state.deathCause = cause;
  state.killerSpecies = speciesId || '';
  burstShards(state.fx, p.x, p.y, '#ff4fd8', 30, state.rng, 300);
  sfx.sfxExplosion(state.audio);
  if (p.lives < 0) {
    gameOver(state, cause, speciesId);
    return;
  }
  p.hp = PLAYER_BASE_HP + state.mods.maxHpBonus;
  p.x = 640;
  p.y = 430;
  p.invulnerableUntil = state.time + RESPAWN_INVULNERABLE_SECONDS;
  p.weapon = 'prismBolt';
  p.weaponTimer = 0;
  spawnNovaRing(state.fx, p.x, p.y, '#ffd75e');
  showBanner(state, cause.toUpperCase(), '#ff5e7a', 1.8);
  events.push({ type: 'playerRespawned' });
}

export function gameOver(state, cause, speciesId = '') {
  state.mode = 'gameover';
  state.deathCause = cause;
  state.killerSpecies = speciesId;
  state.bestScore = Math.max(state.bestScore, state.score);
  sfx.sfxGameOver(state.audio);
}

export function forceGameOver(state) {
  state.player.lives = 0;
  gameOver(state, 'Shattered by a Dartwing dive', 'dartwing');
}

export function restartRun(state) {
  const best = state.bestScore;
  const difficultyId = state.difficulty.id;
  startRun(state, difficultyId);
  state.bestScore = best;
}

export function fireWeapon(state) {
  const p = state.player;
  const weapon = WEAPONS[p.weapon];
  const fireFn = FIRE_FUNCTIONS[p.weapon] || FIRE_FUNCTIONS.prismBolt;
  const bullets = fireFn(state, state.mods);
  for (const b of bullets) state.bullets.push(b);
  state.shotsFired += Math.max(1, bullets.length);
  p.muzzleFlash = 1;
  p.fireCooldown = 1 / (weapon.fireRate * state.mods.fireRateMultiplier);
  sfx.sfxShoot(state.audio);
}

export function tryDash(state) {
  const p = state.player;
  if (p.dashChargesLeft <= 0 || p.dashTimer > 0) return false;
  p.dashChargesLeft -= 1;
  p.dashTimer = DASH_SECONDS;
  p.dashCooldown = DASH_COOLDOWN_SECONDS;
  p.invulnerableUntil = Math.max(p.invulnerableUntil, state.time + DASH_SECONDS + 0.05);
  const input = state.frameInput;
  let dx = input ? input.moveX : 0;
  let dy = input ? input.moveY : 0;
  if (dx === 0 && dy === 0) {
    dx = Math.cos(p.aimAngle);
    dy = Math.sin(p.aimAngle);
  }
  p.dashDx = dx;
  p.dashDy = dy;
  sfx.sfxDashWhoosh(state.audio);
  return true;
}

export function fireNovaBomb(state, events) {
  const p = state.player;
  if (p.novas <= 0) return false;
  p.novas -= 1;
  spawnNovaRing(state.fx, p.x, p.y, '#ffffff');
  addScreenShake(state.fx, 12);
  sfx.sfxExplosion(state.audio);
  for (const enemy of state.enemies) {
    if (!enemy.dead && distance(p.x, p.y, enemy.x, enemy.y) < NOVA_RADIUS + enemy.radius) {
      damageEnemy(state, enemy, NOVA_DAMAGE, angleTo(p.x, p.y, enemy.x, enemy.y), events, true);
    }
  }
  state.enemyBullets = state.enemyBullets.filter((b) => distance(p.x, p.y, b.x, b.y) > NOVA_RADIUS);
  applyNovaHitstop(state, NOVA_HITSTOP_SECONDS);
  spawnScorePopup(state.fx, p.x, p.y - 58, 'STARFALL NOVA — HITSTOP', '#ffffff', true);
  showBanner(state, 'STARFALL NOVA', '#ffffff', 1.4);
  return true;
}

export function openUpgradeDraft(state) {
  state.draftChoices = draftUpgradeChoices(state.rng);
  state.mode = 'draft';
  sfx.sfxUpgradeFanfare(state.audio);
}

export function chooseUpgrade(state, index) {
  if (state.mode !== 'draft') return false;
  const upgrade = state.draftChoices[index];
  if (!upgrade) return false;
  applyUpgrade(state, upgrade);
  state.player.dashChargesLeft = Math.min(state.mods.dashCharges, state.player.dashChargesLeft + 1);
  spawnScorePopup(state.fx, state.player.x, state.player.y - 46, upgrade.name, '#ffd75e', true);
  sfx.sfxPickupArpeggio(state.audio);
  state.mode = 'playing';
  startWave(state, state.wave + 1);
  return true;
}

export function waveCleared(state) {
  return state.spawnQueue.length === 0 && state.enemies.every((e) => e.dead);
}

export function finishWave(state) {
  const treesAlive = state.trees.filter((t) => t.hp > 0).length;
  if (!state.hitThisWave) addScore(state, NO_HIT_WAVE_BONUS, 640, 240, 'NO-HIT');
  if (treesAlive > 0) addScore(state, TREE_PRESERVED_BONUS * treesAlive, 640, 280, 'ORCHARD');
  if (state.wave >= MAX_WAVES_BEFORE_ENDLESS && !state.victoryShown) {
    state.victoryShown = true;
    state.endless = true;
    state.mode = 'victory';
    state.bestScore = Math.max(state.bestScore, state.score);
    showBanner(state, 'ORCHARD SAVED', '#ffd75e', 4);
    return;
  }
  openUpgradeDraft(state);
}

export function handleEnemyEvents(state, events) {
  const p = state.player;
  for (const ev of events) {
    switch (ev.type) {
      case 'enemyShoot':
        state.enemyBullets.push({
          x: ev.enemy.x, y: ev.enemy.y,
          vx: Math.cos(ev.angle) * ev.speed,
          vy: Math.sin(ev.angle) * ev.speed,
          radius: ev.kind === 'glob' ? 7 : 5,
          damage: ev.damage,
          kind: ev.kind,
          colour: COLOURS.bulletEnemy,
          life: 4,
          fromPlayer: false,
          grazed: false,
          sourceSpecies: ev.enemy.species,
          sourceName: ev.enemy.name,
        });
        break;
      case 'kamikazeDetonate': {
        ev.enemy.dead = true;
        burstShards(state.fx, ev.enemy.x, ev.enemy.y, '#ff3b30', 22, state.rng, 300);
        spawnNovaRing(state.fx, ev.enemy.x, ev.enemy.y, '#ff3b30');
        sfx.sfxExplosion(state.audio);
        if (distance(p.x, p.y, ev.enemy.x, ev.enemy.y) < 90) {
          hurtPlayer(state, ev.enemy.damage, 'Caught in an Ember Kamikaze blast', 'kamikaze', events);
        }
        break;
      }
      case 'layWeb':
        state.webs.push({ x: ev.x, y: ev.y, radius: 52, life: 9 });
        break;
      case 'menderPulse':
        for (const ally of state.enemies) {
          if (ally !== ev.enemy && !ally.dead && distance(ev.enemy.x, ev.enemy.y, ally.x, ally.y) < ev.radius) {
            ally.hp = Math.min(ally.maxHp, ally.hp + ev.amount);
            burstSparks(state.fx, ally.x, ally.y, '#ff9de2', 3, state.rng);
          }
        }
        break;
      case 'bossSummon':
        for (let i = 0; i < ev.count; i++) {
          const a = (i / Math.max(1, ev.count)) * Math.PI * 2;
          state.enemies.push(spawnEnemy(ev.species, ev.x + Math.cos(a) * 80, ev.y + Math.sin(a) * 80, state.rng, state.difficulty));
        }
        break;
      case 'bossTeleport':
        burstShards(state.fx, ev.boss.x, ev.boss.y, ev.boss.colour.body, 18, state.rng, 260);
        break;
      case 'bossPhaseTwo':
        showBanner(state, `${ev.boss.name} ENRAGED`, '#ff3b30', 1.8);
        sfx.sfxBossAlarm(state.audio);
        break;
      case 'bossAlarm':
        sfx.sfxBossAlarm(state.audio);
        break;
      case 'meteorMarker':
        state.meteors.push({ x: clamp(ev.x, 60, 1220), y: clamp(ev.y, 130, 680), timer: 1.1, radius: 62 });
        break;
      case 'treeBitten':
        ev.tree.flash = 1;
        break;
      case 'treeFallen':
        burstShards(state.fx, ev.tree.x, ev.tree.y, COLOURS.treeFruit, 30, state.rng, 280);
        showBanner(state, 'A CRYSTAL TREE HAS FALLEN', '#ff5e7a', 2);
        sfx.sfxExplosion(state.audio);
        if (state.trees.every((t) => t.hp <= 0)) {
          gameOver(state, `The orchard fell on Wave ${state.wave}`, '');
        }
        break;
      case 'burrowerSurfaces':
        burstSparks(state.fx, ev.enemy.x, ev.enemy.y, '#b08968', 10, state.rng);
        break;
      case 'burrowerDives':
        burstSparks(state.fx, ev.enemy.x, ev.enemy.y, '#b08968', 8, state.rng);
        break;
      case 'orbitBladesHit':
        for (const blade of ev.blades) {
          for (const enemy of state.enemies) {
            if (!enemy.dead && distance(blade.x, blade.y, enemy.x, enemy.y) < blade.radius + enemy.radius) {
              damageEnemy(state, enemy, ev.damage, angleTo(state.player.x, state.player.y, enemy.x, enemy.y), events);
            }
          }
        }
        break;
      default:
        break;
    }
  }
}

export function updatePlayer(state, dt, input, events) {
  const p = state.player;
  p.aimAngle = angleTo(p.x, p.y, input.mouseX, input.mouseY);
  p.muzzleFlash = Math.max(0, p.muzzleFlash - dt * 14);
  p.fireCooldown -= dt;
  if (p.weaponTimer > 0) {
    p.weaponTimer -= dt;
    if (p.weaponTimer <= 0 && p.weapon !== 'prismBolt') {
      p.weapon = 'prismBolt';
      spawnScorePopup(state.fx, p.x, p.y - 34, 'PRISM BOLT', '#fff3b0');
    }
  }
  let speed = PLAYER_BASE_SPEED * state.mods.speedMultiplier;
  for (const web of state.webs) {
    if (distance(p.x, p.y, web.x, web.y) < web.radius) speed *= 0.45;
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.x += p.dashDx * speed * DASH_SPEED_MULTIPLIER * dt;
    p.y += p.dashDy * speed * DASH_SPEED_MULTIPLIER * dt;
    addDashTrailPoint(state.fx, p.x, p.y);
  } else {
    p.x += input.moveX * speed * dt;
    p.y += input.moveY * speed * dt;
  }
  p.moving = input.moveX !== 0 || input.moveY !== 0 || p.dashTimer > 0;
  p.x = clamp(p.x, ARENA.playLeft + p.radius, ARENA.playRight - p.radius);
  p.y = clamp(p.y, ARENA.playTop + p.radius, ARENA.playBottom - p.radius);
  p.dashCooldown -= dt;
  if (p.dashCooldown <= 0 && p.dashChargesLeft < state.mods.dashCharges) {
    p.dashChargesLeft = state.mods.dashCharges;
  }
  if (input.firing && p.fireCooldown <= 0) fireWeapon(state);
  orbitBladesTick(state, dt, events);
}

export function updateBullets(state, dt, events) {
  const p = state.player;
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const enemy of state.enemies) {
      if (enemy.dead || enemy.burrowed || b.hitIds.has(enemy.id)) continue;
      if (distance(b.x, b.y, enemy.x, enemy.y) < b.radius + enemy.radius) {
        b.hitIds.add(enemy.id);
        state.shotsHit += 1;
        if (b.chill) enemy.slowedUntil = state.time + 1.6;
        damageEnemy(state, enemy, b.damage, b.angle, events, b.crit);
        if (b.ricochet > 0 && !enemy.dead) {
          b.ricochet -= 1;
          let nearest = null;
          let nd = Infinity;
          for (const other of state.enemies) {
            if (other === enemy || other.dead || b.hitIds.has(other.id)) continue;
            const d = distance(b.x, b.y, other.x, other.y);
            if (d < nd) { nd = d; nearest = other; }
          }
          if (nearest) {
            const a = angleTo(b.x, b.y, nearest.x, nearest.y);
            const speed = Math.hypot(b.vx, b.vy);
            b.vx = Math.cos(a) * speed;
            b.vy = Math.sin(a) * speed;
            b.angle = a;
          } else b.life = 0;
        } else if (b.pierce > 0) {
          b.pierce -= 1;
        } else {
          b.life = 0;
        }
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => b.life > 0 && b.x > 20 && b.x < 1260 && b.y > 90 && b.y < 720);
  for (const b of state.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    const d = distance(b.x, b.y, p.x, p.y);
    if (!b.grazed && d < GRAZE_DISTANCE + p.radius && d > p.radius + b.radius && state.mode === 'playing') {
      b.grazed = true;
      registerGrazeChain(state);
    }
    if (d < p.radius + b.radius) {
      b.life = 0;
      const cause = b.sourceSpecies && ENEMY_SPECIES[b.sourceSpecies]
        ? ENEMY_SPECIES[b.sourceSpecies].deathCause
        : `Struck down by the ${b.sourceName || 'moths'}`;
      hurtPlayer(state, b.damage, cause, b.sourceSpecies || '', events);
    }
  }
  state.enemyBullets = state.enemyBullets.filter((b) => b.life > 0 && b.x > 20 && b.x < 1260 && b.y > 90 && b.y < 720);
}

export function updatePickupsAndGems(state, dt) {
  const p = state.player;
  for (const gem of state.gems) {
    gem.age += dt;
    const d = distance(gem.x, gem.y, p.x, p.y);
    if (d < state.mods.magnetRadius) {
      const a = angleTo(gem.x, gem.y, p.x, p.y);
      gem.vx += Math.cos(a) * 900 * dt;
      gem.vy += Math.sin(a) * 900 * dt;
    }
    gem.x += gem.vx * dt;
    gem.y += gem.vy * dt;
    gem.vx *= Math.pow(0.05, dt);
    gem.vy *= Math.pow(0.05, dt);
    if (d < p.radius + 12) {
      gem.collected = true;
      state.gemsCollected += 1;
      state.gemStreak += 1;
      const streakBonus = Math.floor(state.gemStreak / GEM_STREAK_STEP) * 10;
      addScore(state, Math.round((gem.value + streakBonus) * state.mods.gemValueMultiplier), p.x, p.y - 24, 'GEM');
      sfx.sfxGemChime(state.audio, state.gemStreak);
    }
  }
  state.gems = state.gems.filter((g) => !g.collected && g.age < 25);
  for (const pickup of state.pickups) {
    pickup.age += dt;
    if (distance(pickup.x, pickup.y, p.x, p.y) < p.radius + pickup.radius + 6) {
      pickup.collected = true;
      p.weapon = pickup.weapon;
      p.weaponTimer = WEAPONS[pickup.weapon].duration;
      state.pickupBanner = `${WEAPONS[pickup.weapon].name}!`;
      state.pickupBannerTimer = 1.6;
      spawnScorePopup(state.fx, p.x, p.y - 44, WEAPONS[pickup.weapon].name, WEAPONS[pickup.weapon].colour, true);
      sfx.sfxPickupArpeggio(state.audio);
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.collected && pk.age < 30);
}

export function updateSpawning(state, dt) {
  if (state.spawnQueue.length === 0) {
    state.gateGlow = null;
    return;
  }
  state.spawnTimer -= dt;
  const next = gateForSpawn(state, state.spawnIndex);
  state.gateGlow = next.gate;
  if (state.spawnTimer <= 0) {
    state.spawnTimer = Math.max(0.35, 1.1 - state.wave * 0.03);
    const species = state.spawnQueue.shift();
    const enemy = spawnEnemy(species, next.x, next.y, state.rng, state.difficulty);
    enemy.huntsPlayer = state.rng.chance(0.55);
    state.enemies.push(enemy);
    state.spawnIndex += 1;
    burstSparks(state.fx, next.x, next.y, ENEMY_SPECIES[species] ? '#ffffff' : '#ffd75e', 5, state.rng);
  }
}

export function updateMeteors(state, dt, events) {
  for (const meteor of state.meteors) {
    meteor.timer -= dt;
    if (meteor.timer <= 0 && !meteor.struck) {
      meteor.struck = true;
      burstShards(state.fx, meteor.x, meteor.y, '#ffd700', 20, state.rng, 300);
      spawnNovaRing(state.fx, meteor.x, meteor.y, '#ffd700');
      sfx.sfxExplosion(state.audio);
      if (distance(state.player.x, state.player.y, meteor.x, meteor.y) < meteor.radius) {
        hurtPlayer(state, 18, 'Felled by the Starfall Matriarch', 'matriarch', events);
      }
    }
  }
  state.meteors = state.meteors.filter((m) => !m.struck);
}

export function updateGame(state, dt, input) {
  state.frame += 1;
  if (state.mode !== 'playing') {
    updateParticles(state.fx, dt, state.rng);
    return;
  }
  const stepDt = state.hitstopTimer > 0 ? dt * 0.08 : dt;
  state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
  state.time += stepDt;
  state.frameInput = input;
  const events = [];
  decayGrazeChain(state, stepDt);
  state.waveBannerTimer = Math.max(0, state.waveBannerTimer - stepDt);
  state.bannerTimer = Math.max(0, state.bannerTimer - stepDt);
  state.pickupBannerTimer = Math.max(0, state.pickupBannerTimer - stepDt);
  if (state.combo > 1) {
    state.comboTimer -= stepDt / state.mods.comboDecayMultiplier;
    if (state.comboTimer <= 0) {
      state.combo = 1;
      state.gemStreak = 0;
    }
  }
  state.lowHpPulse += stepDt * 5;
  updateSpawning(state, stepDt);
  updatePlayer(state, stepDt, input, events);
  refreshShieldAuras(state);
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    if (enemy.isBoss) updateBoss(state, enemy, stepDt, events);
    else updateEnemy(state, enemy, stepDt, events);
    if (!enemy.burrowed && distance(enemy.x, enemy.y, state.player.x, state.player.y) < enemy.radius + state.player.radius) {
      const cause = enemy.isBoss
        ? 'Shattered by the ' + enemy.name.charAt(0) + enemy.name.slice(1).toLowerCase()
        : (ENEMY_SPECIES[enemy.species]?.deathCause || 'Overrun by the moths');
      hurtPlayer(state, enemy.damage, cause, enemy.species, events);
      enemy.knockX -= Math.cos(angleTo(state.player.x, state.player.y, enemy.x, enemy.y)) * -140;
    }
  }
  handleEnemyEvents(state, events);
  updateBullets(state, stepDt, events);
  handleEnemyEvents(state, events);
  updatePickupsAndGems(state, stepDt);
  updateMeteors(state, stepDt, events);
  handleEnemyEvents(state, events);
  for (const web of state.webs) web.life -= stepDt;
  state.webs = state.webs.filter((w) => w.life > 0);
  for (const tree of state.trees) tree.flash = Math.max(0, tree.flash - stepDt * 5);
  for (const spore of state.spores) {
    spore.x += Math.sin(state.time * 0.4 + spore.phase) * spore.drift * stepDt;
    spore.y += Math.cos(state.time * 0.3 + spore.phase) * spore.drift * 0.6 * stepDt;
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
  updateParticles(state.fx, dt, state.rng);
  if (state.mode === 'playing' && waveCleared(state)) finishWave(state);
}

export function enemiesRemaining(state) {
  return state.enemies.filter((e) => !e.dead).length + state.spawnQueue.length;
}

export function treesAliveCount(state) {
  return state.trees.filter((t) => t.hp > 0).length;
}

export function runStats(state) {
  const accuracy = state.shotsFired > 0 ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
  return {
    score: state.score,
    wave: state.wave,
    kills: state.kills,
    accuracy,
    bestCombo: state.bestCombo,
    treesSaved: treesAliveCount(state),
    gems: state.gemsCollected,
    grazes: state.grazeCount,
    chains: state.chainKillCount,
    bestGrazeChain: state.bestGrazeChain,
    grazeChain: state.grazeChain,
  };
}
