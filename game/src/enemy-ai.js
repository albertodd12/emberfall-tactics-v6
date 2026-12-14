// enemy-ai.js — enemy decisions: pick a target, prefer cover and high ground,
// focus wounded heroes, and never walk into a pointless flank.
import { manhattan } from './config.js';
import { terrainAt } from './maps.js';
import { reachableTiles, inRange } from './pathfinding.js';
import { hitBreakdown, isFlanked } from './combat.js';

export function planEnemyTurn(state, enemy) {
  const heroes = state.units.filter(u => u.alive && !u.aboard && u.team === 'hero');
  if (!heroes.length) return null;
  const blocked = new Set([...state.walls, ...(state.cover?.keys() ?? [])]);
  const reach = reachableTiles(state.map, state.units, enemy, blocked);
  const spots = [{ x: enemy.x, y: enemy.y }, ...[...reach.dist.keys()].map(k => {
    const [x, y] = k.split(',').map(Number); return { x, y };
  })];
  let best = null;
  for (const spot of spots) {
    const ghost = { ...enemy, x: spot.x, y: spot.y };
    const terrain = terrainAt(state.map, spot.x, spot.y);
    let score = (terrain?.cover ?? 0) * 0.35 + (terrain?.height ?? 0) * 14;
    // v6: use BOTH bridges — bonus for bridge tiles and for crossing the river,
    // split by enemy id so the horde does not funnel through one bridge.
    const ch = state.map.grid[spot.y]?.[spot.x];
    if (ch === '=') score += 26;
    if (spot.x <= 4) score += 18; // crossed to hero bank
    const bridgeRow = (enemy.id % 2 === 0) ? 1 : 4;
    if (spot.x >= 5 && spot.x <= 6) score -= Math.abs(spot.y - bridgeRow) * 7;
    if (isFlanked(state.units, ghost, 'hero')) score -= 30;
    for (const hero of heroes) {
      if (!inRange(ghost, hero)) continue;
      const bd = hitBreakdown(state.map, state.units, ghost, hero, state.walls, new Set(state.cover?.keys() ?? []));
      let s = score + bd.chance * 0.7 + bd.damage * 3 - bd.counter * 2;
      if (bd.kills) s += 120;
      s += (1 - hero.hp / hero.maxHp) * 35; // focus the wounded
      if (!best || s > best.score) best = { score: s, moveTo: spot, target: hero };
    }
    if (!best || score - manhattan(spot, heroes[0]) * 2 > best.score) {
      const near = heroes.slice().sort((a, b) => manhattan(spot, a) - manhattan(spot, b))[0];
      const s = score - manhattan(spot, near) * 6;
      if (!best || s > best.score) best = { score: s, moveTo: spot, target: null };
    }
  }
  return best;
}
