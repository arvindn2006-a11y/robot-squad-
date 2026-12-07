const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadBossMech() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'bossMechanics.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.BossMechanics;
}

test('BossMechanics tracks phase transitions and exposes weak point', () => {
  const bm = loadBossMech();
  const boss = { hp: 1000, maxHp: 1000, phase: 1, armorPlates: 0 };
  assert.equal(bm.updatePhaseState(boss).changed, false);

  boss.hp = 450;
  const p3 = bm.updatePhaseState(boss);
  assert.equal(p3.changed, true);
  assert.equal(p3.phase, 3);
  assert.equal(boss.weakPointExposed, true);

  const tele = bm.createTelegraph(200, 200, 140, 1.0, 'shockwave');
  assert.equal(tele.radius, 140);
});
