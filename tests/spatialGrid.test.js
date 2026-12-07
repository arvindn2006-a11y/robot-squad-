const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadGrid() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'spatialGrid.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SpatialGrid;
}

test('SpatialGrid inserts entities and queries within radius accurately', () => {
  const sg = loadGrid();
  const grid = sg.createGrid(100);
  const a = { id: 'a', x: 100, y: 100 };
  const b = { id: 'b', x: 140, y: 110 };
  const c = { id: 'c', x: 500, y: 500 };
  grid.insert(a);
  grid.insert(b);
  grid.insert(c);

  const near = grid.queryRadius(100, 100, 80);
  assert.equal(near.length, 2);
  grid.clear();
  assert.equal(grid.queryRadius(100, 100, 80).length, 0);
});
