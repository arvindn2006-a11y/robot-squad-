window.RobotSquad = window.RobotSquad || {};

/**
 * Combat Run Analytics & Performance Telemetry
 */
window.RobotSquad.Telemetry = (() => {
  let run = createEmpty();

  function createEmpty() {
    return {
      damageDealt: 0,
      damageTaken: 0,
      healingDone: 0,
      shotsFired: 0,
      shotsHit: 0,
      critsLanded: 0,
      specialsUsed: 0
    };
  }

  function reset() {
    run = createEmpty();
  }

  function recordShot() { run.shotsFired++; }
  function recordHit(dmg, isCrit = false) {
    run.shotsHit++;
    run.damageDealt += Math.max(0, Math.round(dmg || 0));
    if (isCrit) run.critsLanded++;
  }
  function recordDamageTaken(dmg) { run.damageTaken += Math.max(0, Math.round(dmg || 0)); }
  function recordHeal(amt) { run.healingDone += Math.max(0, Math.round(amt || 0)); }
  function recordSpecial() { run.specialsUsed++; }

  function getSummary(elapsedSec = 1) {
    const sec = Math.max(1, elapsedSec);
    const accuracy = run.shotsFired > 0 ? Math.round((run.shotsHit / run.shotsFired) * 100) : 0;
    const dps = Math.round(run.damageDealt / sec);
    return {
      ...run,
      accuracy,
      dps
    };
  }

  return {
    reset,
    recordShot,
    recordHit,
    recordDamageTaken,
    recordHeal,
    recordSpecial,
    getSummary
  };
})();
