const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCF() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'combatFeedback.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.CombatFeedback;
}

test('CombatFeedback resolves kill-streak banners by combo threshold', () => {
  const cf = loadCF();
  assert.equal(cf.getStreakBanner(1), null);
  assert.equal(cf.getStreakBanner(3).label, 'TRIPLE KILL!');
  assert.equal(cf.getStreakBanner(5).label, 'RAMPAGE!');
  assert.equal(cf.getStreakBanner(8).label, 'OMEGA STREAK!');
  assert.equal(cf.getStreakBanner(12).label, 'UNSTOPPABLE!');
});
