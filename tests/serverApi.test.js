const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Server defines all 3 PvP arena maps and 6 robot base configs', () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'server.js'), 'utf8');
  ['neonCity', 'desertZone', 'industrialFactory'].forEach((m) => {
    assert.ok(src.includes(`${m}:`), `Missing arena map ${m}`);
  });
  ['commander', 'assault', 'shield', 'sniper', 'medic', 'heavy'].forEach((b) => {
    assert.ok(src.includes(`${b}:`), `Missing robot base ${b}`);
  });
});
