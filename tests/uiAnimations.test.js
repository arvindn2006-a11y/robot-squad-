const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadUIA() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'uiAnimations.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.UIAnimations;
}

test('UIAnimations interpolates values and formats durations', () => {
  const uia = loadUIA();
  assert.equal(uia.interpolateValue(0, 100, 0), 0);
  assert.equal(uia.interpolateValue(0, 100, 1), 100);
  assert.ok(uia.interpolateValue(0, 100, 0.5) > 50);
  assert.equal(uia.formatDuration(125), '02:05');
});
