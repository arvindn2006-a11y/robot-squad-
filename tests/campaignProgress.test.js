const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCP() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'campaignProgress.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.CampaignProgress;
}

test('CampaignProgress summarizes core 4-level and full campaign completion', () => {
  const cp = loadCP();
  const res = cp.summarize({ stars: { 1: 3, 2: 2, 3: 3, 4: 3, 5: 1 } }, 50);
  assert.equal(res.coreCleared, 4);
  assert.equal(res.clearedCount, 5);
  assert.equal(res.totalStars, 12);
  assert.equal(res.pct, 10);
});
