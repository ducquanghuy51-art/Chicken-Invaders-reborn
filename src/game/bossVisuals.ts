import { renderBossModel } from './shipModel';
import type { EnemyEntity } from './types';

/** Draw the boss at the same world position and scale as its collision body. */
export function drawBossVisuals(ctx: CanvasRenderingContext2D, enemy: EnemyEntity, time: number): boolean {
  if (enemy.kind !== 'BOSS_DREADNOUGHT' && enemy.kind !== 'BOSS_EMPEROR') return false;
  const emperor = enemy.kind === 'BOSS_EMPEROR';
  const ratio = Math.max(0, enemy.hp / Math.max(1, enemy.maxHp));
  const enraged = ratio <= 0.5;
  const wings = [(enemy.leftWingHp ?? 0) > 0, (enemy.rightWingHp ?? 0) > 0];
  const model = renderBossModel(enemy.kind, time + enemy.animPhase * 0.01, wings[0], wings[1], enraged);
  if (!model) return false;
  const r = enemy.radius;
  const color = emperor ? (enraged ? '#ffd36b' : '#42edac') : (enraged ? '#ff9a36' : '#ff4938');
  ctx.save();
  ctx.translate(0, Math.cos(time * (enraged ? 9 : 5) + enemy.animPhase) * 2.3);
  // Light stays behind the armor, leaving the silhouette readable.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const aura = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.65);
  aura.addColorStop(0, emperor ? 'rgba(30,220,145,.24)' : 'rgba(255,66,25,.22)');
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura; ctx.fillRect(-r * 1.7, -r * 1.7, r * 3.4, r * 3.4);
  ctx.restore();
  if (emperor) {
    ctx.save();
    ctx.rotate(time * (enraged ? 0.8 : 0.35));
    ctx.strokeStyle = 'rgba(255, 204, 103, .62)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = i * Math.PI / 3;
      const x = Math.cos(a) * r * 1.3, y = Math.sin(a) * r * 1.3;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([3, 8]); ctx.lineDashOffset = -time * 8;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.43, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else {
    ctx.save(); ctx.strokeStyle = 'rgba(255, 100, 45, .48)'; ctx.lineWidth = 2;
    ctx.setLineDash([10, 7]); ctx.lineDashOffset = -time * (enraged ? 55 : 22);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.13, r * 1.15, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  // The offscreen camera spans 120 units. Thirty model units equal one body radius.
  const size = r * 4;
  ctx.drawImage(model, -size / 2, -size / 2, size, size);
  if (enemy.hitFlash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25;
    ctx.drawImage(model, -size / 2, -size / 2, size, size); ctx.restore();
  }
  if (enemy.slowTimer > 0) {
    ctx.save(); ctx.strokeStyle = 'rgba(100,220,255,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 1.25, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  // Wing integrity indicators remain aligned with their damageable sections.
  for (let i = 0; i < 2; i++) {
    const hp = i === 0 ? enemy.leftWingHp : enemy.rightWingHp;
    const max = Math.round(enemy.maxHp * 0.28);
    if (!hp || hp >= max) continue;
    const x = (i === 0 ? -1 : 1) * (r + 17);
    ctx.fillStyle = '#111b29'; ctx.fillRect(x - 15, r * 0.72, 30, 3);
    ctx.fillStyle = color; ctx.fillRect(x - 15, r * 0.72, 30 * Math.min(1, hp / max), 3);
  }
  const width = r * 2.6, barY = -r * 1.65 - 14;
  ctx.fillStyle = '#101927'; ctx.fillRect(-width / 2, barY, width, 8);
  ctx.strokeStyle = enraged ? '#ffc85d' : '#637387'; ctx.lineWidth = 1;
  ctx.strokeRect(-width / 2, barY, width, 8);
  ctx.fillStyle = color; ctx.fillRect(-width / 2 + 1, barY + 1, (width - 2) * ratio, 6);
  ctx.fillStyle = '#e8f3ff'; ctx.fillRect(-0.5, barY, 1, 8);
  ctx.restore();
  return true;
}
