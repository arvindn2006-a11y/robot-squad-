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

  function drawScout(ctx, unit, r, col, glow) {
    // Swept razor wings
    ctx.fillStyle = '#181024';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 1.05, 0);
    ctx.lineTo(-r * 0.55, -r * 0.92);
    ctx.lineTo(-r * 0.28, 0);
    ctx.lineTo(-r * 0.55, r * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward plasma fang visor
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.12, -r * 0.28);
    ctx.lineTo(r * 0.12, r * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  function drawTrooper(ctx, unit, r, col, glow, pose) {
    const recoil = pose ? pose.recoil : 0;
    // Shoulder plates
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#1b1426';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-r * 0.52, side * r * 0.62 - r * 0.18, r * 0.95, r * 0.36, 3);
      ctx.fill();
      ctx.stroke();
    });
    // Rifle
    ctx.fillStyle = '#334155';
    ctx.fillRect(r * 0.2 - recoil, -3, r * 0.9, 6);
    // Torso
    ctx.fillStyle = '#110d1c';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Visor
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.22, -r * 0.32, r * 0.32, r * 0.64);
  }

  function drawSniper(ctx, unit, r, col, glow, t) {
    // Laser sight line
    ctx.save();
    ctx.strokeStyle = glow;
    ctx.globalAlpha = 0.28 + 0.15 * Math.sin(t * 9);
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(r * 1.4, 0);
    ctx.lineTo(r * 6.5, 0);
    ctx.stroke();
    ctx.restore();

    // Long rail barrel
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.1, -2.5, r * 1.45, 5);
    ctx.strokeRect(r * 0.1, -2.5, r * 1.45, 5);

    // Sleek diamond body
    ctx.fillStyle = '#120e24';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(r * 0.85, 0);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(-r * 0.78, 0);
    ctx.lineTo(0, r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(r * 0.28, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBomber(ctx, unit, r, col, glow, t) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 14);
    // Hazard spikes
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t * 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
      ctx.stroke();
    }

    // Spherical bomb chassis
    ctx.fillStyle = '#1f100a';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pulsing volatile core
    ctx.save();
    ctx.fillStyle = '#fb923c';
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTurret(ctx, unit, r, col, glow) {
    // Anchored octagonal base
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r * 0.9;
      const py = Math.sin(a) * r * 0.9;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin rotating barrels
    ctx.fillStyle = '#334155';
    ctx.fillRect(r * 0.1, -6, r * 1.15, 4);
    ctx.fillRect(r * 0.1, 2, r * 1.15, 4);

    // Sensor dome
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHeavyMech(ctx, unit, r, col, glow, pose) {
    const recoil = pose ? pose.recoil : 0;
    // Heavy armored treads
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#1a1423';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-r * 0.85, side * r * 0.7 - r * 0.2, r * 1.6, r * 0.42, 4);
      ctx.fill();
      ctx.stroke();
    });

    // Dual siege cannons
    ctx.fillStyle = '#273244';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.25 - recoil, -r * 0.62, r * 1.05, 6);
    ctx.fillRect(r * 0.25 - recoil, r * 0.62 - 6, r * 1.05, 6);

    // Massive hexagonal juggernaut hull
    ctx.fillStyle = '#120d1a';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.85;
      const py = Math.sin(a) * r * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing furnace visor
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.2, -r * 0.38, r * 0.34, r * 0.76);
  }

  function drawBossUnit(ctx, unit, r, col, glow, t, pose) {
    const recoil = pose ? pose.recoil : 0;
    // Rotating outer shield ring
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = glow;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Swept armored boss wings
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#1b0b18';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.25, side * r * 0.65);
      ctx.lineTo(-r * 0.45, side * r * 1.15);
      ctx.lineTo(-r * 0.95, side * r * 0.72);
      ctx.lineTo(-r * 0.65, side * r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Quad siege cannon array
    ctx.fillStyle = '#273244';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    [-0.58, -0.34, 0.34, 0.58].forEach((off) => {
      ctx.fillRect(r * 0.32 - recoil, r * off - 3, r * 0.95, 6);
    });

    // Heavy octagonal boss core chassis
    ctx.fillStyle = '#0e0714';
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r * 0.92;
      const py = Math.sin(a) * r * 0.92;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Phase-reactive boss core
    ctx.save();
    ctx.fillStyle = glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Command visor
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(r * 0.36, -r * 0.34, r * 0.26, r * 0.68);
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
    if (kind === 'boss') return drawBossUnit(ctx, unit, r, col, glow, t, pose);
    if (kind === 'drone') return drawDrone(ctx, unit, r, col, glow, t);
    if (kind === 'scout') return drawScout(ctx, unit, r, col, glow);
    if (kind === 'sniper') return drawSniper(ctx, unit, r, col, glow, t);
    if (kind === 'bomber') return drawBomber(ctx, unit, r, col, glow, t);
    if (kind === 'turret') return drawTurret(ctx, unit, r, col, glow);
    if (kind === 'heavy') return drawHeavyMech(ctx, unit, r, col, glow, pose);
    if (kind === 'trooper') return drawTrooper(ctx, unit, r, col, glow, pose);
    return drawTrooper(ctx, unit, r, col, glow, pose);
  }

  return {
    classifyEnemy,
    drawDrone,
    drawScout,
    drawTrooper,
    drawSniper,
    drawBomber,
    drawTurret,
    drawHeavyMech,
    drawBossUnit,
    drawEnemy
  };
})();
