const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadVL() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'squadVoiceLines.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SquadVoiceLines;
}

test('SquadVoiceLines returns tactical callouts for all 6 robot units', () => {
  const vl = loadVL();
  ['assault', 'shield', 'commander', 'sniper', 'medic', 'heavy'].forEach((id) => {
    const line = vl.getCallout(id, () => 0);
    assert.ok(typeof line === 'string' && line.length > 0);
  });
});
