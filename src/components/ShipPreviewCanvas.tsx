import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Flame, Shield } from 'lucide-react';
import {
  drawParticlesAndArcs,
  drawProjectile,
} from '../game/canvasRenderer';
import { drawModularShip } from '../game/shipRenderer';
import { ELEMENT_META, SLOT_LABELS } from '../game/salvageData';
import {
  HullChassis,
  MuzzleFlash,
  Particle,
  Projectile,
  ShipLoadout,
  ShockwaveRing,
  SlotType,
} from '../game/types';

interface ShipPreviewCanvasProps {
  chassis: HullChassis;
  loadout: ShipLoadout;
  scale?: number;
  heightClass?: string;
  className?: string;
  compact?: boolean;
  highlightedSlot?: SlotType | null;
  isDrydockGantry?: boolean;
}

export const ShipPreviewCanvas: React.FC<ShipPreviewCanvasProps> = ({
  chassis,
  loadout,
  scale = 1.65,
  heightClass = 'h-48',
  className = '',
  compact = false,
  highlightedSlot = null,
  isDrydockGantry = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [testFire, setTestFire] = useState(true);
  const [overdriveDemo, setOverdriveDemo] = useState(false);
  const [shieldDemo, setShieldDemo] = useState(true);

  const pointerBankRef = useRef<{ active: boolean; normX: number }>({
    active: false,
    normX: 0,
  });

  // Queue of visual assembly bursts triggered whenever a part is attached/detached/upgraded
  const pendingBurstsRef = useRef<
    Array<{ slot: SlotType | 'CHASSIS'; color: string; label: string }>
  >([]);
  const prevLoadoutRef = useRef<ShipLoadout>(loadout);
  const prevChassisIdRef = useRef<string>(chassis.id);

  useEffect(() => {
    const prev = prevLoadoutRef.current;
    const slots: SlotType[] = [
      'primaryWeapon',
      'leftWingModule',
      'rightWingModule',
      'reactorCore',
    ];

    for (const s of slots) {
      const oldPart = prev[s];
      const newPart = loadout[s];
      if (oldPart?.id !== newPart?.id || oldPart?.tier !== newPart?.tier) {
        const color = newPart ? ELEMENT_META[newPart.element].color : '#94A3B8';
        const label = newPart
          ? oldPart && oldPart.id === newPart.id
            ? `NÂNG CẤP CẤP ${newPart.tier}!`
            : `+LẮP RÁP: ${newPart.name.toUpperCase()}`
          : `-ĐÃ THÁO: ${SLOT_LABELS[s].short.toUpperCase()}`;
        pendingBurstsRef.current.push({ slot: s, color, label });
      }
    }

    if (prevChassisIdRef.current !== chassis.id) {
      pendingBurstsRef.current.push({
        slot: 'CHASSIS',
        color: chassis.primaryColor,
        label: `KHUNG TÀU: ${chassis.name.toUpperCase()}`,
      });
    }

    prevLoadoutRef.current = loadout;
    prevChassisIdRef.current = chassis.id;
  }, [loadout, chassis]);

  const stateRef = useRef({
    chassis,
    loadout,
    testFire,
    overdriveDemo,
    shieldDemo,
    scale,
    highlightedSlot,
    isDrydockGantry,
  });

  useEffect(() => {
    stateRef.current = {
      chassis,
      loadout,
      testFire,
      overdriveDemo,
      shieldDemo,
      scale,
      highlightedSlot,
      isDrydockGantry,
    };
  }, [
    chassis,
    loadout,
    testFire,
    overdriveDemo,
    shieldDemo,
    scale,
    highlightedSlot,
    isDrydockGantry,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = isDrydockGantry ? 560 : compact ? 520 : 420;
    const H = isDrydockGantry ? 360 : compact ? 360 : 220;
    const density = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    canvas.width = Math.round(W * density);
    canvas.height = Math.round(H * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);

    const demoProjectiles: Projectile[] = [];
    const demoFlashes: MuzzleFlash[] = [];
    const demoRings: ShockwaveRing[] = [];
    const demoParticles: Particle[] = [];
    let lastShot = 0;
    let lastCoreShot = 0;
    let time = 0;
    let currentBank = 0;
    let lastNow = performance.now();
    let animId = 0;

    // Helper: Get exact local hardpoint coordinates relative to ship center
    const getHardpointPos = (
      slot: SlotType | 'CHASSIS',
      shipX: number,
      shipY: number,
      curScale: number
    ) => {
      if (slot === 'primaryWeapon') {
        return { x: shipX, y: shipY - 34 * curScale };
      }
      if (slot === 'leftWingModule') {
        return { x: shipX - 31 * curScale, y: shipY + 2 * curScale };
      }
      if (slot === 'rightWingModule') {
        return { x: shipX + 31 * curScale, y: shipY + 2 * curScale };
      }
      if (slot === 'reactorCore') {
        return { x: shipX, y: shipY + 9 * curScale };
      }
      return { x: shipX, y: shipY };
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      time += dt;

      const {
        chassis: curChassis,
        loadout: curLoadout,
        testFire: isFiring,
        overdriveDemo: isOverdrive,
        shieldDemo: hasShield,
        scale: curScale,
        highlightedSlot: curHighlight,
        isDrydockGantry: isGantry,
      } = stateRef.current;

      // Deep space / drydock floor background
      const bgGrad = ctx.createRadialGradient(
        W / 2,
        H * 0.58,
        15,
        W / 2,
        H * 0.58,
        W * 0.7
      );
      bgGrad.addColorStop(0, '#0F172A');
      bgGrad.addColorStop(1, '#060911');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Blueprint grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      const shipX = W / 2;
      const shipY = isGantry ? H * 0.57 : compact ? H * 0.49 : H * 0.65;

      const targetBank = pointerBankRef.current.active
        ? pointerBankRef.current.normX * 0.3
        : Math.sin(time * 2.0) * 0.12;
      currentBank += (targetBank - currentBank) * Math.min(1, dt * 10);

      const hoverX =
        shipX +
        (pointerBankRef.current.active
          ? pointerBankRef.current.normX * 22
          : Math.sin(time * 2.0) * 7);
      const hoverY = shipY + Math.cos(time * 2.8) * 2.5;

      // Drydock Gantry Mechanical Platform & Robotic Calibration Arms
      if (isGantry) {
        ctx.save();
        // Outer octagonal drydock bay ring
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hoverX, hoverY, 122, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating degree ticks ring
        ctx.save();
        ctx.translate(hoverX, hoverY);
        ctx.rotate(time * 0.25);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, 108, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Corner Gantry Clamps (4 mechanical corner brackets)
        const clampAngles = [
          -Math.PI * 0.75,
          -Math.PI * 0.25,
          Math.PI * 0.25,
          Math.PI * 0.75,
        ];
        for (const ang of clampAngles) {
          ctx.save();
          ctx.translate(hoverX + Math.cos(ang) * 124, hoverY + Math.sin(ang) * 124);
          ctx.rotate(ang);
          ctx.fillStyle = '#1E293B';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.2;
          ctx.fillRect(-10, -5, 18, 10);
          ctx.strokeRect(-10, -5, 18, 10);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(-12, -2, 4, 4);
          ctx.restore();
        }

        // Subtle vertical laser calibration scanline sweeping across the ship
        const scanY = hoverY + Math.sin(time * 1.8) * 78;
        const scanGrad = ctx.createLinearGradient(hoverX - 95, scanY, hoverX + 95, scanY);
        scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        scanGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.18)');
        scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = scanGrad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hoverX - 95, scanY);
        ctx.lineTo(hoverX + 95, scanY);
        ctx.stroke();
        ctx.restore();
      } else {
        // Standard compact calibration rings
        ctx.save();
        ctx.strokeStyle = isOverdrive
          ? 'rgba(245, 158, 11, 0.22)'
          : 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hoverX, hoverY, 72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Process any pending assembly/detachment bursts!
      while (pendingBurstsRef.current.length > 0) {
        const burst = pendingBurstsRef.current.shift()!;
        const pos = getHardpointPos(burst.slot, hoverX, hoverY, curScale);

        demoRings.push({
          x: pos.x,
          y: pos.y,
          radius: 6,
          maxRadius: burst.slot === 'CHASSIS' ? 110 : 68,
          color: burst.color,
          alpha: 1,
          lineWidth: 3,
        });

        demoFlashes.push({
          x: pos.x,
          y: pos.y,
          radius: 26,
          color: burst.color,
          alpha: 1,
          angle: Math.random() * 6,
        });

        for (let i = 0; i < 18; i++) {
          const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
          const spd = 60 + Math.random() * 120;
          demoParticles.push({
            x: pos.x,
            y: pos.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: 2.5 + Math.random() * 2,
            color: i % 2 === 0 ? '#FFFFFF' : burst.color,
            alpha: 1,
            decay: 1.8 + Math.random() * 0.8,
          });
        }

        demoParticles.push({
          x: pos.x,
          y: pos.y - 18,
          vx: 0,
          vy: -32,
          size: 12,
          color: '#FEF08A',
          alpha: 1,
          decay: 0.9,
          text: burst.label,
        });
      }

      // Spawn demo shots with muzzle flash & trails
      const fireInterval = isOverdrive ? 0.16 : 0.26;
      if (isFiring && time - lastShot > fireInterval) {
        lastShot = time;

        if (curLoadout.primaryWeapon) {
          const mainElem = curLoadout.primaryWeapon.element;
          const mainColor = ELEMENT_META[mainElem].color;

          demoFlashes.push({
            x: hoverX,
            y: hoverY - 42 * curScale,
            radius: 16,
            color: mainColor,
            alpha: 0.95,
            angle: time * 8,
          });

          const streamCount = Math.min(
            3,
            1 + Math.floor(curLoadout.primaryWeapon.tier / 2) + (isOverdrive ? 1 : 0)
          );
          const spreads =
            streamCount === 1
              ? [0]
              : streamCount === 2
                ? [-0.07, 0.07]
                : [-0.12, 0, 0.12];

          for (const ang of spreads) {
            const sx = hoverX + Math.sin(ang) * 20;
            const sy = hoverY - 42 * curScale;
            demoProjectiles.push({
              id: `dp_${now}_${Math.random()}`,
              x: sx,
              y: sy,
              vx: Math.sin(ang) * 420,
              vy: -Math.cos(ang) * 420,
              radius: 4.8,
              damage: 10,
              element: mainElem,
              isEnemy: false,
              pierce: 0,
              homing: false,
              chainCount: 0,
              splitOnHit: false,
              thermalShock: false,
              color: mainColor,
              secondaryColor: isOverdrive ? '#FDE047' : undefined,
              empowered: isOverdrive,
              trail: [{ x: sx, y: sy }],
              phase: Math.random() * 6,
              kind: 'PLAYER_SHOT',
            });
          }
        }

        if (curLoadout.leftWingModule) {
          const lw = curLoadout.leftWingModule;
          const lx = hoverX - 31 * curScale;
          const ly = hoverY - 22 * curScale;
          demoProjectiles.push({
            id: `dlw_${now}`,
            x: lx,
            y: ly,
            vx: -14,
            vy: -380,
            radius: 4,
            damage: 10,
            element: lw.element,
            isEnemy: false,
            pierce: 0,
            homing: false,
            chainCount: 0,
            splitOnHit: false,
            thermalShock: false,
            color: ELEMENT_META[lw.element].color,
            empowered: isOverdrive,
            trail: [{ x: lx, y: ly }],
            phase: Math.random() * 6,
            kind: 'PLAYER_SHOT',
          });
        }

        if (curLoadout.rightWingModule) {
          const rw = curLoadout.rightWingModule;
          const rx = hoverX + 31 * curScale;
          const ry = hoverY - 22 * curScale;
          demoProjectiles.push({
            id: `drw_${now}`,
            x: rx,
            y: ry,
            vx: 14,
            vy: -380,
            radius: 4,
            damage: 10,
            element: rw.element,
            isEnemy: false,
            pierce: 0,
            homing: false,
            chainCount: 0,
            splitOnHit: false,
            thermalShock: false,
            color: ELEMENT_META[rw.element].color,
            empowered: isOverdrive,
            trail: [{ x: rx, y: ry }],
            phase: Math.random() * 6,
            kind: 'PLAYER_SHOT',
          });
        }
      }

      // Autonomous Reactor Core Drone pulse shots in preview
      if (
        isFiring &&
        curLoadout.reactorCore &&
        time - lastCoreShot > (isOverdrive ? 0.45 : 0.75)
      ) {
        lastCoreShot = time;
        const corePart = curLoadout.reactorCore;
        const coreColor = ELEMENT_META[corePart.element].color;
        const orbitAngle = time * (isOverdrive ? 5.8 : 3.8);
        const ox = hoverX + Math.cos(orbitAngle) * 48 * curScale;
        const oy = hoverY + Math.sin(orbitAngle) * 27 * curScale;

        demoFlashes.push({
          x: ox,
          y: oy - 10,
          radius: 10,
          color: coreColor,
          alpha: 0.85,
          angle: time * 10,
        });

        demoProjectiles.push({
          id: `dcore_${now}`,
          x: ox,
          y: oy - 10,
          vx: 0,
          vy: -430,
          radius: 4.2,
          damage: 10,
          element: corePart.element,
          isEnemy: false,
          pierce: 0,
          homing: true,
          chainCount: 0,
          splitOnHit: false,
          thermalShock: false,
          color: coreColor,
          secondaryColor: '#FFFFFF',
          empowered: isOverdrive,
          trail: [{ x: ox, y: oy - 10 }],
          phase: Math.random() * 6,
          kind: 'PLAYER_SHOT',
        });
      }

      // Update & draw demo projectiles
      for (let i = demoProjectiles.length - 1; i >= 0; i--) {
        const p = demoProjectiles[i];
        if (p.trail) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 7) p.trail.shift();
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -25) {
          demoProjectiles.splice(i, 1);
          continue;
        }
        drawProjectile(ctx, p, time);
      }

      // Update & draw muzzle flashes, shockwave rings & assembly particles
      for (let i = demoFlashes.length - 1; i >= 0; i--) {
        demoFlashes[i].alpha -= dt * 9;
        if (demoFlashes[i].alpha <= 0) demoFlashes.splice(i, 1);
      }
      for (let i = demoRings.length - 1; i >= 0; i--) {
        const r = demoRings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8);
        r.alpha -= dt * 2.2;
        if (r.alpha <= 0) demoRings.splice(i, 1);
      }
      for (let i = demoParticles.length - 1; i >= 0; i--) {
        const pt = demoParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.alpha -= pt.decay * dt;
        if (pt.alpha <= 0) demoParticles.splice(i, 1);
      }

      // Draw the Modular Starfighter
      ctx.save();
      ctx.translate(hoverX, hoverY);
      ctx.scale(curScale, curScale);
      drawModularShip(
        ctx,
        0,
        0,
        curChassis,
        curLoadout,
        hasShield ? 0.85 : 0,
        false,
        0,
        isOverdrive ? 1 : 0,
        0,
        time,
        currentBank
      );
      ctx.restore();

      // In Gantry Mode: Draw Subtle Hardpoint Anchor Nodes & Highlight Reticle
      if (isGantry) {
        const allSlots: SlotType[] = [
          'primaryWeapon',
          'leftWingModule',
          'rightWingModule',
          'reactorCore',
        ];
        for (const s of allSlots) {
          const hp = getHardpointPos(s, hoverX, hoverY, curScale);
          const part = curLoadout[s];
          const isHighlighted = curHighlight === s;
          const nodeColor = part
            ? ELEMENT_META[part.element].color
            : isHighlighted
              ? '#38BDF8'
              : '#64748B';

          ctx.save();
          if (isHighlighted) {
            // Pulsing holographic target lock ring on the selected hardpoint!
            const lockR = 20 + Math.sin(time * 12) * 3;
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.lineDashOffset = -time * 30;
            ctx.beginPath();
            ctx.arc(hp.x, hp.y, lockR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 1.2;
            const tagText = SLOT_LABELS[s].short.toUpperCase();
            ctx.font = '700 10px "JetBrains Mono", monospace';
            const tw = ctx.measureText(tagText).width + 12;
            ctx.fillRect(hp.x - tw / 2, hp.y - lockR - 18, tw, 15);
            ctx.strokeRect(hp.x - tw / 2, hp.y - lockR - 18, tw, 15);
            ctx.fillStyle = '#38BDF8';
            ctx.textAlign = 'center';
            ctx.fillText(tagText, hp.x, hp.y - lockR - 7);
          } else {
            // Subtle technical hardpoint anchor dot
            ctx.fillStyle = nodeColor;
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.arc(hp.x, hp.y, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      drawParticlesAndArcs(ctx, demoParticles, [], demoRings, demoFlashes);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isDrydockGantry, compact]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerBankRef.current = {
      active: true,
      normX: Math.max(-1, Math.min(1, normX)),
    };
  };

  const handleMouseLeave = () => {
    pointerBankRef.current = { active: false, normX: 0 };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = ((e.touches[0].clientX - rect.left) / rect.width) * 2 - 1;
    pointerBankRef.current = {
      active: true,
      normX: Math.max(-1, Math.min(1, normX)),
    };
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseLeave}
      className={`relative rounded-xl overflow-hidden border border-slate-800 bg-[#070B12] group ${className}`}
    >
      <canvas ref={canvasRef} className={`w-full ${heightClass} block object-cover`} />

      {/* Top-Left Telemetry Hint */}
      <div className="preview-hint absolute top-2 left-2.5 pointer-events-none flex items-center gap-1.5 text-xs font-mono text-slate-400 bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-800/80">
        <span className="text-sky-400 font-bold">{chassis.id}</span>
        {!compact && (
          <>
            <span className="text-slate-600">|</span>
            <span className="group-hover:text-slate-200 transition-colors">
              {isDrydockGantry
                ? 'Kéo để nghiêng tàu'
                : 'Chạm kéo / di chuột để nghiêng tàu'}
            </span>
          </>
        )}
      </div>

      {/* Interactive Simulation Controls */}
      <div className="preview-bottom absolute bottom-2 inset-x-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-mono text-slate-300 bg-slate-950/90 px-2 py-0.5 rounded-md border border-slate-800 truncate">
          {chassis.name}
        </span>

        <div className="preview-toolbar flex items-center gap-1 shrink-0">
          <button data-ui-button="preview"
            onClick={() => setTestFire((v) => !v)} aria-label="Bắn thử" aria-pressed={testFire}
            className={`px-2 py-1 rounded-md text-xs sm:text-xs font-semibold flex items-center gap-1 border transition-colors cursor-pointer ${
              testFire
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                : 'bg-slate-950/85 border-slate-800 text-slate-400'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span className={compact ? 'hidden sm:inline' : ''}>Bắn thử</span>
          </button>
          <button data-ui-button="preview"
            onClick={() => setOverdriveDemo((v) => !v)} aria-label="Thử Overdrive" aria-pressed={overdriveDemo}
            className={`px-2 py-1 rounded-md text-xs sm:text-xs font-semibold flex items-center gap-1 border transition-colors cursor-pointer ${
              overdriveDemo
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-slate-950/85 border-slate-800 text-slate-400'
            }`}
          >
            <Flame className="w-3 h-3" />
            <span className={compact ? 'hidden sm:inline' : ''}>Overdrive</span>
          </button>
          <button data-ui-button="preview"
            onClick={() => setShieldDemo((v) => !v)} aria-label="Thử khiên" aria-pressed={shieldDemo}
            className={`px-2 py-1 rounded-lg text-xs sm:text-xs font-semibold flex items-center gap-1 border transition-colors cursor-pointer ${
              shieldDemo
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-950/85 border-slate-800 text-slate-400'
            }`}
          >
            <Shield className="w-3 h-3" />
            <span className={compact ? 'hidden sm:inline' : ''}>Khiên</span>
          </button>
        </div>
      </div>
    </div>
  );
};
