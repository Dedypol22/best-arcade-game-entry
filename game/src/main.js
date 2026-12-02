// main.js — bootstrap: canvas, game loop, screen flow (title → play →
// draft → game over / victory), and the window.__game debug hook the
// automated play-test drives.

import { createGame, startRun, restartRun, updateGame, chooseUpgrade, tryDash, fireNovaBomb, forceGameOver, fireWeapon, enemiesRemaining, treesAliveCount } from './game.js';
import { makeInput, pollInput, wasPressed, consumeFrameInput, pointInRect } from './input.js';
import { render, TITLE_BUTTONS, GAMEOVER_RESTART_BUTTON, VICTORY_CONTINUE_BUTTON, draftCardRects } from './render.js';
import { applyShotState } from './shots.js';
import { makeAudio, initAudioOnGesture, toggleMute, updateMusic } from './audio.js';
import { spawnEnemy } from './enemies.js';
import { draftUpgradeChoices } from './weapons.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shotName = params.get('shot');

const state = createGame(seed);
state.audio = makeAudio();
state.frameInput = null;
const input = makeInput(canvas);
state.frameInput = input;

let selectedDifficulty = 'guardian';
const shotMode = shotName ? applyShotState(state, shotName) : false;

window.addEventListener('pointerdown', () => initAudioOnGesture(state.audio));
window.addEventListener('keydown', () => initAudioOnGesture(state.audio));

function handleTitleInput() {
  if (input.clicked) {
    if (pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.sprout)) selectedDifficulty = 'sprout';
    else if (pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.guardian)) selectedDifficulty = 'guardian';
    else if (pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.tempest)) selectedDifficulty = 'tempest';
    else if (pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.start)) {
      startRun(state, selectedDifficulty);
      state.audio = state.audio || makeAudio();
      return;
    }
    if (pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.sprout) ||
        pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.guardian) ||
        pointInRect(input.clicked.x, input.clicked.y, TITLE_BUTTONS.tempest)) {
      startRun(state, selectedDifficulty);
      return;
    }
  }
  if (wasPressed(input, 'enter')) startRun(state, selectedDifficulty);
}

function handleDraftInput() {
  if (wasPressed(input, '1')) chooseUpgrade(state, 0);
  else if (wasPressed(input, '2')) chooseUpgrade(state, 1);
  else if (wasPressed(input, '3')) chooseUpgrade(state, 2);
  else if (input.clicked) {
    const rects = state.draftRects.length ? state.draftRects : draftCardRects();
    for (let i = 0; i < rects.length; i++) {
      if (pointInRect(input.clicked.x, input.clicked.y, rects[i])) {
        chooseUpgrade(state, i);
        break;
      }
    }
  }
}

function handlePlayingInput() {
  if (wasPressed(input, 'p')) state.paused = !state.paused;
  if (wasPressed(input, 'm')) toggleMute(state.audio);
  if (wasPressed(input, 'r')) restartRun(state);
  if (state.paused) return;
  if (wasPressed(input, ' ') || wasPressed(input, 'shift')) tryDash(state);
  if (wasPressed(input, 'e') || wasPressed(input, 'rightclick')) fireNovaBomb(state, []);
}

function handleEndInput() {
  if (wasPressed(input, 'r') || wasPressed(input, 'enter')) restartRun(state);
  if (input.clicked) {
    if (state.mode === 'gameover' && pointInRect(input.clicked.x, input.clicked.y, GAMEOVER_RESTART_BUTTON)) restartRun(state);
    if (state.mode === 'victory' && pointInRect(input.clicked.x, input.clicked.y, VICTORY_CONTINUE_BUTTON)) {
      state.mode = 'playing';
      state.wave += 0;
      chooseUpgradeContinue();
    }
  }
  if (state.mode === 'victory' && wasPressed(input, 'enter')) chooseUpgradeContinue();
}

function chooseUpgradeContinue() {
  state.mode = 'draft';
  if (!state.draftChoices.length) state.draftChoices = draftUpgradeChoices(state.rng);
}

let lastTimestamp = performance.now();

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  pollInput(input);
  if (!shotMode) {
    if (state.mode === 'title') handleTitleInput();
    else if (state.mode === 'draft') handleDraftInput();
    else if (state.mode === 'playing') handlePlayingInput();
    else if (state.mode === 'gameover' || state.mode === 'victory') handleEndInput();
    if (wasPressed(input, 'm') && state.mode !== 'playing') toggleMute(state.audio);
  }
  if (!state.paused && !shotMode) updateGame(state, dt, input);
  if (shotMode) {
    state.frame += 1;
    state.time += dt * 0.001;
  }
  updateMusic(state.audio, dt, state.mode === 'playing');
  render(ctx, state);
  consumeFrameInput(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = {
  get state() { return state.mode; },
  get score() { return state.score; },
  get wave() { return state.wave; },
  get lives() { return state.player.lives; },
  get hp() { return state.player.hp; },
  get enemies() { return enemiesRemaining(state); },
  get enemyPositions() { return state.enemies.filter((e) => !e.dead).map((e) => ({ x: e.x, y: e.y, hp: e.hp, species: e.species })); },
  get kills() { return state.kills; },
  get combo() { return state.combo; },
  get riskRingPips() { return state.riskRingPips; },
  get ringIgnitions() { return state.riskRingIgnitions; },
  get grazeCount() { return state.grazeCount; },
  get player() { return { x: state.player.x, y: state.player.y }; },
  get shotsFired() { return state.shotsFired; },
  get treesAlive() { return treesAliveCount(state); },
  get frame() { return state.frame; },
  get weapon() { return state.player.weapon; },
  get novas() { return state.player.novas; },
  get invulnerable() { return state.time < state.player.invulnerableUntil; },
  start(difficulty = 'guardian') {
    startRun(state, difficulty);
    return state.mode;
  },
  fireOnce() {
    state.player.fireCooldown = 0;
    fireWeapon(state);
    return state.shotsFired;
  },
  dash() {
    return tryDash(state);
  },
  chooseUpgrade(i) {
    return chooseUpgrade(state, i);
  },
  forceGameOver() {
    forceGameOver(state);
    return state.mode;
  },
  restart() {
    restartRun(state);
    return state.mode;
  },
  spawnMiteAt(x, y) {
    const mite = spawnEnemy('mite', x, y, state.rng, state.difficulty);
    mite.hp = 1;
    mite.maxHp = 1;
    state.enemies.push(mite);
    return mite.id;
  },
  aimAt(x, y) {
    input.mouseX = x;
    input.mouseY = y;
    return true;
  },
  hurtPlayer(amount) {
    state.player.invulnerableUntil = 0;
    const before = state.player.lives;
    state.player.hp -= amount;
    if (state.player.hp <= 0) {
      state.player.lives -= 1;
      if (state.player.lives < 0) forceGameOver(state);
      else {
        state.player.hp = 100 + state.mods.maxHpBonus;
        state.player.x = 640;
        state.player.y = 430;
        state.player.invulnerableUntil = state.time + 2;
      }
    }
    return { livesBefore: before, lives: state.player.lives, hp: state.player.hp };
  },
  clearEnemies() {
    state.enemies = [];
    state.spawnQueue = [];
    state.boss = null;
    return true;
  },
  grazeOnce() {
    // Test hook: drop one enemy shard just inside the RISK RING so the
    // next update registers a real graze through the normal bullet path.
    const p = state.player;
    state.enemyBullets.push({
      x: p.x + 38, y: p.y, vx: 0, vy: 120, radius: 5, damage: 12,
      kind: 'shard', colour: '#ff5e7a', life: 0.4, fromPlayer: false,
      grazed: false, sourceSpecies: 'spitter', sourceName: 'Spitter Moth',
    });
    return state.riskRingPips;
  },
};
