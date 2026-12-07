window.RobotSquad = window.RobotSquad || {};

/**
 * Mobile & Tablet Touch Gesture Recognizer
 */
window.RobotSquad.TouchGestures = (() => {
  function detectDoubleTap(prevTimeMs, nowTimeMs, thresholdMs = 280) {
    if (!prevTimeMs || !nowTimeMs) return false;
    const diff = nowTimeMs - prevTimeMs;
    return diff > 0 && diff <= thresholdMs;
  }

  function detectSwipeDirection(dx, dy, minDist = 36) {
    if (Math.hypot(dx, dy) < minDist) return null;
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? 'right' : 'left';
    }
    return dy > 0 ? 'down' : 'up';
  }

  return { detectDoubleTap, detectSwipeDirection };
})();
