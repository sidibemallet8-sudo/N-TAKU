/**
 * Pure mathematical functions for Isometric projection, distance calculations,
 * grid bounds clamping, and manga progression logic.
 */

export interface Point2D {
  x: number;
  y: number;
}

export type CivicRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export const RANK_THRESHOLDS: Record<CivicRank, { xpRequired: number; nextRank: CivicRank | null; title: string }> = {
  E: { xpRequired: 200, nextRank: 'D', title: 'Citoyen Éveillé' },
  D: { xpRequired: 500, nextRank: 'C', title: 'Aventurier Novice' },
  C: { xpRequired: 1200, nextRank: 'B', title: 'Gardien de Quartier' },
  B: { xpRequired: 2500, nextRank: 'A', title: 'Vanguard Urbain' },
  A: { xpRequired: 5000, nextRank: 'S', title: 'Maître Émérite' },
  S: { xpRequired: 10000, nextRank: null, title: 'Légende de Taco Prime' },
};

/**
 * Projects 2D grid/tile coordinates to 2D isometric screen coordinates.
 */
export function worldToIso(gridX: number, gridY: number, tileWidth = 64, tileHeight = 32): Point2D {
  return {
    x: (gridX - gridY) * (tileWidth / 2),
    y: (gridX + gridY) * (tileHeight / 2),
  };
}

/**
 * Converts screen/canvas isometric coordinates back into 2D grid coordinates.
 */
export function isoToWorld(isoX: number, isoY: number, tileWidth = 64, tileHeight = 32): Point2D {
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;
  const x = (isoX / halfW + isoY / halfH) / 2;
  const y = (isoY / halfH - isoX / halfW) / 2;
  return {
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
  };
}

/**
 * Clamp coordinates within district grid bounds.
 */
export function clampGridPosition(pos: Point2D, minX = 0, maxX = 16, minY = 0, maxY = 16): Point2D {
  return {
    x: Math.max(minX, Math.min(maxX, Math.round(pos.x))),
    y: Math.max(minY, Math.min(maxY, Math.round(pos.y))),
  };
}

/**
 * Calculates Euclidean distance between two grid points.
 */
export function calculateDistance(a: Point2D, b: Point2D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Returns progression percentage (0 to 100) towards the next civic rank.
 */
export function getRankProgress(xp: number, rank: CivicRank): number {
  const meta = RANK_THRESHOLDS[rank];
  if (!meta || !meta.nextRank) return 100;
  const progress = Math.min(100, Math.max(0, (xp / meta.xpRequired) * 100));
  return Math.round(progress);
}

/**
 * Formats virtual currency Taco Coins with separator and icon token.
 */
export function formatTacoCoins(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' TC';
}

/**
 * Checks if a destination tile is walkable (non-colliding with building obstacles).
 */
export function isTileWalkable(pos: Point2D, obstacles: Point2D[]): boolean {
  return !obstacles.some(obs => obs.x === pos.x && obs.y === pos.y);
}
