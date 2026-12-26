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
  Cpu,
  Play,
  RotateCcw,
  Trophy,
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
        gameState === 'TITLE_MENU' || gameState === 'PLAYING' || gameState === 'PAUSED'
          ? 'h-full overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      {/* Main Content Area */}
      <main
        className={`flex-1 flex flex-col ${
          gameState === 'TITLE_MENU' || gameState === 'PLAYING' || gameState === 'PAUSED'
            ? 'min-h-0 justify-stretch lg:justify-center'
            : 'justify-center'
        }`}
      >
        {gameState === 'TITLE_MENU' && (
          <div className="w-full h-full max-w-[1280px] mx-auto px-3 sm:px-5 py-2.5 sm:py-4 flex flex-col gap-2.5 sm:gap-3.5 min-h-0">
            {/* Compact Native Game Top HUD Bar */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-sky-500/25 to-amber-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                  <span className="text-sm sm:text-base font-black font-display text-amber-400">
                    CA
                  </span>
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-sm sm:text-base font-extrabold font-display tracking-wide text-slate-100 truncate">
                    CLUCK ARMADA
                  </div>
                  <div className="text-xs font-mono text-amber-400/90 uppercase tracking-wider">
                    Wave {wave} · Cyber Salvage
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/35 font-mono text-xs sm:text-xs font-bold text-amber-400 tabular-nums">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span>{scrap.toLocaleString()}</span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 font-mono text-xs sm:text-xs font-bold text-emerald-400 tabular-nums">
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>{highScore.toLocaleString()}</span>
                </div>
                <button data-ui-button="standard"
                  onClick={() => setShowCodex(true)}
                  aria-label="Cẩm nang"
                  title="Cẩm nang"
                  className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-amber-400 border border-slate-700/80 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                </button>
                <button data-ui-button="standard"
                  onClick={toggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Full-Viewport Landscape Game Lobby */}
            <div className="lobby-layout flex-1 min-h-0 grid grid-cols-12 gap-3 sm:gap-4 items-stretch">
              {/* Left Stage: Live Ship Showcase + Compact 3-Hull Picker */}
              <div className="lobby-stage col-span-7 flex flex-col gap-2 min-h-0">
                <ShipPreviewCanvas
                  chassis={chassis}
                  loadout={loadout}
                  scale={1.4}
                  compact={true}
                  className="flex-1 min-h-0"
                  heightClass="h-full"
                />

                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 shrink-0">
                  {HULL_CHASSIS_LIST.map((item) => {
                    const isSelected = item.id === chassis.id;
                    return (
                      <button data-ui-button="standard"
                        key={item.id}
                        onClick={() => {
                          setChassis(item);
                          void hapticLight();
                        }}
                        className={`px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-500/15 border-sky-400 text-slate-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs sm:text-xs font-bold truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono tabular-nums">
                          HP {item.baseHp} · K {item.baseShield}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Action Hub + 2x2 Equipped Loadout */}
              <div className="lobby-actions col-span-5 flex flex-col justify-center gap-2.5 sm:gap-4 bg-slate-900/75 border border-slate-800/90 rounded-2xl p-2.5 sm:p-5 min-h-0">
                {/* Primary Play Button */}
                <button data-ui-button="standard"
                  onClick={() => {
                    void hapticLight();
                    handleContinueCampaign();
                  }}
                  className="w-full py-3 sm:py-4 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/20 cursor-pointer shrink-0 active:scale-[0.98] transition-transform"
                >
                  <Play className="w-5 h-5 fill-current shrink-0" />
                  <div className="text-left leading-tight">
                    <div className="text-sm sm:text-base tracking-wide">
                      {wave > 1 ? 'TIẾP TỤC' : 'CHƠI NGAY'}
                    </div>
                    <div className="text-xs font-mono opacity-80">
                      WAVE {wave}
                    </div>
                  </div>
                </button>

                {/* Secondary Action Row */}
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 shrink-0">
                  <button data-ui-button="standard"
                    onClick={() => {
                      void hapticLight();
                      setGameState('HANGAR_UPGRADE');
                    }}
                    className="py-2 sm:py-2.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Xưởng ({inventory.length})</span>
                  </button>

                  {wave > 1 ? (
                    <button data-ui-button="standard"
                      onClick={() => {
                        void hapticLight();
                        handleRestartFull();
                      }}
                      className="py-2 sm:py-2.5 px-2 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 border border-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Chơi Mới</span>
                    </button>
                  ) : (
                    <button data-ui-button="standard"
                      onClick={() => setShowCodex(true)}
                      className="py-2 sm:py-2.5 px-2 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 border border-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Cẩm Nang</span>
                    </button>
                  )}
                </div>

                {/* Compact 2x2 Equipped Module Slots */}
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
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
                      <button data-ui-button="standard"
                        key={slotKey}
                        onClick={() => setGameState('HANGAR_UPGRADE')}
                        className="p-2 sm:p-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-950 border border-slate-800 hover:border-slate-700 text-left flex flex-col justify-center cursor-pointer min-w-0"
                      >
                        <div className="flex items-center justify-between gap-1 text-xs text-slate-400">
                          <span className="truncate">{SLOT_LABELS[slotKey].short}</span>
                          {part && (
                            <span className="font-mono text-amber-400 shrink-0">
                              C{part.tier}
                            </span>
                          )}
                        </div>
                        {part ? (
                          <div
                            className={`text-xs sm:text-xs font-bold truncate mt-0.5 ${ELEMENT_META[part.element].textClass}`}
                          >
                            {ELEMENT_META[part.element].name}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-600 mt-0.5">
                            Trống
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Compact Telemetry Strip */}
                <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between text-xs sm:text-xs text-slate-300 font-mono tabular-nums shrink-0">
                  <span>DMG {metrics.totalDamage}</span>
                  <span>·</span>
                  <span>HÚT {metrics.tractorRadius}m</span>
                  <span>·</span>
                  <span className="text-emerald-400">
                    {metrics.activeSynergies.length} HỢP NHẤT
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
        <div data-dialog-overlay="" className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="pause-title" className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 text-left space-y-4 my-auto">
            <h2 id="pause-title" className="text-xl sm:text-2xl font-bold text-slate-100">Tạm dừng</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Tiếp tục trận đấu hoặc mở xưởng để điều chỉnh trang bị.
            </p>
            <div className="flex flex-col gap-2">
              <button data-ui-button="standard"
                onClick={() => setGameState('PLAYING')}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl cursor-pointer"
              >
                Tiếp tục chiến đấu
              </button>
              <button data-ui-button="standard"
                onClick={() => setGameState('HANGAR_UPGRADE')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm rounded-xl cursor-pointer"
              >
                Mở xưởng trang bị
              </button>
              <button data-ui-button="standard"
                onClick={toggleMute}
                className="w-full py-2.5 bg-slate-800/70 hover:bg-slate-700 text-slate-200 font-medium text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                <span>{muted ? 'Bật âm thanh' : 'Tắt âm thanh'}</span>
              </button>
              <button data-ui-button="standard"
                onClick={() => setGameState('TITLE_MENU')}
                className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 text-sm rounded-xl border border-slate-800 cursor-pointer"
              >
                Về màn hình chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wave Summary Modal */}
      {gameState === 'WAVE_SUMMARY' && (
        <div data-dialog-overlay="" className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="wave-title" className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-7 text-left space-y-5">
            <div className="text-xs font-semibold text-emerald-400">
              HOÀN THÀNH ĐỢT TẤN CÔNG
            </div>
            <h2 id="wave-title" className="text-2xl font-bold text-slate-100">
              Hoàn thành đợt {wave - 1}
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
              <button data-ui-button="standard"
                onClick={() => setGameState('HANGAR_UPGRADE')}
                className="flex-1 py-3 px-4 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                <span>Nâng cấp tại xưởng</span>
              </button>
              <button data-ui-button="standard"
                onClick={() => setGameState('PLAYING')}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Tiếp tục đợt {wave}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && (
        <div data-dialog-overlay="" className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="gameover-title" className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-8 text-left space-y-6">
            <div className="text-xs font-semibold text-red-400">
              CHIẾN CƠ BỊ HẠ GỤC
            </div>
            <h2 id="gameover-title" className="text-3xl font-bold text-slate-100">
              Tổng kết chiến dịch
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
              <button data-ui-button="standard"
                onClick={() => setGameState('PLAYING')}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại đợt {wave}</span>
              </button>
              <button data-ui-button="standard"
                onClick={handleRestartFull}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm rounded-xl whitespace-nowrap cursor-pointer"
              >
                Chơi mới từ đợt 1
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
