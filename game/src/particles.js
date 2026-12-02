// particles.js — shard bursts per species colour, graze-chain bursts,
// hitstop rings, floating score popups, damage numbers, muzzle
// flashes and screen shake.

export function makeParticleSystem() {
  return {
    particles: [],
    popups: [],
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    rings: [],
    trail: [],
  };
}

export function burstShards(fx, x, y, colour, count, rng, speed = 220) {
  for (let i = 0; i < count; i++) {
    const a = rng.next() * Math.PI * 2;
    const v = speed * rng.range(0.3, 1.15);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.3, 0.8),
      maxLife: 0.8,
      size: rng.range(2, 5),
      colour,
      shape: 'shard',
      rotation: rng.next() * Math.PI,
      spin: rng.range(-8, 8),
    });
  }
}

export function burstSparks(fx, x, y, colour, count, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng.next() * Math.PI * 2;
    const v = 130 * rng.range(0.4, 1);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.15, 0.4),
      maxLife: 0.4,
      size: rng.range(1.5, 3),
      colour,
      shape: 'spark',
      rotation: 0,
      spin: 0,
    });
  }
}

export function spawnScorePopup(fx, x, y, text, colour = '#ffffff', big = false) {
  fx.popups.push({ x, y, text, colour, life: 1.1, maxLife: 1.1, big });
  if (fx.popups.length > 40) fx.popups.splice(0, fx.popups.length - 40);
}

export function spawnDamageNumber(fx, x, y, amount, crit = false) {
  fx.popups.push({
    x: x + (Math.sin(x * 12.9898) * 8),
    y,
    text: String(amount),
    colour: crit ? '#ffd700' : '#ffe9a8',
    life: 0.6,
    maxLife: 0.6,
    big: crit,
    small: true,
  });
  if (fx.popups.length > 60) fx.popups.splice(0, fx.popups.length - 60);
}

export function burstGrazeChain(fx, x, y, rng) {
  burstShards(fx, x, y, '#7dffd4', 16, rng, 280);
  burstSparks(fx, x, y, '#ffffff', 12, rng);
  burstSparks(fx, x, y, '#7dffd4', 8, rng);
}

export function spawnHitstopRing(fx, x, y) {
  fx.rings.push({ x, y, radius: 10, maxRadius: 150, life: 0.3, maxLife: 0.3, colour: '#ffffff' });
}

export function spawnNovaRing(fx, x, y, colour = '#ffffff') {
  fx.rings.push({ x, y, radius: 12, maxRadius: 260, life: 0.45, maxLife: 0.45, colour });
}

export function addScreenShake(fx, amount) {
  fx.shake = Math.min(18, fx.shake + amount);
}

export function addDashTrailPoint(fx, x, y) {
  fx.trail.push({ x, y, life: 0.28, maxLife: 0.28 });
  if (fx.trail.length > 30) fx.trail.shift();
}

export function updateParticles(fx, dt, rng) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.02, dt);
    p.vy *= Math.pow(0.02, dt);
    p.rotation += p.spin * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const popup of fx.popups) {
    popup.life -= dt;
    popup.y -= 46 * dt;
  }
  fx.popups = fx.popups.filter((p) => p.life > 0);
  for (const ring of fx.rings) {
    ring.life -= dt;
    ring.radius += (ring.maxRadius - ring.radius) * dt * 9;
  }
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const t of fx.trail) t.life -= dt;
  fx.trail = fx.trail.filter((t) => t.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 46);
  fx.shakeX = fx.shake > 0 ? rng.range(-fx.shake, fx.shake) : 0;
  fx.shakeY = fx.shake > 0 ? rng.range(-fx.shake, fx.shake) : 0;
}

export function drawParticles(ctx, fx) {
  for (const t of fx.trail) {
    const alpha = (t.life / t.maxLife) * 0.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 12 * (t.life / t.maxLife) + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const ring of fx.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
    ctx.strokeStyle = ring.colour;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.colour;
    if (p.shape === 'shard') {
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(0, -p.size * 0.6);
      ctx.lineTo(p.size, 0);
      ctx.lineTo(0, p.size * 0.6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }
}

export function drawPopups(ctx, fx) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const popup of fx.popups) {
    const alpha = Math.min(1, (popup.life / popup.maxLife) * 1.6);
    ctx.globalAlpha = alpha;
    const size = popup.big ? 30 : popup.small ? 17 : 22;
    ctx.font = `bold ${size}px "Segoe UI", Verdana, sans-serif`;
    ctx.fillStyle = popup.colour;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 6;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.restore();
}
