window.RobotSquad = window.RobotSquad || {};

/**
 * Adaptive Frame-Time & Particle Budget Monitor
 * Keeps rendering smooth on mobile, tablet, and desktop browsers.
 */
window.RobotSquad.PerformanceMonitor = (() => {
  const SAMPLE_SIZE = 30;
  let frameTimes = [];

  function reset() {
    frameTimes = [];
  }

  function recordFrame(dtSec) {
    if (!dtSec || dtSec <= 0) return;
    frameTimes.push(dtSec);
    if (frameTimes.length > SAMPLE_SIZE) frameTimes.shift();
  }

  function getAverageFps() {
    if (!frameTimes.length) return 60;
    const avgDt = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
    return Math.min(144, Math.max(1, Math.round(1 / avgDt)));
  }

  function getQualityScale() {
    const fps = getAverageFps();
    if (fps < 28) return 0.5;
    if (fps < 45) return 0.75;
    return 1.0;
  }

  return {
    reset,
    recordFrame,
    getAverageFps,
    getQualityScale
  };
})();
