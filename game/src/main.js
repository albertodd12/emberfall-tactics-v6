// main.js — Emberfall Tactics game state, turn flow, input and the render loop.
// Click a hero, click blue to move, click a red-ringed enemy to attack;
// the preview panel shows the exact hit breakdown before you commit.
import { VIEW_W, VIEW_H, makeRng, manhattan, pixelToTile, tileCenter, clamp } from './config.js';
import { MAPS, terrainChar } from './maps.js';
import { HERO_CLASSES, makeHero, makeEnemy, resetIds } from './units.js';
import { reachableTiles, pathTo, attackTiles, inRange } from './pathfinding.js';
import { hitBreakdown, resolveAttack, healUnit, isFlanked } from './combat.js';
import { planEnemyTurn } from './enemy-ai.js';
import { drawBackdrop, drawTerrain, drawOverlays, drawPreviewMarkers, drawBoat, drawWalls, drawCover, drawCoverLabels, drawAtmosphere } from './render-board.js';
import { drawUnits, drawUnitPlates } from './render-units.js';
import { drawTopBar, drawSidePanel, drawTitle, drawEndPanel } from './render-hud.js';
import { sfx, toggleSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7);

const state = {
  mapIndex: 0, map: MAPS[0], units: [], turn: 1, phase: 'title',
  selected: null, hoverUnit: null, cursor: { x: 1, y: 4 }, mode: 'move',
  reach: null, rangeTiles: null, hoverPath: null, preview: null,
  log: [], floaters: [], projectiles: [], buttons: [], walls: new Set(),
  boat: { key: 'boat', name: 'Boat', x: 5, y: 8, px: 0, py: 0, ap: 1, move: 6, passenger: null }, boatSelected: false,
  stats: { dealt: 0, taken: 0, kills: 0, misses: 0 }, rng: makeRng(seed), coach: 0, overlay: true, endReason: '', momentum: 0,
  gameMode: 'campaign', cover: new Map(), coverTotal: 0, smashed: 0,
};
const coverKeys = () => new Set(state.cover.keys());
const blockedKeys = () => new Set([...state.walls, ...state.cover.keys()]);

function log(line) { state.log.push(line); if (state.log.length > 30) state.log.shift(); }
function floater(u, text, color = '#ffffff', size = 24) {
  const { px, py } = tileCenter(u.x, u.y);
  state.floaters.push({ text, color, size, px, py: py - 34, age: 0 });
}
function projectile(from, to, color = '#ffd24d') {
  const a = tileCenter(from.x, from.y), b = tileCenter(to.x, to.y);
  state.projectiles.push({ x0: a.px, y0: a.py - 18, x1: b.px, y1: b.py - 18, k: 0, color });
}
function snapPixels() {
  for (const u of state.units) { const c = tileCenter(u.x, u.y); u.px = c.px; u.py = c.py; }
  const bc = tileCenter(state.boat.x, state.boat.y); state.boat.px = bc.px; state.boat.py = bc.py;
}

function startMap(index, gameMode = state.gameMode) {
  resetIds();
  state.gameMode = gameMode;
  state.mapIndex = index; state.map = MAPS[index];
  state.rng = makeRng(seed + index * 101);
  state.units = [
    ...HERO_CLASSES.map((cls, i) => makeHero(cls, ...state.map.heroes[i])),
    ...state.map.enemies.map(([kind, x, y]) => makeEnemy(kind, x, y)),
  ];
  state.turn = 1; state.phase = 'player'; state.selected = null; state.preview = null;
  state.walls = new Set(); state.boatSelected = false;
  state.cover = new Map((state.map.cover ?? []).map(([x, y]) => [x + ',' + y, { x, y, hp: 12, maxHp: 12 }]));
  state.coverTotal = state.cover.size; state.smashed = 0;
  const [bx, by] = state.map.boat ?? [5, 8];
  state.boat = { key: 'boat', name: 'Boat', x: bx, y: by, px: 0, py: 0, ap: 1, move: 6, passenger: null };
  state.stats = { dealt: 0, taken: 0, kills: 0, misses: 0 }; state.coach = 0; state.endReason = ''; state.momentum = 0;
  state.log = [`${state.map.title} — OBJECTIVE: ${state.map.objective}.`, state.map.brief];
  snapPixels();
  selectUnit(state.units.find(u => u.key === 'defender'));
}
function selectUnit(u) {
  state.boatSelected = false;
  state.selected = u; state.mode = 'move'; state.preview = null; state.hoverPath = null;
  if (u && u.team === 'hero' && u.ap > 0) {
    state.reach = reachableTiles(state.map, state.units, u, blockedKeys());
    state.rangeTiles = attackTiles(u);
  } else { state.reach = null; state.rangeTiles = u ? attackTiles(u) : null; }
  return u;
}
function refreshSelection() { if (state.selected) selectUnit(state.selected); }
function unitAt(x, y) { return state.units.find(u => u.alive && !u.aboard && u.x === x && u.y === y); }
function selectBoat() { state.selected = null; state.boatSelected = true; state.mode = 'move'; state.preview = null; state.rangeTiles = null; state.reach = state.boat.ap > 0 ? reachableTiles(state.map, state.units, state.boat, blockedKeys()) : null; }

function checkEnd() {
  const foes = state.units.filter(u => u.team === 'enemy' && u.alive);
  const heroes = state.units.filter(u => u.team === 'hero' && u.alive);
  const boss = state.units.find(u => u.boss);
  const bossDead = !boss || !boss.alive;
  const bellHeld = heroes.some(u => terrainChar(state.map, u.x, u.y) === 'B');
  const win = reason => { state.phase = 'won'; state.endReason = reason; sfx.bell(); log(reason); return true; };
  if (!heroes.length) { state.phase = 'lost'; state.endReason = 'LINE BROKEN — all heroes fallen'; log('The heroes have fallen.'); return true; }
  if (!foes.length) return win(state.gameMode === 'campaign' && state.mapIndex === 5
    ? 'CAMPAIGN COMPLETE 6/6 — the Tyrant has fallen!' : 'ROUTED — every enemy defeated');
  if (state.map.win === 'bell' && bossDead && bellHeld)
    return win('BELL RUNG — objective complete');
  if (state.map.win === 'boss' && bossDead)
    return win(state.gameMode === 'campaign' ? 'CAMPAIGN COMPLETE 6/6 — the Tyrant has fallen!' : 'TYRANT SLAIN — boss finale won');
  if (state.map.win === 'smash' && state.coverTotal > 0 && state.cover.size === 0)
    return win('COVER BROKEN — all barricades smashed');
  if (state.map.win === 'hold' && state.turn > (state.map.holdTurns ?? 6))
    return win(`RIVER HELD — survived ${state.map.holdTurns} turns`);
  if (state.turn >= 25) { // sudden death: first side to lose a unit from here loses
    const heroDown = state.units.some(u => u.team === 'hero' && !u.alive);
    const foeDown = state.units.some(u => u.team === 'enemy' && !u.alive);
    if (heroDown !== foeDown) {
      state.phase = foeDown ? 'won' : 'lost';
      state.endReason = 'SUDDEN DEATH — first defeat decides';
      log(state.endReason); return true;
    }
  }
  if (state.turn > 30) { // turn cap: higher remaining HP% wins, no draws
    const pct = t => { const us = state.units.filter(u => u.team === t); return us.reduce((a,u)=>a+Math.max(0,u.hp),0) / us.reduce((a,u)=>a+u.maxHp,0); };
    state.phase = pct('hero') >= pct('enemy') ? 'won' : 'lost';
    state.endReason = `TURN CAP 30 — HP ${Math.round(pct('hero')*100)}% vs ${Math.round(pct('enemy')*100)}%`;
    log(state.endReason); return true;
  }
  return false;
}

function applyHit(attacker, target, result) {
  projectile(attacker, target, attacker.team === 'hero' ? '#ffd24d' : '#ff5a4e');
  if (result.hit) {
    floater(target, `-${result.damage}`, attacker.team === 'hero' ? '#ffb84d' : '#ff7a6b', 28);
    if (attacker.team === 'hero') state.stats.dealt += result.damage; else state.stats.taken += result.damage;
    sfx.hit();
    log(`${attacker.name} hits ${target.name} for ${result.damage} (${result.roll} ≤ ${result.chance}%).`);
    if (result.killed) {
      floater(target, 'FELLED!', '#ffd24d', 26);
      if (attacker.team === 'hero') state.stats.kills++;
      log(`${target.name} is felled!`);
    }
  } else {
    floater(target, 'MISS', '#a9bdd8', 24);
    if (attacker.team === 'hero') state.stats.misses++;
    sfx.miss();
    log(`${attacker.name} missed ${target.name}: ${result.why} (${result.roll} > ${result.chance}%).`);
  }
}

function heroAttack(hero, target, opts = {}) {
  if (hero.ap <= 0) return;
  hero.ap--; state.preview = null; if (state.coach < 3) state.coach = 3;
  const flanked = isFlanked(state.units, target, 'hero');
  if (state.momentum >= 100 && !opts.bonusDamage) { opts = { ...opts, bonusDamage: 6 }; state.momentum = 0; floater(hero, '⚡ MOMENTUM +6!', '#5cffa6', 26); log('Momentum unleashed: +6 damage!'); }
  const result = resolveAttack(state, hero, target, opts);
  if (result.hit && flanked) { state.momentum = Math.min(100, state.momentum + 34); log(`Flank! Momentum ${state.momentum}/100.`); }
  if (result.killed) state.momentum = Math.min(100, state.momentum + 34);
  applyHit(hero, target, result);
  if (target.alive && result.breakdown.counter > 0 && hero.alive) {
    const back = resolveAttack(state, target, hero);
    setTimeout(() => { applyHit(target, hero, back); checkEnd(); }, 420);
  }
  if (!checkEnd()) refreshSelection();
}

function useAbility(hero, tile) {
  if (hero.ap <= 0 || hero.cd > 0) return;
  const done = () => { hero.ap--; hero.cd = hero.ability.cd; state.mode = 'move'; if (!checkEnd()) refreshSelection(); };
  if (hero.key === 'defender') {
    hero.guarding = true;
    for (const a of state.units) if (a.alive && a.team === 'hero' && manhattan(a, hero) <= 1) a.guarding = true;
    floater(hero, '🛡 SHIELD WALL', '#39c2ff', 22); sfx.select();
    log('Bram the Defender raises Shield Wall — adjacent allies take half damage.');
    done();
  } else if (hero.key === 'mage') {
    sfx.nova(); floater(hero, '✦ NOVA!', '#c792ff', 30);
    for (const e of state.units.filter(u => u.alive && u.team === 'enemy' && manhattan(u, hero) <= 1)) {
      e.hp -= 9; e.flash = 1; state.stats.dealt += 9; floater(e, '-9', '#ffb84d', 26);
      if (e.hp <= 0) { e.hp = 0; e.alive = false; state.stats.kills++; log(`${e.name} is felled by Nova!`); }
    }
    log('Odile unleashes Nova on every adjacent enemy.');
    done();
  } else if (hero.key === 'support') {
    let raised = 0;
    for (const dx of [-1, 0, 1]) {
      const wx = hero.x + dx, wy = hero.y + 1; // wall on the tiles BELOW the support
      if (wx >= 0 && wx < 12 && wy < 9 && terrainChar(state.map, wx, wy) !== '~' && !unitAt(wx, wy) && !state.cover.has(wx + ',' + wy)) { state.walls.add(wx + ',' + wy); raised++; }
    }
    floater(hero, '🧱 STONE WALL', '#ffe9a8', 24); sfx.select();
    log(`Maren raises a Stone Wall below her (${raised} tiles) — no flanking through it!`);
    done();
  } else if (hero.key === 'assassin') {
    if (!tile) {
      state.mode = 'ability';
      state.rangeTiles = [];
      for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
        const besideEnemy = state.units.some(u => u.alive && u.team === 'enemy' && manhattan(u, { x, y }) === 1);
        if (besideEnemy && manhattan(hero, { x, y }) <= 5 && terrainChar(state.map, x, y) !== '~'
          && !unitAt(x, y) && !blockedKeys().has(x + ',' + y)) state.rangeTiles.push({ x, y });
      }
      log('Vex melts into shadow — click a violet tile beside an enemy to Shadowstep.');
    } else if (state.rangeTiles?.some(p => p.x === tile.x && p.y === tile.y)) {
      hero.x = tile.x; hero.y = tile.y; snapPixels();
      floater(hero, '◈ SHADOWSTEP', '#ff4d8d', 24); sfx.move();
      log('Vex Shadowsteps beside the enemy — flank them for an ambush!');
      done();
    } else log('Shadowstep needs an empty tile beside an enemy, within 5 tiles.');
  } else if (!tile) {
    state.mode = 'ability';
    state.rangeTiles = attackTiles({ ...hero, range: hero.key === 'archer' ? [2, 4] : hero.key.startsWith('spear') ? [1, 2] : [1, 1] });
    log(`${hero.name} aims ${hero.ability.name} — click a highlighted tile.`);
  } else if (hero.key === 'archer') {
    sfx.bow();
    for (const e of state.units.filter(u => u.alive && u.team === 'enemy'
      && Math.abs(u.x - tile.x) <= 1 && Math.abs(u.y - tile.y) <= 1)) {
      e.hp -= 6; e.flash = 1; state.stats.dealt += 6; floater(e, '-6', '#ffb84d', 24);
      if (e.hp <= 0) { e.hp = 0; e.alive = false; state.stats.kills++; log(`${e.name} is felled by Volley!`); }
    }
    floater(hero, '🏹 VOLLEY', '#ffb84d', 22);
    log('Syl rains a Volley over a 3×3 area.');
    done();
  } else if (hero.key.startsWith('spear')) {
    const target = unitAt(tile.x, tile.y);
    if (target && target.team === 'enemy' && manhattan(hero, target) <= 2) {
      hero.cd = hero.ability.cd;
      heroAttack(hero, target, { alwaysHit: true, bonusDamage: 5 });
      state.mode = 'move';
    }
  } else if (hero.key === 'fighter') {
    const target = unitAt(tile.x, tile.y);
    if (target && target.team === 'enemy' && manhattan(hero, target) === 1) {
      if (!isFlanked(state.units, target, 'hero')) { log('Backstab needs the enemy flanked on 2 sides.'); return; }
      hero.cd = hero.ability.cd;
      heroAttack(hero, target, { alwaysHit: true, bonusDamage: 8 });
      state.mode = 'move';
    }
  }
}

function endTurn() {
  if (state.phase !== 'player') return;
  state.phase = 'enemy'; state.preview = null; state.reach = null;
  state.rangeTiles = null; state.hoverPath = null; sfx.turn();
  log(`— Enemy phase, turn ${state.turn} —`);
  const foes = state.units.filter(u => u.alive && u.team === 'enemy')
    .sort((a, b) => b.speed - a.speed);
  let i = 0;
  const step = () => {
    if (state.phase !== 'enemy') return;
    if (i >= foes.length) return startPlayerTurn();
    const foe = foes[i++];
    if (!foe.alive) return step();
    state.selected = foe;
    const plan = planEnemyTurn(state, foe);
    if (plan?.moveTo) { foe.x = plan.moveTo.x; foe.y = plan.moveTo.y; }
    setTimeout(() => {
      if (plan?.target?.alive) {
        const result = resolveAttack(state, foe, plan.target);
        applyHit(foe, plan.target, result);
      } else log(`${foe.name} advances through the embers.`);
      if (!checkEnd()) setTimeout(step, 520);
    }, 480);
  };
  setTimeout(step, 420);
}

function startPlayerTurn() {
  state.turn++; state.phase = 'player'; state.boat.ap = 1; // boat sails once per turn
  for (const u of state.units) {
    if (u.team !== 'hero' || !u.alive) continue;
    u.ap = 2; u.guarding = false; if (u.cd > 0) u.cd--;
    if (terrainChar(state.map, u.x, u.y) === 'S' && u.hp < u.maxHp) {
      const healed = healUnit(u, 6);
      floater(u, `+${healed} shrine`, '#5cffa6', 20);
      log(`The Ember Shrine mends ${u.name} for ${healed} HP.`);
    }
  }
  sfx.turn();
  log(`— Turn ${state.turn}: your move —`);
  if (checkEnd()) return;
  const first = state.units.find(u => u.alive && u.team === 'hero');
  if (first) selectUnit(first);
}

function handleTile(tile) {
  if (state.phase !== 'player' || !tile) return;
  state.cursor = tile;
  const clicked = unitAt(tile.x, tile.y);
  const hero = state.selected?.team === 'hero' ? state.selected : null;
  const boat = state.boat;
  if (tile.x === boat.x && tile.y === boat.y) {
    if (hero && hero.ap > 0 && !boat.passenger && manhattan(hero, boat) === 1) {
      hero.ap--; hero.aboard = true; hero.x = boat.x; hero.y = boat.y; boat.passenger = hero;
      sfx.move(); log(`${hero.name} boards the boat — sail below the bridges and flank them!`);
      selectBoat(); return;
    }
    selectBoat(); sfx.select();
    log(boat.passenger ? `Boat carrying ${boat.passenger.name}: click blue water to sail (1x/turn), click a bank to land.` : 'Boat: move a hero next to it and click it to board.');
    return;
  }
  if (state.boatSelected) {
    if (boat.passenger && manhattan(tile, boat) === 1 && terrainChar(state.map, tile.x, tile.y) !== '~' && !clicked && !blockedKeys().has(tile.x + ',' + tile.y)) {
      const p = boat.passenger; boat.passenger = null; p.aboard = false; p.x = tile.x; p.y = tile.y;
      snapPixels(); sfx.move(); log(`${p.name} lands from the boat — FLANK from below!`);
      selectUnit(p); checkEnd(); return;
    }
    if (boat.ap > 0 && state.reach?.dist.has(tile.x + ',' + tile.y)) {
      boat.x = tile.x; boat.y = tile.y; boat.ap = 0; if (state.coach < 2) state.coach = 2; // one sail per turn
      if (boat.passenger) { boat.passenger.x = tile.x; boat.passenger.y = tile.y; }
      sfx.move(); log('The boat sails the river (once per turn). Click a bank tile to land.');
      selectBoat(); return;
    }
  }
  const coverObj = state.cover.get(tile.x + ',' + tile.y);
  if (coverObj && hero && hero.ap > 0 && manhattan(hero, tile) >= 1 && manhattan(hero, tile) <= hero.range[1]) {
    hero.ap--; state.preview = null;
    coverObj.hp -= hero.dmg; state.stats.dealt += hero.dmg; sfx.hit();
    if (coverObj.hp <= 0) {
      state.cover.delete(tile.x + ',' + tile.y); state.smashed++;
      floater({ x: tile.x, y: tile.y }, '💥 COVER SMASHED!', '#ffd24d', 25);
      log(`${hero.name} smashes the barricade — their -25 cover is gone! (${state.smashed}/${state.coverTotal})`);
      state.momentum = Math.min(100, state.momentum + 17);
    } else {
      floater({ x: tile.x, y: tile.y }, `BARRICADE ${coverObj.hp}/${coverObj.maxHp}`, '#ffb84d', 21);
      log(`${hero.name} cracks the barricade (${coverObj.hp}/${coverObj.maxHp} HP) — one more hit breaks the cover.`);
    }
    if (!checkEnd()) refreshSelection();
    return;
  }
  if (state.mode === 'ability' && hero) { useAbility(hero, tile); return; }
  if (clicked?.team === 'hero') { selectUnit(clicked); sfx.select(); return; }
  if (clicked?.team === 'enemy' && hero && hero.ap > 0 && inRange(hero, clicked)) {
    heroAttack(hero, clicked); return;
  }
  if (hero && hero.ap > 0 && state.reach?.dist.has(tile.x + ',' + tile.y)) {
    hero.x = tile.x; hero.y = tile.y; hero.ap--; if (state.coach < 1) state.coach = 1; sfx.move();
    log(`${hero.name} moves to ${terrainChar(state.map, tile.x, tile.y) === 'B' ? 'the Drowned Bell' : 'a new position'} (${hero.ap} AP left).`);
    if (!checkEnd()) refreshSelection();
    return;
  }
  if (clicked) { state.selected = clicked; state.reach = null; state.rangeTiles = attackTiles(clicked); }
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { px: (ev.clientX - r.left) * VIEW_W / r.width, py: (ev.clientY - r.top) * VIEW_H / r.height };
}
canvas.addEventListener('pointerdown', ev => {
  const { px, py } = canvasPos(ev);
  const btn = state.buttons.find(b => b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (btn) {
    if (btn.id === 'begin' || btn.id === 'mode-campaign') startMap(state.phase !== 'title' && state.gameMode === 'campaign' ? state.mapIndex : 0, 'campaign');
    else if (btn.id === 'mode-skirmish') startMap((state.mapIndex + 1 + Math.floor(state.rng() * 5)) % 6, 'skirmish');
    else if (btn.id === 'mode-boss') startMap(5, 'boss');
    else if (btn.id.startsWith('mission-')) startMap(Number(btn.id.slice(8)), 'skirmish');
    else if (btn.id === 'next') startMap(state.gameMode === 'skirmish' ? (state.mapIndex + 1) % 6 : state.mapIndex + 1, state.gameMode);
    else if (btn.id === 'again') startMap(state.gameMode === 'boss' ? 5 : 0, state.gameMode);
    else if (btn.id === 'end') endTurn();
    else if (btn.id === 'wait' && state.selected) { state.selected.ap = 0; log(`${state.selected.name} waits.`); refreshSelection(); }
    else if (btn.id === 'ability' && state.selected) useAbility(state.selected, null);
    return;
  }
  handleTile(pixelToTile(px, py));
});
canvas.addEventListener('pointermove', ev => {
  const { px, py } = canvasPos(ev);
  const tile = pixelToTile(px, py);
  state.hoverUnit = tile ? unitAt(tile.x, tile.y) ?? null : null;
  const hero = state.selected?.team === 'hero' ? state.selected : null;
  state.hoverPath = null; state.preview = null;
  if (!tile || !hero || state.phase !== 'player') return;
  if (state.reach) state.hoverPath = pathTo(state.reach, hero, tile.x, tile.y);
  const target = unitAt(tile.x, tile.y);
  if (target?.team === 'enemy' && hero.ap > 0 && inRange(hero, target)) {
    state.preview = { attacker: hero, target, bd: hitBreakdown(state.map, state.units, hero, target, state.walls, coverKeys()) };
  }
  const cov = state.cover.get(tile.x + ',' + tile.y);
  if (cov && hero.ap > 0 && manhattan(hero, tile) >= 1 && manhattan(hero, tile) <= hero.range[1]) {
    state.preview = { attacker: hero, target: { name: 'Barricade', x: tile.x, y: tile.y, hp: cov.hp },
      bd: { chance: 100, damage: hero.dmg, flanked: false, kills: hero.dmg >= cov.hp, coverSmash: true, parts: [] } };
  }
});
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'r') { state.overlay = !state.overlay; log(`Range overlay ${state.overlay ? 'ON' : 'OFF'} (R).`); return; }
  if (k === 'g') { state.coach = 3; return; }
  if (k === 'm') { log(toggleSound() ? 'Sound on.' : 'Sound off.'); return; }
  if (state.phase === 'title') {
    if (k === 'enter' || k === ' ') startMap(0, 'campaign');
    else if (k === 's') startMap(1, 'skirmish');
    else if (k === 'b') startMap(5, 'boss');
    return;
  }
  if (state.phase !== 'player') return;
  const moves = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (moves[k]) {
    state.cursor = { x: clamp(state.cursor.x + moves[k][0], 0, 11), y: clamp(state.cursor.y + moves[k][1], 0, 8) };
    ev.preventDefault();
  } else if (k === 'tab') {
    const heroes = state.units.filter(u => u.alive && u.team === 'hero');
    const idx = heroes.indexOf(state.selected);
    selectUnit(heroes[(idx + 1) % heroes.length]); sfx.select(); ev.preventDefault();
  } else if (k === 'enter' || k === ' ') handleTile(state.cursor);
  else if (k === 'e') endTurn();
  else if (k === '1' && state.selected?.team === 'hero') useAbility(state.selected, null);
  else if (k === 'escape') { state.mode = 'move'; refreshSelection(); }
});

// staged screenshot states (?shot=cover|ability|enemy|victory)
const shot = params.get('shot');
if (shot) {
  startMap(0);
  stageShot(state, shot, {
    select: key => selectUnit(state.units.find(u => u.key === key)),
    preview: (attacker, target) => {
      state.preview = { attacker, target, bd: hitBreakdown(state.map, state.units, attacker, target, state.walls, coverKeys()) };
    },
    floater, projectile, snapPixels, startMap,
  });
} else {
  startMap(0);
  state.phase = 'title';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const u of state.units) {
    const c = tileCenter(u.x, u.y);
    u.px += (c.px - u.px) * Math.min(1, dt / 130);
    u.py += (c.py - u.py) * Math.min(1, dt / 130);
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 350);
  }
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter(f => f.age < 1400);
  for (const p of state.projectiles) p.k += dt / 380;
  state.projectiles = state.projectiles.filter(p => p.k < 1);

  drawBackdrop(ctx, now);
  const bc = tileCenter(state.boat.x, state.boat.y);
  state.boat.px += (bc.px - state.boat.px) * Math.min(1, dt / 130);
  state.boat.py += (bc.py - state.boat.py) * Math.min(1, dt / 130);
  drawTerrain(ctx, state, now);
  drawCover(ctx, state);
  drawWalls(ctx, state);
  drawBoat(ctx, state, now);
  if (state.overlay) drawOverlays(ctx, state, now);
  drawUnits(ctx, state, now);
  drawPreviewMarkers(ctx, state);
  drawCoverLabels(ctx, state); // above figures+reticle, below plates (Vex 8,2 / cover 8,3)
  drawUnitPlates(ctx, state);
  drawAtmosphere(ctx, now); // L6 vignette + embers, HUD stays crisp on top
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'won' || state.phase === 'lost') drawEndPanel(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__emberfall = state; // play-test hook: live state for automated checks
