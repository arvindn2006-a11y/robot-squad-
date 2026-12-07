const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAllLevels() {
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
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'js', file), 'utf8'), sandbox);
  }
  return sandbox.window.RobotSquad;
}

test('All 50 campaign sectors have valid IDs, themes, dimensions, and obstacles', () => {
  const rs = loadAllLevels();
  assert.equal(rs.LEVELS.length, 50);
  rs.LEVELS.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(lvl.width >= 1400 && lvl.height >= 1000);
    assert.ok(lvl.theme && lvl.theme.bg);
    const obs = rs.LevelBuilder.generateObstacles(lvl);
    assert.ok(Array.isArray(obs) && obs.length >= 4);
  });
});
