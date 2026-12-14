/**
 * Pure 3D player kinematics, camera-relative movement (ZQSD/WASD/Joystick),
 * jump physics (coyote time + input buffer), smooth circle-vs-AABB sliding collision,
 * and proximity interaction / zone detection.
 */

import { AABB, Vec3, dampAngle } from './cameraMath';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'turn'
  | 'interact'
  | 'gesture'
  | 'react';

export interface PlayerMovementInput {
  /** Forward (+1) / Backward (-1) relative to camera */
  moveForward: number;
  /** Right (+1) / Left (-1) relative to camera */
  moveRight: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
}

export interface PlayerBodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Facing angle in radians (0 = +Z, PI/2 = +X) */
  facingYaw: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  speed: number;
  walkDistance: number;
  animState: CharacterAnimState;
  actionTimer: number;
  activeAction: 'interact' | 'gesture' | 'react' | null;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteractablePoint {
  id: string;
  title: string;
  subtitle: string;
  category: 'vendor' | 'shop' | 'restaurant' | 'public' | 'resident' | 'animal' | 'landmark';
  x: number;
  z: number;
  radius: number;
  dialogue: string;
  actionLabel: string;
  opensCreator?: boolean;
  zoneId: string;
}

export interface UrbanZone {
  id: string;
  name: string;
  tagline: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const PLAYER_PHYSICS = {
  radius: 0.42,
  walkSpeed: 4.4,
  runSpeed: 7.8,
  accel: 16.0,
  decel: 14.0,
  jumpVelocity: 6.6,
  gravity: 18.5,
  coyoteDuration: 0.11,
  jumpBufferDuration: 0.13,
  turnLambda: 12.0,
};

export function createInitialPlayerState(x = 0, z = 14): PlayerBodyState {
  return {
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    facingYaw: Math.PI, // Facing -Z toward the Grand Marché & Civic Clock Tower landmark
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    speed: 0,
    walkDistance: 0,
    animState: 'idle',
    actionTimer: 0,
    activeAction: null,
  };
}

/**
 * Resolves 2D circle (player footprint on XZ) against solid AABBs with smooth sliding.
 */
export function resolveCircleAABBCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[],
  bounds: WorldBounds,
): { x: number; z: number; collided: boolean } {
  let px = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x));
  let pz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z));
  let collided = px !== x || pz !== z;

  // Two passes handle corner intersections cleanly without jitter
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (box.maxY <= 0.15) continue;

      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));

      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Center is inside box: push out along shallowest axis
          const penLeft = Math.abs(px - box.minX);
          const penRight = Math.abs(box.maxX - px);
          const penFront = Math.abs(pz - box.minZ);
          const penBack = Math.abs(box.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) px = box.minX - radius;
          else if (minPen === penRight) px = box.maxX + radius;
          else if (minPen === penFront) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }
  }

  px = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, px));
  pz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, pz));

  return { x: px, z: pz, collided };
}

/**
 * Advances the player kinematic state by clamped dt seconds.
 */
export function stepPlayerPhysics(
  state: PlayerBodyState,
  input: PlayerMovementInput,
  cameraYaw: number,
  colliders: AABB[],
  bounds: WorldBounds,
  rawDt: number,
): PlayerBodyState {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  // Decrement action animation timer (interact / gesture / react)
  let actionTimer = Math.max(0, state.actionTimer - dt);
  let activeAction = actionTimer > 0 ? state.activeAction : null;

  // Normalize movement vector
  let inFwd = input.moveForward;
  let inRight = input.moveRight;
  const mag = Math.hypot(inFwd, inRight);
  if (mag > 1) {
    inFwd /= mag;
    inRight /= mag;
  }

  // Camera forward and right vectors on XZ plane
  // Matches cameraMath.ts convention: forward = (sin(yaw), cos(yaw)), right = (-cos(yaw), sin(yaw))
  const camFwdX = Math.sin(cameraYaw);
  const camFwdZ = Math.cos(cameraYaw);
  const camRightX = -camFwdZ;
  const camRightZ = camFwdX;

  const wishDirX = camFwdX * inFwd + camRightX * inRight;
  const wishDirZ = camFwdZ * inFwd + camRightZ * inRight;
  const inputStrength = Math.min(1, mag);

  const targetSpeed = inputStrength > 0.05
    ? (input.sprint ? PLAYER_PHYSICS.runSpeed : PLAYER_PHYSICS.walkSpeed) * inputStrength
    : 0;

  const targetVx = wishDirX * targetSpeed;
  const targetVz = wishDirZ * targetSpeed;

  const rate = targetSpeed > 0.05 ? PLAYER_PHYSICS.accel : PLAYER_PHYSICS.decel;
  const blend = 1 - Math.exp(-rate * dt);

  let vx = state.vx + (targetVx - state.vx) * blend;
  let vz = state.vz + (targetVz - state.vz) * blend;

  if (Math.hypot(vx, vz) < 0.03 && targetSpeed === 0) {
    vx = 0;
    vz = 0;
  }

  // Jump buffering & coyote time
  let coyoteTimer = state.grounded ? PLAYER_PHYSICS.coyoteDuration : Math.max(0, state.coyoteTimer - dt);
  let jumpBufferTimer = input.jumpPressed
    ? PLAYER_PHYSICS.jumpBufferDuration
    : Math.max(0, state.jumpBufferTimer - dt);

  let vy = state.vy;
  let grounded = state.grounded;

  if (jumpBufferTimer > 0 && coyoteTimer > 0) {
    vy = PLAYER_PHYSICS.jumpVelocity;
    grounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    activeAction = null;
    actionTimer = 0;
  }

  // Variable jump height cut if released early while ascending
  if (!input.jumpHeld && vy > 2.4) {
    vy *= Math.pow(0.45, dt * 12);
  }

  // Gravity & vertical integration
  if (!grounded) {
    vy -= PLAYER_PHYSICS.gravity * dt;
  }

  let y = state.y + vy * dt;
  if (y <= 0) {
    y = 0;
    vy = 0;
    grounded = true;
  }

  // Horizontal integration + sliding collision
  const nextX = state.x + vx * dt;
  const nextZ = state.z + vz * dt;
  const resolved = resolveCircleAABBCollisions(
    nextX,
    nextZ,
    PLAYER_PHYSICS.radius,
    colliders,
    bounds,
  );

  const movedDx = resolved.x - state.x;
  const movedDz = resolved.z - state.z;
  const frameMoved = Math.hypot(movedDx, movedDz);
  const actualSpeed = dt > 1e-5 ? frameMoved / dt : 0;

  // Character turns smoothly ONLY when moving (allows free-look around character while standing still!)
  let facingYaw = state.facingYaw;
  let turningHard = false;
  if (inputStrength > 0.08) {
    const desiredYaw = Math.atan2(wishDirX, wishDirZ);
    const prevYaw = facingYaw;
    facingYaw = dampAngle(facingYaw, desiredYaw, PLAYER_PHYSICS.turnLambda, dt);
    turningHard = Math.abs(facingYaw - prevYaw) > 0.14 && actualSpeed < 2.2;
    if (frameMoved > 0.015) {
      // Cancel idle emote if player starts walking
      activeAction = null;
      actionTimer = 0;
    }
  }

  // Determine animation state
  let animState: CharacterAnimState = 'idle';
  if (!grounded) {
    animState = 'jump';
  } else if (activeAction) {
    animState = activeAction;
  } else if (actualSpeed > 5.4) {
    animState = 'run';
  } else if (actualSpeed > 0.35) {
    animState = turningHard ? 'turn' : 'walk';
  } else {
    animState = 'idle';
  }

  return {
    x: resolved.x,
    y,
    z: resolved.z,
    vx: dt > 1e-5 ? movedDx / dt : 0,
    vy,
    vz: dt > 1e-5 ? movedDz / dt : 0,
    facingYaw,
    grounded,
    coyoteTimer,
    jumpBufferTimer,
    speed: actualSpeed,
    walkDistance: state.walkDistance + (grounded ? frameMoved : 0),
    animState,
    actionTimer,
    activeAction,
  };
}

export function triggerPlayerAction(
  state: PlayerBodyState,
  action: 'interact' | 'gesture' | 'react',
  duration = 1.15,
): PlayerBodyState {
  return {
    ...state,
    activeAction: action,
    actionTimer: duration,
    animState: state.grounded ? action : state.animState,
  };
}

export function findNearestInteractable(
  pos: Vec3,
  interactables: InteractablePoint[],
): InteractablePoint | null {
  let nearest: InteractablePoint | null = null;
  let nearestDist = Infinity;

  for (let i = 0; i < interactables.length; i++) {
    const item = interactables[i];
    const dist = Math.hypot(pos.x - item.x, pos.z - item.z);
    if (dist <= item.radius && dist < nearestDist) {
      nearestDist = dist;
      nearest = item;
    }
  }

  return nearest;
}

export function getZoneAt(x: number, z: number, zones: UrbanZone[]): UrbanZone | null {
  for (let i = 0; i < zones.length; i++) {
    const zItem = zones[i];
    if (x >= zItem.minX && x <= zItem.maxX && z >= zItem.minZ && z <= zItem.maxZ) {
      return zItem;
    }
  }
  return zones[0] ?? null;
}
