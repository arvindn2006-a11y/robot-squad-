window.RobotSquad = window.RobotSquad || {};

/**
 * Sector Tactical Modifiers & Environmental Buffs
 */
window.RobotSquad.LevelModifiers = (() => {
  const MODIFIERS = {
    1: { id: 'trainingBoost', name: 'CADET CALIBRATION', energyRegenMult: 1.15, dmgMult: 1.0, speedMult: 1.05 },
    2: { id: 'solarSurge', name: 'SOLAR SURGE', energyRegenMult: 1.0, dmgMult: 1.1, speedMult: 1.0 },
    3: { id: 'stealthProtocol', name: 'INFILTRATION PROTOCOL', energyRegenMult: 1.1, dmgMult: 1.0, speedMult: 1.12 },
    4: { id: 'aegisGrid', name: 'AEGIS CORE GRID', energyRegenMult: 1.2, dmgMult: 1.05, speedMult: 1.0 }
  };

  function getForLevel(levelId) {
    return MODIFIERS[levelId] || { id: 'standard', name: 'STANDARD OPS', energyRegenMult: 1.0, dmgMult: 1.0, speedMult: 1.0 };
  }

  return { MODIFIERS, getForLevel };
})();
