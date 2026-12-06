window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Entities = (() => {
  function drawBar(ctx, x, y, w, h, ratio, fill, bg = 'rgba(0,0,0,0.65)') {
    ctx.fillStyle = bg;
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * Math.max(0, Math.min(1, ratio))), h - 2);
  }

  function drawRobotSprite(ctx, unit, isPlayerControlled) {
    ctx.save();
    if (unit.stealthed) ctx.globalAlpha = 0.18;
    ctx.translate(unit.x, unit.y);

    // Active selection ring
    if (isPlayerControlled) {
      ctx.save();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, unit.radius + 9, 0, Math.PI * 2);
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
      ctx.arc(0, 0, unit.radius + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Boss Phase 3/4 Rage & Final Form Aura
    if (unit.isBoss && unit.phase >= 3) {
      ctx.save();
      ctx.strokeStyle = unit.phase === 4 ? 'rgba(255, 209, 102, 0.85)' : 'rgba(255, 0, 68, 0.65)';
      ctx.lineWidth = unit.phase === 4 ? 4 : 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, unit.radius + (unit.phase === 4 ? 26 : 20), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rotate body toward aim angle
    ctx.rotate(unit.angle);

    const r = unit.radius;
    const hitFlash = unit.hitFlash > 0;
    const skinColors = {
      cobalt: '#3b82f6', emerald: '#10b981', amber: '#f59e0b',
      crimson: '#ff2a55', violet: '#a855f7', gold: '#ffd166',
      omega: '#00f0ff', solar: '#fb923c', omegaCommander: '#fde047',
      ancientGold: '#eab308', frostBite: '#7dd3fc', nuclearNeon: '#84cc16',
      alienPrism: '#22d3ee', voidShadow: '#9333ea', mirrorChrome: '#f472b6',
      colossusJade: '#10b981', omegaRebornSkin: '#ff0044', apocalypseSkin: '#ef4444',
      godMachineSkin: '#fde047'
    };
    const neonHex = unit.neonColorHex || null;
    const baseColor = (!unit.isEnemy && neonHex) ? neonHex : (!unit.isEnemy && unit.skin && skinColors[unit.skin]) ? skinColors[unit.skin] : unit.color;
    const bodyColor = hitFlash ? '#ffffff' : baseColor;

    // Thruster flame when moving
    if (Math.hypot(unit.vx, unit.vy) > 25) {
      ctx.fillStyle = unit.isEnemy ? 'rgba(255, 80, 40, 0.75)' : 'rgba(0, 240, 255, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-r + 2, -5);
      ctx.lineTo(-r - 9 - Math.random() * 5, 0);
      ctx.lineTo(-r + 2, 5);
      ctx.closePath();
      ctx.fill();
    }

    // Shoulder pads / treads
    ctx.fillStyle = '#141e33';
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.95, r * 1.4, r * 0.42, 4);
    ctx.roundRect(-r * 0.85, r * 0.53, r * 1.4, r * 0.42, 4);
    ctx.fill();
    ctx.stroke();

    // Weapon barrel(s)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 1.5;
    if (unit.weaponType === 'cannon' || unit.id === 'heavyMech' || unit.id === 'goliathBoss' || unit.id === 'megaDestroyer') {
      ctx.fillRect(r * 0.3, -r * 0.55, r * 0.95, 5);
      ctx.fillRect(r * 0.3, r * 0.55 - 5, r * 0.95, 5);
    } else if (unit.weaponType === 'rail' || unit.id === 'sniperDrone') {
      ctx.fillRect(r * 0.25, -2.5, r * 1.35, 5);
      ctx.fillStyle = bodyColor;
      ctx.fillRect(r * 0.9, -1.5, r * 0.7, 3);
    } else {
      ctx.fillRect(r * 0.35, -3.5, r * 0.9, 7);
    }

    // Main armored torso
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (unit.isBoss) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r * 0.92;
        const py = Math.sin(a) * r * 0.92;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    // Glowing Visor / Core Eye
    ctx.fillStyle = hitFlash ? '#ffffff' : bodyColor;
    ctx.shadowColor = bodyColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(r * 0.12, -r * 0.35, r * 0.42, r * 0.7, 3);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Class emblem for Shield Bot front barrier
    if (unit.id === 'shield') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, -0.75, 0.75);
      ctx.stroke();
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

    ctx.restore();

    // World-space health bar (for damaged units or enemies)
    if (unit.hp < unit.maxHp || unit.isEnemy) {
      const barW = unit.isBoss ? 76 : 34;
      drawBar(
        ctx,
        unit.x,
        unit.y - unit.radius - 13,
        barW,
        5,
        unit.hp / unit.maxHp,
        unit.isEnemy ? '#ff2a55' : '#00ff9d'
      );
    }
  }

  function drawCore(ctx, core) {
    if (!core) return;
    ctx.save();
    ctx.translate(core.x, core.y);
    const pulse = 0.88 + Math.sin(performance.now() * 0.005) * 0.12;

    // Outer energy ring
    ctx.strokeStyle = core.shieldTimer > 0 ? 'rgba(56, 189, 248, 0.95)' : 'rgba(0, 240, 255, 0.55)';
    ctx.lineWidth = core.shieldTimer > 0 ? 5 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius + (core.shieldTimer > 0 ? 24 : 14 * pulse), 0, Math.PI * 2);
    ctx.stroke();

    if (core.shieldTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, core.radius + 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Base pedestal
    ctx.fillStyle = '#0f223d';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner glowing crystal
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius * 0.45 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
    drawBar(ctx, core.x, core.y - core.radius - 16, 68, 7, core.hp / core.maxHp, '#00f0ff');
  }

  function drawStructure(ctx, s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    const pulse = 0.9 + Math.sin(performance.now() * 0.006) * 0.1;

    if (s.kind === 'cage') {
      // Energy Prison Cage with trapped bot silhouette
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-24, -24, 48, 48, 8);
      ctx.fill();
      ctx.stroke();

      // Trapped bot icon
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      // Laser bars
      ctx.strokeStyle = 'rgba(255, 42, 85, 0.75)';
      ctx.lineWidth = 2;
      for (let bx = -14; bx <= 14; bx += 14) {
        ctx.beginPath();
        ctx.moveTo(bx, -22);
        ctx.lineTo(bx, 22);
        ctx.stroke();
      }
    } else if (s.kind === 'spawner') {
      ctx.fillStyle = '#2a1215';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(249, 115, 22, ${0.4 + 0.3 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.52, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'barrier') {
      // Destructible industrial enemy barrier
      const hw = (s.w || 68) / 2;
      const hh = (s.h || 32) / 2;
      ctx.fillStyle = '#26131c';
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, hw * 2, hh * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Hazard diagonal stripes
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 3;
      for (let bx = -hw + 10; bx < hw - 6; bx += 14) {
        ctx.beginPath();
        ctx.moveTo(bx, -hh + 4);
        ctx.lineTo(bx + 8, hh - 4);
        ctx.stroke();
      }
      ctx.restore();
      drawBar(ctx, s.x, s.y - hh - 12, 52, 5, s.hp / s.maxHp, '#f59e0b');
      return;
    } else if (s.kind === 'chamber') {
      // Animated locked prison chamber
      const open = s.doorAnim || 0; // 0 = locked, 1 = open
      ctx.fillStyle = s.unlocked ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 42, 85, 0.12)';
      ctx.strokeStyle = s.unlocked ? '#10b981' : '#ff2a55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-26, -26, 52, 52, 8);
      ctx.fill();
      ctx.stroke();

      // Captured friendly bot inside
      if (!s.rescued) {
        ctx.fillStyle = '#00f0ff';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sliding animated prison door bars
      if (open < 0.98) {
        const slide = open * 24;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
        ctx.fillRect(-22, -22, 22 - slide * 0.9, 44);
        ctx.fillRect(slide * 0.9, -22, 22 - slide * 0.9, 44);
        ctx.strokeStyle = '#ff2a55';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -22 + slide);
        ctx.lineTo(-8, 22 - slide);
        ctx.moveTo(8, -22 + slide);
        ctx.lineTo(8, 22 - slide);
        ctx.stroke();
      }

      ctx.restore();
      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = s.rescued ? '#10b981' : s.unlocked ? '#00f0ff' : '#ff8fa3';
      ctx.fillText(s.rescued ? 'RESCUED' : s.unlocked ? 'UNLOCKED' : 'LOCKED', s.x, s.y - 32);
      ctx.restore();
      return;
    } else if (s.kind === 'terminal') {
      // Hackable Security Terminal
      const col = s.hacked ? '#10b981' : '#00f0ff';
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.fillRect(-11, -8, 22, 10);
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(s.hacked ? 'HACKED' : '[HACK]', s.x, s.y - 20);
      ctx.restore();
      return;
    } else if (s.kind === 'repairStation' || s.kind === 'shieldStation') {
      const isRepair = s.kind === 'repairStation';
      const col = isRepair ? '#00ff9d' : '#38bdf8';
      ctx.fillStyle = isRepair ? 'rgba(0, 255, 157, 0.12)' : 'rgba(56, 189, 248, 0.12)';
      ctx.strokeStyle = s.cd > 0 ? 'rgba(255,255,255,0.25)' : col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = s.cd > 0 ? '#8ba0c2' : col;
      ctx.fillText(s.cd > 0 ? `COOLDOWN ${Math.ceil(s.cd)}s` : (isRepair ? 'REPAIR CORE' : 'CORE SHIELD'), s.x, s.y - s.radius - 8);
      ctx.restore();
      return;
    } else if (s.kind === 'generator') {
      ctx.fillStyle = '#240f36';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(192, 132, 252, ${0.45 + 0.3 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawBar(ctx, s.x, s.y - s.radius - 14, 54, 6, s.hp / s.maxHp, '#c084fc');
      return;
    } else if (s.kind === 'powerSwitch') {
      const off = s.disabled;
      const col = off ? '#10b981' : '#f59e0b';
      ctx.fillStyle = '#1e1b18';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-22, -16, 44, 32, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(off ? 'POWER DISABLED' : 'POWER SWITCH', s.x, s.y - 24);
      ctx.restore();
      return;
    } else if (s.kind === 'commTower') {
      const on = s.activated;
      const col = on ? '#10b981' : '#c084fc';
      ctx.fillStyle = '#141229';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 8 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(on ? 'TOWER ONLINE' : 'ACTIVATE TOWER', s.x, s.y - s.radius - 10);
      ctx.restore();
      return;
    } else if (s.kind === 'barrel') {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    } else if (s.kind === 'secSystem') {
      ctx.fillStyle = '#1e1b2e';
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-20, -20, 40, 40, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff2a55';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
      drawBar(ctx, s.x, s.y - 28, 48, 5, s.hp / s.maxHp, '#ff2a55');
      return;
    } else if (s.kind === 'weaponStorage') {
      ctx.fillStyle = '#2b1218';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-34, -24, 68, 48, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      drawBar(ctx, s.x, s.y - 32, 64, 6, s.hp / s.maxHp, '#f59e0b');
      return;
    } else if (s.kind === 'commandComputer') {
      const col = s.hacked ? '#10b981' : '#00f0ff';
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-28, -20, 56, 40, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.globalAlpha = 0.35 + 0.25 * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(s.hacked ? 'CMD HACKED' : 'CENTRAL COMMAND', s.x, s.y - 28);
      ctx.restore();
      return;
    } else if (s.kind === 'commandVehicle') {
      ctx.fillStyle = '#291218';
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-34, -20, 68, 40, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f97316';
      ctx.fillRect(-14, -10, 28, 20);
      ctx.restore();
      drawBar(ctx, s.x, s.y - 28, 64, 6, s.hp / s.maxHp, '#ff2a55');
      return;
    } else if (s.kind === 'controlPoint') {
      const done = s.captured;
      const pct = Math.min(1, (s.progress || 0) / 100);
      ctx.fillStyle = done ? 'rgba(16, 185, 129, 0.16)' : 'rgba(56, 189, 248, 0.10)';
      ctx.strokeStyle = done ? '#10b981' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!done && pct > 0) {
        ctx.strokeStyle = '#00ff9d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius - 6, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = done ? '#10b981' : '#38bdf8';
      ctx.fillText(done ? 'CAPTURED' : `CAPTURE ${Math.round(pct * 100)}%`, s.x, s.y - s.radius - 10);
      ctx.restore();
      return;
    } else if (s.kind === 'omegaSwitch') {
      const off = s.disabled;
      const col = off ? '#10b981' : '#ff0044';
      ctx.fillStyle = '#1b0b18';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-24, -18, 48, 36, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(off ? 'OMEGA SHIELD OFF' : 'DISABLE OMEGA SHIELD', s.x, s.y - 26);
      ctx.restore();
      return;
    } else if (s.kind === 'hq') {
      ctx.fillStyle = '#2b0917';
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * s.radius;
        const py = Math.sin(a) * s.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff2a55';
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.38 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
    drawBar(ctx, s.x, s.y - s.radius - 14, 56, 6, s.hp / s.maxHp, s.kind === 'cage' ? '#10b981' : '#ff2a55');
  }

  function drawPickup(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(performance.now() * 0.006 + p.x) * 3);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.type === 'mat') {
      ctx.moveTo(0, -9);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-8, 0);
      ctx.closePath();
    } else if (p.type === 'hp') {
      ctx.roundRect(-8, -8, 16, 16, 4);
    } else {
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawMovingLaser(ctx, laser) {
    ctx.save();
    // Laser beam glow
    ctx.strokeStyle = 'rgba(255, 42, 85, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(laser.x1, laser.y1);
    ctx.lineTo(laser.x2, laser.y2);
    ctx.stroke();

    // Core beam
    ctx.strokeStyle = '#ff2a55';
    ctx.shadowColor = '#ff2a55';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(laser.x1, laser.y1);
    ctx.lineTo(laser.x2, laser.y2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Emitter nodes
    [
      { x: laser.x1, y: laser.y1 },
      { x: laser.x2, y: laser.y2 }
    ].forEach((pt) => {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawCamera(ctx, camObj) {
    ctx.save();
    ctx.translate(camObj.x, camObj.y);
    // Vision cone
    ctx.fillStyle = camObj.alertTimer > 0 ? 'rgba(255, 42, 85, 0.28)' : 'rgba(245, 158, 11, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, camObj.range, camObj.angle - 0.35, camObj.angle + 0.35);
    ctx.closePath();
    ctx.fill();

    // Camera housing
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = camObj.alertTimer > 0 ? '#ff2a55' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawLaserTrap(ctx, trap) {
    ctx.save();
    const active = trap.active;
    if (active) {
      ctx.strokeStyle = 'rgba(255, 42, 85, 0.35)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(trap.x1, trap.y1);
      ctx.lineTo(trap.x2, trap.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(trap.x1, trap.y1);
      ctx.lineTo(trap.x2, trap.y2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trap.x1, trap.y1);
      ctx.lineTo(trap.x2, trap.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawEscapeZone(ctx, zone) {
    if (!zone || !zone.active) return;
    ctx.save();
    ctx.translate(zone.x, zone.y);
    const pulse = 0.88 + Math.sin(performance.now() * 0.008) * 0.12;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, zone.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#10b981';
    ctx.fillText('ESCAPE EXIT', 0, -zone.radius - 10);
    ctx.restore();
  }

  function drawAllyTurret(ctx, t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    const disabled = t.disabledTimer > 0;
    ctx.fillStyle = '#0f223d';
    ctx.strokeStyle = disabled ? '#a855f7' : '#00f0ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(t.angle || 0);
    ctx.fillStyle = disabled ? '#6b21a8' : '#38bdf8';
    ctx.fillRect(4, -3.5, 18, 7);
    ctx.restore();

    if (disabled) {
      ctx.save();
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c084fc';
      ctx.fillText('HACKED!', t.x, t.y - 24);
      ctx.restore();
    }
  }

  function drawShockwave(ctx, sw) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color || '#ff2a55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawConveyorBelt(ctx, belt) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.fillRect(belt.x, belt.y, belt.w, belt.h);
    ctx.strokeRect(belt.x, belt.y, belt.w, belt.h);

    // Animated directional chevrons
    const t = (performance.now() * 0.06) % 32;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 2.5;
    if (belt.vx !== 0) {
      const dir = belt.vx > 0 ? 1 : -1;
      for (let x = belt.x + 16; x < belt.x + belt.w - 12; x += 32) {
        const cx = x + (dir > 0 ? t - 16 : 16 - t);
        if (cx < belt.x + 6 || cx > belt.x + belt.w - 6) continue;
        const cy = belt.y + belt.h / 2;
        ctx.beginPath();
        ctx.moveTo(cx - dir * 8, cy - 10);
        ctx.lineTo(cx + dir * 6, cy);
        ctx.lineTo(cx - dir * 8, cy + 10);
        ctx.stroke();
      }
    } else {
      const dir = belt.vy > 0 ? 1 : -1;
      for (let y = belt.y + 16; y < belt.y + belt.h - 12; y += 32) {
        const cy = y + (dir > 0 ? t - 16 : 16 - t);
        if (cy < belt.y + 6 || cy > belt.y + belt.h - 6) continue;
        const cx = belt.x + belt.w / 2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - dir * 8);
        ctx.lineTo(cx, cy + dir * 6);
        ctx.lineTo(cx + 10, cy - dir * 8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCrusher(ctx, cr) {
    ctx.save();
    const active = cr.active;
    ctx.fillStyle = active ? 'rgba(255, 42, 85, 0.38)' : 'rgba(245, 158, 11, 0.12)';
    ctx.strokeStyle = active ? '#ff2a55' : '#f59e0b';
    ctx.lineWidth = active ? 3 : 2;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
    ctx.strokeRect(cr.x, cr.y, cr.w, cr.h);

    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#fff' : '#fbbf24';
    ctx.fillText(active ? 'CRUSH!' : 'CRUSHER', cr.x + cr.w / 2, cr.y + cr.h / 2 + 4);
    ctx.restore();
  }

  function drawReviveBeacon(ctx, u) {
    ctx.save();
    ctx.translate(u.x, u.y);
    const pulse = 0.85 + Math.sin(performance.now() * 0.008) * 0.15;
    ctx.strokeStyle = '#00ff9d';
    ctx.fillStyle = 'rgba(0, 255, 157, 0.18)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00ff9d';
    ctx.fillText('REVIVE', 0, -26);
    ctx.restore();
  }

  function drawWeatherRain(ctx, cw, ch) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.2;
    const t = performance.now() * 0.45;
    ctx.beginPath();
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 173 + t * 0.4) % cw);
      const ry = ((i * 97 + t * 1.3) % ch);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
    ctx.restore();
  }

  return {
    drawRobotSprite,
    drawCore,
    drawStructure,
    drawPickup,
    drawMovingLaser,
    drawCamera,
    drawLaserTrap,
    drawEscapeZone,
    drawAllyTurret,
    drawShockwave,
    drawConveyorBelt,
    drawCrusher,
    drawReviveBeacon,
    drawWeatherRain
  };
})();
