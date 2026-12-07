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

  return {
    pointToSegmentDist,
    isLaserActive,
    checkLaserHit
  };
})();
