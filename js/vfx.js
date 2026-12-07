window.RobotSquad = window.RobotSquad || {};

/**
 * Modular Visual Effects (VFX) Engine
 * Handles muzzle flashes, laser/plasma beams, shockwave rings,
 * energy sparks, ambient battlefield embers, and screen flash overlays.
 */
window.RobotSquad.VFX = (() => {
  const MAX_PARTICLES = 450;
  let particles = [];
  let shockwaves = [];
  let beams = [];
  let screenFlash = { alpha: 0, color: '#ffffff' };

  function clear() {
    particles = [];
    shockwaves = [];
    beams = [];
    screenFlash = { alpha: 0, color: '#ffffff' };
  }

  function spawnSpark(x, y, color = '#00f0ff', speed = 150, life = 0.38, size = 2.6) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    const a = Math.random() * Math.PI * 2;
    const s = (0.35 + Math.random() * 0.65) * speed;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      color,
      life,
      maxLife: life,
      size,
      drag: 0.94
    });
  }

  function spawnExplosion(x, y, color = '#ff2a55', count = 18, radius = 65) {
    shockwaves.push({ x, y, r: 8, maxR: radius, color, life: 0.35, maxLife: 0.35, width: 3.5 });
    for (let i = 0; i < count; i++) {
      spawnSpark(x, y, color, 220, 0.32 + Math.random() * 0.25, 2.2 + Math.random() * 2.8);
    }
  }

  function spawnMuzzleFlash(x, y, angle, color = '#00f0ff') {
    for (let i = 0; i < 4; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.45;
      const spd = 90 + Math.random() * 110;
      if (particles.length >= MAX_PARTICLES) particles.shift();
      particles.push({
        x, y,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd,
        color,
        life: 0.14,
        maxLife: 0.14,
        size: 2.2,
        drag: 0.85
      });
    }
  }

  function spawnShockwave(x, y, maxR = 90, color = '#00f0ff', life = 0.42, width = 3) {
    shockwaves.push({ x, y, r: 8, maxR, color, life, maxLife: life, width });
  }

  function spawnLaserBeam(x1, y1, x2, y2, color = '#00f0ff', width = 4, life = 0.16) {
    beams.push({ x1, y1, x2, y2, color, width, life, maxLife: life });
  }

  function triggerFlash(color = '#ffffff', alpha = 0.25) {
    screenFlash.color = color;
    screenFlash.alpha = Math.min(0.65, Math.max(screenFlash.alpha, alpha));
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.drag) {
        p.vx *= p.drag;
        p.vy *= p.drag;
      }
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.life -= dt;
      if (b.life <= 0) beams.splice(i, 1);
    }
    if (screenFlash.alpha > 0) {
      screenFlash.alpha = Math.max(0, screenFlash.alpha - dt * 2.2);
    }
  }

  function renderWorld(ctx) {
    // Laser beams
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * alpha + 1;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Shockwaves
    for (let i = 0; i < shockwaves.length; i++) {
      const s = shockwaves[i];
      const p = 1 - s.life / s.maxLife;
      const rad = s.r + (s.maxR - s.r) * p;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.width * (1 - p));
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sparks & particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderOverlay(ctx, w, h) {
    if (screenFlash.alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = screenFlash.alpha;
    ctx.fillStyle = screenFlash.color;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function getCounts() {
    return { particles: particles.length, shockwaves: shockwaves.length, beams: beams.length };
  }

  return {
    clear,
    spawnSpark,
    spawnExplosion,
    spawnMuzzleFlash,
    spawnShockwave,
    spawnLaserBeam,
    triggerFlash,
    update,
    renderWorld,
    renderOverlay,
    getCounts
  };
})();
