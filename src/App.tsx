/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  BookOpen,
  Magnet,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { hapticLight, hapticMedium } from './utils/haptics';
import { CodexModal } from './components/CodexModal';
import { GameCanvas } from './components/GameCanvas';
import { HangarModal } from './components/HangarModal';
import { ShipPreviewCanvas } from './components/ShipPreviewCanvas';
import {
  computeSalvageScrapValue,
  computeShipMetrics,
  createPartFromBlueprint,
  createStarterLoadout,
  ELEMENT_META,
  HULL_CHASSIS_LIST,
  PART_BLUEPRINTS,
  previewFusionResult,
  SLOT_LABELS,
} from './game/salvageData';
import {
  GameState,
  HullChassis,
  HullUpgrades,
  SalvagePart,
  ShipLoadout,
  SlotType,
} from './game/types';

const STORAGE_KEY = 'cluck_armada_cyber_salvage_v2';

interface SavedCampaignState {
  highScore: number;
  wave: number;
  score: number;
  scrap: number;
  chassisId: string;
  loadout: ShipLoadout;
  inventory: SalvagePart[];
  hullUpgrades: HullUpgrades;
  muted?: boolean;
}

function loadSavedCampaign(): Partial<SavedCampaignState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export default function App() {
  const initialSaved = loadSavedCampaign();

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [showCodex, setShowCodex] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    const savedMuted = Boolean(initialSaved.muted);
    soundEngine.muted = savedMuted;
    return savedMuted;
  });

  const gameStateRef = useRef<GameState>(gameState);
  const showCodexRef = useRef<boolean>(showCodex);
  gameStateRef.current = gameState;
  showCodexRef.current = showCodex;

  // Player Ship State (hydrated from localStorage if available)
  const [chassis, setChassis] = useState<HullChassis>(() => {
    return (
      HULL_CHASSIS_LIST.find((c) => c.id === initialSaved.chassisId) ||
      HULL_CHASSIS_LIST[0]
    );
  });

  const [loadout, setLoadout] = useState<ShipLoadout>(() => {
    if (initialSaved.loadout && initialSaved.loadout.primaryWeapon) {
      return initialSaved.loadout;
    }
    return createStarterLoadout();
  });

  const [inventory, setInventory] = useState<SalvagePart[]>(() => {
    if (Array.isArray(initialSaved.inventory)) {
      return initialSaved.inventory;
    }
    const cryoRight = PART_BLUEPRINTS.find((b) => b.blueprintId === 'rwing_cryo_shield')!;
    const laserCore = PART_BLUEPRINTS.find((b) => b.blueprintId === 'core_volt_dynamo')!;
    return [
      createPartFromBlueprint(cryoRight, 1, 'RARE'),
      createPartFromBlueprint(laserCore, 1, 'RARE'),
    ];
  });

  const [hullUpgrades, setHullUpgrades] = useState<HullUpgrades>(() => {
    return (
      initialSaved.hullUpgrades || {
        hullLevel: 1,
        shieldLevel: 1,
        tractorLevel: 1,
        coolingLevel: 1,
      }
    );
  });

  // Campaign Metrics
  const [wave, setWave] = useState<number>(() => initialSaved.wave || 1);
  const [score, setScore] = useState<number>(() => initialSaved.score || 0);
  const [highScore, setHighScore] = useState<number>(() => initialSaved.highScore || 0);
  const [scrap, setScrap] = useState<number>(() => initialSaved.scrap ?? 90);
  const [chickensDefeated, setChickensDefeated] = useState(0);
  const [partsSalvaged, setPartsSalvaged] = useState(2);

  // Persist Full Campaign & Hangar State to localStorage (debounced to avoid blocking game loop!)
  const latestSaveRef = useRef<SavedCampaignState | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextHigh = Math.max(score, highScore);
    if (nextHigh !== highScore) {
      setHighScore(nextHigh);
    }
    latestSaveRef.current = {
      highScore: nextHigh,
      wave,
      score,
      scrap,
      chassisId: chassis.id,
      loadout,
      inventory,
      hullUpgrades,
      muted,
    };
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      if (latestSaveRef.current) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSaveRef.current));
        } catch {
          // ignore storage errors
        }
      }
    }, 900);
  }, [score, highScore, wave, scrap, chassis, loadout, inventory, hullUpgrades, muted]);

  // Flush pending localStorage save immediately when app goes background or unmounts
  useEffect(() => {
    const flushSave = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (latestSaveRef.current) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSaveRef.current));
        } catch {
          // ignore storage errors
        }
      }
    };
    const onVis = () => {
      if (document.hidden) flushSave();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flushSave);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flushSave);
      flushSave();
    };
  }, []);

  // Android / Web lifecycle: auto-pause on background, handle hardware Back, configure status bar
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && gameStateRef.current === 'PLAYING') {
        setGameState('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let disposed = false;
    const listeners: Array<{ remove: () => Promise<void> }> = [];

    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#0A192F' }).catch(() => {});
      SplashScreen.hide().catch(() => {});

      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive && gameStateRef.current === 'PLAYING') {
          setGameState('PAUSED');
        }
      })
        .then((handle) => {
          if (disposed) handle.remove().catch(() => {});
          else listeners.push(handle);
        })
        .catch(() => {});

      CapApp.addListener('backButton', () => {
        if (showCodexRef.current) {
          setShowCodex(false);
          return;
        }
        const st = gameStateRef.current;
        if (st === 'PLAYING') {
          setGameState('PAUSED');
        } else if (st === 'PAUSED') {
          setGameState('PLAYING');
        } else if (st === 'HANGAR_UPGRADE') {
          setGameState('TITLE_MENU');
        } else if (st === 'WAVE_SUMMARY' || st === 'GAME_OVER') {
          setGameState('TITLE_MENU');
        } else {
          CapApp.exitApp().catch(() => {});
        }
      })
        .then((handle) => {
          if (disposed) handle.remove().catch(() => {});
          else listeners.push(handle);
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      for (const l of listeners) {
        l.remove().catch(() => {});
      }
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
    void hapticLight();
  };

  const metrics = computeShipMetrics(chassis, loadout, hullUpgrades);

  // Handlers for Hangar & Salvage
  const handleEquipPart = (part: SalvagePart) => {
    const currentlyEquipped = loadout[part.slot];
    setInventory((prev) => {
      const withoutNew = prev.filter((item) => item.id !== part.id);
      return currentlyEquipped ? [currentlyEquipped, ...withoutNew] : withoutNew;
    });
    setLoadout((prev) => ({
      ...prev,
      [part.slot]: part,
    }));
    soundEngine.playSalvagePickup(true);
    void hapticLight();
  };

  const handleUnequipSlot = (slot: SlotType) => {
    const equipped = loadout[slot];
    if (!equipped) return;
    setInventory((prev) => [equipped, ...prev]);
    setLoadout((prev) => ({
      ...prev,
      [slot]: null as unknown as SalvagePart,
    }));
    soundEngine.playSalvagePickup(false);
    void hapticLight();
  };

  const handleUpgradeEquippedSlot = (slot: SlotType) => {
    const equipped = loadout[slot];
    if (!equipped || equipped.tier >= 5) return;
    const cost = equipped.tier * 45;
    if (scrap < cost) return;

    setScrap((s) => s - cost);
    const nextTier = equipped.tier + 1;
    const upgraded: SalvagePart = {
      ...equipped,
      tier: nextTier,
      damageBonus: Math.round(equipped.damageBonus * 1.25),
      fireRateBonus: Number((equipped.fireRateBonus + 0.05).toFixed(2)),
      shieldBonus: equipped.shieldBonus + 8,
    };
    setLoadout((prev) => ({
      ...prev,
      [slot]: upgraded,
    }));
    soundEngine.playSalvagePickup(true);
  };

  const handleSalvagePartToScrap = (partId: string) => {
    const target = inventory.find((p) => p.id === partId);
    const scrapGain = target ? computeSalvageScrapValue(target) : 25;
    setInventory((prev) => prev.filter((p) => p.id !== partId));
    setScrap((s) => s + scrapGain);
    soundEngine.playSalvagePickup(false);
  };

  const handleFuseParts = (
    partA: SalvagePart,
    partB: SalvagePart,
    autoEquip = false
  ) => {
    const preview = previewFusionResult(partA, partB);
    const fused: SalvagePart = {
      ...preview,
      id: `part_fused_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    };

    if (autoEquip) {
      const currentlyEquipped = loadout[fused.slot];
      setInventory((prev) => {
        const remaining = prev.filter(
          (p) => p.id !== partA.id && p.id !== partB.id
        );
        return currentlyEquipped ? [currentlyEquipped, ...remaining] : remaining;
      });
      setLoadout((prev) => ({
        ...prev,
        [fused.slot]: fused,
      }));
    } else {
      setInventory((prev) => [
        fused,
        ...prev.filter((p) => p.id !== partA.id && p.id !== partB.id),
      ]);
    }
    soundEngine.playOverdriveNova();
    void hapticMedium();
  };

  const handleUpgradeHullStat = (stat: keyof HullUpgrades) => {
    const currentLevel = hullUpgrades[stat];
    if (currentLevel >= 8) return;
    const baseCost = stat === 'hullLevel' || stat === 'shieldLevel' ? 40 : 35;
    const cost = currentLevel * baseCost;
    if (scrap < cost) return;

    setScrap((s) => s - cost);
    setHullUpgrades((prev) => ({
      ...prev,
      [stat]: prev[stat] + 1,
    }));
    soundEngine.playSalvagePickup(true);
  };

  const handleContinueCampaign = () => {
    setGameState('PLAYING');
  };

  const handleRestartFull = () => {
    setLoadout(createStarterLoadout());
    const cryoRight = PART_BLUEPRINTS.find((b) => b.blueprintId === 'rwing_cryo_shield')!;
    const laserCore = PART_BLUEPRINTS.find((b) => b.blueprintId === 'core_volt_dynamo')!;
    setInventory([
      createPartFromBlueprint(cryoRight, 1, 'RARE'),
      createPartFromBlueprint(laserCore, 1, 'RARE'),
    ]);
    setHullUpgrades({
      hullLevel: 1,
      shieldLevel: 1,
      tractorLevel: 1,
      coolingLevel: 1,
    });
    setWave(1);
    setScore(0);
    setScrap(90);
    setChickensDefeated(0);
    setPartsSalvaged(2);
    setGameState('PLAYING');
  };

  return (
    <div
      className={`bg-[#0A192F] text-slate-100 flex flex-col ${
        gameState === 'PLAYING' || gameState === 'PAUSED'
          ? 'h-dvh overflow-hidden lg:h-auto lg:min-h-screen lg:overflow-visible'
          : 'min-h-screen'
      }`}
    >
      {/* Strict 3-Zone Top Bar Contract (hidden during active mobile/landscape-phone play for max viewport) */}
      <header
        className={`items-center justify-between gap-2 md:gap-3 lg:gap-6 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3.5 lg:py-4 border-b border-slate-800/90 bg-slate-950/70 backdrop-blur-sm shrink-0 ${
          gameState === 'PLAYING' || gameState === 'PAUSED' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {/* Zone 1: Brand Title */}
        <button
          onClick={() => setGameState('TITLE_MENU')}
          className="text-base lg:text-lg font-bold font-display tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Cluck Armada
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-3 lg:gap-6 text-xs lg:text-sm font-medium text-slate-300 min-w-0">
          <button
            onClick={() => setGameState('TITLE_MENU')}
            className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Trang Chủ
          </button>
          <button
            onClick={() => setGameState('HANGAR_UPGRADE')}
            className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="lg:hidden">Xưởng ({inventory.length})</span>
            <span className="hidden lg:inline">Xưởng Độ Tàu ({inventory.length})</span>
          </button>
          <button
            onClick={() => setShowCodex(true)}
            className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="lg:hidden">Cẩm Nang</span>
            <span className="hidden lg:inline">Cẩm Nang Hợp Nhất</span>
          </button>
          <button
            onClick={toggleMute}
            className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="lg:hidden">{muted ? 'Âm: Tắt' : 'Âm: Bật'}</span>
            <span className="hidden lg:inline">{muted ? 'Âm Thanh: Tắt' : 'Âm Thanh: Bật'}</span>
          </button>
        </nav>

        {/* Zone 3: Quick mobile sound toggle + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="md:hidden p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            onClick={() =>
              setGameState(gameState === 'PLAYING' ? 'HANGAR_UPGRADE' : 'PLAYING')
            }
            className="px-3 lg:px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {gameState === 'PLAYING' ? 'Mở Xưởng Độ Tàu' : 'Xuất Kích Ngay'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`flex-1 flex flex-col ${
          gameState === 'PLAYING' || gameState === 'PAUSED'
            ? 'min-h-0 justify-stretch lg:justify-center'
            : 'justify-center'
        }`}
      >
        {gameState === 'TITLE_MENU' && (
          <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-4 sm:py-10">
            {/* 2-Column Hero Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left 7 Columns: Title, Core Twist & CTA */}
              <div className="lg:col-span-7 flex flex-col justify-between bg-slate-900/75 border border-slate-800 rounded-2xl p-8">
                <div>
                  <div className="text-xs text-amber-400 font-medium">
                    PHIÊN BẢN PHÁ CÁCH TỪ CHICKEN INVADERS · TÀU VŨ TRỤ MÔ-ĐUN
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-slate-100 mt-3 leading-tight">
                    Thu Thập Linh Kiện Rơi Ra. Lắp Ráp Siêu Chiến Cơ.
                  </h1>
                  <p className="text-base text-slate-300 mt-4 leading-relaxed max-w-[65ch]">
                    Đối đầu với binh đoàn Gà Vũ Trụ đang xâm lăng thiên hà. Bắn gãy cánh pháo của Trùm, bật tia từ trường hút linh kiện rơi giữa không trung để tiến hóa 4 khe mô-đun trên thân tàu và kích hoạt 6 Siêu Hợp Nhất Vũ Khí.
                  </p>

                  {/* 3 Core Mechanics Highlights */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800">
                    <div>
                      <div className="text-sm font-bold text-sky-300 flex items-center gap-1.5">
                        <Wrench className="w-4 h-4" />
                        <span>4 Khe Mô-đun Thực</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Gắn Pháo Chính, Cánh Trái, Cánh Phải và Lõi Phản Ứng tự động bắn đạn dẫn đường.
                      </p>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>Hợp Nhất Nguyên Tố</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Kết hợp Plasma, Volt, Cryo và Laser để mở khóa đạn sét dây chuyền và tia khúc xạ băng.
                      </p>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                        <Magnet className="w-4 h-4" />
                        <span>Tia Hút & Quá Nhiệt</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Nhả cò súng bật Nam Châm hút linh kiện, hoặc xả nhiệt lượng bằng tuyệt kỹ Overdrive Nova.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3 mt-8 pt-6 border-t border-slate-800">
                  <button
                    onClick={handleContinueCampaign}
                    className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {wave > 1 ? `Tiếp Tục Chiến Dịch (Wave ${wave})` : 'Bắt Đầu Chiến Dịch (Wave 1)'}
                    </span>
                  </button>

                  {wave > 1 && (
                    <button
                      onClick={handleRestartFull}
                      className="px-4 py-3 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl flex items-center gap-2 border border-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-400" />
                      <span>Chơi Mới Từ Wave 1</span>
                    </button>
                  )}

                  <button
                    onClick={() => setGameState('HANGAR_UPGRADE')}
                    className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm rounded-xl flex items-center gap-2 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-sky-400" />
                    <span>Xưởng Độ Tàu ({inventory.length})</span>
                  </button>

                  <button
                    onClick={() => setShowCodex(true)}
                    className="px-4 py-3 bg-slate-950 hover:bg-slate-800 text-slate-300 font-medium text-sm rounded-xl flex items-center gap-2 border border-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span>Cẩm Nang</span>
                  </button>
                </div>
              </div>

              {/* Right 5 Columns: Live Equipped Ship Blueprint & Chassis Picker */}
              <div className="lg:col-span-5 bg-slate-900/75 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-400">
                      MÔ PHỎNG CHIẾN CƠ TRỰC TIẾP
                    </span>
                    <span className="text-xs font-mono text-amber-400 tabular-nums">
                      KỶ LỤC: {highScore.toLocaleString()} ĐIỂM
                    </span>
                  </div>

                  {/* Interactive High-Detail Starfighter Showcase */}
                  <ShipPreviewCanvas
                    chassis={chassis}
                    loadout={loadout}
                    scale={1.6}
                    heightClass="h-44"
                  />

                  {/* Chassis Selector */}
                  <div className="grid grid-cols-3 gap-2 mt-3.5">
                    {HULL_CHASSIS_LIST.map((item) => {
                      const isSelected = item.id === chassis.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setChassis(item)}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-slate-800 border-sky-400 text-slate-100'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                            HP {item.baseHp} · KHIÊN {item.baseShield}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* 4 Equipped Module Cards */}
                  <div className="space-y-2.5 mt-5">
                    {(
                      [
                        'primaryWeapon',
                        'leftWingModule',
                        'rightWingModule',
                        'reactorCore',
                      ] as const
                    ).map((slotKey) => {
                      const part = loadout[slotKey];
                      return (
                        <div
                          key={slotKey}
                          className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs text-slate-400">
                              {SLOT_LABELS[slotKey].name}
                            </div>
                            {part ? (
                              <div className="text-sm font-bold text-slate-100 truncate mt-0.5">
                                {part.name}{' '}
                                <span className="text-xs font-mono text-amber-400">
                                  Cấp {part.tier}
                                </span>
                              </div>
                            ) : (
                              <div className="text-xs text-slate-500 mt-0.5">
                                Khe trống — Nhặt linh kiện trong trận để tự động gắn
                              </div>
                            )}
                          </div>
                          {part && (
                            <span
                              className={`text-xs font-semibold shrink-0 ${ELEMENT_META[part.element].textClass}`}
                            >
                              {ELEMENT_META[part.element].name}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Telemetry Footer inside Card */}
                <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums">
                  <span>HỎA LỰC: {metrics.totalDamage} DMG</span>
                  <span>·</span>
                  <span>BÁN KÍNH HÚT: {metrics.tractorRadius}m</span>
                  <span>·</span>
                  <span className="text-emerald-400">
                    HỢP NHẤT: {metrics.activeSynergies.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <GameCanvas
            chassis={chassis}
            loadout={loadout}
            hullUpgrades={hullUpgrades}
            wave={wave}
            score={score}
            scrap={scrap}
            isPaused={gameState === 'PAUSED'}
            onUpdateLoadout={setLoadout}
            onAddInventoryPart={(part) => {
              setInventory((prev) => [part, ...prev]);
              setPartsSalvaged((c) => c + 1);
            }}
            onScoreAndScrapChange={(dScore, dScrap, dKills) => {
              setScore((s) => s + dScore);
              setScrap((sc) => sc + dScrap);
              if (dKills > 0) setChickensDefeated((k) => k + dKills);
            }}
            onWaveComplete={() => {
              setWave((w) => w + 1);
              setGameState('WAVE_SUMMARY');
            }}
            onGameOver={() => setGameState('GAME_OVER')}
            onTogglePause={() =>
              setGameState((st) => (st === 'PAUSED' ? 'PLAYING' : 'PAUSED'))
            }
            onOpenHangar={() => setGameState('HANGAR_UPGRADE')}
          />
        )}
      </main>

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 text-center space-y-4 my-auto">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">Tạm Dừng Trận Đấu</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Bạn có thể tiếp tục chiến đấu ngay hoặc mở Xưởng Cơ Khí để hoán đổi linh kiện.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setGameState('PLAYING')}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl cursor-pointer"
              >
                Tiếp Tục Chiến Đấu
              </button>
              <button
                onClick={() => setGameState('HANGAR_UPGRADE')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm rounded-xl cursor-pointer"
              >
                Mở Xưởng Độ Tàu (Hangar)
              </button>
              <button
                onClick={toggleMute}
                className="w-full py-2.5 bg-slate-800/70 hover:bg-slate-700 text-slate-200 font-medium text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                <span>{muted ? 'Âm Thanh: Đang Tắt' : 'Âm Thanh: Đang Bật'}</span>
              </button>
              <button
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 text-sm rounded-xl border border-slate-800 cursor-pointer"
              >
                Về Màn Hình Chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wave Summary Modal */}
      {gameState === 'WAVE_SUMMARY' && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-7 text-center space-y-5">
            <div className="text-xs font-semibold text-emerald-400">
              HOÀN THÀNH ĐỢT TẤN CÔNG
            </div>
            <h2 className="text-2xl font-bold text-slate-100">
              Đã Quét Sạch Wave {wave - 1}!
            </h2>
            <div className="grid grid-cols-3 gap-3 p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono tabular-nums">
              <div>
                <div className="text-xs text-slate-400">ĐIỂM SỐ</div>
                <div className="text-base font-bold text-slate-100 mt-1">
                  {score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">MẢNH SCRAP</div>
                <div className="text-base font-bold text-amber-400 mt-1">{scrap}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">KHO LINH KIỆN</div>
                <div className="text-base font-bold text-sky-400 mt-1">
                  {inventory.length} món
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => setGameState('HANGAR_UPGRADE')}
                className="flex-1 py-3 px-4 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                <span>Nâng Cấp Tàu Tại Xưởng</span>
              </button>
              <button
                onClick={() => setGameState('PLAYING')}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Tiếp Tục Wave {wave}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6">
            <div className="text-xs font-semibold text-red-400">
              CHIẾN CƠ BỊ HẠ GỤC
            </div>
            <h2 className="text-3xl font-bold text-slate-100">
              Tổng Kết Chiến Dịch
            </h2>

            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono tabular-nums text-left">
              <div>
                <div className="text-xs text-slate-400">Điểm Đạt Được</div>
                <div className="text-lg font-bold text-amber-400">
                  {score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Kỷ Lục Cao Nhất</div>
                <div className="text-lg font-bold text-emerald-400">
                  {highScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Gà Tiêu Diệt</div>
                <div className="text-base font-bold text-slate-200">
                  {chickensDefeated}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Linh Kiện Thu Thập</div>
                <div className="text-base font-bold text-sky-300">
                  {partsSalvaged}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setGameState('PLAYING')}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tái Xuất Kích Tại Wave {wave}</span>
              </button>
              <button
                onClick={handleRestartFull}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm rounded-xl whitespace-nowrap cursor-pointer"
              >
                Chơi Mới Từ Wave 1
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hangar Workshop Modal */}
      {gameState === 'HANGAR_UPGRADE' && (
        <HangarModal
          chassis={chassis}
          onSelectChassis={setChassis}
          loadout={loadout}
          inventory={inventory}
          scrap={scrap}
          hullUpgrades={hullUpgrades}
          wave={wave}
          isBetweenWaves={true}
          onEquipPart={handleEquipPart}
          onUnequipSlot={handleUnequipSlot}
          onUpgradeEquippedSlot={handleUpgradeEquippedSlot}
          onSalvagePartToScrap={handleSalvagePartToScrap}
          onFuseParts={handleFuseParts}
          onUpgradeHullStat={handleUpgradeHullStat}
          onCloseAndLaunch={() => {
            if (!loadout.primaryWeapon) {
              const bestPrimary = inventory.find((p) => p.slot === 'primaryWeapon');
              if (bestPrimary) {
                handleEquipPart(bestPrimary);
              } else {
                setLoadout((prev) => ({
                  ...prev,
                  primaryWeapon: createStarterLoadout().primaryWeapon,
                }));
              }
            }
            setGameState('PLAYING');
          }}
        />
      )}

      {/* Codex Modal */}
      {showCodex && <CodexModal onClose={() => setShowCodex(false)} />}
    </div>
  );
}
