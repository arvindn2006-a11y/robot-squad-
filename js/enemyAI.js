window.RobotSquad = window.RobotSquad || {};

/**
 * Modular Enemy AI Steering & Attack Decision Profiles
 */
window.RobotSquad.EnemyAI = (() => {
  function computeSteering(enemy, target, timeSec = 0) {
    if (!enemy || !target || enemy.stunTimer > 0) {
      return { vx: 0, vy: 0, angle: enemy ? (enemy.angle || 0) : 0, shouldFire: false };
    }
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const angle = Math.atan2(dy, dx);
    const spd = enemy.speed || 120;
    const range = enemy.range || 300;
    const ai = enemy.ai || 'shooter';

    let vx = 0;
    let vy = 0;
    let shouldFire = false;

    if (ai === 'turret') {
      shouldFire = dist <= range;
    } else if (ai === 'chaser' || ai === 'bomber' || ai === 'hunterBot') {
      vx = nx * spd;
      vy = ny * spd;
      shouldFire = dist <= range;
    } else if (ai === 'kiter') {
      if (dist > range * 0.85) {
        vx = nx * spd;
        vy = ny * spd;
      } else if (dist < range * 0.45) {
        vx = -nx * spd * 0.85;
        vy = -ny * spd * 0.85;
      }
      shouldFire = dist <= range;
    } else if (ai === 'flanker' || ai === 'interceptor') {
      const strafeDir = Math.sin(timeSec * 1.8 + (enemy.x || 0) * 0.01) >= 0 ? 1 : -1;
      const perpX = -ny * strafeDir;
      const perpY = nx * strafeDir;
      const approach = dist > range * 0.72 ? 0.65 : 0.1;
      vx = (nx * approach + perpX * 0.75) * spd;
      vy = (ny * approach + perpY * 0.75) * spd;
      shouldFire = dist <= range;
    } else {
      if (dist > range * 0.75) {
        vx = nx * spd;
        vy = ny * spd;
      }
      shouldFire = dist <= range;
    }

    return { vx, vy, angle, shouldFire };
  }

  return {
    computeSteering
  };
})();
