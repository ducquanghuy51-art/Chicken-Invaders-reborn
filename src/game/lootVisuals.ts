import { ELEMENT_META, RARITY_META } from './salvageData';
import type { ElementType, FloatingDrop, RarityType, SlotType } from './types';

const sprites = new Map<string, HTMLCanvasElement>();
const SIZE = 64;
const ranks: Record<RarityType, number> = { COMMON: 0, RARE: 1, EPIC: 2, RELIC: 3 };
type LootStyle = { kind: FloatingDrop['kind']; element?: ElementType; slot?: SlotType; rarity?: RarityType; tier?: number };

function polygon(ctx: CanvasRenderingContext2D, points: number[][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}
function hex(ctx: CanvasRenderingContext2D, radius: number, rotation = 0) {
  polygon(ctx, Array.from({ length: 6 }, (_, i) => {
    const a = rotation + i * Math.PI / 3;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  }));
}
function gradient(ctx: CanvasRenderingContext2D, x: number, y: number, x2: number, y2: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x, y, x2, y2);
  stops.forEach(([p, c]) => g.addColorStop(p, c)); return g;
}
function elementGlyph(ctx: CanvasRenderingContext2D, element: ElementType) {
  ctx.save(); ctx.strokeStyle = '#f2fbff'; ctx.fillStyle = '#f2fbff'; ctx.lineWidth = 1.35; ctx.lineCap = 'round';
  if (element === 'VOLT') {
    polygon(ctx, [[1, -5], [-3, 0], [0, 0], [-1, 5], [4, -1], [1, -1]]); ctx.fill();
  } else if (element === 'CRYO') {
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0); ctx.stroke();
    }
  } else if (element === 'PLASMA') {
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(5, 0, 2, 4); ctx.quadraticCurveTo(-5, 5, -3, 0); ctx.quadraticCurveTo(-1, -1, 0, -5); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.moveTo(0, -5); ctx.lineTo(0, 5); ctx.stroke();
  }
  ctx.restore();
}

function drawModule(ctx: CanvasRenderingContext2D, style: LootStyle, color: string, rank: number) {
  const gemColor = style.element ? ELEMENT_META[style.element].color : color;
  ctx.save(); ctx.rotate(-0.22);
  const metal = gradient(ctx, -14, -15, 13, 15, [[0, '#d5e6f3'], [.18, '#6f8498'], [.43, '#27394e'], [.68, '#101b2c'], [.87, '#8194a7'], [1, '#26354b']]);
  const trim = gradient(ctx, -10, -12, 12, 14, [[0, '#ffffff'], [.28, color], [.68, '#29384c'], [1, color]]);
  if (style.slot === 'reactorCore') {
    hex(ctx, 16, Math.PI / 6); ctx.fillStyle = metal; ctx.fill(); ctx.strokeStyle = '#0a1424'; ctx.lineWidth = 1.5; ctx.stroke();
    hex(ctx, 12, Math.PI / 6); ctx.fillStyle = '#101c30'; ctx.fill(); ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
  } else {
    const body = style.slot === 'primaryWeapon'
      ? [[-8, -17], [5, -18], [10, -11], [10, 12], [5, 17], [-6, 17], [-11, 10], [-11, -9]]
      : [[-16, -7], [-7, -15], [9, -16], [16, -6], [10, 10], [-2, 16], [-14, 10]];
    polygon(ctx, body); ctx.fillStyle = metal; ctx.fill(); ctx.strokeStyle = '#0a1424'; ctx.lineWidth = 1.7; ctx.stroke();
    polygon(ctx, body.map(([x, y]) => [x * .79, y * .79])); ctx.strokeStyle = trim; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = trim;
    if (style.slot === 'primaryWeapon') {
      ctx.fillRect(-7, -15, 13, 2); ctx.fillRect(-7, 12, 13, 2);
    } else {
      polygon(ctx, [[-13, -5], [-8, -11], [-8, 5], [-12, 8]]); ctx.fill();
      polygon(ctx, [[10, -11], [13, -5], [8, 7], [6, 8]]); ctx.fill();
    }
  }
  // Cut gemstone with a bright upper facet and a dark lower edge.
  polygon(ctx, [[0, -9], [7.5, -3], [5, 5], [0, 9], [-6.5, 3], [-7, -3]]);
  ctx.fillStyle = gradient(ctx, -6, -9, 6, 9, [[0, '#ffffff'], [.22, gemColor], [.7, gemColor], [1, '#142039']]); ctx.fill();
  polygon(ctx, [[0, -9], [0, 0], [-7, -3]]); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
  polygon(ctx, [[0, 0], [5, 5], [0, 9]]); ctx.fillStyle = 'rgba(3,13,29,.48)'; ctx.fill();
  ctx.translate(0, -1); ctx.scale(.7, .7); if (style.element) elementGlyph(ctx, style.element);
  ctx.restore();
  if (rank > 0) {
    ctx.fillStyle = color;
    for (let n = 0; n < rank; n++) {
      const x = (n - (rank - 1) / 2) * 4;
      polygon(ctx, [[x, 18], [x + 1.5, 20], [x, 22], [x - 1.5, 20]]); ctx.fill();
    }
  }
}

function drawDrumstick(ctx: CanvasRenderingContext2D) {
  ctx.save(); ctx.rotate(-0.35);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#8d683b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(3, 3); ctx.lineTo(11, 12); ctx.stroke();
  ctx.strokeStyle = '#fff0d2'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#fff0d2';
  for (const [x, y] of [[10, 13], [13, 10]]) { ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill(); }
  const meat = gradient(ctx, -11, -13, 7, 9, [[0, '#fff0ae'], [.23, '#f8bf56'], [.52, '#d77925'], [.82, '#8f3d17'], [1, '#5c2a13']]);
  ctx.beginPath(); ctx.moveTo(5, 5); ctx.bezierCurveTo(0, 10, -12, 4, -12, -5);
  ctx.bezierCurveTo(-12, -15, 0, -15, 5, -9); ctx.bezierCurveTo(10, -4, 8, 1, 5, 5); ctx.closePath();
  ctx.fillStyle = meat; ctx.fill(); ctx.strokeStyle = '#733716'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,239,177,.78)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(-8, -11, -3, -11); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#133e32'; ctx.beginPath(); ctx.arc(12, -10, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#83f5bb'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.fillStyle = '#b5ffd1'; ctx.fillRect(11, -13, 2, 6); ctx.fillRect(9, -11, 6, 2);
}

function sprite(style: LootStyle, color: string, rank: number): HTMLCanvasElement | null {
  const key = [style.kind, style.element, style.slot, style.rarity, style.tier].join(':');
  const cached = sprites.get(key); if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = SIZE * 3; canvas.height = SIZE * 3;
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  ctx.scale(3, 3); ctx.translate(SIZE / 2, SIZE / 2);
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  halo.addColorStop(0, `${color}85`); halo.addColorStop(.43, `${color}35`); halo.addColorStop(1, `${color}00`);
  ctx.fillStyle = halo; ctx.fillRect(-28, -28, 56, 56);
  if (style.kind === 'SALVAGE_PART') drawModule(ctx, style, color, rank);
  else if (style.kind === 'DRUMSTICK') drawDrumstick(ctx);
  else {
    hex(ctx, 13, Math.PI / 6); ctx.fillStyle = '#26384c'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    polygon(ctx, [[0, -10], [7, -3], [4, 7], [0, 10], [-6, 4], [-7, -3]]);
    ctx.fillStyle = gradient(ctx, -5, -9, 6, 9, [[0, '#ffffff'], [.25, color], [1, '#1c354e']]); ctx.fill();
  }
  if (sprites.size >= 96) sprites.delete(sprites.keys().next().value!);
  sprites.set(key, canvas); return canvas;
}

export function drawLootVisual(ctx: CanvasRenderingContext2D, drop: FloatingDrop, time: number) {
  const part = drop.kind === 'SALVAGE_PART' ? drop.part : undefined;
  const rank = part ? ranks[part.rarity] : 0;
  const color = part ? RARITY_META[part.rarity].color : drop.kind === 'DRUMSTICK' ? '#fbbf24' : drop.kind === 'OVERDRIVE_CELL' ? '#c084fc' : '#38bdf8';
  const art = sprite({ kind: drop.kind, element: part?.element, slot: part?.slot, rarity: part?.rarity, tier: part?.tier }, color, rank);
  if (!art) return;
  // Stable per-item phase keeps nearby drops from pulsing in unison.
  let hash = 0; for (let i = 0; i < drop.id.length; i++) hash = (hash * 31 + drop.id.charCodeAt(i)) | 0;
  const phase = time * 2.4 + (hash >>> 0) % 100 / 16;
  const fade = Math.min(1, Math.max(0, (drop.maxLife - drop.life) * 2));
  ctx.save(); ctx.translate(drop.x, drop.y); ctx.globalAlpha *= fade;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (rank >= 2) {
    const beam = ctx.createLinearGradient(0, -43, 0, 10);
    beam.addColorStop(0, `${color}00`); beam.addColorStop(.75, `${color}34`); beam.addColorStop(1, `${color}00`);
    ctx.fillStyle = beam; polygon(ctx, [[-3, -43], [3, -43], [9, 9], [-9, 9]]); ctx.fill();
  }
  ctx.strokeStyle = `${color}88`; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 5, 20 + Math.sin(phase) * 1.3, 7, 0, 0, Math.PI * 2); ctx.stroke();
  for (let n = 0; n < 2 + rank; n++) {
    const a = phase * .65 + n * Math.PI * 2 / (2 + rank);
    const x = Math.cos(a) * (20 + rank), y = Math.sin(a) * 9 + 4;
    const s = 1 + .45 * Math.sin(phase * 2 + n);
    ctx.fillStyle = color; polygon(ctx, [[x, y - s * 1.8], [x + s, y], [x, y + s * 1.8], [x - s, y]]); ctx.fill();
  }
  ctx.restore();
  ctx.save(); ctx.translate(0, Math.sin(phase) * 1.2); ctx.rotate(Math.sin(phase * .7) * .075);
  ctx.drawImage(art, -SIZE / 2, -SIZE / 2, SIZE, SIZE); ctx.restore();
  if (part) {
    const tag = `${part.slot === 'primaryWeapon' ? 'PHÁO' : part.slot === 'reactorCore' ? 'LÕI' : 'CÁNH'} · C${part.tier}`;
    ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const width = ctx.measureText(tag).width + 9;
    ctx.fillStyle = 'rgba(8,18,34,.88)'; ctx.beginPath(); ctx.roundRect(-width / 2, -27, width, 12, 4); ctx.fill();
    ctx.strokeStyle = `${color}aa`; ctx.lineWidth = .7; ctx.stroke(); ctx.fillStyle = '#eff8ff'; ctx.fillText(tag, 0, -21);
  }
  ctx.restore();
}
