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
  const mom = state.momentum ?? 0;
  text(ctx, mom>=100?'⚡ MOMENTUM FULL +6!':'⚡ MOMENTUM', 928, 86, 11, mom>=100?'#5cffa6':COLORS.gold, 'left', 900);
  ctx.fillStyle='#14081c'; roundRect(ctx,1032,76,220,11,5); ctx.fill();
  const mg=ctx.createLinearGradient(1032,0,1252,0); mg.addColorStop(0,'#ff9d3c'); mg.addColorStop(1,'#ff4d8d');
  ctx.fillStyle=mg; if(mom>0){roundRect(ctx,1032,76,220*Math.min(1,mom/100),11,5); ctx.fill();}
  ctx.strokeStyle=COLORS.gold; ctx.lineWidth=1.5; roundRect(ctx,1032,76,220,11,5); ctx.stroke();
  const order = turnOrder(state.units);
  order.forEach((u, i) => {
    const x = 500 + i * 44, y = 58;
    ctx.fillStyle = u.cloak;
    roundRect(ctx, x, y - 17, 40, 34, 8); ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffffff' : u.team === 'hero' ? COLORS.hero : COLORS.enemy;
    ctx.lineWidth = state.selected === u ? 3.4 : 2; ctx.stroke();
    text(ctx, u.name.slice(0, 4).toUpperCase(), x + 20, y - 1, 11, '#ffffff', 'center', 900);
    text(ctx, `${u.hp}♥`, x + 20, y + 13, 10, COLORS.muted, 'center');
    if (u.team === 'hero' && u.ap <= 0) { ctx.fillStyle = 'rgba(8,12,20,0.62)'; roundRect(ctx, x, y - 17, 40, 34, 8); ctx.fill(); }
  });
}

export function drawSidePanel(ctx, state) {
  // v7: full-width command deck under a wide battlefield (no side panel)
  panel(ctx, 14, 624, VIEW_W - 28, 88);
  const heroes = state.units.filter(u => u.team === 'hero' && u.alive).length;
  const foes = state.units.filter(u => u.team === 'enemy' && u.alive).length;
  text(ctx, `★ ${state.map.title.toUpperCase()}`, 30, 646, 13, COLORS.muted, 'left', 900);
  text(ctx, state.map.objective, 30, 668, state.map.objective.length > 38 ? 15.5 : 17.5, COLORS.gold, 'left', 900);
  text(ctx, objectiveProgress(state), 30, 690, 13, '#ffffff', 'left', 800);
  text(ctx, `⛵ Boat flank 1x/turn · 🧱 Smash cover · Heroes ${heroes}/8 · Foes ${foes}`, 30, 707, 11.5, COLORS.muted, 'left', 700);
  [['⚡ FLANK','+20 hit · +3 dmg'],['🧱 COVER','-25 · smash it'],['⛵ BOAT','sail 1x/turn']].forEach(([a,b],i)=>{
    const bx=462+i*72; ctx.fillStyle='rgba(38,51,76,0.9)'; roundRect(ctx,bx,640,68,52,8); ctx.fill();
    ctx.strokeStyle=COLORS.panelEdge; ctx.lineWidth=1.6; ctx.stroke();
    text(ctx,a,bx+34,662,11.5,'#ffffff','center',900);
    text(ctx,b,bx+34,680,9.5,COLORS.gold,'center',800);
  });
  const u = state.selected ?? state.hoverUnit;
  if (u) {
    ctx.fillStyle = u.cloak; roundRect(ctx, 682, 640, 46, 46, 10); ctx.fill();
    ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.enemy; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, u.name.slice(0,2).toUpperCase(), 705, 669, 17, '#ffffff', 'center', 900);
    text(ctx, `${u.name} — ${u.title}`, 736, 654, 16.5, '#ffffff', 'left', 900);
    text(ctx, `HP ${u.hp}/${u.maxHp} · Move ${u.move} · Dmg ${u.dmg}`, 736, 676, 13, COLORS.muted);
    text(ctx, u.team==='hero' ? `${u.ability.name}${u.cd?` in ${u.cd}`:' READY'} · AP ${u.ap}/2` : (u.boss?'☠ BOSS — kill it to win':'Red ring: click to attack'), 736, 696, 12.5, COLORS.good, 'left', 900);
  }
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle='rgba(90,16,32,0.94)'; roundRect(ctx,390,556,500,58,12); ctx.fill();
    ctx.strokeStyle=COLORS.enemy; ctx.lineWidth=3; ctx.stroke();
    text(ctx, `⚔ ${p.attacker.name} → ${p.target.name}   ${p.bd.chance}% HIT · DMG ${p.bd.damage}${p.bd.kills?' LETHAL!':''}`, 640, 582, 19, '#ffffff', 'center', 900);
    text(ctx, p.bd.coverSmash ? '💥 SMASH COVER — remove their -25 barricade cover!' : p.bd.flanked ? '⚡ FLANKED +20 — cover negated, ambush damage!' : 'Click target to strike', 640, 604, 14, COLORS.gold, 'center', 900);
  }
  // buttons row inside deck right-bottom is drawn by drawButtons at fixed deck slots
  drawButtons(ctx, state, 1010, 640, 240);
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
    const bw = i === 0 ? 118 : 58, bx = x + [0,126,192][i];
    ctx.fillStyle = d.enabled ? (i === 2 ? '#b06a1d' : '#2456a6') : '#26334c';
    roundRect(ctx, bx, y + 8, bw, 52, 10); ctx.fill();
    ctx.strokeStyle = d.enabled ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, d.label, bx + bw / 2, y + 40, i===0?14:15, d.enabled ? '#ffffff' : COLORS.muted, 'center', 900);
    state.buttons.push({ ...d, x: bx, y: y + 8, w: bw, h: 52 });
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
