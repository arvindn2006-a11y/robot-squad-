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

  function drawRapidTracer(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScatterShard(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRailBeam(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawCannonShell(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius || 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(2, 0, (p.radius || 6) * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMissile(ctx, p, color) {
    const angle = Math.atan2(p.vy || 0, p.vx || 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    // Thruster flame
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-14 - Math.random() * 4, 0);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();
    // Missile body
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -3.5);
    ctx.lineTo(-6, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemyBolt(ctx, p, color) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius || 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(0, 0, (p.radius || 4.5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawProjectile(ctx, p) {
    if (!ctx || !p) return;
    const color = p.color || (p.fromEnemy ? '#ff2a55' : '#00f0ff');
    if (p.homing || p.kind === 'missile') return drawMissile(ctx, p, color);
    if (p.fromEnemy) return drawEnemyBolt(ctx, p, color);
    if (p.kind === 'rapid') return drawRapidTracer(ctx, p, color);
    if (p.kind === 'scatter') return drawScatterShard(ctx, p, color);
    if (p.kind === 'rail') return drawRailBeam(ctx, p, color);
    if (p.kind === 'cannon') return drawCannonShell(ctx, p, color);
    drawPulseBolt(ctx, p, color);
  }

  return {
    drawPulseBolt,
    drawRapidTracer,
    drawScatterShard,
    drawRailBeam,
    drawCannonShell,
    drawMissile,
    drawEnemyBolt,
    drawProjectile
  };
})();
