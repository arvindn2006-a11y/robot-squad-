const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTutorial() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'tutorial.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Tutorial;
}

test('Tutorial tracks Level 1 onboarding steps and returns Level 1-4 briefings', () => {
  const tut = loadTutorial();
  tut.reset();
  assert.ok(tut.getNextPrompt(1).includes('Move'));
  tut.mark('moved');
  assert.ok(tut.getNextPrompt(1).includes('Fire'));
  tut.mark('fired');
  assert.ok(tut.getNextPrompt(1).includes('Special'));
  tut.mark('special');
  assert.ok(tut.getNextPrompt(1).includes('Switch'));
  tut.mark('switched');
  assert.equal(tut.getNextPrompt(1), null);
  assert.equal(tut.getNextPrompt(2), null);

  for (let id = 1; id <= 4; id++) {
    const b = tut.getBriefing(id);
    assert.ok(b && b.code && b.objective && b.tip);
  }
});
