const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTG() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'touchGestures.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.TouchGestures;
}

test('TouchGestures detects double-tap and swipe directions', () => {
  const tg = loadTG();
  assert.equal(tg.detectDoubleTap(1000, 1200, 280), true);
  assert.equal(tg.detectDoubleTap(1000, 1450, 280), false);
  assert.equal(tg.detectSwipeDirection(50, 10, 36), 'right');
  assert.equal(tg.detectSwipeDirection(-50, 10, 36), 'left');
  assert.equal(tg.detectSwipeDirection(5, -60, 36), 'up');
  assert.equal(tg.detectSwipeDirection(5, 60, 36), 'down');
  assert.equal(tg.detectSwipeDirection(5, 5, 36), null);
});
