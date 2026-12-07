const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadInputManager() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'inputManager.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.InputManager;
}

test('InputManager normalizes touch joystick deadzone and clamping', () => {
  const im = loadInputManager();
  const dz = im.normalizeJoystick(2, 2, 46, 0.15);
  assert.equal(dz.x, 0);
  assert.equal(dz.y, 0);
  assert.equal(dz.mag, 0);
  const full = im.normalizeJoystick(100, 0, 46, 0.15);
  assert.equal(Math.round(full.x * 100) / 100, 1);
  assert.equal(full.y, 0);
});

test('InputManager merges keyboard and touch movement vectors', () => {
  const im = loadInputManager();
  const diag = im.resolveMoveVector({ KeyW: true, KeyD: true }, { active: false });
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-6);

  const touchMove = im.resolveMoveVector({}, { active: true, dx: 0.6, dy: -0.4 });
  assert.equal(touchMove.x, 0.6);
  assert.equal(touchMove.y, -0.4);
});

test('InputManager provides touch auto-aim at nearest visible enemy', () => {
  const im = loadInputManager();
  const angle = im.resolveAimAngle(
    { x: 100, y: 100, angle: 0 },
    null,
    { active: true, dx: 0, dy: 0 },
    [{ x: 100, y: 200, hp: 50 }]
  );
  assert.ok(Math.abs(angle - Math.PI / 2) < 1e-6);
});
