export interface PlayfieldRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Keep the ship slightly above a finger while preserving the canvas coordinate system.
export function mapPointerToPlayfield(
  clientX: number,
  clientY: number,
  rect: PlayfieldRect,
  width: number,
  height: number,
  touch = false,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0 || width < 72 || height < 116) return null;
  const x = ((clientX - rect.left) / rect.width) * width;
  const y = ((clientY - rect.top) / rect.height) * height - (touch ? 42 : 0);
  return {
    x: Math.max(36, Math.min(width - 36, x)),
    y: Math.max(80, Math.min(height - 36, y)),
  };
}

// Match the physical display while limiting the cost of high-density screens.
export function getRenderScale(cssWidth: number, pixelRatio: number, logicalWidth: number): number {
  if (![cssWidth, pixelRatio, logicalWidth].every(Number.isFinite) ||
      cssWidth <= 0 || pixelRatio <= 0 || logicalWidth <= 0) return 1;
  return Math.min(2, Math.max(1, Math.ceil((cssWidth * pixelRatio / logicalWidth) * 4) / 4));
}
