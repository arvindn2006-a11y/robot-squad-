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

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  function computeStarRating({ aliveRatio = 1, coreHpRatio = 1, elapsedSec = 60, parSec = 140 }) {
    let stars = 1;
    if (aliveRatio >= 0.66 && coreHpRatio >= 0.4) stars++;
    if (aliveRatio >= 1 && coreHpRatio >= 0.75 && elapsedSec <= parSec) stars++;
    return Math.max(1, Math.min(3, stars));
  }

  function computeRewards(levelCfg, stars, runCoins = 0, runMats = 0, ngPlus = false) {
    const starMult = stars === 3 ? 1.25 : stars === 2 ? 1.1 : 1.0;
    const ngMult = ngPlus ? 1.4 : 1.0;
    const baseCoins = (levelCfg && levelCfg.rewardCoins) || 50;
    const baseMats = (levelCfg && levelCfg.rewardMats) || 2;
    return {
      coins: Math.round((baseCoins * starMult + runCoins) * ngMult),
      mats: Math.round((baseMats + runMats) * ngMult)
    };
  }

  return {
    computeDamage,
    circleIntersectsRect,
    computeStarRating,
    computeRewards
  };
})();
