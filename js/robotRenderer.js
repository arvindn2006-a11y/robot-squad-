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

  function drawSpecialistUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Swept-back dorsal stabilizer fins
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.fillStyle = '#0d1b2a';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, side * r * 0.48);
      ctx.lineTo(-r * 1.15, side * r * 0.98);
      ctx.lineTo(-r * 0.88, side * r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Energy conduit along fin
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, side * r * 0.50);
      ctx.lineTo(-r * 0.98, side * r * 0.85);
      ctx.stroke();
      ctx.restore();
    });

    // Agile articulated shoulder joints
    drawJoint(ctx, 0, -r * 0.68, r * 0.16, stroke);
    drawJoint(ctx, 0, r * 0.68, r * 0.16, stroke);

    // Precision pulse/rail carbine with holographic sight
    ctx.save();
    ctx.translate(-pose.recoil, 0);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(r * 0.15, -3.5, r * 1.25, 7, 2);
    ctx.fill();
    ctx.stroke();

    // Glowing plasma conduit inside barrel
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.45, -1.5, r * 0.82, 3);

    // Holographic sight fin
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(r * 0.42, -6.5, 6, 3);

    if (pose.recoil > 1.2) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(r * 1.48, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sleek diamond/aerodynamic recon torso
    ctx.fillStyle = '#0b1322';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(r * 0.92, 0);
    ctx.lineTo(r * 0.25, -r * 0.68);
    ctx.lineTo(-r * 0.72, -r * 0.42);
    ctx.lineTo(-r * 0.85, 0);
    ctx.lineTo(-r * 0.72, r * 0.42);
    ctx.lineTo(r * 0.25, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central plasma reactor
    ctx.save();
    ctx.fillStyle = glow;
    ctx.globalAlpha = pose.reactorPulse;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(-r * 0.14, 0, r * 0.20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dual-optic tactical recon visor
    ctx.save();
    ctx.fillStyle = hitFlash ? '#ffffff' : glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.roundRect(r * 0.26, -r * 0.34, r * 0.36, r * 0.24, 2);
    ctx.roundRect(r * 0.26, r * 0.10, r * 0.36, r * 0.24, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSniperUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Swept stealth cloak / dorsal fins
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#091914';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, side * r * 0.45);
      ctx.lineTo(-r * 1.25, side * r * 0.88);
      ctx.lineTo(-r * 0.72, side * r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Long precision railgun barrel + scope
    ctx.save();
    ctx.translate(-pose.recoil * 1.2, 0);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.fillRect(r * 0.15, -2.5, r * 1.55, 5);
    ctx.strokeRect(r * 0.15, -2.5, r * 1.55, 5);
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.85, -1.3, r * 0.8, 2.6);
    ctx.strokeRect(r * 0.35, -6, 9, 3);
    ctx.restore();

    // Narrow aerodynamic recon torso
    ctx.fillStyle = '#071411';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.95, 0);
    ctx.lineTo(r * 0.15, -r * 0.62);
    ctx.lineTo(-r * 0.78, -r * 0.36);
    ctx.lineTo(-r * 0.78, r * 0.36);
    ctx.lineTo(r * 0.15, r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Monocle sniper optic
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(r * 0.38, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMedicUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Floating nano-repair halo
    ctx.save();
    ctx.strokeStyle = glow;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Nano-beam projector
    ctx.save();
    ctx.translate(-pose.recoil, 0);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.fillRect(r * 0.22, -4, r * 0.95, 8);
    ctx.strokeRect(r * 0.22, -4, r * 0.95, 8);
    ctx.fillStyle = glow;
    ctx.fillRect(r * 0.9, -2.5, r * 0.28, 5);
    ctx.restore();

    // Smooth rounded medic chassis
    ctx.fillStyle = '#071a15';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing repair cross emblem
    ctx.fillStyle = glow;
    ctx.fillRect(-r * 0.28, -r * 0.09, r * 0.56, r * 0.18);
    ctx.fillRect(-r * 0.09, -r * 0.28, r * 0.18, r * 0.56);
  }

  function drawHeavyUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Massive siege shoulder fortresses
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#1b160d';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-r * 0.78, side * r * 0.65 - r * 0.25, r * 1.48, r * 0.5, 4);
      ctx.fill();
      ctx.stroke();
      drawJoint(ctx, -r * 0.12, side * r * 0.65, r * 0.16, glow);
    });

    // Twin heavy siege cannons
    ctx.save();
    ctx.translate(-pose.recoil * 1.1, 0);
    ctx.fillStyle = '#273244';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.fillRect(r * 0.22, -r * 0.65, r * 1.12, 7);
    ctx.strokeRect(r * 0.22, -r * 0.65, r * 1.12, 7);
    ctx.fillRect(r * 0.22, r * 0.65 - 7, r * 1.12, 7);
    ctx.strokeRect(r * 0.22, r * 0.65 - 7, r * 1.12, 7);
    ctx.restore();

    // Heavy octagonal siege hull
    ctx.fillStyle = '#141009';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Reinforced furnace reactor & visor
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-r * 0.1, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(r * 0.25, -r * 0.34, r * 0.32, r * 0.68);
  }

  function drawSupportUnit(ctx, unit, r, pose, pal, hitFlash) {
    const stroke = hitFlash ? '#ffffff' : pal.primary;
    const glow = hitFlash ? '#ffffff' : pal.glow;

    // Shoulder pods
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#141e33';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(-r * 0.68, side * r * 0.62 - r * 0.18, r * 1.15, r * 0.36, 4);
      ctx.fill();
      ctx.stroke();
    });

    // Weapon by type
    ctx.save();
    ctx.translate(-pose.recoil, 0);
    ctx.fillStyle = '#273244';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    if (unit.weaponType === 'cannon') {
      ctx.fillRect(r * 0.25, -r * 0.58, r * 1.0, 5.5);
      ctx.fillRect(r * 0.25, r * 0.58 - 5.5, r * 1.0, 5.5);
    } else if (unit.weaponType === 'rail') {
      ctx.fillRect(r * 0.2, -2.5, r * 1.48, 5);
      ctx.fillStyle = glow;
      ctx.fillRect(r * 0.85, -1.5, r * 0.78, 3);
    } else {
      ctx.fillRect(r * 0.28, -3.5, r * 0.95, 7);
    }
    ctx.restore();

    // Armored octagon torso
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r * 0.82;
      const py = Math.sin(a) * r * 0.82;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Medic cross or visor
    ctx.save();
    ctx.fillStyle = hitFlash ? '#ffffff' : glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(r * 0.16, -r * 0.34, r * 0.38, r * 0.68, 3);
    ctx.fill();
    ctx.restore();
  }

  function drawAnimationEffects(ctx, unit, r, animState, t, pal) {
    if (animState === 'damage') {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a = t * 25 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
        ctx.lineTo(Math.cos(a + 0.3) * r * 1.25, Math.sin(a + 0.3) * r * 1.25);
        ctx.stroke();
      }
      ctx.restore();
    } else if (animState === 'victory') {
      ctx.save();
      ctx.strokeStyle = pal.glow;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 10 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (animState === 'defeat') {
      ctx.save();
      ctx.strokeStyle = '#ff4d6d';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.4);
      ctx.lineTo(r * 0.4, r * 0.4);
      ctx.moveTo(r * 0.4, -r * 0.4);
      ctx.lineTo(-r * 0.4, r * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawRobot(ctx, unit, isPlayerControlled, timeSec = performance.now() * 0.001) {
    const pal = getPalette(unit);
    const animState = resolveAnimState(unit, timeSec);
    const pose = computeAnimPose(animState, timeSec, unit);
    const r = unit.radius || 17;
    const hitFlash = unit.hitFlash > 0;

    ctx.save();
    ctx.globalAlpha = pose.alpha;
    ctx.translate(unit.x, unit.y + pose.bobY);

    // Dynamic ground contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42 - pose.bobY * 0.5, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Active selection ring
    if (isPlayerControlled) {
      ctx.save();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shield dome effect (squad Shield Bot or shielded Boss)
    if (unit.shieldTimer > 0 || unit.shielded) {
      ctx.save();
      ctx.strokeStyle = unit.shielded ? 'rgba(255, 42, 85, 0.92)' : 'rgba(56, 189, 248, 0.9)';
      ctx.fillStyle = unit.shielded ? 'rgba(255, 42, 85, 0.14)' : 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Boss Phase 3/4 Rage Aura
    if (unit.isBoss && unit.phase >= 3) {
      ctx.save();
      ctx.strokeStyle = unit.phase === 4 ? 'rgba(255, 209, 102, 0.85)' : 'rgba(255, 0, 68, 0.65)';
      ctx.lineWidth = unit.phase === 4 ? 4 : 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r + (unit.phase === 4 ? 26 : 20), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate((unit.angle || 0) + pose.stagger + pose.lean * 0.25);
    ctx.scale(pose.scale, pose.scale);

    drawThrusterPlume(ctx, r, animState, pal);
    drawArticulatedLegs(ctx, r, pose, pal, hitFlash);

    if (!unit.isEnemy && unit.id === 'assault') {
      drawAssaultUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (!unit.isEnemy && unit.id === 'shield') {
      drawDefenseUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (!unit.isEnemy && unit.id === 'commander') {
      drawSpecialistUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (!unit.isEnemy && unit.id === 'sniper') {
      drawSniperUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (!unit.isEnemy && unit.id === 'medic') {
      drawMedicUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (!unit.isEnemy && unit.id === 'heavy') {
      drawHeavyUnit(ctx, unit, r, pose, pal, hitFlash);
    } else if (unit.isEnemy && window.RobotSquad.EnemyRenderer) {
      window.RobotSquad.EnemyRenderer.drawEnemy(ctx, unit, pose, pal, hitFlash, timeSec);
    } else {
      drawSupportUnit(ctx, unit, r, pose, pal, hitFlash);
    }

    // Destructible Boss Armor Plates & Critical Weak Point
    if (unit.isBoss && unit.armorPlates > 0) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, -0.9, 0.9);
      ctx.stroke();
      if (unit.armorPlates > 1) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 5, Math.PI - 0.9, Math.PI + 0.9);
        ctx.stroke();
      }
    } else if (unit.isBoss && unit.weakPointExposed) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    drawAnimationEffects(ctx, unit, r, animState, timeSec, pal);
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
    drawDefenseUnit,
    drawSpecialistUnit,
    drawSniperUnit,
    drawMedicUnit,
    drawHeavyUnit,
    drawSupportUnit,
    drawRobot
  };
})();
