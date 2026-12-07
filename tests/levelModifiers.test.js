const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadMod() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'levelModifiers.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.LevelModifiers;
}

test('LevelModifiers provides distinct buffs for Levels 1-4 and fallback for others', () => {
  const lm = loadMod();
  assert.equal(lm.getForLevel(1).id, 'trainingBoost');
  assert.equal(lm.getForLevel(2).id, 'solarSurge');
  assert.equal(lm.getForLevel(3).id, 'stealthProtocol');
  assert.equal(lm.getForLevel(4).id, 'aegisGrid');
  assert.equal(lm.getForLevel(99).id, 'standard');
});
