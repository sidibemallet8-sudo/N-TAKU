/**
 * Multiplatform control layout detection & configurable keyboard bindings.
 * Supports:
 *  - Mobile (Android / iPhone) -> left analog joystick + right touch-drag orbit + spaced action buttons
 *  - Tablet (Android / iPad) -> wider thumb-zone joystick + arc action pad + extra HUD quick controls
 *  - Desktop (Windows / macOS) -> ZQSD + WASD + Arrows + Mouse orbit + configurable action keys
 */

export type PlatformLayout = 'mobile' | 'tablet' | 'desktop';
export type PlatformPreference = 'auto' | PlatformLayout;
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface KeyBindings {
  forward: string[];
  backward: string[];
  left: string[];
  right: string[];
  sprint: string[];
  jump: string[];
  interact: string[];
  gesture: string[];
  cameraCycle: string[];
  creator: string[];
  toggleHud: string[];
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  // Supports BOTH French AZERTY (ZQSD) and QWERTY (WASD) + Arrow keys out of the box
  forward: ['KeyW', 'KeyZ', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'KeyQ', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  interact: ['KeyE'],
  gesture: ['KeyG'],
  cameraCycle: ['KeyC'],
  creator: ['KeyK'],
  toggleHud: ['KeyH'],
};

export function detectPlatformLayout(
  viewportWidth: number,
  hasTouch: boolean,
  preference: PlatformPreference = 'auto',
): PlatformLayout {
  if (preference !== 'auto') {
    return preference;
  }
  if (viewportWidth < 768) {
    return 'mobile';
  }
  if (viewportWidth <= 1180 && hasTouch) {
    return 'tablet';
  }
  return 'desktop';
}

export function getRecommendedGraphicsQuality(
  layout: PlatformLayout,
  devicePixelRatio: number,
): GraphicsQuality {
  if (layout === 'mobile') return 'low';
  if (layout === 'tablet' || devicePixelRatio > 2) return 'medium';
  return 'high';
}

export function isKeyBound(code: string, keys: string[]): boolean {
  return keys.includes(code);
}
