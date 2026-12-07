window.RobotSquad = window.RobotSquad || {};

/**
 * Weapon Visual Style & Projectile Trail Modifiers
 */
window.RobotSquad.WeaponEffects = (() => {
  const STYLES = {
    std: { color: null, speedMult: 1.0, radiusBonus: 0 },
    plasma: { color: '#38bdf8', speedMult: 1.06, radiusBonus: 1 },
    railcore: { color: '#00ff9d', speedMult: 1.15, radiusBonus: 0 },
    hyper: { color: '#f43f5e', speedMult: 1.12, radiusBonus: 1 },
    ancientBeam: { color: '#eab308', speedMult: 1.1, radiusBonus: 1 },
    cryoLance: { color: '#7dd3fc', speedMult: 1.14, radiusBonus: 1 },
    alienDisruptor: { color: '#22d3ee', speedMult: 1.16, radiusBonus: 1.5 },
    voidReaper: { color: '#c084fc', speedMult: 1.18, radiusBonus: 1.5 },
    godCannon: { color: '#fde047', speedMult: 1.22, radiusBonus: 2 }
  };

  function getStyle(weaponId) {
    return STYLES[weaponId] || STYLES.std;
  }

  return { STYLES, getStyle };
})();
