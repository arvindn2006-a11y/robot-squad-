const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadWE() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'weaponEffects.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.WeaponEffects;
}

test('WeaponEffects resolves equipped weapon styles and fallback', () => {
  const we = loadWE();
  assert.equal(we.getStyle('std').speedMult, 1.0);
  assert.equal(we.getStyle('godCannon').color, '#fde047');
  assert.ok(we.getStyle('railcore').speedMult > 1.1);
  assert.equal(we.getStyle('unknown').speedMult, 1.0);
});
