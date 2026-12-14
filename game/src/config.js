// config.js — board geometry, colours and tuning constants for Emberfall Tactics.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 9;
export const TILE_W = 102;
export const TILE_H = 53;
export const BOARD_X = 28;
export const BOARD_Y = 124;
export const PANEL_X = 866;
export const PANEL_W = 388;

export const COLORS = {
  ink: '#1a0f1e', panel: '#241430', panelEdge: '#c98a3d', gold: '#ffd24d',
  hero: '#39c2ff', enemy: '#ff5a4e', move: 'rgba(56,214,255,0.42)',
  range: 'rgba(255,72,60,0.30)', heal: 'rgba(92,255,170,0.35)',
  text: '#f4f7ff', muted: '#a9bdd8', good: '#5cffa6', bad: '#ff7a6b',
};

export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE_W + TILE_W / 2, py: BOARD_Y + y * TILE_H + TILE_H / 2 };
}
export function tileRect(x, y) {
  return { px: BOARD_X + x * TILE_W, py: BOARD_Y + y * TILE_H, w: TILE_W, h: TILE_H };
}
export function pixelToTile(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE_W);
  const y = Math.floor((py - BOARD_Y) / TILE_H);
  return x >= 0 && x < COLS && y >= 0 && y < ROWS ? { x, y } : null;
}
// Deterministic hash noise so terrain texture is identical on every load.
export function hashNoise(x, y, salt = 0) {
  let n = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
