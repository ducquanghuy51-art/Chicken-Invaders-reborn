export type TacticalPropKind = 'PLASMA_BARREL' | 'SUPPLY_BEACON';

function hex(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// Cache the detailed machined housing. Only the light and scanning arcs animate.
const housings = new Map<TacticalPropKind, HTMLCanvasElement>();
function housing(kind: TacticalPropKind): HTMLCanvasElement {
  const cached = housings.get(kind);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(3, 3); ctx.translate(48, 48);
  const hot = kind === 'PLASMA_BARREL';
  const accent = hot ? '#ff9b4b' : '#54d8f5';
  const pale = hot ? '#ffe4aa' : '#c6f9ff';
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 42);
  glow.addColorStop(0, hot ? 'rgba(255, 111, 35, .37)' : 'rgba(52, 205, 255, .32)');
  glow.addColorStop(0.5, hot ? 'rgba(255, 83, 25, .12)' : 'rgba(32, 163, 255, .12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow; ctx.fillRect(-42, -42, 84, 84);

  // Offset underside and six individually shaded armor facets.
  ctx.save(); ctx.translate(0, 2.8); hex(ctx, 22.7);
  ctx.fillStyle = '#060c16'; ctx.fill(); ctx.strokeStyle = '#34465b'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore();
  const metal = ctx.createLinearGradient(-22, -22, 22, 22);
  metal.addColorStop(0, '#8ba2b2'); metal.addColorStop(0.22, '#435568');
  metal.addColorStop(0.5, '#1e3043'); metal.addColorStop(0.8, '#101d2b'); metal.addColorStop(1, '#607589');
  hex(ctx, 22); ctx.fillStyle = metal; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 1.35; ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i, b = Math.PI / 3 * (i + 1);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20.3, Math.sin(a) * 20.3);
    ctx.lineTo(Math.cos(b) * 20.3, Math.sin(b) * 20.3);
    ctx.lineTo(Math.cos(b) * 15.8, Math.sin(b) * 15.8);
    ctx.lineTo(Math.cos(a) * 15.8, Math.sin(a) * 15.8); ctx.closePath();
    ctx.fillStyle = i < 3 ? 'rgba(5, 13, 24, .55)' : 'rgba(190, 219, 232, .21)'; ctx.fill();
    const mid = (a + b) / 2;
    ctx.fillStyle = accent;
    ctx.save(); ctx.translate(Math.cos(mid) * 18.1, Math.sin(mid) * 18.1); ctx.rotate(mid + Math.PI / 2);
    ctx.fillRect(-2.2, -0.65, 4.4, 1.3); ctx.restore();
  }
  hex(ctx, 15.8); ctx.fillStyle = '#081322'; ctx.fill(); ctx.strokeStyle = '#708398'; ctx.lineWidth = 0.8; ctx.stroke();
  const core = ctx.createRadialGradient(-4, -6, 1, 0, 0, 17);
  core.addColorStop(0, hot ? '#ffbe68' : '#7cecff');
  core.addColorStop(0.23, hot ? '#bd4b21' : '#167d9b');
  core.addColorStop(0.65, hot ? '#49201d' : '#103c55'); core.addColorStop(1, '#0b1727');
  hex(ctx, 13.8); ctx.fillStyle = core; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 0.85; ctx.stroke();
  ctx.fillStyle = pale;
  if (hot) {
    // Radiation trefoil around the reactor's luminous center.
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 3;
      ctx.beginPath(); ctx.arc(0, 0, 9, a - 0.42, a + 0.42);
      ctx.arc(0, 0, 4.1, a + 0.42, a - 0.42, true); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Supply cross set into a glass medical/energy cartridge.
    ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(3, -9); ctx.lineTo(3, -3);
    ctx.lineTo(9, -3); ctx.lineTo(9, 3); ctx.lineTo(3, 3); ctx.lineTo(3, 9);
    ctx.lineTo(-3, 9); ctx.lineTo(-3, 3); ctx.lineTo(-9, 3); ctx.lineTo(-9, -3);
    ctx.lineTo(-3, -3); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, .45)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-10, -7); ctx.lineTo(-5, -11); ctx.lineTo(1, -11); ctx.stroke();
  housings.set(kind, canvas);
  return canvas;
}

export function drawTacticalProp(
  ctx: CanvasRenderingContext2D, kind: TacticalPropKind, x: number, y: number,
  radius: number, rotation: number, hit: boolean, hpRatio: number, time: number, viewportWidth = 1080
) {
  const hot = kind === 'PLASMA_BARREL';
  const accent = hot ? '#ff9b4b' : '#54d8f5';
  ctx.save(); ctx.translate(x, y);
  ctx.save(); ctx.scale(radius / 22, radius / 22);
  ctx.save(); ctx.rotate(Math.sin(rotation * 0.7) * 0.10);
  const image = housing(kind);
  ctx.drawImage(image, -48, -48, 96, 96);
  if (hit) {
    hex(ctx, 21); ctx.fillStyle = 'rgba(255,255,255,.58)'; ctx.fill();
  }
  ctx.restore();
  // Interrupted orbit communicates live energy without rotating the symbol.
  ctx.save(); ctx.rotate((hot ? 1 : -1) * time * 0.65);
  ctx.strokeStyle = accent; ctx.globalAlpha = 0.42 + Math.sin(time * 3) * 0.13;
  ctx.lineWidth = 1.15;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.arc(0, 0, 26, a, a + 0.52); ctx.stroke();
  }
  ctx.restore(); ctx.restore();
  const label = hot ? 'THÙNG NHIỆT HẠCH' : 'TRẠM TIẾP TẾ';
  ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const labelW = ctx.measureText(label).width + 12;
  const labelY = -radius - 17;
  const labelX = Math.max(labelW / 2 + 5, Math.min(viewportWidth - labelW / 2 - 5, x)) - x;
  ctx.fillStyle = 'rgba(5, 13, 26, .91)';
  ctx.beginPath(); ctx.roundRect(labelX - labelW / 2, labelY - 7, labelW, 14, 4); ctx.fill();
  ctx.fillStyle = accent; ctx.fillText(label, labelX, labelY);
  const barY = -radius - 7;
  ctx.fillStyle = '#0a1628'; ctx.fillRect(-19, barY, 38, 3);
  ctx.fillStyle = accent; ctx.fillRect(-19, barY, 38 * Math.max(0, Math.min(1, hpRatio)), 3);
  ctx.restore();
}
