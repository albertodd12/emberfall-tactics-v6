// maps.js — the three campaign maps: terrain grids, objectives and deployments.
// Terrain legend: . grass  F forest(cover)  H hill(high ground)  ~ water  = bridge
//                 R ruins(cover)  B drowned bell(objective)  S ember shrine(heals)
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
  {
    id: 'river', title: 'I · Two Bridges, One Boat',
    objective: 'Hold the 2 bridges, sail the boat below to flank, defeat the Warden and ring the Bell',
    par: 8,
    // River = 2 water columns (x5-6) splitting the map; bridges at top (y1)
    // and middle (y4); the little boat waits at the bottom (x5,y8).
    grid: [
      '..F..~~..F..',
      '.F.H.==.R.B.',
      '....F~~..R..',
      '..F..~~.F...',
      '.S...==..H..',
      '...H.~~...F.',
      '.F...~~.R...',
      '....F~~..F..',
      '..F..~~...F.',
    ],
    heroes: [[4, 4], [2, 3], [3, 5], [1, 2], [1, 6], [3, 7], [4, 7], [4, 6]],
    boat: [5, 8],
    enemies: [
      ['husk', 9, 1], ['spitter', 10, 4], ['husk', 9, 6], ['brute', 7, 4],
      ['spitter', 10, 7], ['husk', 8, 0], ['warden', 10, 2],
    ],
  },
  {
    id: 'causeway', title: 'II · The Burning Causeway',
    objective: 'Cross the causeway and rout the Ashen Guard',
    par: 8,
    grid: [
      '~~..F....F~~',
      '~~.HH..RR.~~',
      '..HH..F...F.',
      '====..HH====',
      '..F...BB..F.',
      '====..HH====',
      '.F....F...F.',
      '~~.RR..HH.~~',
      '~~..F.S..F~~',
    ],
    heroes: [[0, 2], [1, 4], [0, 6], [2, 3], [1, 6], [3, 4], [2, 5], [0, 4]],
    boat: [0, 8],
    enemies: [
      ['husk', 9, 2], ['brute', 8, 4], ['spitter', 8, 1], ['husk', 9, 6],
      ['spitter', 11, 4], ['brute', 9, 7], ['warden', 9, 4],
    ],
  },
  {
    id: 'throne', title: 'III · Throne of Cinders',
    objective: 'Break the Cinder Court on its own high ground',
    par: 9,
    grid: [
      'F..HH..HH..F',
      '.R.HHBBHH.R.',
      '..F.HHHH.F..',
      '.S..F..F..S.',
      '..R......R..',
      '.F..HHHH..F.',
      '....H..H....',
      '.F...RR...F.',
      '..F......F..',
    ],
    heroes: [[1, 7], [2, 8], [0, 5], [3, 7], [1, 5], [4, 8], [0, 7], [3, 8]],
    boat: [5, 8],
    enemies: [
      ['brute', 4, 2], ['spitter', 7, 2], ['husk', 3, 4], ['husk', 8, 4],
      ['spitter', 6, 0], ['brute', 5, 3], ['warden', 6, 1],
    ],
  },
];

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.grid.length || x < 0 || x >= map.grid[0].length) return null;
  return TERRAIN[map.grid[y][x]];
}
export function terrainChar(map, x, y) { return map.grid[y]?.[x] ?? '.'; }
