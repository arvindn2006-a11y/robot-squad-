window.RobotSquad = window.RobotSquad || {};

/**
 * Cinematic Battlefield Opening Sequence
 * Renders atmospheric fog, particle embers, energy explosions,
 * dramatic camera movement, and the 3 redesigned robots entering formation.
 */
window.RobotSquad.Cinematic = (() => {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let startTime = 0;
  let running = false;
  let particles = [];
  let explosions = [];
  let fogLayers = [];
  let nextBlastAt = 0.8;

  function initParticles(w, h) {
    particles = [];
    for (let i = 0; i < 65; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 40,
        vy: -18 - Math.random() * 45,
        size: 1.2 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.65,
        color: Math.random() > 0.35 ? '#ff2a55' : '#00f0ff'
      });
    }
    fogLayers = [];
    for (let i = 0; i < 6; i++) {
      fogLayers.push({
        x: Math.random() * w,
        y: h * (0.25 + Math.random() * 0.65),
        r: 180 + Math.random() * 220,
        vx: (i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 14),
        color: i % 2 === 0 ? 'rgba(255, 15, 35, 0.08)' : 'rgba(0, 240, 255, 0.06)'
      });
    }
    explosions = [];
    nextBlastAt = 0.8;
  }

  function spawnExplosion(x, y, color) {
    explosions.push({ x, y, r: 6, maxR: 75 + Math.random() * 45, life: 0.65, maxLife: 0.65, color });
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 3,
        alpha: 0.95,
        color,
        decay: 1.4
      });
    }
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function renderFrame(now) {
    if (!running || !ctx || !canvas) return;
    const elapsed = (now - startTime) * 0.001;
    const w = canvas.width;
    const h = canvas.height;
    const dt = 0.016;

    ctx.clearRect(0, 0, w, h);

    // Dramatic camera pan & zoom
    const camZoom = 1.0 + Math.min(0.12, elapsed * 0.018);
    const camPanX = Math.sin(elapsed * 0.7) * 18;
    const camPanY = Math.cos(elapsed * 0.5) * 10;

    ctx.save();
    ctx.translate(w / 2 + camPanX, h / 2 + camPanY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-w / 2, -h / 2);

    // Atmospheric fog
    fogLayers.forEach((f) => {
      f.x += f.vx * dt;
      if (f.x < -f.r) f.x = w + f.r;
      if (f.x > w + f.r) f.x = -f.r;
      const grad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.r);
      grad.addColorStop(0, f.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Periodic battlefield energy explosions
    if (elapsed > nextBlastAt && elapsed < 6.5) {
      nextBlastAt = elapsed + 0.9 + Math.random() * 0.7;
      spawnExplosion(
        w * (0.15 + Math.random() * 0.7),
        h * (0.25 + Math.random() * 0.55),
        Math.random() > 0.45 ? '#ff2a55' : '#00f0ff'
      );
    }

    // Explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.life -= dt;
      if (ex.life <= 0) {
        explosions.splice(i, 1);
        continue;
      }
      const p = 1 - ex.life / ex.maxLife;
      const rad = ex.r + (ex.maxR - ex.r) * p;
      ctx.save();
      ctx.strokeStyle = ex.color;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles & embers
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.decay) {
        p.alpha -= p.decay * dt;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
      } else {
        if (p.y < -10) p.y = h + 10;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Three Redesigned Robots Entering Formation (starts at 1.6s)
    const rr = window.RobotSquad && window.RobotSquad.RobotRenderer;
    if (rr && elapsed > 1.4) {
      const entry = Math.min(1, (elapsed - 1.4) / 2.2);
      const ease = 1 - Math.pow(1 - entry, 3);
      const squadUnits = [
        { id: 'assault', color: '#ff3b5c', accent: '#ffd166', radius: 22, angle: -0.25, tx: w * 0.24, ty: h * 0.72 },
        { id: 'commander', color: '#00f0ff', accent: '#ffffff', radius: 24, angle: -Math.PI / 2, tx: w * 0.50, ty: h * 0.78 },
        { id: 'shield', color: '#38bdf8', accent: '#bae6fd', radius: 25, angle: -Math.PI + 0.25, tx: w * 0.76, ty: h * 0.72 }
      ];
      squadUnits.forEach((u, idx) => {
        const startY = h + 90 + idx * 30;
        const ux = u.tx;
        const uy = startY + (u.ty - startY) * ease;
        rr.drawRobot(ctx, {
          ...u,
          x: ux,
          y: uy,
          vx: entry < 0.98 ? 0 : 0,
          vy: entry < 0.98 ? -210 : 0,
          hp: 100,
          forcedAnim: entry < 0.95 ? 'run' : (elapsed > 4.2 ? 'attack' : 'idle'),
          attackAnimTimer: elapsed > 4.2 ? ((elapsed * 2) % 0.2) : 0,
          isEnemy: false
        }, idx === 1, elapsed);
      });
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderFrame);
  }

  function start() {
    canvas = document.getElementById('intro-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    initParticles(canvas.width, canvas.height);
    startTime = performance.now();
    running = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderFrame);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('resize', resize);
  return { start, stop };
})();
