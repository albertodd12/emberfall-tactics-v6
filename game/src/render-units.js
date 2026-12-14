// render-units.js — unit figures with class silhouettes, shadows, HP bars,
// name plates, projectiles and floating combat text.
import { COLORS, tileCenter } from './config.js';

export function drawUnits(ctx, state, t) {
  const sorted = state.units.filter(u => u.alive && !u.aboard).slice().sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, state, u, t);
  for (const p of state.projectiles) drawProjectile(ctx, p);
}
// Name plates in their own final pass, above every figure: a unit standing
// south (drawn later) must never cover the plate of the unit behind it
// (v9 cover shot: Kiln Brute's horns hid Vex's plate under the 8,3 cover).
export function drawUnitPlates(ctx, state) {
  const sorted = state.units.filter(u => u.alive && !u.aboard).slice().sort((a, b) => a.py - b.py);
  // v11 anti-collision layout: fit plate to text, then resolve overlaps by
  // shifting apart horizontally (clamped to board) and staggering vertically.
  const rects = sorted.map(u => {
    ctx.font = `900 ${u.boss ? 11.5 : 11}px system-ui, sans-serif`;
    const w = Math.min(u.boss ? 100 : 84, ctx.measureText(`${u.boss?'TYRANT':u.name} ${u.hp}/${u.maxHp}`).width + 14);
    return { u, w, h: 18, x: u.px - w / 2, y: u.py + (u.boss ? 44 : 34) };
  });
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > -6 && oy > -4) { // overlap or <6px clearance
        const dir = (a.x + a.w / 2) <= (b.x + b.w / 2) ? 1 : -1;
        const push = (ox + 8) / 2;
        a.x -= dir * push; b.x += dir * push;
        if (pass > 8) { a.y -= 2; b.y += 2; }
        moved = true;
      }
    }
    for (const r of rects) r.x = Math.max(32, Math.min(1248 - r.w, r.x));
    if (!moved) break;
  }
  for (const r of rects) drawPlate(ctx, state, r.u, r);
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1400);
    ctx.font = `900 ${f.size}px system-ui, sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,12,20,0.9)';
    ctx.strokeText(f.text, f.px, f.py - f.age * 0.045);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.px, f.py - f.age * 0.045);
    ctx.globalAlpha = 1;
  }
}

function drawUnit(ctx, state, u, t) {
  const { px, py } = { px: u.px, py: u.py };
  const bob = Math.sin(t / 380 + u.id * 1.7) * 1.6;
  const s = u.boss ? 1.72 : 1.32;
  const spent = u.team === 'hero' && u.ap <= 0 && state.phase === 'player';
  // shadow + team ring
  ctx.fillStyle = 'rgba(0,0,0,0.52)'; // L2 hard contact shadow
  ctx.beginPath(); ctx.ellipse(px, py + 25 * s, 23 * s, 7 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.team === 'hero' ? 'rgba(57,194,255,0.30)' : 'rgba(255,90,78,0.30)';
  ctx.beginPath(); ctx.ellipse(px, py + 23 * s, 21 * s, 7 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.enemy;
  ctx.lineWidth = state.selected === u ? 5 : 4.2;
  ctx.beginPath(); ctx.ellipse(px, py + 23 * s, 21 * s, 7 * s, 0, 0, 7); ctx.stroke();
  if (state.selected === u) {
    ctx.strokeStyle = `rgba(255,255,255,${0.6 + Math.sin(t / 180) * 0.4})`;
    ctx.beginPath(); ctx.ellipse(px, py + 23 * s, 26, 9, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(px - 8, py - 58); ctx.lineTo(px + 8, py - 58); ctx.lineTo(px, py - 46);
    ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.translate(px, py + bob); ctx.scale(s, s);
  if (spent) ctx.globalAlpha = 0.55;
  ctx.shadowColor = u.team==='hero' ? 'rgba(80,180,255,0.85)' : 'rgba(255,80,70,0.85)'; ctx.shadowBlur = u.flash>0 ? 18*u.flash : 7;
  drawFigure(ctx, u);
  ctx.restore();
}

function drawPlate(ctx, state, u, rect) {
  const { px, py } = { px: u.px, py: u.py };
  const s = u.boss ? 1.72 : 1.32;
  // name plate + HP
  const w = rect.w, lx = rect.x, ly = rect.y, cx = lx + w / 2;
  ctx.fillStyle = 'rgba(5,8,16,0.92)';
  ctx.fillRect(lx, ly, w, 18);
  ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.enemy; ctx.lineWidth = 1.8;
  ctx.strokeRect(lx, ly, w, 18);
  ctx.fillStyle = '#0d1524'; ctx.fillRect(lx + 2, ly + 12, w - 4, 5);
  ctx.fillStyle = u.hp / u.maxHp > 0.35 ? COLORS.good : COLORS.bad;
  ctx.fillRect(lx + 2, ly + 12, (w - 4) * Math.max(0, u.hp / u.maxHp), 5);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${u.boss ? 11.5 : 11}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText(`${u.boss?'TYRANT':u.name} ${u.hp}/${u.maxHp}`, cx, ly + 10.5);
  if (u.boss) { ctx.fillStyle = '#8a1420'; ctx.fillRect(px - 30, py - 50 * s, 60, 16);
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 2; ctx.strokeRect(px - 30, py - 50 * s, 60, 16);
    ctx.fillStyle = '#ffd24d'; ctx.font = '900 11px system-ui';
    ctx.fillText('☠ BOSS', px, py - 50 * s + 12); }
  if (u.team === 'hero' && state.phase === 'player') {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < u.ap ? COLORS.gold : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(px - 8 + i * 16, py - 40 * s, 4.5, 0, 7); ctx.fill();
    }
  }
  if (u.guarding) {
    ctx.fillStyle = COLORS.hero; ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('🛡', px + 24, py - 30);
  }
}

function cloak(ctx, u, wTop, wBot, h) {
  ctx.fillStyle = '#2a2f3a'; // legs + boots: figures stand, not float
  ctx.fillRect(-11, 16, 8, 12); ctx.fillRect(3, 16, 8, 12);
  ctx.fillStyle = '#171c26'; ctx.fillRect(-13, 26, 11, 5); ctx.fillRect(2, 26, 11, 5);
  const g = ctx.createLinearGradient(0, -h, 0, 24);
  g.addColorStop(0, u.color); g.addColorStop(0.35, u.cloak); g.addColorStop(1, '#141c2c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-wTop, -h); ctx.quadraticCurveTo(-wBot, 4, -wBot + 3, 23);
  ctx.lineTo(wBot - 3, 23); ctx.quadraticCurveTo(wBot, 4, wTop, -h);
  ctx.quadraticCurveTo(0, -h - 7, -wTop, -h); ctx.fill();
  ctx.strokeStyle = 'rgba(4,6,14,0.9)'; ctx.lineWidth = 2.8; ctx.stroke(); // L2 silhouette outline
  ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 1.8; // cloth folds
  for (const fx of [-0.55, -0.2, 0.25, 0.6]) {
    ctx.beginPath(); ctx.moveTo(fx * wTop, -h + 8);
    ctx.quadraticCurveTo(fx * wBot, 6, fx * wBot * 0.92, 21); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,246,220,0.55)'; ctx.lineWidth = 2.2; // warm rim light, NW sun
  ctx.beginPath(); ctx.moveTo(-wTop, -h + 2);
  ctx.quadraticCurveTo(-wBot, 4, -wBot + 3, 21); ctx.stroke();
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(-wTop - 1, 2, (wTop + 1) * 2, 5); // belt
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-3, 2, 6, 5); // buckle
  ctx.strokeStyle = u.cloak; ctx.lineWidth = 6; ctx.lineCap = 'round'; // arms
  ctx.beginPath(); ctx.moveTo(-wTop + 1, -h + 7); ctx.lineTo(-wBot - 3, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wTop - 1, -h + 7); ctx.lineTo(wBot + 3, 4); ctx.stroke();
  ctx.lineCap = 'butt';
}
function head(ctx, skin = '#f0c8a0') {
  const g = ctx.createRadialGradient(-3, -30, 1, 0, -26, 10);
  g.addColorStop(0, '#ffe2c4'); g.addColorStop(0.55, skin); g.addColorStop(1, '#b98a5e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -26, 9, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(160,90,70,0.35)'; // cheeks
  ctx.beginPath(); ctx.arc(-5.5, -22, 2.2, 0, 7); ctx.arc(5.5, -22, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.beginPath(); ctx.arc(-3.2, -26, 1.4, 0, 7); ctx.arc(3.2, -26, 1.4, 0, 7); ctx.fill();
}

const GLYPH = { defender:'🛡', mage:'✦', support:'🧱', archer:'🏹', fighter:'🗡', spear:'⚔', spear2:'⚔', assassin:'◈' };
function drawFigure(ctx, u) {
  if (u.team === 'hero') { // tall war-banner standard: class readable at 300px
    ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-19, 24); ctx.lineTo(-19, -52); ctx.stroke();
    ctx.fillStyle = u.cloak;
    ctx.beginPath(); ctx.moveTo(-19, -52); ctx.lineTo(2, -46); ctx.lineTo(-19, -34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = u.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(GLYPH[u.key] ?? '★', -12, -40);
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(-19, -54, 3.4, 0, 7); ctx.fill();
  } else { // jagged ash-spikes: enemy silhouette never reads as a hero
    ctx.fillStyle = 'rgba(24,10,18,0.92)';
    for (const [ox, h] of [[-22, 30], [-14, 44], [14, 44], [22, 30]]) {
      ctx.beginPath(); ctx.moveTo(ox - 6, 16); ctx.lineTo(ox, 16 - h); ctx.lineTo(ox + 6, 16);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,90,60,0.65)'; ctx.lineWidth = 1.8;
    for (const [ox, h] of [[-14, 44], [14, 44]]) {
      ctx.beginPath(); ctx.moveTo(ox, 16 - h); ctx.lineTo(ox + 5, 14); ctx.stroke();
    }
  }
  if (u.key === 'defender') {
    cloak(ctx, u, 13, 19, 16); head(ctx);
    ctx.fillStyle = '#c8d4e6'; ctx.beginPath(); ctx.arc(0, -29, 10, Math.PI, 0); ctx.fill(); // helm
    ctx.fillStyle = '#4da3ff'; ctx.fillRect(-2, -44, 4, 9); // plume
    // tower shield
    const g = ctx.createLinearGradient(-24, 0, -6, 0);
    g.addColorStop(0, '#7fb2e8'); g.addColorStop(1, '#2c5f9e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-25, -16); ctx.lineTo(-7, -16); ctx.lineTo(-7, 8);
    ctx.quadraticCurveTo(-16, 20, -25, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-16, -3, 4.5, 0, 7); ctx.fill();
    // sword
    ctx.strokeStyle = '#e8f0fa'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(15, -6); ctx.lineTo(27, -26); ctx.stroke();
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(11, -3); ctx.lineTo(19, -9); ctx.stroke();
  } else if (u.key === 'archer') {
    cloak(ctx, u, 11, 16, 16); head(ctx);
    ctx.fillStyle = '#8a5a1d'; ctx.beginPath(); ctx.arc(0, -28, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.strokeStyle = '#6e4f2e'; ctx.lineWidth = 4; // bow
    ctx.beginPath(); ctx.arc(17, -8, 19, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f4f7ff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(23, -26); ctx.lineTo(14, -8); ctx.lineTo(23, 10); ctx.stroke();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4; // nocked arrow
    ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(34, -8); ctx.stroke();
    ctx.fillStyle = '#ff9d3c'; ctx.beginPath();
    ctx.moveTo(34, -12); ctx.lineTo(40, -8); ctx.lineTo(34, -4); ctx.closePath(); ctx.fill();
  } else if (u.key === 'mage') {
    cloak(ctx, u, 10, 20, 18); head(ctx, '#e8b8d8');
    ctx.fillStyle = '#5b2a86'; // tall hat
    ctx.beginPath(); ctx.moveTo(-13, -30); ctx.lineTo(3, -58); ctx.lineTo(13, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c792ff'; ctx.fillRect(-15, -33, 30, 5);
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 4; // staff
    ctx.beginPath(); ctx.moveTo(16, 20); ctx.lineTo(20, -34); ctx.stroke();
    const g = ctx.createRadialGradient(21, -40, 1, 21, -40, 13);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ff9d3c'); g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(21, -40, 13, 0, 7); ctx.fill();
  } else if (u.key === 'fighter') {
    cloak(ctx, u, 10, 15, 15);
    ctx.fillStyle = '#14634a'; // hood
    ctx.beginPath(); ctx.arc(0, -25, 12, Math.PI * 0.8, Math.PI * 2.2);
    ctx.quadraticCurveTo(0, -12, -12, -25); ctx.fill();
    head(ctx, '#d8a878');
    ctx.fillStyle = '#0d3d2c'; ctx.fillRect(-9, -22, 18, 6); // mask
    ctx.strokeStyle = '#dfe9f5'; ctx.lineWidth = 3.4; // twin daggers
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-26, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(26, -18); ctx.stroke();
  } else if (u.key === 'support') {
    cloak(ctx, u, 12, 19, 16); head(ctx);
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 3; // halo
    ctx.beginPath(); ctx.ellipse(0, -40, 11, 4, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 4; // bell mace
    ctx.beginPath(); ctx.moveTo(15, 14); ctx.lineTo(21, -18); ctx.stroke();
    const g = ctx.createLinearGradient(12, 0, 30, 0);
    g.addColorStop(0, '#8a6d1f'); g.addColorStop(0.5, '#ffd24d'); g.addColorStop(1, '#8a6d1f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(15, -18); ctx.quadraticCurveTo(10, -6, 10, -2);
    ctx.lineTo(32, -2); ctx.quadraticCurveTo(32, -6, 27, -18); ctx.closePath(); ctx.fill();
  } else if (u.key.startsWith('spear')) {
    cloak(ctx, u, 11, 16, 16); head(ctx, u.key === 'spear' ? '#d8a878' : '#f0c8a0');
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(0, -30, 10, Math.PI, 0); ctx.fill(); // crest helm
    ctx.fillRect(-2, -46, 4, 10);
    ctx.strokeStyle = '#6e4f2e'; ctx.lineWidth = 4; // long spear, angled ready
    ctx.beginPath(); ctx.moveTo(10, 22); ctx.lineTo(26, -44); ctx.stroke();
    ctx.fillStyle = '#e8f0fa'; // spearhead
    ctx.beginPath(); ctx.moveTo(26, -56); ctx.lineTo(21, -42); ctx.lineTo(31, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = u.color; // round buckler
    ctx.beginPath(); ctx.arc(-16, -4, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-16, -4, 3.6, 0, 7); ctx.fill();
  } else if (u.key === 'assassin') {
    // smoke wisps trailing the Shadowstep
    ctx.strokeStyle = 'rgba(200,120,255,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const [ox, oy] of [[-20, 14], [-25, 4], [20, 16]]) {
      ctx.beginPath(); ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox - 8, oy - 8, ox - 3, oy - 16); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    cloak(ctx, u, 10, 15, 15);
    ctx.fillStyle = '#1c0b24'; // deep hood, pointed
    ctx.beginPath(); ctx.moveTo(-12, -18); ctx.quadraticCurveTo(-13, -38, 0, -44);
    ctx.quadraticCurveTo(13, -38, 12, -18); ctx.quadraticCurveTo(0, -11, -12, -18); ctx.fill();
    ctx.strokeStyle = '#ff4d8d'; ctx.lineWidth = 2.4; // hood trim
    ctx.beginPath(); ctx.moveTo(-12, -18); ctx.quadraticCurveTo(0, -11, 12, -18); ctx.stroke();
    head(ctx, '#e8c8b0');
    ctx.fillStyle = '#14081c'; ctx.fillRect(-9, -23, 18, 7); // face veil, eyes only
    ctx.fillStyle = '#ff4d8d';
    ctx.beginPath(); ctx.arc(-3.4, -26.5, 1.7, 0, 7); ctx.arc(3.4, -26.5, 1.7, 0, 7); ctx.fill();
    // curved twin daggers, reverse grip
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = '#e8f0fa'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(dir * 15, 2);
      ctx.quadraticCurveTo(dir * 27, -4, dir * 29, -18); ctx.stroke();
      ctx.strokeStyle = '#ff4d8d'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(dir * 12, 6); ctx.lineTo(dir * 16, -1); ctx.stroke();
    }
    ctx.fillStyle = '#ff4d8d'; ctx.beginPath(); ctx.arc(0, -6, 3.2, 0, 7); ctx.fill(); // clasp gem
  } else if (u.key === 'husk') {
    cloak(ctx, u, 12, 17, 15);
    ctx.fillStyle = '#2a2f3a'; ctx.beginPath(); ctx.arc(0, -25, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff9d3c';
    ctx.beginPath(); ctx.arc(-3.5, -26, 2, 0, 7); ctx.arc(3.5, -26, 2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(27, -20); ctx.stroke();
    ctx.fillStyle = '#e8dcc0'; // jagged teeth + claws
    for (const tx of [-5, -1.5, 2, 5.5]) { ctx.beginPath();
      ctx.moveTo(tx - 1.6, -19); ctx.lineTo(tx, -14.5); ctx.lineTo(tx + 1.6, -19); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(dir * 15, 2 + i * 3); ctx.lineTo(dir * (23 + i * 2), 8 + i * 3); ctx.stroke(); }
  } else if (u.key === 'spitter') {
    cloak(ctx, u, 11, 18, 14);
    ctx.fillStyle = '#571d33'; ctx.beginPath(); ctx.arc(0, -24, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(0, -18, 6, 0, 7); ctx.fill(); // maw
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath(); ctx.arc(-4, -28, 2, 0, 7); ctx.arc(4, -28, 2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff5a7a'; ctx.lineWidth = 3;
    for (const dx of [-14, 14]) { ctx.beginPath(); ctx.moveTo(dx, -34); ctx.quadraticCurveTo(dx * 1.5, -44, dx * 1.2, -50); ctx.stroke(); }
  } else if (u.key === 'raider') {
    cloak(ctx, u, 11, 16, 15); head(ctx, '#c88a5e');
    ctx.fillStyle = '#6e3410'; ctx.beginPath(); ctx.arc(0, -29, 10, Math.PI, 0); ctx.fill(); // mohawk helm
    ctx.fillStyle = '#ff7a2e'; ctx.fillRect(-2, -48, 5, 16);
    for (const dir of [-1, 1]) { // twin axes, wide silhouette
      ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(dir * 13, 6); ctx.lineTo(dir * 27, -18); ctx.stroke();
      ctx.fillStyle = '#d8dee8';
      ctx.beginPath(); ctx.moveTo(dir * 27, -26); ctx.quadraticCurveTo(dir * 40, -16, dir * 27, -6);
      ctx.quadraticCurveTo(dir * 31, -16, dir * 27, -26); ctx.fill();
    }
  } else if (u.key === 'oracle') {
    cloak(ctx, u, 10, 19, 17);
    ctx.fillStyle = '#1c0b2e'; ctx.beginPath(); ctx.arc(0, -25, 11, 0, 7); ctx.fill(); // void hood
    const og = ctx.createRadialGradient(0, -25, 1, 0, -25, 9); // one huge eye
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#c792ff'); og.addColorStop(1, 'rgba(90,40,160,0)');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, -25, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#14081c'; ctx.beginPath(); ctx.ellipse(0, -25, 2.4, 5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c792ff'; ctx.lineWidth = 2.6; // floating rune ring
    ctx.beginPath(); ctx.ellipse(0, -44, 15, 5, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(20, -30); ctx.stroke();
    ctx.fillStyle = '#c792ff'; ctx.beginPath(); ctx.arc(20, -36, 6, 0, 7); ctx.fill();
  } else if (u.key === 'tyrant') {
    for (const dir of [-1, 1]) { // vast ember wings: the finale silhouette
      const wg = ctx.createLinearGradient(0, -30, dir * 52, 10);
      wg.addColorStop(0, '#571d3a'); wg.addColorStop(1, 'rgba(20,6,24,0.25)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.moveTo(dir * 8, -26);
      ctx.quadraticCurveTo(dir * 46, -52, dir * 54, -30);
      ctx.quadraticCurveTo(dir * 40, -28, dir * 46, -12);
      ctx.quadraticCurveTo(dir * 30, -14, dir * 34, 2);
      ctx.quadraticCurveTo(dir * 18, -4, dir * 12, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,110,60,0.8)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(dir * 8, -26); ctx.quadraticCurveTo(dir * 46, -52, dir * 54, -30); ctx.stroke();
    }
    cloak(ctx, u, 17, 25, 18);
    ctx.fillStyle = '#2a1420'; ctx.beginPath(); ctx.arc(0, -27, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd24d'; // crown of bells
    for (const ox of [-10, -4, 3, 9]) { ctx.beginPath();
      ctx.moveTo(ox - 3, -36); ctx.lineTo(ox, -50); ctx.lineTo(ox + 3, -36); ctx.closePath(); ctx.fill(); }
    ctx.fillRect(-13, -38, 26, 5);
    ctx.fillStyle = '#ff4030';
    ctx.beginPath(); ctx.arc(-4.5, -28, 2.8, 0, 7); ctx.arc(4.5, -28, 2.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    for (const tx of [-7, 7]) { ctx.beginPath();
      ctx.moveTo(tx - 2.4, -16); ctx.lineTo(tx, -23); ctx.lineTo(tx + 2.4, -16); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#241820';
    ctx.beginPath(); ctx.arc(-18, -14, 10, 0, 7); ctx.arc(18, -14, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 6; // bell hammer
    ctx.beginPath(); ctx.moveTo(20, 14); ctx.lineTo(30, -20); ctx.stroke();
    const hg = ctx.createLinearGradient(18, 0, 44, 0);
    hg.addColorStop(0, '#8a6d1f'); hg.addColorStop(0.5, '#ffd24d'); hg.addColorStop(1, '#8a6d1f');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.moveTo(24, -38); ctx.quadraticCurveTo(16, -22, 15, -14);
    ctx.lineTo(45, -14); ctx.quadraticCurveTo(44, -22, 36, -38); ctx.closePath(); ctx.fill();
  } else { // brute + warden: horned bulk
    cloak(ctx, u, 17, 24, 17);
    ctx.fillStyle = '#3a2430'; ctx.beginPath(); ctx.arc(0, -26, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 5; // horns
    ctx.beginPath(); ctx.moveTo(-10, -32); ctx.quadraticCurveTo(-24, -42, -22, -54); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -32); ctx.quadraticCurveTo(24, -42, 22, -54); ctx.stroke();
    ctx.fillStyle = '#ff4030';
    ctx.beginPath(); ctx.arc(-4, -27, 2.4, 0, 7); ctx.arc(4, -27, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; // underbite fangs
    for (const tx of [-6, 6]) { ctx.beginPath();
      ctx.moveTo(tx - 2, -16); ctx.lineTo(tx, -22); ctx.lineTo(tx + 2, -16); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#241820'; // pauldrons
    ctx.beginPath(); ctx.arc(-17, -14, 9, 0, 7); ctx.arc(17, -14, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 6; // great maul
    ctx.beginPath(); ctx.moveTo(19, 12); ctx.lineTo(28, -22); ctx.stroke();
    ctx.fillStyle = u.boss ? '#ffd24d' : '#6b6f78';
    ctx.fillRect(19, -36, 19, 15);
    if (u.boss) { ctx.fillStyle = '#4a1440'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('♛', 0, -40); }
  }
}

function drawProjectile(ctx, p) {
  const x = p.x0 + (p.x1 - p.x0) * p.k;
  const y = p.y0 + (p.y1 - p.y0) * p.k - Math.sin(p.k * Math.PI) * 46;
  ctx.strokeStyle = p.color; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x - (p.x1 - p.x0) * 0.06, y + 4); ctx.lineTo(x, y); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
}
export function unitPixel(u) { return tileCenter(u.x, u.y); }
