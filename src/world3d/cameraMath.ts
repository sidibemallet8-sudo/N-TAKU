/**
 * Pure mathematics for the GTA-inspired Third-Person Camera:
 * - Positioned behind and slightly above the player so the hero stays in the lower-center third.
 * - Free 360° horizontal orbit & clamped vertical pitch.
 * - Adjustable camera distance.
 * - Analytic ray-vs-AABB collision pull-in so the camera never clips into buildings or walls.
 * - Frame-rate independent exponential damping.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Optional: allow camera collision check (true by default) */
  blocksCamera?: boolean;
}

export interface ThirdPersonCameraConfig {
  /** Horizontal orbit angle in radians (0 = camera behind -Z looking toward +Z, or behind player facing) */
  yaw: number;
  /** Vertical elevation angle in radians (positive = above target looking down) */
  pitch: number;
  /** Desired follow distance in meters */
  distance: number;
  /** Target pivot height above player's feet (e.g. upper shoulders) */
  pivotHeight: number;
  /** Subtle right-shoulder offset in meters (0 for centered lower-third framing) */
  shoulderOffset: number;
  /** Safety margin pulled inward from wall hit */
  wallMargin: number;
  /** Minimum camera height above ground */
  minGroundY: number;
}

export const CAMERA_LIMITS = {
  minPitch: -0.22, // slightly below horizon to look up at tall landmarks
  maxPitch: 1.02, // high overhead urban view
  minDistance: 3.6,
  maxDistance: 10.5,
  defaultDistance: 6.2,
  defaultPitch: 0.30,
};

export function clampCameraPitch(pitch: number): number {
  return Math.max(CAMERA_LIMITS.minPitch, Math.min(CAMERA_LIMITS.maxPitch, pitch));
}

export function clampCameraDistance(distance: number): number {
  return Math.max(CAMERA_LIMITS.minDistance, Math.min(CAMERA_LIMITS.maxDistance, distance));
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  const t = 1 - Math.exp(-lambda * Math.max(0, dt));
  return current + (target - current) * t;
}

export function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  const t = 1 - Math.exp(-lambda * Math.max(0, dt));
  return normalizeAngle(current + diff * t);
}

/**
 * Computes the ideal unobstructed third-person camera eye & look-at target.
 * Camera yaw convention:
 *   forward direction on XZ = (sin(yaw), cos(yaw))
 *   camera sits BEHIND forward = pivot - forward * horizDist + up * vertDist
 * This places the character's back to the camera and opens the vista ahead.
 */
export function computeIdealCameraTransform(
  playerPos: Vec3,
  config: ThirdPersonCameraConfig,
): { pivot: Vec3; idealEye: Vec3; lookAt: Vec3 } {
  const pitch = clampCameraPitch(config.pitch);
  const dist = clampCameraDistance(config.distance);

  const forwardX = Math.sin(config.yaw);
  const forwardZ = Math.cos(config.yaw);
  // Right vector in right-handed Three.js space (+X right, +Y up, +Z out)
  // forward × up = (-forwardZ, 0, forwardX)
  const rightX = -forwardZ;
  const rightZ = forwardX;

  const pivot: Vec3 = {
    x: playerPos.x + rightX * config.shoulderOffset,
    y: playerPos.y + config.pivotHeight,
    z: playerPos.z + rightZ * config.shoulderOffset,
  };

  const horizDist = Math.cos(pitch) * dist;
  const vertDist = Math.sin(pitch) * dist;

  const idealEye: Vec3 = {
    x: pivot.x - forwardX * horizDist,
    y: Math.max(config.minGroundY, pivot.y + vertDist),
    z: pivot.z - forwardZ * horizDist,
  };

  // Look slightly ahead and above the character's head so the character occupies
  // the lower-center portion of the viewport (classic third-person framing).
  const lookAt: Vec3 = {
    x: pivot.x + forwardX * 2.2,
    y: pivot.y + 0.38,
    z: pivot.z + forwardZ * 2.2,
  };

  return { pivot, idealEye, lookAt };
}

/**
 * Analytic slab ray-AABB intersection for segment origin -> origin + dir * maxDist.
 * Returns parametric hit distance t in [0, maxDist] or null if no intersection.
 */
export function rayIntersectAABB(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  box: AABB,
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  const axes: Array<[number, number, number, number]> = [
    [origin.x, dir.x, box.minX, box.maxX],
    [origin.y, dir.y, box.minY, box.maxY],
    [origin.z, dir.z, box.minZ, box.maxZ],
  ];

  for (let i = 0; i < 3; i++) {
    const [o, d, bMin, bMax] = axes[i];
    if (Math.abs(d) < 1e-7) {
      if (o < bMin || o > bMax) return null;
    } else {
      const invD = 1 / d;
      let t1 = (bMin - o) * invD;
      let t2 = (bMax - o) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }

  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

/**
 * Pulls the camera smoothly in front of any building/wall between pivot and idealEye.
 */
export function resolveCameraCollision(
  pivot: Vec3,
  idealEye: Vec3,
  colliders: AABB[],
  wallMargin = 0.45,
  minGroundY = 0.75,
): { resolvedEye: Vec3; occluded: boolean; hitDistance: number } {
  const dx = idealEye.x - pivot.x;
  const dy = idealEye.y - pivot.y;
  const dz = idealEye.z - pivot.z;
  const fullDist = Math.sqrt(dx * dx + dy * dy + dz * dz);

  if (fullDist < 1e-5) {
    return { resolvedEye: { ...idealEye }, occluded: false, hitDistance: fullDist };
  }

  const dir: Vec3 = { x: dx / fullDist, y: dy / fullDist, z: dz / fullDist };
  let closestT = fullDist;
  let occluded = false;

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (box.blocksCamera === false) continue;
    const hit = rayIntersectAABB(pivot, dir, closestT, box);
    if (hit !== null && hit < closestT) {
      closestT = hit;
      occluded = true;
    }
  }

  const safeDist = occluded ? Math.max(1.25, closestT - wallMargin) : fullDist;
  const resolvedEye: Vec3 = {
    x: pivot.x + dir.x * safeDist,
    y: Math.max(minGroundY, pivot.y + dir.y * safeDist),
    z: pivot.z + dir.z * safeDist,
  };

  return { resolvedEye, occluded, hitDistance: safeDist };
}
