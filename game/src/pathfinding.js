// pathfinding.js — Dijkstra movement range and path reconstruction over terrain costs.
import { COLS, ROWS } from './config.js';
import { terrainAt } from './maps.js';

const key = (x, y) => x + ',' + y;

export function reachableTiles(map, units, unit, walls = new Set()) {
  const blocked = new Set([...units.filter(u => u.alive && !u.aboard && u !== unit).map(u => key(u.x, u.y)), ...walls]);
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = terrainAt(map, x, y);
      if (!t || blocked.has(key(x, y))) continue;
      const isWater = map.grid[y][x] === '~';
      if (unit.key === 'boat' ? !isWater : t.cost > 50) continue; // boat sails water only
      const d = cur.d + (unit.key === 'boat' ? 1 : t.cost);
      if (d <= unit.move && d < (dist.get(key(x, y)) ?? Infinity)) {
        dist.set(key(x, y), d); prev.set(key(x, y), cur); queue.push({ x, y, d });
      }
    }
  }
  dist.delete(key(unit.x, unit.y));
  return { dist, prev };
}

export function pathTo(reach, unit, x, y) {
  if (!reach.dist.has(key(x, y))) return null;
  const path = [{ x, y }];
  let cur = reach.prev.get(key(x, y));
  while (cur && !(cur.x === unit.x && cur.y === unit.y)) { path.unshift(cur); cur = reach.prev.get(key(cur.x, cur.y)); }
  return path;
}

export function attackTiles(unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.range[0] && d <= unit.range[1]) tiles.push({ x, y });
  }
  return tiles;
}
export function inRange(unit, target) {
  const d = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
  return d >= unit.range[0] && d <= unit.range[1];
}
