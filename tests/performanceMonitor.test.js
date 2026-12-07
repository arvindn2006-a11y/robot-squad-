const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadPerf() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'performanceMonitor.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.PerformanceMonitor;
}

test('PerformanceMonitor computes FPS and scales particle quality under load', () => {
  const pm = loadPerf();
  pm.reset();
  for (let i = 0; i < 10; i++) pm.recordFrame(1 / 60);
  assert.equal(pm.getAverageFps(), 60);
  assert.equal(pm.getQualityScale(), 1.0);

  pm.reset();
  for (let i = 0; i < 10; i++) pm.recordFrame(1 / 20);
  assert.equal(pm.getAverageFps(), 20);
  assert.equal(pm.getQualityScale(), 0.5);
});
