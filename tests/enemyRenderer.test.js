const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadEnemyRenderer() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'enemyRenderer.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.EnemyRenderer;
}

test('EnemyRenderer classifies enemy archetypes and bosses accurately', () => {
  const er = loadEnemyRenderer();
  assert.equal(er.classifyEnemy({ id: 'drone' }), 'drone');
  assert.equal(er.classifyEnemy({ id: 'interceptor' }), 'scout');
  assert.equal(er.classifyEnemy({ id: 'sniperDrone' }), 'sniper');
  assert.equal(er.classifyEnemy({ id: 'bomber' }), 'bomber');
  assert.equal(er.classifyEnemy({ id: 'turret' }), 'turret');
  assert.equal(er.classifyEnemy({ id: 'heavyMech' }), 'heavy');
  assert.equal(er.classifyEnemy({ id: 'trooper' }), 'trooper');
  assert.equal(er.classifyEnemy({ id: 'omegaPrime', isBoss: true }), 'boss');
});
