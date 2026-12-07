const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAudio() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'audio.js'), 'utf8');
  const store = {};
  const sandbox = {
    window: {},
    setTimeout: () => {},
    localStorage: {
      getItem: (k) => store[k] || null,
      setItem: (k, v) => { store[k] = String(v); }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Audio;
}

test('Audio supports independent volume channels and mute toggle', () => {
  const audio = loadAudio();
  assert.equal(audio.isMuted(), false);
  audio.setVolume('music', 0.25);
  audio.setVolume('sfx', 0.6);
  audio.setVolume('ambience', 0.15);
  const s = audio.getSettings();
  assert.equal(s.music, 0.25);
  assert.equal(s.sfx, 0.6);
  assert.equal(s.ambience, 0.15);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.isMuted(), true);
  assert.equal(audio.toggleMute(), false);
});

test('Audio exposes all combat, tactical, and UI sound methods', () => {
  const audio = loadAudio();
  const expected = [
    'step', 'hover', 'dash', 'ult', 'turretFire', 'shieldBlock',
    'critHit', 'levelStart', 'waveClear', 'objectiveComplete',
    'laser', 'railgun', 'cannon', 'shotgun', 'heal', 'shield',
    'explosion', 'pickup', 'switchBot', 'hit', 'bossAlert',
    'victory', 'defeat', 'click'
  ];
  expected.forEach((fn) => {
    assert.equal(typeof audio[fn], 'function');
    audio[fn]();
  });
});
