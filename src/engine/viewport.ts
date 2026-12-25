/**
 * Coordinate mapping helpers for True 90-degree Forced Landscape Mode on mobile browsers
 * (works even when the phone's system Rotation Lock blocks screen.orientation.lock!).
 */

export function isForcedLandscapeActive(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.forcedLandscape === '1';
}

/**
 * Convert a pointer event on a 1280x720 game canvas to exact logical canvas coordinates,
 * transparently handling clockwise 90deg CSS viewport rotation.
 */
export function mapPointerToCanvas(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  worldW: number,
  worldH: number
): { x: number; y: number } {
  if (isForcedLandscapeActive()) {
    const u = (clientY - rect.top) / Math.max(1, rect.height);
    const v = 1 - (clientX - rect.left) / Math.max(1, rect.width);
    return {
      x: Math.max(0, Math.min(worldW, u * worldW)),
      y: Math.max(0, Math.min(worldH, v * worldH)),
    };
  }
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * worldW,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * worldH,
  };
}

/**
 * Convert pointer drag delta from virtual joystick center into visual (dx, dy),
 * transparently handling clockwise 90deg CSS viewport rotation.
 */
export function mapJoystickDelta(
  clientX: number,
  clientY: number,
  originX: number,
  originY: number
): { dx: number; dy: number } {
  if (isForcedLandscapeActive()) {
    return {
      dx: clientY - originY,
      dy: -(clientX - originX),
    };
  }
  return {
    dx: clientX - originX,
    dy: clientY - originY,
  };
}
