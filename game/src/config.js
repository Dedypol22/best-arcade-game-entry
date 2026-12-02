// config.js — every constant the orchard runs on: arena geometry, the
// neon palette per species, scoring values and difficulty multipliers.

export const ARENA = {
  width: 1280,
  height: 720,
  border: 26,
  playLeft: 40,
  playTop: 108,
  playRight: 1240,
  playBottom: 700,
};

export const TREE_SPOTS = [
  { x: 220, y: 300 },
  { x: 430, y: 470 },
  { x: 640, y: 280 },
  { x: 850, y: 470 },
  { x: 1060, y: 300 },
];

export const TREE_MAX_HP = 120;
export const PLAYER_RADIUS = 17;
export const PLAYER_BASE_SPEED = 285;
export const PLAYER_BASE_HP = 100;
export const PLAYER_START_LIVES = 3;
export const EXTRA_LIFE_EVERY = 25000;
export const COMBO_MAX = 12;
export const COMBO_WINDOW_SECONDS = 4;
export const GRAZE_DISTANCE = 34;
export const GRAZE_SCORE = 25;
// RISK RING: the one named risk system. A dashed ring around the Warden
// marks the graze zone; every graze lights one of its five segments.
// A full ring ignites: +2 combo steps and a bonus, then the ring resets.
// Taking a hit empties the ring — the reward is paid only for staying
// close to danger without being touched.
export const RISK_RING_SEGMENTS = 5;
export const RISK_RING_RADIUS = 51;
export const RISK_RING_IGNITION_BONUS = 150;
export const RISK_RING_COMBO_STEPS = 2;
export const CHAIN_KILL_WINDOW = 0.6;
export const CHAIN_KILL_SCORE = 50;
export const NO_HIT_WAVE_BONUS = 1000;
export const TREE_PRESERVED_BONUS = 400;
export const BOSS_TIME_BONUS_PER_SECOND = 20;
export const GEM_SCORE = 30;
export const GEM_STREAK_STEP = 5;
export const NOVA_RADIUS = 260;
export const NOVA_DAMAGE = 60;
export const DASH_SECONDS = 0.16;
export const DASH_SPEED_MULTIPLIER = 3.4;
export const DASH_COOLDOWN_SECONDS = 1.1;
export const RESPAWN_INVULNERABLE_SECONDS = 2;
export const MAX_WAVES_BEFORE_ENDLESS = 30;

export const DIFFICULTIES = {
  sprout: { id: 'sprout', label: 'SPROUT', enemyHp: 0.75, enemySpeed: 0.85, score: 0.8 },
  guardian: { id: 'guardian', label: 'GUARDIAN', enemyHp: 1, enemySpeed: 1, score: 1 },
  tempest: { id: 'tempest', label: 'TEMPEST', enemyHp: 1.35, enemySpeed: 1.15, score: 1.5 },
};

export const SPECIES_COLOURS = {
  mite: { body: '#a8ff5e', dark: '#3f7d12', glow: 'rgba(168,255,94,0.55)' },
  dartwing: { body: '#39e6ff', dark: '#0d6d8f', glow: 'rgba(57,230,255,0.55)' },
  bulwark: { body: '#ff9a3d', dark: '#8a4a08', glow: 'rgba(255,154,61,0.55)' },
  splitter: { body: '#c86bff', dark: '#5e2396', glow: 'rgba(200,107,255,0.55)' },
  spitter: { body: '#ff5e7a', dark: '#8f1d33', glow: 'rgba(255,94,122,0.55)' },
  orbiter: { body: '#ffe45e', dark: '#8f7a0d', glow: 'rgba(255,228,94,0.55)' },
  kamikaze: { body: '#ff3b30', dark: '#7d120d', glow: 'rgba(255,59,48,0.65)' },
  weaver: { body: '#7dffd4', dark: '#14685a', glow: 'rgba(125,255,212,0.5)' },
  shieldbearer: { body: '#5e8bff', dark: '#1c3a96', glow: 'rgba(94,139,255,0.55)' },
  mender: { body: '#ff9de2', dark: '#96306f', glow: 'rgba(255,157,226,0.55)' },
  burrower: { body: '#b08968', dark: '#4d3421', glow: 'rgba(176,137,104,0.5)' },
  elite: { body: '#ffd700', dark: '#8a6d00', glow: 'rgba(255,215,0,0.75)' },
};

export const COLOURS = {
  floorDeep: '#120a38',
  floorMid: '#1a1050',
  floorGrid: 'rgba(120,90,255,0.14)',
  border: '#ffd75e',
  borderGlow: 'rgba(255,215,94,0.35)',
  playerCloak: '#ff4fd8',
  playerHood: '#ffd75e',
  playerLantern: '#fff3b0',
  treeTrunk: '#5b3a8f',
  treeFruit: '#39e6ff',
  treeFruitDim: '#2a4d6e',
  treeFruitGold: '#ffd75e',
  scoreText: '#ffffff',
  scoreGlow: 'rgba(255,215,94,0.8)',
  livesText: '#ffd75e',
  waveText: '#39e6ff',
  comboText: '#ff4fd8',
  riskRing: '#7dffd4',
  riskRingLit: '#ffd75e',
  danger: '#ff3b30',
  gem: '#7dffd4',
  bulletPlayer: '#fff3b0',
  bulletEnemy: '#ff5e7a',
  bannerText: '#ffffff',
  cardFace: '#1d1250',
  cardEdge: '#ffd75e',
};
