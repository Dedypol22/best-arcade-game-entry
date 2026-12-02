// render.js — everything the eye sees: the neon orchard arena with
// spawn-gate markers and nebula glow, crystal trees with orchard
// rings, Warden Lumen, one draw function per moth species and boss,
// the arcade HUD (score top, lives corner, wave corner, graze-chain
// meter), and the title, upgrade-draft, victory and game-over screens.

import { ARENA, COLOURS, COMBO_MAX, COMBO_WINDOW_SECONDS, DIFFICULTIES, GRAZE_CHAIN_STEP, GRAZE_CHAIN_WINDOW_SECONDS, PLAYER_BASE_HP } from './config.js';
import { SPAWN_GATES } from './waves.js';
import { WEAPONS } from './weapons.js';
import { enemiesRemaining, runStats, treesAliveCount } from './game.js';
import { drawParticles, drawPopups } from './particles.js';
import { formatScore } from './random.js';

export const TITLE_BUTTONS = {
  start: { x: 490, y: 556, w: 300, h: 62 },
  sprout: { x: 330, y: 478, w: 180, h: 48 },
  guardian: { x: 550, y: 478, w: 180, h: 48 },
  tempest: { x: 770, y: 478, w: 180, h: 48 },
};

export const GAMEOVER_RESTART_BUTTON = { x: 490, y: 596, w: 300, h: 58 };
export const VICTORY_CONTINUE_BUTTON = { x: 490, y: 596, w: 300, h: 58 };

export function draftCardRects() {
  return [0, 1, 2].map((i) => ({ x: 190 + i * 310, y: 250, w: 270, h: 330 }));
}

function neonText(ctx, text, x, y, size, colour, align = 'center', glow = null) {
  ctx.save();
  ctx.font = `bold ${size}px "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.shadowColor = glow || colour;
  ctx.shadowBlur = 12;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function plainText(ctx, text, x, y, size, colour, align = 'center', bold = false) {
  ctx.save();
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawNebulaGlow(ctx, state) {
  const spots = [
    { x: 260, y: 250, r: 320, colour: 'rgba(255,79,216,0.10)' },
    { x: 1020, y: 260, r: 340, colour: 'rgba(57,230,255,0.09)' },
    { x: 640, y: 560, r: 380, colour: 'rgba(94,80,255,0.11)' },
    { x: 1060, y: 580, r: 280, colour: 'rgba(255,215,94,0.08)' },
  ];
  for (const spot of spots) {
    const grad = ctx.createRadialGradient(spot.x, spot.y, 10, spot.x, spot.y, spot.r);
    grad.addColorStop(0, spot.colour);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(spot.x - spot.r, spot.y - spot.r, spot.r * 2, spot.r * 2);
  }
}

export function drawSpawnGateMarkers(ctx, state) {
  for (const gate of SPAWN_GATES) {
    const active = state.gateGlow && gate.x === state.gateGlow.x && gate.y === state.gateGlow.y;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4 + gate.x * 0.01);
    ctx.save();
    ctx.globalAlpha = active ? 0.95 : 0.35 + pulse * 0.2;
    ctx.strokeStyle = COLOURS.gilded;
    ctx.fillStyle = COLOURS.gilded;
    ctx.shadowColor = COLOURS.gilded;
    ctx.shadowBlur = active ? 22 : 8;
    ctx.lineWidth = active ? 3 : 2;
    const r = active ? 16 : 10 + pulse * 2;
    ctx.beginPath();
    ctx.moveTo(gate.x, gate.y - r);
    ctx.lineTo(gate.x + r * 0.7, gate.y);
    ctx.lineTo(gate.x, gate.y + r);
    ctx.lineTo(gate.x - r * 0.7, gate.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawOrchardRings(ctx, state) {
  for (const tree of state.trees) {
    if (tree.hp <= 0) continue;
    ctx.save();
    ctx.translate(tree.x, tree.y + 30);
    ctx.strokeStyle = COLOURS.grazeChain;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLOURS.grazeChain;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + state.time * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 50, Math.sin(a) * 17);
      ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 22);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawGrazeChainMeter(ctx, state) {
  if (!state.grazeChain || state.grazeChain <= 0) return;
  const x = 268;
  const y = 30;
  ctx.save();
  ctx.font = 'bold 15px "Segoe UI", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.grazeChain;
  ctx.shadowColor = COLOURS.grazeChain;
  ctx.shadowBlur = 10;
  ctx.fillText(`GRAZE CHAIN x${state.grazeChain}`, x, y);
  ctx.shadowBlur = 0;
  const rem = state.grazeChain % GRAZE_CHAIN_STEP;
  const filled = rem === 0 ? GRAZE_CHAIN_STEP : rem;
  for (let i = 0; i < GRAZE_CHAIN_STEP; i++) {
    ctx.fillStyle = i < filled ? COLOURS.grazeChain : 'rgba(125,255,212,0.22)';
    ctx.beginPath();
    ctx.arc(x + 8 + i * 24, y + 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(125,255,212,0.25)';
  ctx.fillRect(x, y + 28, 170, 5);
  ctx.fillStyle = COLOURS.grazeChain;
  ctx.fillRect(x, y + 28, 170 * Math.max(0, state.grazeChainTimer / GRAZE_CHAIN_WINDOW_SECONDS), 5);
  ctx.restore();
}

export function drawArena(ctx, state) {
  const grad = ctx.createRadialGradient(640, 400, 80, 640, 400, 760);
  grad.addColorStop(0, COLOURS.floorMid);
  grad.addColorStop(1, COLOURS.floorDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  drawNebulaGlow(ctx, state);
  ctx.save();
  ctx.strokeStyle = COLOURS.floorGrid;
  ctx.lineWidth = 1;
  for (let x = 80; x < ARENA.width; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 100); ctx.lineTo(x, 712); ctx.stroke();
  }
  for (let y = 140; y < ARENA.height; y += 80) {
    ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(1252, y); ctx.stroke();
  }
  ctx.restore();
  for (const star of state.stars) {
    const tw = 0.5 + 0.5 * Math.sin(state.time * 2 + star.tw);
    ctx.save();
    ctx.globalAlpha = 0.35 + tw * 0.5;
    ctx.fillStyle = '#cfd6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const spore of state.spores) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#7dffd4';
    ctx.shadowColor = '#7dffd4';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, spore.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = COLOURS.border;
  ctx.lineWidth = 4;
  ctx.shadowColor = COLOURS.borderGlow;
  ctx.shadowBlur = 18;
  ctx.strokeRect(ARENA.border, 96, ARENA.width - ARENA.border * 2, ARENA.height - 96 - 14);
  ctx.restore();
  drawSpawnGateMarkers(ctx, state);
  if (state.gateGlow && state.mode === 'playing') {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(state.time * 10);
    ctx.fillStyle = '#ffd75e';
    ctx.shadowColor = '#ffd75e';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(state.gateGlow.x, state.gateGlow.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const web of state.webs) drawWeb(ctx, web);
  for (const meteor of state.meteors) drawMeteorMarker(ctx, meteor, state);
}

export function drawWeb(ctx, web) {
  ctx.save();
  ctx.strokeStyle = 'rgba(125,255,212,0.75)';
  ctx.lineWidth = 2;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.arc(web.x, web.y, (web.radius / 3) * ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(web.x, web.y);
    ctx.lineTo(web.x + Math.cos(a) * web.radius, web.y + Math.sin(a) * web.radius);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMeteorMarker(ctx, meteor, state) {
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 16);
  ctx.strokeStyle = '#ffd700';
  ctx.fillStyle = `rgba(255,215,0,${0.12 + pulse * 0.15})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(meteor.x, meteor.y, meteor.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(meteor.x - 14, meteor.y);
  ctx.lineTo(meteor.x + 14, meteor.y);
  ctx.moveTo(meteor.x, meteor.y - 14);
  ctx.lineTo(meteor.x, meteor.y + 14);
  ctx.stroke();
  ctx.restore();
}

export function drawCrystalTree(ctx, tree, state) {
  const frac = tree.hp / tree.maxHp;
  const sway = Math.sin(state.time * 1.4 + tree.swayPhase) * 3;
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 44, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  if (tree.hp <= 0) {
    ctx.fillStyle = '#3a2a5e';
    ctx.beginPath();
    ctx.moveTo(-16, 34); ctx.lineTo(-6, -6); ctx.lineTo(4, 10); ctx.lineTo(12, -14); ctx.lineTo(18, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = COLOURS.treeTrunk;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.quadraticCurveTo(sway, 6, sway * 1.4, -18);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sway * 0.6, 2);
  ctx.lineTo(-26 + sway, -20);
  ctx.moveTo(sway * 0.8, -6);
  ctx.lineTo(26 + sway, -26);
  ctx.stroke();
  const fruitColour = tree.flash > 0 ? '#ffffff' : (frac > 0.45 ? COLOURS.treeFruit : COLOURS.treeFruitDim);
  const fruits = [
    { x: sway * 1.4, y: -34, r: 17 },
    { x: -28 + sway, y: -26, r: 13 },
    { x: 28 + sway, y: -32, r: 14 },
    { x: -8 + sway, y: -52, r: 11 },
    { x: 14 + sway, y: -54, r: 10 },
  ];
  const litCount = Math.max(1, Math.round(fruits.length * frac));
  fruits.forEach((fruit, i) => {
    const lit = i < litCount;
    ctx.save();
    ctx.fillStyle = lit ? fruitColour : '#26355e';
    if (lit) {
      ctx.shadowColor = fruitColour;
      ctx.shadowBlur = 20;
    }
    ctx.beginPath();
    ctx.moveTo(fruit.x, fruit.y - fruit.r);
    ctx.lineTo(fruit.x + fruit.r * 0.7, fruit.y);
    ctx.lineTo(fruit.x, fruit.y + fruit.r);
    ctx.lineTo(fruit.x - fruit.r * 0.7, fruit.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,32,0.8)';
  ctx.fillRect(tree.x - 30, tree.y + 42, 60, 7);
  ctx.fillStyle = frac > 0.35 ? '#7dffd4' : '#ff5e7a';
  ctx.fillRect(tree.x - 30, tree.y + 42, 60 * frac, 7);
  ctx.restore();
}

export function drawWardenLumen(ctx, state) {
  const p = state.player;
  if (state.mode === 'gameover') return;
  const blink = state.time < p.invulnerableUntil && Math.floor(state.time * 12) % 2 === 0 && p.dashTimer <= 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.45;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 70);
  glow.addColorStop(0, 'rgba(255,243,176,0.5)');
  glow.addColorStop(1, 'rgba(255,243,176,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(-15, 20);
  ctx.quadraticCurveTo(-18, -6, -8, -14);
  ctx.lineTo(8, -14);
  ctx.quadraticCurveTo(18, -6, 15, 20);
  ctx.quadraticCurveTo(0, 14, -15, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLOURS.playerHood;
  ctx.beginPath();
  ctx.arc(0, -14, 11, Math.PI, 0);
  ctx.quadraticCurveTo(12, -4, 7, -2);
  ctx.lineTo(-7, -2);
  ctx.quadraticCurveTo(-12, -4, -11, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1050';
  ctx.beginPath();
  ctx.arc(0, -9, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2.4, -10, 1.4, 0, Math.PI * 2);
  ctx.arc(2.4, -10, 1.4, 0, Math.PI * 2);
  ctx.fill();
  const lx = Math.cos(p.aimAngle) * 24;
  const ly = Math.sin(p.aimAngle) * 24 - 2;
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.save();
  ctx.fillStyle = COLOURS.playerLantern;
  ctx.shadowColor = '#fff3b0';
  ctx.shadowBlur = 22 + p.muzzleFlash * 26;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 9);
  ctx.lineTo(lx + 6, ly);
  ctx.lineTo(lx, ly + 9);
  ctx.lineTo(lx - 6, ly);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (p.muzzleFlash > 0.3) {
    ctx.save();
    ctx.globalAlpha = p.muzzleFlash;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx + Math.cos(p.aimAngle) * 8, ly + Math.sin(p.aimAngle) * 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (p.weapon === 'orbitBlades') {
    for (let i = 0; i < 3; i++) {
      const a = (p.orbitAngle || 0) + (i / 3) * Math.PI * 2;
      const bx = Math.cos(a) * 58;
      const by = Math.sin(a) * 58;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#c86bff';
      ctx.shadowColor = '#c86bff';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(0, -19); ctx.lineTo(6, 7); ctx.lineTo(0, 14); ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  drawAimReticle(ctx, state);
}

export function drawAimReticle(ctx, state) {
  const input = state.frameInput;
  if (!input || state.mode !== 'playing') return;
  const p = state.player;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,176,0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#fff3b0';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(input.mouseX, input.mouseY, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(input.mouseX - 16, input.mouseY); ctx.lineTo(input.mouseX - 6, input.mouseY);
  ctx.moveTo(input.mouseX + 6, input.mouseY); ctx.lineTo(input.mouseX + 16, input.mouseY);
  ctx.moveTo(input.mouseX, input.mouseY - 16); ctx.lineTo(input.mouseX, input.mouseY - 6);
  ctx.moveTo(input.mouseX, input.mouseY + 6); ctx.lineTo(input.mouseX, input.mouseY + 16);
  ctx.stroke();
  ctx.restore();
}

function enemyBase(ctx, enemy, drawBody) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.burrowed) ctx.globalAlpha = 0.25;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, enemy.radius * 0.9, enemy.radius, enemy.radius * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  drawBody(ctx, enemy);
  if (enemy.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, enemy.flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (enemy.shielded) {
    ctx.strokeStyle = 'rgba(94,139,255,0.9)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#5e8bff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  if (!enemy.isBoss && enemy.hp < enemy.maxHp) {
    const w = enemy.radius * 2;
    ctx.save();
    ctx.fillStyle = 'rgba(10,6,32,0.8)';
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w, 5);
    ctx.fillStyle = '#ff5e7a';
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w * Math.max(0, enemy.hp / enemy.maxHp), 5);
    ctx.restore();
  }
}

function mothWings(ctx, enemy, span, colour) {
  const flap = Math.sin(enemy.age * 18) * 0.35;
  ctx.fillStyle = colour;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap));
    ctx.beginPath();
    ctx.ellipse(side * span * 0.55, -2, span * 0.55, span * 0.3, side * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSproutMite(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    mothWings(c, e, 16, e.colour.dark);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 10;
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#12330a';
    c.beginPath();
    c.arc(-4, -2, 2.2, 0, Math.PI * 2);
    c.arc(4, -2, 2.2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -10); c.quadraticCurveTo(3, -18, 7, -19);
    c.stroke();
    c.fillStyle = '#a8ff5e';
    c.beginPath();
    c.ellipse(8, -19, 4, 2.4, 0.5, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawDartwing(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    c.rotate(e.facing);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.moveTo(16, 0);
    c.lineTo(-6, -6);
    c.lineTo(-14, -13);
    c.lineTo(-10, 0);
    c.lineTo(-14, 13);
    c.lineTo(-6, 6);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(16, 0); c.lineTo(6, -2.4); c.lineTo(6, 2.4);
    c.closePath();
    c.fill();
    c.fillStyle = e.colour.dark;
    c.beginPath();
    c.arc(4, 0, 2.4, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawBulwarkBeetle(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    c.rotate(e.facing);
    c.fillStyle = e.colour.dark;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(-8 + i * 9, side * 22, 7, 3.4, side * 0.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.ellipse(0, 0, 23, 19, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-20, 0); c.lineTo(20, 0);
    c.stroke();
    c.fillStyle = '#ffe9a8';
    c.beginPath();
    c.moveTo(23, -13);
    c.lineTo(33, 0);
    c.lineTo(23, 13);
    c.lineTo(17, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#3a1c00';
    c.beginPath();
    c.arc(14, -6, 2.6, 0, Math.PI * 2);
    c.arc(14, 6, 2.6, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawSplitterPod(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    const pulse = 1 + Math.sin(e.age * 5) * 0.08;
    c.scale(pulse, pulse);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 14;
    c.beginPath();
    c.arc(0, 0, 16, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-16, 0); c.quadraticCurveTo(0, 6, 16, 0);
    c.moveTo(0, -16); c.quadraticCurveTo(6, 0, 0, 16);
    c.stroke();
    c.fillStyle = '#a8ff5e';
    for (const [x, y] of [[-7, -6], [7, -4], [0, 8]]) {
      c.beginPath();
      c.arc(x, y, 3.4, 0, Math.PI * 2);
      c.fill();
    }
  });
}

export function drawSpitterMoth(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    mothWings(c, e, 20, e.colour.dark);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.rotate(e.facing);
    c.fillStyle = '#ffd0da';
    c.beginPath();
    c.moveTo(10, -4); c.lineTo(22, 0); c.lineTo(10, 4);
    c.closePath();
    c.fill();
    c.fillStyle = '#5e0d1d';
    c.beginPath();
    c.arc(6, -3, 2.2, 0, Math.PI * 2);
    c.arc(6, 3, 2.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#a8ff5e';
    c.beginPath();
    c.arc(14, 0, 3 + Math.sin(e.age * 6) * 0.8, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawOrbiterWasp(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    c.rotate(e.facing);
    c.fillStyle = e.colour.dark;
    c.beginPath();
    c.ellipse(-2, -12, 11, 5, -0.5, 0, Math.PI * 2);
    c.ellipse(-2, 12, 11, 5, 0.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-4, -7); c.lineTo(-4, 7);
    c.moveTo(3, -7.5); c.lineTo(3, 7.5);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-14, 0); c.lineTo(-24, -2); c.lineTo(-24, 2);
    c.closePath();
    c.fill();
    c.fillStyle = '#3a2f00';
    c.beginPath();
    c.arc(10, 0, 2.4, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawEmberKamikaze(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    const blink = Math.floor(e.age * (e.blinkRate || 5)) % 2 === 0;
    c.fillStyle = blink ? '#ffffff' : e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 16;
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.age * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
      c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      c.stroke();
    }
    c.fillStyle = '#ffd75e';
    c.beginPath();
    c.arc(0, 0, 5, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawWeaver(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const a = side * (0.5 + i * 0.42);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a + e.facing) * 20, Math.sin(a + e.facing) * 20);
        c.stroke();
      }
    }
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#0a3d33';
    c.beginPath();
    c.arc(-4, -2, 2, 0, Math.PI * 2);
    c.arc(4, -2, 2, 0, Math.PI * 2);
    c.arc(0, 3, 2, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawShieldbearer(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    mothWings(c, e, 18, e.colour.dark);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 12;
    c.beginPath();
    c.arc(0, 0, 13, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.rotate(e.facing);
    c.fillStyle = '#bcd2ff';
    c.strokeStyle = e.colour.dark;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(16, -15);
    c.quadraticCurveTo(26, 0, 16, 15);
    c.lineTo(10, 10);
    c.lineTo(10, -10);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#0d1d4d';
    c.beginPath();
    c.arc(4, -3, 2.2, 0, Math.PI * 2);
    c.arc(4, 3, 2.2, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawBloomMender(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    mothWings(c, e, 19, '#ffffff');
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 14;
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.fillRect(-2, -8, 4, 16);
    c.fillRect(-8, -2, 16, 4);
    c.fillStyle = '#96306f';
    c.beginPath();
    c.arc(-4, -4, 1.8, 0, Math.PI * 2);
    c.arc(4, -4, 1.8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,157,226,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 20 + Math.sin(e.age * 4) * 3, 0, Math.PI * 2);
    c.stroke();
  });
}

export function drawBurrower(ctx, enemy) {
  enemyBase(ctx, enemy, (c, e) => {
    c.fillStyle = e.colour.dark;
    c.beginPath();
    c.ellipse(0, 8, 18, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 10;
    c.beginPath();
    c.arc(0, 0, 13, Math.PI, 0);
    c.quadraticCurveTo(13, 8, 0, 8);
    c.quadraticCurveTo(-13, 8, -13, 0);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-6, 6); c.lineTo(-3, 12); c.lineTo(0, 6);
    c.moveTo(2, 6); c.lineTo(5, 12); c.lineTo(8, 6);
    c.fill();
    c.fillStyle = '#2a1a0d';
    c.beginPath();
    c.arc(-4, -3, 2, 0, Math.PI * 2);
    c.arc(4, -3, 2, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawGildedElite(ctx, enemy) {
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(enemy.age * 6);
  ctx.translate(enemy.x, enemy.y);
  ctx.strokeStyle = COLOURS.gilded;
  ctx.globalAlpha = 0.65 + pulse * 0.35;
  ctx.lineWidth = 3;
  ctx.shadowColor = COLOURS.gilded;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius + 10 + pulse * 3, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + enemy.age * 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (enemy.radius + 7), Math.sin(a) * (enemy.radius + 7));
    ctx.lineTo(Math.cos(a) * (enemy.radius + 16), Math.sin(a) * (enemy.radius + 16));
    ctx.stroke();
  }
  ctx.restore();
  plainText(ctx, 'GILDED', enemy.x, enemy.y - enemy.radius - 20, 13, COLOURS.gilded, 'center', true);
  enemyBase(ctx, enemy, (c, e) => {
    mothWings(c, e, 24, '#fff3b0');
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 20;
    c.beginPath();
    c.moveTo(0, -16);
    c.lineTo(11, 0);
    c.lineTo(0, 16);
    c.lineTo(-11, 0);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -9); c.lineTo(5, 0); c.lineTo(0, 9); c.lineTo(-5, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#8a6d00';
    c.beginPath();
    c.moveTo(-6, -14); c.lineTo(-3, -22); c.lineTo(0, -15); c.lineTo(3, -22); c.lineTo(6, -14);
    c.closePath();
    c.fill();
  });
}

export function drawShardmother(ctx, boss) {
  enemyBase(ctx, boss, (c, e) => {
    c.scale(1.4, 1.4);
    const flap = Math.sin(e.age * 6) * 0.2;
    c.fillStyle = e.colour.dark;
    for (const side of [-1, 1]) {
      c.save();
      c.rotate(side * (0.35 + flap));
      c.beginPath();
      c.ellipse(side * 46, -6, 40, 18, side * 0.3, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 26;
    c.beginPath();
    c.ellipse(0, 0, 34, 42, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffd0da';
    c.beginPath();
    c.ellipse(0, 14, 20, 24, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#a8ff5e';
    for (const [x, y] of [[-12, 8], [10, 18], [-4, 26], [12, 2]]) {
      c.beginPath();
      c.arc(x, y, 5, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#5e0d1d';
    c.beginPath();
    c.arc(-11, -22, 4.4, 0, Math.PI * 2);
    c.arc(11, -22, 4.4, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#5e0d1d';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, -10, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.fillStyle = '#ffd75e';
    c.beginPath();
    c.moveTo(-14, -38); c.lineTo(-8, -52); c.lineTo(-2, -40); c.lineTo(4, -54); c.lineTo(10, -40); c.lineTo(16, -50); c.lineTo(16, -36);
    c.closePath();
    c.fill();
  });
}

export function drawGlassLeviathan(ctx, boss) {
  enemyBase(ctx, boss, (c, e) => {
    c.rotate(e.facing);
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 26;
    c.beginPath();
    c.moveTo(52, 0);
    c.quadraticCurveTo(20, -26, -30, -18);
    c.lineTo(-58, -30);
    c.lineTo(-46, 0);
    c.lineTo(-58, 30);
    c.lineTo(-30, 18);
    c.quadraticCurveTo(20, 26, 52, 0);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(40, -8); c.lineTo(0, 4); c.lineTo(-30, -6);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(30, -6, 4.4, 0, Math.PI * 2);
    c.arc(30, 6, 4.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0d6d8f';
    c.beginPath();
    c.arc(31, -6, 2, 0, Math.PI * 2);
    c.arc(31, 6, 2, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawPrismTyrant(ctx, boss) {
  enemyBase(ctx, boss, (c, e) => {
    c.save();
    c.rotate(e.age * 0.8);
    c.strokeStyle = e.colour.body;
    c.lineWidth = 5;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 20;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
      c.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
      c.stroke();
    }
    c.restore();
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 24;
    c.beginPath();
    c.moveTo(0, -40); c.lineTo(30, 0); c.lineTo(0, 40); c.lineTo(-30, 0);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -20); c.lineTo(14, 0); c.lineTo(0, 20); c.lineTo(-14, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#5e2396';
    c.beginPath();
    c.arc(0, 0, 6, 0, Math.PI * 2);
    c.fill();
  });
}

export function drawHollowMothKing(ctx, boss) {
  enemyBase(ctx, boss, (c, e) => {
    const flap = Math.sin(e.age * 8) * 0.3;
    c.fillStyle = 'rgba(125,255,212,0.35)';
    for (const side of [-1, 1]) {
      c.save();
      c.rotate(side * (0.4 + flap));
      c.beginPath();
      c.ellipse(side * 48, -4, 42, 16, side * 0.25, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 24;
    c.beginPath();
    c.ellipse(0, 0, 24, 36, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#0a3d33';
    c.beginPath();
    c.arc(-9, -14, 5, 0, Math.PI * 2);
    c.arc(9, -14, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7dffd4';
    c.beginPath();
    c.arc(-9, -14, 2, 0, Math.PI * 2);
    c.arc(9, -14, 2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-12, -32); c.lineTo(-6, -46); c.lineTo(0, -34); c.lineTo(6, -48); c.lineTo(12, -32);
    c.closePath();
    c.fill();
  });
}

export function drawStarfallMatriarch(ctx, boss) {
  enemyBase(ctx, boss, (c, e) => {
    c.save();
    c.rotate(e.age * 0.6);
    c.fillStyle = '#fff3b0';
    c.shadowColor = '#ffd700';
    c.shadowBlur = 18;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
      c.lineTo(Math.cos(a + 0.18) * 58, Math.sin(a + 0.18) * 58);
      c.lineTo(Math.cos(a - 0.18) * 58, Math.sin(a - 0.18) * 58);
      c.closePath();
      c.fill();
    }
    c.restore();
    c.fillStyle = e.colour.body;
    c.shadowColor = e.colour.glow;
    c.shadowBlur = 28;
    c.beginPath();
    c.arc(0, 0, 36, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#fff8d6';
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#8a6d00';
    c.beginPath();
    c.arc(-8, -4, 3.4, 0, Math.PI * 2);
    c.arc(8, -4, 3.4, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#8a6d00';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 4, 9, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  });
}

export const SPECIES_DRAW = {
  mite: drawSproutMite,
  dartwing: drawDartwing,
  bulwark: drawBulwarkBeetle,
  splitter: drawSplitterPod,
  spitter: drawSpitterMoth,
  orbiter: drawOrbiterWasp,
  kamikaze: drawEmberKamikaze,
  weaver: drawWeaver,
  shieldbearer: drawShieldbearer,
  mender: drawBloomMender,
  burrower: drawBurrower,
  elite: drawGildedElite,
  shardmother: drawShardmother,
  leviathan: drawGlassLeviathan,
  tyrant: drawPrismTyrant,
  mothking: drawHollowMothKing,
  matriarch: drawStarfallMatriarch,
};

export function drawEnemy(ctx, enemy) {
  const draw = SPECIES_DRAW[enemy.species] || drawSproutMite;
  draw(ctx, enemy);
  if (enemy.isBoss && enemy.phaseFlash > 0) {
    ctx.save();
    ctx.globalAlpha = enemy.phaseFlash * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawBullets(ctx, state) {
  for (const b of state.bullets) {
    ctx.save();
    ctx.strokeStyle = b.colour;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = b.colour;
    ctx.shadowColor = b.colour;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(10, 0); ctx.lineTo(-4, -3.4); ctx.lineTo(-4, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of state.enemyBullets) {
    ctx.save();
    ctx.strokeStyle = b.kind === 'glob' ? '#a8ff5e' : COLOURS.bulletEnemy;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
    ctx.stroke();
    ctx.restore();
    if (b.grazed) {
      ctx.save();
      ctx.strokeStyle = COLOURS.grazeChain;
      ctx.lineWidth = 2;
      ctx.shadowColor = COLOURS.grazeChain;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = b.kind === 'glob' ? '#a8ff5e' : COLOURS.bulletEnemy;
    ctx.shadowColor = b.kind === 'glob' ? '#a8ff5e' : COLOURS.bulletEnemy;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x - 1.5, b.y - 1.5, b.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawGemsAndPickups(ctx, state) {
  for (const gem of state.gems) {
    const bob = Math.sin(state.time * 5 + gem.x) * 2;
    ctx.save();
    ctx.translate(gem.x, gem.y + bob);
    ctx.rotate(state.time * 2);
    ctx.fillStyle = COLOURS.gem;
    ctx.shadowColor = COLOURS.gem;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(5, 0); ctx.lineTo(0, 8); ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const pickup of state.pickups) {
    const weapon = WEAPONS[pickup.weapon];
    const bob = Math.sin(state.time * 4 + pickup.x) * 3;
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.fillStyle = 'rgba(10,6,32,0.85)';
    ctx.strokeStyle = weapon.colour;
    ctx.lineWidth = 3;
    ctx.shadowColor = weapon.colour;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = weapon.colour;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(7, 0); ctx.lineTo(0, 11); ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    plainText(ctx, weapon.name, pickup.x, pickup.y - 30 + bob, 13, weapon.colour, 'center', true);
  }
}

export function drawLanternLifeIcon(ctx, x, y, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? COLOURS.playerLantern : '#4a3f7a';
  if (lit) {
    ctx.shadowColor = '#fff3b0';
    ctx.shadowBlur = 12;
  }
  ctx.beginPath();
  ctx.moveTo(0, -12); ctx.lineTo(8, 0); ctx.lineTo(0, 12); ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.fillRect(-2, -16, 4, 5);
  ctx.restore();
}

export function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,28,0.82)';
  ctx.fillRect(0, 0, ARENA.width, 92);
  ctx.strokeStyle = COLOURS.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.lineTo(ARENA.width, 92);
  ctx.stroke();
  ctx.restore();
  plainText(ctx, 'SCORE', 640, 26, 15, '#cfd6ff', 'center', true);
  neonText(ctx, formatScore(state.score), 640, 68, 44, COLOURS.scoreText, 'center', COLOURS.scoreGlow);
  if (state.combo > 1) {
    neonText(ctx, `COMBO x${state.combo}`, 640, 90, 17, COLOURS.comboText);
    ctx.save();
    ctx.fillStyle = 'rgba(255,79,216,0.35)';
    ctx.fillRect(540, 94, 200, 5);
    ctx.fillStyle = COLOURS.comboText;
    ctx.fillRect(540, 94, 200 * Math.max(0, state.comboTimer / COMBO_WINDOW_SECONDS), 5);
    ctx.restore();
  }
  plainText(ctx, 'LIVES', 34, 26, 15, COLOURS.livesText, 'left', true);
  for (let i = 0; i < Math.max(0, p.lives); i++) drawLanternLifeIcon(ctx, 52 + i * 30, 52, true);
  if (p.lives === 0) drawLanternLifeIcon(ctx, 52, 52, false);
  const maxHp = PLAYER_BASE_HP + state.mods.maxHpBonus;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(34, 72, 170, 11);
  ctx.fillStyle = p.hp / maxHp > 0.3 ? '#7dffd4' : '#ff3b30';
  ctx.fillRect(34, 72, 170 * Math.max(0, p.hp / maxHp), 11);
  ctx.restore();
  plainText(ctx, `HP ${Math.ceil(Math.max(0, p.hp))}`, 212, 83, 15, '#ffffff', 'left', true);
  drawGrazeChainMeter(ctx, state);
  neonText(ctx, `WAVE ${state.wave}`, 1246, 46, 34, COLOURS.waveText, 'right');
  plainText(ctx, `${enemiesRemaining(state)} MOTHS LEFT`, 1246, 72, 16, '#cfd6ff', 'right', true);
  plainText(ctx, `${treesAliveCount(state)}/5 TREES`, 1246, 88, 13, '#7dffd4', 'right', true);
  if (state.boss && !state.boss.dead) drawBossHpBar(ctx, state);
  drawBottomHud(ctx, state);
}

export function drawBossHpBar(ctx, state) {
  const boss = state.boss;
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,28,0.85)';
  ctx.fillRect(390, 104, 500, 34);
  ctx.strokeStyle = boss.colour.body;
  ctx.lineWidth = 2;
  ctx.strokeRect(390, 104, 500, 34);
  ctx.fillStyle = boss.colour.body;
  ctx.fillRect(394, 122, 492 * Math.max(0, boss.hp / boss.maxHp), 11);
  ctx.restore();
  neonText(ctx, boss.name, 640, 120, 16, '#ffffff', 'center', boss.colour.body);
}

export function drawBottomHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,28,0.72)';
  ctx.fillRect(26, 668, 380, 38);
  ctx.fillRect(874, 668, 380, 38);
  ctx.restore();
  plainText(ctx, `◆ GEMS ${state.gemsCollected}`, 40, 694, 19, COLOURS.gem, 'left', true);
  plainText(ctx, `★ NOVA x${p.novas}`, 190, 694, 19, '#ffffff', 'left', true);
  plainText(ctx, `DASH ${'▮'.repeat(p.dashChargesLeft)}${'▯'.repeat(Math.max(0, state.mods.dashCharges - p.dashChargesLeft))}`, 300, 694, 15, '#ffd75e', 'left', true);
  const weapon = WEAPONS[p.weapon];
  const timer = p.weaponTimer > 0 ? ` ${Math.ceil(p.weaponTimer)}s` : '';
  plainText(ctx, weapon.name + timer, 1240, 694, 20, weapon.colour, 'right', true);
  if (state.pickupBannerTimer > 0) {
    neonText(ctx, state.pickupBanner, 640, 170, 40, '#ffffff', 'center', '#ffd75e');
  }
}

export function drawWaveBanner(ctx, state) {
  if (state.waveBannerTimer <= 0) return;
  const alpha = Math.min(1, state.waveBannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(8,4,28,0.6)';
  ctx.fillRect(240, 300, 800, 110);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = alpha;
  neonText(ctx, `WAVE ${state.wave}`, 640, 348, 46, COLOURS.waveText);
  neonText(ctx, state.waveName, 640, 392, 30, '#ffffff', 'center', '#ffd75e');
  ctx.restore();
}

export function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0 || !state.banner) return;
  const alpha = Math.min(1, state.bannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  neonText(ctx, state.banner, 640, 215, 34, state.bannerColour);
  ctx.restore();
}

export function drawLowHpVignette(ctx, state) {
  const p = state.player;
  const maxHp = PLAYER_BASE_HP + state.mods.maxHpBonus;
  if (p.hp / maxHp > 0.3 || state.mode !== 'playing') return;
  const pulse = 0.18 + 0.12 * Math.sin(state.lowHpPulse);
  const grad = ctx.createRadialGradient(640, 400, 260, 640, 400, 720);
  grad.addColorStop(0, 'rgba(255,59,48,0)');
  grad.addColorStop(1, `rgba(255,59,48,${pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
}

export function drawUpgradeIcon(ctx, icon, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  switch (icon) {
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -22); ctx.quadraticCurveTo(14, -4, 10, 8); ctx.quadraticCurveTo(6, 20, 0, 20);
      ctx.quadraticCurveTo(-6, 20, -10, 8); ctx.quadraticCurveTo(-14, -4, 0, -22);
      ctx.fill();
      break;
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(4, -24); ctx.lineTo(-10, 2); ctx.lineTo(-1, 2); ctx.lineTo(-5, 24); ctx.lineTo(12, -4); ctx.lineTo(2, -4);
      ctx.closePath(); ctx.fill();
      break;
    case 'wing':
      ctx.beginPath();
      ctx.moveTo(-22, 10); ctx.quadraticCurveTo(-6, -20, 24, -16); ctx.quadraticCurveTo(6, -2, -8, 2);
      ctx.quadraticCurveTo(6, 2, 16, 12); ctx.quadraticCurveTo(-4, 14, -22, 10);
      ctx.fill();
      break;
    case 'dash':
      for (let i = 0; i < 3; i++) { ctx.fillRect(-22 + i * 13, -3, 9, 6); }
      ctx.beginPath(); ctx.moveTo(14, -12); ctx.lineTo(26, 0); ctx.lineTo(14, 12); ctx.closePath(); ctx.fill();
      break;
    case 'magnet':
      ctx.beginPath(); ctx.arc(0, 2, 16, Math.PI, 0); ctx.lineTo(16, 18); ctx.lineTo(6, 18); ctx.lineTo(6, 2);
      ctx.arc(0, 2, 6, 0, Math.PI, true); ctx.lineTo(-16, 18); ctx.closePath(); ctx.fill();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 18); ctx.bezierCurveTo(-26, 2, -18, -18, -6, -18); ctx.bezierCurveTo(-2, -18, 0, -12, 0, -10);
      ctx.bezierCurveTo(0, -12, 2, -18, 6, -18); ctx.bezierCurveTo(18, -18, 26, 2, 0, 18);
      ctx.fill();
      break;
    case 'eye':
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'split':
      ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -18); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.moveTo(0, 0); ctx.lineTo(16, -18); ctx.stroke();
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? 22 : 9;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'tree':
      ctx.fillRect(-3, 2, 6, 18);
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(12, -4); ctx.lineTo(0, 10); ctx.lineTo(-12, -4); ctx.closePath(); ctx.fill();
      break;
    case 'hourglass':
      ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(12, -20); ctx.lineTo(4, 0); ctx.lineTo(12, 20); ctx.lineTo(-12, 20); ctx.lineTo(-4, 0); ctx.closePath(); ctx.stroke();
      break;
    case 'gem':
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(14, 0); ctx.lineTo(0, 20); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const CARD_COLOURS = ['#ffd75e', '#ff4fd8', '#39e6ff'];

export function drawUpgradeDraft(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,3,24,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
  neonText(ctx, 'CHOOSE AN UPGRADE', 640, 150, 44, '#ffffff', 'center', '#ffd75e');
  plainText(ctx, `Wave ${state.wave} cleared — click a card or press 1, 2, 3`, 640, 186, 20, '#cfd6ff');
  const rects = draftCardRects();
  state.draftRects = rects;
  state.draftChoices.forEach((upgrade, i) => {
    const rect = rects[i];
    const colour = CARD_COLOURS[i % CARD_COLOURS.length];
    ctx.save();
    ctx.fillStyle = COLOURS.cardFace;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 4;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    plainText(ctx, `KEY ${i + 1}`, rect.x + rect.w / 2, rect.y + 36, 16, colour, 'center', true);
    drawUpgradeIcon(ctx, upgrade.icon, rect.x + rect.w / 2, rect.y + 105, colour);
    neonText(ctx, upgrade.name, rect.x + rect.w / 2, rect.y + 185, 24, '#ffffff');
    plainText(ctx, upgrade.effect, rect.x + rect.w / 2, rect.y + 222, 18, '#cfd6ff');
    plainText(ctx, 'permanent for this run', rect.x + rect.w / 2, rect.y + 252, 14, '#8f86c9');
    const taken = state.mods.taken.filter((id) => id === upgrade.id).length;
    if (taken > 0) plainText(ctx, `already taken x${taken}`, rect.x + rect.w / 2, rect.y + 282, 14, colour, 'center', true);
  });
  const stats = runStats(state);
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,28,0.88)';
  ctx.fillRect(300, 606, 680, 62);
  ctx.strokeStyle = '#ffd75e';
  ctx.strokeRect(300, 606, 680, 62);
  ctx.restore();
  plainText(ctx, `SCORE ${formatScore(stats.score)}   KILLS ${stats.kills}   ACCURACY ${stats.accuracy}%   BEST COMBO x${stats.bestCombo}   TREES ${stats.treesSaved}/5`, 640, 634, 17, '#ffffff', 'center', true);
  plainText(ctx, `GEMS ${stats.gems}   GRAZES ${stats.grazes}   CHAINS ${stats.chains}   BEST GRAZE CHAIN x${stats.bestGrazeChain}   UPGRADES TAKEN ${state.mods.taken.length}`, 640, 656, 14, '#cfd6ff');
}

function drawButton(ctx, rect, label, colour, sublabel = '') {
  ctx.save();
  ctx.fillStyle = '#1d1250';
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  neonText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sublabel ? -2 : 8), 22, '#ffffff', 'center', colour);
  if (sublabel) plainText(ctx, sublabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 20, 12, '#cfd6ff');
}

export function drawTitleScreen(ctx, state) {
  drawArena(ctx, state);
  drawOrchardRings(ctx, state);
  for (const tree of state.trees) drawCrystalTree(ctx, tree, state);
  ctx.save();
  ctx.fillStyle = 'rgba(6,3,24,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
  neonText(ctx, 'PRISM HARVEST', 640, 150, 84, '#ffd75e', 'center', '#ff4fd8');
  neonText(ctx, 'NEON ORCHARD SIEGE', 640, 198, 34, '#39e6ff');
  plainText(ctx, 'Shatter the shard-moths before they eat the five crystal trees. Graze bullets to build the GRAZE CHAIN — every 5 grazes feeds your combo toward x12.', 640, 240, 17, '#ffffff');
  const controls = [
    'WASD / ARROWS — move        MOUSE — aim        HOLD CLICK / J — fire',
    'SPACE / SHIFT — dash        E / RIGHT CLICK — Starfall Nova bomb',
    '1–3 — pick upgrade        P — pause        M — mute        R — instant restart',
  ];
  controls.forEach((line, i) => plainText(ctx, line, 640, 286 + i * 30, 18, '#cfd6ff', 'center', true));
  plainText(ctx, 'GRAZE CHAIN x12 · 12 moth species · 9 prism weapons · 12 upgrades · 30 waves · 5 bosses', 640, 392, 19, '#7dffd4', 'center', true);
  plainText(ctx, `BEST SCORE ${formatScore(state.bestScore)}`, 640, 428, 18, '#ffd75e', 'center', true);
  plainText(ctx, 'DIFFICULTY', 640, 462, 15, '#cfd6ff', 'center', true);
  drawButton(ctx, TITLE_BUTTONS.sprout, 'SPROUT', '#a8ff5e', 'gentle · score x0.8');
  drawButton(ctx, TITLE_BUTTONS.guardian, 'GUARDIAN', '#ffd75e', 'the true siege');
  drawButton(ctx, TITLE_BUTTONS.tempest, 'TEMPEST', '#ff5e7a', 'brutal · score x1.5');
  drawButton(ctx, TITLE_BUTTONS.start, '▶ START THE SIEGE', '#ff4fd8', 'or press Enter');
  drawHud(ctx, state);
}

export function drawGameOverScreen(ctx, state) {
  drawArena(ctx, state);
  drawOrchardRings(ctx, state);
  for (const tree of state.trees) drawCrystalTree(ctx, tree, state);
  ctx.save();
  ctx.fillStyle = 'rgba(10,2,20,0.58)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
  drawParticles(ctx, state.fx);
  neonText(ctx, 'GAME OVER', 640, 170, 84, '#ff3b30', 'center', '#ff5e7a');
  plainText(ctx, state.deathCause || 'The moths prevail', 640, 212, 24, '#ffd0da', 'center', true);
  plainText(ctx, 'FINAL SCORE', 640, 262, 20, '#cfd6ff', 'center', true);
  neonText(ctx, formatScore(state.score), 640, 330, 72, '#ffffff', 'center', '#ffd75e');
  if (state.score >= state.bestScore && state.score > 0) {
    neonText(ctx, 'NEW BEST!', 830, 330, 30, COLOURS.gilded, 'left', COLOURS.gilded);
  }
  const stats = runStats(state);
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,28,0.88)';
  ctx.strokeStyle = COLOURS.gilded;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = COLOURS.gilded;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(330, 348, 620, 232, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const rows = [
    [`WAVE REACHED`, `${stats.wave}`],
    [`MOTHS SHATTERED`, `${stats.kills}`],
    [`ACCURACY`, `${stats.accuracy}%`],
    [`BEST COMBO`, `x${stats.bestCombo}`],
    [`BEST GRAZE CHAIN`, `x${stats.bestGrazeChain}`],
    [`TREES SAVED`, `${stats.treesSaved} / 5`],
    [`GRAZES / CHAINS`, `${stats.grazes} / ${stats.chains}`],
    [`GEMS HARVESTED`, `${stats.gems}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 382 + i * 26;
    plainText(ctx, label, 610, y, 18, '#cfd6ff', 'right', true);
    plainText(ctx, value, 660, y, 18, '#ffffff', 'left', true);
  });
  drawButton(ctx, GAMEOVER_RESTART_BUTTON, '↻ RESTART NOW', '#ffd75e', 'or press R — instant');
  drawHud(ctx, state);
}

export function drawVictoryScreen(ctx, state) {
  drawArena(ctx, state);
  drawOrchardRings(ctx, state);
  for (const tree of state.trees) drawCrystalTree(ctx, tree, state);
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,24,0.66)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
  neonText(ctx, 'ORCHARD SAVED', 640, 180, 76, '#ffd75e', 'center', '#7dffd4');
  plainText(ctx, 'All 30 waves shattered. The crystal orchard glows on — endless siege awaits.', 640, 222, 20, '#ffffff');
  plainText(ctx, 'FINAL SCORE', 640, 272, 20, '#cfd6ff', 'center', true);
  neonText(ctx, formatScore(state.score), 640, 338, 68, '#ffffff', 'center', '#ffd75e');
  const stats = runStats(state);
  plainText(ctx, `KILLS ${stats.kills}   ACCURACY ${stats.accuracy}%   BEST COMBO x${stats.bestCombo}   TREES ${stats.treesSaved}/5`, 640, 396, 20, '#cfd6ff', 'center', true);
  drawButton(ctx, VICTORY_CONTINUE_BUTTON, '▶ ENDLESS SIEGE', '#39e6ff', 'waves keep scaling');
  drawHud(ctx, state);
}

export function render(ctx, state) {
  ctx.save();
  if (state.fx.shake > 0) ctx.translate(state.fx.shakeX, state.fx.shakeY);
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
    ctx.restore();
    return;
  }
  if (state.mode === 'gameover') {
    drawGameOverScreen(ctx, state);
    ctx.restore();
    return;
  }
  if (state.mode === 'victory') {
    drawVictoryScreen(ctx, state);
    ctx.restore();
    return;
  }
  drawArena(ctx, state);
  drawOrchardRings(ctx, state);
  for (const tree of state.trees) drawCrystalTree(ctx, tree, state);
  drawGemsAndPickups(ctx, state);
  const sorted = state.enemies.slice().sort((a, b) => a.y - b.y);
  for (const enemy of sorted) if (!enemy.dead) drawEnemy(ctx, enemy);
  drawWardenLumen(ctx, state);
  drawBullets(ctx, state);
  drawParticles(ctx, state.fx);
  drawPopups(ctx, state.fx);
  drawWaveBanner(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'draft') drawUpgradeDraft(ctx, state);
  if (state.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,3,24,0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.restore();
    neonText(ctx, 'PAUSED', 640, 370, 56, '#ffffff');
    plainText(ctx, 'P to resume', 640, 410, 20, '#cfd6ff');
  }
  drawLowHpVignette(ctx, state);
  drawHud(ctx, state);
  ctx.restore();
}
