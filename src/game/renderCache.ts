import { ENEMY_PROFILES, type EnemyProfile } from './salvageData';
import type { EnemyKind } from './types';

// Bounded cache for pre-rendered radial glow sprites (eliminates per-frame createRadialGradient allocations)
const MAX_SPRITES = 96;
const glowCache = new Map<string, HTMLCanvasElement>();

export function getGlowSprite(
  innerColor: string,
  midColor: string,
  outerColor = 'rgba(0,0,0,0)',
  midStop = 0.5
): HTMLCanvasElement {
  const key = `${innerColor}|${midColor}|${outerColor}|${midStop}`;
  const cached = glowCache.get(key);
  if (cached) return cached;

  const size = 64;
  const half = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (octx) {
    const grad = octx.createRadialGradient(half, half, 0.5, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(midStop, midColor);
    grad.addColorStop(1, outerColor);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
  }

  if (glowCache.size >= MAX_SPRITES) {
    const firstKey = glowCache.keys().next().value;
    if (firstKey !== undefined) glowCache.delete(firstKey);
  }
  glowCache.set(key, off);
  return off;
}

export function drawGlowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  innerColor: string,
  midColor: string,
  outerColor = 'rgba(0,0,0,0)',
  midStop = 0.5
): void {
  const sprite = getGlowSprite(innerColor, midColor, outerColor, midStop);
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
}

// Cached static arena background (space fill + vertical tactical grid)
let cachedBg: HTMLCanvasElement | null = null;
let cachedBgW = 0;
let cachedBgH = 0;

export function getBackgroundCanvas(w: number, h: number): HTMLCanvasElement {
  if (cachedBg && cachedBgW === w && cachedBgH === h) {
    return cachedBg;
  }
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (octx) {
    octx.fillStyle = '#090D16';
    octx.fillRect(0, 0, w, h);

    octx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
    octx.lineWidth = 1;
    octx.beginPath();
    for (let gx = 0; gx < w; gx += 90) {
      octx.moveTo(gx, 0);
      octx.lineTo(gx, h);
    }
    octx.stroke();
  }
  cachedBg = off;
  cachedBgW = w;
  cachedBgH = h;
  return off;
}

// O(1) EnemyProfile lookup cache
const enemyProfileMap = new Map<EnemyKind, EnemyProfile>(
  ENEMY_PROFILES.map((p) => [p.kind, p])
);

export function getEnemyProfile(kind: EnemyKind): EnemyProfile | undefined {
  return enemyProfileMap.get(kind);
}

// Cached Boss HP bar linear gradients
const bossGradCache = new Map<string, CanvasGradient>();

export function getBossHpGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  isEmperor: boolean,
  isEnraged: boolean
): CanvasGradient {
  const key = `${x}|${w}|${isEmperor ? 1 : 0}|${isEnraged ? 1 : 0}`;
  const cached = bossGradCache.get(key);
  if (cached) return cached;

  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (isEmperor) {
    grad.addColorStop(0, '#059669');
    grad.addColorStop(1, isEnraged ? '#FACC15' : '#34D399');
  } else {
    grad.addColorStop(0, '#DC2626');
    grad.addColorStop(1, isEnraged ? '#FACC15' : '#F97316');
  }
  if (bossGradCache.size < 8) {
    bossGradCache.set(key, grad);
  }
  return grad;
}
