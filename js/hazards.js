window.RobotSquad = window.RobotSquad || {};

/**
 * Dynamic Battlefield Hazards & Environment Telemetry
 * Handles moving lasers, crusher slam cycles, conveyor belts,
 * and extraction zone beacons.
 */
window.RobotSquad.Hazards = (() => {
  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function isLaserActive(laser, timeSec) {
    if (laser.alwaysOn) return true;
    const period = laser.period || 3.4;
    const duty = laser.duty || 0.55;
    return ((timeSec + (laser.phase || 0)) % period) / period < duty;
  }

  function checkLaserHit(unit, laser, timeSec) {
    if (!unit || unit.dead || !isLaserActive(laser, timeSec)) return false;
    const d = pointToSegmentDist(unit.x, unit.y, laser.x1, laser.y1, laser.x2, laser.y2);
    return d <= (unit.radius || 16) + (laser.thickness || 5);
  }

  function applyConveyorForce(unit, belt, dt) {
    if (!unit || !belt || unit.dead) return false;
    if (unit.x >= belt.x && unit.x <= belt.x + belt.w && unit.y >= belt.y && unit.y <= belt.y + belt.h) {
      const speed = belt.speed || 95;
      unit.x += (belt.dx || 0) * speed * dt;
      unit.y += (belt.dy || 0) * speed * dt;
      return true;
    }
    return false;
  }

  function getCrusherState(crusher, timeSec) {
    const period = crusher.period || 3.0;
    const phase = ((timeSec + (crusher.phase || 0)) % period) / period;
    const slamming = phase >= 0.72 && phase <= 0.92;
    const warning = phase >= 0.48 && phase < 0.72;
    return { phase, slamming, warning };
  }

  function drawLaserHazard(ctx, laser, timeSec) {
    const active = isLaserActive(laser, timeSec);
    ctx.save();
    ctx.strokeStyle = active ? '#ff2a55' : 'rgba(255, 42, 85, 0.22)';
    ctx.lineWidth = active ? (laser.thickness || 5) : 1.5;
    if (active) {
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = 14;
    } else {
      ctx.setLineDash([6, 6]);
    }
    ctx.beginPath();
    ctx.moveTo(laser.x1, laser.y1);
    ctx.lineTo(laser.x2, laser.y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawExtractionBeacon(ctx, zone, timeSec) {
    if (!zone) return;
    const pulse = (timeSec * 1.4) % 1;
    ctx.save();
    ctx.strokeStyle = '#00ff9d';
    ctx.fillStyle = 'rgba(0, 255, 157, 0.10)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.r || 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = 1 - pulse;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, (zone.r || 72) * (0.35 + pulse * 0.65), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  return {
    pointToSegmentDist,
    isLaserActive,
    checkLaserHit,
    applyConveyorForce,
    getCrusherState,
    drawLaserHazard,
    drawExtractionBeacon
  };
})();
