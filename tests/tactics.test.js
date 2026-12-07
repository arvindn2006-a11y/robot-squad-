const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTactics() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'tactics.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Tactics;
}

test('Tactics cycles formations and computes bounded slots', () => {
  const t = loadTactics();
  assert.equal(t.cycleFormation('circle'), 'wedge');
  assert.equal(t.cycleFormation('guard'), 'circle');

  const leader = { x: 500, y: 500, angle: 0 };
  const s1 = t.getFormationSlot(leader, 0, 2, 'wedge', null, 1500, 1050);
  const s2 = t.getFormationSlot(leader, 1, 2, 'wedge', null, 1500, 1050);
  assert.ok(s1.x < leader.x && s2.x < leader.x);
  assert.notEqual(s1.y, s2.y);
});

test('Tactics prioritizes bosses and core threats', () => {
  const t = loadTactics();
  const unit = { x: 400, y: 400 };
  const core = { x: 420, y: 420 };
  const enemies = [
    { id: 'drone', x: 900, y: 900, hp: 40, maxHp: 40 },
    { id: 'boss', isBoss: true, x: 480, y: 420, hp: 500, maxHp: 500 }
  ];
  const target = t.pickPriorityTarget(unit, enemies, core);
  assert.equal(target.id, 'boss');
});

test('Tactics support advisor triggers Shield Bot when ally is hurt', () => {
  const t = loadTactics();
  const shield = { id: 'shield', x: 100, y: 100, specialCd: 0, energy: 100, specialCost: 35 };
  const ally = { id: 'assault', x: 140, y: 100, hp: 40, maxHp: 145 };
  const enemies = [{ x: 200, y: 100, hp: 50 }];
  assert.equal(t.shouldUseSupportAbility(shield, [shield, ally], enemies), true);
});
