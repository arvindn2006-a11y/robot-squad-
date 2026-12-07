const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadRobotRenderer() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'robotRenderer.js'), 'utf8');
  const sandbox = { window: {}, performance: { now: () => 1000 } };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.RobotRenderer;
}

test('RobotRenderer resolves all 7 animation states', () => {
  const rr = loadRobotRenderer();
  assert.equal(rr.resolveAnimState({ hp: 100, vx: 0, vy: 0 }, 1), 'idle');
  assert.equal(rr.resolveAnimState({ hp: 100, vx: 60, vy: 0 }, 1), 'walk');
  assert.equal(rr.resolveAnimState({ hp: 100, vx: 200, vy: 0 }, 1), 'run');
  assert.equal(rr.resolveAnimState({ hp: 100, attackAnimTimer: 0.1 }, 1), 'attack');
  assert.equal(rr.resolveAnimState({ hp: 100, hitFlash: 0.1 }, 1), 'damage');
  assert.equal(rr.resolveAnimState({ hp: 100, victoryTimer: 1 }, 1), 'victory');
  assert.equal(rr.resolveAnimState({ hp: 0, dead: true }, 1), 'defeat');
});

test('RobotRenderer computes distinct poses for each state', () => {
  const rr = loadRobotRenderer();
  const unit = { hp: 100, attackAnimTimer: 0.15 };
  assert.ok(rr.computeAnimPose('attack', 1, unit).recoil > 0);
  assert.ok(rr.computeAnimPose('run', 1, unit).lean > rr.computeAnimPose('walk', 1, unit).lean);
  assert.ok(rr.computeAnimPose('defeat', 1, unit).scale < 1);
  assert.ok(rr.computeAnimPose('victory', 1, unit).armRaise > 0);
});
