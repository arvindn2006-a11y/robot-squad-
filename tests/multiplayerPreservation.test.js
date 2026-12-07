const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Multiplayer module preserves PvP WebSocket arena and private room join', () => {
  const mp = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'multiplayer.js'), 'utf8');
  assert.match(mp, /joinPrivateArena/);
  assert.match(mp, /WebSocket/);
});
