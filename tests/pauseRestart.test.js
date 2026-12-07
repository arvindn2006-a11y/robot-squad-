const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Engine exposes pause, resume, stop, rally, and formation controls', () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'engine.js'), 'utf8');
  ['startLevel', 'pause:', 'resume:', 'stop:', 'getState:', 'getCurrentLevelId:', 'rallySquad', 'cycleFormation:'].forEach((api) => {
    assert.ok(src.includes(api), `Missing Engine API: ${api}`);
  });
});
