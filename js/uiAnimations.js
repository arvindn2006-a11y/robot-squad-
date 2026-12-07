window.RobotSquad = window.RobotSquad || {};

/**
 * UI Micro-Interactions & Stat Rollup Animations
 */
window.RobotSquad.UIAnimations = (() => {
  function interpolateValue(from, to, progress) {
    const t = Math.max(0, Math.min(1, progress));
    const eased = 1 - Math.pow(1 - t, 3);
    return Math.round(from + (to - from) * eased);
  }

  function formatDuration(sec) {
    const total = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function pulseElement(el) {
    if (!el || !el.classList) return;
    el.classList.remove('ui-pulse');
    void el.offsetWidth;
    el.classList.add('ui-pulse');
  }

  return {
    interpolateValue,
    formatDuration,
    pulseElement
  };
})();
