window.RobotSquad = window.RobotSquad || {};

/**
 * Squad Special Abilities & Synergy Effects
 */
window.RobotSquad.SquadAbilities = (() => {
  function applyOverdrive(unit, squad, duration = 4.0) {
    let affected = 0;
    (squad || []).forEach((u) => {
      if (!u || u.dead) return;
      u.boostTimer = Math.max(u.boostTimer || 0, duration);
      affected++;
    });
    return affected;
  }

  function applyAegisDome(caster, squad, radius = 210, duration = 4.5) {
    const bonus = (caster && caster.shieldBonus) || 0;
    let shielded = 0;
    (squad || []).forEach((u) => {
      if (!u || u.dead) return;
      if (Math.hypot(u.x - caster.x, u.y - caster.y) <= radius) {
        u.shieldTimer = Math.max(u.shieldTimer || 0, duration + bonus);
        shielded++;
      }
    });
    return shielded;
  }

  function applyNanoHeal(caster, squad, core = null, healAmount = 55) {
    let healed = 0;
    (squad || []).forEach((u) => {
      if (!u || u.dead) return;
      u.hp = Math.min(u.maxHp, u.hp + healAmount);
      healed++;
    });
    if (core && core.hp > 0) {
      core.hp = Math.min(core.maxHp, core.hp + Math.round(healAmount * 0.8));
    }
    return healed;
  }

  function applyEmpSlam(caster, enemies, radius = 190, damage = 75, stunSec = 2.2) {
    let hitCount = 0;
    (enemies || []).forEach((e) => {
      if (!e || e.hp <= 0) return;
      if (Math.hypot(e.x - caster.x, e.y - caster.y) <= radius) {
        e.hp -= damage;
        e.stunTimer = Math.max(e.stunTimer || 0, stunSec);
        e.hitFlash = 0.14;
        hitCount++;
      }
    });
    return hitCount;
  }

  return {
    applyOverdrive,
    applyAegisDome,
    applyNanoHeal,
    applyEmpSlam
  };
})();
