// shots.js — deterministic staged states for the four entry screenshots.
// v9 claims, one per shot: 1) MONEY SHOT — Tyrant 92/92 pinned on Bridge 1,
// Shadowstep ambush preview, boat flank arrow to Bridge 2, cracked cover;
// 2) Stone Wall + smashed barricade, 3) boss finale enemy phase,
// 4) campaign-complete victory. Truth panel + 8-hero strip in every shot.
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
  const kai = place(state, 'spear', 6, 7, 27);
  kai.aboard = true;
  state.boat.x = 6; state.boat.y = 7; state.boat.passenger = kai; state.boat.ap = 0;
  const vex = place(state, 'assassin', 4, 6, 21);
  const foes = state.units.filter(u => u.team === 'enemy');
  const spots = [[9, 1, 18], [10, 4, 15], [9, 6, 18], [8, 4, 12], [10, 7, 15], [8, 0, 18], [10, 2, 38]];
  foes.forEach((u, i) => { const [x, y, hp] = spots[i]; u.x = x; u.y = y; u.hp = hp; u.alive = true; });
  state.turn = 3; state.coach = 3; state.momentum = 68;
  state.stats = { dealt: 47, taken: 19, kills: 0, misses: 1 };
  state.log = [
    'Bram the Defender holds the middle bridge.',
    'Kai sails below — boat flank route!',
    'Two bridges up top, one boat below. Choose!',
  ];
  return vex;
}

export function stageShot(state, name, api) {
  if (name === 'cover' || name === 'victory') api.startMap(5, 'campaign');
  else if (name === 'enemy') api.startMap(5, 'boss');
  else api.startMap(0, 'campaign');
  if (name === 'cover') {
    // L1 money shot: one focal moment — the 92-HP Tyrant pinned at the east
    // mouth of Bridge 1 (Bram ON the bridge, Vex Shadowstepped behind it),
    // Pip holding Bridge 2, Kai's boat flank arrow landing beside Rin.
    place(state, 'defender', 6, 2, 34);
    place(state, 'mage', 2, 3, 17);
    place(state, 'support', 3, 5, 26);
    place(state, 'archer', 1, 1, 22);
    place(state, 'fighter', 6, 6, 28);
    place(state, 'spear2', 7, 6, 27);
    const kai = place(state, 'spear', 5, 4, 27);
    kai.aboard = true;
    state.boat.x = 5; state.boat.y = 4; state.boat.passenger = kai; state.boat.ap = 0;
    const vex = place(state, 'assassin', 8, 2, 21);
    const foes = state.units.filter(u => u.team === 'enemy');
    const spots = [[8, 0, 18], [11, 1, 15], [9, 3, 24], [8, 4, 20], [11, 4, 15],
      [11, 6, 18], [9, 6, 24], [10, 7, 18], [7, 2, 92]];
    foes.forEach((u, i) => { const [x, y, hp] = spots[i]; u.x = x; u.y = y; u.hp = hp; u.alive = true; });
    const tyrant = state.units.find(u => u.key === 'tyrant');
    const cov = state.cover.get('8,3'); if (cov) cov.hp = 3; // cracked barricade, pips showing
    state.turn = 3; state.coach = 3; state.momentum = 68;
    state.stats = { dealt: 47, taken: 19, kills: 0, misses: 1 };
    const sel = api.select('assassin');
    state.reach = null; state.rangeTiles = null; // clean money shot, preview is the focus
    api.preview(sel, tyrant);
    state.log = ['Bram pins the Tyrant on Bridge 1.', 'Vex Shadowsteps behind it — AMBUSH!',
      'Pip holds Bridge 2. Kai sails the channel to flank!'];
    state.cursor = { x: 7, y: 2 };
  } else if (name === 'ability') {
    midBattle(state);
    const maren = state.units.find(u => u.key === 'support');
    state.walls = new Set(['2,6', '3,6', '4,6']);
    api.floater(maren, '🧱 STONE WALL', '#ffe9a8', 24);
    // a barricade already smashed this turn + one cracked, cover claim visible
    state.cover.delete('4,2'); state.smashed = 1;
    const cov = state.cover.get('9,4'); if (cov) cov.hp = 4;
    api.floater({ x: 3, y: 3 }, '💥 COVER SMASHED!', '#ffd24d', 25);
    const syl = api.select('archer');
    state.reach = null; state.rangeTiles = null; // clean board: wall + cover claim
    state.cursor = { x: 9, y: 4 };
    state.log = ['Syl smashes the barricade — cover gone!', 'Maren Stone Walls below her: no flanking through it.', 'Kai rides the boat below — land and flank!'];
    void syl;
  } else if (name === 'enemy') {
    // Boss finale, enemy phase: Tyrant advances on the north bridge.
    place(state, 'defender', 4, 2, 30);
    place(state, 'mage', 2, 3, 16);
    place(state, 'support', 3, 5, 24);
    place(state, 'archer', 1, 1, 20);
    place(state, 'fighter', 1, 7, 25);
    place(state, 'spear', 3, 7, 27);
    place(state, 'spear2', 4, 6, 22);
    const vex = place(state, 'assassin', 6, 5, 21);
    vex.aboard = true;
    state.boat.x = 6; state.boat.y = 5; state.boat.passenger = vex; state.boat.ap = 0;
    const tyrant = state.units.find(u => u.key === 'tyrant');
    tyrant.x = 7; tyrant.y = 2;
    const raider = state.units.find(u => u.key === 'raider'); raider.x = 9; raider.y = 3; tyrant.hp = 64;
    state.turn = 4; state.coach = 3; state.momentum = 34;
    state.phase = 'enemy'; state.reach = null; state.rangeTiles = null; state.preview = null;
    state.selected = tyrant;
    state.stats = { dealt: 88, taken: 36, kills: 2, misses: 2 };
    state.log = ['BOSS FINALE — kill the Ember Tyrant!', 'ENEMY PHASE — the Tyrant crosses the north bridge!', 'Vex sails the channel for the flank ambush.'];
    api.projectile(tyrant, state.units.find(u => u.key === 'defender'), '#ff5a4e');
    api.floater(state.units.find(u => u.key === 'defender'), '-9', '#ff7a6b', 28);
    api.floater(tyrant, '☠ EMBER TYRANT', '#ff5a4e', 24);
    state.cursor = { x: 7, y: 2 };
  } else if (name === 'victory') {
    for (const u of state.units) if (u.team === 'enemy') { u.alive = false; u.hp = 0; }
    place(state, 'defender', 7, 2, 26);
    place(state, 'mage', 3, 3, 14);
    place(state, 'support', 4, 5, 24);
    place(state, 'archer', 2, 1, 18);
    place(state, 'fighter', 10, 2, 19); // on the Bell
    place(state, 'assassin', 9, 3, 21);
    place(state, 'spear', 7, 7, 27);
    place(state, 'spear2', 8, 6, 20);
    state.boat.x = 6; state.boat.y = 7; state.boat.passenger = null;
    state.turn = 8; state.coach = 3; state.momentum = 100;
    state.endReason = 'CAMPAIGN COMPLETE 6/6 — the Tyrant has fallen!';
    state.stats = { dealt: 214, taken: 57, kills: 9, misses: 3 };
    state.phase = 'won'; state.selected = null; state.reach = null; state.rangeTiles = null;
    state.log.push('Pip rings the Bell — campaign complete!');
  }
  api.snapPixels();
}
