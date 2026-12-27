/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { soundEngine } from './audio/soundEngine';
import { hapticLight, hapticMedium } from './utils/haptics';
import { CodexModal } from './components/CodexModal';
import { GameCanvas } from './components/GameCanvas';
import { WaveSummaryDialog } from './components/WaveSummaryDialog';
import { CampaignEndDialog } from './components/MissionResultDialog';
import { HangarModal } from './components/HangarModal';
import { CinematicHome } from './components/CinematicHome';
import {
  computeSalvageScrapValue,
  createPartFromBlueprint,
  createStarterLoadout,
  HULL_CHASSIS_LIST,
  PART_BLUEPRINTS,
  previewFusionResult,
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
  const hangarReturnStateRef = useRef<GameState>('TITLE_MENU');
  const openHangar = () => {
    if (gameStateRef.current !== 'HANGAR_UPGRADE') {
      hangarReturnStateRef.current = gameStateRef.current;
    }
    setGameState('HANGAR_UPGRADE');
  };
  const closeHangar = () => setGameState(hangarReturnStateRef.current);
  const arenaActive = gameState === 'PLAYING' || gameState === 'PAUSED' ||
    (gameState === 'HANGAR_UPGRADE' &&
      (hangarReturnStateRef.current === 'PLAYING' || hangarReturnStateRef.current === 'PAUSED'));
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
          setGameState(hangarReturnStateRef.current);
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
    // The main cannon is required by the flight and ship renderers.
    if (slot === 'primaryWeapon') return;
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
        gameState === 'TITLE_MENU' || arenaActive
          ? 'h-full overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      {/* Main Content Area */}
      <main
        className={`flex-1 flex flex-col ${
          gameState === 'TITLE_MENU' || arenaActive
            ? 'min-h-0 justify-stretch lg:justify-center'
            : 'justify-center'
        }`}
      >
        {gameState === 'TITLE_MENU' && (
          <CinematicHome chassis={chassis} wave={wave} scrap={scrap}
            highScore={highScore} muted={muted}
            onSelectChassis={(hull) => { setChassis(hull); void hapticLight(); }}
            onPlay={() => { void hapticLight(); handleContinueCampaign(); }}
            onRestart={() => { void hapticLight(); handleRestartFull(); }}
            onHangar={() => { void hapticLight(); openHangar(); }}
            onCodex={() => setShowCodex(true)} onToggleMute={toggleMute}/>
        )}

        {arenaActive && (
          <GameCanvas
            chassis={chassis}
            loadout={loadout}
            hullUpgrades={hullUpgrades}
            wave={wave}
            score={score}
            scrap={scrap}
            isPaused={gameState !== 'PLAYING'}
            muted={muted}
            onToggleMute={toggleMute}
            onEquipPart={handleEquipPart}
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
              setGameState((st) => st === 'PAUSED' ? 'PLAYING' : st === 'PLAYING' ? 'PAUSED' : st)
            }
            onOpenHangar={() => openHangar()}
            onReturnHome={() => setGameState('TITLE_MENU')}
          />
        )}
      </main>

      {/* Wave Summary Modal */}
      {gameState === 'WAVE_SUMMARY' && (
        <WaveSummaryDialog
          wave={wave}
          score={score}
          scrap={scrap}
          inventoryCount={inventory.length}
          onOpenHangar={openHangar}
          onContinue={() => setGameState('PLAYING')}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <CampaignEndDialog wave={wave} score={score} highScore={highScore}
          defeated={chickensDefeated} salvaged={partsSalvaged}
          onRetry={() => setGameState('PLAYING')} onRestart={handleRestartFull}/>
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
          launchLabel={hangarReturnStateRef.current === 'TITLE_MENU'
            ? `Chơi đợt ${wave}`
            : hangarReturnStateRef.current === 'WAVE_SUMMARY'
              ? `Tiếp tục đợt ${wave}`
              : 'Tiếp tục chiến đấu'}
          onClose={closeHangar}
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
