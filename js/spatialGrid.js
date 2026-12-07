window.RobotSquad = window.RobotSquad || {};

/**
 * Uniform 2D Spatial Hash Grid for Fast Broad-Phase Queries
 */
window.RobotSquad.SpatialGrid = (() => {
  function createGrid(cellSize = 128) {
    const cells = new Map();

    function keyFor(cx, cy) {
      return `${cx},${cy}`;
    }

    function clear() {
      cells.clear();
    }

    function insert(entity) {
      if (!entity) return;
      const cx = Math.floor(entity.x / cellSize);
      const cy = Math.floor(entity.y / cellSize);
      const k = keyFor(cx, cy);
      let bucket = cells.get(k);
      if (!bucket) {
        bucket = [];
        cells.set(k, bucket);
      }
      bucket.push(entity);
    }

    function queryRadius(x, y, radius) {
      const minX = Math.floor((x - radius) / cellSize);
      const maxX = Math.floor((x + radius) / cellSize);
      const minY = Math.floor((y - radius) / cellSize);
      const maxY = Math.floor((y + radius) / cellSize);
      const out = [];
      const rSq = radius * radius;
      for (let cy = minY; cy <= maxY; cy++) {
        for (let cx = minX; cx <= maxX; cx++) {
          const bucket = cells.get(keyFor(cx, cy));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const e = bucket[i];
            const dx = e.x - x;
            const dy = e.y - y;
            if (dx * dx + dy * dy <= rSq) out.push(e);
          }
        }
      }
      return out;
    }

    return { clear, insert, queryRadius };
  }

  return { createGrid };
})();
