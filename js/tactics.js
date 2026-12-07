window.RobotSquad = window.RobotSquad || {};

/**
 * Squad Tactics, Formations & AI Target Prioritization
 */
window.RobotSquad.Tactics = (() => {
  const FORMATIONS = ['circle', 'wedge', 'line', 'echelon', 'guard'];

  function cycleFormation(current) {
    const idx = FORMATIONS.indexOf(current);
    return FORMATIONS[(idx + 1) % FORMATIONS.length];
  }

  function getFormationSlot(leader, slotIdx, totalSlots, mode = 'circle', core = null, worldW = 2000, worldH = 1400) {
    if (!leader) return { x: worldW * 0.5, y: worldH * 0.5 };
    const anchor = (mode === 'guard' && core) ? core : leader;
    const facing = leader.angle || 0;
    const count = Math.max(1, totalSlots);
    let ox = 0;
    let oy = 0;

    if (mode === 'wedge') {
      const rank = Math.floor(slotIdx / 2) + 1;
      const side = slotIdx % 2 === 0 ? -1 : 1;
      const backX = -Math.cos(facing) * rank * 58;
      const backY = -Math.sin(facing) * rank * 58;
      const perpX = -Math.sin(facing) * side * rank * 48;
      const perpY = Math.cos(facing) * side * rank * 48;
      ox = backX + perpX;
      oy = backY + perpY;
    } else if (mode === 'line') {
      const offsetIndex = slotIdx - (count - 1) / 2;
      ox = -Math.sin(facing) * offsetIndex * 64;
      oy = Math.cos(facing) * offsetIndex * 64;
    } else if (mode === 'echelon') {
      const step = slotIdx + 1;
      ox = -Math.cos(facing) * step * 44 - Math.sin(facing) * step * 42;
      oy = -Math.sin(facing) * step * 44 + Math.cos(facing) * step * 42;
    } else if (mode === 'guard' && core) {
      const a = (slotIdx / count) * Math.PI * 2;
      ox = Math.cos(a) * 115;
      oy = Math.sin(a) * 115;
    } else {
      const a = (slotIdx / count) * Math.PI * 2 + facing;
      ox = Math.cos(a) * 76;
      oy = Math.sin(a) * 76;
    }

    return {
      x: Math.max(48, Math.min(worldW - 48, anchor.x + ox)),
      y: Math.max(48, Math.min(worldH - 48, anchor.y + oy))
    };
  }

  function pickPriorityTarget(unit, enemies, core = null) {
    if (!enemies || !enemies.length) return null;
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.hp <= 0 || e.stealthed) continue;
      const dist = Math.hypot(e.x - unit.x, e.y - unit.y);
      let score = 1000 - dist;
      if (e.isBoss) score += 220;
      if (e.hp / e.maxHp < 0.35) score += 140;
      if (core) {
        const coreDist = Math.hypot(e.x - core.x, e.y - core.y);
        if (coreDist < 260) score += (260 - coreDist) * 1.4;
      }
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  function computeSeparation(unit, peers, minDist = 42) {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < peers.length; i++) {
      const p = peers[i];
      if (!p || p === unit || p.dead) continue;
      const dx = unit.x - p.x;
      const dy = unit.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < minDist) {
        const push = (minDist - d) / minDist;
        sx += (dx / d) * push;
        sy += (dy / d) * push;
      }
    }
    return { x: sx, y: sy };
  }

  function shouldUseSupportAbility(unit, squad, enemies, core = null) {
    if (!unit || unit.dead || unit.specialCd > 0 || unit.energy < (unit.specialCost || 35)) {
      return false;
    }
    const nearbyEnemies = (enemies || []).filter((e) => !e.dead && e.hp > 0 && Math.hypot(e.x - unit.x, e.y - unit.y) < 360);
    if (!nearbyEnemies.length) return false;

    if (unit.id === 'shield') {
      const hurtAlly = (squad || []).some((u) => !u.dead && u.hp / u.maxHp < 0.72);
      return hurtAlly || nearbyEnemies.length >= 3;
    }
    if (unit.id === 'medic') {
      const hurtAlly = (squad || []).some((u) => !u.dead && u.hp / u.maxHp < 0.75);
      const hurtCore = core && core.hp / core.maxHp < 0.7;
      return hurtAlly || hurtCore;
    }
    if (unit.id === 'commander') {
      return nearbyEnemies.length >= 2 || nearbyEnemies.some((e) => e.isBoss);
    }
    if (unit.id === 'assault') {
      return nearbyEnemies.length >= 2 || nearbyEnemies.some((e) => e.isBoss);
    }
    return nearbyEnemies.length >= 3;
  }

  return {
    FORMATIONS,
    cycleFormation,
    getFormationSlot,
    pickPriorityTarget,
    computeSeparation,
    shouldUseSupportAbility
  };
})();
