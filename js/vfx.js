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

  function getCounts() {
    return { particles: particles.length, shockwaves: shockwaves.length, beams: beams.length };
  }

  return {
    clear,
    spawnSpark,
    update,
    getCounts
  };
})();
