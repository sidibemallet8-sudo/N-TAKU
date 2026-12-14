import React, { useRef, useState } from 'react';
import { PlatformLayout } from '../../world3d/platformInput';

interface TouchControlsOverlayProps {
  layout: PlatformLayout;
  sprintActive: boolean;
  canInteract: boolean;
  interactLabel?: string;
  onJoystickChange: (x: number, y: number) => void;
  onToggleSprint: () => void;
  onJump: () => void;
  onInteract: () => void;
  onGesture: () => void;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  layout,
  sprintActive,
  canInteract,
  interactLabel,
  onJoystickChange,
  onToggleSprint,
  onJump,
  onInteract,
  onGesture,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  if (layout === 'desktop') return null;

  const isTablet = layout === 'tablet';
  const padSize = isTablet ? 136 : 116;
  const maxRadius = isTablet ? 46 : 38;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Right (+x), Forward (-y on screen => +forward in world)
    onJoystickChange(dx / maxRadius, -dy / maxRadius);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  return (
    <div
      data-testid="touch-controls-overlay"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex items-end justify-between px-4 sm:px-7 select-none"
    >
      {/* Left Virtual Analog Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={padRef}
          role="application"
          aria-label="Joystick virtuel de déplacement"
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          style={{ width: padSize, height: padSize }}
          className="relative rounded-full border-2 border-amber-200/40 bg-stone-950/65 shadow-xl touch-none flex items-center justify-center"
        >
          {/* Directional guide cross */}
          <div className="pointer-events-none absolute inset-3 rounded-full border border-amber-100/15" />
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className="pointer-events-none w-12 h-12 rounded-full bg-amber-500 border-2 border-amber-100 shadow-lg flex items-center justify-center text-stone-950 font-bold text-xs"
          >
            ●
          </div>
        </div>
      </div>

      {/* Right Spaced Action Buttons (Mobile & Tablet optimized >= 48px touch targets) */}
      <div
        className={`pointer-events-auto grid grid-cols-2 ${
          isTablet ? 'gap-3.5' : 'gap-2.5'
        } items-end`}
      >
        <button
          type="button"
          onPointerDown={e => {
            e.stopPropagation();
            onToggleSprint();
          }}
          aria-label={sprintActive ? 'Désactiver la course' : 'Activer la course'}
          aria-pressed={sprintActive}
          className={`min-w-14 min-h-12 px-3 rounded-2xl border text-xs font-semibold whitespace-nowrap transition-colors shadow-lg ${
            sprintActive
              ? 'bg-amber-500 text-stone-950 border-amber-200'
              : 'bg-stone-950/75 text-amber-100 border-amber-200/35 active:bg-amber-600'
          }`}
        >
          Courir
        </button>

        <button
          type="button"
          onPointerDown={e => {
            e.stopPropagation();
            onGesture();
          }}
          aria-label="Faire un geste amical"
          className="min-w-14 min-h-12 px-3 rounded-2xl border border-amber-200/35 bg-stone-950/75 active:bg-amber-600 text-amber-100 text-xs font-semibold whitespace-nowrap shadow-lg"
        >
          Geste
        </button>

        <button
          type="button"
          onPointerDown={e => {
            e.stopPropagation();
            onInteract();
          }}
          disabled={!canInteract}
          aria-label={interactLabel ? `Interagir : ${interactLabel}` : 'Interagir avec le lieu proche'}
          className={`min-w-14 min-h-13 px-3.5 rounded-2xl border text-xs font-bold whitespace-nowrap shadow-lg transition-colors ${
            canInteract
              ? 'bg-emerald-500 text-stone-950 border-emerald-200'
              : 'bg-stone-950/50 text-stone-400 border-stone-700/50 opacity-65'
          }`}
        >
          Interagir
        </button>

        <button
          type="button"
          onPointerDown={e => {
            e.stopPropagation();
            onJump();
          }}
          aria-label="Sauter"
          className="min-w-16 min-h-14 px-4 rounded-2xl border-2 border-amber-200/80 bg-amber-500 active:bg-amber-400 text-stone-950 text-xs font-bold whitespace-nowrap shadow-xl"
        >
          Sauter
        </button>
      </div>
    </div>
  );
};
