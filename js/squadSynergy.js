window.RobotSquad = window.RobotSquad || {};

/**
 * 3-Robot Squad Synergy & Combo Escalation Engine
 */
window.RobotSquad.SquadSynergy = (() => {
  function evaluateSynergy(squad = []) {
    const aliveIds = new Set(squad.filter((u) => u && !u.dead).map((u) => u.id));
    const hasAssault = aliveIds.has('assault');
    const hasDefense = aliveIds.has('shield');
    const hasSpecialist = aliveIds.has('commander');

    const fullTrio = hasAssault && hasDefense && hasSpecialist;
    return {
      fullTrio,
      damageBonus: fullTrio ? 0.12 : (hasAssault ? 0.05 : 0),
      armorBonus: fullTrio ? 0.10 : (hasDefense ? 0.05 : 0),
      energyRegenBonus: fullTrio ? 2.5 : (hasSpecialist ? 1.2 : 0),
      label: fullTrio ? 'TRIO SYNERGY ACTIVE' : aliveIds.size >= 2 ? 'DUO LINK' : 'SOLO UNIT'
    };
  }

  function getComboTier(combo = 1) {
    if (combo >= 10) return { tier: 'OMEGA', mult: 1.5, color: '#fde047' };
    if (combo >= 6) return { tier: 'OVERDRIVE', mult: 1.3, color: '#ff2a55' };
    if (combo >= 3) return { tier: 'SURGE', mult: 1.15, color: '#00f0ff' };
    return { tier: 'BASE', mult: 1.0, color: '#e2e8f0' };
  }

  return {
    evaluateSynergy,
    getComboTier
  };
})();
