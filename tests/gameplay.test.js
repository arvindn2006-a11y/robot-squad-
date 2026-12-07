const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadGameData() {
  const store = {};
  const sandbox = {
    window: {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  };
  vm.createContext(sandbox);
  for (const file of ['data.js', 'campaign_50.js', 'levels.js']) {
    const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', file), 'utf8');
    vm.runInContext(code, sandbox);
  }
  return sandbox.window.RobotSquad;
}

test('Starter squad includes Assault, Defense (Shield), and Specialist (Commander)', () => {
  const rs = loadGameData();
  const save = rs.SaveManager.get();
  assert.ok(save.unlockedBots.includes('commander'));
  assert.ok(save.unlockedBots.includes('assault'));
  assert.ok(save.unlockedBots.includes('shield'));
  assert.equal(save.deployedBots.length, 3);
});

test('Four core levels have distinct environments, objectives, and valid obstacles', () => {
  const rs = loadGameData();
  const core = rs.LEVELS.slice(0, 4);
  assert.equal(core.length, 4);
  const types = new Set(core.map((l) => l.type));
  assert.equal(types.size, 4);
  core.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.name && lvl.subtitle && lvl.desc);
    assert.ok(lvl.rewardCoins > 0 && lvl.rewardMats > 0);
    const obs = rs.LevelBuilder.generateObstacles(lvl);
    assert.ok(Array.isArray(obs) && obs.length >= 4);
  });
});

test('SaveManager computes upgraded bot stats accurately', () => {
  const rs = loadGameData();
  const base = rs.SaveManager.getBotStats('assault');
  const save = rs.SaveManager.get();
  save.upgrades.assault.dmg = 2;
  save.upgrades.assault.hp = 2;
  const upg = rs.SaveManager.getBotStats('assault');
  assert.ok(upg.damage > base.damage);
  assert.ok(upg.maxHp > base.maxHp);
  assert.ok(upg.critChance > base.critChance);
});
