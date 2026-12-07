const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Audio persists volume and mute settings across reloads', () => {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'audio.js'), 'utf8');
  const store = {};
  const makeSandbox = () => ({
    window: {},
    setTimeout: () => {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  });

  const sb1 = makeSandbox();
  vm.createContext(sb1);
  vm.runInContext(code, sb1);
  sb1.window.RobotSquad.Audio.setVolume('music', 0.15);
  sb1.window.RobotSquad.Audio.toggleMute();

  const sb2 = makeSandbox();
  vm.createContext(sb2);
  vm.runInContext(code, sb2);
  const reloaded = sb2.window.RobotSquad.Audio.getSettings();
  assert.equal(reloaded.music, 0.15);
  assert.equal(reloaded.muted, true);
});
