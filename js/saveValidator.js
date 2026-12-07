window.RobotSquad = window.RobotSquad || {};

/**
 * Backward-Compatible Save Data Migration & Integrity Validator
 */
window.RobotSquad.SaveValidator = (() => {
  function migrateSave(raw, defaults) {
    const base = Object.assign({}, defaults || {});
    if (!raw || typeof raw !== 'object') return base;
    const merged = Object.assign(base, raw);

    merged.unlockedLevel = Math.max(1, Math.min(50, Number(merged.unlockedLevel) || 1));
    merged.coins = Math.max(0, Number(merged.coins) || 0);
    merged.materials = Math.max(0, Number(merged.materials) || 0);
    merged.totalKills = Math.max(0, Number(merged.totalKills) || 0);
    merged.bossesDefeated = Math.max(0, Number(merged.bossesDefeated) || 0);

    if (!Array.isArray(merged.unlockedBots) || !merged.unlockedBots.length) {
      merged.unlockedBots = ['commander', 'assault', 'shield'];
    }
    if (!Array.isArray(merged.deployedBots) || !merged.deployedBots.length) {
      merged.deployedBots = merged.unlockedBots.slice(0, 3);
    }
    if (!merged.upgrades || typeof merged.upgrades !== 'object') {
      merged.upgrades = (defaults && defaults.upgrades) || {};
    }
    if (!merged.stars || typeof merged.stars !== 'object') {
      merged.stars = {};
    }
    return merged;
  }

  function exportSaveJson(data) {
    return JSON.stringify(data || {}, null, 2);
  }

  function importSaveJson(jsonStr, defaults) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return migrateSave(parsed, defaults);
    } catch {
      return null;
    }
  }

  return {
    migrateSave,
    exportSaveJson,
    importSaveJson
  };
})();
