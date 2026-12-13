import test from 'node:test';
import assert from 'node:assert/strict';
import {
  worldToIso,
  isoToWorld,
  clampGridPosition,
  calculateDistance,
  getRankProgress,
  formatTacoCoins,
  isTileWalkable,
  RANK_THRESHOLDS,
} from './isometric';

test('worldToIso maps origin correctly', () => {
  const origin = worldToIso(0, 0, 64, 32);
  assert.equal(origin.x, 0);
  assert.equal(origin.y, 0);
});

test('worldToIso and isoToWorld invert each other accurately', () => {
  const gridX = 4;
  const gridY = 7;
  const iso = worldToIso(gridX, gridY, 64, 32);
  const back = isoToWorld(iso.x, iso.y, 64, 32);
  assert.equal(back.x, gridX);
  assert.equal(back.y, gridY);
});

test('clampGridPosition keeps position within district boundaries', () => {
  const clamped1 = clampGridPosition({ x: -5, y: 22 }, 0, 16, 0, 16);
  assert.equal(clamped1.x, 0);
  assert.equal(clamped1.y, 16);

  const clamped2 = clampGridPosition({ x: 8, y: 8 }, 0, 16, 0, 16);
  assert.equal(clamped2.x, 8);
  assert.equal(clamped2.y, 8);
});

test('calculateDistance computes standard 2D euclidean distance', () => {
  const dist = calculateDistance({ x: 0, y: 0 }, { x: 3, y: 4 });
  assert.equal(dist, 5);
});

test('getRankProgress calculates accurate percentage for rank E', () => {
  const progress50 = getRankProgress(100, 'E');
  assert.equal(progress50, 50); // 100 / 200 = 50%

  const progressMax = getRankProgress(500, 'S');
  assert.equal(progressMax, 100); // S rank maxed
});

test('formatTacoCoins outputs formatted currency string with TC suffix', () => {
  const formatted = formatTacoCoins(500);
  assert.match(formatted, /500.*TC/);
});

test('isTileWalkable correctly identifies obstacles', () => {
  const obstacles = [{ x: 3, y: 3 }, { x: 4, y: 4 }];
  assert.equal(isTileWalkable({ x: 3, y: 3 }, obstacles), false);
  assert.equal(isTileWalkable({ x: 2, y: 3 }, obstacles), true);
});
