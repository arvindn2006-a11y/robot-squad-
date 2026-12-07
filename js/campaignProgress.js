window.RobotSquad = window.RobotSquad || {};

/**
 * Campaign & Core 4-Level Completion Analytics
 */
window.RobotSquad.CampaignProgress = (() => {
  function summarize(save = {}, totalLevels = 50) {
    const stars = save.stars || {};
    let totalStars = 0;
    let clearedCount = 0;
    let coreCleared = 0;

    for (let id = 1; id <= totalLevels; id++) {
      const s = Number(stars[id]) || 0;
      if (s > 0) {
        clearedCount++;
        totalStars += s;
        if (id <= 4) coreCleared++;
      }
    }

    const maxStars = totalLevels * 3;
    const pct = Math.round((clearedCount / Math.max(1, totalLevels)) * 100);
    return {
      clearedCount,
      coreCleared,
      totalStars,
      maxStars,
      pct
    };
  }

  return { summarize };
})();
