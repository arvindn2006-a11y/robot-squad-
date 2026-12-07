const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadHazards() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'hazards.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Hazards;
}

test('Hazards detects laser hits and duty cycles accurately', () => {
  const h = loadHazards();
  const laser = { x1: 0, y1: 100, x2: 400, y2: 100, period: 4, duty: 0.5, thickness: 6 };
  assert.equal(h.isLaserActive(laser, 0.5), true);
  assert.equal(h.isLaserActive(laser, 3.0), false);
  assert.equal(h.checkLaserHit({ x: 200, y: 108, radius: 16 }, laser, 0.5), true);
  assert.equal(h.checkLaserHit({ x: 200, y: 200, radius: 16 }, laser, 0.5), false);
});

test('Hazards applies conveyor belt force and crusher timing', () => {
  const h = loadHazards();
  const unit = { x: 150, y: 150 };
  const belt = { x: 100, y: 100, w: 200, h: 100, dx: 1, dy: 0, speed: 100 };
  assert.equal(h.applyConveyorForce(unit, belt, 0.5), true);
  assert.equal(unit.x, 200);

  const crusher = { period: 4.0, phase: 0 };
  assert.equal(h.getCrusherState(crusher, 2.2).warning, true);
  assert.equal(h.getCrusherState(crusher, 3.2).slamming, true);
});
