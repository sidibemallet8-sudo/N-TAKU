import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { UserProfile } from '../../types/player';
import { AvatarConfig } from '../../types/avatar';
import {
  CAMERA_LIMITS,
  clampCameraDistance,
  clampCameraPitch,
  computeIdealCameraTransform,
  damp,
  resolveCameraCollision,
} from '../../world3d/cameraMath';
import {
  InteractablePoint,
  PlayerBodyState,
  createInitialPlayerState,
  findNearestInteractable,
  getZoneAt,
  stepPlayerPhysics,
  triggerPlayerAction,
} from '../../world3d/collisionPhysics';
import {
  DEFAULT_KEY_BINDINGS,
  GraphicsQuality,
  PlatformLayout,
  PlatformPreference,
  detectPlatformLayout,
  getRecommendedGraphicsQuality,
  isKeyBound,
} from '../../world3d/platformInput';
import {
  Character3DConfig,
  character3DToAvatarPatch,
  loadSavedCharacter3D,
  saveCharacter3DLocal,
} from '../../world3d/catalog3d';
import { createWorldTexturePack, WorldTexturePack } from '../../world3d/textures';
import { animateCharacterRig, buildCharacter3D, CharacterRig3D } from '../../world3d/characterBuilder';
import { buildAfricanUrbanWorld, BuiltUrbanWorld, TimeOfDayPreset } from '../../world3d/cityBuilder';
import { TouchControlsOverlay } from './TouchControlsOverlay';
import { CharacterCreator3DModal } from './CharacterCreator3DModal';
import { playClickSound, playFanfareSound, playStepSound } from '../../utils/audio';

interface World3DViewProps {
  userProfile: UserProfile;
  onUpdateAvatar: (newAvatar: AvatarConfig) => Promise<void>;
  onSwitchTo2D: () => void;
}

const TIME_PRESETS: Array<{ id: TimeOfDayPreset; label: string }> = [
  { id: 'morning', label: 'Matin Doré' },
  { id: 'noon', label: 'Midi Tropical' },
  { id: 'sunset', label: 'Coucher de Soleil' },
  { id: 'evening', label: 'Soirée Animée' },
];

const CAMERA_DISTANCES = [4.4, 6.2, 8.6];

export const World3DView: React.FC<World3DViewProps> = ({
  userProfile,
  onUpdateAvatar,
  onSwitchTo2D,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Adaptive multiplatform state
  const [platformPref, setPlatformPref] = useState<PlatformPreference>('auto');
  const [platformLayout, setPlatformLayout] = useState<PlatformLayout>(() => {
    if (typeof window === 'undefined') return 'desktop';
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return detectPlatformLayout(window.innerWidth, hasTouch, 'auto');
  });
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    getRecommendedGraphicsQuality(
      platformLayout,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    ),
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayPreset>('morning');
  const [hudHidden, setHudHidden] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Character 3D customization state
  const [characterConfig, setCharacterConfig] = useState<Character3DConfig>(() =>
    loadSavedCharacter3D(userProfile.avatar),
  );

  // Live throttled HUD state (<= 6Hz updates from loop, zero 60Hz React re-renders!)
  const [currentZone, setCurrentZone] = useState<{ name: string; tagline: string }>({
    name: 'Place du Baobab',
    tagline: 'Fontaine centrale, bancs & rencontres',
  });
  const [nearbyInteractable, setNearbyInteractable] = useState<InteractablePoint | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<InteractablePoint | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(['place_baobab']);
  const [sprintToggled, setSprintToggled] = useState(false);
  const [cameraDistIdx, setCameraDistIdx] = useState(1);
  const [telemetryPos, setTelemetryPos] = useState({ x: 0, z: 14, anim: 'idle' });

  // Mutable simulation refs (never tear down WebGL on React UI updates)
  const playerStateRef = useRef<PlayerBodyState>(createInitialPlayerState(0, 14.2));
  const cameraYawRef = useRef<number>(Math.PI);
  const cameraPitchRef = useRef<number>(CAMERA_LIMITS.defaultPitch);
  const cameraDistanceRef = useRef<number>(CAMERA_LIMITS.defaultDistance);
  const smoothedCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 3.6, 20.4));
  const smoothedLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.9, 10.0));

  const keysHeldRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpQueuedRef = useRef<boolean>(false);
  const jumpHeldRef = useRef<boolean>(false);
  const sprintToggleRef = useRef<boolean>(false);
  const creatorOpenRef = useRef<boolean>(false);
  const creatorJustOpenedRef = useRef<boolean>(false);
  const platformLayoutRef = useRef<PlatformLayout>(platformLayout);
  const activeDialogueRef = useRef<InteractablePoint | null>(null);

  // Orbit pointer drag refs
  const orbitPointerIdRef = useRef<number | null>(null);
  const lastOrbitPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Three.js mutable handles
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const texturesRef = useRef<WorldTexturePack | null>(null);
  const worldRef = useRef<BuiltUrbanWorld | null>(null);
  const playerRigRef = useRef<CharacterRig3D | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);

  // Keep refs synced
  useEffect(() => {
    sprintToggleRef.current = sprintToggled;
  }, [sprintToggled]);

  useEffect(() => {
    if (creatorOpen && !creatorOpenRef.current) {
      creatorJustOpenedRef.current = true;
    }
    creatorOpenRef.current = creatorOpen;
  }, [creatorOpen]);

  useEffect(() => {
    platformLayoutRef.current = platformLayout;
  }, [platformLayout]);

  useEffect(() => {
    activeDialogueRef.current = activeDialogue;
  }, [activeDialogue]);

  // Update body dataset for state clarity
  useEffect(() => {
    document.body.dataset.state = 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, []);

  // Recompute platform layout on viewport resize or preference change
  useEffect(() => {
    const updateLayout = () => {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setPlatformLayout(detectPlatformLayout(window.innerWidth, hasTouch, platformPref));
    };
    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, [platformPref]);

  // Rebuild 3D player character mesh cleanly whenever characterConfig changes
  const rebuildPlayerRig = useCallback((cfg: Character3DConfig) => {
    const scene = sceneRef.current;
    const textures = texturesRef.current;
    if (!scene || !textures) return;

    if (playerRigRef.current) {
      scene.remove(playerRigRef.current.root);
      playerRigRef.current.dispose();
    }

    const rig = buildCharacter3D(cfg, textures.contactShadowMap, !isSoftwareGlRef.current);
    const ps = playerStateRef.current;
    rig.root.position.set(ps.x, ps.y, ps.z);
    rig.root.rotation.y = ps.facingYaw;
    scene.add(rig.root);
    playerRigRef.current = rig;
  }, []);

  useEffect(() => {
    rebuildPlayerRig(characterConfig);
  }, [characterConfig, rebuildPlayerRig]);

  // Apply Time-of-Day dynamically
  useEffect(() => {
    worldRef.current?.applyTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  // Apply Graphics Quality dynamically
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    if (isSoftwareGlRef.current) {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
    } else {
      const targetDpr =
        quality === 'low'
          ? 1
          : quality === 'medium'
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(targetDpr);
      renderer.shadowMap.enabled = quality !== 'low';
    }
    worldRef.current?.setQualityLevel(quality);
  }, [quality]);

  // Sync camera distance when cycled via button or key C
  useEffect(() => {
    cameraDistanceRef.current = CAMERA_DISTANCES[cameraDistIdx] ?? CAMERA_LIMITS.defaultDistance;
  }, [cameraDistIdx]);

  // Trigger interaction with nearest world point
  const handleTriggerInteract = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    const ps = playerStateRef.current;
    const target = findNearestInteractable(ps, world.interactables);
    if (!target) return;

    playClickSound();
    playerStateRef.current = triggerPlayerAction(
      ps,
      target.category === 'animal' ? 'react' : 'interact',
      1.1,
    );
    setActiveDialogue(target);
    setDiscoveredIds(prev => (prev.includes(target.id) ? prev : [...prev, target.id]));
  }, []);

  const handleTriggerGesture = useCallback(() => {
    playClickSound();
    playerStateRef.current = triggerPlayerAction(playerStateRef.current, 'gesture', 1.35);
  }, []);

  const handleTriggerJump = useCallback(() => {
    jumpQueuedRef.current = true;
    jumpHeldRef.current = true;
    setTimeout(() => {
      jumpHeldRef.current = false;
    }, 220);
  }, []);

  // --- MAIN THREE.JS LIFECYCLE (MOUNTED ONCE, ZERO TEARDOWN ON HUD UPDATES) ---
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader/llvmpipe/WARP) strictly from renderer string
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        'WebGL n’est pas disponible sur cet appareil. Utilisez la Carte 2D classique pour continuer.',
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 240);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.dataset.testid = 'world-3d-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Studio PBR environment reflection map (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.15, 280);

    // Procedural PBR textures & Living African Urban District
    const textures = createWorldTexturePack(renderer);
    texturesRef.current = textures;

    const world = buildAfricanUrbanWorld(scene, textures, isSoftwareGl);
    worldRef.current = world;

    // Initial player spawn & character 3D build
    playerStateRef.current = createInitialPlayerState(world.spawnPoint.x, world.spawnPoint.z);
    playerStateRef.current.facingYaw = world.spawnPoint.yaw;
    cameraYawRef.current = world.spawnPoint.yaw;

    const playerRig = buildCharacter3D(characterConfig, textures.contactShadowMap, !isSoftwareGl);
    playerRig.root.position.set(world.spawnPoint.x, 0, world.spawnPoint.z);
    playerRig.root.rotation.y = world.spawnPoint.yaw;
    scene.add(playerRig.root);
    playerRigRef.current = playerRig;

    // Initialize camera behind player with crisp spawn vista
    const initCam = computeIdealCameraTransform(playerStateRef.current, {
      yaw: cameraYawRef.current,
      pitch: cameraPitchRef.current,
      distance: cameraDistanceRef.current,
      pivotHeight: 1.52,
      shoulderOffset: 0,
      wallMargin: 0.45,
      minGroundY: 0.78,
    });
    smoothedCamPosRef.current.set(initCam.idealEye.x, initCam.idealEye.y, initCam.idealEye.z);
    smoothedLookAtRef.current.set(initCam.lookAt.x, initCam.lookAt.y, initCam.lookAt.z);
    camera.position.copy(smoothedCamPosRef.current);
    camera.lookAt(smoothedLookAtRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // WebGL context loss/restoration resilience
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Le contexte graphique 3D a été interrompu. Rechargement en cours...');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Keyboard listeners (ZQSD + WASD + Arrows + Action keys)
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        setActiveDialogue(null);
        setCreatorOpen(false);
        setSettingsOpen(false);
        return;
      }

      if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.jump)) {
        e.preventDefault();
        if (!keysHeldRef.current.has(e.code)) {
          jumpQueuedRef.current = true;
        }
        jumpHeldRef.current = true;
      } else if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.interact) && !e.repeat) {
        e.preventDefault();
        if (activeDialogueRef.current) {
          setActiveDialogue(null);
        } else {
          handleTriggerInteract();
        }
      } else if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.gesture) && !e.repeat) {
        handleTriggerGesture();
      } else if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.cameraCycle) && !e.repeat) {
        setCameraDistIdx(i => (i + 1) % CAMERA_DISTANCES.length);
      } else if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.creator) && !e.repeat) {
        setCreatorOpen(v => !v);
      } else if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.toggleHud) && !e.repeat) {
        setHudHidden(v => !v);
      }

      keysHeldRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
      if (isKeyBound(e.code, DEFAULT_KEY_BINDINGS.jump)) {
        jumpHeldRef.current = false;
      }
    };

    const clearInputs = () => {
      keysHeldRef.current.clear();
      jumpHeldRef.current = false;
      joystickRef.current = { x: 0, y: 0 };
      orbitPointerIdRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    // Pre-allocated scratch helpers (zero GC inside animation loop)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastHudSync = 0;
    let lastStepDist = 0;
    let lastZoneName = '';
    let lastNearId = '';

    // Software-WebGL fenceSync pacing per Three.js skill (never starves headless browser!)
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      elapsed += dt;

      // 1. Gather movement intent (ZQSD + WASD + Arrows + Virtual Joystick)
      const keys = keysHeldRef.current;
      let moveForward = joystickRef.current.y;
      let moveRight = joystickRef.current.x;

      if (!creatorOpenRef.current) {
        if (DEFAULT_KEY_BINDINGS.forward.some(k => keys.has(k))) moveForward += 1;
        if (DEFAULT_KEY_BINDINGS.backward.some(k => keys.has(k))) moveForward -= 1;
        if (DEFAULT_KEY_BINDINGS.right.some(k => keys.has(k))) moveRight += 1;
        if (DEFAULT_KEY_BINDINGS.left.some(k => keys.has(k))) moveRight -= 1;
      } else {
        moveForward = 0;
        moveRight = 0;
      }

      const sprintHeld =
        sprintToggleRef.current || DEFAULT_KEY_BINDINGS.sprint.some(k => keys.has(k));

      const nextState = stepPlayerPhysics(
        playerStateRef.current,
        {
          moveForward,
          moveRight,
          sprint: sprintHeld,
          jumpPressed: jumpQueuedRef.current,
          jumpHeld: jumpHeldRef.current,
        },
        cameraYawRef.current,
        world.colliders,
        world.bounds,
        dt,
      );
      jumpQueuedRef.current = false;
      playerStateRef.current = nextState;

      // Crisp footstep sound synced to stride distance
      if (nextState.grounded && nextState.walkDistance - lastStepDist > 1.75) {
        lastStepDist = nextState.walkDistance;
        playStepSound();
      }

      // 2. Sync 3D player character rig & animations
      const activeRig = playerRigRef.current;
      if (activeRig) {
        activeRig.root.position.set(nextState.x, nextState.y, nextState.z);
        activeRig.root.rotation.y = nextState.facingYaw;
        // Ground contact shadow stays flush on y = 0.018 even during jump
        activeRig.contactShadow.position.y = 0.018 - nextState.y;
        const shadowScale = Math.max(0.55, 1 - nextState.y * 0.25);
        activeRig.contactShadow.scale.setScalar(shadowScale);

        animateCharacterRig(
          activeRig,
          creatorOpenRef.current ? 'idle' : nextState.animState,
          elapsed,
          nextState.walkDistance,
          nextState.speed,
          nextState.vy,
          dt,
        );
      }

      // 3. Third-Person Camera Rig (or Studio Portrait Orbit when 3D Creator is open!)
      if (creatorOpenRef.current) {
        // Front 3/4 studio portrait framing:
        // Character faces F = (sin(facingYaw), cos(facingYaw)).
        // Camera stands in FRONT of character looking back along -F.
        // Camera screen-RIGHT is (-F) x Up = (cos(angle), 0, -sin(angle)).
        // Shifting both eye & lookAt toward screen-RIGHT places the character cleanly on the LEFT half on desktop!
        const isDesktopCreator = platformLayoutRef.current === 'desktop';
        const portraitAngle = nextState.facingYaw + 0.34 + Math.sin(elapsed * 0.45) * 0.16;
        const pDist = isDesktopCreator ? 3.35 : 3.65;
        const sideShift = isDesktopCreator ? 0.88 : 0;
        const fwdX = Math.sin(portraitAngle);
        const fwdZ = Math.cos(portraitAngle);
        const camRightX = Math.cos(portraitAngle);
        const camRightZ = -Math.sin(portraitAngle);

        const targetEyeX = nextState.x + fwdX * pDist + camRightX * sideShift;
        const targetEyeY = nextState.y + (isDesktopCreator ? 1.48 : 1.42);
        const targetEyeZ = nextState.z + fwdZ * pDist + camRightZ * sideShift;

        const targetLookX = nextState.x + camRightX * sideShift;
        const targetLookY = nextState.y + (isDesktopCreator ? 1.06 : 0.72);
        const targetLookZ = nextState.z + camRightZ * sideShift;

        if (creatorJustOpenedRef.current) {
          creatorJustOpenedRef.current = false;
          smoothedCamPosRef.current.set(targetEyeX, targetEyeY, targetEyeZ);
          smoothedLookAtRef.current.set(targetLookX, targetLookY, targetLookZ);
        } else {
          smoothedCamPosRef.current.x = damp(smoothedCamPosRef.current.x, targetEyeX, 10, dt);
          smoothedCamPosRef.current.y = damp(smoothedCamPosRef.current.y, targetEyeY, 10, dt);
          smoothedCamPosRef.current.z = damp(smoothedCamPosRef.current.z, targetEyeZ, 10, dt);
          smoothedLookAtRef.current.x = damp(smoothedLookAtRef.current.x, targetLookX, 12, dt);
          smoothedLookAtRef.current.y = damp(smoothedLookAtRef.current.y, targetLookY, 12, dt);
          smoothedLookAtRef.current.z = damp(smoothedLookAtRef.current.z, targetLookZ, 12, dt);
        }
      } else {
        const ideal = computeIdealCameraTransform(nextState, {
          yaw: cameraYawRef.current,
          pitch: cameraPitchRef.current,
          distance: cameraDistanceRef.current,
          pivotHeight: 1.52,
          shoulderOffset: 0,
          wallMargin: 0.45,
          minGroundY: 0.78,
        });

        const collision = resolveCameraCollision(
          ideal.pivot,
          ideal.idealEye,
          world.colliders,
          0.45,
          0.78,
        );

        const followLambda = collision.occluded ? 18 : 10.5;
        smoothedCamPosRef.current.x = damp(
          smoothedCamPosRef.current.x,
          collision.resolvedEye.x,
          followLambda,
          dt,
        );
        smoothedCamPosRef.current.y = damp(
          smoothedCamPosRef.current.y,
          collision.resolvedEye.y,
          followLambda,
          dt,
        );
        smoothedCamPosRef.current.z = damp(
          smoothedCamPosRef.current.z,
          collision.resolvedEye.z,
          followLambda,
          dt,
        );
        smoothedLookAtRef.current.x = damp(smoothedLookAtRef.current.x, ideal.lookAt.x, 14, dt);
        smoothedLookAtRef.current.y = damp(smoothedLookAtRef.current.y, ideal.lookAt.y, 14, dt);
        smoothedLookAtRef.current.z = damp(smoothedLookAtRef.current.z, ideal.lookAt.z, 14, dt);
      }

      camera.position.copy(smoothedCamPosRef.current);
      camera.lookAt(smoothedLookAtRef.current);

      // 4. Advance living city (NPCs, vendors, dogs, cats, birds)
      world.update(elapsed, dt);

      // 5. Render frame
      renderer.render(scene, camera);

      // 6. Throttled HUD updates (<= 5Hz)
      if (now - lastHudSync > 220) {
        lastHudSync = now;
        const zone = getZoneAt(nextState.x, nextState.z, world.zones);
        if (zone && zone.name !== lastZoneName) {
          lastZoneName = zone.name;
          setCurrentZone({ name: zone.name, tagline: zone.tagline });
          setDiscoveredIds(prev => (prev.includes(zone.id) ? prev : [...prev, zone.id]));
        }

        const near = findNearestInteractable(nextState, world.interactables);
        const nearId = near?.id ?? '';
        if (nearId !== lastNearId) {
          lastNearId = nearId;
          setNearbyInteractable(near);
        }

        setTelemetryPos({
          x: Math.round(nextState.x * 10) / 10,
          z: Math.round(nextState.z * 10) / 10,
          anim: nextState.animState,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      playerRigRef.current?.dispose();
      playerRigRef.current = null;
      world.dispose();
      worldRef.current = null;
      textures.dispose();
      texturesRef.current = null;
      envTarget.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, [handleTriggerGesture, handleTriggerInteract]);

  // --- POINTER ORBIT & WHEEL ZOOM HANDLERS ON 3D CANVAS ---
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (orbitPointerIdRef.current !== null) return;
    orbitPointerIdRef.current = e.pointerId;
    lastOrbitPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (orbitPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - lastOrbitPosRef.current.x;
    const dy = e.clientY - lastOrbitPosRef.current.y;
    lastOrbitPosRef.current = { x: e.clientX, y: e.clientY };

    const sensitivity = platformLayout === 'desktop' ? 0.0065 : 0.008;
    cameraYawRef.current -= dx * sensitivity;
    cameraPitchRef.current = clampCameraPitch(cameraPitchRef.current + dy * sensitivity);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (orbitPointerIdRef.current !== e.pointerId) return;
    orbitPointerIdRef.current = null;
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    cameraDistanceRef.current = clampCameraDistance(
      cameraDistanceRef.current + Math.sign(e.deltaY) * 0.55,
    );
  };

  const handleSaveCharacter3D = async (finalConfig: Character3DConfig) => {
    saveCharacter3DLocal(finalConfig);
    const patchedAvatar = character3DToAvatarPatch(finalConfig, userProfile.avatar);
    await onUpdateAvatar(patchedAvatar);
  };

  const cycleTimeOfDay = () => {
    playClickSound();
    const idx = TIME_PRESETS.findIndex(t => t.id === timeOfDay);
    setTimeOfDay(TIME_PRESETS[(idx + 1) % TIME_PRESETS.length].id);
  };

  const currentTimeLabel =
    TIME_PRESETS.find(t => t.id === timeOfDay)?.label ?? 'Matin Doré';

  return (
    <div
      data-testid="world-3d-shell"
      data-platform={platformLayout}
      data-pos={`${telemetryPos.x},${telemetryPos.z}`}
      data-anim={telemetryPos.anim}
      className="relative w-full h-full overflow-hidden bg-stone-950 select-none"
    >
      {/* Isolated WebGL Mount Container (sibling to React HUD so canvas never resets) */}
      <div
        ref={mountRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={handleCanvasWheel}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Graceful WebGL Fallback Notice */}
      {webglError && (
        <div
          role="alert"
          className="absolute inset-0 z-40 flex items-center justify-center bg-stone-950/95 p-6 text-center"
        >
          <div className="max-w-md space-y-4 rounded-2xl border border-amber-500/40 bg-stone-900 p-6">
            <h2 className="text-base font-bold text-amber-100">Rendu 3D indisponible</h2>
            <p className="text-sm text-stone-300">{webglError}</p>
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="px-4 py-2 rounded-xl bg-amber-500 text-stone-950 font-bold text-xs"
            >
              Basculer vers la Carte 2D
            </button>
          </div>
        </div>
      )}

      {/* TOP HUD STRIP (compact <= 15% height, solid rgba fills, zero backdrop-blur, zero pulsing dots) */}
      {!hudHidden && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:left-3 sm:right-3 z-20 flex items-start justify-between gap-1.5 sm:gap-2">
          {/* Top-Left: Active Urban Zone & Discovery Progress */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 rounded-xl border border-amber-200/20 bg-stone-950/82 px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-lg min-w-0 max-w-[52vw] sm:max-w-none">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-sm font-bold text-amber-100 truncate">
                {currentZone.name}
              </div>
              <div className="hidden sm:block text-[11px] text-stone-300 truncate">
                {currentZone.tagline} ·{' '}
                <span className="tabular-nums text-amber-300 font-semibold">
                  {Math.min(discoveredIds.length, 8)}/8 lieux
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onSwitchTo2D();
              }}
              aria-label="Revenir à la carte isométrique 2D"
              className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              2D
              <span className="hidden sm:inline"> · Carte</span>
            </button>
          </div>

          {/* Top-Right: Core 3D World Actions */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 rounded-xl border border-amber-200/20 bg-stone-950/82 p-1 sm:p-1.5 shadow-lg shrink-0">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setCreatorOpen(v => !v);
                setSettingsOpen(false);
              }}
              aria-label="Ouvrir le créateur de personnage 3D"
              className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                creatorOpen
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-400/35'
              }`}
            >
              <span className="sm:hidden">Perso 3D</span>
              <span className="hidden sm:inline">Personnage 3D</span>
            </button>

            <button
              type="button"
              onClick={cycleTimeOfDay}
              aria-label={`Changer l’heure du jour (actuel : ${currentTimeLabel})`}
              className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium whitespace-nowrap shrink-0"
            >
              {currentTimeLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setCameraDistIdx(i => (i + 1) % CAMERA_DISTANCES.length);
              }}
              aria-label="Ajuster la distance de caméra"
              className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium whitespace-nowrap shrink-0"
            >
              Caméra {CAMERA_DISTANCES[cameraDistIdx].toFixed(0)}m
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setSettingsOpen(v => !v);
                setCreatorOpen(false);
              }}
              aria-expanded={settingsOpen}
              aria-label="Paramètres graphiques et contrôles multiplateformes"
              className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 ${
                settingsOpen
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
              }`}
            >
              Réglages
            </button>
          </div>
        </div>
      )}

      {/* Compact Settings Popover (Graphics Quality + Time of Day + Multiplatform Layout Switcher) */}
      {settingsOpen && !hudHidden && (
        <div
          role="dialog"
          aria-label="Réglages 3D et multiplateforme"
          className="absolute top-16 right-3 z-30 w-72 rounded-2xl border border-amber-200/25 bg-stone-950/95 p-4 text-stone-100 shadow-2xl space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-amber-100">Réglages Monde 3D</h3>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="Fermer les réglages"
              className="text-xs text-stone-400 hover:text-white"
            >
              Fermer
            </button>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-400 mb-1.5">
              Configuration des contrôles
            </span>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'mobile', label: 'Mobile' },
                  { id: 'tablet', label: 'Tablette' },
                  { id: 'desktop', label: 'PC' },
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setPlatformPref(opt.id);
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-semibold ${
                    platformPref === opt.id
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-400 mb-1.5">
              Qualité graphique (LOD & ombres)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'low', label: 'Basse' },
                  { id: 'medium', label: 'Moyenne' },
                  { id: 'high', label: 'Élevée' },
                ] as const
              ).map(q => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setQuality(q.id);
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-semibold ${
                    quality === q.id
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-400 mb-1.5">
              Lumière & Ciel
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_PRESETS.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setTimeOfDay(t.id);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-medium ${
                    timeOfDay === t.id
                      ? 'bg-amber-500/25 border border-amber-400 text-amber-100'
                      : 'bg-stone-900 border border-stone-800 text-stone-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-stone-800">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setCameraDistIdx(i => (i + 1) % CAMERA_DISTANCES.length);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-xs text-stone-200"
            >
              Recul caméra ({CAMERA_DISTANCES[cameraDistIdx]}m)
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setHudHidden(true);
                setSettingsOpen(false);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-xs text-stone-300"
            >
              Masquer HUD
            </button>
          </div>
        </div>
      )}

      {/* Restore HUD pill when hidden */}
      {hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          className="absolute top-3 right-3 z-30 px-3 py-1.5 rounded-lg bg-stone-950/85 border border-amber-200/30 text-amber-100 text-xs font-semibold"
        >
          Afficher HUD [H]
        </button>
      )}

      {/* Context Interaction Prompt (lower-center, unobstructed) */}
      {nearbyInteractable && !activeDialogue && !creatorOpen && !hudHidden && (
        <div className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={handleTriggerInteract}
            className="px-4 py-2 rounded-xl border border-amber-300/60 bg-stone-950/90 hover:bg-stone-900 text-amber-100 text-xs font-semibold shadow-xl flex items-center gap-2 whitespace-nowrap"
          >
            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-stone-950 font-bold text-[11px]">
              E
            </span>
            <span>{nearbyInteractable.actionLabel}</span>
            <span className="text-stone-400 hidden sm:inline">· {nearbyInteractable.title}</span>
          </button>
        </div>
      )}

      {/* World Interaction Dialogue / Discovery Card */}
      {activeDialogue && (
        <div
          role="dialog"
          aria-label={activeDialogue.title}
          className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,460px)] rounded-2xl border border-amber-300/40 bg-stone-950/95 p-4 text-stone-100 shadow-2xl space-y-2.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-amber-100">{activeDialogue.title}</h3>
              <p className="text-[11px] text-amber-400/90">{activeDialogue.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveDialogue(null)}
              aria-label="Fermer le dialogue"
              className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs text-stone-200"
            >
              Fermer
            </button>
          </div>
          <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
            {activeDialogue.dialogue}
          </p>
          <div className="flex items-center justify-end gap-2 pt-1">
            {activeDialogue.opensCreator && (
              <button
                type="button"
                onClick={() => {
                  playFanfareSound();
                  setActiveDialogue(null);
                  setCreatorOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold"
              >
                Ouvrir le Créateur 3D
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setActiveDialogue(null);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold"
            >
              Continuer l’exploration
            </button>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Touch Controls */}
      {!creatorOpen && !hudHidden && (
        <TouchControlsOverlay
          layout={platformLayout}
          sprintActive={sprintToggled}
          canInteract={Boolean(nearbyInteractable)}
          interactLabel={nearbyInteractable?.title}
          onJoystickChange={(x, y) => {
            joystickRef.current = { x, y };
          }}
          onToggleSprint={() => setSprintToggled(v => !v)}
          onJump={handleTriggerJump}
          onInteract={handleTriggerInteract}
          onGesture={handleTriggerGesture}
        />
      )}

      {/* Desktop Subtle Single-Line Controls Hint (bottom-center, unobstructed) */}
      {platformLayout === 'desktop' && !creatorOpen && !hudHidden && !activeDialogue && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 rounded-lg bg-stone-950/78 border border-amber-200/15 px-3.5 py-1.5 text-[11px] text-stone-200 whitespace-nowrap">
          ZQSD / WASD Déplacer · Glisser Souris Caméra · Espace Sauter · Maj Courir · E Interagir · G Geste · K Personnage
        </div>
      )}

      {/* Real-Time 3D Character Creator Drawer */}
      {creatorOpen && (
        <CharacterCreator3DModal
          config={characterConfig}
          onChange={setCharacterConfig}
          onSave={handleSaveCharacter3D}
          onClose={() => setCreatorOpen(false)}
        />
      )}
    </div>
  );
};
