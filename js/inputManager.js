window.RobotSquad = window.RobotSquad || {};

/**
 * Unified Desktop, Tablet & Mobile Input Manager
 * Normalizes keyboard, mouse, and virtual touch joystick controls.
 */
window.RobotSquad.InputManager = (() => {
  function normalizeJoystick(dx, dy, maxRadius = 46, deadzone = 0.14) {
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return { x: 0, y: 0, mag: 0 };
    const norm = Math.min(1, dist / Math.max(1, maxRadius));
    if (norm < deadzone) return { x: 0, y: 0, mag: 0 };
    const scaled = (norm - deadzone) / (1 - deadzone);
    return {
      x: (dx / dist) * scaled,
      y: (dy / dist) * scaled,
      mag: scaled
    };
  }

  function resolveMoveVector(keys, touch) {
    let mx = 0;
    let my = 0;
    if (keys && (keys.KeyW || keys.ArrowUp)) my -= 1;
    if (keys && (keys.KeyS || keys.ArrowDown)) my += 1;
    if (keys && (keys.KeyA || keys.ArrowLeft)) mx -= 1;
    if (keys && (keys.KeyD || keys.ArrowRight)) mx += 1;

    if (mx === 0 && my === 0 && touch && touch.active) {
      mx = touch.dx || 0;
      my = touch.dy || 0;
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    return { x: mx, y: my };
  }

  function resolveAimAngle(unit, mouseWorld, touch, enemies) {
    if (!unit) return 0;
    if (touch && touch.active && enemies && enemies.length) {
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e || e.hp <= 0 || e.stealthed) continue;
        const d = Math.hypot(e.x - unit.x, e.y - unit.y);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
      if (best && bestDist < 720) {
        return Math.atan2(best.y - unit.y, best.x - unit.x);
      }
      if (Math.hypot(touch.dx || 0, touch.dy || 0) > 0.15) {
        return Math.atan2(touch.dy, touch.dx);
      }
    }
    if (mouseWorld) {
      return Math.atan2(mouseWorld.y - unit.y, mouseWorld.x - unit.x);
    }
    return unit.angle || 0;
  }

  return {
    normalizeJoystick,
    resolveMoveVector,
    resolveAimAngle
  };
})();
