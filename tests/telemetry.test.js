const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTelemetry() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'telemetry.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Telemetry;
}

test('Telemetry tracks combat stats, accuracy, and DPS', () => {
  const tel = loadTelemetry();
  tel.reset();
  tel.recordShot();
  tel.recordShot();
  tel.recordHit(40, true);
  tel.recordDamageTaken(15);
  tel.recordHeal(25);
  tel.recordSpecial();

  const s = tel.getSummary(10);
  assert.equal(s.damageDealt, 40);
  assert.equal(s.damageTaken, 15);
  assert.equal(s.healingDone, 25);
  assert.equal(s.critsLanded, 1);
  assert.equal(s.specialsUsed, 1);
  assert.equal(s.accuracy, 50);
  assert.equal(s.dps, 4);
});
