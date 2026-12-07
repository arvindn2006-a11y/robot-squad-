const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSoundscape() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'soundscape.js'), 'utf8');
  const sandbox = { window: { RobotSquad: { Audio: { startMusic: () => {} } } } };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Soundscape;
}

test('Soundscape switches tracks based on menu, combat, and boss state', () => {
  const ss = loadSoundscape();
  assert.equal(ss.resolveTrack('menu', []), 'menu');
  assert.equal(ss.resolveTrack('playing', [{ isBoss: false, hp: 50 }]), 'combat');
  assert.equal(ss.resolveTrack('playing', [{ isBoss: true, hp: 500 }]), 'boss');
  assert.equal(ss.sync('playing', [{ isBoss: true, hp: 500 }]), 'boss');
});
