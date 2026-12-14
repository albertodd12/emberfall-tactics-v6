// render-hud.js — turn-order ribbon, objective banner, unit card, attack
// preview with hit breakdown, ability buttons, combat log and end panels.
import { COLORS, PANEL_X, PANEL_W, VIEW_W } from './config.js';
import { roundRect } from './render-board.js';
import { turnOrder } from './units.js';
import { terrainAt } from './maps.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(36,18,46,0.96)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size, color = COLORS.text, align = 'left', weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function objectiveProgress(state) {
  const boss = state.units.find(u => u.boss);
  const heroes = state.units.filter(u => u.team === 'hero' && u.alive).length;
  const foes = state.units.filter(u => u.team === 'enemy' && u.alive).length;
  if (state.map.win === 'bell') return boss?.alive
    ? `Boss ${boss.hp}/${boss.maxHp} HP · then stand on the Bell ★`
    : 'Boss down — stand a hero on the Bell ★ to win!';
  if (state.map.win === 'boss') return `Tyrant ${Math.max(0, boss?.hp ?? 0)}/${boss?.maxHp ?? 0} HP · flank + smash cover + Momentum`;
  if (state.map.win === 'rout') return `Enemies left ${foes} · heroes standing ${heroes}/8`;
  if (state.map.win === 'hold') return `Survive to turn ${(state.map.holdTurns ?? 6) + 1} · now turn ${state.turn} · heroes ${heroes}/8`;
  if (state.map.win === 'smash') return `Barricades smashed ${state.smashed}/${state.coverTotal} · click one in range to smash`;
  return '';
}
const MODES = [['campaign', '▶ CAMPAIGN'], ['skirmish', '⚔ SKIRMISH'], ['boss', '☠ BOSS FINALE']];
function modeChips(ctx, state, x, y, w, h, fs) {
  const bw = (w - 12) / 3;
  MODES.forEach(([id, label], i) => {
    const bx = x + i * (bw + 6), on = state.gameMode === id;
    const txt = id === 'campaign' ? `▶ CAMPAIGN ${state.mapIndex + 1}/6` : label;
    ctx.fillStyle = on ? '#b06a1d' : 'rgba(38,51,76,0.92)';
    roundRect(ctx, bx, y, bw, h, 8); ctx.fill();
    ctx.strokeStyle = on ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = on ? 3 : 1.6; ctx.stroke();
    text(ctx, txt, bx + bw / 2, y + h / 2 + fs * 0.36, fs, on ? '#ffffff' : COLORS.muted, 'center', 900);
    state.buttons.push({ id: 'mode-' + id, x: bx, y, w: bw, h, enabled: true });
  });
}

export function drawTopBar(ctx, state) {
  state.buttons = [];
  panel(ctx, 14, 10, VIEW_W - 28, 80);
  text(ctx, '🔥 EMBERFALL CAMPAIGN', 28, 38, 20, COLORS.gold, 'left', 900);
  modeChips(ctx, state, 28, 48, 304, 34, 12.5); // mode choice visible in every shot
  text(ctx, `TURN ${state.turn}/30`, 352, 40, 21, '#ffffff', 'left', 900);
  text(ctx, state.phase === 'player' ? 'YOUR MOVE' : state.phase === 'enemy' ? 'ENEMY PHASE' : '',
    352, 64, 13, state.phase === 'player' ? COLORS.hero : COLORS.enemy, 'left', 900);
  text(ctx, state.turn >= 25 ? '⚠ SUDDEN DEATH ACTIVE' : `SUDDEN DEATH IN ${25 - state.turn} · BOAT ${state.boat.ap}/1`, 352, 82, 11, state.turn >= 25 ? '#ff5a4e' : COLORS.gold, 'left', 900);
  // turn-order ribbon: speed order, heroes blue, enemies red, active ringed
  text(ctx, 'TURN ORDER →', 500, 32, 12, COLORS.muted, 'left', 900);
  const order = turnOrder(state.units);
  const step = Math.min(44, 752 / Math.max(1, order.length));
  order.forEach((u, i) => {
    const x = 500 + i * step, y = 58, cw = step - 4;
    ctx.fillStyle = u.cloak;
    roundRect(ctx, x, y - 17, cw, 34, 8); ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffffff' : u.team === 'hero' ? COLORS.hero : COLORS.enemy;
    ctx.lineWidth = state.selected === u ? 3.4 : 2; ctx.stroke();
    text(ctx, u.name.slice(0, 4).toUpperCase(), x + cw / 2, y - 1, 10.5, '#ffffff', 'center', 900);
    text(ctx, `${u.hp}♥`, x + cw / 2, y + 13, 10, COLORS.muted, 'center');
    if (u.team === 'hero' && u.ap <= 0) { ctx.fillStyle = 'rgba(8,12,20,0.62)'; roundRect(ctx, x, y - 17, cw, 34, 8); ctx.fill(); }
  });
  drawTruthPanel(ctx, state);
}

// L3 HUD TRUTH PANEL — every chip reads live sim state, nothing staged.
function drawTruthPanel(ctx, state) {
  const boss = state.units.find(u => u.boss);
  const objShort = state.phase === 'won' ? 'DONE ✓' : state.phase === 'lost' ? 'FAILED'
    : { boss: 'KILL THE TYRANT', bell: 'KILL WARDEN → BELL', rout: 'ROUT EVERY ENEMY',
        hold: `SURVIVE ${(state.map.holdTurns ?? 6)} TURNS`,
        smash: `SMASH ${state.smashed}/${state.coverTotal}` }[state.map.win] ?? 'LIVE';
  const chips = [
    [`☠ BOSS ${boss ? `${Math.max(0, boss.hp)}/${boss.maxHp}` : '—'}`, '#ff5a4e', 186],
    [`⏳ SUDDEN DEATH 25${state.turn >= 25 ? ' ACTIVE!' : ` · in ${25 - state.turn}`}`, '#ffb84d', 276],
    [`★ OBJ: ${state.phase === 'won' || state.phase === 'lost' ? objShort : 'LIVE — ' + objShort}`, '#ffd24d', 330],
    [`⚡ MOMENTUM ${state.momentum ?? 0}/100`, '#ff8ad8', 220],
    [`🧱 COVER -25 · ${state.cover?.size ?? 0} LEFT`, '#5cffa6', 208],
  ];
  let x = 14; const y = 94, h = 26;
  for (const [label, color, w] of chips) {
    ctx.fillStyle = 'rgba(8,10,22,0.94)'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, label, x + w / 2, y + 18, 15.5, '#ffffff', 'center', 900);
    x += w + 8;
  }
}

const HERO_ICONS = { defender: '🛡', mage: '✦', support: '🧱', archer: '🏹',
  fighter: '🗡', spear: '🔱', spear2: '🔱', assassin: '◈' };
export function drawSidePanel(ctx, state) {
  // v9 command deck: objective | 8-hero strip + ability chips | unit + buttons
  panel(ctx, 14, 610, VIEW_W - 28, 102);
  const heroes = state.units.filter(u => u.team === 'hero' && u.alive).length;
  const foes = state.units.filter(u => u.team === 'enemy' && u.alive).length;
  text(ctx, `★ ${state.map.title.toUpperCase()}`, 30, 632, 13, COLORS.muted, 'left', 900);
  text(ctx, state.map.objective, 30, 654, state.map.objective.length > 34 ? 14.5 : 16.5, COLORS.gold, 'left', 900);
  text(ctx, objectiveProgress(state), 30, 674, 12.5, '#ffffff', 'left', 800);
  text(ctx, `⚡ FLANK +20 · ⛵ BOAT 1x · Heroes ${heroes}/8 · Foes ${foes}`, 30, 694, 11.5, COLORS.muted, 'left', 800);
  // L4 hero strip: all 8 heroes, live HP/AP/cooldown, StoneWall+Shadowstep ringed
  const roster = state.units.filter(u => u.team === 'hero');
  roster.forEach((h, i) => {
    const bx = 452 + i * 51, by = 620, bw = 47, bh = 46;
    const special = h.key === 'support' || h.key === 'assassin';
    ctx.fillStyle = h.alive ? h.cloak : '#1c1c26'; roundRect(ctx, bx, by, bw, bh, 9); ctx.fill();
    ctx.strokeStyle = state.selected === h ? '#ffffff' : special ? COLORS.gold : COLORS.hero;
    ctx.lineWidth = state.selected === h || special ? 3.2 : 2; ctx.stroke();
    text(ctx, HERO_ICONS[h.key] ?? '✦', bx + bw / 2, by + 19, 16, '#ffffff', 'center', 900);
    text(ctx, h.name.toUpperCase(), bx + bw / 2, by + 33, 10, '#ffffff', 'center', 900);
    ctx.fillStyle = '#0d1524'; ctx.fillRect(bx + 4, by + 38, bw - 8, 5);
    ctx.fillStyle = h.hp / h.maxHp > 0.35 ? COLORS.good : COLORS.bad;
    ctx.fillRect(bx + 4, by + 38, (bw - 8) * Math.max(0, h.hp / h.maxHp), 5);
    if (h.cd > 0) { // cooldown ring sweep
      ctx.strokeStyle = 'rgba(255,210,77,0.95)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx + bw - 9, by + 9, 6, -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (1 - h.cd / (h.ability.cd || 3))); ctx.stroke();
    }
    if (!h.alive) text(ctx, '✕', bx + bw / 2, by + 30, 22, COLORS.bad, 'center', 900);
  });
  [['support', '🧱 STONE WALL'], ['assassin', '◈ SHADOWSTEP']].forEach(([key, label], i) => {
    const h = roster.find(v => v.key === key);
    const bx = 452 + i * 204, by = 672, bw = 200, bh = 32;
    const ready = h?.alive && h.cd === 0;
    ctx.fillStyle = ready ? 'rgba(90,58,16,0.95)' : 'rgba(38,51,76,0.9)';
    roundRect(ctx, bx, by, bw, bh, 9); ctx.fill();
    ctx.strokeStyle = ready ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = ready ? 2.6 : 1.6; ctx.stroke();
    text(ctx, `${label} ${ready ? 'READY' : h ? `in ${h.cd}` : ''}`, bx + bw / 2, by + 21, 13.5,
      ready ? '#ffffff' : COLORS.muted, 'center', 900);
  });
  const u = state.selected ?? state.hoverUnit;
  if (u) {
    ctx.fillStyle = u.cloak; roundRect(ctx, 868, 620, 44, 44, 10); ctx.fill();
    ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.enemy; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, u.name.slice(0,2).toUpperCase(), 890, 648, 16, '#ffffff', 'center', 900);
    text(ctx, `${u.name} — ${u.title}`, 920, 636, 15.5, '#ffffff', 'left', 900);
    text(ctx, `HP ${u.hp}/${u.maxHp} · Move ${u.move} · Dmg ${u.dmg}`, 920, 654, 12.5, COLORS.muted);
    text(ctx, u.team==='hero' ? `${u.ability.name}${u.cd?` in ${u.cd}`:' READY'} · AP ${u.ap}/2` : (u.boss?'☠ BOSS — kill it to win':'Red ring: click to attack'), 920, 670, 12, COLORS.good, 'left', 900);
  }
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle='rgba(90,16,32,0.94)'; roundRect(ctx,390,546,500,58,12); ctx.fill();
    ctx.strokeStyle=COLORS.enemy; ctx.lineWidth=3; ctx.stroke();
    text(ctx, `⚔ ${p.attacker.name} → ${p.target.name}   ${p.bd.chance}% HIT · DMG ${p.bd.damage}${p.bd.kills?' LETHAL!':''}`, 640, 572, 19, '#ffffff', 'center', 900);
    text(ctx, p.bd.coverSmash ? '💥 SMASH COVER — remove their -25 barricade cover!' : p.bd.flanked ? '⚡ FLANKED +20 — cover negated, ambush damage!' : 'Click target to strike', 640, 594, 14, COLORS.gold, 'center', 900);
  }
  // buttons row inside deck right-bottom is drawn by drawButtons at fixed deck slots
  drawButtons(ctx, state, 868, 672, 384);
}

function drawSteps(ctx, state, x, y, w) {
  const heroes = state.units.filter(u => u.team === 'hero' && u.alive);
  const cur = state.phase !== 'player' ? 0 : state.preview ? 3
    : heroes.every(h => h.ap <= 0) ? 4 : state.selected?.team === 'hero' ? 2 : 1;
  const steps = [['1','PICK','HERO'],['2','BLUE =','MOVE'],['3','RED =','ATTACK'],['4','END','TURN']];
  const bw = (w - 18) / 4;
  steps.forEach(([n, a, b], i) => {
    const bx = x + i * (bw + 6), on = cur === i + 1;
    ctx.fillStyle = on ? '#8a5a1d' : 'rgba(38,51,76,0.85)';
    roundRect(ctx, bx, y, bw, 40, 8); ctx.fill();
    ctx.strokeStyle = on ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = on ? 3 : 1.5; ctx.stroke();
    text(ctx, n, bx + 13, y + 27, 19, on ? '#ffffff' : COLORS.muted, 'center', 900);
    text(ctx, a, bx + 24, y + 17, 10.5, on ? '#ffffff' : COLORS.muted, 'left', 900);
    text(ctx, b, bx + 24, y + 31, 10.5, on ? COLORS.gold : COLORS.muted, 'left', 900);
    if (i < 3) text(ctx, '›', bx + bw + 3, y + 27, 16, COLORS.muted, 'center', 900);
  });
}

function drawUnitCard(ctx, state, u, x, y, w) {
  ctx.fillStyle = u.cloak; roundRect(ctx, x, y - 14, 54, 54, 10); ctx.fill();
  ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.enemy; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, u.name.slice(0, 2).toUpperCase(), x + 27, y + 20, 20, '#ffffff', 'center', 900);
  text(ctx, `${u.name} — ${u.title}`, x + 66, y + 2, 19, '#ffffff', 'left', 900);
  text(ctx, `HP ${u.hp}/${u.maxHp}   Move ${u.move}   Range ${u.range[0]}–${u.range[1]}   Damage ${u.dmg}`,
    x + 66, y + 24, 14, COLORS.muted);
  const terr = terrainAt(state.map, u.x, u.y);
  text(ctx, `On: ${terr.name}${terr.cover ? ` +${terr.cover}% cover` : ''}${terr.height ? ' · high' : ''}`,
    x + 66, y + 44, 13, COLORS.gold, 'left', 600);
  // HP bar
  ctx.fillStyle = '#0d1524'; roundRect(ctx, x, y + 52, w, 12, 6); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > 0.35 ? COLORS.good : COLORS.bad;
  roundRect(ctx, x, y + 52, w * Math.max(0, u.hp / u.maxHp), 12, 6); ctx.fill();
  if (u.team === 'hero') {
    text(ctx, `Action points: ${'●'.repeat(u.ap)}${'○'.repeat(2 - u.ap)}   Ability: ${u.ability.name}${u.cd ? ` (ready in ${u.cd})` : ' READY'}`,
      x, y + 86, 14, u.cd ? COLORS.muted : COLORS.good);
    wrapText(ctx, u.ability.desc, x, y + 106, w, 13, COLORS.muted);
  } else {
    text(ctx, u.boss ? 'Boss: huge HP, range 1–2, guards the bell.' : 'Enemy: red ring. Click with a hero selected to attack.',
      x, y + 86, 13, COLORS.muted, 'left', 600);
  }
}

function drawPreview(ctx, state, x, y, w) {
  const p = state.preview;
  ctx.fillStyle = 'rgba(90,24,20,0.55)'; roundRect(ctx, x - 6, y - 22, w + 12, 92 + Math.ceil(p.bd.parts.length / 2) * 18, 10); ctx.fill();
  ctx.strokeStyle = COLORS.enemy; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `⚔ ${p.attacker.name} → ${p.target.name}`, x, y, 17, '#ffffff', 'left', 900);
  text(ctx, `${p.bd.chance}% HIT`, x + w, y, 24, p.bd.chance >= 70 ? COLORS.good : COLORS.gold, 'right', 900);
  p.bd.parts.forEach((part, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    text(ctx, `${part.label} ${part.value > 0 ? '+' : ''}${part.value}`,
      x + col * (w / 2), y + 24 + row * 18, 13, part.value < 0 ? COLORS.bad : COLORS.good, 'left', 600);
  });
  const rows = Math.ceil(p.bd.parts.length / 2);
  text(ctx, `Damage ${p.bd.damage}${p.bd.kills ? ' LETHAL!' : ''}  Counter ${p.bd.counter || 'none'}  HP ${p.target.hp}→${Math.max(0, p.target.hp - p.bd.damage)}`,
    x, y + 28 + rows * 18, 14, '#ffffff');
  const verdict = p.bd.ambush && p.bd.kills ? '◈ ASSASSIN AMBUSH — kill, no counter!'
    : p.bd.kills ? '☠ KILL SHOT — click target to strike!'
    : p.bd.flanked ? '⚡ FLANKED! +20 hit, +3 dmg — the fun move'
    : p.bd.chance >= 80 ? '✓ SAFE SHOT — click target to strike'
    : p.bd.chance >= 55 ? '⚖ RISKY — flank or take high ground first'
    : '✗ BAD ODDS — reposition before attacking';
  text(ctx, verdict, x, y + 52 + rows * 18, 14.5, p.bd.kills || p.bd.flanked ? COLORS.gold : COLORS.good, 'left', 900);
}

function drawLegend(ctx, x, y, w) {
  text(ctx, '★ WHERE THE FUN IS', x, y, 14, COLORS.gold, 'left', 900);
  const lines = [
    '⛵ Boat below: board, sail 1x/turn, land = FLANK!',
    '⚡ Surround 2 sides: +20% hit, +3 damage.',
    '🧱 Support Stone Wall below her stops flanking.',
    '◈ Assassin Shadowsteps beside foes: ambush +6, no counter.',
    'Kill the Bell Warden, then ring the bell 🔔',
  ];
  lines.forEach((l, i) => text(ctx, l, x, y + 20 + i * 16, 13, COLORS.muted, 'left', 600));
}

function drawButtons(ctx, state, x, y, w) {
  const u = state.selected;
  const defs = [
    { id: 'ability', label: u?.ability ? `✦ ${u.ability.name}` : '✦ Ability', enabled: !!u && u.team === 'hero' && u.ap > 0 && u.cd === 0 && state.phase === 'player' },
    { id: 'wait', label: '◷ Wait', enabled: !!u && u.team === 'hero' && u.ap > 0 && state.phase === 'player' },
    { id: 'end', label: '▶ END', enabled: state.phase === 'player' },
  ];
  defs.forEach((d, i) => {
    const bw = [176, 96, 96][i], bx = x + [0, 184, 288][i];
    ctx.fillStyle = d.enabled ? (i === 2 ? '#b06a1d' : '#2456a6') : '#26334c';
    roundRect(ctx, bx, y, bw, 34, 10); ctx.fill();
    ctx.strokeStyle = d.enabled ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, d.label, bx + bw / 2, y + 22, i===0?14.5:15, d.enabled ? '#ffffff' : COLORS.muted, 'center', 900);
    state.buttons.push({ ...d, x: bx, y, w: bw, h: 34 });
  });
}

function wrapText(ctx, s, x, y, w, size, color) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > w) { text(ctx, line, x, yy, size, color); line = ''; yy += size + 4; }
    line += word + ' ';
  }
  text(ctx, line.trim(), x, yy, size, color);
  return yy;
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,18,0.72)'; ctx.fillRect(0, 0, VIEW_W, 720);
  panel(ctx, 240, 86, 800, 548);
  text(ctx, '🔥 EMBERFALL CAMPAIGN', 640, 152, 50, COLORS.gold, 'center', 900);
  text(ctx, 'Six missions. Two bridges. One boat. One Tyrant.', 640, 186, 22, '#ffffff', 'center', 800);
  const lines = [
    'Eight heroes cross a 2-wide river: hold the bridges —',
    'or sail the boat once per turn and flank them from the water.',
    'Smash barricade cover, Stone Wall the chokepoints,',
    'Shadowstep into ambush. Every mission has one clear objective.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 222 + i * 25, 16.5, COLORS.muted, 'center', 600));
  text(ctx, 'CHOOSE YOUR MODE', 640, 338, 15, COLORS.gold, 'center', 900);
  state.buttons = [];
  modeChips(ctx, state, 330, 350, 620, 56, 19);
  text(ctx, 'Campaign: 6 missions in order · Skirmish: any mission · Boss: straight to the Tyrant', 640, 430, 13.5, COLORS.muted, 'center', 700);
  text(ctx, 'OR PICK A MISSION (SKIRMISH)', 640, 466, 13, COLORS.gold, 'center', 900);
  const names = ['I River', 'II Ford', 'III Hold', 'IV Smash', 'V Night', 'VI Tyrant'];
  names.forEach((n, i) => {
    const bx = 300 + i * 116;
    ctx.fillStyle = i === 5 ? '#8a1420' : 'rgba(38,51,76,0.95)';
    roundRect(ctx, bx, 478, 108, 44, 9); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, n, bx + 54, 506, 15, '#ffffff', 'center', 900);
    state.buttons.push({ id: 'mission-' + i, x: bx, y: 478, w: 108, h: 44, enabled: true });
  });
  text(ctx, 'Defender🛡 Mage✦ Support🧱 Archer🏹 Fighter🗡 Spear×2 Assassin◈', 640, 560, 18, '#ffffff', 'center', 900);
  text(ctx, 'Mouse + keyboard · Enter=Campaign · S=Skirmish · B=Boss · deterministic seed', 640, 596, 13.5, COLORS.muted, 'center', 600);
}

export function drawEndPanel(ctx, state) {
  const won = state.phase === 'won';
  ctx.fillStyle = 'rgba(6,10,18,0.66)'; ctx.fillRect(0, 0, VIEW_W, 720);
  panel(ctx, 340, 130, 600, 450);
  text(ctx, won ? (state.gameMode === 'campaign' && state.mapIndex === 5 ? '🏆 CAMPAIGN COMPLETE!' : '🔔 OBJECTIVE COMPLETE!') : 'THE EMBERS FADE', 640, 204, 42, won ? COLORS.gold : COLORS.bad, 'center', 900);
  text(ctx, state.endReason || (won ? state.map.objective + ' — complete.' : 'Your heroes have fallen.'),
    640, 240, 16, COLORS.muted, 'center', 600);
  const heroes = state.units.filter(u => u.team === 'hero');
  const alive = heroes.filter(u => u.alive).length;
  const stars = won ? (state.turn <= state.map.par && alive === 8 ? 3 : state.turn <= state.map.par + 3 ? 2 : 1) : 0;
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 300, 46, COLORS.gold, 'center', 900);
  const rows = [
    ['Turns taken', `${state.turn} (par ${state.map.par})`],
    ['Heroes standing', `${alive} / 8`],
    ['Damage dealt', `${state.stats.dealt}`],
    ['Damage taken', `${state.stats.taken}`],
    ['Enemies felled', `${state.stats.kills}`],
    ['Shots that missed', `${state.stats.misses} (each explained in the log)`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 440, 348 + i * 30, 16, COLORS.muted);
    text(ctx, v, 840, 348 + i * 30, 16, '#ffffff', 'right', 900);
  });
  const next = won && (state.gameMode === 'skirmish' || (state.gameMode === 'campaign' && state.mapIndex < 5));
  ctx.fillStyle = '#8a5a1d'; roundRect(ctx, 470, 522, 340, 50, 12); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, next ? (state.gameMode === 'campaign' ? `▶  NEXT MISSION ${state.mapIndex + 2}/6` : '▶  NEXT SKIRMISH') : '↻  PLAY AGAIN', 640, 555, 20, '#ffffff', 'center', 900);
  state.buttons = [{ id: next ? 'next' : 'again', x: 470, y: 522, w: 340, h: 50, enabled: true }];
}
