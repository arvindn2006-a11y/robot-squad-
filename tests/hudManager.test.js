const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadHudManager() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'hudManager.js'), 'utf8');
  const sandbox = { window: {}, document: { getElementById: () => null } };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.HudManager;
}

test('HudManager maps world coordinates to minimap coordinates accurately', () => {
  const hm = loadHudManager();
  const pt = hm.worldToMap(1000, 500, 2000, 1000, 136, 84);
  assert.equal(pt.x, 68);
  assert.equal(pt.y, 42);
});
