import { ELEMENT_META, RARITY_META } from './salvageData';
import {
  EnemyEntity,
  FloatingDrop,
  HullChassis,
  LightningArc,
  MuzzleFlash,
  Particle,
  Projectile,
  SalvagePart,
  ShipLoadout,
  ShockwaveRing,
} from './types';

function drawHexagonPath(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnginePlume(
  ctx: CanvasRenderingContext2D,
  nozzleX: number,
  nozzleY: number,
  width: number,
  length: number,
  color: string,
  isOverdrive: boolean,
  time: number,
  phaseOffset = 0,
  bankAngle = 0
) {
  ctx.save();
  ctx.translate(nozzleX, nozzleY);
  // Subtle thrust vectoring gimballing opposite to bank direction
  ctx.rotate(-bankAngle * 0.22);

  const pulse = Math.sin(time * 52 + phaseOffset) * 3.8 + Math.cos(time * 31 + phaseOffset) * 2.2;
  const totalLen = Math.max(12, length + pulse + (isOverdrive ? 18 : 0));
  const plumeColor = isOverdrive ? '#F59E0B' : color;

  ctx.globalCompositeOperation = 'lighter';

  // 1. Wide ambient plasma bloom
  const bloomGrad = ctx.createRadialGradient(0, 4, 1, 0, totalLen * 0.45, width * 2.4);
  bloomGrad.addColorStop(0, isOverdrive ? 'rgba(251, 191, 36, 0.55)' : `${color}66`);
  bloomGrad.addColorStop(0.6, isOverdrive ? 'rgba(239, 68, 68, 0.22)' : `${color}22`);
  bloomGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bloomGrad;
  ctx.beginPath();
  ctx.ellipse(0, totalLen * 0.4, width * 1.7, totalLen * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Supersonic outer jet cone
  const outerGrad = ctx.createLinearGradient(0, 0, 0, totalLen * 1.35);
  outerGrad.addColorStop(0, '#FFFFFF');
  outerGrad.addColorStop(0.18, plumeColor);
  outerGrad.addColorStop(0.65, isOverdrive ? 'rgba(239, 68, 68, 0.75)' : `${color}88`);
  outerGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(-width * 0.92, 0);
  ctx.quadraticCurveTo(-width * 0.48, totalLen * 0.68, 0, totalLen * 1.35);
  ctx.quadraticCurveTo(width * 0.48, totalLen * 0.68, width * 0.92, 0);
  ctx.closePath();
  ctx.fill();

  // 3. Incandescent white-hot inner spear
  const coreLen = totalLen * 0.76;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-width * 0.42, 0);
  ctx.lineTo(0, coreLen);
  ctx.lineTo(width * 0.42, 0);
  ctx.closePath();
  ctx.fill();

  // 4. Mach Shock Diamonds (3 crisply spaced acoustic nodes)
  ctx.fillStyle = isOverdrive ? '#FEF08A' : '#E0F2FE';
  const diamondCount = isOverdrive ? 4 : 3;
  for (let d = 1; d <= diamondCount; d++) {
    const dy = (coreLen * d) / (diamondCount + 0.4);
    const dw = width * (0.42 - d * 0.075);
    ctx.beginPath();
    ctx.moveTo(0, dy - 2.8);
    ctx.lineTo(dw, dy);
    ctx.lineTo(0, dy + 2.8);
    ctx.lineTo(-dw, dy);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Articulated Vector Nozzle Petals (Mechanical turkey-feathers)
  ctx.globalCompositeOperation = 'source-over';
  const petalSpread = isOverdrive ? 1.4 : 0;

  // Nozzle base collar
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-width * 0.85, -4.5);
  ctx.lineTo(width * 0.85, -4.5);
  ctx.lineTo(width * 0.72 + petalSpread, 1.5);
  ctx.lineTo(-width * 0.72 - petalSpread, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Individual metallic nozzle slats
  ctx.strokeStyle = isOverdrive ? '#FBBF24' : '#94A3B8';
  ctx.lineWidth = 1;
  for (const nx of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(width * nx, -4);
    ctx.lineTo(width * nx * 1.1, 1.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWingModuleAttachment(
  ctx: CanvasRenderingContext2D,
  part: SalvagePart,
  side: -1 | 1,
  time: number,
  isOverdrive: boolean,
  chassisId: HullChassis['id']
) {
  const elemColor = ELEMENT_META[part.element].color;
  const rarityColor = RARITY_META[part.rarity].color;
  const tier = part.tier;
  const odOffset = isOverdrive ? 2.5 : 0;

  // Align attachment hardpoint with each chassis's wing geometry
  const mountX = chassisId === 'TITAN' ? 18 : chassisId === 'VALKYRIE' ? 16 : 15;
  const mountY = chassisId === 'VALKYRIE' ? -2 : 1;

  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(mountX - 15 + odOffset, mountY);

  // 1. Articulated Hydraulic Pylon Strut
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(28, 1);
  ctx.lineTo(28, 10);
  ctx.lineTo(13, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing power bus cable along the strut
  ctx.strokeStyle = elemColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(15, 0.5);
  ctx.lineTo(27, 4.5);
  ctx.moveTo(15, 3.8);
  ctx.lineTo(27, 7.8);
  ctx.stroke();

  // 2. Element-Specific Wing Weapon Pod
  if (part.element === 'PLASMA') {
    // Heavy Thermal Pod + Multi-Barrel Rotary Cannons
    const hullGrad = ctx.createLinearGradient(24, -22, 44, 18);
    hullGrad.addColorStop(0, '#475569');
    hullGrad.addColorStop(0.5, '#1E293B');
    hullGrad.addColorStop(1, '#090D16');

    // Recoil barrels
    const recoilA = Math.sin(time * 32) * 1.6;
    const recoilB = Math.cos(time * 32) * 1.6;
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.2;

    ctx.fillRect(27, -28 + recoilA, 3.5, 13);
    ctx.strokeRect(27, -28 + recoilA, 3.5, 13);
    if (tier >= 2) {
      ctx.fillRect(32, -25 + recoilB, 3.5, 12);
      ctx.strokeRect(32, -25 + recoilB, 3.5, 12);
    }
    if (tier >= 4) {
      ctx.fillRect(36.5, -21 + recoilA, 3, 10);
      ctx.strokeRect(36.5, -21 + recoilA, 3, 10);
    }

    // Armored Sponson Housing
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(25, -17);
    ctx.lineTo(36, -13);
    ctx.lineTo(44, 6);
    ctx.lineTo(40, 18);
    ctx.lineTo(29, 14);
    ctx.lineTo(25, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing thermal radiator gills
    ctx.fillStyle = elemColor;
    const gillCount = Math.min(4, tier + 1);
    for (let i = 0; i < gillCount; i++) {
      ctx.fillRect(28, -9 + i * 4.2, 6.5, 1.9);
    }
  } else if (part.element === 'VOLT') {
    // Twin Electro-Magnetic Rail Fork + Live Arc Generator
    const voltGrad = ctx.createLinearGradient(25, -20, 42, 16);
    voltGrad.addColorStop(0, '#334155');
    voltGrad.addColorStop(1, '#0F172A');

    // Dual conducting forks
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(27, -14);
    ctx.lineTo(26.5, -29);
    ctx.lineTo(29.5, -27);
    ctx.lineTo(30, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(33, -14);
    ctx.lineTo(35.5, -29);
    ctx.lineTo(32.5, -27);
    ctx.lineTo(31, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pod chassis
    ctx.fillStyle = voltGrad;
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(25, -15);
    ctx.lineTo(37, -18);
    ctx.lineTo(43, 4);
    ctx.lineTo(35, 16);
    ctx.lineTo(25, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crackling lightning arc between fork tips
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(27.5, -26);
    ctx.lineTo(31, -28 + Math.sin(time * 45) * 3);
    ctx.lineTo(34.5, -26);
    ctx.stroke();

    ctx.fillStyle = elemColor;
    ctx.beginPath();
    ctx.arc(31, -26, 3.2 + Math.sin(time * 25) * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (part.element === 'CRYO') {
    // Crystalline Sub-Zero Shard Array
    const cryoGrad = ctx.createLinearGradient(25, -24, 45, 18);
    cryoGrad.addColorStop(0, '#0284C7');
    cryoGrad.addColorStop(0.55, '#1E293B');
    cryoGrad.addColorStop(1, '#090D16');

    ctx.fillStyle = cryoGrad;
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.lineTo(36, -16);
    ctx.lineTo(46, 2);
    ctx.lineTo(37, 19);
    ctx.lineTo(25, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Translucent ice-prism spearhead protruding from front
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(31, -30);
    ctx.lineTo(35, -14);
    ctx.lineTo(31, -8);
    ctx.lineTo(27.5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner diamond core
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(32, -14);
    ctx.lineTo(36, -3);
    ctx.lineTo(32, 9);
    ctx.lineTo(28.5, -3);
    ctx.closePath();
    ctx.fill();
  } else {
    // LASER: High-Precision Prism Focuser & Floating Wing Blade
    const laserGrad = ctx.createLinearGradient(25, -26, 44, 19);
    laserGrad.addColorStop(0, '#334155');
    laserGrad.addColorStop(1, '#090D16');

    ctx.fillStyle = laserGrad;
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(26, -26);
    ctx.lineTo(34, -19);
    ctx.lineTo(45, 12);
    ctx.lineTo(38, 20);
    ctx.lineTo(26, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Focusing lens emitter needle
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(29.5, -34);
    ctx.lineTo(32.5, -18);
    ctx.lineTo(26.5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Laser sightline micro-beam
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `${elemColor}66`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(29.5, -34);
    ctx.lineTo(29.5, -52);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Tier & Rarity Wingtip Fin + Navigation Strobe
  if (tier >= 3) {
    ctx.fillStyle = rarityColor;
    ctx.beginPath();
    ctx.moveTo(41, -4);
    ctx.lineTo(49 + (tier - 2) * 1.5, 9);
    ctx.lineTo(42, 13);
    ctx.closePath();
    ctx.fill();
  }

  const strobeAlpha = 0.5 + Math.sin(time * 11) * 0.45;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = elemColor;
  ctx.globalAlpha = strobeAlpha;
  ctx.beginPath();
  ctx.arc(41, 8, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawPrimaryWeaponArray(
  ctx: CanvasRenderingContext2D,
  weapon: SalvagePart,
  time: number,
  isOverdrive: boolean
) {
  const elemColor = ELEMENT_META[weapon.element].color;
  const tier = weapon.tier;
  const recoil = Math.sin(time * (isOverdrive ? 42 : 28)) * 1.6;

  ctx.save();

  // Armored Fore-Deck Weapon Cradle
  const cradleGrad = ctx.createLinearGradient(-9, -34, 9, -20);
  cradleGrad.addColorStop(0, '#334155');
  cradleGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = cradleGrad;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-8.5, -21);
  ctx.lineTo(8.5, -21);
  ctx.lineTo(6, -33);
  ctx.lineTo(-6, -33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (weapon.element === 'PLASMA') {
    // Rotary Thermal Vulcan Barrels with glowing muzzle shrouds
    const barrelPositions =
      tier <= 2 ? [-5.5, 5.5] : tier <= 4 ? [-9.5, 0, 9.5] : [-11, -4, 4, 11];
    barrelPositions.forEach((bx, idx) => {
      const localRecoil = (idx % 2 === 0 ? recoil : -recoil) * (bx === 0 ? 0.6 : 1);
      const bLen = bx === 0 ? 47 : Math.abs(bx) > 8 ? 40 : 43;
      ctx.save();
      ctx.translate(bx, localRecoil);

      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = elemColor;
      ctx.lineWidth = 1.3;
      ctx.fillRect(-2.3, -bLen, 4.6, 16);
      ctx.strokeRect(-2.3, -bLen, 4.6, 16);

      // Glowing muzzle brake
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.4, -bLen - 2, 2.8, 3.5);
      ctx.fillStyle = elemColor;
      ctx.fillRect(-2.6, -bLen + 3, 5.2, 2);
      ctx.restore();
    });
  } else if (weapon.element === 'VOLT') {
    // Magnetic Railgun Assembly with live Tesla arcs between rails
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 6.5, recoil * 0.5);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = elemColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dir * -2, -26);
      ctx.lineTo(dir * 3, -28);
      ctx.lineTo(dir * 1.5, -46 - tier * 1.2);
      ctx.lineTo(dir * -2.2, -44 - tier * 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Floating induction core + lightning bridge between rails
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const orbY = -41 + recoil * 0.4;
    const orbGrad = ctx.createRadialGradient(0, orbY, 0.5, 0, orbY, 7 + tier);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.5, elemColor);
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(0, orbY, 7 + tier, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.5, orbY - 2);
    ctx.lineTo(0, orbY - 4 + Math.sin(time * 50) * 2.5);
    ctx.lineTo(5.5, orbY - 2);
    ctx.stroke();
    ctx.restore();
  } else if (weapon.element === 'CRYO') {
    // Crystalline Cryo-Lance + Frosted Side Splitters
    ctx.save();
    ctx.translate(0, recoil * 0.6);
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -49 - tier);
    ctx.lineTo(4.2, -35);
    ctx.lineTo(2.5, -25);
    ctx.lineTo(-2.5, -25);
    ctx.lineTo(-4.2, -35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 8, -recoil * 0.6);
      ctx.fillStyle = '#0284C7';
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(dir * 3.5, -31);
      ctx.lineTo(0, -26);
      ctx.lineTo(dir * -2, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // LASER: Converging Optical Prism Array + Focusing Ring
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * (5 + tier * 0.6), recoil * 0.4);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = elemColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dir * -2, -26);
      ctx.lineTo(dir * 3.5, -31);
      ctx.lineTo(dir * -0.5, -46);
      ctx.lineTo(dir * -2.5, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lensY = -43 + recoil * 0.3;
    ctx.strokeStyle = elemColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, lensY, 4.5 + tier * 0.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, lensY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawOrbitingCoreDrone(
  ctx: CanvasRenderingContext2D,
  corePart: SalvagePart,
  shipAccent: string,
  isOverdrive: boolean,
  time: number
) {
  const coreColor = ELEMENT_META[corePart.element].color;
  const orbitAngle = time * (isOverdrive ? 5.8 : 3.8);
  const ox = Math.cos(orbitAngle) * 48;
  const oy = Math.sin(orbitAngle) * 27;

  ctx.save();

  // Subtle harmonic energy tether from reactor core (0, 8) to autonomous drone
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const tetherGrad = ctx.createLinearGradient(0, 8, ox, oy);
  tetherGrad.addColorStop(0, `${coreColor}10`);
  tetherGrad.addColorStop(0.5, `${coreColor}44`);
  tetherGrad.addColorStop(1, `${coreColor}88`);
  ctx.strokeStyle = tetherGrad;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -time * 36;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(ox, oy);
  ctx.stroke();
  ctx.restore();

  ctx.translate(ox, oy);
  const bob = Math.sin(time * 7) * 0.16;
  ctx.rotate(bob);

  // Mini thruster plume on the wingman bit
  drawEnginePlume(ctx, 0, 8, 3.2, 11, coreColor, isOverdrive, time, 1.7, 0);

  // Wingman Funnel / Cyber-Bit Armor Wings
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 1.4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 2.5, -6);
    ctx.lineTo(dir * 9.5, 0);
    ctx.lineTo(dir * 7, 7);
    ctx.lineTo(dir * 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Central diamond fuselages
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(4.2, -1);
  ctx.lineTo(0, 6.5);
  ctx.lineTo(-4.2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing targeting eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawModularShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chassis: HullChassis,
  loadout: ShipLoadout,
  shieldRatio: number,
  isTractorActive: boolean,
  tractorRadius: number,
  overdriveTimer: number,
  invulnerableTimer: number,
  time: number,
  bankAngle = 0
) {
  ctx.save();
  ctx.translate(x, y);

  if (invulnerableTimer > 0 && Math.floor(time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // 1. Magnetic Tractor Field Ring
  if (isTractorActive) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, tractorRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -time * 50;
    ctx.stroke();

    const pulseRadius = tractorRadius * ((time * 1.35) % 1);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(22, tractorRadius - pulseRadius), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.setLineDash([]);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Overdrive Seraphim Energy Wings & Thermal Halo
  const isOverdrive = overdriveTimer > 0;
  if (isOverdrive) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = 56 + Math.sin(time * 22) * 5;
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, auraR);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
    grad.addColorStop(0.55, 'rgba(234, 88, 12, 0.22)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Hard-light Overdrive Energy Pinions (Sweep out from behind wings)
    const wingBeat = Math.sin(time * 18) * 3;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      const bladeGrad = ctx.createLinearGradient(16, 0, 56, -14);
      bladeGrad.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
      bladeGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.45)');
      bladeGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = bladeGrad;

      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(54 + wingBeat, -22);
      ctx.lineTo(48 + wingBeat, -4);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(18, 4);
      ctx.lineTo(48 + wingBeat, 6);
      ctx.lineTo(40 + wingBeat, 20);
      ctx.lineTo(16, 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 3. 3D Banking Tilt + Dynamic Specular Light Factor
  const clampedBank = Math.max(-0.32, Math.min(0.32, bankAngle));
  ctx.rotate(clampedBank * 0.36);
  ctx.scale(1 - Math.abs(clampedBank) * 0.18, 1);

  // Port vs Starboard facet brightness shifts dynamically as ship rolls!
  const leftLit = clampedBank > 0.03;
  const portHullColor = leftLit ? '#475569' : '#1E293B';
  const starboardHullColor = leftLit ? '#1E293B' : '#334155';
  const ventSpread = isOverdrive ? 2.6 : 0;

  // 4. Vector Engine Thruster Plumes
  if (chassis.id === 'TITAN') {
    drawEnginePlume(ctx, -13, 23, 7, 23, chassis.primaryColor, isOverdrive, time, 0, clampedBank);
    drawEnginePlume(ctx, 0, 25, 9, 29, chassis.primaryColor, isOverdrive, time, 1.5, clampedBank);
    drawEnginePlume(ctx, 13, 23, 7, 23, chassis.primaryColor, isOverdrive, time, 3.0, clampedBank);
  } else if (chassis.id === 'VALKYRIE') {
    drawEnginePlume(ctx, -8.5, 21, 6.8, 30, chassis.primaryColor, isOverdrive, time, 0, clampedBank);
    drawEnginePlume(ctx, 8.5, 21, 6.8, 30, chassis.primaryColor, isOverdrive, time, 2.1, clampedBank);
  } else {
    drawEnginePlume(ctx, -9.5, 21, 6.2, 23, chassis.primaryColor, isOverdrive, time, 0, clampedBank);
    drawEnginePlume(ctx, 0, 23, 7.8, 28, chassis.primaryColor, isOverdrive, time, 1.2, clampedBank);
    drawEnginePlume(ctx, 9.5, 21, 6.2, 23, chassis.primaryColor, isOverdrive, time, 2.4, clampedBank);
  }

  // 5. Modular Wing Weapon Sponsons (Slot 2 & Slot 3)
  if (loadout.leftWingModule) {
    drawWingModuleAttachment(ctx, loadout.leftWingModule, -1, time, isOverdrive, chassis.id);
  }
  if (loadout.rightWingModule) {
    drawWingModuleAttachment(ctx, loadout.rightWingModule, 1, time, isOverdrive, chassis.id);
  }

  // 6. Element-Specific Primary Weapon Array (Slot 1)
  if (loadout.primaryWeapon) {
    drawPrimaryWeaponArray(ctx, loadout.primaryWeapon, time, isOverdrive);
  }

  // 7. Bespoke Multi-Layered 3D Fuselage & Articulated Armor Plates
  if (chassis.id === 'VANGUARD') {
    // Swept Delta Under-Wing Structure
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(28 + ventSpread, 9);
    ctx.lineTo(24 + ventSpread, 21);
    ctx.lineTo(11, 17);
    ctx.lineTo(-11, 17);
    ctx.lineTo(-24 - ventSpread, 21);
    ctx.lineTo(-28 - ventSpread, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward Tactical Canards + Intake Nacelles
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.fillStyle = dir === -1 ? portHullColor : starboardHullColor;
      ctx.strokeStyle = chassis.primaryColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(8, -20);
      ctx.lineTo(20 + ventSpread * 0.6, -9);
      ctx.lineTo(18 + ventSpread * 0.6, -2);
      ctx.lineTo(9, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing psycho-frame radiator channel when Overdrive is active
      if (isOverdrive) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(10, -4, 7, 2.2);
      }

      // Main Delta Wing Armor Plate with Wingtip Winglets
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(11, -6);
      ctx.lineTo(25 + ventSpread, 7);
      ctx.lineTo(23 + ventSpread, 17);
      ctx.lineTo(12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Split-Facet 3D Central Fuselage (Port Half vs Starboard Half)
    ctx.fillStyle = portHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(-10, -16);
    ctx.lineTo(-16, 6);
    ctx.lineTo(-13, 22);
    ctx.lineTo(-5, 19);
    ctx.lineTo(0, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = starboardHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(10, -16);
    ctx.lineTo(16, 6);
    ctx.lineTo(13, 22);
    ctx.lineTo(5, 19);
    ctx.lineTo(0, 23);
    ctx.closePath();
    ctx.fill();

    // Crisp Metallic Hull Outline & Panel Seam Lines
    ctx.strokeStyle = chassis.primaryColor;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(10, -16);
    ctx.lineTo(16, 6);
    ctx.lineTo(13, 22);
    ctx.lineTo(5, 19);
    ctx.lineTo(0, 23);
    ctx.lineTo(-5, 19);
    ctx.lineTo(-13, 22);
    ctx.lineTo(-16, 6);
    ctx.lineTo(-10, -16);
    ctx.closePath();
    ctx.stroke();

    // Raised Dorsal Spine Ridge
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(2.2, -22);
    ctx.lineTo(0, -18);
    ctx.lineTo(-2.2, -22);
    ctx.closePath();
    ctx.fill();
  } else if (chassis.id === 'VALKYRIE') {
    // Aggressive Forward-Swept Raptor Scythe Wings (Su-47 / VF-19 style)
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);

      // Outer forward-swept scythe wing
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = chassis.primaryColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, -7);
      ctx.lineTo(28 + ventSpread, -25);
      ctx.lineTo(31 + ventSpread, -5);
      ctx.lineTo(22 + ventSpread * 0.5, 20);
      ctx.lineTo(9, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner golden-orange energy feather inlay
      ctx.fillStyle = isOverdrive ? '#FEF08A' : chassis.primaryColor;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(25 + ventSpread, -18);
      ctx.lineTo(26 + ventSpread, -6);
      ctx.lineTo(16, 8);
      ctx.closePath();
      ctx.fill();

      // Forward nose canard blade
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(6, -24);
      ctx.lineTo(15, -18);
      ctx.lineTo(13, -13);
      ctx.lineTo(7, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Split-Facet Needle Interceptor Fuselage
    ctx.fillStyle = portHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(-9, -14);
    ctx.lineTo(-14, 12);
    ctx.lineTo(-9, 23);
    ctx.lineTo(0, 17);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = starboardHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(9, -14);
    ctx.lineTo(14, 12);
    ctx.lineTo(9, 23);
    ctx.lineTo(0, 17);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(9, -14);
    ctx.lineTo(14, 12);
    ctx.lineTo(9, 23);
    ctx.lineTo(0, 17);
    ctx.lineTo(-9, 23);
    ctx.lineTo(-14, 12);
    ctx.lineTo(-9, -14);
    ctx.closePath();
    ctx.stroke();

    // Golden spearhead nose trim
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(3, -25);
    ctx.lineTo(0, -21);
    ctx.lineTo(-3, -25);
    ctx.closePath();
    ctx.fill();
  } else {
    // GOLIATH TITAN: Heavy Armored Dreadnought Gunship with Sliding Shoulder Pauldrons
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);

      // Heavy Shoulder Bastion Armor
      ctx.fillStyle = '#090D16';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(12, -22);
      ctx.lineTo(30 + ventSpread, -12);
      ctx.lineTo(31 + ventSpread, 17);
      ctx.lineTo(16, 24);
      ctx.lineTo(11, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Reactive Emerald Armor Blocks + Intake Grilles
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = chassis.primaryColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(15, -16);
      ctx.lineTo(26 + ventSpread, -9);
      ctx.lineTo(26 + ventSpread, 11);
      ctx.lineTo(15, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing emerald reactive core strip on shoulders
      ctx.fillStyle = isOverdrive ? '#FBBF24' : '#34D399';
      ctx.fillRect(18 + ventSpread * 0.5, -8, 4.5, 14);
      ctx.restore();
    }

    // Split-Facet Armored Dreadnought Hull
    ctx.fillStyle = portHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-20, 4);
    ctx.lineTo(-17, 24);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = starboardHullColor;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(14, -22);
    ctx.lineTo(20, 4);
    ctx.lineTo(17, 24);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = chassis.primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(14, -22);
    ctx.lineTo(20, 4);
    ctx.lineTo(17, 24);
    ctx.lineTo(-17, 24);
    ctx.lineTo(-20, 4);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.stroke();

    // Heavy Chevron Armor Ribbing
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -16);
    ctx.lineTo(0, -24);
    ctx.lineTo(11, -16);
    ctx.moveTo(-14, -7);
    ctx.lineTo(-14, 14);
    ctx.moveTo(14, -7);
    ctx.lineTo(14, 14);
    ctx.stroke();
  }

  // 8. High-Clarity Armored Glass Cockpit Canopy with Pilot HUD & Dynamic Bank Glint
  const canopyGrad = ctx.createLinearGradient(0, -24, 0, -1);
  canopyGrad.addColorStop(0, '#7DD3FC');
  canopyGrad.addColorStop(0.35, '#0284C7');
  canopyGrad.addColorStop(0.8, '#0F172A');
  canopyGrad.addColorStop(1, '#020617');

  const canopyWidth = chassis.id === 'TITAN' ? 6.2 : chassis.id === 'VALKYRIE' ? 4.6 : 5.2;
  ctx.fillStyle = canopyGrad;
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.lineTo(canopyWidth, -14);
  ctx.lineTo(canopyWidth * 0.72, -2);
  ctx.lineTo(0, 0.5);
  ctx.lineTo(-canopyWidth * 0.72, -2);
  ctx.lineTo(-canopyWidth, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal Pilot Helmet Silhouette & Holographic HUD Arc
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, -9.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isOverdrive ? '#FDE047' : '#38BDF8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -10.5, 3.6, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Canopy Frame Roll-Cage Bar
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-canopyWidth * 0.88, -11);
  ctx.lineTo(0, -13);
  ctx.lineTo(canopyWidth * 0.88, -11);
  ctx.stroke();

  // Dynamic Specular Glass Glint (shifts horizontally with bankAngle!)
  const glintShift = -clampedBank * 5;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.moveTo(-1.4 + glintShift, -22);
  ctx.lineTo(1.1 + glintShift, -22);
  ctx.lineTo(2.1 + glintShift, -13);
  ctx.lineTo(-0.6 + glintShift, -13);
  ctx.closePath();
  ctx.fill();

  // 9. Central Gyroscopic Tokamak Reactor Core (Slot 4)
  const coreColor = loadout.reactorCore
    ? ELEMENT_META[loadout.reactorCore.element].color
    : chassis.primaryColor;

  ctx.save();
  ctx.translate(0, 9);

  // Armored Turbine Bezel
  ctx.fillStyle = '#090D16';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Counter-rotating dual turbine rings
  ctx.save();
  ctx.rotate(time * (isOverdrive ? 10 : 5.5));
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 1.7;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, 6.6, a, a + 1.15);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(-time * 3.8);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, a, a + 0.6);
    ctx.stroke();
  }
  ctx.restore();

  // Incandescent Singularity Heart
  const coreRadius = loadout.reactorCore ? 4.8 : 3.2;
  const coreGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, coreRadius * 1.9);
  coreGrad.addColorStop(0, '#FFFFFF');
  coreGrad.addColorStop(0.55, isOverdrive ? '#FDE047' : coreColor);
  coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, coreRadius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 10. Autonomous Wingman Cyber-Bit Drone (Active for any equipped Reactor Core!)
  if (loadout.reactorCore) {
    drawOrbitingCoreDrone(ctx, loadout.reactorCore, chassis.primaryColor, isOverdrive, time);
  }

  // 11. Multi-Layered Hex-Matrix Aegis Energy Shield
  if (shieldRatio > 0.02) {
    ctx.save();
    const shieldAlpha = 0.16 + shieldRatio * 0.36;

    // Soft radial perimeter field glow
    const shieldGrad = ctx.createRadialGradient(0, 0, 32, 0, 0, 49);
    shieldGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    shieldGrad.addColorStop(0.8, `rgba(56, 189, 248, ${shieldAlpha * 0.35})`);
    shieldGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, Math.PI * 2);
    ctx.fill();

    // Outer Hexagonal Energy Lattice
    drawHexagonPath(ctx, 47);
    ctx.strokeStyle = `rgba(56, 189, 248, ${shieldAlpha})`;
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Glowing Hex Vertex Nodes
    ctx.fillStyle = `rgba(186, 230, 253, ${Math.min(1, shieldAlpha * 1.8)})`;
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 47, Math.sin(angle) * 47, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Forward Deflector Bow-Wave Arc
    ctx.beginPath();
    ctx.arc(0, 0, 43, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.strokeStyle = `rgba(224, 242, 254, ${shieldAlpha * 1.15})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// FIERCE BIOMECHANICAL CYBER-CHICKEN SOLDIERS & WARLORD BOSSES
// ============================================================================

function drawMechaPinionWing(
  ctx: CanvasRenderingContext2D,
  r: number,
  side: -1 | 1,
  flapAngle: number,
  armorColor: string,
  bladeColor: string,
  glowColor: string,
  bladeCount = 3
) {
  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(r * 0.62, -r * 0.1);
  ctx.rotate(flapAngle * 0.38);

  // Upper armored wing shoulder joint
  ctx.fillStyle = armorColor;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.28);
  ctx.lineTo(r * 0.75, -r * 0.42);
  ctx.lineTo(r * 0.92, r * 0.05);
  ctx.lineTo(r * 0.15, r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Articulated Razor-Feather Pinion Blades fanning out
  for (let b = 0; b < bladeCount; b++) {
    ctx.save();
    const spread = -0.15 + b * 0.26;
    ctx.translate(r * 0.42, -r * 0.08 + b * (r * 0.12));
    ctx.rotate(spread + flapAngle * 0.2);

    ctx.fillStyle = bladeColor;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.lineTo(r * (0.82 - b * 0.12), -r * 0.04);
    ctx.lineTo(r * (0.62 - b * 0.1), r * 0.16);
    ctx.lineTo(-r * 0.05, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing plasma edge along feather blade
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.15, r * 0.11);
    ctx.lineTo(r * (0.6 - b * 0.1), r * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawBrokenBossWingStump(
  ctx: CanvasRenderingContext2D,
  r: number,
  side: -1 | 1,
  isEmperor: boolean,
  time: number
) {
  const sparkColor = isEmperor ? '#10B981' : '#F97316';
  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(r * 0.86, -4);

  // Torn metallic shoulder socket
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(14, -14);
  ctx.lineTo(9, -3);
  ctx.lineTo(16, 6);
  ctx.lineTo(7, 14);
  ctx.lineTo(12, 22);
  ctx.lineTo(-2, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Exposed severed cables
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.lineTo(17, -5 + Math.sin(time * 24) * 2.5);
  ctx.moveTo(9, 8);
  ctx.lineTo(18, 12 + Math.cos(time * 20) * 2.5);
  ctx.stroke();

  // Flickering electric arc at broken joint
  if (Math.sin(time * 38 + side) > -0.2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, -10);
    ctx.lineTo(19, -2 + Math.sin(time * 60) * 4);
    ctx.lineTo(13, 9);
    ctx.stroke();

    ctx.fillStyle = sparkColor;
    ctx.beginPath();
    ctx.arc(14, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawBossSiegeWing(
  ctx: CanvasRenderingContext2D,
  r: number,
  side: -1 | 1,
  flap: number,
  isEmperor: boolean,
  isEnraged: boolean,
  wingHp: number,
  maxWingHp: number,
  time: number
) {
  const accent = isEmperor ? '#10B981' : '#F97316';
  const secondary = isEmperor ? '#FACC15' : '#EF4444';

  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(r * 0.88, -8 + flap * 0.45);

  // 1. Outer Seraphic / Dreadnought Energy Pinions
  const pinionCount = isEmperor ? 5 : 3;
  for (let i = 0; i < pinionCount; i++) {
    ctx.save();
    const fanAngle =
      (isEmperor ? -0.36 + i * 0.19 : -0.26 + i * 0.22) +
      Math.sin(time * (isEnraged ? 12 : 7) + i) * 0.06;
    ctx.rotate(fanAngle);

    if (isEmperor) {
      // Regal Hard-Light Quantum Feather Blades for Emperor
      const bladeGrad = ctx.createLinearGradient(10, 0, 84, 16);
      bladeGrad.addColorStop(0, '#064E3B');
      bladeGrad.addColorStop(0.55, '#10B981');
      bladeGrad.addColorStop(1, '#FEF08A');

      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, -22 + i * 9);
      ctx.lineTo(84 - i * 7, -12 + i * 10);
      ctx.lineTo(66 - i * 6, 8 + i * 10);
      ctx.lineTo(8, -2 + i * 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Heavy Industrial Saw-Blade Pinions for Dreadnought
      const bladeGrad = ctx.createLinearGradient(10, 0, 70, 18);
      bladeGrad.addColorStop(0, '#334155');
      bladeGrad.addColorStop(0.7, '#0F172A');
      bladeGrad.addColorStop(1, accent);

      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, -18 + i * 10);
      ctx.lineTo(72 - i * 8, -8 + i * 12);
      ctx.lineTo(56 - i * 6, 12 + i * 12);
      ctx.lineTo(8, 2 + i * 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Heavy Armored Siege Pod Housing
  const podGrad = ctx.createLinearGradient(0, -34, 50, 36);
  podGrad.addColorStop(0, isEmperor ? '#065F46' : '#475569');
  podGrad.addColorStop(0.5, '#0F172A');
  podGrad.addColorStop(1, '#090D16');

  ctx.fillStyle = podGrad;
  ctx.strokeStyle = isEmperor ? '#FACC15' : accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(40, -25);
  ctx.lineTo(50, 12);
  ctx.lineTo(35, 35);
  ctx.lineTo(4, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hazard warning stripes on Dreadnought wing or Royal gold filigree on Emperor wing
  if (!isEmperor) {
    ctx.fillStyle = '#FACC15';
    for (let s = 0; s < 3; s++) {
      ctx.fillRect(10 + s * 8, -20 + s * 2, 4, 9);
    }
  } else {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, -22);
    ctx.lineTo(34, -16);
    ctx.lineTo(40, 8);
    ctx.stroke();
  }

  // 3. Under-Wing Siege Cannon Battery
  const recoil = Math.sin(time * (isEnraged ? 28 : 18)) * 2.8;
  for (let b = 0; b < 2; b++) {
    const bx = 11 + b * 15;
    const by = 26 + (b % 2 === 0 ? recoil : -recoil);
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.4;
    ctx.fillRect(bx, by, 8.5, 20);
    ctx.strokeRect(bx, by, 8.5, 20);

    // Glowing muzzle core
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx + 2, by + 16, 4.5, 4);
    ctx.fillStyle = secondary;
    ctx.fillRect(bx + 1, by + 12, 6.5, 3);
  }

  // 4. Spinning Wing Power Core
  ctx.save();
  ctx.translate(23, 2);
  ctx.rotate(time * (isEnraged ? 8 : 4));
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 1.6;
  drawHexagonPath(ctx, 9.5);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Individual Wing Integrity Bar (Un-mirrored so it reads left-to-right)
  if (wingHp < maxWingHp && wingHp > 0) {
    ctx.save();
    ctx.scale(side, 1);
    const wBarW = 38;
    const wBarH = 4;
    const wBarX = side === 1 ? 6 : -44;
    const wBarY = -39;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.fillRect(wBarX, wBarY, wBarW, wBarH);
    ctx.strokeRect(wBarX, wBarY, wBarW, wBarH);

    const wRatio = Math.max(0, wingHp / maxWingHp);
    ctx.fillStyle = wRatio > 0.35 ? '#F59E0B' : '#EF4444';
    ctx.fillRect(wBarX + 0.5, wBarY + 0.5, (wBarW - 1) * wRatio, wBarH - 1);
    ctx.restore();
  }

  ctx.restore();
}

export function drawCyberChicken(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  time: number
) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  const r = enemy.radius;

  // ==================== CUTE CLASSIC SOLDIER CHICKENS ====================
  if (!enemy.isBoss) {
    const isHit = enemy.hitFlash > 0;
    const isChilled = enemy.slowTimer > 0;
    const isDiving =
      enemy.diveState === 'DIVING' || enemy.diveState === 'TELEGRAPH';

    // Bouncy squash & stretch breathing + comical hit reaction
    const flapSpeed = isDiving ? 22 : 13;
    const wingAngle = Math.sin(time * flapSpeed + enemy.animPhase) * 0.48;
    const bounceY = Math.cos(time * flapSpeed + enemy.animPhase) * 2.2;
    const squashX = isHit
      ? 1.16
      : 1 + Math.sin(time * flapSpeed + enemy.animPhase) * 0.045;
    const squashY = isHit
      ? 0.86
      : 1 - Math.sin(time * flapSpeed + enemy.animPhase) * 0.045;

    // Slight shiver if chilled by Cryo
    const shiverX = isChilled ? Math.sin(time * 55) * 1.5 : 0;
    ctx.translate(shiverX, bounceY);
    ctx.scale(squashX, squashY);

    // Palette per cute chicken class
    let baseHighlight = '#FFFFFF';
    let baseMid = '#F8FAFC';
    let baseShadow = '#CBD5E1';
    let wingColor = '#F1F5F9';
    let outlineColor = '#475569';
    let bellyColor = '#FFFBEB';

    if (enemy.kind === 'ARMORED_HEN') {
      baseHighlight = '#F8FAFC';
      baseMid = '#E2E8F0';
      baseShadow = '#94A3B8';
      wingColor = '#CBD5E1';
      outlineColor = '#475569';
      bellyColor = '#F1F5F9';
    } else if (enemy.kind === 'ROOSTER_JET') {
      baseHighlight = '#FFF7ED';
      baseMid = '#FED7AA';
      baseShadow = '#FB923C';
      wingColor = '#FDBA74';
      outlineColor = '#9A3412';
      bellyColor = '#FFEDD5';
    } else if (enemy.kind === 'CRYO_LAYER') {
      baseHighlight = '#F0F9FF';
      baseMid = '#BAE6FD';
      baseShadow = '#38BDF8';
      wingColor = '#E0F2FE';
      outlineColor = '#0369A1';
      bellyColor = '#F0F9FF';
    } else if (enemy.kind === 'LASER_COCKATRICE') {
      baseHighlight = '#ECFDF5';
      baseMid = '#A7F3D0';
      baseShadow = '#34D399';
      wingColor = '#D1FAE5';
      outlineColor = '#047857';
      bellyColor = '#ECFDF5';
    }

    if (isChilled) {
      outlineColor = '#38BDF8';
    }

    // 1. Twin Mini Jetpack Boosters for ROOSTER_JET (Strapped behind back)
    if (enemy.kind === 'ROOSTER_JET') {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * r * 0.65, -r * 0.15);
        ctx.rotate(dir * 0.18);

        // Mini rocket flame
        const jetLen = (isDiving ? r * 1.15 : r * 0.65) + Math.sin(time * 45) * 3;
        const jetGrad = ctx.createLinearGradient(0, r * 0.2, 0, r * 0.2 + jetLen);
        jetGrad.addColorStop(0, '#FEF08A');
        jetGrad.addColorStop(0.5, '#F97316');
        jetGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, r * 0.2);
        ctx.lineTo(0, r * 0.2 + jetLen);
        ctx.lineTo(r * 0.16, r * 0.2);
        ctx.closePath();
        ctx.fill();

        // Cute red-white mini rocket cylinder
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-r * 0.18, -r * 0.35, r * 0.36, r * 0.58, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(-r * 0.16, -r * 0.12, r * 0.32, r * 0.14);
        ctx.restore();
      }
    }

    // 2. Cute Dangling Orange Chicken Feet (Kicking beneath the body!)
    for (const dir of [-1, 1]) {
      const kick = Math.sin(time * 16 + enemy.animPhase + (dir === 1 ? 1.5 : 0)) * (isHit ? 0.45 : 0.22);
      ctx.save();
      ctx.translate(dir * r * 0.36, r * 0.86);
      ctx.rotate(dir * 0.15 + kick);

      ctx.strokeStyle = '#EA580C';
      ctx.fillStyle = '#FB923C';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';

      // Leg stem
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(0, r * 0.22);
      ctx.stroke();

      // 3 little webbed toes
      ctx.beginPath();
      ctx.moveTo(0, r * 0.18);
      ctx.lineTo(-r * 0.18, r * 0.32);
      ctx.moveTo(0, r * 0.18);
      ctx.lineTo(0, r * 0.35);
      ctx.moveTo(0, r * 0.18);
      ctx.lineTo(r * 0.18, r * 0.32);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Fluffy Feathered Chubby Wings (Pivoting from shoulder with 3 soft feather puffs)
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.translate(r * 0.72, -r * 0.05);
      ctx.rotate(wingAngle);

      ctx.fillStyle = isHit ? '#FFFFFF' : wingColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.22);
      ctx.quadraticCurveTo(r * 0.55, -r * 0.38, r * 0.62, -r * 0.08);
      ctx.quadraticCurveTo(r * 0.68, r * 0.12, r * 0.42, r * 0.18);
      ctx.quadraticCurveTo(r * 0.45, r * 0.32, r * 0.18, r * 0.28);
      ctx.quadraticCurveTo(-r * 0.05, r * 0.25, -r * 0.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Plump 3D Pear/Marshmallow Chicken Body
    const bodyGrad = ctx.createRadialGradient(
      -r * 0.28,
      -r * 0.28,
      r * 0.12,
      0,
      0,
      r * 1.08
    );
    if (isHit) {
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(1, '#FEF08A');
    } else {
      bodyGrad.addColorStop(0, baseHighlight);
      bodyGrad.addColorStop(0.65, baseMid);
      bodyGrad.addColorStop(1, baseShadow);
    }

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2;

    // Slightly wider chubby bottom half like a classic Chicken Invaders hen
    ctx.beginPath();
    ctx.arc(0, r * 0.04, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft Fluffy Belly Patch & Cute Breast Feather Tuft
    ctx.fillStyle = isHit ? '#FFFFFF' : bellyColor;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.26, r * 0.58, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute Armored Chest Bib for ARMORED_HEN
    if (enemy.kind === 'ARMORED_HEN') {
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.18);
      ctx.lineTo(r * 0.52, r * 0.18);
      ctx.lineTo(r * 0.36, r * 0.72);
      ctx.lineTo(0, r * 0.84);
      ctx.lineTo(-r * 0.36, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 5. Headgear / Comb (Mào gà đỏ mũm mĩm hoặc Mũ Sắt lính dễ thương)
    if (enemy.kind === 'ARMORED_HEN') {
      // Cute oversized military pot-helmet tilted slightly
      ctx.save();
      ctx.translate(0, -r * 0.62);
      ctx.rotate(-0.06);

      const helmGrad = ctx.createLinearGradient(-r * 0.7, -r * 0.5, r * 0.7, r * 0.2);
      helmGrad.addColorStop(0, '#94A3B8');
      helmGrad.addColorStop(0.5, '#475569');
      helmGrad.addColorStop(1, '#1E293B');

      ctx.fillStyle = helmGrad;
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.78, Math.PI, 0);
      ctx.lineTo(r * 0.88, r * 0.16);
      ctx.lineTo(-r * 0.88, r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute gold emblem on helmet front
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -r * 0.26, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Bouncy 3-Bump Plump Red Comb (Mào gà 3 múi tròn)
      const combWobble = Math.sin(time * 14 + enemy.animPhase) * 0.08;
      ctx.save();
      ctx.rotate(combWobble);
      const combColor = enemy.kind === 'CRYO_LAYER' ? '#0284C7' : '#EF4444';
      const combStroke = enemy.kind === 'CRYO_LAYER' ? '#BAE6FD' : '#991B1B';
      ctx.fillStyle = combColor;
      ctx.strokeStyle = combStroke;
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.arc(-r * 0.24, -r * 0.92, r * 0.22, 0, Math.PI * 2);
      ctx.arc(0, -r * 1.06, r * 0.27, 0, Math.PI * 2);
      ctx.arc(r * 0.24, -r * 0.92, r * 0.21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Cute Winter Earmuffs for CRYO_LAYER
    if (enemy.kind === 'CRYO_LAYER') {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 0.95, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * r * 0.92, -r * 0.18, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 6. Rosy Cute Cheeks (Má hồng phúng phính)
    ctx.fillStyle =
      enemy.kind === 'CRYO_LAYER'
        ? 'rgba(56, 189, 248, 0.45)'
        : 'rgba(244, 63, 94, 0.38)';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * r * 0.48, r * 0.02, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Expressive Big Eyes & Cute Role Glasses/Goggles
    if (isHit) {
      // Comical shocked/dizzy Bug-Eyes when hit!
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dir * r * 0.3, -r * 0.2, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(dir * r * 0.3, -r * 0.2, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Big glossy cute eyes with white sclera + dark pupil + double anime sparkle!
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.29, -r * 0.2, r * 0.19, r * 0.23, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pupil looking slightly toward center/player
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(dir * r * 0.26, -r * 0.18, r * 0.12, 0, Math.PI * 2);
        ctx.fill();

        // Big + tiny white eye highlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dir * r * 0.22, -r * 0.24, r * 0.055, 0, Math.PI * 2);
        ctx.arc(dir * r * 0.31, -r * 0.13, r * 0.028, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cute Aviator Goggles on Forehead/Eyes for ROOSTER_JET
      if (enemy.kind === 'ROOSTER_JET') {
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.85, -r * 0.48);
        ctx.lineTo(r * 0.85, -r * 0.48);
        ctx.stroke();

        for (const dir of [-1, 1]) {
          ctx.fillStyle = '#38BDF8';
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(dir * r * 0.28, -r * 0.52, r * 0.17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Cute One-Eye Cyber Scouter Visor for LASER_COCKATRICE
      if (enemy.kind === 'LASER_COCKATRICE') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.48)';
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(r * 0.04, -r * 0.42, r * 0.56, r * 0.42, 4);
        ctx.fill();
        ctx.stroke();

        // Tiny crosshair on the scouter lens
        ctx.strokeStyle = '#A7F3D0';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(r * 0.3, -r * 0.2, r * 0.09, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Cute determined eyebrows when diving or Armored Hen
      if (isDiving || enemy.kind === 'ARMORED_HEN') {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.46, -r * 0.42);
        ctx.lineTo(-r * 0.14, -r * 0.32);
        ctx.moveTo(r * 0.46, -r * 0.42);
        ctx.lineTo(r * 0.14, -r * 0.32);
        ctx.stroke();
      }
    }

    // 8. Cute Red Wattle (Yếm gà đỏ lắc lư dưới cằm)
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-r * 0.08, r * 0.42, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.08, r * 0.42, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 9. Plump Golden Beak (Mỏ gà vàng mũm mĩm - mở há hốc khi trúng đạn!)
    const beakOpen = isHit ? r * 0.14 : Math.max(0, Math.sin(time * 8 + enemy.animPhase)) * r * 0.05;
    if (beakOpen > 0.5) {
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.arc(0, r * 0.22, r * 0.14, 0, Math.PI);
      ctx.fill();
    }

    const beakGrad = ctx.createLinearGradient(0, -r * 0.02, 0, r * 0.38);
    beakGrad.addColorStop(0, '#FDE047');
    beakGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = beakGrad;
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, r * 0.02);
    ctx.quadraticCurveTo(0, -r * 0.08, r * 0.25, r * 0.02);
    ctx.quadraticCurveTo(r * 0.15, r * 0.28, 0, r * 0.38 + beakOpen * 0.4);
    ctx.quadraticCurveTo(-r * 0.15, r * 0.28, -r * 0.25, r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // HP Bar when damaged
    if (enemy.hp < enemy.maxHp) {
      const barW = r * 1.6;
      const barH = 4;
      const barY = -r - 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-barW / 2, barY, barW, barH);
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = ratio > 0.4 ? '#10B981' : '#F59E0B';
      ctx.fillRect(-barW / 2, barY, barW * ratio, barH);
    }

    ctx.restore();
    return;
  }

  // ==================== FIERCE COLOSSAL MECHA BOSSES ====================
  const isEmperor = enemy.kind === 'BOSS_EMPEROR';
  const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
  const isEnraged = hpRatio <= 0.5;
  const hoverBob = Math.cos(time * (isEnraged ? 9 : 6) + enemy.animPhase) * 2.8;
  ctx.translate(0, hoverBob);

  let hullPort = isEmperor ? '#065F46' : '#334155';
  let hullStarboard = isEmperor ? '#064E3B' : '#1E293B';
  let armorTrim = isEmperor ? '#FACC15' : '#F97316';
  const glowColor = isEmperor ? (isEnraged ? '#FACC15' : '#10B981') : '#EF4444';
  const beakColor = isEmperor ? '#FEF08A' : '#F59E0B';

  if (enemy.hitFlash > 0) {
    hullPort = '#FFFFFF';
    hullStarboard = '#E2E8F0';
    armorTrim = '#FFFFFF';
  } else if (enemy.slowTimer > 0) {
    armorTrim = '#38BDF8';
  }

  // 1. Enrage Phase 2 Overload Aura (< 50% HP)
  if (isEnraged) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = r * 1.65 + Math.sin(time * 24) * 6;
    const auraGrad = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, auraR);
    auraGrad.addColorStop(
      0,
      isEmperor ? 'rgba(250, 204, 21, 0.38)' : 'rgba(239, 68, 68, 0.42)'
    );
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Emperor's Counter-Rotating Celestial Quantum Halo Matrix
  if (isEmperor) {
    ctx.save();
    ctx.rotate(time * (isEnraged ? 2.4 : 1.4));
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 2.4;
    drawHexagonPath(ctx, r * 1.42);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.fillStyle = isEnraged ? '#FEF08A' : '#10B981';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.38, Math.sin(a) * r * 1.38);
      ctx.lineTo(Math.cos(a - 0.11) * r * 1.68, Math.sin(a - 0.11) * r * 1.68);
      ctx.lineTo(Math.cos(a + 0.11) * r * 1.68, Math.sin(a + 0.11) * r * 1.68);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Inner counter-rotating arcane ring
    ctx.save();
    ctx.rotate(-time * 2.1);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Dorsal War-Thrusters on Boss Shoulders
  drawEnginePlume(ctx, -r * 0.55, -r * 0.92, 8.5, -26, glowColor, true, time, 0);
  drawEnginePlume(ctx, r * 0.55, -r * 0.92, 8.5, -26, glowColor, true, time, 1.5);

  // 4. Detachable Boss Siege Wings OR Sparking Broken Wing Stumps!
  const wingFlapPx = Math.sin(time * (isEnraged ? 14 : 9)) * 10;
  const maxWingHp = Math.round(enemy.maxHp * 0.25);

  if ((enemy.leftWingHp ?? 0) > 0) {
    drawBossSiegeWing(
      ctx,
      r,
      -1,
      wingFlapPx,
      isEmperor,
      isEnraged,
      enemy.leftWingHp ?? maxWingHp,
      maxWingHp,
      time
    );
  } else if (enemy.leftWingHp !== undefined) {
    drawBrokenBossWingStump(ctx, r, -1, isEmperor, time);
  }

  if ((enemy.rightWingHp ?? 0) > 0) {
    drawBossSiegeWing(
      ctx,
      r,
      1,
      wingFlapPx,
      isEmperor,
      isEnraged,
      enemy.rightWingHp ?? maxWingHp,
      maxWingHp,
      time
    );
  } else if (enemy.rightWingHp !== undefined) {
    drawBrokenBossWingStump(ctx, r, 1, isEmperor, time);
  }

  // 5. Lower Boss Cyber-Talons (Hydraulic Mecha Claws)
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * r * 0.44, r * 0.78);
    ctx.rotate(dir * (0.14 + Math.sin(time * 10 + enemy.animPhase) * 0.12));
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = beakColor;
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-7, r * 0.4);
    ctx.lineTo(-1, r * 0.18);
    ctx.lineTo(3, r * 0.44);
    ctx.lineTo(7, r * 0.16);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Split-Facet 3D Boss Armored Torso & Shoulder Bastions
  // Port Facet (Left half)
  ctx.fillStyle = hullPort;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.95);
  ctx.lineTo(-r * 0.9, -r * 0.44);
  ctx.lineTo(-r * 0.98, r * 0.2);
  ctx.lineTo(-r * 0.6, r * 0.9);
  ctx.lineTo(0, r * 1.04);
  ctx.closePath();
  ctx.fill();

  // Starboard Facet (Right half)
  ctx.fillStyle = hullStarboard;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.95);
  ctx.lineTo(r * 0.9, -r * 0.44);
  ctx.lineTo(r * 0.98, r * 0.2);
  ctx.lineTo(r * 0.6, r * 0.9);
  ctx.lineTo(0, r * 1.04);
  ctx.closePath();
  ctx.fill();

  // Heavy Outer Armor Bevel Outline
  ctx.strokeStyle = armorTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.95);
  ctx.lineTo(r * 0.9, -r * 0.44);
  ctx.lineTo(r * 0.98, r * 0.2);
  ctx.lineTo(r * 0.6, r * 0.9);
  ctx.lineTo(0, r * 1.04);
  ctx.lineTo(-r * 0.6, r * 0.9);
  ctx.lineTo(-r * 0.98, r * 0.2);
  ctx.lineTo(-r * 0.9, -r * 0.44);
  ctx.closePath();
  ctx.stroke();

  // Shoulder Pauldrons (Missile Silos on Dreadnought vs Royal Floating Fins on Emperor)
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = isEmperor ? '#064E3B' : '#334155';
    ctx.strokeStyle = armorTrim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(r * 0.46, -r * 0.68);
    ctx.lineTo(r * 1.12, -r * 0.34);
    ctx.lineTo(r * 1.05, r * 0.28);
    ctx.lineTo(r * 0.5, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isEmperor) {
      // Dreadnought Shoulder Missile Silo Cells
      ctx.fillStyle = '#090D16';
      for (let m = 0; m < 3; m++) {
        const mx = r * 0.62 + m * (r * 0.13);
        const my = -r * 0.38 + m * (r * 0.06);
        ctx.beginPath();
        ctx.arc(mx, my, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(mx, my, r * 0.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090D16';
      }
    } else {
      // Emperor Golden Shoulder Jewel
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(r * 0.78, -r * 0.36);
      ctx.lineTo(r * 0.92, -r * 0.1);
      ctx.lineTo(r * 0.78, r * 0.1);
      ctx.lineTo(r * 0.66, -r * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Boss Chest Singularity / Furnace Core (Opens wider in Enrage Phase 2!)
  ctx.save();
  ctx.translate(0, r * 0.56);
  const coreR = r * (isEnraged ? 0.28 : 0.22);

  ctx.fillStyle = '#050811';
  ctx.strokeStyle = armorTrim;
  ctx.lineWidth = 1.8;
  drawHexagonPath(ctx, coreR * 1.25);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.rotate(time * (isEnraged ? 9 : 4.5));
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 1.6;
  for (let c = 0; c < 3; c++) {
    const ca = (c * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.9, ca, ca + 1.1);
    ctx.stroke();
  }
  ctx.restore();

  const chestGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, coreR * 1.3);
  chestGrad.addColorStop(0, '#FFFFFF');
  chestGrad.addColorStop(0.5, glowColor);
  chestGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chestGrad;
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 8. Boss Crown / Crest (5-Spire Imperial Crown for Emperor vs 3-Horn Plasma Crest for Dreadnought)
  if (isEmperor) {
    const crownFloat = Math.sin(time * 8) * 2.5;
    ctx.save();
    ctx.translate(0, crownFloat);
    const crownGrad = ctx.createLinearGradient(0, -r * 1.5, 0, -r * 0.8);
    crownGrad.addColorStop(0, '#FEF08A');
    crownGrad.addColorStop(0.6, '#FACC15');
    crownGrad.addColorStop(1, '#B45309');

    ctx.fillStyle = crownGrad;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.82);
    ctx.lineTo(-r * 0.68, -r * 1.28);
    ctx.lineTo(-r * 0.34, -r * 1.02);
    ctx.lineTo(-r * 0.24, -r * 1.44);
    ctx.lineTo(0, -r * 1.1);
    ctx.lineTo(0, -r * 1.58);
    ctx.lineTo(0, -r * 1.1);
    ctx.lineTo(r * 0.24, -r * 1.44);
    ctx.lineTo(r * 0.34, -r * 1.02);
    ctx.lineTo(r * 0.68, -r * 1.28);
    ctx.lineTo(r * 0.52, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating emerald crown gem
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(0, -r * 1.02, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = glowColor;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.78);
    ctx.lineTo(-r * 0.5, -r * 1.26);
    ctx.lineTo(-r * 0.15, -r * 0.94);
    ctx.lineTo(0, -r * 1.42);
    ctx.lineTo(r * 0.15, -r * 0.94);
    ctx.lineTo(r * 0.5, -r * 1.26);
    ctx.lineTo(r * 0.38, -r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 9. Boss Predator Visor Eyes (With Enrage glare!)
  ctx.fillStyle = '#050811';
  ctx.strokeStyle = armorTrim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.22);
  ctx.lineTo(r * 0.75, -r * 0.48);
  ctx.lineTo(r * 0.64, -r * 0.08);
  ctx.lineTo(0, r * 0.03);
  ctx.lineTo(-r * 0.64, -r * 0.08);
  ctx.lineTo(-r * 0.75, -r * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  for (const dir of [-1, 1]) {
    ctx.fillStyle = isEnraged ? '#FEF08A' : glowColor;
    ctx.beginPath();
    ctx.moveTo(dir * r * 0.1, -r * 0.14);
    ctx.lineTo(dir * r * 0.62, -r * 0.38);
    ctx.lineTo(dir * r * 0.5, -r * 0.11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(dir * r * 0.35, -r * 0.22, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  // 10. Boss Hydraulic Sawtooth Crusher Beak
  const jawOpen = Math.abs(Math.sin(time * (isEnraged ? 11 : 6))) * (r * 0.16);
  ctx.fillStyle = '#78350F';
  ctx.strokeStyle = beakColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.26, r * 0.06 + jawOpen);
  ctx.lineTo(r * 0.26, r * 0.06 + jawOpen);
  ctx.lineTo(0, r * 0.54 + jawOpen);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing energy orb charging inside open beak!
  if (jawOpen > r * 0.06) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(0, r * 0.26 + jawOpen * 0.5, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const beakGrad = ctx.createLinearGradient(0, -r * 0.08, 0, r * 0.46);
  beakGrad.addColorStop(0, '#FEF08A');
  beakGrad.addColorStop(0.5, '#F59E0B');
  beakGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = beakGrad;
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.1);
  ctx.lineTo(r * 0.34, r * 0.03);
  ctx.lineTo(r * 0.2, r * 0.22);
  ctx.lineTo(r * 0.12, r * 0.15);
  ctx.lineTo(0, r * 0.46);
  ctx.lineTo(-r * 0.12, r * 0.15);
  ctx.lineTo(-r * 0.2, r * 0.22);
  ctx.lineTo(-r * 0.34, r * 0.03);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 11. Segmented Boss Health Bar + Enrage Tag
  const barW = r * 2.6;
  const barH = 8;
  const barY = -r * 1.58 - 14;

  ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
  ctx.strokeStyle = isEnraged ? '#FACC15' : '#475569';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-barW / 2, barY, barW, barH);
  ctx.strokeRect(-barW / 2, barY, barW, barH);

  ctx.fillStyle = isEmperor
    ? isEnraged
      ? '#FACC15'
      : '#10B981'
    : isEnraged
      ? '#F97316'
      : '#EF4444';
  ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * hpRatio, barH - 2);

  // 50% Phase 2 threshold tick mark on Boss HP bar
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, barY);
  ctx.lineTo(0, barY + barH);
  ctx.stroke();

  ctx.restore();
}

export function drawFloatingDrop(
  ctx: CanvasRenderingContext2D,
  drop: FloatingDrop,
  time: number
) {
  ctx.save();
  ctx.translate(drop.x, drop.y);

  if (drop.kind === 'SALVAGE_PART' && drop.part) {
    const elemMeta = ELEMENT_META[drop.part.element];
    const rarityMeta = RARITY_META[drop.part.rarity];
    const pulse = 1 + Math.sin(time * 8) * 0.08;
    ctx.scale(pulse, pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    halo.addColorStop(0, `${rarityMeta.color}55`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawHexagonPath(ctx, 16);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = rarityMeta.color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = elemMeta.color;
    ctx.fill();

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    const slotTag =
      drop.part.slot === 'primaryWeapon'
        ? 'PHÁO'
        : drop.part.slot === 'reactorCore'
          ? 'LÕI'
          : 'CÁNH';
    ctx.fillText(`${slotTag} C${drop.part.tier}`, 0, -21);
  } else if (drop.kind === 'DRUMSTICK') {
    ctx.rotate(Math.sin(time * 5 + drop.x) * 0.25);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(11, 11);
    ctx.stroke();

    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, -2, 9, 6.5, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (drop.kind === 'SCRAP_CORE') {
    ctx.rotate(time * 3);
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-6, -6, 12, 12);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: Projectile,
  time = 0
) {
  ctx.save();

  if (!proj.isEnemy && proj.trail && proj.trail.length > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < proj.trail.length - 1; i++) {
      const pt1 = proj.trail[i];
      const pt2 = proj.trail[i + 1];
      const ratio = (i + 1) / proj.trail.length;
      ctx.strokeStyle = proj.secondaryColor && i % 2 === 0 ? proj.secondaryColor : proj.color;
      ctx.globalAlpha = ratio * (proj.empowered ? 0.68 : 0.48);
      ctx.lineWidth = Math.max(1, proj.radius * 1.45 * ratio);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt1.x, pt1.y);
      ctx.lineTo(pt2.x, pt2.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(proj.x, proj.y);

  if (proj.isEnemy) {
    if (proj.kind === 'LASER_EGG') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.4, '#10B981');
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#A7F3D0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (proj.kind === 'CRYO_GLOBE') {
      ctx.save();
      ctx.rotate(time * 5);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 2);
      glow.addColorStop(0, '#E0F2FE');
      glow.addColorStop(0.5, '#38BDF8');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-proj.radius, 0);
      ctx.lineTo(proj.radius, 0);
      ctx.moveTo(0, -proj.radius);
      ctx.lineTo(0, proj.radius);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.8, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5.2, 0);
      ctx.lineTo(5.2, 0);
      ctx.stroke();
    }
  } else {
    const angle = Math.atan2(proj.vy, proj.vx) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'lighter';

    const r = proj.radius * (proj.empowered ? 1.22 : 1.0);

    const bloomRadius = r * (proj.element === 'LASER' ? 3.2 : 2.9);
    const bloomGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, bloomRadius);
    bloomGrad.addColorStop(0, proj.color);
    bloomGrad.addColorStop(0.5, proj.secondaryColor || `${proj.color}66`);
    bloomGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloomGrad;
    ctx.beginPath();
    ctx.arc(0, 0, bloomRadius, 0, Math.PI * 2);
    ctx.fill();

    if (proj.element === 'PLASMA') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.5);
      ctx.quadraticCurveTo(r * 1.4, -r * 0.4, r * 0.9, r * 1.8);
      ctx.lineTo(0, r * 1.1);
      ctx.lineTo(-r * 0.9, r * 1.8);
      ctx.quadraticCurveTo(-r * 1.4, -r * 0.4, 0, -r * 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.7);
      ctx.lineTo(r * 0.55, 0);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(-r * 0.55, 0);
      ctx.closePath();
      ctx.fill();

      const wave = Math.sin(time * 35 + (proj.phase || 0)) * r * 1.1;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-wave, -r * 0.8);
      ctx.lineTo(wave, r * 1.4);
      ctx.stroke();
    } else if (proj.element === 'VOLT') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.35;
      for (let k = 0; k < 3; k++) {
        const baseA = time * 24 + (k * Math.PI * 2) / 3 + (proj.phase || 0);
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * r * 0.6, Math.sin(baseA) * r * 0.6);
        ctx.lineTo(
          Math.cos(baseA + 0.5) * r * 1.95,
          Math.sin(baseA + 0.5) * r * 1.95
        );
        ctx.lineTo(
          Math.cos(baseA + 0.9) * r * 1.3,
          Math.sin(baseA + 0.9) * r * 1.3
        );
        ctx.stroke();
      }
    } else if (proj.element === 'CRYO') {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.8);
      ctx.lineTo(r * 1.1, -r * 0.5);
      ctx.lineTo(r * 0.55, r * 2.0);
      ctx.lineTo(0, r * 1.3);
      ctx.lineTo(-r * 0.55, r * 2.0);
      ctx.lineTo(-r * 1.1, -r * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.1);
      ctx.lineTo(r * 0.45, -r * 0.3);
      ctx.lineTo(0, r * 1.1);
      ctx.lineTo(-r * 0.45, -r * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, -r * 0.6);
      ctx.lineTo(r * 1.2, -r * 0.6);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.roundRect(-r * 0.75, -r * 3.8, r * 1.5, r * 6.8, r * 0.75);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-r * 0.32, -r * 3.5, r * 0.64, r * 6.0, r * 0.32);
      ctx.fill();

      ctx.strokeStyle = proj.secondaryColor || '#6EE7B7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.6, r * 1.55, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.5, r * 1.2, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawParticlesAndArcs(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  arcs: LightningArc[],
  shockwaves: ShockwaveRing[] = [],
  muzzleFlashes: MuzzleFlash[] = []
) {
  for (const sw of shockwaves) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = sw.lineWidth;
    ctx.translate(sw.x, sw.y);

    if (sw.hexagonal) {
      drawHexagonPath(ctx, sw.radius);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const mf of muzzleFlashes) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, mf.alpha);
    ctx.translate(mf.x, mf.y);
    ctx.rotate(mf.angle);

    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, mf.radius);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, mf.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, mf.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0, 0, mf.radius * 1.25, mf.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0, mf.radius * 0.22, mf.radius * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const arc of arcs) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, arc.alpha);

    const segments = 5;
    const dx = (arc.x2 - arc.x1) / segments;
    const dy = (arc.y2 - arc.y1) / segments;
    const pts: { x: number; y: number }[] = [{ x: arc.x1, y: arc.y1 }];
    for (let s = 1; s < segments; s++) {
      pts.push({
        x: arc.x1 + dx * s + (Math.random() - 0.5) * 22,
        y: arc.y1 + dy * s + (Math.random() - 0.5) * 22,
      });
    }
    pts.push({ x: arc.x2, y: arc.y2 });

    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    if (p.text) {
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = p.color;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'STREAK') {
      ctx.globalCompositeOperation = 'lighter';
      const angle = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-p.size * 4.5, 0);
      ctx.lineTo(p.size * 1.5, 0);
      ctx.stroke();
    } else if (p.kind === 'SHARD') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.8);
      ctx.lineTo(p.size * 1.1, 0);
      ctx.lineTo(0, p.size * 1.8);
      ctx.lineTo(-p.size * 1.1, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
