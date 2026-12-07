window.RobotSquad = window.RobotSquad || {};

/**
 * Dynamic Combat Intensity Soundscape Controller
 */
window.RobotSquad.Soundscape = (() => {
  let activeTrack = 'menu';

  function resolveTrack(gameState, enemies = []) {
    if (gameState !== 'playing') return 'menu';
    const hasBoss = (enemies || []).some((e) => e && e.isBoss && e.hp > 0);
    return hasBoss ? 'boss' : 'combat';
  }

  function sync(gameState, enemies = []) {
    const next = resolveTrack(gameState, enemies);
    if (next !== activeTrack) {
      activeTrack = next;
      if (window.RobotSquad.Audio && window.RobotSquad.Audio.startMusic) {
        window.RobotSquad.Audio.startMusic(next);
      }
    }
    return activeTrack;
  }

  return { resolveTrack, sync };
})();
