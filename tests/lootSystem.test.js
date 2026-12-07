const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadLoot() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'lootSystem.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.LootSystem;
}

test('LootSystem rolls boss and standard drops and applies pickups', () => {
  const ls = loadLoot();
  const bossDrop = ls.rollDrop({ isBoss: true });
  assert.equal(bossDrop.type, 'material');

  const hpDrop = ls.rollDrop({ isBoss: false }, () => 0.05);
  assert.equal(hpDrop.type, 'health');

  const unit = { hp: 50, maxHp: 150, energy: 20, maxEnergy: 100, dead: false };
  assert.equal(ls.applyPickup(unit, hpDrop), true);
  assert.equal(unit.hp, 78);

  const shDrop = ls.rollDrop({ isBoss: false }, () => 0.30);
  assert.equal(shDrop.type, 'shield');
  ls.applyPickup(unit, shDrop);
  assert.equal(unit.shieldTimer, 2.5);
});
