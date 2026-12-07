const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAchievements() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'achievementEngine.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.AchievementEngine;
}

test('AchievementEngine unlocks milestones without duplicating existing ones', () => {
  const ae = loadAchievements();
  const save = {
    unlockedLevel: 2,
    deployedBots: ['commander', 'assault', 'shield'],
    totalKills: 60,
    bossesDefeated: 1,
    stars: { 1: 3, 2: 3, 3: 3, 4: 2 },
    achievements: ['First Deployment']
  };
  const newly = ae.evaluate(save);
  assert.ok(!newly.includes('First Deployment'));
  assert.ok(newly.includes('Squad Tactician'));
  assert.ok(newly.includes('Sector 4 Guardian'));
  assert.ok(newly.includes('Boss Slayer'));
  assert.ok(newly.includes('Star Collector'));
});
