const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadFullCore() {
  const store = {};
  const sandbox = {
    window: {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  };
  vm.createContext(sandbox);
  for (const file of ['data.js', 'levels.js', 'waveDirector.js', 'tactics.js', 'combatMath.js', 'lootSystem.js', 'achievementEngine.js']) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'js', file), 'utf8'), sandbox);
  }
  return sandbox.window.RobotSquad;
}

test('End-to-end simulation of Levels 1-4 wave expansion, tactics, combat math, and progression', () => {
  const rs = loadFullCore();
  const save = rs.SaveManager.get();
  assert.equal(save.deployedBots.length, 3);

  for (let id = 1; id <= 4; id++) {
    const lvl = rs.LEVELS[id - 1];
    const obs = rs.LevelBuilder.generateObstacles(lvl);
    assert.ok(obs.length >= 4);

    if (lvl.waves) {
      const q = rs.WaveDirector.buildWaveQueue(lvl.waves[0]);
      assert.ok(q.length > 0);
    }
    const dmg = rs.CombatMath.computeDamage(25, { critChance: 0.5, rng: () => 0.1 });
    assert.ok(dmg.damage > 25);
    const stars = rs.CombatMath.computeStarRating({ aliveRatio: 1, coreHpRatio: 1, elapsedSec: 70 });
    assert.equal(stars, 3);
    save.stars[id] = stars;
    save.unlockedLevel = Math.min(50, id + 1);
  }

  const newly = rs.AchievementEngine.evaluate(save);
  assert.ok(newly.includes('Sector 4 Guardian'));
});
