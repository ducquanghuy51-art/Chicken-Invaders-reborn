import type { Projectile } from './types';

type ShotKind = 'EGG' | 'LASER_EGG' | 'BOSS_LANCE' | 'CRYO_GLOBE' | 'FEATHER_MISSILE';
export type ImpactKind = 'feather' | 'armor' | 'egg' | 'shield' | 'energy';
export type CombatImpact = {
  x: number; y: number; angle: number; kind: ImpactKind; color: string;
  age: number; life: number; seed: number;
};

const TAU = Math.PI * 2;
const shotSprites = new Map<string, HTMLCanvasElement>();
const wakes = new Map<string, HTMLCanvasElement>();

function polygon(ctx: CanvasRenderingContext2D, points: number[][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}
function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}
function radial(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stops: [number, string][]) {
  const g = ctx.createRadialGradient(x - r * .32, y - r * .42, r * .05, x, y, r);
  stops.forEach(([p, c]) => g.addColorStop(p, c)); return g;
}

// Paint detailed projectile materials once; animation only transforms these sprites.
function shotSprite(kind: ShotKind, hot: boolean): HTMLCanvasElement | undefined {
  const key = kind + (hot ? ':hot' : '');
  const cached = shotSprites.get(key); if (cached) return cached;
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d'); if (!ctx) return undefined;
  ctx.translate(96, 96); ctx.scale(5, 5); ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (kind === 'EGG') {
    // A porcelain shell, warm bounce light and a narrow amber seam.
    ctx.beginPath(); ctx.moveTo(0, -10);
    ctx.bezierCurveTo(4.2, -10, 7.1, -1.8, 7.1, 3.3);
    ctx.bezierCurveTo(7.1, 10.3, -7.1, 10.3, -7.1, 3.3);
    ctx.bezierCurveTo(-7.1, -1.8, -4.2, -10, 0, -10); ctx.closePath();
    ctx.fillStyle = radial(ctx, 0, 0, 11, [[0,'#fffef1'],[.48,'#ffe9b6'],[.78,'#e9a951'],[1,'#a35b33']]);
    ctx.fill(); ctx.strokeStyle = '#b77a40'; ctx.lineWidth = .65; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(171,95,46,.55)'; ctx.lineWidth = .65;
    ctx.beginPath(); ctx.moveTo(-7, 2); ctx.quadraticCurveTo(0, 4.4, 7, 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,231,.85)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-4.4, -.8); ctx.quadraticCurveTo(-4.1, -5.4, -1.8, -6.9); ctx.stroke();
    ctx.fillStyle = 'rgba(135,77,40,.28)';
    for (let i = 0; i < 14; i++) {
      const x = Math.sin(i * 4.31) * 5.7, y = Math.cos(i * 2.63) * 6.7 + 1;
      ellipse(ctx, x, y, .24 + (i % 3) * .1, .26); ctx.fill();
    }
    ctx.restore();
  } else if (kind === 'LASER_EGG') {
    // Faceted luminous core held inside a thin metallic collar.
    polygon(ctx, [[0,15],[5.5,3],[5,-7],[0,-13],[-5,-7],[-5.5,3]]);
    ctx.fillStyle = radial(ctx, 0, 0, 15, hot
      ? [[0,'#fff5d9'],[.25,'#ffb17d'],[.64,'#ed4b37'],[1,'#743247']]
      : [[0,'#f2fff4'],[.25,'#93ffd5'],[.64,'#13bd87'],[1,'#155f68']]);
    ctx.fill(); ctx.strokeStyle = hot ? '#ffae76' : '#80f6d0'; ctx.lineWidth = .7; ctx.stroke();
    polygon(ctx, [[0,12],[2.1,1],[0,-10],[-2.1,1]]); ctx.fillStyle = hot ? '#fff1ce' : '#e5fff1'; ctx.fill();
    for (const y of [-6, 5]) {
      ctx.strokeStyle = hot ? '#743247' : '#164f59'; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(-4.4, y); ctx.lineTo(4.4, y); ctx.stroke();
      ctx.strokeStyle = hot ? '#ffc398' : '#87f9c7'; ctx.lineWidth = .55;
      ctx.beginPath(); ctx.moveTo(-3.8, y - .7); ctx.lineTo(3.8, y - .7); ctx.stroke();
    }
  } else if (kind === 'BOSS_LANCE') {
    // Long, pronged corona around a glass-hot lance core.
    polygon(ctx, [[0,18],[4.8,5],[8,-7],[3.5,-4],[0,-15],[-3.5,-4],[-8,-7],[-4.8,5]]);
    ctx.fillStyle = radial(ctx, 0, 0, 18, hot
      ? [[0,'#fff7df'],[.3,'#ffb466'],[.7,'#ee5939'],[1,'#743249']]
      : [[0,'#fffde4'],[.3,'#ffe492'],[.7,'#e4a138'],[1,'#815335']]);
    ctx.fill(); ctx.strokeStyle = hot ? '#ffad76' : '#ffe59b'; ctx.lineWidth = .7; ctx.stroke();
    polygon(ctx, [[0,15],[2.3,1],[0,-11],[-2.3,1]]); ctx.fillStyle = '#fffbe5'; ctx.fill();
    ctx.strokeStyle = hot ? '#8e3441' : '#885b2d'; ctx.lineWidth = .8;
    for (const y of [-3, 3]) { ctx.beginPath(); ctx.moveTo(-4, y); ctx.lineTo(4, y); ctx.stroke(); }
  } else if (kind === 'CRYO_GLOBE') {
    ellipse(ctx, 0, 0, 8, 8);
    ctx.fillStyle = radial(ctx, 0, 0, 9, [[0,'#f4ffff'],[.3,'#b1efff'],[.67,'#38bce7'],[1,'#27659e']]);
    ctx.fill(); ctx.strokeStyle = '#a4f2ff'; ctx.lineWidth = .7; ctx.stroke();
    ctx.strokeStyle = 'rgba(225,255,255,.88)'; ctx.lineWidth = .8;
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.stroke();
      const x = Math.cos(a) * 3.7, y = Math.sin(a) * 3.7;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a + 2.2) * 2, y + Math.sin(a + 2.2) * 2);
      ctx.lineTo(x, y); ctx.lineTo(x + Math.cos(a - 2.2) * 2, y + Math.sin(a - 2.2) * 2); ctx.stroke();
    }
  } else {
    polygon(ctx, [[0,14],[6,-1],[3,-9],[0,-13],[-3,-9],[-6,-1]]);
    ctx.fillStyle = radial(ctx, 0, 0, 14, [[0,'#fff2bd'],[.4,'#ffae64'],[.8,'#d65c48'],[1,'#843d54']]);
    ctx.fill(); ctx.strokeStyle = '#ffbd87'; ctx.lineWidth = .65; ctx.stroke();
    ctx.strokeStyle = '#fff0c6'; ctx.lineWidth = .9;
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -9); ctx.stroke();
    for (const y of [-5, 0, 5]) for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(s * (4 - Math.abs(y) * .15), y - 1); ctx.stroke();
    }
  }
  shotSprites.set(key, canvas); return canvas;
}

function wakeSprite(tint: string): HTMLCanvasElement | undefined {
  const cached = wakes.get(tint); if (cached) return cached;
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d'); if (!ctx) return undefined;
  ctx.translate(96, 132); ctx.scale(4, 4);
  const wake = ctx.createLinearGradient(0, -32, 0, 2);
  wake.addColorStop(0, 'rgba(' + tint + ',0)'); wake.addColorStop(.62, 'rgba(' + tint + ',.22)');
  wake.addColorStop(1, 'rgba(' + tint + ',.48)');
  ctx.fillStyle = wake; ctx.beginPath(); ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-5, -12, 0, -32); ctx.quadraticCurveTo(5, -12, 4, 0); ctx.fill();
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
  glow.addColorStop(0, 'rgba(' + tint + ',.28)'); glow.addColorStop(1, 'rgba(' + tint + ',0)');
  ctx.fillStyle = glow; ctx.fillRect(-15, -15, 30, 30);
  wakes.set(tint, canvas); return canvas;
}

export function drawEnemyShot(ctx: CanvasRenderingContext2D, p: Projectile, time: number) {
  const kind: ShotKind = p.kind === 'LASER_EGG' || p.kind === 'BOSS_LANCE' || p.kind === 'CRYO_GLOBE' || p.kind === 'FEATHER_MISSILE'
    ? p.kind : 'EGG';
  const hot = (kind === 'LASER_EGG' && p.element === 'PLASMA') || (kind === 'BOSS_LANCE' && p.color === '#fb6a35');
  const sprite = shotSprite(kind, hot); if (!sprite) return;
  const angle = Math.atan2(p.vy, p.vx) - Math.PI / 2;
  const scale = p.radius / 7;
  const cool = kind === 'CRYO_GLOBE', laser = kind === 'LASER_EGG';
  const tint = cool ? '80,207,255' : kind === 'BOSS_LANCE' ? (hot ? '255,92,60' : '255,200,85')
    : laser ? (hot ? '255,92,60' : '53,237,170') : '255,173,85';
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(angle); ctx.scale(scale, scale);
  // Short tapered wake makes direction readable without obscuring nearby shots.
  ctx.globalCompositeOperation = 'lighter';
  const wake = wakeSprite(tint); if (wake) ctx.drawImage(wake, -24, -33, 48, 48);
  ctx.globalCompositeOperation = 'source-over';
  if (cool) ctx.rotate(time * 2.4 + (p.phase || 0));
  ctx.drawImage(sprite, -19.2, -19.2, 38.4, 38.4);
  ctx.restore();
}

function noise(seed: number, i: number) {
  const n = Math.sin(seed * 91.7 + i * 127.1) * 43758.5453;
  return n - Math.floor(n);
}

export function drawCombatImpacts(ctx: CanvasRenderingContext2D, impacts: CombatImpact[]) {
  for (const hit of impacts) {
    const t = Math.min(1, hit.age / hit.life), fade = (1 - t) * (1 - t);
    const shield = hit.kind === 'shield', egg = hit.kind === 'egg', feather = hit.kind === 'feather';
    const color = shield ? '#8aeaff' : egg ? '#ffbf58' : feather ? '#ffe0a0' : hit.color;
    ctx.save(); ctx.translate(hit.x, hit.y);
    // A brief flash and broken expanding rim; no full-screen bloom.
    ctx.globalAlpha = fade * .85;
    ctx.globalCompositeOperation = 'lighter';
    const r = 4 + (shield ? 27 : 19) * (1 - Math.pow(1 - t, 2));
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, '#ffffff'); glow.addColorStop(.22, color); glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = color; ctx.lineWidth = shield ? 2 : 1.4;
    for (let j = 0; j < 3; j++) {
      const a = hit.angle + j * TAU / 3 + t * .45;
      ctx.beginPath(); ctx.arc(0, 0, r, a, a + .82); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    if (egg) {
      // Soft yolk splash and a few irregular droplets, kept inside the impact area.
      const s = 2 + 8 * Math.sin(t * Math.PI * .8);
      ctx.save(); ctx.rotate(hit.angle); ctx.globalAlpha = (1 - t) * .9;
      const yolk = ctx.createRadialGradient(-s * .3, -s * .4, .4, 0, 0, s * 1.4);
      yolk.addColorStop(0, '#fff2a2'); yolk.addColorStop(.4, '#ffc14d'); yolk.addColorStop(1, '#d77a24');
      ctx.fillStyle = yolk; ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = i * TAU / 12, r = s * (i % 2 ? .7 : 1.15);
        const x = Math.cos(a) * r, y = Math.sin(a) * r * .76;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5 + .3, d = s * (1.7 + noise(hit.seed, i) * 1.3);
        ellipse(ctx, Math.cos(a) * d, Math.sin(a) * d * .8, 1.8 * (1 - t), 1.25 * (1 - t)); ctx.fill();
      }
      ctx.restore();
    } else if (shield) {
      ctx.save(); ctx.globalAlpha = (1 - t) * .9; ctx.rotate(hit.angle);
      ctx.strokeStyle = '#b7f3ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-r * .5, 0, r * 1.15, Math.PI * .58, Math.PI * 1.42); ctx.stroke();
      ctx.strokeStyle = '#42c7f4'; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const a = Math.PI * (.72 + i * .28), x = -r * .5 + Math.cos(a) * r * 1.15, y = Math.sin(a) * r * 1.15;
        ctx.beginPath(); ctx.moveTo(x - 3, y - 2); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 1); ctx.stroke();
      }
      ctx.restore();
    }
    // Shell chips, soft feathers or metallic sparks each follow distinct arcs.
    const count = shield ? 6 : egg ? 9 : feather ? 7 : 8;
    for (let i = 0; i < count; i++) {
      const a = hit.angle + (noise(hit.seed, i) - .5) * TAU;
      const d = (9 + noise(hit.seed, i + 20) * (shield ? 26 : 29)) * (1 - Math.pow(1 - t, 2));
      const x = Math.cos(a) * d, y = Math.sin(a) * d + t * t * 8;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + t * (noise(hit.seed, i + 40) - .5) * 5);
      ctx.globalAlpha = Math.max(0, 1 - t) * .9;
      if (feather) {
        ctx.fillStyle = i % 2 ? '#fff1c8' : '#f2ba6d';
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, -3.8, 6, 0);
        ctx.quadraticCurveTo(0, 3.5, -6, 0); ctx.fill();
        ctx.strokeStyle = '#b47a40'; ctx.lineWidth = .65;
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(3, 0); ctx.stroke();
      } else if (egg) {
        ctx.fillStyle = i % 3 ? '#ffe8b8' : '#f9a42e';
        if (i % 3) { polygon(ctx, [[-3,-2],[2,-2.5],[3,1],[0,2]]); ctx.fill(); }
        else { ellipse(ctx, 0, 0, 3.2, 2); ctx.fill(); }
      } else {
        ctx.strokeStyle = i % 3 ? color : '#ffffff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(2, 0); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
