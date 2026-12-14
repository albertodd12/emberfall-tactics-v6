// units.js — hero classes, enemy kinds, abilities and unit construction.
// Every class has a distinct silhouette: shield, bow, staff-orb, hood-dagger, bell-mace.
export const HERO_CLASSES = [
  { key: 'defender', name: 'Bram', title: 'Defender', hp: 38, move: 4, range: [1, 1], dmg: 10, speed: 6,
    color: '#4da3ff', cloak: '#2456a6', ability: { name: 'Shield Wall', key: '1', cd: 3, desc: 'Adjacent allies take half damage until your next turn. Hold the bridge mouth!' } },
  { key: 'mage', name: 'Odile', title: 'Mage', hp: 20, move: 4, range: [1, 3], dmg: 12, speed: 7,
    color: '#c792ff', cloak: '#5b2a86', ability: { name: 'Nova', key: '1', cd: 3, desc: 'Blast every enemy within 1 tile for 9 damage.' } },
  { key: 'support', name: 'Maren', title: 'Support', hp: 26, move: 4, range: [1, 2], dmg: 7, speed: 8,
    color: '#ffe9a8', cloak: '#8a6d1f', ability: { name: 'Stone Wall', key: '1', cd: 3, desc: 'Raise a stone wall on the 3 tiles below Maren: blocks movement and stops enemy flanking.' } },
  { key: 'archer', name: 'Syl', title: 'Archer', hp: 22, move: 5, range: [2, 4], dmg: 9, speed: 9,
    color: '#ffb84d', cloak: '#8a5a1d', ability: { name: 'Volley', key: '1', cd: 3, desc: 'Rain arrows on a 3x3 area at range 2-4 for 6 damage.' } },
  { key: 'fighter', name: 'Pip', title: 'Fighter', hp: 28, move: 5, range: [1, 1], dmg: 12, speed: 11,
    color: '#5cffa6', cloak: '#14634a', ability: { name: 'Backstab', key: '1', cd: 2, desc: 'Strike a flanked enemy: +8 damage, always hits.' } },
  { key: 'spear', name: 'Kai', title: 'Spearman', hp: 27, move: 5, range: [1, 2], dmg: 10, speed: 9,
    color: '#39e0d0', cloak: '#0f5f63', ability: { name: 'Pierce', key: '1', cd: 2, desc: 'Spear thrust at range 1-2: +5 damage, always hits. Perfect off the boat.' } },
  { key: 'spear2', name: 'Rin', title: 'Spearwoman', hp: 27, move: 5, range: [1, 2], dmg: 10, speed: 10,
    color: '#ff8ad8', cloak: '#7a2a63', ability: { name: 'Pierce', key: '1', cd: 2, desc: 'Spear thrust at range 1-2: +5 damage, always hits. Perfect off the boat.' } },
  { key: 'assassin', name: 'Vex', title: 'Assassin', hp: 21, move: 6, range: [1, 1], dmg: 11, speed: 13,
    color: '#ff4d8d', cloak: '#2a1230', ability: { name: 'Shadowstep', key: '1', cd: 3, desc: 'Teleport beside an enemy within 5 tiles. Flanked ambush: +6 damage, no counter.' } },
];

export const ENEMY_KINDS = {
  husk: { title: 'Ash Husk', hp: 18, move: 4, range: [1, 1], dmg: 8, speed: 5, color: '#ff8a5c', cloak: '#6e2b1d' },
  spitter: { title: 'Cinder Spitter', hp: 15, move: 4, range: [2, 3], dmg: 8, speed: 7, color: '#ff5a7a', cloak: '#6e1d33' },
  brute: { title: 'Kiln Brute', hp: 32, move: 3, range: [1, 1], dmg: 13, speed: 4, color: '#e5484d', cloak: '#571d24' },
  raider: { title: 'Ash Raider', hp: 24, move: 5, range: [1, 1], dmg: 11, speed: 10, color: '#ff7a2e', cloak: '#6e3410' },
  oracle: { title: 'Cinder Oracle', hp: 18, move: 4, range: [2, 3], dmg: 10, speed: 8, color: '#c792ff', cloak: '#3a1a5e' },
  warden: { title: 'BELL WARDEN', hp: 46, move: 3, range: [1, 2], dmg: 14, speed: 6, color: '#ffd24d', cloak: '#4a1440', boss: true },
  tyrant: { title: 'EMBER TYRANT', hp: 92, move: 3, range: [1, 2], dmg: 16, speed: 7, color: '#ff3b30', cloak: '#2a0a2e', boss: true },
};

let nextId = 1;
export function makeHero(cls, x, y) {
  return { id: nextId++, team: 'hero', key: cls.key, name: cls.name, title: cls.title,
    x, y, hp: cls.hp, maxHp: cls.hp, move: cls.move, range: cls.range, dmg: cls.dmg,
    speed: cls.speed, color: cls.color, cloak: cls.cloak, ability: cls.ability,
    ap: 2, cd: 0, alive: true, guarding: false, aboard: false, px: 0, py: 0, flash: 0 };
}
export function makeEnemy(kind, x, y) {
  const k = ENEMY_KINDS[kind];
  return { id: nextId++, team: 'enemy', key: kind, name: k.title, title: k.title,
    x, y, hp: k.hp, maxHp: k.hp, move: k.move, range: k.range, dmg: k.dmg,
    speed: k.speed, color: k.color, cloak: k.cloak, boss: !!k.boss,
    ap: 2, cd: 0, alive: true, guarding: false, aboard: false, px: 0, py: 0, flash: 0 };
}
export function turnOrder(units) {
  return units.filter(u => u.alive).slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
}
export function resetIds() { nextId = 1; }
