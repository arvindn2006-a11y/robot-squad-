window.RobotSquad = window.RobotSquad || {};

/**
 * Dedicated Enemy & Boss Visual Renderer
 * Renders distinct mechanical silhouettes, spinning rotors, hazard cores,
 * laser sights, and multi-phase boss armor rings.
 */
window.RobotSquad.EnemyRenderer = (() => {
  function drawDrone(ctx, unit, r, col, glow, t) {
    // 4 rotor arms with spinning blades
    const angles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
    angles.forEach((a) => {
      const rx = Math.cos(a) * r * 0.95;
      const ry = Math.sin(a) * r * 0.95;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      // Spinning rotor ring
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(t * 18);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, 0);
      ctx.lineTo(r * 0.35, 0);
      ctx.stroke();
      ctx.restore();
    });

    // Central spherical chassis
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Optic eye
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(r * 0.24, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  function classifyEnemy(unit) {
    if (unit.isBoss) return 'boss';
    const id = unit.id || '';
    if (id === 'drone' || id === 'swarmDrone' || id === 'securityDrone' || id === 'stealthDrone' || id === 'weldingDrone' || id === 'nuclearDrone' || id === 'hiveDrone') return 'drone';
    if (id === 'scout' || id === 'interceptor' || id === 'assassinBot' || id === 'sandRaider' || id === 'skyInterceptor' || id === 'alienScout') return 'scout';
    if (id === 'sniperDrone' || id === 'plasmaShooter' || id === 'rogueAiUnit') return 'sniper';
    if (id === 'bomber' || id === 'explosiveBot') return 'bomber';
    if (id === 'turret') return 'turret';
    if (id === 'heavyMech' || id === 'suppressor' || id === 'tankBot' || id === 'heavyLoader' || id === 'heavyAssaultMech' || id === 'shieldGuardian' || id === 'crystalGolem' || id === 'apocalypseGuard') return 'heavy';
    return 'trooper';
  }

  function drawEnemy(ctx, unit, pose, pal, hitFlash, t) {
    const r = unit.radius || 16;
    const col = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;
    const kind = classifyEnemy(unit);
    if (kind === 'drone') return drawDrone(ctx, unit, r, col, glow, t);
    // Fallback to drone until remaining archetypes are added
    return drawDrone(ctx, unit, r, col, glow, t);
  }

  return {
    classifyEnemy,
    drawDrone,
    drawEnemy
  };
})();
