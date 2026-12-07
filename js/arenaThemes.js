window.RobotSquad = window.RobotSquad || {};

/**
 * Arena Theme Ambient & Particle Presets
 */
window.RobotSquad.ArenaThemes = (() => {
  const PRESETS = {
    1: { ambientColor: '#00f0ff', fogAlpha: 0.08, emberColor: '#38bdf8' },
    2: { ambientColor: '#f59e0b', fogAlpha: 0.10, emberColor: '#fb923c' },
    3: { ambientColor: '#10b981', fogAlpha: 0.11, emberColor: '#34d399' },
    4: { ambientColor: '#00f0ff', fogAlpha: 0.12, emberColor: '#60a5fa' }
  };

  function getPreset(levelId) {
    return PRESETS[levelId] || { ambientColor: '#00f0ff', fogAlpha: 0.08, emberColor: '#ff2a55' };
  }

  return { PRESETS, getPreset };
})();
