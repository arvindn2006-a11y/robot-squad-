const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadDamageNumbers() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'damageNumbers.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.DamageNumbers;
}

test('DamageNumbers spawns, updates, and expires floating combat text', () => {
  const dn = loadDamageNumbers();
  dn.clear();
  dn.spawn(100, 100, '35!', { crit: true });
  dn.spawn(120, 110, '+20 HP', { color: '#00ff9d' });
  assert.equal(dn.count(), 2);
  dn.update(0.3);
  assert.equal(dn.count(), 2);
  dn.update(1.0);
  assert.equal(dn.count(), 0);
});
