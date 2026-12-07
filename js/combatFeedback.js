window.RobotSquad = window.RobotSquad || {};

/**
 * Kill-Streak Announcer & Critical Hit Feedback
 */
window.RobotSquad.CombatFeedback = (() => {
  const STREAKS = [
    { min: 12, label: 'UNSTOPPABLE!', color: '#fde047' },
    { min: 8, label: 'OMEGA STREAK!', color: '#ff2a55' },
    { min: 5, label: 'RAMPAGE!', color: '#c084fc' },
    { min: 3, label: 'TRIPLE KILL!', color: '#00f0ff' }
  ];

  function getStreakBanner(combo) {
    for (let i = 0; i < STREAKS.length; i++) {
      if (combo >= STREAKS[i].min) return STREAKS[i];
    }
    return null;
  }

  return { STREAKS, getStreakBanner };
})();
