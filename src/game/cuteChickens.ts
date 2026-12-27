import type { EnemyEntity, EnemyKind } from './types';

type ChickKind = Exclude<EnemyKind, 'BOSS_DREADNOUGHT' | 'BOSS_EMPEROR'>;
type Palette = { light: string; mid: string; shade: string; rim: string; wing: string; accent: string };
const palettes: Record<ChickKind, Palette> = {
  CHICK_SCOUT: { light: '#fffef2', mid: '#fff1cc', shade: '#dda967', rim: '#926139', wing: '#f7d993', accent: '#f28c79' },
  ARMORED_HEN: { light: '#f5fbff', mid: '#c7d9e7', shade: '#7992ac', rim: '#455d78', wing: '#abc2d6', accent: '#e9b65c' },
  ROOSTER_JET: { light: '#fff5df', mid: '#ffc989', shade: '#e87f4a', rim: '#a64d38', wing: '#ffaf67', accent: '#f36e63' },
  CRYO_LAYER: { light: '#f4fdff', mid: '#c2edff', shade: '#70b9e0', rim: '#427fa9', wing: '#a2ddfa', accent: '#75cafa' },
  LASER_COCKATRICE: { light: '#f2ffed', mid: '#c4efcd', shade: '#73be9b', rim: '#44856c', wing: '#a3dfb9', accent: '#50d3ad' },
};
const bodies = new Map<string, HTMLCanvasElement>();
const wings = new Map<ChickKind, HTMLCanvasElement>();
const TAU = Math.PI * 2;
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, width = .045) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function gloss(c: CanvasRenderingContext2D, x: number, y: number, r: number, light: string, mid: string, shade: string) {
  const g = c.createRadialGradient(x - r * .32, y - r * .42, r * .04, x, y, r);
  g.addColorStop(0, light); g.addColorStop(.57, mid); g.addColorStop(1, shade); return g;
}
function path(c: CanvasRenderingContext2D, points: number[][]) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
}
function createBody(kind: ChickKind, hit: boolean): HTMLCanvasElement | null {
  const key = `${kind}:${hit}`; const cached = bodies.get(key); if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d'); if (!c) return null;
  c.translate(128, 128); c.scale(78, 78); c.lineJoin = 'round'; c.lineCap = 'round';
  const p = palettes[kind];
  // Soft rounded jet pods sit behind the orange pilot.
  if (kind === 'ROOSTER_JET') for (const s of [-1, 1]) {
    c.save(); c.translate(s * .82, .12); c.rotate(s * .13);
    const flame = c.createLinearGradient(0, .25, 0, .9); flame.addColorStop(0, '#fff5a3'); flame.addColorStop(.45, '#ff994e'); flame.addColorStop(1, '#ff624000');
    c.fillStyle = flame; c.beginPath(); c.moveTo(-.16, .3); c.quadraticCurveTo(-.12, .65, 0, .94); c.quadraticCurveTo(.17, .65, .16, .3); c.fill();
    c.fillStyle = gloss(c, 0, 0, .48, '#fff3da', '#df7658', '#a14936'); c.strokeStyle = '#813f35'; c.lineWidth = .045;
    c.beginPath(); c.roundRect(-.19, -.38, .38, .78, .16); c.fill(); c.stroke();
    c.fillStyle = '#ffe0a0'; c.fillRect(-.18, .02, .36, .08); c.restore();
  }
  // Pear-shaped body with a soft cream belly and a lit upper rim.
  c.beginPath(); c.moveTo(0, -.98); c.bezierCurveTo(.62, -.99, .99, -.5, 1, .05);
  c.bezierCurveTo(1.04, .72, .61, 1.01, 0, 1.02); c.bezierCurveTo(-.61, 1.01, -1.04, .72, -1, .05);
  c.bezierCurveTo(-.99, -.5, -.62, -.99, 0, -.98); c.closePath();
  c.fillStyle = hit ? '#fff9e8' : gloss(c, 0, 0, 1.35, p.light, p.mid, p.shade); c.fill();
  c.strokeStyle = p.rim; c.lineWidth = .05; c.stroke();
  c.save(); c.globalAlpha = .76;
  c.beginPath(); c.ellipse(0, .49, .59, .4, 0, 0, TAU);
  c.fillStyle = gloss(c, 0, .43, .67, '#fff9e9', '#ffe9be', p.shade); c.fill(); c.restore();
  // Cool reflected light on the lower silhouette separates the bird from space.
  c.strokeStyle = 'rgba(255,238,194,.65)'; c.lineWidth = .04;
  c.beginPath(); c.ellipse(0, .05, .94, .93, 0, .18, 1.14); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = .055; c.beginPath(); c.arc(-.05, -.02, .86, Math.PI * 1.12, Math.PI * 1.49); c.stroke();
  if (kind === 'ARMORED_HEN') {
    // Rounded helmet and gold badge.
    c.beginPath(); c.moveTo(-.81, -.52); c.quadraticCurveTo(-.8, -1.26, 0, -1.27); c.quadraticCurveTo(.8, -1.26, .81, -.52); c.quadraticCurveTo(0, -.72, -.81, -.52); c.closePath();
    c.fillStyle = gloss(c, 0, -.79, 1, '#e6f2ff', '#7996ad', '#3d526a'); c.fill(); c.strokeStyle = '#465b72'; c.lineWidth = .05; c.stroke();
    ellipse(c, 0, -.92, .13, .13, '#f5c46c', '#956c36', .035);
    c.fillStyle = '#7894ab'; c.strokeStyle = '#536b82'; c.lineWidth = .04;
    path(c, [[-.49,.38],[.49,.38],[.35,.76],[0,.9],[-.35,.76]]); c.fill(); c.stroke();
  } else {
    // Three glossy comb lobes, warm and slightly asymmetric.
    const comb = kind === 'CRYO_LAYER' ? ['#b8f1ff','#66c5ee','#4189bb'] : ['#ffb29b','#f47767','#c84c49'];
    for (const [x, y, rx, ry] of [[-.25,-.98,.22,.23],[.23,-1,.2,.22],[0,-1.12,.25,.32]]) {
      ellipse(c, x, y, rx, ry, '#0000');
      c.fillStyle = gloss(c, x, y, ry * 1.4, comb[0], comb[1], comb[2]); c.fill(); c.strokeStyle = comb[2]; c.lineWidth = .035; c.stroke();
    }
  }
  for (const s of [-1, 1]) {
    c.save(); c.globalAlpha = .72;
    ellipse(c, s * .65, .19, .19, .105, p.accent); c.restore();
    for (let n = 0; n < 3; n++) ellipse(c, s * (.56 + n * .075), .17 + (n % 2) * .045, .022, .022, '#fff1cd');
    // Large eyes with a dark iris, two catchlights and a soft lower rim.
    ellipse(c, s * .31, -.22, .255, .315, '#fffef5', p.rim, .045);
    c.beginPath(); c.ellipse(s * .275, -.19, hit ? .095 : .159, hit ? .13 : .224, 0, 0, TAU);
    c.fillStyle = gloss(c, s * .275, -.22, .24, '#92714f', '#49394a', '#282439'); c.fill();
    ellipse(c, s * .27, -.16, hit ? .07 : .107, hit ? .095 : .163, '#242639');
    ellipse(c, s * .24 - .025, -.31, .065, .076, '#ffffff');
    ellipse(c, s * .34, -.09, .028, .035, '#fff6df');
  }
  // A little rounded, shaded beak and two wattles.
  ellipse(c, -.075, .48, .11, .16, '#ef766a', '#b95650', .03);
  ellipse(c, .075, .48, .11, .16, '#f58973', '#b95650', .03);
  c.beginPath(); c.moveTo(-.28, .09); c.quadraticCurveTo(0, -.06, .28, .09);
  c.quadraticCurveTo(.2, .29, 0, .36); c.quadraticCurveTo(-.2, .29, -.28, .09); c.closePath();
  c.fillStyle = gloss(c, 0, .1, .42, '#fff3ad', '#f7bf54', '#cf7b36'); c.fill(); c.strokeStyle = '#b87835'; c.lineWidth = .035; c.stroke();
  c.strokeStyle = '#ad692e'; c.lineWidth = .03;
  c.beginPath(); c.moveTo(-.19, .21); c.quadraticCurveTo(0, .27, .19, .21); c.stroke();
  if (kind === 'CRYO_LAYER') for (const s of [-1, 1]) {
    ellipse(c, s * .94, -.3, .22, .28, '#9fdcf4', '#4f9ec6', .045);
    ellipse(c, s * .95, -.3, .11, .16, '#dffaff');
  }
  if (kind === 'ROOSTER_JET') {
    c.strokeStyle = '#9e5934'; c.lineWidth = .09; c.beginPath(); c.moveTo(-.75, -.55); c.lineTo(.75, -.55); c.stroke();
    for (const s of [-1, 1]) {
      ellipse(c, s * .34, -.61, .235, .18, '#edb75e', '#9e5934', .04);
      ellipse(c, s * .34, -.63, .16, .115, '#65c9dd', '#dff9ff', .025);
    }
  }
  if (kind === 'LASER_COCKATRICE') {
    c.fillStyle = 'rgba(70,205,171,.65)'; c.strokeStyle = '#3aab8c'; c.lineWidth = .045;
    c.beginPath(); c.roundRect(.05, -.54, .59, .57, .12); c.fill(); c.stroke();
    c.strokeStyle = '#d5fff0'; c.lineWidth = .025; c.beginPath(); c.arc(.34, -.25, .14, 0, TAU); c.stroke();
  }
  // Small belly feather strokes keep the silhouette soft at play size.
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .035;
  for (const x of [-.27, 0, .27]) {
    c.beginPath(); c.moveTo(x - .07, .75); c.quadraticCurveTo(x, .84, x + .07, .75); c.stroke();
  }
  bodies.set(key, canvas); return canvas;
}
function createWing(kind: ChickKind): HTMLCanvasElement | null {
  const cached = wings.get(kind); if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
  const c = canvas.getContext('2d'); if (!c) return null;
  c.translate(26, 64); c.scale(94, 94);
  const p = palettes[kind];
  c.beginPath(); c.moveTo(-.17, -.19); c.bezierCurveTo(.15, -.48, .76, -.48, .86, -.08);
  c.quadraticCurveTo(.91, .13, .64, .21); c.quadraticCurveTo(.64, .38, .37, .34);
  c.quadraticCurveTo(.1, .44, -.18, .18); c.closePath();
  c.fillStyle = gloss(c, .28, 0, .8, p.light, p.wing, p.shade); c.fill(); c.strokeStyle = p.rim; c.lineWidth = .045; c.stroke();
  // Overlapping feather lobes, each with a shaded vane and a fine lit shaft.
  for (let i = 0; i < 3; i++) {
    const x = .13 + i * .22, y = .06 - i * .065;
    c.beginPath(); c.ellipse(x, y, .27, .15, -.3, 0, TAU);
    c.fillStyle = gloss(c, x, y, .3, p.light, p.wing, p.shade); c.fill();
    c.strokeStyle = 'rgba(111,74,48,.36)'; c.lineWidth = .027; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .025;
    c.beginPath(); c.moveTo(x - .13, y + .02); c.quadraticCurveTo(x, y - .07, x + .15, y - .06); c.stroke();
  }
  wings.set(kind, canvas); return canvas;
}

export function drawCuteChicken(ctx: CanvasRenderingContext2D, enemy: EnemyEntity, time: number): boolean {
  if (enemy.isBoss || enemy.kind === 'BOSS_DREADNOUGHT' || enemy.kind === 'BOSS_EMPEROR') return false;
  const body = createBody(enemy.kind, enemy.hitFlash > 0), wing = createWing(enemy.kind);
  if (!body || !wing) return false;
  const dive = enemy.diveState === 'DIVING' || enemy.diveState === 'TELEGRAPH';
  const phase = time * (dive ? 19 : 11) + enemy.animPhase;
  const hit = enemy.hitFlash > 0;
  ctx.save(); ctx.translate(0, Math.cos(phase) * enemy.radius * .07);
  ctx.scale(enemy.radius * 1.08, enemy.radius * 1.08);
  ctx.scale(hit ? 1.13 : 1 + Math.sin(phase) * .025, hit ? .88 : 1 - Math.sin(phase) * .025);
  if (enemy.slowTimer > 0) ctx.translate(Math.sin(time * 45) * .035, 0);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1); ctx.translate(.35, .79); ctx.rotate(.16 + Math.sin(phase + s) * .18);
    ctx.strokeStyle = '#d98a42'; ctx.lineWidth = .09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, .25); ctx.lineTo(-.15, .36); ctx.moveTo(0,.25); ctx.lineTo(.15,.36); ctx.moveTo(0,.25); ctx.lineTo(0,.39); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.scale(s, 1); ctx.translate(.78, -.04); ctx.rotate(Math.sin(phase) * .4);
    ctx.drawImage(wing, -26 / 94, -64 / 94, 128 / 94, 128 / 94); ctx.restore();
  }
  ctx.drawImage(body, -128 / 78, -128 / 78, 256 / 78, 256 / 78);
  ctx.restore();
  if (enemy.hp < enemy.maxHp) {
    const w = enemy.radius * 1.55, y = -enemy.radius * 1.55 - 7;
    ctx.fillStyle = '#152237'; ctx.beginPath(); ctx.roundRect(-w / 2, y, w, 4, 2); ctx.fill();
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    if (ratio > 0) { ctx.fillStyle = ratio > .4 ? '#68d8a3' : '#ffb65b'; ctx.beginPath(); ctx.roundRect(-w / 2 + .5, y + .5, (w - 1) * ratio, 3, 1.5); ctx.fill(); }
  }
  return true;
}
