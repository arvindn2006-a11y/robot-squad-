const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Cinematic module exposes start and stop lifecycle methods', () => {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'cinematic.js'), 'utf8');
  const sandbox = {
    window: { addEventListener: () => {} },
    document: { getElementById: () => null },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {}
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  const cin = sandbox.window.RobotSquad.Cinematic;
  assert.equal(typeof cin.start, 'function');
  assert.equal(typeof cin.stop, 'function');
  assert.doesNotThrow(() => cin.stop());
});
