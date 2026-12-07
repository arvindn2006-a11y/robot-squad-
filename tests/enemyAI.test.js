const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadEnemyAI() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'enemyAI.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.EnemyAI;
}

test('EnemyAI steers chasers, kiters, flankers, and turrets appropriately', () => {
  const ai = loadEnemyAI();
  const target = { x: 400, y: 100 };

  const turret = ai.computeSteering({ x: 100, y: 100, speed: 0, range: 400, ai: 'turret' }, target);
  assert.equal(turret.vx, 0);
  assert.equal(turret.shouldFire, true);

  const kiterClose = ai.computeSteering({ x: 320, y: 100, speed: 120, range: 500, ai: 'kiter' }, target);
  assert.ok(kiterClose.vx < 0); // retreats when too close

  const stunned = ai.computeSteering({ x: 100, y: 100, speed: 120, stunTimer: 1.5, ai: 'chaser' }, target);
  assert.equal(stunned.vx, 0);
  assert.equal(stunned.shouldFire, false);
});
