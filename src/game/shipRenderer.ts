import { drawModularShip as drawFlatShip } from './canvasRenderer';
import { renderShipModel } from './shipModel';
import { ELEMENT_META } from './salvageData';
import type { HullChassis, ShipLoadout } from './types';

/** Draw the 3D hull at the simulation's existing coordinates. */
export function drawModularShip(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  chassis: HullChassis, loadout: ShipLoadout, shieldRatio: number,
  tractor: boolean, tractorRadius: number, overdrive: number,
  invulnerable: number, time: number, bank = 0,
) {
  const model = renderShipModel(chassis, loadout, time, bank, overdrive > 0);
  if (!model) {
    drawFlatShip(ctx, x, y, chassis, loadout, shieldRatio, tractor, tractorRadius, overdrive, invulnerable, time, bank);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (invulnerable > 0 && Math.floor(time * 20) % 2 === 0) ctx.globalAlpha *= 0.45;
  const glow = (gx: number, gy: number, radius: number, color: string) => {
    const gradient = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.16, color);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2);
  };
  if (tractor) {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 207, 255, .4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([9, 6]);
    ctx.lineDashOffset = -time * 45;
    ctx.beginPath(); ctx.arc(0, 0, tractorRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const engineColor = overdrive > 0 ? '#ffb43b' : chassis.primaryColor;
  const engines = chassis.id === 'TITAN' ? [[-10, 30], [0, 30], [10, 30]]
    : chassis.id === 'VALKYRIE' ? [[-22, 23], [22, 23]] : [[-10, 27], [10, 27]];
  for (const [ex, ey] of engines) {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(0.7, 2.2 + Math.sin(time * 22 + ex) * 0.15);
    glow(0, 0, overdrive > 0 ? 14 : 10, engineColor);
    ctx.restore();
  }
  if (overdrive > 0) glow(0, 3, 52, '#ff9c28');
  ctx.restore();
  ctx.drawImage(model, -60, -60, 120, 120);
  if (loadout.reactorCore) {
    const angle = time * 2.8;
    const dx = Math.cos(angle) * 43, dy = Math.sin(angle) * 25;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(dx, dy, 5, ELEMENT_META[loadout.reactorCore.element].color);
    ctx.restore();
  }
  if (shieldRatio > 0.02) {
    ctx.save();
    const shieldColor = chassis.id === 'TITAN' ? '62, 230, 169' : chassis.id === 'VALKYRIE' ? '255, 185, 75' : '87, 207, 255';
    ctx.strokeStyle = `rgba(${shieldColor}, ${0.18 + shieldRatio * 0.32})`;
    ctx.lineWidth = 1.3;
    const shieldWidth = chassis.id === 'TITAN' ? 47 : 40;
    ctx.beginPath(); ctx.ellipse(0, -1, shieldWidth, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([4, 9]);
    ctx.lineDashOffset = -time * 12;
    ctx.beginPath(); ctx.ellipse(0, -1, shieldWidth + 3, 48, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
