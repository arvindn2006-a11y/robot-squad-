window.RobotSquad = window.RobotSquad || {};

/**
 * Premium Energy Projectile & Beam Renderer
 * Renders distinct glowing weapon projectiles, trails, missiles, and rail beams.
 */
window.RobotSquad.ProjectileRenderer = (() => {
  function drawPulseBolt(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(-9, -2.5, 16, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -1.2, 6, 2.4);
    ctx.restore();
  }

  function drawProjectile(ctx, p) {
    if (!ctx || !p) return;
    const color = p.color || (p.fromEnemy ? '#ff2a55' : '#00f0ff');
    drawPulseBolt(ctx, p, color);
  }

  return {
    drawPulseBolt,
    drawProjectile
  };
})();
