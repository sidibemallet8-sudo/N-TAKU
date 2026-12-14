import React, { useEffect, useRef, useState, useCallback } from 'react';
import { District, Building, DistrictId } from '../../types/world';
import { UserProfile, PlayerPresence } from '../../types/player';
import { Point2D, worldToIso, isoToWorld, clampGridPosition, isTileWalkable } from '../../game/isometric';
import { publishPresence, removePresence, subscribeToDistrictPresence } from '../../services/presenceService';
import { auth } from '../../services/firebase';
import { playStepSound, playClickSound } from '../../utils/audio';
import { BuildingDetailModal } from './BuildingDetailModal';
import { ProfileModal } from '../profile/ProfileModal';
import { DistrictSelector } from './DistrictSelector';

interface IsometricWorldMapProps {
  district: District;
  userProfile: UserProfile;
  onChangeDistrict: (districtId: DistrictId) => void;
  onUpdatePosition: (pos: Point2D) => void;
  onOpenDressing?: () => void;
  onStartPrivateMessage?: (recipientId: string, recipientName: string) => void;
  onSwitchTo3D?: () => void;
}

export const IsometricWorldMap: React.FC<IsometricWorldMapProps> = ({
  district,
  userProfile,
  onChangeDistrict,
  onUpdatePosition,
  onOpenDressing,
  onStartPrivateMessage,
  onSwitchTo3D,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera State
  const [camera, setCamera] = useState<{ x: number; y: number; zoom: number }>({
    x: 0,
    y: 0,
    zoom: 1.1,
  });

  // Local player smooth interpolated position
  const [playerGridPos, setPlayerGridPos] = useState<Point2D>(userProfile.position || { x: 7, y: 7 });
  const [playerTargetPos, setPlayerTargetPos] = useState<Point2D>(userProfile.position || { x: 7, y: 7 });
  const [isWalking, setIsWalking] = useState(false);

  // Other players in current district
  const [nearbyPlayers, setNearbyPlayers] = useState<PlayerPresence[]>([]);

  // Modals state
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<PlayerPresence | null>(null);
  const [isDistrictSelectorOpen, setIsDistrictSelectorOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Mouse & Touch interaction state
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoveredBuildingRef = useRef<Building | null>(null);

  // Show temporary toast
  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Center camera on player
  const centerOnPlayer = useCallback(() => {
    const iso = worldToIso(playerGridPos.x, playerGridPos.y, 64, 32);
    setCamera(prev => ({
      ...prev,
      x: -iso.x,
      y: -iso.y + 40,
    }));
  }, [playerGridPos]);

  // Initial center on mount
  useEffect(() => {
    centerOnPlayer();
  }, [district.id]);

  // Real-time presence subscription
  useEffect(() => {
    if (!userProfile.userId) return;

    // Only interact with Firestore presence if authenticated
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser) {
      // In guest/demo preview mode, simulate vibrant local presence
      setNearbyPlayers([
        {
          userId: 'npc-citizen-1',
          name: 'Renji Takahashi',
          rank: 'A',
          regionId: district.id,
          districtId: district.id,
          avatar: {
            ...userProfile.avatar,
            hairStyle: 'samurai_ponytail',
            hairColor: '#0f172a',
            outfit: 'street_haori',
            outfitColor: '#1e3a8a',
            aura: 'golden_ki',
          },
          position: { x: 5, y: 5 },
          status: 'En ronde civique',
          lastPing: new Date().toISOString(),
        },
        {
          userId: 'npc-citizen-2',
          name: 'Yuki Moriyama',
          rank: 'D',
          regionId: district.id,
          districtId: district.id,
          avatar: {
            ...userProfile.avatar,
            gender: 'shojo',
            hairStyle: 'twin_tails',
            hairColor: '#ec4899',
            outfit: 'academy_uniform',
            outfitColor: '#1e1b4b',
            aura: 'none',
          },
          position: { x: 9, y: 7 },
          status: 'En exploration',
          lastPing: new Date().toISOString(),
        },
      ]);
      return;
    }

    // Publish initial presence
    publishPresence(userProfile, district.id, playerGridPos);

    // Subscribe to others in district
    const unsubscribe = subscribeToDistrictPresence(district.id, userProfile.userId, (players) => {
      setNearbyPlayers(players);
    });

    // Periodic ping every 25 seconds
    const interval = setInterval(() => {
      publishPresence(userProfile, district.id, playerGridPos);
    }, 25000);

    return () => {
      unsubscribe();
      clearInterval(interval);
      removePresence(userProfile.userId);
    };
  }, [district.id, userProfile.userId]);

  // Movement step handler
  const requestMove = useCallback((newPos: Point2D) => {
    const clamped = clampGridPosition(newPos, 0, district.gridSize.width - 1, 0, district.gridSize.height - 1);

    // Check collision with obstacles
    if (!isTileWalkable(clamped, district.obstacles)) {
      triggerToast('Zone d’obstacle ou fondation d’édifice infranchissable.');
      return;
    }

    setPlayerTargetPos(clamped);
    setIsWalking(true);
    playStepSound();

    // Check if clicked near a building
    const clickedBuilding = district.buildings.find(bld => {
      const bx = bld.gridPosition.x;
      const by = bld.gridPosition.y;
      return (
        clamped.x >= bx - 1 &&
        clamped.x <= bx + bld.size.width &&
        clamped.y >= by - 1 &&
        clamped.y <= by + bld.size.height
      );
    });

    if (clickedBuilding) {
      setTimeout(() => {
        setSelectedBuilding(clickedBuilding);
      }, 300);
    }
  }, [district, triggerToast]);

  // Smooth animation interpolation loop for player position
  useEffect(() => {
    let animId: number;
    const animate = () => {
      setPlayerGridPos(current => {
        const dx = playerTargetPos.x - current.x;
        const dy = playerTargetPos.y - current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 0.05) {
          setIsWalking(false);
          return playerTargetPos;
        }

        const speed = 0.12;
        return {
          x: current.x + (dx / dist) * Math.min(dist, speed),
          y: current.y + (dy / dist) * Math.min(dist, speed),
        };
      });

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [playerTargetPos]);

  // Sync position with backend on arrival
  useEffect(() => {
    if (!isWalking) {
      onUpdatePosition(playerGridPos);
      if (auth.currentUser) {
        publishPresence(userProfile, district.id, playerGridPos);
      }
    }
  }, [isWalking]);

  // Keyboard navigation (WASD & Arrows)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in chat or input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      let dx = 0;
      let dy = 0;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        dy = -1;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        dy = 1;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        dx = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        dx = 1;
      } else if (e.key === ' ') {
        centerOnPlayer();
        return;
      }

      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        requestMove({
          x: Math.round(playerTargetPos.x) + dx,
          y: Math.round(playerTargetPos.y) + dy,
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerTargetPos, requestMove, centerOnPlayer]);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear with dark cyber grid background
      ctx.fillStyle = '#060a12';
      ctx.fillRect(0, 0, width, height);

      // Save context for camera transformation
      ctx.save();
      ctx.translate(width / 2 + camera.x * camera.zoom, height / 2 + camera.y * camera.zoom);
      ctx.scale(camera.zoom, camera.zoom);

      const tileW = 64;
      const tileH = 32;

      // 1. Draw Ground Isometric Grid
      for (let x = 0; x < district.gridSize.width; x++) {
        for (let y = 0; y < district.gridSize.height; y++) {
          const iso = worldToIso(x, y, tileW, tileH);

          // Tile geometry
          ctx.beginPath();
          ctx.moveTo(iso.x, iso.y);
          ctx.lineTo(iso.x + tileW / 2, iso.y + tileH / 2);
          ctx.lineTo(iso.x, iso.y + tileH);
          ctx.lineTo(iso.x - tileW / 2, iso.y + tileH / 2);
          ctx.closePath();

          // Checkerboard subtle paving with cyber accent
          const isPaved = (x % 2 === 0 && y % 2 === 0) || (x % 2 !== 0 && y % 2 !== 0);
          const isRoad = x === 7 || y === 7 || x === 6 || y === 6;

          if (isRoad) {
            ctx.fillStyle = '#1e293b';
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else {
            ctx.fillStyle = isPaved ? '#0f172a' : '#0b1120';
            ctx.fill();
            ctx.strokeStyle = '#1e293b50';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      // Outer boundary glow
      const boundaryOrigin = worldToIso(0, 0, tileW, tileH);
      const boundaryRight = worldToIso(district.gridSize.width, 0, tileW, tileH);
      const boundaryBottom = worldToIso(district.gridSize.width, district.gridSize.height, tileW, tileH);
      const boundaryLeft = worldToIso(0, district.gridSize.height, tileW, tileH);

      ctx.beginPath();
      ctx.moveTo(boundaryOrigin.x, boundaryOrigin.y);
      ctx.lineTo(boundaryRight.x, boundaryRight.y);
      ctx.lineTo(boundaryBottom.x, boundaryBottom.y);
      ctx.lineTo(boundaryLeft.x, boundaryLeft.y);
      ctx.closePath();
      ctx.strokeStyle = `${district.color}60`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 2. Draw Buildings with 2D Isometric Architecture & Pagoda/Cyber Styles
      district.buildings.forEach(bld => {
        const iso = worldToIso(bld.gridPosition.x, bld.gridPosition.y, tileW, tileH);
        const bldW = bld.size.width * tileW * 0.75;
        const bldH = bld.size.height * tileH * 1.6;
        const isHovered = hoveredBuildingRef.current?.id === bld.id;

        // Shadow on the ground
        ctx.beginPath();
        ctx.ellipse(iso.x, iso.y + tileH / 2 + 10, bldW * 0.7, tileH * 0.9, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fill();

        // Isometric building base & walls
        const wallHeight = 55 + bld.floors * 12;

        // Left wall
        ctx.beginPath();
        ctx.moveTo(iso.x - bldW / 2, iso.y + tileH / 2);
        ctx.lineTo(iso.x, iso.y + tileH);
        ctx.lineTo(iso.x, iso.y + tileH - wallHeight);
        ctx.lineTo(iso.x - bldW / 2, iso.y + tileH / 2 - wallHeight);
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Right wall
        ctx.beginPath();
        ctx.moveTo(iso.x, iso.y + tileH);
        ctx.lineTo(iso.x + bldW / 2, iso.y + tileH / 2);
        ctx.lineTo(iso.x + bldW / 2, iso.y + tileH / 2 - wallHeight);
        ctx.lineTo(iso.x, iso.y + tileH - wallHeight);
        ctx.closePath();
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pagoda / Tiered Roof
        ctx.beginPath();
        ctx.moveTo(iso.x, iso.y + tileH - wallHeight - 20);
        ctx.lineTo(iso.x + bldW / 2 + 10, iso.y + tileH / 2 - wallHeight + 5);
        ctx.lineTo(iso.x, iso.y + tileH - wallHeight + 10);
        ctx.lineTo(iso.x - bldW / 2 - 10, iso.y + tileH / 2 - wallHeight + 5);
        ctx.closePath();
        ctx.fillStyle = isHovered ? bld.accentColor : `${bld.accentColor}cc`;
        ctx.fill();
        ctx.strokeStyle = isHovered ? '#ffffff' : bld.accentColor;
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.stroke();

        // Glowing Windows
        for (let f = 1; f <= bld.floors; f++) {
          const winY = iso.y + tileH - f * 14 - 10;
          ctx.fillStyle = `${bld.accentColor}80`;
          ctx.fillRect(iso.x - 14, winY, 6, 8);
          ctx.fillRect(iso.x + 8, winY, 6, 8);
        }

        // Floating holographic icon & title above roof
        const bannerY = iso.y - wallHeight - 30;

        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(bld.icon, iso.x, bannerY);

        // Building Name Capsule
        ctx.font = 'bold 11px system-ui, sans-serif';
        const textWidth = ctx.measureText(bld.name).width;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.roundRect(iso.x - textWidth / 2 - 6, bannerY + 6, textWidth + 12, 18, 5);
        ctx.fill();
        ctx.strokeStyle = isHovered ? '#38bdf8' : '#475569';
        ctx.stroke();

        ctx.fillStyle = isHovered ? '#38bdf8' : '#f8fafc';
        ctx.fillText(bld.name, iso.x, bannerY + 19);
      });

      // 3. Draw Nearby Players in Real-Time
      nearbyPlayers.forEach(p => {
        const pIso = worldToIso(p.position.x, p.position.y, tileW, tileH);

        // Player shadow
        ctx.beginPath();
        ctx.ellipse(pIso.x, pIso.y + tileH / 2, 12, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fill();

        // Manga Avatar Silhouette
        ctx.beginPath();
        ctx.arc(pIso.x, pIso.y + tileH / 2 - 20, 10, 0, Math.PI * 2);
        ctx.fillStyle = p.avatar.hairColor || '#0ea5e9';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Name and Rank Tag
        const tagText = `[${p.rank}] ${p.name}`;
        ctx.font = 'bold 10px monospace';
        const tagWidth = ctx.measureText(tagText).width;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.roundRect(pIso.x - tagWidth / 2 - 4, pIso.y - 38, tagWidth + 8, 14, 4);
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#c084fc';
        ctx.textAlign = 'center';
        ctx.fillText(tagText, pIso.x, pIso.y - 27);
      });

      // 4. Draw Current Player
      const currentIso = worldToIso(playerGridPos.x, playerGridPos.y, tileW, tileH);

      // Player Aura Glow
      const auraColor = district.color || '#38bdf8';
      ctx.beginPath();
      ctx.arc(currentIso.x, currentIso.y + tileH / 2 - 16, 22, 0, Math.PI * 2);
      ctx.fillStyle = `${auraColor}25`;
      ctx.fill();

      // Shadow
      ctx.beginPath();
      ctx.ellipse(currentIso.x, currentIso.y + tileH / 2, 14, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fill();

      // Player Body Marker (Spirited Manga Citizen)
      ctx.beginPath();
      ctx.arc(currentIso.x, currentIso.y + tileH / 2 - 20, 12, 0, Math.PI * 2);
      ctx.fillStyle = userProfile.avatar.hairColor || '#0ea5e9';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24'; // Golden aura rim
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // "VOUS" Pin Capsule
      const youText = `★ VOUS [${userProfile.rank}]`;
      ctx.font = 'bold 10px monospace';
      const youWidth = ctx.measureText(youText).width;

      ctx.fillStyle = '#0f172a';
      ctx.roundRect(currentIso.x - youWidth / 2 - 6, currentIso.y - 44, youWidth + 12, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText(youText, currentIso.x, currentIso.y - 32);

      // Target path indicator if walking
      if (isWalking) {
        const targetIso = worldToIso(playerTargetPos.x, playerTargetPos.y, tileW, tileH);
        ctx.beginPath();
        ctx.moveTo(currentIso.x, currentIso.y + tileH / 2);
        ctx.lineTo(targetIso.x, targetIso.y + tileH / 2);
        ctx.strokeStyle = '#fbbf2480';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Pulsing destination marker
        ctx.beginPath();
        ctx.arc(targetIso.x, targetIso.y + tileH / 2, 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, [district, camera, playerGridPos, playerTargetPos, nearbyPlayers, isWalking, userProfile]);

  // Handle Canvas Resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Screen to World Coordinates conversion helper
  const screenToWorld = (screenX: number, screenY: number): Point2D => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    const realCanvasX = (screenX - rect.left) * dpr;
    const realCanvasY = (screenY - rect.top) * dpr;

    // Invert camera transforms:
    // realCanvasX = width/2 + camera.x * zoom + iso.x * zoom
    // iso.x = (realCanvasX - width/2) / zoom - camera.x
    const isoX = (realCanvasX - canvas.width / 2) / camera.zoom - camera.x;
    const isoY = (realCanvasY - canvas.height / 2) / camera.zoom - camera.y;

    return isoToWorld(isoX, isoY, 64, 32);
  };

  // Mouse & Touch Pan / Click Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;

      setCamera(prev => ({
        ...prev,
        x: prev.x + dx / prev.zoom,
        y: prev.y + dy / prev.zoom,
      }));

      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    }

    // Check hovered building
    const worldPos = screenToWorld(e.clientX, e.clientY);
    const hovered = district.buildings.find(bld => {
      const bx = bld.gridPosition.x;
      const by = bld.gridPosition.y;
      return (
        worldPos.x >= bx - 0.5 &&
        worldPos.x <= bx + bld.size.width + 0.5 &&
        worldPos.y >= by - 0.5 &&
        worldPos.y <= by + bld.size.height + 0.5
      );
    });

    hoveredBuildingRef.current = hovered || null;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // If pointer barely moved, treat as click / move request
    const distMoved = Math.sqrt(
      Math.pow(e.clientX - lastMousePosRef.current.x, 2) + Math.pow(e.clientY - lastMousePosRef.current.y, 2)
    );

    isDraggingRef.current = false;

    if (distMoved < 6) {
      const targetWorld = screenToWorld(e.clientX, e.clientY);

      // Check if clicked another player
      const clickedPlayer = nearbyPlayers.find(p => {
        const dx = p.position.x - targetWorld.x;
        const dy = p.position.y - targetWorld.y;
        return Math.sqrt(dx * dx + dy * dy) < 1.2;
      });

      if (clickedPlayer) {
        playClickSound();
        setInspectedPlayer(clickedPlayer);
        return;
      }

      // Move player to tapped grid position
      requestMove({
        x: Math.round(targetWorld.x),
        y: Math.round(targetWorld.y),
      });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setCamera(prev => ({
      ...prev,
      zoom: Math.max(0.65, Math.min(1.8, prev.zoom * zoomFactor)),
    }));
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-slate-950 select-none">
      {/* HUD Top Bar: District Info & Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        {/* District badge & fast travel */}
        <div className="pointer-events-auto flex items-center gap-2 bg-slate-900/90 backdrop-blur-md p-1.5 sm:p-2 rounded-xl border border-slate-700/80 shadow-xl max-w-[220px] sm:max-w-none">
          <div
            className="w-2.5 sm:w-3.5 h-2.5 sm:h-3.5 rounded-full animate-pulse shrink-0"
            style={{ backgroundColor: district.accent }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[11px] sm:text-xs font-bold text-white font-mono tracking-wide truncate block">
                {district.name}
              </span>
              <span className="text-[9px] text-slate-400 font-mono hidden sm:inline">[{district.japaneseName}]</span>
            </div>
            <div className="text-[9px] sm:text-[10px] text-cyan-400 flex items-center gap-1.5 truncate">
              <span className="truncate">{district.badge}</span>
              <span>•</span>
              <span className="text-purple-300 font-mono shrink-0">
                👥 {nearbyPlayers.length + 1}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              playClickSound();
              setIsDistrictSelectorOpen(true);
            }}
            aria-label="Changer de quartier"
            className="ml-auto px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-white text-[10px] sm:text-xs font-semibold flex items-center gap-1 transition-colors shadow-md shrink-0"
          >
            <span>🚅</span>
            <span className="hidden xs:inline">Transit</span>
          </button>
        </div>

        {/* Camera controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/80 shadow-xl">
          <button
            onClick={() => {
              playClickSound();
              setCamera(prev => ({ ...prev, zoom: Math.min(1.8, prev.zoom * 1.15) }));
            }}
            aria-label="Zoom avant"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center justify-center transition-colors"
          >
            +
          </button>
          <button
            onClick={() => {
              playClickSound();
              setCamera(prev => ({ ...prev, zoom: Math.max(0.65, prev.zoom * 0.85) }));
            }}
            aria-label="Zoom arrière"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center justify-center transition-colors"
          >
            -
          </button>
          <button
            onClick={() => {
              playClickSound();
              centerOnPlayer();
            }}
            aria-label="Centrer sur mon avatar"
            className="px-2.5 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <span>🎯</span> Centrer
          </button>
          {onSwitchTo3D && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onSwitchTo3D();
              }}
              aria-label="Passer au prototype Monde 3D"
              className="px-2.5 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold whitespace-nowrap transition-colors"
            >
              Monde 3D
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Viewport */}
      <canvas
        ref={canvasRef}
        data-testid="world-map-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Mobile / Quick directional touch arrows pad (Bottom Left) */}
      <div className="absolute bottom-16 left-3 z-20 pointer-events-auto flex flex-col items-center bg-slate-900/85 backdrop-blur-md p-2 rounded-2xl border border-slate-700/80 shadow-2xl">
        <span className="text-[9px] uppercase tracking-wider text-slate-400 font-mono mb-1">Déplacement</span>
        <div className="grid grid-cols-3 gap-1 w-24 h-24">
          <div />
          <button
            onClick={() => requestMove({ x: Math.round(playerTargetPos.x), y: Math.round(playerTargetPos.y) - 1 })}
            aria-label="Avancer au Nord"
            className="bg-slate-800 hover:bg-cyan-700 active:bg-cyan-600 rounded-lg text-white font-bold flex items-center justify-center text-xs transition-colors shadow"
          >
            ▲
          </button>
          <div />
          <button
            onClick={() => requestMove({ x: Math.round(playerTargetPos.x) - 1, y: Math.round(playerTargetPos.y) })}
            aria-label="Aller à l'Ouest"
            className="bg-slate-800 hover:bg-cyan-700 active:bg-cyan-600 rounded-lg text-white font-bold flex items-center justify-center text-xs transition-colors shadow"
          >
            ◀
          </button>
          <button
            onClick={centerOnPlayer}
            aria-label="Recentrer la caméra"
            className="bg-cyan-950 border border-cyan-500/50 rounded-lg text-cyan-300 font-mono text-[10px] flex items-center justify-center"
          >
            ★
          </button>
          <button
            onClick={() => requestMove({ x: Math.round(playerTargetPos.x) + 1, y: Math.round(playerTargetPos.y) })}
            aria-label="Aller à l'Est"
            className="bg-slate-800 hover:bg-cyan-700 active:bg-cyan-600 rounded-lg text-white font-bold flex items-center justify-center text-xs transition-colors shadow"
          >
            ▶
          </button>
          <div />
          <button
            onClick={() => requestMove({ x: Math.round(playerTargetPos.x), y: Math.round(playerTargetPos.y) + 1 })}
            aria-label="Reculer au Sud"
            className="bg-slate-800 hover:bg-cyan-700 active:bg-cyan-600 rounded-lg text-white font-bold flex items-center justify-center text-xs transition-colors shadow"
          >
            ▼
          </button>
          <div />
        </div>
      </div>

      {/* Control hints badge (Bottom Right) */}
      <div className="hidden sm:block absolute bottom-16 right-3 z-20 pointer-events-none bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] text-slate-400 font-mono shadow-lg">
        ⌨️ WASD / Flèches : Déplacer • Clic : Marcher / Interagir • Glisser : Pan
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-slate-900 border border-amber-500/60 text-amber-300 text-xs font-semibold shadow-2xl animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      <BuildingDetailModal
        building={selectedBuilding}
        onClose={() => setSelectedBuilding(null)}
        onActionExecute={(actionId, actionLabel) => {
          if (actionId === 'act_ouvrir_dressing' && onOpenDressing) {
            setSelectedBuilding(null);
            onOpenDressing();
          } else {
            triggerToast(`Action effectuée : ${actionLabel}`);
          }
        }}
      />

      <ProfileModal
        player={inspectedPlayer}
        onClose={() => setInspectedPlayer(null)}
        onSendPrivateMessage={(id, name) => {
          setInspectedPlayer(null);
          if (onStartPrivateMessage) {
            onStartPrivateMessage(id, name);
          } else {
            triggerToast(`Ouverture du canal privé avec ${name}...`);
          }
        }}
      />

      <DistrictSelector
        currentDistrictId={district.id}
        isOpen={isDistrictSelectorOpen}
        onClose={() => setIsDistrictSelectorOpen(false)}
        onSelectDistrict={(newDistId) => {
          onChangeDistrict(newDistId);
          triggerToast(`Arrivée dans le quartier : ${newDistId}`);
        }}
      />
    </div>
  );
};
