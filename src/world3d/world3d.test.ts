import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AABB,
  CAMERA_LIMITS,
  clampCameraDistance,
  clampCameraPitch,
  computeIdealCameraTransform,
  resolveCameraCollision,
} from './cameraMath';
import {
  createInitialPlayerState,
  findNearestInteractable,
  resolveCircleAABBCollisions,
  stepPlayerPhysics,
  triggerPlayerAction,
} from './collisionPhysics';
import {
  CHARACTER_3D_CATALOG,
  DEFAULT_CHARACTER_3D,
  avatarConfigToCharacter3D,
  character3DToAvatarPatch,
} from './catalog3d';
import { DEFAULT_AVATAR } from '../types/avatar';
import {
  DEFAULT_KEY_BINDINGS,
  detectPlatformLayout,
  isKeyBound,
} from './platformInput';

test('third-person camera clamps pitch and distance within safe limits', () => {
  assert.equal(clampCameraPitch(-2), CAMERA_LIMITS.minPitch);
  assert.equal(clampCameraPitch(3), CAMERA_LIMITS.maxPitch);
  assert.equal(clampCameraDistance(0.5), CAMERA_LIMITS.minDistance);
  assert.equal(clampCameraDistance(50), CAMERA_LIMITS.maxDistance);
});

test('third-person camera sits behind and above player with vista ahead', () => {
  const { pivot, idealEye, lookAt } = computeIdealCameraTransform(
    { x: 0, y: 0, z: 10 },
    {
      yaw: Math.PI, // looking toward -Z
      pitch: 0.3,
      distance: 6.2,
      pivotHeight: 1.5,
      shoulderOffset: 0,
      wallMargin: 0.45,
      minGroundY: 0.75,
    },
  );
  // Looking toward -Z => camera must sit behind (+Z > 10) and higher than pivot
  assert.ok(idealEye.z > pivot.z + 4, 'camera should be behind player');
  assert.ok(idealEye.y > pivot.y + 1, 'camera should be above player');
  assert.ok(lookAt.z < pivot.z, 'lookAt should point forward along -Z');
});

test('camera wall collision pulls camera in front of obstructing buildings', () => {
  const building: AABB = {
    id: 'wall_behind',
    minX: -4,
    maxX: 4,
    minY: 0,
    maxY: 6,
    minZ: 2,
    maxZ: 5,
  };
  const pivot = { x: 0, y: 1.5, z: 0 };
  const idealEye = { x: 0, y: 2.5, z: 6 };
  const result = resolveCameraCollision(pivot, idealEye, [building], 0.45, 0.75);
  assert.equal(result.occluded, true);
  assert.ok(result.resolvedEye.z < building.minZ, 'camera must pull in front of building face');
  assert.ok(result.resolvedEye.y >= 0.75, 'camera must remain above ground');
});

test('player physics moves forward along camera direction and slides smoothly along walls', () => {
  const bounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  const wall: AABB = {
    id: 'shop_wall',
    minX: -2,
    maxX: 2,
    minY: 0,
    maxY: 4,
    minZ: -2,
    maxZ: 2,
  };

  let state = createInitialPlayerState(0, 3);
  // Move toward -Z (cameraYaw = Math.PI)
  for (let i = 0; i < 20; i++) {
    state = stepPlayerPhysics(
      state,
      { moveForward: 1, moveRight: 0, sprint: false, jumpPressed: false, jumpHeld: false },
      Math.PI,
      [wall],
      bounds,
      0.03,
    );
  }
  assert.ok(state.z >= wall.maxZ + 0.4, 'player must not penetrate solid building');

  // Verify diagonal sliding moves along X even when blocked on Z
  const beforeX = state.x;
  for (let i = 0; i < 15; i++) {
    state = stepPlayerPhysics(
      state,
      { moveForward: 1, moveRight: 1, sprint: false, jumpPressed: false, jumpHeld: false },
      Math.PI,
      [wall],
      bounds,
      0.03,
    );
  }
  assert.ok(state.x > beforeX + 0.3, 'player should slide cleanly along wall');
});

test('player jump takes off, reaches airborne state, and lands cleanly', () => {
  const bounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  let state = createInitialPlayerState(0, 10);

  state = stepPlayerPhysics(
    state,
    { moveForward: 0, moveRight: 0, sprint: false, jumpPressed: true, jumpHeld: true },
    Math.PI,
    [],
    bounds,
    0.03,
  );
  assert.equal(state.grounded, false);
  assert.equal(state.animState, 'jump');
  assert.ok(state.y > 0.1);

  for (let i = 0; i < 60; i++) {
    state = stepPlayerPhysics(
      state,
      { moveForward: 0, moveRight: 0, sprint: false, jumpPressed: false, jumpHeld: false },
      Math.PI,
      [],
      bounds,
      0.03,
    );
  }
  assert.equal(state.grounded, true);
  assert.equal(state.y, 0);
});

test('gesture action transitions animState and proximity interactable detects nearest point', () => {
  const state = triggerPlayerAction(createInitialPlayerState(0, 0), 'gesture', 1.0);
  assert.equal(state.animState, 'gesture');

  const hit = findNearestInteractable({ x: 1, y: 0, z: 1 }, [
    {
      id: 'far',
      title: 'Far',
      subtitle: '',
      category: 'vendor',
      x: 20,
      z: 20,
      radius: 3,
      dialogue: '',
      actionLabel: '',
      zoneId: 'market',
    },
    {
      id: 'near',
      title: 'Near',
      subtitle: '',
      category: 'vendor',
      x: 2,
      z: 1,
      radius: 3,
      dialogue: '',
      actionLabel: '',
      zoneId: 'market',
    },
  ]);
  assert.equal(hit?.id, 'near');

  const clamped = resolveCircleAABBCollisions(100, -100, 0.4, [], {
    minX: -40,
    maxX: 40,
    minZ: -40,
    maxZ: 40,
  });
  assert.equal(clamped.collided, true);
  assert.ok(clamped.x <= 39.6 && clamped.z >= -39.6);
});

test('multiplatform layout detection and ZQSD + WASD keybindings work together', () => {
  assert.equal(detectPlatformLayout(390, true, 'auto'), 'mobile');
  assert.equal(detectPlatformLayout(1024, true, 'auto'), 'tablet');
  assert.equal(detectPlatformLayout(1440, false, 'auto'), 'desktop');
  assert.equal(detectPlatformLayout(1440, false, 'mobile'), 'mobile');

  // Both French AZERTY (Z/Q/S/D) and QWERTY (W/A/S/D) bound
  assert.equal(isKeyBound('KeyZ', DEFAULT_KEY_BINDINGS.forward), true);
  assert.equal(isKeyBound('KeyW', DEFAULT_KEY_BINDINGS.forward), true);
  assert.equal(isKeyBound('KeyQ', DEFAULT_KEY_BINDINGS.left), true);
  assert.equal(isKeyBound('KeyA', DEFAULT_KEY_BINDINGS.left), true);
});

test('modular 3D character catalog covers all 6 categories with unique IDs and safe avatar bridge', () => {
  const ids = new Set(CHARACTER_3D_CATALOG.map(item => item.id));
  assert.equal(ids.size, CHARACTER_3D_CATALOG.length, 'catalog item IDs must be unique');

  const categories = new Set(CHARACTER_3D_CATALOG.map(item => item.category));
  for (const required of ['face', 'hair', 'clothing', 'shoes', 'accessory', 'equipment'] as const) {
    assert.ok(categories.has(required), `catalog must contain category ${required}`);
  }

  const converted = avatarConfigToCharacter3D(DEFAULT_AVATAR);
  assert.ok(converted.hairStyle.length > 0);
  const patched = character3DToAvatarPatch(DEFAULT_CHARACTER_3D, DEFAULT_AVATAR);
  assert.equal(patched.skinTone, DEFAULT_CHARACTER_3D.skinTone);
});
