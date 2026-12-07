const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSettings() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'settingsManager.js'), 'utf8');
  const store = {};
  const sandbox = {
    window: {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SettingsManager;
}

test('SettingsManager toggles, persists, and resets gameplay/graphics flags', () => {
  const sm = loadSettings();
  assert.equal(sm.get('screenShake'), true);
  assert.equal(sm.toggle('screenShake'), false);
  assert.equal(sm.get('screenShake'), false);
  sm.set('highParticles', false);
  assert.equal(sm.get('highParticles'), false);
  sm.reset();
  assert.equal(sm.get('screenShake'), true);
  assert.equal(sm.get('highParticles'), true);
});
