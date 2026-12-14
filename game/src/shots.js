// shots.js — deterministic staged states for the four entry screenshots.
// v5 staging: the Assassin owns the flank — cover ambush kill, boat route
// in the ability shot, support Stone Wall, 8-hero lineup.
export const SHOT_NAMES = ['cover', 'ability', 'enemy', 'victory'];

function place(state, key, x, y, hp) {
  const u = state.units.find(v => v.key === key && v.alive) ?? state.units.find(v => v.key === key);
  if (u) { u.x = x; u.y = y; if (hp) u.hp = hp; u.alive = true; u.aboard = false; }
  return u;
}
function midBattle(state) {
  place(state, 'defender', 4, 4, 34);
  place(state, 'mage', 2, 3, 17);
  place(state, 'support', 3, 5, 26);
  place(state, 'archer', 1, 2, 22);
  place(state, 'fighter', 1, 6, 28);
  place(state, 'spear2', 4, 7, 27);
  place(state, 'spear', 2, 8, 27);
  const vex = place(state, 'assassin', 6, 7, 21);
  vex.aboard = true;
  state.boat.x = 6; state.boat.y = 7; state.boat.passenger = vex; state.boat.ap = 0;
  const foes = state.units.filter(u => u.team === 'enemy');
  const spots = [[9, 1, 18], [10, 4, 15], [9, 6, 18], [8, 4, 12], [10, 7, 15], [8, 0, 18], [10, 2, 38]];
  foes.forEach((u, i) => { const [x, y, hp] = spots[i]; u.x = x; u.y = y; u.hp = hp; u.alive = true; });
  state.turn = 3; state.coach = 3; state.momentum = 68;
  state.stats = { dealt: 47, taken: 19, kills: 0, misses: 1 };
  state.log = [
    'Bram the Defender holds the middle bridge.',
    'Vex the Assassin sails below — flanking route!',
    'Two bridges up top, one boat below. Choose!',
  ];
}

export function stageShot(state, name, api) {
  midBattle(state);
  if (name === 'cover') {
    place(state, 'fighter', 1, 6, 28);
    const vex = place(state, 'assassin', 8, 5, 21);
    vex.aboard = false; state.boat.passenger = null;
    place(state, 'spear2', 7, 4, 27);
    const brute = state.units.find(u => u.key === 'brute');
    brute.x = 8; brute.y = 4; brute.hp = 12;
    const sel = api.select('assassin');
    api.preview(sel, brute);
    api.floater(vex, '◈ AMBUSH', '#ff4d8d', 24);
    state.log = ['Rin pins the Brute from the bridge.', 'Vex Shadowsteps in below — AMBUSH!', 'Flanked assassin: +6 damage, no counter.'];
    state.cursor = { x: 8, y: 4 };
  } else if (name === 'ability') {
    const maren = state.units.find(u => u.key === 'support');
    state.walls = new Set(['2,6', '3,6', '4,6']);
    api.floater(maren, '🧱 STONE WALL', '#ffe9a8', 24);
    const vex = api.select('assassin');
    state.reach = null; state.rangeTiles = null; // aboard: boat rules, no walk overlay
    state.log.push('Vex rides the boat below — land and flank!');
    state.cursor = { x: 6, y: 7 };
  } else if (name === 'enemy') {
    state.phase = 'enemy'; state.coach = 3; state.momentum = 34;
    state.reach = null; state.rangeTiles = null; state.preview = null;
    const brute = state.units.find(u => u.key === 'brute');
    brute.x = 6; brute.y = 4;
    const vex = place(state, 'assassin', 8, 5, 21);
    vex.aboard = false; state.boat.passenger = null;
    state.selected = brute;
    state.log.push('ENEMY PHASE — the Brute crosses the middle bridge!');
    api.projectile(brute, state.units.find(u => u.key === 'defender'), '#ff5a4e');
    api.floater(state.units.find(u => u.key === 'defender'), '-7', '#ff7a6b', 28);
  } else if (name === 'victory') {
    for (const u of state.units) if (u.team === 'enemy') { u.alive = false; u.hp = 0; }
    const vex = state.units.find(u => u.key === 'assassin');
    vex.aboard = false; state.boat.passenger = null;
    place(state, 'fighter', 10, 1, 19);
    place(state, 'assassin', 9, 3, 21);
    place(state, 'spear', 7, 7, 27);
    state.turn = 7; state.coach = 3; state.momentum = 100; state.endReason = 'RIVER HELD — objective complete';
    state.stats = { dealt: 148, taken: 41, kills: 7, misses: 3 };
    state.phase = 'won';
    state.log.push('Pip rings the Bell — Vex\'s boat flank won it!');
  }
  api.snapPixels();
}
