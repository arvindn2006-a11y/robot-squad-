const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCamera() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'camera.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Camera;
}

test('Camera follows target, clamps to world bounds, and decays trauma shake', () => {
  const camApi = loadCamera();
  const cam = camApi.createCamera(800, 600);
  camApi.addTrauma(cam, 0.8);
  camApi.update(cam, { x: 1400, y: 1000 }, 1500, 1050, 0.2, () => 0.9);
  assert.ok(cam.x >= 0 && cam.x <= 700);
  assert.ok(cam.y >= 0 && cam.y <= 450);
  assert.ok(cam.shakeX !== 0);

  camApi.update(cam, { x: 1400, y: 1000 }, 1500, 1050, 1.0, () => 0.5);
  assert.equal(cam.trauma, 0);
  assert.equal(cam.shakeX, 0);
});
