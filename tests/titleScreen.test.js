const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Title screen includes all required menu buttons and boot controls', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  ['START GAME', 'ROBOT SELECTION', 'LEVEL SELECTION', 'SETTINGS &amp; SOUND CONTROLS', 'CONTROLS &amp; TACTICS', 'SKIP BOOT'].forEach((label) => {
    assert.ok(html.includes(label), `Missing title/boot control: ${label}`);
  });
});
