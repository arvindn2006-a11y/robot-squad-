const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSquadAbilities() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'squadAbilities.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SquadAbilities;
}

test('SquadAbilities applies Overdrive, Aegis Dome, Nano-Heal, and EMP Slam', () => {
  const sa = loadSquadAbilities();
  const cmd = { x: 100, y: 100, hp: 100, maxHp: 160, shieldBonus: 1 };
  const ast = { x: 180, y: 100, hp: 80, maxHp: 145 };
  const far = { x: 600, y: 600, hp: 50, maxHp: 145 };
  const core = { hp: 300, maxHp: 500 };

  assert.equal(sa.applyOverdrive(cmd, [cmd, ast]), 2);
  assert.ok(cmd.boostTimer >= 4.0 && ast.boostTimer >= 4.0);

  assert.equal(sa.applyAegisDome(cmd, [cmd, ast, far], 200, 4.0), 2);
  assert.ok(ast.shieldTimer >= 5.0 && !far.shieldTimer);

  assert.equal(sa.applyNanoHeal(cmd, [cmd, ast], core, 50), 2);
  assert.equal(ast.hp, 130);
  assert.equal(core.hp, 340);

  const enemies = [{ x: 150, y: 100, hp: 120 }, { x: 500, y: 500, hp: 120 }];
  assert.equal(sa.applyEmpSlam(cmd, enemies, 180, 60, 2.0), 1);
  assert.equal(enemies[0].hp, 60);
  assert.equal(enemies[0].stunTimer, 2.0);
  assert.equal(enemies[1].hp, 120);
});
