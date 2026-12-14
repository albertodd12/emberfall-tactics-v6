// maps.js — the six-mission Emberfall campaign. Every mission keeps the
// signature geography: a 2-tile-wide river, two bridges, and one little
// boat that sails once per turn to flank from the water.
// Terrain: . grass F forest H hill ~ water = bridge R ruins B bell S shrine.
// Destructible barricades (map.cover) block movement, give adjacent units
// -25 cover, and can be smashed by clicking one in range (1 AP).
export const TERRAIN = {
  '.': { name: 'Embergrass', cost: 1, cover: 0, height: 0 },
  F: { name: 'Ashwood Forest', cost: 2, cover: 25, height: 0 },
  H: { name: 'Cinder Hill', cost: 2, cover: 10, height: 1 },
  '~': { name: 'Drowned Channel', cost: 99, cover: 0, height: 0 },
  '=': { name: 'Old Bridge', cost: 1, cover: 0, height: 0 },
  R: { name: 'Bell Ruins', cost: 2, cover: 20, height: 0 },
  B: { name: 'The Drowned Bell', cost: 1, cover: 15, height: 1 },
  S: { name: 'Ember Shrine', cost: 1, cover: 0, height: 0 },
};
export const MAPS = [
  { id:'river', title:'I · Two Bridges, One Boat', win:'bell', par:8,
    objective:'KILL THE WARDEN → RING THE BELL',
    brief:'Hold the 2 bridges, sail the boat below to flank, kill the Warden, ring the Bell.',
    grid:['..F..~~..F..','.F.H.==.R.B.','....F~~..R..','..F..~~.F...','.S...==..H..','...H.~~...F.','.F...~~.R...','....F~~..F..','..F..~~...F.'],
    heroes:[[4,4],[2,3],[3,5],[1,2],[1,6],[3,7],[4,7],[4,6]], boat:[5,8],
    cover:[[8,3],[9,4],[4,2],[9,7]],
    enemies:[['husk',9,1],['spitter',10,4],['husk',9,6],['brute',7,4],['spitter',10,7],['husk',8,0],['warden',10,2]] },
  { id:'ford', title:'II · The Ashen Ford', win:'rout', par:9,
    objective:'ROUT THE ASHEN GUARD — DEFEAT EVERY ENEMY',
    brief:'Bridges north and south. Raiders and an Oracle hold the far bank — leave none standing.',
    grid:['..F..~~.R...','.F...~~..F..','.S...==..H.B','...F.~~.R...','..H..~~...F.','.F...~~.R...','....F==...F.','..F..~~.H...','...S.~~..F..'],
    heroes:[[4,2],[2,3],[3,5],[1,1],[1,7],[3,7],[4,6],[4,5]], boat:[5,8],
    cover:[[8,3],[8,5],[4,3],[9,6]],
    enemies:[['husk',9,1],['raider',8,2],['spitter',10,4],['brute',7,6],['spitter',10,7],['husk',8,8],['oracle',9,5],['warden',10,2]] },
  { id:'hold', title:'III · Hold the River', win:'hold', holdTurns:6, par:6,
    objective:'HOLD THE RIVER — SURVIVE 6 TURNS',
    brief:'The horde comes over both bridges. Stone Wall the chokepoints and still be standing on turn 7.',
    grid:['..F..~~..R..','.F.H.==.R.B.','....F~~..R..','..F..~~.F...','.S...~~..H..','...H.==...F.','.F...~~.R...','....F~~..F..','..F..~~...F.'],
    heroes:[[4,5],[2,3],[3,6],[1,2],[1,6],[3,7],[4,7],[4,1]], boat:[5,8],
    cover:[[8,2],[8,4],[4,4],[10,6]],
    enemies:[['raider',7,1],['brute',7,5],['husk',9,6],['spitter',10,4],['husk',8,0],['oracle',10,7],['spitter',9,3],['warden',10,2]] },
  { id:'barricade', title:'IV · Barricade Row', win:'smash', par:9,
    objective:'SMASH ALL 5 BARRICADES — BREAK THEIR COVER',
    brief:'Spiked barricades give the east bank -25 cover. Click one in range to smash it — flank what is left.',
    grid:['...F.~~.R...','.F...~~...F.','..H..~~.R...','.S...==..H.B','....F~~.R...','..F..~~...F.','.F...==.R...','...H.~~..F..','..F..~~.S...'],
    heroes:[[4,3],[2,4],[3,5],[1,1],[1,7],[3,7],[4,6],[4,4]], boat:[5,8],
    cover:[[7,3],[8,2],[8,4],[8,6],[9,5]],
    enemies:[['husk',9,1],['raider',8,3],['brute',7,6],['spitter',10,5],['oracle',9,7],['husk',8,8],['spitter',10,2],['warden',10,4]] },
  { id:'night', title:'V · Night Crossing', win:'bell', par:9,
    objective:'KILL THE WARDEN → RING THE BELL',
    brief:'The boat waits at the top tonight. Sail over their heads, land behind the Warden, ring the Bell.',
    grid:['..F..~~..F..','.F...~~.R...','...H.~~...F.','.S...==..R.B','..F..~~.H...','....F~~..R..','.F...~~...F.','...H.==.R...','..F..~~..F..'],
    heroes:[[4,3],[2,5],[3,6],[1,1],[1,8],[3,8],[4,7],[4,6]], boat:[5,0],
    cover:[[8,4],[8,6],[4,2],[8,7]],
    enemies:[['oracle',9,1],['raider',7,3],['husk',9,5],['brute',7,7],['spitter',10,6],['husk',8,2],['spitter',10,4],['warden',10,3]] },
  { id:'finale', title:'VI · BOSS FINALE — Ember Tyrant', win:'boss', par:10,
    objective:'BOSS FINALE — KILL THE EMBER TYRANT',
    brief:'The Tyrant guards the Bell with eight ash-born. Flank it, smash its cover, spend Momentum on the kill.',
    grid:['..F..~~.R...','.F.H.~~..F..','.S...==.R.B.','...F.~~.H...','..H..~~.R...','.F...~~...F.','....F==.R...','..F..~~.H...','...S.~~..F..'],
    heroes:[[4,2],[2,3],[3,5],[1,1],[1,7],[3,7],[4,6],[4,5]], boat:[5,8],
    cover:[[8,3],[8,5],[4,3],[8,7]],
    enemies:[['husk',8,0],['spitter',10,1],['raider',7,2],['brute',8,4],['spitter',10,4],['oracle',10,5],['raider',7,6],['husk',9,6],['tyrant',9,2]] },
];
export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.grid.length || x < 0 || x >= map.grid[0].length) return null;
  return TERRAIN[map.grid[y][x]];
}
export function terrainChar(map, x, y) { return map.grid[y]?.[x] ?? '.'; }
