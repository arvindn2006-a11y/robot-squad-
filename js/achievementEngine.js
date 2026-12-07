window.RobotSquad = window.RobotSquad || {};

/**
 * Achievement & Milestone Evaluation Engine
 */
window.RobotSquad.AchievementEngine = (() => {
  const DEFINITIONS = [
    { id: 'First Deployment', check: (s) => (s.unlockedLevel || 1) >= 2, rewardCoins: 50 },
    { id: 'Squad Tactician', check: (s) => (s.deployedBots || []).length >= 3, rewardCoins: 50 },
    { id: 'Sector 4 Guardian', check: (s) => (s.stars && s.stars[4] > 0), rewardCoins: 100 },
    { id: 'Machine Hunter', check: (s) => (s.totalKills || 0) >= 50, rewardCoins: 75 },
    { id: 'Boss Slayer', check: (s) => (s.bossesDefeated || 0) >= 1, rewardCoins: 100 },
    { id: 'Star Collector', check: (s) => Object.values(s.stars || {}).reduce((a, b) => a + b, 0) >= 9, rewardCoins: 120 },
    { id: 'Arsenal Upgraded', check: (s) => Object.values(s.upgrades || {}).some((u) => (u.dmg || 0) + (u.hp || 0) >= 3), rewardCoins: 80 }
  ];

  function evaluate(saveData) {
    if (!saveData) return [];
    const existing = new Set(saveData.achievements || []);
    const unlockedNow = [];
    DEFINITIONS.forEach((def) => {
      if (!existing.has(def.id) && def.check(saveData)) {
        existing.add(def.id);
        unlockedNow.push(def.id);
      }
    });
    saveData.achievements = Array.from(existing);
    return unlockedNow;
  }

  return {
    DEFINITIONS,
    evaluate
  };
})();
