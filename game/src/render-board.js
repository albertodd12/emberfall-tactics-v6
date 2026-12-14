// render-board.js — the island battlefield: textured terrain, water, bridge,
// forest, hills, ruins and the Drowned Bell, with move / range overlays.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE_W, TILE_H, COLORS, hashNoise, tileRect, tileCenter } from './config.js';
import { terrainChar } from './maps.js';

export function drawBackdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0d2438'); g.addColorStop(0.38, '#274b63'); g.addColorStop(0.62, '#c96a4a'); g.addColorStop(1, '#120e24');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 70; i++) { // drifting embers
    const x = (hashNoise(i, 3) * 1280 + t * 0.008 * (1 + hashNoise(i, 4))) % 1280;
    const y = (hashNoise(i, 5) * 720 - t * 0.012) % 720;
    ctx.fillStyle = `rgba(255,${150 + (i % 60)},60,${0.12 + hashNoise(i, 6) * 0.3})`;
    ctx.beginPath(); ctx.arc(x, y < 0 ? y + 720 : y, 1.4 + hashNoise(i, 7) * 2, 0, 7); ctx.fill();
  }
  // dawn sun + mountain silhouettes + clouds (v7 cinematic sky)
  const sun=ctx.createRadialGradient(430,86,8,430,86,190); sun.addColorStop(0,'rgba(255,236,170,0.95)'); sun.addColorStop(0.25,'rgba(255,170,90,0.55)'); sun.addColorStop(1,'rgba(255,140,80,0)');
  ctx.fillStyle=sun; ctx.fillRect(180,0,560,300);
  ctx.fillStyle='#ffe9a8'; ctx.beginPath(); ctx.arc(430,86,34,0,7); ctx.fill();
  // giant Drowned Bell silhouette hanging in the dawn (v8 key visual)
  ctx.fillStyle='rgba(18,10,34,0.82)';
  ctx.beginPath(); ctx.moveTo(1052,6); ctx.quadraticCurveTo(1018,44,1010,84); ctx.lineTo(1130,84);
  ctx.quadraticCurveTo(1122,44,1088,6); ctx.closePath(); ctx.fill();
  ctx.fillRect(1004,84,132,10); ctx.beginPath(); ctx.arc(1070,106,11,0,7); ctx.fill();
  ctx.strokeStyle='rgba(255,210,77,0.75)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(1052,6); ctx.quadraticCurveTo(1018,44,1010,84); ctx.stroke();
  ctx.fillStyle='rgba(43,20,64,0.88)';
  ctx.beginPath(); ctx.moveTo(0,104); for(let i=0;i<=16;i++){ctx.lineTo(i*80,104-((i*37)%53)-18);} ctx.lineTo(1280,104); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,220,200,0.20)';
  for(let i=0;i<7;i++){const cx=(hashNoise(i,31)*1280+t*0.01*(1+i*0.2))%1400-60,cy=22+hashNoise(i,32)*58;ctx.beginPath();ctx.ellipse(cx,cy,74,13,0,0,7);ctx.ellipse(cx+42,cy+5,52,10,0,0,7);ctx.fill();}
  // island drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, BOARD_X - 8, BOARD_Y + 14, COLS * TILE_W + 16, ROWS * TILE_H + 16, 18); ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const BASE = { '.': ['#3f7d3a', '#57a047'], F: ['#1e5c34', '#2a7a44'], H: ['#9a743e', '#b08a4c'],
  '~': ['#04263f', '#0a5d86'], '=': ['#c9a86a', '#e0c084'], R: ['#7a6a72', '#8d7d84'],
  B: ['#a8894a', '#c4a55c'], S: ['#8a6a3a', '#a07c44'] };

export function drawTerrain(ctx, state, t) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const c = terrainChar(state.map, x, y);
    const { px, py } = tileRect(x, y);
    const [a, b] = BASE[c] ?? BASE['.'];
    const g = ctx.createLinearGradient(px, py, px, py + TILE_H);
    g.addColorStop(0, b); g.addColorStop(1, a);
    ctx.fillStyle = g; ctx.fillRect(px, py, TILE_W, TILE_H);
    // pseudo-3D extrusion: lit top edge, shaded south face
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(px, py, TILE_W, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(px, py + TILE_H - 7, TILE_W, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(px + TILE_W - 5, py, 5, TILE_H);
    // texture speckles
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = hashNoise(x, y, i) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(px + hashNoise(x, y, i + 20) * (TILE_W - 5), py + hashNoise(x, y, i + 40) * (TILE_H - 4), 4, 3);
    }
    { // sunlight from the north-west + organic ground patches (no flat checker)
      const lg = ctx.createLinearGradient(px, py, px + TILE_W, py + TILE_H);
      lg.addColorStop(0, 'rgba(255,244,200,0.13)'); lg.addColorStop(0.55, 'rgba(255,255,255,0)');
      lg.addColorStop(1, 'rgba(6,20,10,0.16)');
      ctx.fillStyle = lg; ctx.fillRect(px, py, TILE_W, TILE_H);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = hashNoise(x, y, i + 200) > 0.5 ? 'rgba(24,54,26,0.20)' : 'rgba(150,180,90,0.13)';
        ctx.beginPath();
        ctx.ellipse(px + 10 + hashNoise(x, y, i + 210) * 48, py + 10 + hashNoise(x, y, i + 220) * 40,
          9 + hashNoise(x, y, i + 230) * 13, 5 + hashNoise(x, y, i + 240) * 6, hashNoise(x, y, i + 250), 0, 7);
        ctx.fill();
      }
      if ((y === 1 || y === 4) && c !== '~' && c !== '=') { // worn dirt road to each bridge
        ctx.fillStyle = 'rgba(146,112,70,0.55)';
        ctx.beginPath(); ctx.ellipse(px + TILE_W / 2, py + TILE_H / 2, TILE_W / 2, 13, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(96,72,42,0.35)';
        for (let i = 0; i < 6; i++) ctx.fillRect(px + 6 + hashNoise(x, y, i + 260) * 54, py + 24 + hashNoise(x, y, i + 270) * 12, 5, 3);
      }
      if (c !== '~' && (terrainChar(state.map, x - 1, y) === '~' || terrainChar(state.map, x + 1, y) === '~')) {
        const east = terrainChar(state.map, x + 1, y) === '~'; // sandy, stony riverbank
        const bg = ctx.createLinearGradient(east ? px + TILE_W - 16 : px + 16, 0, east ? px + TILE_W : px, 0);
        bg.addColorStop(0, 'rgba(194,164,110,0)'); bg.addColorStop(1, 'rgba(194,164,110,0.75)');
        ctx.fillStyle = bg; ctx.fillRect(east ? px + TILE_W - 16 : px, py, 16, TILE_H);
        ctx.fillStyle = 'rgba(90,96,104,0.8)';
        for (let i = 0; i < 4; i++) { ctx.beginPath();
          ctx.ellipse((east ? px + TILE_W - 6 : px + 6) + (hashNoise(x, y, i + 280) - 0.5) * 6,
            py + 8 + i * 14 + hashNoise(x, y, i + 290) * 6, 4.5, 3, 0, 0, 7); ctx.fill(); }
      }
    }
    if (c === '.' || c === 'F') { // grass blades + flowers
      ctx.strokeStyle='rgba(20,60,30,0.55)'; ctx.lineWidth=1.6;
      for(let i=0;i<9;i++){const gx=px+6+hashNoise(x,y,i+60)*(TILE_W-12), gy=py+TILE_H-6-hashNoise(x,y,i+80)*10;
        ctx.beginPath();ctx.moveTo(gx,gy);ctx.quadraticCurveTo(gx+2,gy-7,gx+4,gy-10);ctx.stroke();}
      if(hashNoise(x,y,99)>0.72){ctx.fillStyle='#ffd7e8';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(px+12+hashNoise(x,y,i+100)*44,py+12+hashNoise(x,y,i+110)*30,2.4,0,7);ctx.fill();}}
    }
    if (c === '~') drawWater(ctx, px, py, x, y, t);
    if (c === '=') drawBridge(ctx, px, py);
    if (c === 'H') drawHill(ctx, px, py, x, y);
    if (c === 'F') drawForest(ctx, px, py, x, y);
    if (c === 'R') drawRuins(ctx, px, py, x, y);
    if (c === 'S') drawShrine(ctx, px, py, t);
    if (c === 'B') drawBell(ctx, px, py, t);
    ctx.strokeStyle = 'rgba(10,18,30,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
  }
  // v7: east bank is ash-scorched, west bank dawn-green; zone + bridge banners
  const eg=ctx.createLinearGradient(BOARD_X+7*TILE_W,0,BOARD_X+12*TILE_W,0);
  eg.addColorStop(0,'rgba(120,30,40,0)'); eg.addColorStop(1,'rgba(120,25,35,0.42)');
  ctx.fillStyle=eg; ctx.fillRect(BOARD_X+7*TILE_W,BOARD_Y,5*TILE_W,ROWS*TILE_H);
  const wg=ctx.createLinearGradient(BOARD_X,0,BOARD_X+5*TILE_W,0); // L6 cool west / warm east grade
  wg.addColorStop(0,'rgba(40,110,190,0.20)'); wg.addColorStop(1,'rgba(40,110,190,0)');
  ctx.fillStyle=wg; ctx.fillRect(BOARD_X,BOARD_Y,5*TILE_W,ROWS*TILE_H);
  ctx.font='900 13px system-ui'; ctx.textAlign='center';
  const bridgeRows=[...new Set(state.map.grid.map((row,y)=>row.includes('=')?y:-1).filter(y=>y>=0))];
  for(const [bi,by] of bridgeRows.entries()){ const label=bi===0?'⚑ BRIDGE 1':'⚑ BRIDGE 2';
    const cx=BOARD_X+6*TILE_W-42, cy=BOARD_Y+by*TILE_H;
    ctx.fillStyle='rgba(26,10,30,0.88)'; roundRect(ctx,cx-66,cy-15,132,22,7); ctx.fill();
    ctx.strokeStyle='#ffd24d'; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle='#ffd24d'; ctx.fillText(label,cx,cy); ctx.fillStyle='#e0703a'; ctx.font='900 26px system-ui'; ctx.fillText('››',cx-92,cy+2); ctx.fillText('‹‹',cx+92,cy+2); ctx.font='900 13px system-ui';
  }
  { // L5 river identity chip, centred on the 2-wide channel
    const rx = BOARD_X + 6 * TILE_W, ry = BOARD_Y + Math.floor(ROWS / 2) * TILE_H + 8;
    ctx.fillStyle = 'rgba(4,24,44,0.88)'; roundRect(ctx, rx - 62, ry - 12, 124, 20, 7); ctx.fill();
    ctx.strokeStyle = '#39c2ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#bfe9ff'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('≋ RIVER 2-WIDE ≋', rx, ry + 2);
  }
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 4;
  roundRect(ctx, BOARD_X - 2, BOARD_Y - 2, COLS * TILE_W + 4, ROWS * TILE_H + 4, 10); ctx.stroke();
}
function drawWater(ctx, px, py, x, y, t) {
  const dg = ctx.createLinearGradient(px, py, px + TILE_W, py);
  dg.addColorStop(0, 'rgba(10,40,70,0.55)'); dg.addColorStop(0.5, 'rgba(40,130,190,0.25)'); dg.addColorStop(1, 'rgba(10,40,70,0.55)');
  ctx.fillStyle = dg; ctx.fillRect(px, py, TILE_W, TILE_H);
  ctx.fillStyle = 'rgba(230,250,255,0.75)'; // foam at the banks
  for (let i = 0; i < 5; i++) { const fy = py + 6 + i * 12 + Math.sin(t / 420 + i + y) * 2;
    ctx.beginPath(); ctx.ellipse(px + (x === 5 ? 4 : TILE_W - 4), fy, 6, 2.8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + (x === 5 ? TILE_W - 5 : 5), fy + 5, 4, 2, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(190,230,255,0.20)'; // sky reflection column
  ctx.fillRect(px + TILE_W * 0.38, py, TILE_W * 0.24, TILE_H);
  ctx.strokeStyle = 'rgba(220,250,255,0.5)'; ctx.lineWidth = 1.4; // caustics
  for (let i = 0; i < 4; i++) {
    const cx = px + 10 + hashNoise(x, y, i + 300) * 46, cy = py + 8 + hashNoise(x, y, i + 310) * 44;
    ctx.beginPath(); ctx.arc(cx, cy, 5 + hashNoise(x, y, i + 320) * 5, 0.3, 2.4); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(160,225,255,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = py + 14 + i * 16 + Math.sin(t / 500 + x + i) * 2;
    ctx.beginPath(); ctx.moveTo(px + 8, yy);
    ctx.quadraticCurveTo(px + TILE_W / 2, yy - 5, px + TILE_W - 8, yy); ctx.stroke();
  }
}
function drawBridge(ctx, px, py) {
  ctx.fillStyle = 'rgba(0,0,40,0.35)'; ctx.fillRect(px, py + TILE_H - 6, TILE_W, 6); // shadow on water
  const dg = ctx.createLinearGradient(px, py, px, py + TILE_H);
  dg.addColorStop(0, '#b98d5a'); dg.addColorStop(0.5, '#a37c50'); dg.addColorStop(1, '#7d5c36');
  ctx.fillStyle = dg; ctx.fillRect(px, py + 7, TILE_W, TILE_H - 14); // deck
  ctx.strokeStyle = 'rgba(60,40,18,0.65)'; ctx.lineWidth = 2; // plank seams across the crossing
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + i * 13.6, py + 7); ctx.lineTo(px + i * 13.6, py + TILE_H - 7); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(84,57,30,0.5)'; ctx.lineWidth = 1.3; // wood grain
  for (let i = 0; i < 5; i++) { const gy = py + 13 + i * 9;
    ctx.beginPath(); ctx.moveTo(px + 3, gy);
    ctx.quadraticCurveTo(px + TILE_W / 2, gy + (hashNoise(px, i, 7) - 0.5) * 5, px + TILE_W - 3, gy); ctx.stroke(); }
  ctx.fillStyle = '#2c2f36'; // iron nails
  for (const ox of [8, 34, 60]) for (const oy of [13, TILE_H - 15]) { ctx.beginPath(); ctx.arc(px + ox, py + oy, 2, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#54391e'; ctx.fillRect(px, py + 3, TILE_W, 6); ctx.fillRect(px, py + TILE_H - 9, TILE_W, 6); // side beams
  for (const ox of [3, 31, 59]) { ctx.fillStyle = '#3c2a16'; ctx.fillRect(px + ox, py - 4, 6, 13); ctx.fillRect(px + ox, py + TILE_H - 9, 6, 13);
    ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(px + ox + 3, py - 4, 3.4, 0, 7); ctx.arc(px + ox + 3, py + TILE_H + 4, 3.4, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#e3c98f'; ctx.lineWidth = 2.6; // rope rails
  ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + TILE_W / 2, py + 7, px + TILE_W, py); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py + TILE_H); ctx.quadraticCurveTo(px + TILE_W / 2, py + TILE_H - 7, px + TILE_W, py + TILE_H); ctx.stroke();
}
export function drawWalls(ctx, state) {
  for (const k of state.walls ?? []) {
    const [x, y] = k.split(',').map(Number); const { px, py } = tileRect(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(px + TILE_W/2, py + TILE_H - 6, 30, 6, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(px, py, px, py + TILE_H);
    g.addColorStop(0, '#b9c0cc'); g.addColorStop(0.5, '#7d8694'); g.addColorStop(1, '#4c545f');
    ctx.fillStyle = g; ctx.fillRect(px + 3, py + 12, TILE_W - 6, TILE_H - 18);
    ctx.fillStyle = '#d5dbe4'; ctx.fillRect(px + 3, py + 8, TILE_W - 6, 8); // lit cap = 3D top
    ctx.strokeStyle = 'rgba(20,26,36,0.55)'; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.moveTo(px + 3, py + 26 + r * 12); ctx.lineTo(px + TILE_W - 3, py + 26 + r * 12); ctx.stroke(); }
    for (let cix = 0; cix < 4; cix++) { const ox = px + 12 + cix * 16 + (cix % 2) * 6;
      ctx.beginPath(); ctx.moveTo(ox, py + 16); ctx.lineTo(ox, py + TILE_H - 6); ctx.stroke(); }
    ctx.fillStyle = '#ffe9a8'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('🧱 WALL', px + TILE_W/2, py + 7);
  }
}
export function drawCover(ctx, state) {
  for (const c of state.cover?.values() ?? []) {
    const { px, py } = tileRect(c.x, c.y);
    const cx = px + TILE_W / 2, base = py + TILE_H - 8;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(cx, base + 3, 40, 8, 0, 0, 7); ctx.fill();
    // spiked barricade: crossed timbers + crate + barrel, cracked when hurt
    ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px + 14, base); ctx.lineTo(px + TILE_W - 18, py + 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + TILE_W - 14, base); ctx.lineTo(px + 18, py + 14); ctx.stroke();
    ctx.lineCap = 'butt';
    const g = ctx.createLinearGradient(px, py, px, base);
    g.addColorStop(0, '#a97c46'); g.addColorStop(1, '#6e4f2e');
    ctx.fillStyle = g; ctx.fillRect(px + 18, py + 20, TILE_W - 36, TILE_H - 30);
    ctx.strokeStyle = '#3c2a16'; ctx.lineWidth = 3; ctx.strokeRect(px + 18, py + 20, TILE_W - 36, TILE_H - 30);
    ctx.beginPath(); ctx.moveTo(px + 18, py + 20); ctx.lineTo(px + TILE_W - 18, base - 2);
    ctx.moveTo(px + TILE_W - 18, py + 20); ctx.lineTo(px + 18, base - 2); ctx.stroke();
    ctx.fillStyle = '#d8dee8'; // iron spikes
    for (const ox of [26, 48, 70]) { ctx.beginPath();
      ctx.moveTo(px + ox - 5, py + 22); ctx.lineTo(px + ox, py + 4); ctx.lineTo(px + ox + 5, py + 22);
      ctx.closePath(); ctx.fill(); }
    if (c.hp < c.maxHp) { // L5 cracks scale with damage + smoke: visibly destructible
      ctx.strokeStyle = 'rgba(12,6,2,0.95)'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(cx - 20, py + 20); ctx.lineTo(cx - 6, py + 34); ctx.lineTo(cx - 18, base - 2);
      ctx.moveTo(cx + 22, py + 22); ctx.lineTo(cx + 8, py + 38); ctx.lineTo(cx + 20, base - 3);
      ctx.moveTo(cx - 30, py + 30); ctx.lineTo(cx + 30, py + 42); ctx.stroke();
      ctx.fillStyle = 'rgba(40,36,44,0.55)';
      ctx.beginPath(); ctx.arc(cx + 12, py + 10, 8, 0, 7); ctx.arc(cx + 22, py + 2, 6, 0, 7); ctx.fill();
    }
  }
}
// Cover labels in a pass after unit figures but before unit plates. When a
// unit stands directly north of the barricade (v9 cover shot: Vex at 8,2
// over the cracked cover at 8,3) the centred top label sits behind that
// unit and its plate, so the sign shifts west into the gap beside the unit
// with a leader tick back to the barricade; pips move under the sign.
export function drawCoverLabels(ctx, state) {
  for (const c of state.cover?.values() ?? []) {
    const { px, py } = tileRect(c.x, c.y);
    const cx = px + TILE_W / 2, base = py + TILE_H - 8;
    const north = state.units?.some(u => u.alive && !u.aboard && u.x === c.x && u.y === c.y - 1);
    const lx = north ? Math.max(BOARD_X + 58, cx - 58) : cx;
    const ly = py - 16;
    if (north) { ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx + 52, ly + 17); ctx.lineTo(cx - 6, py + 12); ctx.stroke(); }
    ctx.fillStyle = 'rgba(5,8,16,0.94)'; ctx.fillRect(lx - 56, ly, 112, 17);
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 1.6; ctx.strokeRect(lx - 56, ly, 112, 17);
    ctx.fillStyle = c.hp < c.maxHp ? '#ffb84d' : '#ffffff';
    ctx.font = '900 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`🧱 COVER -25 · ${c.hp}/${c.maxHp}`, lx, ly + 13);
    const pipY = north ? ly + 19 : base + 1;
    for (let i = 0; i < 4; i++) { // L5 health pips (each = 3 HP of 12)
      ctx.fillStyle = c.hp > i * 3 ? '#ffd24d' : 'rgba(255,255,255,0.18)';
      ctx.fillRect(lx - 30 + i * 16, pipY, 13, 6);
      ctx.strokeStyle = 'rgba(5,8,16,0.9)'; ctx.lineWidth = 1; ctx.strokeRect(lx - 30 + i * 16, pipY, 13, 6);
    }
  }
}
export function drawBoat(ctx, state, t) {
  const b = state.boat; if (!b) return;
  { // L5 curved flank arrow: boat -> east bank landing, the 1x/turn route
    const from = tileCenter(b.x, b.y), land = tileCenter(7, b.y);
    const mx = (from.px + land.px) / 2, my = Math.min(from.py, land.py) - 52;
    ctx.save();
    ctx.strokeStyle = b.passenger ? '#ffd24d' : 'rgba(255,210,77,0.55)';
    ctx.lineWidth = 5; ctx.setLineDash([11, 8]); ctx.lineDashOffset = -t / 28;
    ctx.beginPath(); ctx.moveTo(from.px + 18, from.py - 26);
    ctx.quadraticCurveTo(mx, my, land.px - 8, land.py - 20); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath(); ctx.moveTo(land.px + 8, land.py - 14); ctx.lineTo(land.px - 16, land.py - 30);
    ctx.lineTo(land.px - 10, land.py - 4); ctx.closePath(); ctx.fill();
    ctx.font = '900 13px system-ui'; ctx.textAlign = 'center';
    const label = '⛵ BOAT FLANK 1x →';
    const tw = ctx.measureText(label).width + 18; const lx = land.px - 48, ly = my + 22;
    ctx.fillStyle = 'rgba(5,16,32,0.92)'; roundRect(ctx, lx - tw / 2, ly, tw, 22, 8); ctx.fill();
    ctx.strokeStyle = '#39c2ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, lx, ly + 16);
    ctx.restore();
  }
  const px = b.px, py = b.py + Math.sin(t / 520) * 2.4; ctx.save(); ctx.translate(px,py); ctx.scale(1.55,1.55); ctx.translate(-px,-py); // v7 big boat
  ctx.strokeStyle = 'rgba(200,240,255,0.7)'; ctx.lineWidth = 2.4; // wake rings
  for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(px, py + 16, 34 + i * 10 + Math.sin(t/400+i)*3, 8 + i * 3, 0, 0, 7); ctx.stroke(); }
  if (state.boatSelected) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(px, py + 14, 42, 13, 0, 0, 7); ctx.stroke(); }
  const hg = ctx.createLinearGradient(px - 34, 0, px + 34, 0);
  hg.addColorStop(0, '#6e4f2e'); hg.addColorStop(0.5, '#a37c50'); hg.addColorStop(1, '#54391e');
  ctx.fillStyle = hg; // hull with raised bow/stern
  ctx.beginPath(); ctx.moveTo(px - 36, py - 2); ctx.quadraticCurveTo(px - 30, py + 18, px - 14, py + 20);
  ctx.lineTo(px + 16, py + 20); ctx.quadraticCurveTo(px + 32, py + 16, px + 38, py - 8);
  ctx.lineTo(px + 28, py - 6); ctx.lineTo(px - 26, py - 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3c2a16'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(px - 27, py - 8, 56, 5); // gunwale
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 4; // mast + sail
  ctx.beginPath(); ctx.moveTo(px - 2, py - 6); ctx.lineTo(px - 2, py - 46); ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.moveTo(px, py - 46); ctx.quadraticCurveTo(px + 24, py - 30, px, py - 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ff5a4e'; ctx.beginPath(); // pennant
  ctx.moveTo(px - 2, py - 46); ctx.lineTo(px - 18, py - 41); ctx.lineTo(px - 2, py - 36); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e4f2e'; ctx.lineWidth = 3.4; // oar
  ctx.beginPath(); ctx.moveTo(px - 18, py - 2); ctx.lineTo(px - 34, py + 14); ctx.stroke();
  if (b.passenger) { ctx.fillStyle = b.passenger.color; ctx.beginPath(); ctx.arc(px + 14, py - 16, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(px + 14, py - 24, 6.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(8,14,24,0.85)'; ctx.fillRect(px - 52, py + 24, 104, 16);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 10.5px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(b.passenger ? `⛵ ${b.passenger.name} aboard` : '⛵ BOAT — click to board', px, py + 35); ctx.restore();
}
function drawHill(ctx, px, py, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.moveTo(px + 6, py + TILE_H - 8); ctx.lineTo(px + TILE_W / 2, py + 12);
  ctx.lineTo(px + TILE_W - 6, py + TILE_H - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  ctx.beginPath(); ctx.moveTo(px + TILE_W / 2 - 9, py + 24); ctx.lineTo(px + TILE_W / 2, py + 12);
  ctx.lineTo(px + TILE_W / 2 + 9, py + 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,52,30,0.45)'; ctx.lineWidth = 1.6; // contour lines
  for (let j = 0; j < 3; j++) { ctx.beginPath();
    ctx.moveTo(px + 12 + j * 7, py + TILE_H - 14 - j * 8);
    ctx.quadraticCurveTo(px + TILE_W / 2, py + 22 + j * 5, px + TILE_W - 12 - j * 7, py + TILE_H - 14 - j * 8);
    ctx.stroke(); }
  if (hashNoise(x, y, 9) > 0.4) { ctx.fillStyle = '#5d4a30'; ctx.fillRect(px + 12, py + TILE_H - 18, 9, 7); }
}
function drawForest(ctx, px, py, x, y) {
  for (let i = 0; i < 3; i++) {
    const tx = px + 14 + i * 20 + hashNoise(x, y, i) * 6, ty = py + TILE_H - 10 - (i % 2) * 8;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(tx, ty + 3, 13, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a3520'; ctx.fillRect(tx - 2, ty - 12, 4, 12);
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = ['#1e4d2e', '#27653c', '#2f7a47'][j];
      const w = 26 - j * 6, top = ty - 34 + j * 9;
      ctx.beginPath(); ctx.moveTo(tx - w / 2, top + 16); ctx.lineTo(tx, top); ctx.lineTo(tx + w / 2, top + 16);
      ctx.closePath(); ctx.fill();
    }
    for (let j = 0; j < 5; j++) { // sunlit canopy clusters
      const cx = tx - 9 + hashNoise(x, y, i * 10 + j + 330) * 18, cy = ty - 26 + hashNoise(x, y, i * 10 + j + 340) * 16;
      const cg = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 9);
      cg.addColorStop(0, '#4d9a5c'); cg.addColorStop(1, 'rgba(24,66,38,0.9)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, 7); ctx.fill();
    }
  }
}
function drawRuins(ctx, px, py, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(px + TILE_W / 2, py + TILE_H - 9, 26, 6, 0, 0, 7); ctx.fill();
  for (const [ox, h] of [[14, 34], [34, 22], [52, 40]]) {
    const g = ctx.createLinearGradient(px + ox, 0, px + ox + 10, 0);
    g.addColorStop(0, '#9aa093'); g.addColorStop(1, '#5f6459');
    ctx.fillStyle = g; ctx.fillRect(px + ox, py + TILE_H - 10 - h, 10, h);
    ctx.fillStyle = '#b6bcae'; ctx.fillRect(px + ox - 2, py + TILE_H - 14 - h, 14, 5);
  }
  ctx.fillStyle = '#7c8174'; ctx.fillRect(px + 8, py + TILE_H - 14, 22, 7);
}
function drawShrine(ctx, px, py, t) {
  const cx = px + TILE_W / 2, cy = py + TILE_H / 2;
  const glow = 0.5 + Math.sin(t / 300) * 0.2;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
  g.addColorStop(0, `rgba(255,190,80,${glow})`); g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g; ctx.fillRect(px, py, TILE_W, TILE_H);
  ctx.fillStyle = '#3a2c18'; ctx.fillRect(cx - 12, cy + 8, 24, 10);
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath(); ctx.moveTo(cx, cy - 20); ctx.quadraticCurveTo(cx + 11, cy - 2, cx, cy + 9);
  ctx.quadraticCurveTo(cx - 11, cy - 2, cx, cy - 20); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.quadraticCurveTo(cx + 6, cy, cx, cy + 8);
  ctx.quadraticCurveTo(cx - 6, cy, cx, cy - 9); ctx.fill();
}
function drawBell(ctx, px, py, t) {
  const cx = px + TILE_W / 2;
  const g = ctx.createRadialGradient(cx, py + 26, 2, cx, py + 26, 42);
  g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g; ctx.fillRect(px - 8, py - 8, TILE_W + 16, TILE_H + 16);
  ctx.fillStyle = '#4a3520'; ctx.fillRect(px + 8, py + 4, 7, TILE_H - 8); ctx.fillRect(px + TILE_W - 15, py + 4, 7, TILE_H - 8);
  ctx.fillRect(px + 4, py + 2, TILE_W - 8, 8);
  const sway = Math.sin(t / 700) * 3;
  const bg = ctx.createLinearGradient(cx - 16, 0, cx + 16, 0);
  bg.addColorStop(0, '#8a6d1f'); bg.addColorStop(0.45, '#ffd24d'); bg.addColorStop(1, '#8a6d1f');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(cx - 7 + sway, py + 12); ctx.quadraticCurveTo(cx - 17 + sway, py + 30, cx - 18 + sway, py + 42);
  ctx.lineTo(cx + 18 + sway, py + 42); ctx.quadraticCurveTo(cx + 17 + sway, py + 30, cx + 7 + sway, py + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4a10'; ctx.fillRect(cx - 19 + sway, py + 42, 38, 5);
  ctx.beginPath(); ctx.arc(cx + sway, py + 51, 5, 0, 7); ctx.fill();
  ctx.strokeStyle=`rgba(255,210,77,${0.65+Math.sin(t/260)*0.35})`; ctx.lineWidth=3.4;
  ctx.beginPath(); ctx.ellipse(cx,py+TILE_H-4,34,9,0,0,7); ctx.stroke();
  ctx.fillStyle='rgba(26,10,30,0.92)'; roundRect(ctx,cx-46,py-17,92,19,6); ctx.fill();
  ctx.strokeStyle='#ffd24d'; ctx.lineWidth=2; ctx.stroke();
  ctx.fillStyle='#ffd24d'; ctx.font='900 11px system-ui'; ctx.textAlign='center';
  ctx.fillText('★ OBJECTIVE',cx,py-3);
}

export function drawOverlays(ctx, state, t) {
  const pulse = 0.75 + Math.sin(t / 220) * 0.25;
  if ((state.mode === 'move' || state.mode === 'ability') && state.rangeTiles) {
    for (const { x, y } of state.rangeTiles) {
      const { px, py } = tileRect(x, y);
      ctx.fillStyle = state.mode === 'ability' && state.selected?.key === 'support' ? 'rgba(80,255,170,0.30)' : state.mode === 'ability' && state.selected?.key === 'assassin' ? 'rgba(200,80,255,0.38)' : 'rgba(255,70,60,0.30)'; ctx.strokeStyle = state.mode === 'ability' && state.selected?.key === 'assassin' ? 'rgba(255,120,220,0.95)' : 'rgba(255,120,110,0.85)'; ctx.lineWidth=2; ctx.strokeRect(px+3,py+3,TILE_W-6,TILE_H-6);
      ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
    }
  }
  if (state.mode === 'move' && state.reach) {
    for (const k of state.reach.dist.keys()) {
      const [x, y] = k.split(',').map(Number);
      const { px, py } = tileRect(x, y);
      ctx.fillStyle = 'rgba(50,150,255,0.34)'; ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4); ctx.fillStyle='rgba(190,240,255,0.9)'; ctx.beginPath(); ctx.arc(px+TILE_W/2,py+TILE_H/2,4,0,7); ctx.fill();
      ctx.strokeStyle = `rgba(140,240,255,${pulse})`; ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, TILE_W - 6, TILE_H - 6);
    }
  }
  if (state.hoverPath) {
    ctx.fillStyle = '#ffffff';
    for (const p of state.hoverPath) {
      const { px, py } = tileRect(p.x, p.y);
      ctx.beginPath(); ctx.arc(px + TILE_W / 2, py + TILE_H / 2, 5, 0, 7); ctx.fill();
    }
  }
  if (state.cursor) {
    const { px, py } = tileRect(state.cursor.x, state.cursor.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
  }
}

export function drawPreviewMarkers(ctx, state) {
  if (state.preview) { // big target reticle + flank arrows: the fun, visible
    const t = state.preview.target, c = tileCenter(t.x, t.y);
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(c.px, c.py, 36, 0, 7); ctx.stroke(); ctx.font='900 34px system-ui'; ctx.fillStyle='#ff5a4e'; ctx.textAlign='center'; ctx.fillText('✕',c.px,c.py+12);
    for (const [dx, dy] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      ctx.beginPath(); ctx.moveTo(c.px + dx * 38, c.py + dy * 38);
      ctx.lineTo(c.px + dx * 26, c.py + dy * 26); ctx.stroke();
    }
    if (state.preview.bd.flanked) {
      for (const u of state.units.filter(u => u.alive && u.team === 'hero' &&
          Math.abs(u.x - t.x) + Math.abs(u.y - t.y) === 1)) {
        const a = tileCenter(u.x, u.y);
        ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(a.px, a.py - 18); ctx.lineTo(c.px, c.py - 18); ctx.stroke();
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath(); ctx.arc(c.px, c.py - 18, 6, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#8a5a1d';
      roundRect(ctx, c.px - 62, c.py - 62, 124, 26, 8); ctx.fill();
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚡ FLANKED +20', c.px, c.py - 44);
    }
  }
}

export function drawAtmosphere(ctx, t) { // L6 vignette + foreground embers (under HUD)
  const v = ctx.createRadialGradient(640, 350, 330, 640, 360, 820);
  v.addColorStop(0, 'rgba(6,2,14,0)'); v.addColorStop(0.72, 'rgba(6,2,14,0.10)');
  v.addColorStop(1, 'rgba(6,2,14,0.46)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 720);
  const warm = ctx.createLinearGradient(0, 520, 0, 720);
  warm.addColorStop(0, 'rgba(255,110,40,0)'); warm.addColorStop(1, 'rgba(255,110,40,0.13)');
  ctx.fillStyle = warm; ctx.fillRect(0, 520, 1280, 200);
  for (let i = 0; i < 46; i++) { // falling embers, deterministic drift
    const x = (hashNoise(i, 71) * 1280 + Math.sin(t / 900 + i) * 14 + 1280) % 1280;
    const y = (hashNoise(i, 72) * 720 + t * 0.016 * (0.6 + hashNoise(i, 73))) % 720;
    ctx.fillStyle = `rgba(255,${140 + (i % 70)},50,${0.25 + hashNoise(i, 74) * 0.45})`;
    ctx.beginPath(); ctx.arc(x, y, 1.3 + hashNoise(i, 75) * 2.1, 0, 7); ctx.fill();
  }
}
