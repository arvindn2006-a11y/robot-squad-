const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSaveValidator() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'saveValidator.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SaveValidator;
}

test('SaveValidator preserves progression and clamps corrupted numbers', () => {
  const sv = loadSaveValidator();
  const migrated = sv.migrateSave(
    { unlockedLevel: 4, coins: -50, stars: { 1: 3, 2: 2 }, unlockedBots: ['commander', 'assault'] },
    { unlockedLevel: 1, coins: 50, materials: 2, upgrades: {} }
  );
  assert.equal(migrated.unlockedLevel, 4);
  assert.equal(migrated.coins, 0);
  assert.equal(migrated.stars[1], 3);
  assert.deepEqual(migrated.unlockedBots, ['commander', 'assault']);
});

test('SaveValidator exports and imports valid JSON and rejects invalid JSON', () => {
  const sv = loadSaveValidator();
  const json = sv.exportSaveJson({ unlockedLevel: 3, coins: 200 });
  const imported = sv.importSaveJson(json, { unlockedLevel: 1, coins: 50 });
  assert.equal(imported.unlockedLevel, 3);
  assert.equal(imported.coins, 200);
  assert.equal(sv.importSaveJson('not-json', {}), null);
});
