const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCombatMath() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'combatMath.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.CombatMath;
}

test('CombatMath computes crit, armor reduction, and shield mitigation', () => {
  const cm = loadCombatMath();
  const critRes = cm.computeDamage(20, { critChance: 1, rng: () => 0 });
  assert.equal(critRes.isCrit, true);
  assert.equal(critRes.damage, 35);

  const shieldRes = cm.computeDamage(100, { shieldActive: true, dmgReduction: 0.2 });
  assert.equal(shieldRes.damage, 28);
});

test('CombatMath detects circle-rect intersections', () => {
  const cm = loadCombatMath();
  const rect = { x: 100, y: 100, w: 80, h: 40 };
  assert.equal(cm.circleIntersectsRect(140, 120, 10, rect), true);
  assert.equal(cm.circleIntersectsRect(92, 120, 10, rect), true);
  assert.equal(cm.circleIntersectsRect(50, 50, 10, rect), false);
});

test('CombatMath computes star ratings and NG+ rewards', () => {
  const cm = loadCombatMath();
  assert.equal(cm.computeStarRating({ aliveRatio: 1, coreHpRatio: 0.9, elapsedSec: 80, parSec: 140 }), 3);
  assert.equal(cm.computeStarRating({ aliveRatio: 0.3, coreHpRatio: 0.2, elapsedSec: 200, parSec: 140 }), 1);

  const r = cm.computeRewards({ rewardCoins: 100, rewardMats: 4 }, 3, 25, 1, false);
  assert.equal(r.coins, 150);
  assert.equal(r.mats, 5);
});
