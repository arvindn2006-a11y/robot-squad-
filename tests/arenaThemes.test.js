const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAT() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'arenaThemes.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.ArenaThemes;
}

test('ArenaThemes provides ambient presets for Levels 1-4 and fallback', () => {
  const at = loadAT();
  assert.equal(at.getPreset(1).ambientColor, '#00f0ff');
  assert.equal(at.getPreset(2).ambientColor, '#f59e0b');
  assert.equal(at.getPreset(3).ambientColor, '#10b981');
  assert.equal(at.getPreset(4).ambientColor, '#00f0ff');
  assert.equal(at.getPreset(99).emberColor, '#ff2a55');
});
