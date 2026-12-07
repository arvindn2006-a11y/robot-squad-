window.RobotSquad = window.RobotSquad || {};

/**
 * Wave & Encounter Pacing Director
 * Expands wave definitions, selects safe edge spawns, and computes boss phases.
 */
window.RobotSquad.WaveDirector = (() => {
  const TYPE_ALIASES = {
    drones: 'drone',
    scouts: 'scout',
    troopers: 'trooper'
  };

  function buildWaveQueue(waveSpec = {}, rng = Math.random) {
    const queue = [];
    Object.entries(waveSpec).forEach(([key, count]) => {
      const type = TYPE_ALIASES[key] || key;
      for (let i = 0; i < (count || 0); i++) {
        queue.push(type);
      }
    });
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = queue[i];
      queue[i] = queue[j];
      queue[j] = tmp;
    }
    return queue;
  }

  function pickSafeEdgeSpawn(worldW, worldH, playerPos, minSafeDist = 280, rng = Math.random) {
    const pad = 48;
    for (let attempt = 0; attempt < 12; attempt++) {
      const edge = Math.floor(rng() * 4);
      let x = pad;
      let y = pad;
      if (edge === 0) { x = pad + rng() * (worldW - pad * 2); y = pad; }
      else if (edge === 1) { x = worldW - pad; y = pad + rng() * (worldH - pad * 2); }
      else if (edge === 2) { x = pad + rng() * (worldW - pad * 2); y = worldH - pad; }
      else { x = pad; y = pad + rng() * (worldH - pad * 2); }

      if (!playerPos || Math.hypot(x - playerPos.x, y - playerPos.y) >= minSafeDist) {
        return { x, y };
      }
    }
    return { x: worldW - pad, y: worldH - pad };
  }

  function getBossPhase(boss) {
    if (!boss || !boss.maxHp) return 1;
    const ratio = boss.hp / boss.maxHp;
    if (ratio <= 0.25) return 4;
    if (ratio <= 0.50) return 3;
    if (ratio <= 0.75) return 2;
    return 1;
  }

  return {
    buildWaveQueue,
    pickSafeEdgeSpawn,
    getBossPhase
  };
})();
