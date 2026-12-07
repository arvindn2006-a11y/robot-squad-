const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadData() {
  const store = {};
  const sandbox = {
    window: {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'js', 'data.js'), 'utf8'), sandbox);
  return sandbox.window.RobotSquad;
}

test('All 6 robot classes have complete stats, colors, and special abilities', () => {
  const { ROBOT_CLASSES } = loadData();
  ['commander', 'assault', 'shield', 'sniper', 'medic', 'heavy'].forEach((id) => {
    const bot = ROBOT_CLASSES[id];
    assert.ok(bot, `Missing robot class ${id}`);
    assert.ok(bot.maxHp > 0 && bot.maxEnergy > 0 && bot.speed > 0);
    assert.ok(bot.specialName && bot.specialDesc);
    assert.ok(bot.color && bot.weaponType);
  });
});
