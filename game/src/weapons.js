// weapons.js — the 9 prism weapons and the 12-upgrade draft pool.
// Timed weapon pickups drop from elites and bosses; upgrades are drafted
// 1-of-3 between waves and stack for the whole run.

export const WEAPONS = {
  prismBolt: {
    id: 'prismBolt', name: 'PRISM BOLT', damage: 1, fireRate: 7, bulletSpeed: 640,
    colour: '#fff3b0', duration: Infinity, blurb: 'The Warden lantern staple.',
  },
  twinPrism: {
    id: 'twinPrism', name: 'TWIN PRISM', damage: 1, fireRate: 7, bulletSpeed: 640,
    colour: '#ffd75e', duration: 20, blurb: 'Two parallel light shards.',
  },
  triFan: {
    id: 'triFan', name: 'TRI-FAN', damage: 1, fireRate: 6, bulletSpeed: 620,
    colour: '#ff4fd8', duration: 20, blurb: 'A three-way fan of shards.',
  },
  piercingLance: {
    id: 'piercingLance', name: 'PIERCING LANCE', damage: 3, fireRate: 3.2, bulletSpeed: 820,
    colour: '#39e6ff', duration: 20, blurb: 'Spears through whole lines.',
  },
  ricochetShard: {
    id: 'ricochetShard', name: 'RICOCHET SHARD', damage: 2, fireRate: 4.5, bulletSpeed: 600,
    colour: '#7dffd4', duration: 20, blurb: 'Bounces between two moths.',
  },
  orbitBlades: {
    id: 'orbitBlades', name: 'ORBIT BLADES', damage: 2, fireRate: 5, bulletSpeed: 0,
    colour: '#c86bff', duration: 20, blurb: 'Blades circle the Warden.',
  },
  frostPrism: {
    id: 'frostPrism', name: 'FROST PRISM', damage: 1, fireRate: 8, bulletSpeed: 660,
    colour: '#aee9ff', duration: 20, blurb: 'Chills moths to half speed.',
  },
  emberScatter: {
    id: 'emberScatter', name: 'EMBER SCATTER', damage: 1, fireRate: 3.4, bulletSpeed: 560,
    colour: '#ff9a3d', duration: 20, blurb: 'Five embers, close and loud.',
  },
  starfallNova: {
    id: 'starfallNova', name: 'STARFALL NOVA', damage: 60, fireRate: 0, bulletSpeed: 0,
    colour: '#ffffff', duration: 0, blurb: 'The bomb: one cleansing flash.',
  },
};

export const WEAPON_DROP_POOL = [
  'twinPrism', 'triFan', 'piercingLance', 'ricochetShard',
  'orbitBlades', 'frostPrism', 'emberScatter',
];

function makeBullet(x, y, angle, weapon, mods, extra = {}) {
  const crit = mods.rng.chance(mods.critChance);
  return {
    x, y,
    vx: Math.cos(angle) * weapon.bulletSpeed,
    vy: Math.sin(angle) * weapon.bulletSpeed,
    angle,
    radius: extra.radius || 5,
    damage: (weapon.damage + mods.damageBonus) * (crit ? 2 : 1),
    crit,
    pierce: extra.pierce || 0,
    ricochet: extra.ricochet || 0,
    chill: extra.chill || false,
    colour: weapon.colour,
    life: extra.life || 1.4,
    fromPlayer: true,
    hitIds: new Set(),
    grazed: false,
  };
}

function multishotAngles(baseAngle, mods) {
  const angles = [baseAngle];
  for (let i = 0; i < mods.multishot; i++) {
    angles.push(baseAngle + 0.09 * (i + 1));
    angles.push(baseAngle - 0.09 * (i + 1));
  }
  return angles;
}

export function firePrismBolt(state, mods) {
  const p = state.player;
  return multishotAngles(p.aimAngle, mods).map((a) => makeBullet(p.x, p.y, a, WEAPONS.prismBolt, mods));
}

export function fireTwinPrism(state, mods) {
  const p = state.player;
  const perp = p.aimAngle + Math.PI / 2;
  const bullets = [];
  for (const side of [-9, 9]) {
    const ox = p.x + Math.cos(perp) * side;
    const oy = p.y + Math.sin(perp) * side;
    for (const a of multishotAngles(p.aimAngle, mods)) bullets.push(makeBullet(ox, oy, a, WEAPONS.twinPrism, mods));
  }
  return bullets;
}

export function fireTriFan(state, mods) {
  const p = state.player;
  const bullets = [];
  for (const spread of [-0.16, 0, 0.16]) {
    for (const a of multishotAngles(p.aimAngle + spread, mods)) bullets.push(makeBullet(p.x, p.y, a, WEAPONS.triFan, mods));
  }
  return bullets;
}

export function firePiercingLance(state, mods) {
  const p = state.player;
  return multishotAngles(p.aimAngle, mods).map((a) => makeBullet(p.x, p.y, a, WEAPONS.piercingLance, mods, { pierce: 99, radius: 7 }));
}

export function fireRicochetShard(state, mods) {
  const p = state.player;
  return multishotAngles(p.aimAngle, mods).map((a) => makeBullet(p.x, p.y, a, WEAPONS.ricochetShard, mods, { ricochet: 2, radius: 6 }));
}

export function fireFrostPrism(state, mods) {
  const p = state.player;
  return multishotAngles(p.aimAngle, mods).map((a) => makeBullet(p.x, p.y, a, WEAPONS.frostPrism, mods, { chill: true }));
}

export function fireEmberScatter(state, mods) {
  const p = state.player;
  const bullets = [];
  for (const spread of [-0.3, -0.15, 0, 0.15, 0.3]) {
    bullets.push(makeBullet(p.x, p.y, p.aimAngle + spread + mods.rng.range(-0.03, 0.03), WEAPONS.emberScatter, mods, { life: 0.55 }));
  }
  return bullets;
}

export const FIRE_FUNCTIONS = {
  prismBolt: firePrismBolt,
  twinPrism: fireTwinPrism,
  triFan: fireTriFan,
  piercingLance: firePiercingLance,
  ricochetShard: fireRicochetShard,
  frostPrism: fireFrostPrism,
  emberScatter: fireEmberScatter,
  orbitBlades: () => [],
};

export function orbitBladesTick(state, dt, events) {
  const p = state.player;
  if (p.weapon !== 'orbitBlades') return;
  p.orbitAngle = (p.orbitAngle || 0) + dt * 4.2;
  p.orbitHitTimer = (p.orbitHitTimer || 0) - dt;
  if (p.orbitHitTimer > 0) return;
  p.orbitHitTimer = 0.22;
  const blades = [];
  for (let i = 0; i < 3; i++) {
    const a = p.orbitAngle + (i / 3) * Math.PI * 2;
    blades.push({ x: p.x + Math.cos(a) * 58, y: p.y + Math.sin(a) * 58, radius: 16 });
  }
  events.push({ type: 'orbitBladesHit', blades, damage: WEAPONS.orbitBlades.damage + state.mods.damageBonus });
}

export const UPGRADES = [
  { id: 'damage', name: 'BRIGHTER FLAME', icon: 'flame', effect: '+1 damage to every shard', apply: (m) => { m.damageBonus += 1; } },
  { id: 'fireRate', name: 'QUICK LANTERN', icon: 'bolt', effect: '+18% fire rate', apply: (m) => { m.fireRateMultiplier *= 1.18; } },
  { id: 'moveSpeed', name: 'SWIFT CLOAK', icon: 'wing', effect: '+12% move speed', apply: (m) => { m.speedMultiplier *= 1.12; } },
  { id: 'dashCharge', name: 'SECOND WIND', icon: 'dash', effect: '+1 dash charge', apply: (m) => { m.dashCharges += 1; } },
  { id: 'magnet', name: 'GEM MAGNET', icon: 'magnet', effect: '+60% gem magnet radius', apply: (m) => { m.magnetRadius *= 1.6; } },
  { id: 'maxHp', name: 'STURDY HEART', icon: 'heart', effect: '+25 max HP, heal 25', apply: (m, s) => { m.maxHpBonus += 25; s.player.hp += 25; } },
  { id: 'crit', name: 'KEEN PRISM', icon: 'eye', effect: '+10% critical chance (2x)', apply: (m) => { m.critChance += 0.1; } },
  { id: 'multishot', name: 'SPLIT LIGHT', icon: 'split', effect: '+1 shard per volley', apply: (m) => { m.multishot += 1; } },
  { id: 'nova', name: 'STARFALL CACHE', icon: 'star', effect: '+1 Nova bomb', apply: (m, s) => { s.player.novas += 1; } },
  { id: 'regrowth', name: 'ORCHARD BLOOM', icon: 'tree', effect: 'Trees regrow +18 HP each wave', apply: (m) => { m.treeRegrowth += 18; } },
  { id: 'comboSlow', name: 'LINGERING COMBO', icon: 'hourglass', effect: 'Combo decays 35% slower', apply: (m) => { m.comboDecayMultiplier *= 0.65; } },
  { id: 'gemValue', name: 'GILDED HARVEST', icon: 'gem', effect: 'Gems worth +50% score', apply: (m) => { m.gemValueMultiplier *= 1.5; } },
];

export function freshMods(rng) {
  return {
    rng,
    damageBonus: 0,
    fireRateMultiplier: 1,
    speedMultiplier: 1,
    dashCharges: 1,
    magnetRadius: 90,
    maxHpBonus: 0,
    critChance: 0.05,
    multishot: 0,
    treeRegrowth: 6,
    comboDecayMultiplier: 1,
    gemValueMultiplier: 1,
    taken: [],
  };
}

export function draftUpgradeChoices(rng) {
  return rng.shuffle(UPGRADES).slice(0, 3);
}

export function applyUpgrade(state, upgrade) {
  upgrade.apply(state.mods, state);
  state.mods.taken.push(upgrade.id);
}
