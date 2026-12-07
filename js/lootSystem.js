window.RobotSquad = window.RobotSquad || {};

/**
 * Battlefield Pickup & Loot Drop System
 */
window.RobotSquad.LootSystem = (() => {
  const DROP_TYPES = ['health', 'energy', 'coin', 'material', 'shield'];

  function rollDrop(enemy, rng = Math.random) {
    if (!enemy) return null;
    if (enemy.isBoss) {
      return { type: 'material', value: 2, color: '#b565ff', radius: 11 };
    }
    const r = rng();
    if (r < 0.14) return { type: 'health', value: 28, color: '#00ff9d', radius: 9 };
    if (r < 0.26) return { type: 'energy', value: 25, color: '#00f0ff', radius: 9 };
    if (r < 0.34) return { type: 'shield', value: 2.5, color: '#38bdf8', radius: 9 };
    if (r < 0.50) return { type: 'coin', value: 12, color: '#ffd166', radius: 8 };
    return null;
  }

  function applyPickup(unit, pickup) {
    if (!unit || !pickup || unit.dead) return false;
    if (pickup.type === 'health') {
      unit.hp = Math.min(unit.maxHp, unit.hp + pickup.value);
      return true;
    }
    if (pickup.type === 'energy') {
      unit.energy = Math.min(unit.maxEnergy, unit.energy + pickup.value);
      return true;
    }
    if (pickup.type === 'shield') {
      unit.shieldTimer = Math.max(unit.shieldTimer || 0, pickup.value);
      return true;
    }
    return true;
  }

  return { DROP_TYPES, rollDrop, applyPickup };
})();
