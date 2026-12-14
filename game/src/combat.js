// combat.js — hit-chance breakdown, flanking, damage and counterattacks.
// The preview panel and the resolved roll read the SAME breakdown, so a miss
// always explains itself: cover, high ground or a clean dodge.
import { clamp, manhattan } from './config.js';
import { terrainAt } from './maps.js';

export function isFlanked(units, target, attackerTeam) {
  const sides = new Set();
  for (const u of units) {
    if (!u.alive || u.aboard || u.team !== attackerTeam) continue;
    if (manhattan(u, target) === 1) sides.add((u.x - target.x) + ',' + (u.y - target.y));
  }
  return sides.size >= 2;
}

export function hitBreakdown(map, units, attacker, target, walls = new Set(), coverSet = new Set()) {
  const parts = [{ label: 'Base aim', value: 85 }];
  const cover = terrainAt(map, target.x, target.y)?.cover ?? 0;
  if (cover) parts.push({ label: terrainAt(map, target.x, target.y).name + ' cover', value: -cover });
  const ah = terrainAt(map, attacker.x, attacker.y)?.height ?? 0;
  const th = terrainAt(map, target.x, target.y)?.height ?? 0;
  if (ah > th) parts.push({ label: 'High ground', value: 15 });
  if (ah < th) parts.push({ label: 'Shooting uphill', value: -15 });
  const wallGuard = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => walls.has((target.x+dx)+','+(target.y+dy)));
  const barricade = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => coverSet.has((target.x+dx)+','+(target.y+dy)));
  const flanked = isFlanked(units, target, attacker.team) && !wallGuard;
  if (barricade && !flanked) parts.push({ label: 'Barricade cover (smash it!)', value: -25 });
  if (barricade && flanked) parts.push({ label: 'Flank negates barricade cover', value: 0 });
  if (flanked) parts.push({ label: 'Flanked!', value: 20 });
  const ambush = flanked && attacker.key === 'assassin';
  if (ambush) parts.push({ label: 'Assassin ambush', value: 10 });
  if (!flanked && wallGuard && isFlanked(units, target, attacker.team)) parts.push({ label: 'Stone wall blocks flank', value: -20 });
  if (manhattan(attacker, target) > 2) parts.push({ label: 'Long shot', value: -10 });
  const chance = clamp(parts.reduce((s, p) => s + p.value, 0), 10, 100);
  let damage = attacker.dmg + (ah > th ? 2 : 0) + (flanked ? 3 : 0) + (ambush ? 6 : 0);
  if (target.guarding) damage = Math.ceil(damage / 2);
  const counter = !ambush && target.alive && manhattan(attacker, target) >= target.range[0]
    && manhattan(attacker, target) <= target.range[1]
    ? Math.ceil(target.dmg / 2) : 0;
  return { parts, chance, damage, flanked, ambush, counter, kills: damage >= target.hp };
}

export function resolveAttack(state, attacker, target, opts = {}) {
  const bd = hitBreakdown(state.map, state.units, attacker, target, state.walls, new Set(state.cover?.keys() ?? []));
  const roll = Math.floor(state.rng() * 100) + 1;
  const hit = opts.alwaysHit || roll <= bd.chance;
  const damage = hit ? bd.damage + (opts.bonusDamage ?? 0) : 0;
  if (hit) { target.hp -= damage; target.flash = 1; }
  if (target.hp <= 0) { target.hp = 0; target.alive = false; }
  const why = hit ? '' : (bd.parts.find(p => p.value < 0)?.label ?? 'Clean dodge');
  return { hit, roll, chance: bd.chance, damage, why, killed: !target.alive, breakdown: bd };
}

export function healUnit(target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  return healed;
}
