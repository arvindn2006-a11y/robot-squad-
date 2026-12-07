window.RobotSquad = window.RobotSquad || {};

/**
 * Pure Combat, Collision & Progression Math
 * Deterministic calculations for damage, crit, shields, stars, and rewards.
 */
window.RobotSquad.CombatMath = (() => {
  function computeDamage(baseDamage, opts = {}) {
    const {
      critChance = 0,
      critMult = 1.75,
      dmgReduction = 0,
      shieldActive = false,
      combo = 1,
      rng = Math.random
    } = opts;

    const isCrit = critChance > 0 && rng() < critChance;
    const comboMult = 1 + Math.min(0.5, Math.max(0, (combo - 1) * 0.05));
    let raw = baseDamage * (isCrit ? critMult : 1) * comboMult;
    raw *= Math.max(0.25, 1 - Math.min(0.75, dmgReduction));
    if (shieldActive) raw *= 0.35;
    return {
      damage: Math.max(1, Math.round(raw)),
      isCrit
    };
  }

  return {
    computeDamage
  };
})();
