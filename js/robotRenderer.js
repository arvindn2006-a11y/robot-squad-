window.RobotSquad = window.RobotSquad || {};

/**
 * Premium Articulated Mecha Renderer & Animation State Machine
 * Supports 7 distinct animation states:
 *   idle | walk | run | attack | damage | victory | defeat
 * and unique multi-layered chassis designs for Assault, Defense (Shield),
 * Specialist (Commander), Sniper, Medic, Heavy, and enemy units.
 */
window.RobotSquad.RobotRenderer = (() => {
  const SKIN_PALETTES = {
    default: null,
    cobalt: { primary: '#3b82f6', secondary: '#1d4ed8', glow: '#60a5fa' },
    emerald: { primary: '#10b981', secondary: '#047857', glow: '#34d399' },
    amber: { primary: '#f59e0b', secondary: '#b45309', glow: '#fbbf24' },
    crimson: { primary: '#ff2a55', secondary: '#9f1239', glow: '#fb7185' },
    violet: { primary: '#a855f7', secondary: '#6b21a8', glow: '#c084fc' },
    gold: { primary: '#ffd166', secondary: '#b45309', glow: '#fef08a' },
    omega: { primary: '#00f0ff', secondary: '#0369a1', glow: '#67e8f9' },
    solar: { primary: '#fb923c', secondary: '#c2410c', glow: '#fdba74' },
    omegaCommander: { primary: '#fde047', secondary: '#ca8a04', glow: '#fef9c3' },
    ancientGold: { primary: '#eab308', secondary: '#854d0e', glow: '#fde047' },
    frostBite: { primary: '#7dd3fc', secondary: '#0284c7', glow: '#bae6fd' },
    nuclearNeon: { primary: '#84cc16', secondary: '#3f6212', glow: '#bef264' },
    alienPrism: { primary: '#22d3ee', secondary: '#0e7490', glow: '#a5f3fc' },
    voidShadow: { primary: '#9333ea', secondary: '#581c87', glow: '#d8b4fe' },
    mirrorChrome: { primary: '#f472b6', secondary: '#9d174d', glow: '#fbcfe8' },
    colossusJade: { primary: '#10b981', secondary: '#065f46', glow: '#6ee7b7' },
    omegaRebornSkin: { primary: '#ff0044', secondary: '#881337', glow: '#fda4af' },
    apocalypseSkin: { primary: '#ef4444', secondary: '#7f1d1d', glow: '#fca5a5' },
    godMachineSkin: { primary: '#fde047', secondary: '#a16207', glow: '#fef08a' }
  };

  function getPalette(unit) {
    if (!unit.isEnemy && unit.neonColorHex) {
      return {
        primary: unit.neonColorHex,
        secondary: '#1e293b',
        glow: unit.neonColorHex
      };
    }
    if (!unit.isEnemy && unit.skin && SKIN_PALETTES[unit.skin]) {
      return SKIN_PALETTES[unit.skin];
    }
    const base = unit.color || '#00f0ff';
    return {
      primary: base,
      secondary: unit.isEnemy ? '#3b0a18' : '#0f2744',
      glow: unit.accent || base
    };
  }

  function resolveAnimState(unit, timeSec) {
    if (unit.forcedAnim) return unit.forcedAnim;
    if (unit.dead || unit.hp <= 0) return 'defeat';
    if (unit.victoryTimer > 0) return 'victory';
    if (unit.hitFlash > 0 || (unit.damageAnimTimer && unit.damageAnimTimer > 0)) return 'damage';
    if (unit.attackAnimTimer && unit.attackAnimTimer > 0) return 'attack';
    const spd = Math.hypot(unit.vx || 0, unit.vy || 0);
    if (spd > 155 || unit.boostTimer > 0) return 'run';
    if (spd > 18) return 'walk';
    return 'idle';
  }

  function computeAnimPose(animState, t, unit) {
    const pose = {
      bobY: 0,
      lean: 0,
      stride: 0,
      recoil: 0,
      stagger: 0,
      armRaise: 0,
      reactorPulse: 0.75 + 0.25 * Math.sin(t * 4.5),
      scale: 1,
      alpha: unit.stealthed ? 0.2 : 1
    };

    switch (animState) {
      case 'idle':
        pose.bobY = Math.sin(t * 3.0) * 1.1;
        pose.stride = Math.sin(t * 1.6) * 0.08;
        break;
      case 'walk':
        pose.stride = Math.sin(t * 11.0);
        pose.bobY = Math.abs(Math.sin(t * 11.0)) * -1.8;
        pose.lean = 0.06;
        break;
      case 'run':
        pose.stride = Math.sin(t * 17.5);
        pose.bobY = Math.abs(Math.sin(t * 17.5)) * -2.6;
        pose.lean = 0.16;
        pose.reactorPulse = 0.9 + 0.1 * Math.sin(t * 18);
        break;
      case 'attack':
        pose.recoil = Math.max(0, (unit.attackAnimTimer || 0.14) / 0.16) * 4.2;
        pose.reactorPulse = 1.0;
        break;
      case 'damage':
        pose.stagger = Math.sin(t * 45) * 0.18;
        pose.bobY = 1.5;
        break;
      case 'victory':
        pose.bobY = -Math.abs(Math.sin(t * 5.2)) * 3.5;
        pose.armRaise = 0.35 + Math.sin(t * 6.0) * 0.12;
        pose.reactorPulse = 1.0;
        break;
      case 'defeat':
        pose.scale = 0.88;
        pose.lean = -0.25;
        pose.reactorPulse = 0.15 + 0.1 * Math.sin(t * 22);
        pose.alpha = 0.65;
        break;
    }
    return pose;
  }

  function drawJoint(ctx, x, y, r, color) {
    ctx.fillStyle = '#0b1220';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawArticulatedLegs(ctx, r, pose, pal, hitFlash) {
    const stride = pose.stride * r * 0.42;
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    // Left & right armored greaves + knee joints
    [-1, 1].forEach((side) => {
      const offset = side === -1 ? stride : -stride;
      const ly = side * r * 0.56;
      ctx.save();
      ctx.fillStyle = '#11192c';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-r * 0.55 + offset * 0.6, ly - r * 0.18, r * 0.72, r * 0.34, 3);
      ctx.fill();
      ctx.stroke();
      drawJoint(ctx, -r * 0.18 + offset * 0.4, ly, r * 0.14, stroke);
      ctx.restore();
    });
  }

  function drawThrusterPlume(ctx, r, animState, pal) {
    if (animState !== 'walk' && animState !== 'run' && animState !== 'victory') return;
    const len = animState === 'run' ? r * 1.15 : r * 0.65;
    const flicker = Math.random() * 5;
    ctx.save();
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = animState === 'run' ? 0.85 : 0.55;
    [-r * 0.35, r * 0.35].forEach((ty) => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, ty - 3.5);
      ctx.lineTo(-r * 0.75 - len - flicker, ty);
      ctx.lineTo(-r * 0.75, ty + 3.5);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function drawAssaultUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Heavy hydraulic shoulder pauldrons
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(-pose.recoil * 0.25, side * r * 0.84);
      ctx.fillStyle = '#181320';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, -r * 0.24);
      ctx.lineTo(r * 0.48, -r * 0.28);
      ctx.lineTo(r * 0.64, 0);
      ctx.lineTo(r * 0.42, r * 0.28);
      ctx.lineTo(-r * 0.68, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cooling vent slits
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.3;
      for (let v = -1; v <= 1; v++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.35 + v * 5, -r * 0.12);
        ctx.lineTo(-r * 0.22 + v * 5, r * 0.12);
        ctx.stroke();
      }
      drawJoint(ctx, 0, 0, r * 0.16, stroke);
      ctx.restore();
    });

    // Twin-barrel heavy plasma autocannon (right & left arm mounts)
    ctx.save();
    ctx.translate(-pose.recoil, 0);
    ctx.fillStyle = '#242938';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.28, -r * 0.62, r * 1.05, 5.5);
    ctx.strokeRect(r * 0.28, -r * 0.62, r * 1.05, 5.5);
    ctx.fillRect(r * 0.28, r * 0.62 - 5.5, r * 1.05, 5.5);
    ctx.strokeRect(r * 0.28, r * 0.62 - 5.5, r * 1.05, 5.5);

    // Glowing heat coils on barrels
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.72, -r * 0.60, r * 0.36, 3.2);
    ctx.fillRect(r * 0.72, r * 0.60 - 3.2, r * 0.36, 3.2);

    // Muzzle flash on attack
    if (pose.recoil > 1.2) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(r * 1.4, -r * 0.59, 4.5, 0, Math.PI * 2);
      ctx.arc(r * 1.4, r * 0.59, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Heavy angular combat chestplate
    ctx.fillStyle = '#120f1a';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.84, 0);
    ctx.lineTo(r * 0.42, -r * 0.74);
    ctx.lineTo(-r * 0.62, -r * 0.62);
    ctx.lineTo(-r * 0.82, 0);
    ctx.lineTo(-r * 0.62, r * 0.62);
    ctx.lineTo(r * 0.42, r * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chest reactor core
    ctx.save();
    ctx.fillStyle = glow;
    ctx.globalAlpha = pose.reactorPulse;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(-r * 0.1, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Aggressive V-shaped combat visor
    ctx.save();
    ctx.fillStyle = hitFlash ? '#ffffff' : glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(r * 0.68, 0);
    ctx.lineTo(r * 0.26, -r * 0.42);
    ctx.lineTo(r * 0.12, -r * 0.24);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(r * 0.12, r * 0.24);
    ctx.lineTo(r * 0.26, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDefenseUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Interlocking reactive shoulder bulwarks
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(0, side * r * 0.88);
      ctx.fillStyle = '#0f1c2e';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-r * 0.65, -r * 0.25, r * 1.25, r * 0.5, 5);
      ctx.fill();
      ctx.stroke();
      drawJoint(ctx, -r * 0.1, 0, r * 0.15, glow);
      ctx.restore();
    });

    // Right-arm heavy scatter projector
    ctx.save();
    ctx.translate(-pose.recoil, r * 0.54);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.15, -4, r * 0.9, 8);
    ctx.strokeRect(r * 0.15, -4, r * 0.9, 8);
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.88, -2.5, 4, 5);
    ctx.restore();

    // Left-arm energy shield emitter & projected arc barrier
    ctx.save();
    ctx.translate(pose.armRaise * 4, -r * 0.54);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.1, -4, r * 0.65, 8);
    ctx.strokeRect(r * 0.1, -4, r * 0.65, 8);
    ctx.restore();

    // Front projected hexagonal energy shield
    ctx.save();
    ctx.strokeStyle = glow;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 3;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(r * 0.12, 0, r * 1.12, -0.82, 0.82);
    ctx.stroke();
    ctx.restore();

    // Broad hexagonal bulwark chassis
    ctx.fillStyle = '#0b1628';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Aegis core reactor
    ctx.save();
    ctx.fillStyle = glow;
    ctx.globalAlpha = pose.reactorPulse;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(-r * 0.08, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tactical horizontal visor strip
    ctx.save();
    ctx.fillStyle = hitFlash ? '#ffffff' : glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(r * 0.24, -r * 0.36, r * 0.28, r * 0.72, 3);
    ctx.fill();
    ctx.restore();
  }

  return {
    SKIN_PALETTES,
    getPalette,
    resolveAnimState,
    computeAnimPose,
    drawJoint,
    drawArticulatedLegs,
    drawThrusterPlume,
    drawAssaultUnit,
    drawDefenseUnit
  };
})();
