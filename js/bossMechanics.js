window.RobotSquad = window.RobotSquad || {};

/**
 * Boss Phase & Telegraphing Engine
 */
window.RobotSquad.BossMechanics = (() => {
  function updatePhaseState(boss) {
    if (!boss || !boss.maxHp) return { changed: false, phase: 1 };
    const ratio = boss.hp / boss.maxHp;
    const nextPhase = ratio <= 0.25 ? 4 : ratio <= 0.50 ? 3 : ratio <= 0.75 ? 2 : 1;
    const prev = boss.phase || 1;
    boss.phase = nextPhase;
    if (nextPhase >= 3 && !boss.weakPointExposed && (boss.armorPlates || 0) <= 0) {
      boss.weakPointExposed = true;
    }
    return { changed: nextPhase > prev, phase: nextPhase };
  }

  function createTelegraph(x, y, radius = 130, duration = 0.9, kind = 'shockwave') {
    return { x, y, radius, duration, remaining: duration, kind };
  }

  function drawTelegraph(ctx, tele) {
    if (!ctx || !tele) return;
    const p = 1 - Math.max(0, tele.remaining / Math.max(0.01, tele.duration));
    ctx.save();
    ctx.strokeStyle = '#ff2a55';
    ctx.fillStyle = 'rgba(255, 42, 85, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tele.x, tele.y, tele.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tele.x, tele.y, tele.radius * p, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();
    ctx.restore();
  }

  return { updatePhaseState, createTelegraph, drawTelegraph };
})();
