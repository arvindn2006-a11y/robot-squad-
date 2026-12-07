const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCampaign() {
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

test('Levels 1-4 show progressive rewards and arena sizes', () => {
  const rs = loadCampaign();
  const l1 = rs.LEVELS[0];
  const l2 = rs.LEVELS[1];
  const l3 = rs.LEVELS[2];
  const l4 = rs.LEVELS[3];

  assert.ok(l1.rewardCoins < l2.rewardCoins);
  assert.ok(l2.rewardCoins < l3.rewardCoins);
  assert.ok(l3.rewardCoins < l4.rewardCoins);
  assert.equal(l3.type, 'rescueFactory');
  assert.equal(l4.type, 'defend');
  assert.ok(l4.coreHp >= 500);
});

test('All obstacles in Levels 1-4 fit inside level boundaries', () => {
  const rs = loadCampaign();
  for (let i = 0; i < 4; i++) {
    const lvl = rs.LEVELS[i];
    const obs = rs.LevelBuilder.generateObstacles(lvl);
    obs.forEach((o) => {
      assert.ok(o.x >= 0 && o.y >= 0);
      assert.ok(o.x + o.w <= lvl.width);
      assert.ok(o.y + o.h <= lvl.height);
    });
  }
});
