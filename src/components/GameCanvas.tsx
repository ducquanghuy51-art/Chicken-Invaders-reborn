import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  House,
  Magnet,
  Pause,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getRenderScale, mapPointerToPlayfield } from '../game/touchControls';
import {
  hapticError,
  hapticHeavy,
  hapticLight,
  hapticMedium,
  hapticSuccess,
} from '../utils/haptics';
import {
  drawCyberChicken,
  drawFloatingDrop,
  drawParticlesAndArcs,
  drawProjectile,
} from '../game/canvasRenderer';
import { drawModularShip } from '../game/shipRenderer';
import {
  drawGlowCircle,
  getBackgroundCanvas,
  getBossHpGradient,
  getEnemyProfile,
} from '../game/renderCache';
import {
  computeShipMetrics,
  ELEMENT_META,
  RARITY_META,
  ENEMY_PROFILES,
  generateRandomSalvageDrop,
  SLOT_LABELS,
} from '../game/salvageData';
import {
  EnemyEntity,
  EnemyKind,
  FloatingDrop,
  HullChassis,
  HullUpgrades,
  LightningArc,
  MuzzleFlash,
  Particle,
  Projectile,
  SalvagePart,
  ShipLoadout,
  ShockwaveRing,
  SlotType,
} from '../game/types';

interface GameCanvasProps {
  chassis: HullChassis;
  loadout: ShipLoadout;
  hullUpgrades: HullUpgrades;
  wave: number;
  score: number;
  scrap: number;
  isPaused: boolean;
  onUpdateLoadout: (newLoadout: ShipLoadout) => void;
  onAddInventoryPart: (part: SalvagePart) => void;
  onScoreAndScrapChange: (deltaScore: number, deltaScrap: number, defeatedCount: number) => void;
  onWaveComplete: () => void;
  onGameOver: () => void;
  onTogglePause: () => void;
  onOpenHangar: () => void;
  onReturnHome: () => void;
}

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  chassis,
  loadout,
  hullUpgrades,
  wave,
  score,
  scrap,
  isPaused,
  onUpdateLoadout,
  onAddInventoryPart,
  onScoreAndScrapChange,
  onWaveComplete,
  onGameOver,
  onTogglePause,
  onOpenHangar,
  onReturnHome,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [autoFire, setAutoFire] = useState<boolean>(false);
  const autoFireRef = useRef<boolean>(false);
  autoFireRef.current = autoFire;
  const [tractorHold, setTractorHold] = useState<boolean>(false);
  const tractorHoldRef = useRef<boolean>(false);
  tractorHoldRef.current = tractorHold;

  const metrics = useMemo(
    () => computeShipMetrics(chassis, loadout, hullUpgrades),
    [chassis, loadout, hullUpgrades]
  );
  const synIdsRef = useRef<Set<string>>(new Set());
  synIdsRef.current = useMemo(
    () => new Set(metrics.activeSynergies.map((s) => s.id)),
    [metrics.activeSynergies]
  );

  const [hudState, setHudState] = useState({
    hp: metrics.maxHp,
    maxHp: metrics.maxHp,
    shield: metrics.maxShield,
    maxShield: metrics.maxShield,
    heat: 0,
    overheated: false,
    overdriveEnergy: 45,
    overdriveActive: false,
    tractorActive: false,
    comboCount: 0,
    comboMultiplier: 1.0,
    waveTitle: `ĐỢT ${wave}: ĐỘI HÌNH XUNG KÍCH`,
    enemiesRemaining: 0,
    recentBanner: '' as string,
  });

  const [pendingSwapPart, setPendingSwapPart] = useState<SalvagePart | null>(null);
  const pendingSwapRef = useRef<SalvagePart | null>(null);
  pendingSwapRef.current = pendingSwapPart;

  const propsRef = useRef({
    chassis,
    loadout,
    hullUpgrades,
    metrics,
    wave,
    isPaused,
    onUpdateLoadout,
    onAddInventoryPart,
    onScoreAndScrapChange,
    onWaveComplete,
    onGameOver,
    onTogglePause,
  });

  useEffect(() => {
    propsRef.current = {
      chassis,
      loadout,
      hullUpgrades,
      metrics,
      wave,
      isPaused,
      onUpdateLoadout,
      onAddInventoryPart,
      onScoreAndScrapChange,
      onWaveComplete,
      onGameOver,
      onTogglePause,
    };
  }, [
    chassis,
    loadout,
    hullUpgrades,
    metrics,
    wave,
    isPaused,
    onUpdateLoadout,
    onAddInventoryPart,
    onScoreAndScrapChange,
    onWaveComplete,
    onGameOver,
    onTogglePause,
  ]);

  const triggerOverdriveRef = useRef<() => void>(() => {});

  const handleAcceptPendingSwap = () => {
    const part = pendingSwapRef.current;
    if (!part) return;
    const currentEquipped = propsRef.current.loadout[part.slot];
    if (currentEquipped) {
      propsRef.current.onAddInventoryPart(currentEquipped);
    }
    propsRef.current.onUpdateLoadout({
      ...propsRef.current.loadout,
      [part.slot]: part,
    });
    soundEngine.playSalvagePickup(true);
    setPendingSwapPart(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const W = 1080;
    const H = 660;
    const resizeBackingStore = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = getRenderScale(rect.width, window.devicePixelRatio || 1, W);
      const pixelWidth = Math.round(W * scale);
      const pixelHeight = Math.round(H * scale);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
    };
    resizeBackingStore();
    const bgCanvas = getBackgroundCanvas(W, H);

    const stars: Star[] = Array.from({ length: 85 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      size: Math.random() * 1.8 + 0.6,
      speed: Math.random() * 65 + 22,
      alpha: Math.random() * 0.6 + 0.25,
    }));

    const ship = {
      x: W / 2,
      y: H - 90,
      targetX: W / 2,
      targetY: H - 90,
      bankAngle: 0,
      hp: propsRef.current.metrics.maxHp,
      shield: propsRef.current.metrics.maxShield,
      heat: 0,
      overheated: false,
      overdriveEnergy: 50,
      overdriveTimer: 0,
      invulnerableTimer: 0,
      lastShotTime: 0,
      lastCorePulseTime: 0,
      timeSinceLastFire: 0,
      shieldRegenDelay: 0,
      comboCount: 0,
      comboTimer: 0,
    };

    const keys: Record<string, boolean> = {};
    let isMouseDown = false;
    let usingMouse = false;

    const enemies: EnemyEntity[] = [];
    const projectiles: Projectile[] = [];
    const drops: FloatingDrop[] = [];
    const particles: Particle[] = [];
    const arcs: LightningArc[] = [];
    const shockwaves: ShockwaveRing[] = [];
    const muzzleFlashes: MuzzleFlash[] = [];

    // Tactical Battlefield Objects (Explosive Plasma Barrels & Supply Beacons)
    interface TacticalProp {
      id: string;
      kind: 'PLASMA_BARREL' | 'SUPPLY_BEACON';
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      hp: number;
      maxHp: number;
      rot: number;
      hitFlash: number;
    }
    const tacticalProps: TacticalProp[] = [];
    let nextPropTimer = 5.5;

    // Tactical Cryo Frost Hazard Zones left by Cryo Orbs
    interface CryoHazardZone {
      id: string;
      x: number;
      y: number;
      radius: number;
      life: number;
      maxLife: number;
    }
    const cryoZones: CryoHazardZone[] = [];

    // Shield Link beams rendered between ARMORED_HEN and protected allies
    const shieldLinks: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    let screenShake = 0;
    let waveCompleted = false;
    let waveClearDelay = 0;
    let bannerTimer = 2.6;
    let currentBannerText = '';
    let initialWaveEnemyCount = 0;
    let ambushSpawned = false;

    const spawnReinforcementAmbush = (waveNum: number) => {
      ambushSpawned = true;
      const hpScale = 1 + (waveNum - 1) * 0.22;
      const countPerSide = Math.min(4, 2 + Math.floor(waveNum / 3));

      currentBannerText = `⚠️ CẢNH BÁO: PHI ĐỘI TIẾP VIỆN ĐỘT KÍCH HAI CÁNH!`;
      bannerTimer = 2.6;
      screenShake = 0.25;

      for (const side of [-1, 1]) {
        for (let i = 0; i < countPerSide; i++) {
          const kind: EnemyKind =
            i === 0
              ? 'ROOSTER_JET'
              : i % 2 === 1
                ? 'LASER_COCKATRICE'
                : 'CRYO_LAYER';
          const profile = getEnemyProfile(kind)!;
          const maxHp = Math.round(profile.baseHp * hpScale);
          const tx = side === -1 ? 140 + i * 78 : W - 140 - i * 78;
          const ty = 115 + (i % 2) * 58;

          enemies.push({
            id: `ambush_${waveNum}_${side}_${i}_${Date.now()}`,
            kind,
            name: profile.name,
            x: side === -1 ? -60 - i * 45 : W + 60 + i * 45,
            y: 70 + i * 35,
            targetX: tx,
            targetY: ty,
            vx: 0,
            vy: 0,
            radius: 24,
            hp: maxHp,
            maxHp,
            armor: profile.armor,
            isBoss: false,
            phase: 0,
            shootTimer: 0.9 + Math.random() * 1.5,
            animPhase: i * 0.8 + (side === 1 ? 1.5 : 0),
            slowTimer: 0,
            burnTimer: 0,
            hitFlash: 0,
            diveState: 'FORMATION',
            diveTimer: 2.2 + Math.random() * 3.0,
            formationStyle: 'SINE_CONVOY',
          });
        }
      }
    };

    const spawnWave = (waveNum: number) => {
      enemies.length = 0;
      tacticalProps.length = 0;
      cryoZones.length = 0;
      ambushSpawned = false;
      const isBossWave = waveNum % 3 === 0;

      if (isBossWave) {
        const isEmperor = waveNum % 6 === 0;
        const bossKind: EnemyKind = isEmperor ? 'BOSS_EMPEROR' : 'BOSS_DREADNOUGHT';
        const profile = getEnemyProfile(bossKind)!;
        const scale = 1 + (waveNum - 3) * 0.22;
        const bossHp = Math.round(profile.baseHp * scale);

        currentBannerText = `CẢNH BÁO TRÙM: ${profile.name.toUpperCase()}`;
        bannerTimer = 3.5;

        enemies.push({
          id: `boss_${waveNum}`,
          kind: bossKind,
          name: profile.name,
          x: W / 2,
          y: -90,
          targetX: W / 2,
          targetY: 145,
          vx: 110,
          vy: 0,
          radius: isEmperor ? 62 : 54,
          hp: bossHp,
          maxHp: bossHp,
          armor: profile.armor,
          isBoss: true,
          phase: 1,
          shootTimer: 1.4,
          animPhase: 0,
          slowTimer: 0,
          burnTimer: 0,
          hitFlash: 0,
          leftWingHp: Math.round(bossHp * 0.28),
          rightWingHp: Math.round(bossHp * 0.28),
        });
        initialWaveEnemyCount = 1;
      } else {
        const tacticalTemplates: Array<{
          style: NonNullable<EnemyEntity['formationStyle']>;
          title: string;
        }> = [
          {
            style: 'V_SPEARHEAD',
            title: 'ĐỘI HÌNH MŨI GIÁO V-WEDGE XUNG KÍCH',
          },
          {
            style: 'FORTRESS_PHALANX',
            title: 'PHÁO ĐÀI KHIÊN LIÊN KẾT & BẮN TỈA QUANG TỬ',
          },
          {
            style: 'PINCER_ORBIT',
            title: 'GỌNG KÌM XOÁY KÉP BAO VÂY HAI CÁNH',
          },
          {
            style: 'GALACTIC_RING',
            title: 'VÒNG XOÁY THIÊN HÀ ĐỒNG TÂM',
          },
        ];

        const chosenTemplate =
          tacticalTemplates[(waveNum - 1) % tacticalTemplates.length];
        currentBannerText = `WAVE ${waveNum}: ${chosenTemplate.title}`;
        bannerTimer = 3.0;

        const hpScale = 1 + (waveNum - 1) * 0.22;
        const totalCount = Math.min(28, 12 + waveNum * 2);

        if (chosenTemplate.style === 'GALACTIC_RING') {
          // Concentric rotating galaxy rings around a heavy armored core!
          const centerX = W / 2;
          const centerY = 190;
          for (let idx = 0; idx < totalCount; idx++) {
            const isInner = idx < Math.floor(totalCount * 0.38);
            const ringCount = isInner
              ? Math.floor(totalCount * 0.38)
              : totalCount - Math.floor(totalCount * 0.38);
            const ringIdx = isInner ? idx : idx - Math.floor(totalCount * 0.38);
            const angle = (Math.PI * 2 * ringIdx) / Math.max(1, ringCount);
            const orbitRadius = isInner ? 85 : 165;

            let kind: EnemyKind = 'CHICK_SCOUT';
            if (isInner) {
              kind = ringIdx % 2 === 0 ? 'ARMORED_HEN' : 'LASER_COCKATRICE';
            } else if (ringIdx % 3 === 0) {
              kind = 'ROOSTER_JET';
            } else if (ringIdx % 2 === 0) {
              kind = 'CRYO_LAYER';
            }

            const profile = getEnemyProfile(kind)!;
            const maxHp = Math.round(profile.baseHp * hpScale);
            const tx = centerX + Math.cos(angle) * orbitRadius;
            const ty = centerY + Math.sin(angle) * orbitRadius * 0.62;

            enemies.push({
              id: `enemy_${waveNum}_${idx}`,
              kind,
              name: profile.name,
              x: tx + (idx % 2 === 0 ? -400 : 400),
              y: -70 - idx * 15,
              targetX: tx,
              targetY: ty,
              vx: 0,
              vy: 0,
              radius: kind === 'CHICK_SCOUT' ? 21 : 25,
              hp: maxHp,
              maxHp,
              armor: profile.armor,
              isBoss: false,
              phase: 0,
              shootTimer: 1.4 + Math.random() * 2.5,
              animPhase: idx * 0.4,
              slowTimer: 0,
              burnTimer: 0,
              hitFlash: 0,
              diveState: 'FORMATION',
              diveTimer: 4.0 + Math.random() * 5.0,
              formationStyle: 'GALACTIC_RING',
              orbitAngle: angle,
              orbitRadius,
              orbitCenterX: centerX,
              orbitCenterY: centerY,
              orbitDir: isInner ? -1 : 1,
            });
          }
        } else if (chosenTemplate.style === 'PINCER_ORBIT') {
          // Twin counter-rotating vortex wings on Left & Right flanks!
          for (let idx = 0; idx < totalCount; idx++) {
            const isLeftWing = idx % 2 === 0;
            const groupSize = Math.ceil(totalCount / 2);
            const localIdx = Math.floor(idx / 2);
            const angle = (Math.PI * 2 * localIdx) / Math.max(1, groupSize);
            const centerX = isLeftWing ? W * 0.28 : W * 0.72;
            const centerY = 185;
            const orbitRadius = 110;

            let kind: EnemyKind = 'CHICK_SCOUT';
            if (localIdx === 0) {
              kind = 'ARMORED_HEN';
            } else if (localIdx % 3 === 0) {
              kind = 'ROOSTER_JET';
            } else if (localIdx % 2 === 0) {
              kind = 'LASER_COCKATRICE';
            } else if (waveNum >= 3) {
              kind = 'CRYO_LAYER';
            }

            const profile = getEnemyProfile(kind)!;
            const maxHp = Math.round(profile.baseHp * hpScale);
            const tx = centerX + Math.cos(angle) * orbitRadius;
            const ty = centerY + Math.sin(angle) * orbitRadius * 0.68;

            enemies.push({
              id: `enemy_${waveNum}_${idx}`,
              kind,
              name: profile.name,
              x: isLeftWing ? -120 - localIdx * 35 : W + 120 + localIdx * 35,
              y: 40 + localIdx * 20,
              targetX: tx,
              targetY: ty,
              vx: 0,
              vy: 0,
              radius: kind === 'CHICK_SCOUT' ? 21 : 25,
              hp: maxHp,
              maxHp,
              armor: profile.armor,
              isBoss: false,
              phase: 0,
              shootTimer: 1.3 + Math.random() * 2.6,
              animPhase: idx * 0.45,
              slowTimer: 0,
              burnTimer: 0,
              hitFlash: 0,
              diveState: 'FORMATION',
              diveTimer: 3.5 + Math.random() * 5.0,
              formationStyle: 'PINCER_ORBIT',
              orbitAngle: angle,
              orbitRadius,
              orbitCenterX: centerX,
              orbitCenterY: centerY,
              orbitDir: isLeftWing ? 1 : -1,
            });
          }
        } else {
          // V_SPEARHEAD or FORTRESS_PHALANX
          const rows = Math.min(4, 2 + Math.floor(waveNum / 2));
          const cols = Math.min(9, 6 + Math.floor(waveNum / 2));
          const startX = (W - (cols - 1) * 86) / 2;
          const midCol = (cols - 1) / 2;

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              let kind: EnemyKind = 'CHICK_SCOUT';
              if (chosenTemplate.style === 'FORTRESS_PHALANX') {
                // Front row (bottom row of formation, closest to player) is ARMORED_HEN shield wall!
                // Back rows are snipers & cryo layers protected by the shield wall!
                if (r === rows - 1) {
                  kind = c % 2 === 0 ? 'ARMORED_HEN' : 'CHICK_SCOUT';
                } else if (r === 0) {
                  kind = c % 2 === 0 ? 'LASER_COCKATRICE' : 'CRYO_LAYER';
                } else {
                  kind = c % 3 === 0 ? 'ROOSTER_JET' : 'CRYO_LAYER';
                }
              } else {
                // V_SPEARHEAD: Tip of the spear has Armored Hens, flanks have Rooster Jets
                const distFromCenter = Math.abs(c - midCol);
                if (distFromCenter <= 1 && r >= rows - 2 && waveNum >= 2) {
                  kind = 'ARMORED_HEN';
                } else if (distFromCenter >= midCol - 1 && waveNum >= 2) {
                  kind = 'ROOSTER_JET';
                } else if (r === 0 && waveNum >= 2) {
                  kind = c % 2 === 0 ? 'LASER_COCKATRICE' : 'CRYO_LAYER';
                }
              }

              const profile = getEnemyProfile(kind)!;
              const maxHp = Math.round(profile.baseHp * hpScale);
              const tx = startX + c * 86;
              // V_SPEARHEAD pushes the center columns deeper down into a dramatic chevron V!
              const vOffset =
                chosenTemplate.style === 'V_SPEARHEAD'
                  ? (midCol - Math.abs(c - midCol)) * 26
                  : 0;
              const ty = 85 + r * 64 + vOffset;

              enemies.push({
                id: `enemy_${waveNum}_${r}_${c}`,
                kind,
                name: profile.name,
                x: tx + (r % 2 === 0 ? -360 : 360),
                y: -60 - r * 45,
                targetX: tx,
                targetY: ty,
                vx: 0,
                vy: 0,
                radius: kind === 'CHICK_SCOUT' ? 21 : 25,
                hp: maxHp,
                maxHp,
                armor: profile.armor,
                isBoss: false,
                phase: 0,
                shootTimer: 1.2 + Math.random() * 2.8,
                animPhase: (r * cols + c) * 0.45,
                slowTimer: 0,
                burnTimer: 0,
                hitFlash: 0,
                diveState: 'FORMATION',
                diveTimer: 3.5 + Math.random() * 5.5,
                formationStyle: chosenTemplate.style,
              });
            }
          }
        }
        initialWaveEnemyCount = enemies.length;
      }
    };

    spawnWave(propsRef.current.wave);

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      floatingText?: string,
      withShockwave = false,
      shockRadius = 48
    ) => {
      if (floatingText) {
        particles.push({
          x,
          y: y - 12,
          vx: 0,
          vy: -42,
          size: 0,
          color,
          alpha: 1,
          decay: 0.85,
          text: floatingText,
        });
      }
      if (withShockwave) {
        shockwaves.push({
          x,
          y,
          radius: 8,
          maxRadius: shockRadius,
          color,
          alpha: 0.9,
          lineWidth: 2.5,
          hexagonal: shockRadius > 60,
        });
      }
      const MAX_PARTICLES = 180;
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) break;
        const angle = Math.random() * Math.PI * 2;
        const isStreak = i % 2 === 0;
        const isShard = i % 5 === 0;
        const speed = isStreak
          ? Math.random() * 220 + 70
          : Math.random() * 140 + 30;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: isStreak ? Math.random() * 2 + 1.2 : Math.random() * 3.4 + 1.5,
          color: i % 4 === 0 ? '#FFFFFF' : color,
          alpha: 1,
          decay: Math.random() * 1.5 + 0.9,
          kind: isShard ? 'SHARD' : isStreak ? 'STREAK' : 'ORB',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
        });
      }
    };

    const applyDamageToShip = (rawDamage: number, isCollision = false) => {
      if (ship.invulnerableTimer > 0) return;
      ship.shieldRegenDelay = 3.2;
      ship.comboCount = 0;
      ship.comboTimer = 0;
      screenShake = 0.32;
      soundEngine.playPlayerDamage();
      void hapticMedium();

      // TITAN chassis passive: -20% collision damage
      let dmg =
        isCollision && propsRef.current.chassis.id === 'TITAN'
          ? Math.round(rawDamage * 0.8)
          : rawDamage;

      if (ship.shield > 0) {
        const absorbed = Math.min(ship.shield, dmg);
        ship.shield -= absorbed;
        dmg -= absorbed;
      }
      if (dmg > 0) {
        ship.hp = Math.max(0, ship.hp - dmg);
      }
      ship.invulnerableTimer = 0.75;
      spawnParticles(ship.x, ship.y, '#EF4444', 18, isCollision ? 'VA CHẠM TRỰC DIỆN!' : undefined, true, 64);

      if (ship.hp <= 0) {
        void hapticError();
        propsRef.current.onGameOver();
      }
    };

    const activateOverdriveNova = () => {
      if (ship.overdriveTimer > 0) return;
      if (ship.overdriveEnergy < 100 && ship.heat < 75) return;

      ship.overdriveEnergy = 0;
      ship.heat = 0;
      ship.overheated = false;
      ship.overdriveTimer = 6.0;
      screenShake = 0.45;
      soundEngine.playOverdriveNova();
      void hapticHeavy();

      shockwaves.push({
        x: ship.x,
        y: ship.y,
        radius: 20,
        maxRadius: 560,
        color: '#F59E0B',
        alpha: 1,
        lineWidth: 4.5,
        hexagonal: true,
      });
      shockwaves.push({
        x: ship.x,
        y: ship.y,
        radius: 10,
        maxRadius: 380,
        color: '#38BDF8',
        alpha: 0.9,
        lineWidth: 3,
        hexagonal: false,
      });

      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (projectiles[i].isEnemy) {
          spawnParticles(projectiles[i].x, projectiles[i].y, '#F59E0B', 5, undefined, true, 32);
          projectiles.splice(i, 1);
        }
      }
      for (const enemy of enemies) {
        enemy.hp -= 55;
        enemy.hitFlash = 0.22;
      }
      spawnParticles(ship.x, ship.y, '#F59E0B', 38, 'SIÊU QUÁ NHIỆT OVERDRIVE!', true, 160);
    };

    triggerOverdriveRef.current = activateOverdriveNova;

    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'w' || k === 'a' || k === 's' || k === 'd' || e.key.startsWith('Arrow')) {
        usingMouse = false;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        activateOverdriveNova();
      }
      if (k === 'c') {
        setAutoFire((prev) => !prev);
      }
      if (k === 'p' || e.key === 'Escape') {
        propsRef.current.onTogglePause();
      }
      if (k === 'f' && pendingSwapRef.current) {
        handleAcceptPendingSwap();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    let cachedRect = canvas.getBoundingClientRect();
    const refreshCanvasRect = () => {
      resizeBackingStore();
      cachedRect = canvas.getBoundingClientRect();
    };

    let activeTouchId: number | null = null;
    const resizeObserver = new ResizeObserver(refreshCanvasRect);
    resizeObserver.observe(canvas);

    const updatePointerCoords = (clientX: number, clientY: number, isTouch = false) => {
      const point = mapPointerToPlayfield(clientX, clientY, cachedRect, W, H, isTouch);
      if (!point) return;
      ship.targetX = point.x;
      ship.targetY = point.y;
      usingMouse = true;
    };

    const handleMouseMove = (e: MouseEvent) => {
      updatePointerCoords(e.clientX, e.clientY);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (activeTouchId !== null || e.changedTouches.length === 0) return;
      e.preventDefault();
      const touch = e.changedTouches[0];
      activeTouchId = touch.identifier;
      refreshCanvasRect();
      updatePointerCoords(touch.clientX, touch.clientY, true);
      isMouseDown = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = Array.from(e.touches).find((item) => item.identifier === activeTouchId);
      if (!touch) return;
      e.preventDefault();
      updatePointerCoords(touch.clientX, touch.clientY, true);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (Array.from(e.changedTouches).some((item) => item.identifier === activeTouchId)) {
        activeTouchId = null;
        isMouseDown = false;
      }
    };

    const releaseInputs = () => {
      activeTouchId = null;
      isMouseDown = false;
      for (const key of Object.keys(keys)) keys[key] = false;
      setTractorHold(false);
    };

    const handleMouseDown = (e: MouseEvent) => {
      refreshCanvasRect();
      if (e.button === 0) isMouseDown = true;
      if (e.button === 2) {
        e.preventDefault();
        activateOverdriveNova();
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) isMouseDown = false;
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    const handleVisibilityChange = () => {
      if (document.hidden) releaseInputs();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', releaseInputs);
    window.addEventListener('resize', refreshCanvasRect);
    window.addEventListener('orientationchange', refreshCanvasRect);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd);
    canvas.addEventListener('touchcancel', handleTouchEnd);
    canvas.addEventListener('contextmenu', handleContextMenu);

    let lastTime = performance.now();
    let animId = 0;
    let elapsedTotal = 0;
    let hudSyncAccumulator = 0;

    const handleEnemyDestroyed = (enemy: EnemyEntity) => {
      soundEngine.playChickenDefeat(enemy.isBoss);
      if (enemy.isBoss) {
        screenShake = 0.55;
        void hapticHeavy();
      }

      // Increment Combo Streak
      ship.comboCount += 1;
      ship.comboTimer = 5.5;
      const comboMult = Math.min(3.5, 1 + Math.floor(ship.comboCount / 3) * 0.25);

      spawnParticles(
        enemy.x,
        enemy.y,
        enemy.isBoss ? '#EF4444' : '#F59E0B',
        enemy.isBoss ? 56 : 20,
        comboMult > 1.2 ? `x${comboMult.toFixed(2)} COMBO!` : undefined,
        true,
        enemy.isBoss ? 180 : 54
      );

      const profile = getEnemyProfile(enemy.kind);
      const dropChance = profile ? profile.dropChance : 0.25;

      drops.push({
        id: `drop_drum_${Date.now()}_${Math.random()}`,
        kind: 'DRUMSTICK',
        x: enemy.x + (Math.random() - 0.5) * 20,
        y: enemy.y,
        vx: (Math.random() - 0.5) * 45,
        vy: 65 + Math.random() * 35,
        radius: 13,
        healAmount: 8,
        scrapAmount: 6,
        life: 0,
        maxLife: 14,
        magnetized: false,
      });

      if (enemy.isBoss || Math.random() < dropChance) {
        const part = generateRandomSalvageDrop(propsRef.current.wave, enemy.isBoss);
        drops.push({
          id: `drop_part_${part.id}`,
          kind: 'SALVAGE_PART',
          x: enemy.x,
          y: enemy.y,
          vx: (Math.random() - 0.5) * 35,
          vy: 52,
          radius: 17,
          part,
          life: 0,
          maxLife: 18,
          magnetized: false,
        });
      }

      const baseScore = enemy.isBoss ? 1500 : 120 + propsRef.current.wave * 15;
      const scoreGain = Math.round(baseScore * comboMult);
      const scrapGain = enemy.isBoss ? 85 : 8;
      propsRef.current.onScoreAndScrapChange(scoreGain, scrapGain, 1);
    };

    const fireShipWeapons = (nowMs: number) => {
      const { loadout: curLoadout, metrics: curMetrics, chassis: curChassis } = propsRef.current;
      const inGoldenZone = ship.heat >= 75 && ship.heat <= 98 && !ship.overheated;
      const isOverdrive = ship.overdriveTimer > 0;
      const isEmpowered = inGoldenZone || isOverdrive || curMetrics.activeSynergies.length > 0;

      let interval = curMetrics.fireIntervalMs;
      if (inGoldenZone) {
        interval *= curChassis.id === 'VALKYRIE' ? 0.65 : 0.75;
      }
      if (isOverdrive) {
        interval *= 0.6;
      }

      if (nowMs - ship.lastShotTime < interval) return;
      ship.lastShotTime = nowMs;
      ship.timeSinceLastFire = 0;

      if (!isOverdrive) {
        const heatAdd = curLoadout.primaryWeapon.element === 'CRYO' ? 3.2 : 4.2;
        ship.heat = Math.min(100, ship.heat + heatAdd);
        if (inGoldenZone) {
          ship.overdriveEnergy = Math.min(100, ship.overdriveEnergy + 2.2);
        }
        if (ship.heat >= 100) {
          ship.overheated = true;
          spawnParticles(ship.x, ship.y - 20, '#EF4444', 12, 'QUÁ NHIỆT VŨ KHÍ!', true, 45);
        }
      }

      const synIds = synIdsRef.current;
      const hasTempestArc = synIds.has('syn_plasma_volt');
      const hasThermalShock = synIds.has('syn_plasma_cryo');
      const hasSolarLance = synIds.has('syn_plasma_laser');
      const hasRailgun = synIds.has('syn_volt_laser');
      const hasPrismShatter = synIds.has('syn_cryo_laser');

      const bonusMult =
        (inGoldenZone ? 1.25 : 1) *
        (isOverdrive ? 1.35 : 1) *
        (curLoadout.reactorCore?.element === 'PLASMA' && ship.heat > 70 ? 1.25 : 1);

      const mainElem = curLoadout.primaryWeapon.element;
      const mainColor = ELEMENT_META[mainElem].color;
      const secondarySynColor =
        curMetrics.activeSynergies.length > 0
          ? curMetrics.activeSynergies[0].accentHex
          : isOverdrive
            ? '#FDE047'
            : undefined;
      const mainDmg = Math.round(curLoadout.primaryWeapon.damageBonus * bonusMult);
      const extraPierce =
        (mainElem === 'LASER' ? 2 : 0) +
        (curLoadout.leftWingModule?.element === 'LASER' ? 1 : 0) +
        (hasSolarLance ? 1 : 0);
      const chainCount =
        (mainElem === 'VOLT' ? 2 : 0) + (hasTempestArc ? 2 : 0);

      muzzleFlashes.push({
        x: ship.x,
        y: ship.y - 38,
        radius: isEmpowered ? 18 : 13,
        color: mainColor,
        alpha: 0.95,
        angle: nowMs * 0.02,
      });

      const streamCount = Math.min(
        4,
        1 + Math.floor(curLoadout.primaryWeapon.tier / 2) + (isOverdrive ? 1 : 0)
      );
      const spreadAngles =
        streamCount === 1
          ? [0]
          : streamCount === 2
            ? [-0.06, 0.06]
            : streamCount === 3
              ? [-0.12, 0, 0.12]
              : [-0.16, -0.05, 0.05, 0.16];

      for (const ang of spreadAngles) {
        const speed = mainElem === 'LASER' ? 780 : 600;
        const sx = ship.x + Math.sin(ang) * 18;
        const sy = ship.y - 34;
        projectiles.push({
          id: `p_${nowMs}_${Math.random()}`,
          x: sx,
          y: sy,
          vx: Math.sin(ang) * speed,
          vy: -Math.cos(ang) * speed,
          radius: mainElem === 'PLASMA' ? 6.2 : 4.8,
          damage: mainDmg,
          element: mainElem,
          isEnemy: false,
          pierce: extraPierce,
          homing: hasRailgun && mainElem === 'VOLT',
          chainCount,
          splitOnHit: hasPrismShatter,
          thermalShock: hasThermalShock,
          color: mainColor,
          secondaryColor: secondarySynColor,
          empowered: isEmpowered,
          trail: [{ x: sx, y: sy }],
          phase: Math.random() * 6.28,
          kind: 'PLAYER_SHOT',
        });
      }

      if (curLoadout.leftWingModule) {
        const lw = curLoadout.leftWingModule;
        const lx = ship.x - 31;
        const ly = ship.y - 20;
        muzzleFlashes.push({
          x: lx,
          y: ly,
          radius: 10,
          color: ELEMENT_META[lw.element].color,
          alpha: 0.85,
          angle: -0.4,
        });
        projectiles.push({
          id: `lw_${nowMs}_${Math.random()}`,
          x: lx,
          y: ly,
          vx: -18,
          vy: -560,
          radius: 4.4,
          damage: Math.round(lw.damageBonus * bonusMult),
          element: lw.element,
          isEnemy: false,
          pierce: lw.element === 'LASER' ? 1 : 0,
          homing: hasRailgun || lw.element === 'VOLT',
          chainCount: lw.element === 'VOLT' ? 1 : 0,
          splitOnHit: hasPrismShatter,
          thermalShock: hasThermalShock,
          color: ELEMENT_META[lw.element].color,
          secondaryColor: secondarySynColor,
          empowered: isEmpowered,
          trail: [{ x: lx, y: ly }],
          phase: Math.random() * 6.28,
          kind: 'PLAYER_SHOT',
        });
      }

      if (curLoadout.rightWingModule) {
        const rw = curLoadout.rightWingModule;
        const rx = ship.x + 31;
        const ry = ship.y - 20;
        muzzleFlashes.push({
          x: rx,
          y: ry,
          radius: 10,
          color: ELEMENT_META[rw.element].color,
          alpha: 0.85,
          angle: 0.4,
        });
        projectiles.push({
          id: `rw_${nowMs}_${Math.random()}`,
          x: rx,
          y: ry,
          vx: 18,
          vy: -560,
          radius: 4.4,
          damage: Math.round(rw.damageBonus * bonusMult),
          element: rw.element,
          isEnemy: false,
          pierce: rw.element === 'LASER' ? 1 : 0,
          homing: hasRailgun || rw.element === 'VOLT',
          chainCount: rw.element === 'VOLT' ? 1 : 0,
          splitOnHit: hasPrismShatter,
          thermalShock: hasThermalShock,
          color: ELEMENT_META[rw.element].color,
          secondaryColor: secondarySynColor,
          empowered: isEmpowered,
          trail: [{ x: rx, y: ry }],
          phase: Math.random() * 6.28,
          kind: 'PLAYER_SHOT',
        });
      }

      // Autonomous Reactor Core / Orbiting Drone Pulse Shot (every 2.5 shots)
      if (curLoadout.reactorCore && nowMs - ship.lastCorePulseTime >= interval * 2.4) {
        ship.lastCorePulseTime = nowMs;
        const core = curLoadout.reactorCore;
        const orbitAngle = elapsedTotal * 4.2;
        const cx = core.tier >= 2 ? ship.x + Math.cos(orbitAngle) * 46 : ship.x;
        const cy = core.tier >= 2 ? ship.y + Math.sin(orbitAngle) * 26 : ship.y;
        projectiles.push({
          id: `core_${nowMs}_${Math.random()}`,
          x: cx,
          y: cy,
          vx: 0,
          vy: -640,
          radius: 5,
          damage: Math.round(core.damageBonus * bonusMult * 1.15),
          element: core.element,
          isEnemy: false,
          pierce: core.element === 'LASER' ? 2 : 0,
          homing: true,
          chainCount: core.element === 'VOLT' ? 2 : 0,
          splitOnHit: hasPrismShatter,
          thermalShock: hasThermalShock,
          color: ELEMENT_META[core.element].color,
          secondaryColor: '#FFFFFF',
          empowered: true,
          trail: [{ x: cx, y: cy }],
          phase: Math.random() * 6.28,
          kind: 'PLAYER_SHOT',
        });
      }

      soundEngine.playShoot(mainElem, inGoldenZone);
    };

    const collectSalvagePart = (part: SalvagePart) => {
      soundEngine.playSalvagePickup(true);
      void hapticSuccess();
      const rarityColor = RARITY_META[part.rarity].color;
      if (part.rarity === 'EPIC' || part.rarity === 'RELIC') {
        shockwaves.push({
          x: ship.x, y: ship.y, radius: 5, maxRadius: part.rarity === 'RELIC' ? 95 : 65,
          color: rarityColor, alpha: 0.9, lineWidth: 2, hexagonal: true,
        });
      }
      const curLoadout = propsRef.current.loadout;
      const existing = curLoadout[part.slot];

      if (!existing) {
        const updated = { ...curLoadout, [part.slot]: part };
        propsRef.current.onUpdateLoadout(updated);
        spawnParticles(
          ship.x,
          ship.y - 24,
          rarityColor,
          22,
          `+GẮN MỚI: ${part.name.toUpperCase()}!`,
          true,
          75
        );
        return;
      }

      if (existing.element === part.element && existing.tier < 5) {
        const nextTier = Math.min(5, existing.tier + 1);
        const evolved: SalvagePart = {
          ...existing,
          tier: nextTier,
          damageBonus: Math.round(existing.damageBonus * 1.24),
          fireRateBonus: Number((existing.fireRateBonus + 0.05).toFixed(2)),
          shieldBonus: existing.shieldBonus + 8,
        };
        const updated = { ...curLoadout, [part.slot]: evolved };
        propsRef.current.onUpdateLoadout(updated);
        spawnParticles(
          ship.x,
          ship.y - 24,
          '#10B981',
          26,
          `TIẾN HÓA ${SLOT_LABELS[part.slot].short.toUpperCase()} CẤP ${nextTier}!`,
          true,
          85
        );
        return;
      }

      propsRef.current.onAddInventoryPart(part);
      setPendingSwapPart(part);
      spawnParticles(
        ship.x,
        ship.y - 24,
        rarityColor,
        18,
        `THU THẬP: ${part.name} (NHẤN [F] ĐỂ GẮN NGAY)`,
        true,
        65
      );
    };

    let wasPaused = false;
    const step = (now: number) => {
      if (propsRef.current.isPaused && !wasPaused) releaseInputs();
      wasPaused = propsRef.current.isPaused;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!propsRef.current.isPaused) {
        elapsedTotal += dt;
        const { metrics: curMetrics, chassis: curChassis } = propsRef.current;

        ship.hp = Math.min(ship.hp, curMetrics.maxHp);
        ship.shield = Math.min(ship.shield, curMetrics.maxShield);

        if (bannerTimer > 0) bannerTimer -= dt;
        if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 1.8);
        if (ship.overdriveTimer > 0) ship.overdriveTimer = Math.max(0, ship.overdriveTimer - dt);
        if (ship.invulnerableTimer > 0) ship.invulnerableTimer = Math.max(0, ship.invulnerableTimer - dt);
        if (ship.comboTimer > 0) {
          ship.comboTimer -= dt;
          if (ship.comboTimer <= 0) ship.comboCount = 0;
        }

        if (ship.shieldRegenDelay > 0) {
          ship.shieldRegenDelay -= dt;
        } else if (ship.shield < curMetrics.maxShield) {
          const regenRate =
            (curChassis.id === 'TITAN' ? 7.5 : 4.5) +
            propsRef.current.hullUpgrades.shieldLevel * 1.2;
          ship.shield = Math.min(curMetrics.maxShield, ship.shield + regenRate * dt);
        }

        // Check if ship is inside any Cryo Frost Hazard Zone
        let shipInCryoZone = false;
        for (let z = cryoZones.length - 1; z >= 0; z--) {
          const cz = cryoZones[z];
          cz.life += dt;
          if (cz.life >= cz.maxLife) {
            cryoZones.splice(z, 1);
            continue;
          }
          if (Math.hypot(ship.x - cz.x, ship.y - cz.y) < cz.radius) {
            shipInCryoZone = true;
          }
        }

        const prevX = ship.x;
        const cryoMoveMult = shipInCryoZone ? 0.64 : 1.0;
        const moveSpeed = 410 * curChassis.baseSpeed * cryoMoveMult;
        let dx = 0;
        let dy = 0;
        if (keys['a'] || keys['arrowleft']) dx -= 1;
        if (keys['d'] || keys['arrowright']) dx += 1;
        if (keys['w'] || keys['arrowup']) dy -= 1;
        if (keys['s'] || keys['arrowdown']) dy += 1;

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          ship.x = Math.max(38, Math.min(W - 38, ship.x + (dx / len) * moveSpeed * dt));
          ship.y = Math.max(85, Math.min(H - 38, ship.y + (dy / len) * moveSpeed * dt));
          ship.targetX = ship.x;
          ship.targetY = ship.y;
        } else if (usingMouse) {
          const mouseLerp = (shipInCryoZone ? 9.5 : 16) * dt;
          ship.x += (ship.targetX - ship.x) * Math.min(1, mouseLerp);
          ship.y += (ship.targetY - ship.y) * Math.min(1, mouseLerp);
        }

        const horizVel = (ship.x - prevX) / Math.max(0.001, dt);
        const targetBank = Math.max(-0.28, Math.min(0.28, horizVel / 950));
        ship.bankAngle += (targetBank - ship.bankAngle) * Math.min(1, dt * 14);

        const holdingTractorKey = keys['shift'] || keys['e'] || tractorHoldRef.current;
        const wantsToFire =
          (isMouseDown || keys['j'] || keys['z'] || autoFireRef.current) && !holdingTractorKey;

        // Standing inside a Cryo Frost Zone cools weapons 30% faster (tactical risk-reward!)
        const cryoCoolBonus = shipInCryoZone ? 1.3 : 1.0;

        if (wantsToFire && !ship.overheated) {
          fireShipWeapons(now);
          if (shipInCryoZone) {
            ship.heat = Math.max(0, ship.heat - curMetrics.coolingRate * 0.25 * dt);
          }
        } else {
          ship.timeSinceLastFire += dt;
          const coolFactor =
            (ship.overheated ? 1.15 : ship.timeSinceLastFire > 0.35 ? 1.55 : 1.0) *
            cryoCoolBonus;
          ship.heat = Math.max(0, ship.heat - curMetrics.coolingRate * coolFactor * dt);
          if (ship.overheated && ship.heat <= 20) {
            ship.overheated = false;
          }
        }

        const isTractorActive =
          holdingTractorKey || ship.timeSinceLastFire >= 0.4 || ship.overdriveTimer > 0;

        const hasCryoStasis = curMetrics.activeSynergies.some((s) => s.id === 'syn_volt_cryo');

        // Spawn Tactical Battlefield Objects (Explosive Plasma Barrels & Supply Beacons)
        nextPropTimer -= dt;
        if (nextPropTimer <= 0 && tacticalProps.length < 2 && enemies.length > 0) {
          nextPropTimer = 9.0 + Math.random() * 4.5;
          const fromLeft = Math.random() < 0.5;
          const isBarrel = Math.random() < 0.65;
          const propHp = isBarrel ? 38 + propsRef.current.wave * 8 : 50 + propsRef.current.wave * 10;
          tacticalProps.push({
            id: `prop_${now}_${Math.random()}`,
            kind: isBarrel ? 'PLASMA_BARREL' : 'SUPPLY_BEACON',
            x: fromLeft ? -36 : W + 36,
            y: 155 + Math.random() * 145,
            vx: fromLeft ? 58 + Math.random() * 24 : -(58 + Math.random() * 24),
            vy: Math.sin(now * 0.001) * 12,
            radius: 22,
            hp: propHp,
            maxHp: propHp,
            rot: 0,
            hitFlash: 0,
          });
        }

        // Update Tactical Battlefield Objects
        for (let pIdx = tacticalProps.length - 1; pIdx >= 0; pIdx--) {
          const tp = tacticalProps[pIdx];
          tp.x += tp.vx * dt;
          tp.y += Math.sin(elapsedTotal * 2 + pIdx) * 14 * dt;
          tp.rot += dt * 1.4;
          if (tp.hitFlash > 0) tp.hitFlash = Math.max(0, tp.hitFlash - dt);
          if (tp.x < -80 || tp.x > W + 80) {
            tacticalProps.splice(pIdx, 1);
          }
        }

        // Mid-Wave Reinforcement Ambush Check (Waves >= 2, non-boss)
        if (
          !ambushSpawned &&
          propsRef.current.wave >= 2 &&
          propsRef.current.wave % 3 !== 0 &&
          initialWaveEnemyCount >= 8 &&
          enemies.length > 0 &&
          enemies.length <= Math.floor(initialWaveEnemyCount * 0.42)
        ) {
          spawnReinforcementAmbush(propsRef.current.wave);
        }

        // Recompute ARMORED_HEN Tactical Shield Link Network
        shieldLinks.length = 0;
        for (const e of enemies) {
          e.shieldLinked = false;
        }
        for (let hi = 0; hi < enemies.length; hi++) {
          const hen = enemies[hi];
          if (hen.kind !== 'ARMORED_HEN' || hen.isBoss) continue;
          let linksFromThisHen = 0;
          for (const ally of enemies) {
            if (ally.id === hen.id || ally.isBoss || ally.kind === 'ARMORED_HEN') continue;
            const d = Math.hypot(ally.x - hen.x, ally.y - hen.y);
            if (d < 155) {
              ally.shieldLinked = true;
              shieldLinks.push({ x1: hen.x, y1: hen.y, x2: ally.x, y2: ally.y });
              linksFromThisHen++;
              if (linksFromThisHen >= 3) break;
            }
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
          if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (e.burnTimer > 0) {
            e.burnTimer = Math.max(0, e.burnTimer - dt);
            e.hp -= 14 * dt;
            if (e.hp <= 0) {
              handleEnemyDestroyed(e);
              enemies.splice(i, 1);
              continue;
            }
          }

          const speedFactor = e.slowTimer > 0 ? 0.55 : 1;

          // Advance dynamic formation coordinates for GALACTIC_RING, PINCER_ORBIT, SINE_CONVOY
          if (
            (e.formationStyle === 'GALACTIC_RING' || e.formationStyle === 'PINCER_ORBIT') &&
            e.orbitAngle !== undefined &&
            e.orbitRadius !== undefined &&
            e.orbitCenterX !== undefined &&
            e.orbitCenterY !== undefined
          ) {
            e.orbitAngle += (e.orbitDir || 1) * 0.62 * speedFactor * dt;
            const aspectY = e.formationStyle === 'GALACTIC_RING' ? 0.62 : 0.68;
            e.targetX = e.orbitCenterX + Math.cos(e.orbitAngle) * e.orbitRadius;
            e.targetY = e.orbitCenterY + Math.sin(e.orbitAngle) * e.orbitRadius * aspectY;
          } else if (e.formationStyle === 'SINE_CONVOY') {
            e.targetY = 115 + Math.sin(elapsedTotal * 3.0 + e.animPhase) * 44;
          }

          if (e.isBoss) {
            e.y += (e.targetY - e.y) * Math.min(1, dt * 3);
            e.x += e.vx * speedFactor * dt;
            if (e.x < 170) {
              e.x = 170;
              e.vx = Math.abs(e.vx);
            } else if (e.x > W - 170) {
              e.x = W - 170;
              e.vx = -Math.abs(e.vx);
            }
          } else if (e.kind === 'ROOSTER_JET') {
            // Kamikaze Dive-Run State Machine for Rooster Jet!
            e.diveTimer = (e.diveTimer ?? 4) - dt * speedFactor;
            if (e.diveState === 'FORMATION' || !e.diveState) {
              const swayX = Math.sin(elapsedTotal * 2.1 + e.animPhase) * 32;
              const swayY = Math.cos(elapsedTotal * 1.6 + e.animPhase) * 12;
              e.x += (e.targetX + swayX - e.x) * Math.min(1, dt * 4.5 * speedFactor);
              e.y += (e.targetY + swayY - e.y) * Math.min(1, dt * 4.5 * speedFactor);

              if ((e.diveTimer ?? 0) <= 0) {
                e.diveState = 'TELEGRAPH';
                e.diveTimer = 0.65;
                e.diveTargetX = ship.x;
                e.diveTargetY = ship.y;
                spawnParticles(e.x, e.y, '#F97316', 6, '!');
              }
            } else if (e.diveState === 'TELEGRAPH') {
              e.x += (Math.random() - 0.5) * 4;
              if ((e.diveTimer ?? 0) <= 0) {
                e.diveState = 'DIVING';
                const ang = Math.atan2((e.diveTargetY ?? H) - e.y, (e.diveTargetX ?? W / 2) - e.x);
                e.vx = Math.cos(ang) * 390;
                e.vy = Math.sin(ang) * 390;
              }
            } else if (e.diveState === 'DIVING') {
              e.x += e.vx * speedFactor * dt;
              e.y += e.vy * speedFactor * dt;
              if (e.y > H - 45) {
                e.diveState = 'RETURNING';
              }
            } else if (e.diveState === 'RETURNING') {
              e.x += (e.targetX - e.x) * Math.min(1, dt * 5);
              e.y += (e.targetY - e.y) * Math.min(1, dt * 5);
              if (Math.hypot(e.targetX - e.x, e.targetY - e.y) < 18) {
                e.diveState = 'FORMATION';
                e.diveTimer = 5 + Math.random() * 4;
              }
            }
          } else {
            const swayX =
              e.formationStyle === 'GALACTIC_RING' || e.formationStyle === 'PINCER_ORBIT'
                ? 0
                : Math.sin(elapsedTotal * 2.1 + e.animPhase) * 32;
            const swayY =
              e.formationStyle === 'GALACTIC_RING' || e.formationStyle === 'PINCER_ORBIT'
                ? 0
                : Math.cos(elapsedTotal * 1.6 + e.animPhase) * 12;
            const destX = e.targetX + swayX;
            const destY = e.targetY + swayY;
            e.x += (destX - e.x) * Math.min(1, dt * 4.5 * speedFactor);
            e.y += (destY - e.y) * Math.min(1, dt * 4.5 * speedFactor);
          }

          // Check Direct Physical Collision between Enemy and Player Ship
          if (Math.hypot(e.x - ship.x, e.y - ship.y) < e.radius + 22) {
            applyDamageToShip(24, true);
            if (!e.isBoss) {
              e.hp -= 45;
              if (e.hp <= 0) {
                handleEnemyDestroyed(e);
                enemies.splice(i, 1);
                continue;
              }
            }
          }

          // Trigger Boss Enrage Phase 2 once HP drops below 50%
          if (e.isBoss && e.hp <= e.maxHp * 0.5 && e.phase < 100) {
            e.phase += 100;
            e.vx *= 1.35;
            screenShake = 0.45;
            spawnParticles(
              e.x,
              e.y,
              '#EF4444',
              36,
              'CẢNH BÁO: TRÙM KÍCH HOẠT PHASE 2 QUÁ TẢI!',
              true,
              150
            );
          }

          // Handle LASER_COCKATRICE Sniper Lock-On Telegraph countdown
          if (e.kind === 'LASER_COCKATRICE' && (e.sniperChargeTimer ?? 0) > 0) {
            e.sniperChargeTimer = (e.sniperChargeTimer ?? 0) - dt * speedFactor;
            if ((e.sniperChargeTimer ?? 0) <= 0) {
              e.sniperChargeTimer = 0;
              const aimAng = Math.atan2(
                (e.sniperTargetY ?? ship.y) - (e.y + e.radius),
                (e.sniperTargetX ?? ship.x) - e.x
              );
              muzzleFlashes.push({
                x: e.x,
                y: e.y + e.radius,
                radius: 14,
                color: '#10B981',
                alpha: 0.95,
                angle: aimAng,
              });
              projectiles.push({
                id: `sniper_lance_${now}_${e.id}`,
                x: e.x,
                y: e.y + e.radius,
                vx: Math.cos(aimAng) * 410,
                vy: Math.sin(aimAng) * 410,
                radius: 6.5,
                damage: 18 + propsRef.current.wave * 2,
                element: 'LASER',
                isEnemy: true,
                pierce: 0,
                homing: false,
                chainCount: 0,
                splitOnHit: false,
                thermalShock: false,
                color: '#10B981',
                kind: 'LASER_EGG',
              });
            }
            continue;
          }

          e.shootTimer -= dt * speedFactor * (hasCryoStasis ? 0.6 : 1);
          if (e.shootTimer <= 0) {
            if (e.isBoss) {
              const isEnraged = e.hp <= e.maxHp * 0.5;
              const isEmperor = e.kind === 'BOSS_EMPEROR';
              e.shootTimer = isEnraged ? 0.78 : 1.05;

              const patternIndex = e.phase % 4;
              e.phase += 1;

              if (patternIndex === 0) {
                // Pattern 1: Radial Egg Fan Nova
                const eggCount = isEmperor ? (isEnraged ? 9 : 7) : isEnraged ? 7 : 5;
                for (let k = 0; k < eggCount; k++) {
                  const angle = -0.62 + (1.24 / (eggCount - 1)) * k;
                  projectiles.push({
                    id: `b_egg_${now}_${k}`,
                    x: e.x + Math.sin(angle) * 35,
                    y: e.y + 40,
                    vx: Math.sin(angle) * 220,
                    vy: Math.cos(angle) * 240,
                    radius: 7,
                    damage: 18,
                    element: 'PLASMA',
                    isEnemy: true,
                    pierce: 0,
                    homing: false,
                    chainCount: 0,
                    splitOnHit: false,
                    thermalShock: false,
                    color: '#F59E0B',
                    kind: 'EGG',
                  });
                }
              } else if (patternIndex === 1) {
                // Pattern 2: Detachable Siege Wing Turret Salvo (Only fires from intact wings!)
                const wingOffsets: number[] = [];
                if ((e.leftWingHp ?? 0) > 0) wingOffsets.push(-e.radius - 22);
                if ((e.rightWingHp ?? 0) > 0) wingOffsets.push(e.radius + 22);

                if (wingOffsets.length > 0) {
                  for (const wx of wingOffsets) {
                    const originX = e.x + wx;
                    const originY = e.y + 24;
                    const aimAngle = Math.atan2(ship.y - originY, ship.x - originX);
                    muzzleFlashes.push({
                      x: originX,
                      y: originY,
                      radius: 14,
                      color: isEmperor ? '#10B981' : '#EF4444',
                      alpha: 0.9,
                      angle: aimAngle,
                    });
                    for (const spread of [-0.1, 0.1]) {
                      projectiles.push({
                        id: `b_wing_${now}_${wx}_${spread}`,
                        x: originX,
                        y: originY,
                        vx: Math.cos(aimAngle + spread) * 310,
                        vy: Math.sin(aimAngle + spread) * 310,
                        radius: 6.5,
                        damage: 20,
                        element: isEmperor ? 'LASER' : 'PLASMA',
                        isEnemy: true,
                        pierce: 0,
                        homing: false,
                        chainCount: 0,
                        splitOnHit: false,
                        thermalShock: false,
                        color: isEmperor ? '#10B981' : '#EF4444',
                        kind: 'LASER_EGG',
                      });
                    }
                  }
                } else {
                  // Both wings destroyed: fallback weak center shot
                  projectiles.push({
                    id: `b_fallback_${now}`,
                    x: e.x,
                    y: e.y + 42,
                    vx: 0,
                    vy: 250,
                    radius: 7,
                    damage: 16,
                    element: 'PLASMA',
                    isEnemy: true,
                    pierce: 0,
                    homing: false,
                    chainCount: 0,
                    splitOnHit: false,
                    thermalShock: false,
                    color: '#F59E0B',
                    kind: 'EGG',
                  });
                }
              } else if (patternIndex === 2) {
                // Pattern 3: Cryo Frost Orbs Zoning Curtain
                const orbCount = isEmperor ? 5 : 4;
                for (let k = 0; k < orbCount; k++) {
                  const spread = -0.45 + (0.9 / (orbCount - 1)) * k;
                  projectiles.push({
                    id: `b_cryo_${now}_${k}`,
                    x: e.x + Math.sin(spread) * 40,
                    y: e.y + 38,
                    vx: Math.sin(spread) * 185,
                    vy: Math.cos(spread) * 215,
                    radius: 8,
                    damage: 19,
                    element: 'CRYO',
                    isEnemy: true,
                    pierce: 0,
                    homing: false,
                    chainCount: 0,
                    splitOnHit: false,
                    thermalShock: false,
                    color: '#38BDF8',
                    kind: 'CRYO_GLOBE',
                  });
                }
              } else {
                // Pattern 4: Aimed Beak Quantum / Magma Lance Burst
                const aim = Math.atan2(ship.y - (e.y + 36), ship.x - e.x);
                muzzleFlashes.push({
                  x: e.x,
                  y: e.y + 36,
                  radius: 18,
                  color: isEmperor ? '#FACC15' : '#F97316',
                  alpha: 0.95,
                  angle: aim,
                });
                const lanceSpreads = isEnraged ? [-0.14, 0, 0.14] : [-0.08, 0.08];
                for (const s of lanceSpreads) {
                  projectiles.push({
                    id: `b_lance_${now}_${s}`,
                    x: e.x,
                    y: e.y + 36,
                    vx: Math.cos(aim + s) * 340,
                    vy: Math.sin(aim + s) * 340,
                    radius: 7,
                    damage: 22,
                    element: 'LASER',
                    isEnemy: true,
                    pierce: 0,
                    homing: false,
                    chainCount: 0,
                    splitOnHit: false,
                    thermalShock: false,
                    color: '#10B981',
                    kind: 'LASER_EGG',
                  });
                }
              }
            } else {
              e.shootTimer = 2.6 + Math.random() * 3.4;
              if (Math.random() < 0.45 + propsRef.current.wave * 0.04) {
                if (e.kind === 'LASER_COCKATRICE') {
                  // Initiate Sniper Lock-On Laser Telegraph instead of blind instant firing!
                  e.sniperChargeTimer = 0.72;
                  e.sniperTargetX = ship.x;
                  e.sniperTargetY = ship.y;
                } else {
                  projectiles.push({
                    id: `e_egg_${now}_${e.id}`,
                    x: e.x,
                    y: e.y + e.radius,
                    vx: e.kind === 'ROOSTER_JET' ? (ship.x - e.x) * 0.35 : 0,
                    vy: 195 + propsRef.current.wave * 10,
                    radius: e.kind === 'CRYO_LAYER' ? 7.5 : 6,
                    damage: 14 + propsRef.current.wave * 2,
                    element: e.kind === 'CRYO_LAYER' ? 'CRYO' : 'PLASMA',
                    isEnemy: true,
                    pierce: 0,
                    homing: false,
                    chainCount: 0,
                    splitOnHit: false,
                    thermalShock: false,
                    color: '#FEF3C7',
                    kind: e.kind === 'CRYO_LAYER' ? 'CRYO_GLOBE' : 'EGG',
                  });
                }
              }
            }
          }
        }

        // Update Projectiles & Trails
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];

          if (!p.isEnemy && p.trail) {
            const maxTrail = p.element === 'LASER' ? 9 : 7;
            if (p.trail.length < maxTrail) {
              p.trail.push({ x: p.x, y: p.y });
            } else {
              // Reuse oldest point object to avoid per-frame GC allocation
              const recycled = p.trail.shift()!;
              recycled.x = p.x;
              recycled.y = p.y;
              p.trail.push(recycled);
            }
          }

          if (!p.isEnemy && p.homing && enemies.length > 0) {
            let nearest = enemies[0];
            let minDist = Infinity;
            for (const e of enemies) {
              const d = Math.hypot(e.x - p.x, e.y - p.y);
              if (d < minDist) {
                minDist = d;
                nearest = e;
              }
            }
            const desiredAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
            const speed = Math.hypot(p.vx, p.vy);
            p.vx += (Math.cos(desiredAngle) * speed - p.vx) * Math.min(1, dt * 6);
            p.vy += (Math.sin(desiredAngle) * speed - p.vy) * Math.min(1, dt * 6);
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Enemy CRYO_GLOBE creates a tactical Cryo Frost Hazard Zone in the player's flight lane!
          if (
            p.isEnemy &&
            p.kind === 'CRYO_GLOBE' &&
            p.y >= H - 115 &&
            cryoZones.length < 3
          ) {
            cryoZones.push({
              id: `cz_${now}_${Math.random()}`,
              x: p.x,
              y: p.y,
              radius: 66,
              life: 0,
              maxLife: 3.6,
            });
            spawnParticles(p.x, p.y, '#38BDF8', 10, undefined, true, 55);
            projectiles.splice(i, 1);
            continue;
          }

          if (p.x < -40 || p.x > W + 40 || p.y < -50 || p.y > H + 50) {
            projectiles.splice(i, 1);
            continue;
          }

          if (p.isEnemy) {
            const distToShip = Math.hypot(p.x - ship.x, p.y - ship.y);
            if (distToShip < p.radius + 22 && ship.invulnerableTimer <= 0) {
              projectiles.splice(i, 1);
              applyDamageToShip(p.damage, false);
              if (ship.hp <= 0) return;
            }
          } else {
            let removeProj = false;

            // Check collision with Tactical Battlefield Props (Plasma Barrels & Supply Beacons)
            for (let tpIdx = tacticalProps.length - 1; tpIdx >= 0; tpIdx--) {
              const tp = tacticalProps[tpIdx];
              if (Math.hypot(p.x - tp.x, p.y - tp.y) < tp.radius + p.radius) {
                tp.hp -= p.damage;
                tp.hitFlash = 0.09;
                removeProj = true;
                spawnParticles(p.x, p.y, tp.kind === 'PLASMA_BARREL' ? '#F97316' : '#38BDF8', 5);

                if (tp.hp <= 0) {
                  if (tp.kind === 'PLASMA_BARREL') {
                    // Thermonuclear Chain Explosion! Damages nearby enemies & clears enemy eggs!
                    screenShake = 0.42;
                    soundEngine.playOverdriveNova();
                    void hapticMedium();
                    spawnParticles(
                      tp.x,
                      tp.y,
                      '#F97316',
                      38,
                      '💥 NỔ THÙNG NHIỆT HẠCH DIỆN RỘNG!',
                      true,
                      185
                    );
                    for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
                      const nearE = enemies[eIdx];
                      if (Math.hypot(nearE.x - tp.x, nearE.y - tp.y) < 185 + nearE.radius) {
                        nearE.hp -= 75 + propsRef.current.wave * 10;
                        nearE.burnTimer = 3.0;
                        nearE.hitFlash = 0.2;
                        if (nearE.hp <= 0) {
                          handleEnemyDestroyed(nearE);
                          enemies.splice(eIdx, 1);
                        }
                      }
                    }
                    // Vaporize enemy projectiles within blast radius
                    for (let ep = projectiles.length - 1; ep >= 0; ep--) {
                      if (
                        projectiles[ep].isEnemy &&
                        Math.hypot(projectiles[ep].x - tp.x, projectiles[ep].y - tp.y) < 195
                      ) {
                        projectiles.splice(ep, 1);
                        if (ep < i) i--;
                      }
                    }
                  } else {
                    // SUPPLY_BEACON: Drops guaranteed Salvage Part + restores Shield & Overdrive!
                    soundEngine.playSalvagePickup(true);
                    const bonusPart = generateRandomSalvageDrop(propsRef.current.wave, false);
                    drops.push({
                      id: `beacon_part_${bonusPart.id}`,
                      kind: 'SALVAGE_PART',
                      x: tp.x,
                      y: tp.y,
                      vx: 0,
                      vy: 48,
                      radius: 18,
                      part: bonusPart,
                      life: 0,
                      maxLife: 20,
                      magnetized: true,
                    });
                    ship.shield = Math.min(curMetrics.maxShield, ship.shield + 25);
                    ship.overdriveEnergy = Math.min(100, ship.overdriveEnergy + 30);
                    spawnParticles(
                      tp.x,
                      tp.y,
                      '#38BDF8',
                      28,
                      '🛰️ TIẾP TẾ: +LINH KIỆN · +30% OVERDRIVE!',
                      true,
                      135
                    );
                  }
                  tacticalProps.splice(tpIdx, 1);
                }
                break;
              }
            }

            if (removeProj) {
              projectiles.splice(i, 1);
              continue;
            }

            for (let j = enemies.length - 1; j >= 0; j--) {
              const e = enemies[j];

              // Boss Detachable Wings
              if (e.isBoss) {
                if ((e.leftWingHp ?? 0) > 0) {
                  const lwX = e.x - e.radius - 20;
                  const lwY = e.y;
                  if (Math.hypot(p.x - lwX, p.y - lwY) < 28 + p.radius) {
                    e.leftWingHp = Math.max(0, (e.leftWingHp ?? 0) - p.damage);
                    e.hitFlash = 0.08;
                    removeProj = true;
                    spawnParticles(p.x, p.y, p.color, 6);
                    if (e.leftWingHp === 0) {
                      screenShake = 0.38;
                      const wingPart = generateRandomSalvageDrop(propsRef.current.wave, true);
                      drops.push({
                        id: `boss_lw_${Date.now()}`,
                        kind: 'SALVAGE_PART',
                        x: lwX,
                        y: lwY,
                        vx: -40,
                        vy: 60,
                        radius: 18,
                        part: wingPart,
                        life: 0,
                        maxLife: 20,
                        magnetized: false,
                      });
                      spawnParticles(lwX, lwY, '#F59E0B', 30, 'BẮN RỜI CÁNH PHÁO TRÙM!', true, 120);
                    }
                    break;
                  }
                }
                if ((e.rightWingHp ?? 0) > 0) {
                  const rwX = e.x + e.radius + 20;
                  const rwY = e.y;
                  if (Math.hypot(p.x - rwX, p.y - rwY) < 28 + p.radius) {
                    e.rightWingHp = Math.max(0, (e.rightWingHp ?? 0) - p.damage);
                    e.hitFlash = 0.08;
                    removeProj = true;
                    spawnParticles(p.x, p.y, p.color, 6);
                    if (e.rightWingHp === 0) {
                      screenShake = 0.38;
                      const wingPart = generateRandomSalvageDrop(propsRef.current.wave, true);
                      drops.push({
                        id: `boss_rw_${Date.now()}`,
                        kind: 'SALVAGE_PART',
                        x: rwX,
                        y: rwY,
                        vx: 40,
                        vy: 60,
                        radius: 18,
                        part: wingPart,
                        life: 0,
                        maxLife: 20,
                        magnetized: false,
                      });
                      spawnParticles(rwX, rwY, '#F59E0B', 30, 'BẮN RỜI CÁNH PHÁO TRÙM!', true, 120);
                    }
                    break;
                  }
                }
              }

              const dist = Math.hypot(p.x - e.x, p.y - e.y);
              if (dist < e.radius + p.radius) {
                // Elemental Counter-Play & Shield Link Calculation!
                const effectiveArmor =
                  p.element === 'VOLT' && e.kind === 'ARMORED_HEN' ? 0 : e.armor;
                let effectiveDmg = Math.max(2, p.damage - effectiveArmor);
                let counterCallout: string | undefined;

                if (p.element === 'VOLT' && (e.kind === 'ARMORED_HEN' || e.shieldLinked)) {
                  effectiveDmg = Math.round(effectiveDmg * 1.35);
                  e.shieldLinked = false;
                  if (Math.random() < 0.35) counterCallout = '⚡ KHẮC HỆ: PHÁ GIÁP!';
                } else if (p.element === 'CRYO' && e.kind === 'ROOSTER_JET') {
                  effectiveDmg = Math.round(effectiveDmg * 1.4);
                  if (e.diveState === 'DIVING' || e.diveState === 'TELEGRAPH') {
                    e.diveState = 'RETURNING';
                    counterCallout = '❄️ ĐÓNG BĂNG ĐỘNG CƠ!';
                  }
                } else if (p.element === 'LASER' && e.kind === 'LASER_COCKATRICE') {
                  effectiveDmg = Math.round(effectiveDmg * 1.35);
                  if ((e.sniperChargeTimer ?? 0) > 0) {
                    e.sniperChargeTimer = 0;
                    counterCallout = '💠 NGẮT TIA BẮN TỈA!';
                  }
                } else if (
                  p.element === 'PLASMA' &&
                  (e.kind === 'CRYO_LAYER' || e.kind === 'CHICK_SCOUT')
                ) {
                  effectiveDmg = Math.round(effectiveDmg * 1.3);
                }

                // Shield Link from an adjacent ARMORED_HEN reduces non-VOLT damage by 35%
                if (e.shieldLinked && p.element !== 'VOLT') {
                  effectiveDmg = Math.max(2, Math.round(effectiveDmg * 0.65));
                }

                if (p.thermalShock && e.slowTimer > 0) {
                  effectiveDmg = Math.round(effectiveDmg * 1.45);
                  shockwaves.push({
                    x: e.x,
                    y: e.y,
                    radius: 6,
                    maxRadius: 48,
                    color: '#38BDF8',
                    alpha: 0.85,
                    lineWidth: 2,
                  });
                }

                e.hp -= effectiveDmg;
                e.hitFlash = 0.07;

                if (p.element === 'CRYO') {
                  e.slowTimer = 3.0;
                }
                if (p.element === 'PLASMA' && p.pierce > 0) {
                  e.burnTimer = 2.5;
                }

                if (p.chainCount > 0) {
                  let chainsDone = 0;
                  for (const other of enemies) {
                    if (other.id !== e.id && Math.hypot(other.x - e.x, other.y - e.y) < 185) {
                      other.hp -= Math.round(effectiveDmg * 0.55);
                      other.hitFlash = 0.06;
                      arcs.push({
                        x1: e.x,
                        y1: e.y,
                        x2: other.x,
                        y2: other.y,
                        color: '#FACC15',
                        alpha: 1,
                      });
                      chainsDone++;
                      if (chainsDone >= p.chainCount) break;
                    }
                  }
                }

                if (p.splitOnHit && e.slowTimer > 0) {
                  for (const dir of [-1, 1]) {
                    projectiles.push({
                      id: `shatter_${now}_${Math.random()}`,
                      x: e.x,
                      y: e.y,
                      vx: dir * 280,
                      vy: -250,
                      radius: 3.8,
                      damage: Math.round(effectiveDmg * 0.5),
                      element: 'CRYO',
                      isEnemy: false,
                      pierce: 0,
                      homing: false,
                      chainCount: 0,
                      splitOnHit: false,
                      thermalShock: false,
                      color: '#38BDF8',
                      trail: [{ x: e.x, y: e.y }],
                      kind: 'PLAYER_SHOT',
                    });
                  }
                }

                soundEngine.playChickenHit(e.armor > 0);
                spawnParticles(p.x, p.y, p.color, 6, counterCallout, p.empowered, 28);

                if (e.hp <= 0) {
                  handleEnemyDestroyed(e);
                  enemies.splice(j, 1);
                }

                if (p.pierce > 0) {
                  p.pierce -= 1;
                } else {
                  removeProj = true;
                  break;
                }
              }
            }

            if (removeProj) {
              projectiles.splice(i, 1);
            }
          }
        }

        // Update Floating Drops
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.life += dt;
          if (d.life >= d.maxLife || d.y > H + 40) {
            drops.splice(i, 1);
            continue;
          }

          const distToShip = Math.hypot(ship.x - d.x, ship.y - d.y);
          if (
            (isTractorActive && distToShip < curMetrics.tractorRadius) ||
            distToShip < 62 ||
            d.magnetized
          ) {
            d.magnetized = true;
            const pullSpeed = 520;
            const angle = Math.atan2(ship.y - d.y, ship.x - d.x);
            d.vx = Math.cos(angle) * pullSpeed;
            d.vy = Math.sin(angle) * pullSpeed;
          } else {
            d.vx *= 0.96;
            d.vy = Math.min(115, d.vy + 25 * dt);
          }

          d.x += d.vx * dt;
          d.y += d.vy * dt;

          if (distToShip < d.radius + 26) {
            if (d.kind === 'SALVAGE_PART' && d.part) {
              collectSalvagePart(d.part);
              propsRef.current.onScoreAndScrapChange(250, 12, 0);
            } else if (d.kind === 'DRUMSTICK') {
              soundEngine.playSalvagePickup(false);
              void hapticLight();
              ship.hp = Math.min(curMetrics.maxHp, ship.hp + (d.healAmount || 8));
              ship.overdriveEnergy = Math.min(100, ship.overdriveEnergy + 8);
              propsRef.current.onScoreAndScrapChange(75, d.scrapAmount || 6, 0);
              spawnParticles(ship.x, ship.y, '#FBBF24', 14, '+8 HP · +6 SCRAP', true, 48);
            }
            drops.splice(i, 1);
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.rotation !== undefined && pt.vRot !== undefined) {
            pt.rotation += pt.vRot * dt;
          }
          pt.alpha -= pt.decay * dt;
          if (pt.alpha <= 0) {
            particles[i] = particles[particles.length - 1];
            particles.pop();
          }
        }
        for (let i = arcs.length - 1; i >= 0; i--) {
          arcs[i].alpha -= dt * 5;
          if (arcs[i].alpha <= 0) {
            arcs[i] = arcs[arcs.length - 1];
            arcs.pop();
          }
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8.5);
          sw.alpha -= dt * 2.1;
          if (sw.alpha <= 0) {
            shockwaves[i] = shockwaves[shockwaves.length - 1];
            shockwaves.pop();
          }
        }
        for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
          muzzleFlashes[i].alpha -= dt * 11;
          if (muzzleFlashes[i].alpha <= 0) {
            muzzleFlashes[i] = muzzleFlashes[muzzleFlashes.length - 1];
            muzzleFlashes.pop();
          }
        }

        if (enemies.length === 0 && !waveCompleted) {
          waveClearDelay += dt;
          if (waveClearDelay === dt) {
            for (const d of drops) d.magnetized = true;
          }
          if (waveClearDelay > 1.7) {
            waveCompleted = true;
            void hapticSuccess();
            propsRef.current.onWaveComplete();
            return;
          }
        }

        hudSyncAccumulator += dt;
        if (hudSyncAccumulator >= 0.12) {
          hudSyncAccumulator = 0;
          const comboMult = Math.min(3.5, 1 + Math.floor(ship.comboCount / 3) * 0.25);
          const nextHp = Math.round(ship.hp);
          const nextShield = Math.round(ship.shield);
          const nextHeat = Math.round(ship.heat);
          const nextOd = Math.round(ship.overdriveEnergy);
          const nextOdActive = ship.overdriveTimer > 0;
          const nextBanner = bannerTimer > 0 ? currentBannerText : '';
          setHudState((prev) => {
            if (
              prev.hp === nextHp &&
              prev.maxHp === curMetrics.maxHp &&
              prev.shield === nextShield &&
              prev.maxShield === curMetrics.maxShield &&
              prev.heat === nextHeat &&
              prev.overheated === ship.overheated &&
              prev.overdriveEnergy === nextOd &&
              prev.overdriveActive === nextOdActive &&
              prev.tractorActive === isTractorActive &&
              prev.comboCount === ship.comboCount &&
              prev.enemiesRemaining === enemies.length &&
              prev.recentBanner === nextBanner
            ) {
              return prev;
            }
            return {
              hp: nextHp,
              maxHp: curMetrics.maxHp,
              shield: nextShield,
              maxShield: curMetrics.maxShield,
              heat: nextHeat,
              overheated: ship.overheated,
              overdriveEnergy: nextOd,
              overdriveActive: nextOdActive,
              tractorActive: isTractorActive,
              comboCount: ship.comboCount,
              comboMultiplier: comboMult,
              waveTitle: currentBannerText,
              enemiesRemaining: enemies.length,
              recentBanner: nextBanner,
            };
          });
        }
      }

      // ================= RENDER FRAME =================
      ctx.save();
      if (screenShake > 0) {
        const mag = screenShake * 12;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Single blit of pre-rendered static background + vertical tactical grid
      ctx.drawImage(bgCanvas, 0, 0);

      // Fast starfield rendering using fillRect (identical visual at 0.6-2.4px)
      const isPausedNow = propsRef.current.isPaused;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!isPausedNow) {
          s.y += s.speed * dt;
          if (s.y > H) {
            s.y = 0;
            s.x = Math.random() * W;
          }
        }
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = '#E2E8F0';
        const d = s.size * 2;
        ctx.fillRect(s.x - s.size, s.y - s.size, d, d);
      }
      ctx.globalAlpha = 1;

      // 1. Render Tactical Cryo Frost Hazard Zones on the battlefield floor (cached glow sprite)
      if (cryoZones.length > 0) {
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        for (let i = 0; i < cryoZones.length; i++) {
          const cz = cryoZones[i];
          const fade = Math.min(1, (cz.maxLife - cz.life) / 0.8);
          ctx.globalAlpha = fade * 0.55;
          drawGlowCircle(
            ctx,
            cz.x,
            cz.y,
            cz.radius,
            'rgba(56, 189, 248, 0.42)',
            'rgba(14, 165, 233, 0.18)',
            'rgba(14, 165, 233, 0)',
            0.7
          );
          ctx.beginPath();
          ctx.arc(cz.x, cz.y, cz.radius * 0.9, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 2. Render Tactical Battlefield Objects (Plasma Barrels & Supply Beacons)
      for (const tp of tacticalProps) {
        ctx.save();
        ctx.translate(tp.x, tp.y);
        const isBarrel = tp.kind === 'PLASMA_BARREL';
        const mainCol = isBarrel ? '#F97316' : '#38BDF8';

        ctx.save();
        ctx.rotate(tp.rot);
        ctx.fillStyle = tp.hitFlash > 0 ? '#FFFFFF' : '#0F172A';
        ctx.strokeStyle = mainCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6;
          const rx = Math.cos(a) * tp.radius;
          const ry = Math.sin(a) * tp.radius;
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing core inside prop
        ctx.fillStyle = mainCol;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + Math.sin(elapsedTotal * 8) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Mini label & HP bar above Tactical Prop
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = mainCol;
        ctx.fillText(isBarrel ? 'THÙNG NHIỆT HẠCH' : 'TRẠM TIẾP TẾ', 0, -tp.radius - 10);

        const hpW = 36;
        ctx.fillStyle = '#090D16';
        ctx.fillRect(-hpW / 2, -tp.radius - 6, hpW, 4);
        ctx.fillStyle = mainCol;
        ctx.fillRect(-hpW / 2, -tp.radius - 6, hpW * Math.max(0, tp.hp / tp.maxHp), 4);
        ctx.restore();
      }

      // 3. Render ARMORED_HEN Tactical Shield Link Beams & Protected Ally Halos
      if (shieldLinks.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = -elapsedTotal * 28;
        for (const link of shieldLinks) {
          ctx.beginPath();
          ctx.moveTo(link.x1, link.y1);
          ctx.lineTo(link.x2, link.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Render LASER_COCKATRICE Sniper Lock-On Warning Beams
      for (const e of enemies) {
        if (e.kind === 'LASER_COCKATRICE' && (e.sniperChargeTimer ?? 0) > 0) {
          const tx = e.sniperTargetX ?? ship.x;
          const ty = e.sniperTargetY ?? ship.y;
          ctx.save();
          const pulse = 0.45 + Math.abs(Math.sin(elapsedTotal * 26)) * 0.5;
          ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y + e.radius);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(tx, ty, 16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const d of drops) {
        drawFloatingDrop(ctx, d, elapsedTotal);
      }

      for (const p of projectiles) {
        drawProjectile(ctx, p, elapsedTotal);
      }

      for (const e of enemies) {
        if (e.shieldLinked) {
          ctx.save();
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius + 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        drawCyberChicken(ctx, e, elapsedTotal);
      }

      const isTractorActive =
        keys['shift'] || keys['e'] || tractorHoldRef.current || ship.timeSinceLastFire >= 0.4 || ship.overdriveTimer > 0;
      drawModularShip(
        ctx,
        ship.x,
        ship.y,
        propsRef.current.chassis,
        propsRef.current.loadout,
        ship.shield / Math.max(1, propsRef.current.metrics.maxShield),
        isTractorActive,
        propsRef.current.metrics.tractorRadius,
        ship.overdriveTimer,
        ship.invulnerableTimer,
        elapsedTotal,
        ship.bankAngle
      );

      drawParticlesAndArcs(ctx, particles, arcs, shockwaves, muzzleFlashes);

      // Top-Center Boss Command Telemetry Bar when a Boss is active
      const activeBoss = enemies.find((e) => e.isBoss);
      if (activeBoss) {
        const isEmperor = activeBoss.kind === 'BOSS_EMPEROR';
        const hpRatio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
        const isEnraged = hpRatio <= 0.5;
        const barW = 420;
        const barH = 12;
        const bx = W / 2 - barW / 2;
        const by = 22;

        ctx.save();
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
        ctx.strokeStyle = isEnraged ? '#FACC15' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - 14, by - 14, barW + 28, 44, 8);
        ctx.fill();
        ctx.stroke();

        // Boss Name & Phase Tag
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = isEmperor ? '#FACC15' : '#F97316';
        ctx.fillText(
          `${activeBoss.name.toUpperCase()} ${isEnraged ? '[PHASE 2: QUÁ TẢI]' : '[PHASE 1]'}`,
          bx,
          by - 2
        );

        // Wing Status Telemetry on Right
        ctx.textAlign = 'right';
        const lwAlive = (activeBoss.leftWingHp ?? 0) > 0;
        const rwAlive = (activeBoss.rightWingHp ?? 0) > 0;
        ctx.fillStyle = lwAlive && rwAlive ? '#94A3B8' : '#10B981';
        ctx.fillText(
          `CÁNH TRÁI: ${lwAlive ? 'CÒN' : 'GÃY'} | CÁNH PHẢI: ${rwAlive ? 'CÒN' : 'GÃY'}`,
          bx + barW,
          by - 2
        );

        // Main Segmented Boss HP Track
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(bx, by + 4, barW, barH);

        ctx.fillStyle = getBossHpGradient(ctx, bx, barW, isEmperor, isEnraged);
        ctx.fillRect(bx + 1, by + 5, (barW - 2) * hpRatio, barH - 2);

        // 50% Enrage Phase Threshold Marker
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W / 2, by + 3);
        ctx.lineTo(W / 2, by + 4 + barH + 1);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('blur', releaseInputs);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', refreshCanvasRect);
      window.removeEventListener('orientationchange', refreshCanvasRect);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('touchcancel', handleTouchEnd);
      canvas.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [wave]);

  const inGoldenZone = hudState.heat >= 75 && hudState.heat <= 98 && !hudState.overheated;
  const canOverdrive = hudState.overdriveEnergy >= 100 || hudState.heat >= 75;

  const compactSlotLabels: Record<SlotType, string> = {
    primaryWeapon: 'PHÁO',
    leftWingModule: 'C.TRÁI',
    rightWingModule: 'C.PHẢI',
    reactorCore: 'LÕI',
  };

  const compactElementCodes: Record<string, string> = {
    PLASMA: 'PLAS',
    VOLT: 'VOLT',
    CRYO: 'CRYO',
    LASER: 'LASR',
  };

  return (
    <div className="game-arena-shell w-full max-w-[1440px] h-full mx-auto px-2 sm:px-3 lg:px-4 py-1 lg:py-2 flex flex-col gap-1 lg:gap-2 min-h-0 overflow-hidden">
      {/* High-Clarity Zero-Truncation Top Tactical HUD Bar */}
      <div className="tactical-hud shrink-0 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-2 lg:gap-3.5 bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 sm:px-3 lg:px-4 py-1 lg:py-3 shadow-lg items-center">
        {/* ZONE 1 (Left - 4 Cols): Independent HP & Shield Bars + Wave/Combo Telemetry */}
        <div className="hud-status md:col-span-4 flex flex-col gap-1 lg:gap-2">
          {/* Top Row: Wave, Enemies Remaining & Combo Multiplier */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span className="text-amber-400 font-bold">WAVE {wave}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300 font-semibold">
                ĐỊCH: {hudState.enemiesRemaining}
              </span>
            </div>

            {hudState.comboMultiplier > 1 ? (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono font-bold text-[11px] tabular-nums">
                COMBO x{hudState.comboMultiplier.toFixed(2)}
              </span>
            ) : (
              <span className="text-[11px] font-mono text-slate-400">
                {hudState.tractorActive ? 'NAM CHÂM: BẬT' : 'CHIẾN ĐẤU'}
              </span>
            )}
          </div>

          {/* Side-by-Side Independent HP & Shield Gauges */}
          <div className="grid grid-cols-2 gap-3">
            {/* Hull HP Gauge */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-emerald-400 font-bold">HP</span>
                <span className="text-slate-200 font-semibold">
                  {hudState.hp}/{hudState.maxHp}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.min(100, Math.max(0, (hudState.hp / Math.max(1, hudState.maxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Energy Shield Gauge */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-sky-400 font-bold">KHIÊN</span>
                <span className="text-slate-200 font-semibold">
                  {hudState.shield}/{hudState.maxShield}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-sky-400 h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.min(100, Math.max(0, (hudState.shield / Math.max(1, hudState.maxShield)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ZONE 2 (Middle - 3.5/3 Cols): Weapon Heat Gauge & Interactive Overdrive Charge Bar */}
        <div className="hud-heat md:col-span-3 flex flex-col gap-1 lg:gap-2 border-y md:border-y-0 md:border-x border-slate-800 py-1.5 md:py-0 md:px-2.5 lg:px-3.5">
          {/* Weapon Thermal Gauge */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-bold flex items-center gap-1 font-mono tabular-nums">
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <span>NHIỆT: {hudState.heat}%</span>
              </span>
              <span
                className={`font-mono font-bold text-[10px] ${
                  hudState.overheated
                    ? 'text-red-400'
                    : inGoldenZone
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }`}
              >
                {hudState.overheated
                  ? 'QUÁ NHIỆT!'
                  : inGoldenZone
                    ? 'HOÀNG KIM +25%'
                    : 'VÀNG: 75-98%'}
              </span>
            </div>

            <div className="relative w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                className="absolute top-0 bottom-0 bg-amber-400/30 border-x border-amber-400/70"
                style={{ left: '75%', width: '23%' }}
              />
              <div
                className={`h-full transition-[width] duration-75 ${
                  hudState.overheated
                    ? 'bg-red-500'
                    : inGoldenZone
                      ? 'bg-amber-400'
                      : 'bg-orange-500'
                }`}
                style={{ width: `${hudState.heat}%` }}
              />
            </div>
          </div>

          {/* Interactive Overdrive Charge Progress Button */}
          <button data-ui-button="hud"
            onClick={() => triggerOverdriveRef.current()}
            disabled={!canOverdrive}
            className={`relative w-full h-7 rounded-lg overflow-hidden border text-[11px] font-mono font-bold transition-all flex items-center justify-between px-2.5 cursor-pointer ${
              hudState.overdriveActive
                ? 'border-amber-300 bg-amber-500/30 text-white shadow-sm'
                : canOverdrive
                  ? 'border-amber-400 bg-slate-950 text-amber-300 hover:border-amber-300'
                  : 'border-slate-800 bg-slate-950 text-slate-400 cursor-not-allowed'
            }`}
          >
            {/* Live Background Charge Fill Bar */}
            <div
              className={`absolute inset-y-0 left-0 transition-[width] duration-150 ${
                hudState.overdriveActive
                  ? 'bg-amber-500/45'
                  : canOverdrive
                    ? 'bg-amber-500/30'
                    : 'bg-amber-500/18'
              }`}
              style={{
                width: `${hudState.overdriveActive ? 100 : Math.min(100, hudState.overdriveEnergy)}%`,
              }}
            />
            <span className="relative z-10 whitespace-nowrap">
              <span className="hidden lg:inline">[SPACE] </span>OVERDRIVE
            </span>
            <span className="relative z-10 tabular-nums whitespace-nowrap">
              {hudState.overdriveActive
                ? 'ĐANG BẬT!'
                : canOverdrive
                  ? 'SẴN SÀNG!'
                  : `${hudState.overdriveEnergy}%`}
            </span>
          </button>
        </div>

        {/* ZONE 3 (Right - 5 Cols): 4 Non-Truncated Module Badges & Quick Controls */}
        <div className="hud-actions md:col-span-5 flex items-center justify-between gap-1.5 lg:gap-2.5">
          <div className="hud-modules grid grid-cols-4 gap-1.5 flex-1">
            {(
              [
                'primaryWeapon',
                'leftWingModule',
                'rightWingModule',
                'reactorCore',
              ] as const
            ).map((slotKey) => {
              const part = loadout[slotKey];
              const shortLabel = compactSlotLabels[slotKey];
              const elemMeta = part ? ELEMENT_META[part.element] : null;

              return (
                <button data-ui-button="hud"
                  key={slotKey}
                  onClick={onOpenHangar}
                  title={
                    part
                      ? `${SLOT_LABELS[slotKey].name}: ${part.name} (Cấp ${part.tier})`
                      : `${SLOT_LABELS[slotKey].name}: Đang trống (Nhấn để mở Xưởng)`
                  }
                  className="px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-center transition-colors cursor-pointer flex flex-col items-center justify-center"
                >
                  <div className="text-[10px] font-semibold text-slate-400 leading-tight whitespace-nowrap">
                    {shortLabel}
                  </div>
                  {part && elemMeta ? (
                    <div
                      className={`text-[11px] font-mono font-bold leading-tight mt-0.5 whitespace-nowrap tabular-nums ${elemMeta.textClass}`}
                    >
                      {compactElementCodes[part.element]}·C{part.tier}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-600 font-mono leading-tight mt-0.5 whitespace-nowrap">
                      TRỐNG
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button data-ui-button="hud"
              onClick={onReturnHome}
              title="Về trang chính" aria-label="Về trang chính"
              className="px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
            >
              <House className="w-4 h-4" />
              <span className="hidden lg:inline">Trang chính</span>
            </button>
            <button data-ui-button="hud"
              onClick={onOpenHangar}
              title="Mở xưởng (H)" aria-label="Mở xưởng"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 transition-colors cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
            </button>
            <button data-ui-button="hud"
              onClick={onTogglePause}
              title="Tạm dừng (P)" aria-label="Tạm dừng"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick-Swap Notification Bar */}
      {pendingSwapPart && (
        <div className="flex items-center justify-between gap-4 px-4 py-2 bg-slate-900 border border-amber-500/60 rounded-xl">
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-200">
              Vừa nhặt linh kiện mới:{' '}
              <strong className="text-amber-300">
                {pendingSwapPart.name} (Cấp {pendingSwapPart.tier} ·{' '}
                {ELEMENT_META[pendingSwapPart.element].name})
              </strong>{' '}
              cho khe {SLOT_LABELS[pendingSwapPart.slot].short}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button data-ui-button="hud"
              onClick={handleAcceptPendingSwap}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg whitespace-nowrap cursor-pointer"
            >
              [Phím F] Gắn Thay Thế Ngay
            </button>
            <button data-ui-button="hud"
              onClick={() => setPendingSwapPart(null)}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg whitespace-nowrap cursor-pointer"
            >
              Giữ Trong Kho
            </button>
          </div>
        </div>
      )}

      {/* Main Arena Canvas Container — fits 100% inside landscape phone viewport */}
      <div className="playfield-viewport relative flex-1 min-h-0 w-full flex items-center justify-center mx-auto bg-[#090D16] border border-slate-800 rounded-xl lg:rounded-2xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          className="playfield-canvas block cursor-crosshair touch-none"
        />
        <div className="portrait-play-hint" aria-hidden="true">
          Xoay ngang để mở rộng chiến trường
        </div>

        {/* Wave Announcement Overlay */}
        {hudState.recentBanner && (
          <div className="wave-banner pointer-events-none absolute top-3 sm:top-6 lg:top-8 inset-x-0 flex justify-center px-2">
            <div className="px-3.5 sm:px-5 lg:px-6 py-1 sm:py-2 lg:py-2.5 bg-slate-950/85 border border-slate-700 rounded-xl text-center">
              <div className="text-xs sm:text-sm lg:text-base font-bold font-display text-amber-400 tracking-wide">
                {hudState.recentBanner}
              </div>
              <div className="hidden lg:block text-xs text-slate-400 mt-0.5">
                Nhả chuột bắn hoặc nhấn giữ [Shift / E] để bật Tia Nam Châm hút Linh Kiện rơi ra
              </div>
            </div>
          </div>
        )}

        {/* Mobile Touch Controls Overlay (shown on phones & compact screens < lg) */}
        <div className="touch-game-controls absolute bottom-3 left-3 items-center gap-2 z-20">
          <button data-ui-button="hud"
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              setTractorHold(true);
              void hapticLight();
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              setTractorHold(false);
            }}
            onTouchCancel={() => setTractorHold(false)}
            onMouseDown={() => setTractorHold(true)}
            onMouseUp={() => setTractorHold(false)}
            onMouseLeave={() => setTractorHold(false)}
            className={`min-h-11 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 select-none touch-none ${
              tractorHold || hudState.tractorActive
                ? 'bg-sky-900/90 border-sky-300 text-sky-100'
                : 'bg-slate-950/88 border-slate-700/80 text-slate-200'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Hút</span>
          </button>

          <button data-ui-button="hud"
            type="button"
            onClick={() => {
              setAutoFire((v) => !v);
              void hapticLight();
            }}
            className={`min-h-11 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 select-none ${
              autoFire
                ? 'bg-emerald-900/90 border-emerald-400 text-emerald-100'
                : 'bg-slate-950/88 border-slate-700/80 text-slate-300'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{autoFire ? 'Tự Bắn: BẬT' : 'Tự Bắn'}</span>
          </button>
        </div>

        <div className="touch-game-controls absolute bottom-3 right-3 items-center gap-2 z-20">
          <button data-ui-button="hud"
            type="button"
            onClick={() => triggerOverdriveRef.current()}
            disabled={!canOverdrive}
            className={`min-h-11 px-3.5 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 select-none ${
              hudState.overdriveActive
                ? 'bg-amber-600/90 border-amber-200 text-white'
                : canOverdrive
                  ? 'bg-amber-900/90 border-amber-300 text-amber-200 ring-2 ring-amber-400/50'
                  : 'bg-slate-950/88 border-slate-800 text-slate-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>
              {hudState.overdriveActive
                ? 'NOVA!'
                : canOverdrive
                  ? 'OVERDRIVE'
                  : `${hudState.overdriveEnergy}%`}
            </span>
          </button>
        </div>

        {/* Bottom Tactical Controls Bar inside Canvas Footer (desktop) */}
        <div className="desktop-game-controls pointer-events-none absolute bottom-3 inset-x-4 items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800/80">
            <span>Di chuyển: Chuột / WASD</span>
            <span>·</span>
            <span>Tự Bắn: Phím C ({autoFire ? 'BẬT' : 'TẮT'})</span>
            <span>·</span>
            <span className={hudState.tractorActive ? 'text-sky-300 font-semibold' : ''}>
              <Magnet className="w-3.5 h-3.5 inline mr-1" />
              Tia Hút: {hudState.tractorActive ? 'ĐANG BẬT' : 'Nhả súng / Giữ Shift'}
            </span>
          </div>

          <div className="flex items-center gap-3 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800/80 font-mono tabular-nums">
            {hudState.comboCount >= 3 && (
              <>
                <span className="text-orange-400 font-bold">
                  COMBO x{hudState.comboMultiplier.toFixed(2)} ({hudState.comboCount})
                </span>
                <span>·</span>
              </>
            )}
            <span className="text-slate-300">ĐIỂM: {score.toLocaleString()}</span>
            <span>·</span>
            <span className="text-amber-400">SCRAP: {scrap}</span>
            {metrics.activeSynergies.length > 0 && (
              <>
                <span>·</span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  {metrics.activeSynergies.length} HỢP NHẤT
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
