import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Check,
  Cpu,
  Crosshair,
  Flame,
  Layers,
  Magnet,
  MinusCircle,
  Play,
  PlusCircle,
  Shield,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
} from 'lucide-react';
import {
  computeSalvageScrapValue,
  computeShipMetrics,
  ELEMENT_META,
  getActiveSynergies,
  HULL_CHASSIS_LIST,
  previewFusionResult,
  RARITY_META,
  SLOT_LABELS,
  SYNERGY_RULES,
} from '../game/salvageData';
import {
  ElementType,
  HullChassis,
  HullUpgrades,
  SalvagePart,
  ShipLoadout,
  SlotType,
  SynergyRule,
} from '../game/types';
import { ShipPreviewCanvas } from './ShipPreviewCanvas';

interface HangarModalProps {
  chassis: HullChassis;
  onSelectChassis: (c: HullChassis) => void;
  loadout: ShipLoadout;
  inventory: SalvagePart[];
  scrap: number;
  hullUpgrades: HullUpgrades;
  wave: number;
  isBetweenWaves: boolean;
  onEquipPart: (part: SalvagePart) => void;
  onUnequipSlot: (slot: SlotType) => void;
  onUpgradeEquippedSlot: (slot: SlotType) => void;
  onSalvagePartToScrap: (partId: string) => void;
  onFuseParts: (partA: SalvagePart, partB: SalvagePart, autoEquip?: boolean) => void;
  onUpgradeHullStat: (stat: keyof HullUpgrades) => void;
  onCloseAndLaunch: () => void;
}

type HangarTab = 'LOADOUT_INVENTORY' | 'FUSION_LAB' | 'SYNERGY_HULL';

const ELEMENT_ICONS: Record<ElementType, string> = {
  PLASMA: '🔥',
  VOLT: '⚡',
  CRYO: '❄️',
  LASER: '💠',
};

const SLOT_GANTRY_META: Record<
  SlotType,
  {
    code: string;
    indexBadge: string;
    shortTitle: string;
    blueprintHint: string;
    connectorSide: 'LEFT' | 'RIGHT';
  }
> = {
  primaryWeapon: {
    code: 'HARDPOINT 01 // NOSE ARRAY',
    indexBadge: '1',
    shortTitle: 'Pháo Mũi Chính',
    blueprintHint: 'Cụm nòng bắn chính gắn trực tiếp trước mũi chiến cơ',
    connectorSide: 'LEFT',
  },
  leftWingModule: {
    code: 'HARDPOINT 02 // PORT WING',
    indexBadge: '2',
    shortTitle: 'Mô-đun Cánh Trái',
    blueprintHint: 'Giá treo vũ khí phụ trợ & nguyên tố bên cánh trái',
    connectorSide: 'LEFT',
  },
  rightWingModule: {
    code: 'HARDPOINT 03 // STARBOARD WING',
    indexBadge: '3',
    shortTitle: 'Mô-đun Cánh Phải',
    blueprintHint: 'Giá treo vũ khí phụ trợ & nguyên tố bên cánh phải',
    connectorSide: 'RIGHT',
  },
  reactorCore: {
    code: 'HARDPOINT 04 // REACTOR & DRONE',
    indexBadge: '4',
    shortTitle: 'Lõi Phản Ứng & Drone',
    blueprintHint: 'Lõi năng lượng trung tâm & Drone hộ vệ bay quanh tàu',
    connectorSide: 'RIGHT',
  },
};

export const HangarModal: React.FC<HangarModalProps> = ({
  chassis,
  onSelectChassis,
  loadout,
  inventory,
  scrap,
  hullUpgrades,
  wave,
  isBetweenWaves,
  onEquipPart,
  onUnequipSlot,
  onUpgradeEquippedSlot,
  onSalvagePartToScrap,
  onFuseParts,
  onUpgradeHullStat,
  onCloseAndLaunch,
}) => {
  const [activeTab, setActiveTab] = useState<HangarTab>('LOADOUT_INVENTORY');
  const [selectedSlotFilter, setSelectedSlotFilter] = useState<SlotType | 'ALL'>('ALL');
  const [hoveredSlot, setHoveredSlot] = useState<SlotType | null>(null);
  const [focusedSlot, setFocusedSlot] = useState<SlotType | null>('primaryWeapon');
  const [fuseSelection, setFuseSelection] = useState<string[]>([]);
  const [recentFuseBanner, setRecentFuseBanner] = useState<string | null>(null);

  const metrics = computeShipMetrics(chassis, loadout, hullUpgrades);
  const fireRatePerSec = (1000 / metrics.fireIntervalMs).toFixed(1);

  const slots: SlotType[] = [
    'primaryWeapon',
    'leftWingModule',
    'rightWingModule',
    'reactorCore',
  ];

  // Clean up any stale IDs in fuseSelection if inventory changed
  const validFuseIds = fuseSelection.filter((id) =>
    inventory.some((p) => p.id === id)
  );
  const fusePartA = validFuseIds[0]
    ? inventory.find((p) => p.id === validFuseIds[0]) || null
    : null;
  const fusePartB = validFuseIds[1]
    ? inventory.find((p) => p.id === validFuseIds[1]) || null
    : null;

  const fusionPreview =
    fusePartA && fusePartB ? previewFusionResult(fusePartA, fusePartB) : null;

  // Quick-pair recommendations for Fusion Lab
  const quickFusePairs = React.useMemo(() => {
    const pairs: {
      a: SalvagePart;
      b: SalvagePart;
      reason: string;
      isSynergyCombo: boolean;
    }[] = [];

    for (let i = 0; i < inventory.length; i++) {
      for (let j = i + 1; j < inventory.length; j++) {
        const a = inventory[i];
        const b = inventory[j];
        if (a.slot === b.slot && a.element === b.element) {
          pairs.push({
            a,
            b,
            reason: `Đồng bộ ${ELEMENT_META[a.element].name} · ${SLOT_LABELS[a.slot].short}`,
            isSynergyCombo: false,
          });
        } else if (a.slot === b.slot) {
          const matchingRule = SYNERGY_RULES.find(
            (r) =>
              r.elements.includes(a.element) &&
              r.elements.includes(b.element)
          );
          if (matchingRule) {
            pairs.push({
              a,
              b,
              reason: `Phối hợp ${matchingRule.name} (${SLOT_LABELS[a.slot].short})`,
              isSynergyCombo: true,
            });
          }
        }
      }
    }
    return pairs.slice(0, 4);
  }, [inventory]);

  const toggleFuseSelect = (id: string) => {
    setRecentFuseBanner(null);
    setFuseSelection((prev) => {
      const cleaned = prev.filter((item) => inventory.some((p) => p.id === item));
      if (cleaned.includes(id)) return cleaned.filter((item) => item !== id);
      if (cleaned.length >= 2) return [cleaned[1], id];
      return [...cleaned, id];
    });
  };

  const executeFusion = (autoEquip: boolean) => {
    if (!fusePartA || !fusePartB || !fusionPreview) return;
    onFuseParts(fusePartA, fusePartB, autoEquip);
    setFuseSelection([]);
    setRecentFuseBanner(
      autoEquip
        ? `Đã hợp nhất & lắp trực tiếp [${fusionPreview.name} · Cấp ${fusionPreview.tier}] lên tàu!`
        : `Đã hợp nhất thành công [${fusionPreview.name} · Cấp ${fusionPreview.tier}] vào kho!`
    );
  };

  const handleBulkScrapByRarity = (rarityTarget: 'COMMON' | 'RARE') => {
    const targets = inventory.filter((p) => p.rarity === rarityTarget);
    targets.forEach((p) => onSalvagePartToScrap(p.id));
  };

  const equippedElements = new Set<ElementType>();
  (Object.values(loadout) as (SalvagePart | null)[]).forEach((part) => {
    if (part) equippedElements.add(part.element);
  });

  const activeSynergies = getActiveSynergies(loadout);
  const filteredInventory =
    selectedSlotFilter === 'ALL'
      ? inventory
      : inventory.filter((p) => p.slot === selectedSlotFilter);

  const commonParts = inventory.filter((p) => p.rarity === 'COMMON');
  const commonScrapTotal = commonParts.reduce(
    (sum, p) => sum + computeSalvageScrapValue(p),
    0
  );

  const activeHighlightedSlot = hoveredSlot || focusedSlot;

  // Render an engineering hardpoint bay (Left or Right of the Central Ship)
  const renderHardpointBayCard = (slot: SlotType) => {
    const part = loadout[slot];
    const gantryMeta = SLOT_GANTRY_META[slot];
    const isFocused = activeHighlightedSlot === slot;
    const isMaxTier = part ? part.tier >= 5 : false;
    const upgradeCost = part ? part.tier * 45 : 0;
    const canAffordUpgrade = part ? !isMaxTier && scrap >= upgradeCost : false;

    // Compatible spare parts in inventory for this exact hardpoint
    const compatibleSpares = inventory
      .filter((p) => p.slot === slot)
      .sort((a, b) => b.damageBonus + b.tier * 10 - (a.damageBonus + a.tier * 10));

    const elemMeta = part ? ELEMENT_META[part.element] : null;
    const elemIcon = part ? ELEMENT_ICONS[part.element] : '';
    const rarityMeta = part ? RARITY_META[part.rarity] : null;

    return (
      <div
        key={slot}
        onMouseEnter={() => setHoveredSlot(slot)}
        onMouseLeave={() => setHoveredSlot(null)}
        onClick={() => {
          setFocusedSlot(slot);
          setSelectedSlotFilter(slot);
        }}
        className={`relative rounded-xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between ${
          isFocused
            ? 'border-cyan-400 bg-slate-900/95 shadow-[0_0_25px_rgba(34,211,238,0.18)] ring-1 ring-cyan-400/50'
            : part
            ? 'border-slate-700/90 bg-slate-900/80 hover:border-slate-500'
            : 'border-dashed border-slate-700 bg-slate-950/75 hover:border-cyan-500/50'
        }`}
      >
        {/* Visual Gantry Connector Tab pointing toward the center ship */}
        <div
          className={`hidden lg:flex items-center gap-1 absolute top-6 ${
            gantryMeta.connectorSide === 'LEFT' ? '-right-3.5' : '-left-3.5'
          } z-20 pointer-events-none`}
        >
          <div
            className={`w-3.5 h-1.5 rounded-full transition-colors ${
              isFocused
                ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]'
                : part
                ? 'bg-emerald-400/70'
                : 'bg-slate-700'
            }`}
          />
        </div>

        <div>
          {/* Top Hardpoint Header */}
          <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-800/90">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-6 h-6 rounded-md text-xs font-black font-mono flex items-center justify-center shrink-0 border transition-colors ${
                  isFocused
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.5)]'
                    : part
                    ? 'bg-slate-800 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700'
                }`}
              >
                #{gantryMeta.indexBadge}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400 truncate">
                  {gantryMeta.code}
                </div>
                <div className="text-xs font-black uppercase tracking-wider text-white truncate">
                  {gantryMeta.shortTitle}
                </div>
              </div>
            </div>

            {part && elemMeta ? (
              <span
                className="text-xs font-mono font-bold px-2 py-0.5 rounded border uppercase shrink-0"
                style={{
                  color: elemMeta.color,
                  borderColor: `${elemMeta.color}55`,
                  backgroundColor: `${elemMeta.color}18`,
                }}
              >
                {elemIcon} {elemMeta.name}
              </span>
            ) : (
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-500/40 shrink-0">
                ĐÃ THÁO TRỐNG
              </span>
            )}
          </div>

          {/* Mounted Module Body OR Empty Hardpoint State */}
          {part && rarityMeta ? (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold text-white leading-snug">
                  {part.name}
                </div>
                <span
                  className="text-xs font-mono font-black px-1.5 py-0.5 rounded shrink-0 tabular-nums"
                  style={{
                    color: rarityMeta.color,
                    backgroundColor: `${rarityMeta.color}18`,
                  }}
                >
                  {rarityMeta.label} · C{part.tier}
                </span>
              </div>

              {/* Module Telemetry Pills */}
              <div className="mt-2 grid grid-cols-3 gap-1 text-xs font-mono tabular-nums">
                <div className="px-1.5 py-1 rounded bg-slate-950/90 border border-slate-800 text-emerald-300 font-bold text-center">
                  +{part.damageBonus} DMG
                </div>
                <div className="px-1.5 py-1 rounded bg-slate-950/90 border border-slate-800 text-cyan-300 font-bold text-center">
                  +{Math.round(part.fireRateBonus * 100)}% Tốc
                </div>
                <div className="px-1.5 py-1 rounded bg-slate-950/90 border border-slate-800 text-blue-300 font-bold text-center">
                  +{part.shieldBonus} Khiên
                </div>
              </div>

              <div className="mt-1.5 text-xs text-slate-300 leading-tight line-clamp-1">
                {part.specialEffect || part.description}
              </div>

              {/* Action Controls: Upgrade vs Detach */}
              <div className="mt-2.5 flex items-center gap-1.5">
                <button data-ui-button="standard"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpgradeEquippedSlot(slot);
                  }}
                  disabled={!canAffordUpgrade}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all tabular-nums ${
                    canAffordUpgrade
                      ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/50 cursor-pointer'
                      : 'bg-slate-800/60 text-slate-500 border border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isMaxTier ? 'Cấp Tối Đa (C5)' : `Nâng Cấp (${upgradeCost})`}
                  </span>
                </button>
                <button data-ui-button="standard"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnequipSlot(slot);
                  }}
                  className="py-1.5 px-2.5 rounded-lg text-xs font-bold bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 flex items-center gap-1 transition-all cursor-pointer shrink-0"
                  title="Tháo bộ phận này khỏi tàu (Cập nhật hình tàu ngay lập tức)"
                >
                  <MinusCircle className="w-3.5 h-3.5" />
                  <span>Tháo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="py-2.5 px-3 rounded-lg bg-slate-900/70 border border-slate-800/80 text-center">
              <div className="text-xs font-bold text-amber-300">
                Chưa Lắp Đặt Bộ Phận Này
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {gantryMeta.blueprintHint}
              </div>
            </div>
          )}
        </div>

        {/* Inline Quick-Attach Spare Parts Drawer right inside each Hardpoint Bay */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/90">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              Phụ Tùng {gantryMeta.shortTitle} Trong Kho ({compatibleSpares.length})
            </span>
            {compatibleSpares.length > 0 && (
              <span className="text-xs font-mono text-cyan-300 font-semibold">
                Bấm để gắn lên tàu
              </span>
            )}
          </div>

          {compatibleSpares.length === 0 ? (
            <div className="text-xs text-slate-500 italic py-1">
              Không có phụ tùng {gantryMeta.shortTitle.toLowerCase()} dự phòng trong kho.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
              {compatibleSpares.slice(0, 3).map((spare) => {
                const spareElem = ELEMENT_META[spare.element];
                const spareIcon = ELEMENT_ICONS[spare.element];
                const dmgDelta = spare.damageBonus - (part ? part.damageBonus : 0);
                return (
                  <div
                    key={spare.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEquipPart(spare);
                    }}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-xs font-mono font-bold shrink-0"
                          style={{ color: spareElem.color }}
                        >
                          {spareIcon} C{spare.tier}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {spare.name}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 tabular-nums">
                        +{spare.damageBonus} DMG (
                        <span
                          className={
                            dmgDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }
                        >
                          {dmgDelta >= 0 ? `+${dmgDelta}` : dmgDelta}
                        </span>
                        ) · +{Math.round(spare.fireRateBonus * 100)}% Tốc
                      </div>
                    </div>

                    <button data-ui-button="standard"
                      type="button"
                      className="px-2 py-1 rounded bg-cyan-500/20 group-hover:bg-cyan-500 text-cyan-300 group-hover:text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-1 transition-all shrink-0"
                    >
                      <PlusCircle className="w-3 h-3" />
                      <span>{part ? 'Đổi' : 'Lắp'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div data-dialog-overlay="" className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-xl flex items-center justify-center p-1.5 sm:p-4 overflow-y-auto">
      <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="hangar-title" className="w-full max-w-[1440px] bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
        {/* Top Command Bar */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="hangar-title" className="text-lg font-bold text-white">
                  Xưởng trang bị
                </h2>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                  WAVE {wave} {isBetweenWaves ? '· TRẠM DỪNG TIẾP TẾ' : '· ĐANG TẠM DỪNG'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Chọn khung tàu và lắp linh kiện để xem thay đổi trực tiếp.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Scrap Wallet */}
            <div className="px-4 py-2 rounded-xl bg-slate-900 border border-amber-500/40 flex items-center gap-2.5 shadow-inner">
              <Cpu className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-slate-300">
                  Phế liệu
                </div>
                <div className="text-base font-black font-mono text-amber-400 tabular-nums">
                  {scrap.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-amber-200/80">SCRAP</span>
                </div>
              </div>
            </div>

            {/* Launch Button */}
            <button data-ui-button="standard"
              onClick={onCloseAndLaunch}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black tracking-wider uppercase text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isBetweenWaves ? `Xuất Kích Wave ${wave}` : 'Tiếp Tục Chiến Đấu'}</span>
            </button>
          </div>
        </div>

        {/* Main Scrollable Engineering Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* ===================================================================== */}
          {/* SECTION 1: CENTRAL STARFIGHTER DRYDOCK GANTRY & SURROUNDING HARDPOINTS */}
          {/* ===================================================================== */}
          <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-4 shadow-inner">
            {/* Top Drydock Blueprint Bar: Hull Selector + Live Synergy Status */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-4 border-b border-slate-800/90">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  Bệ lắp ráp
                </span>
                <span className="hidden sm:inline-block text-xs font-mono text-slate-400">
                  Chọn một vị trí để xem linh kiện.
                </span>
              </div>

              {/* Instant Hull Chassis Switcher */}
              <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400 px-2">
                  Khung Tàu:
                </span>
                {HULL_CHASSIS_LIST.map((c) => {
                  const isSelected = c.id === chassis.id;
                  return (
                    <button data-ui-button="standard"
                      key={c.id}
                      onClick={() => onSelectChassis(c)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: c.primaryColor }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column Surrounded Assembly Layout: [Left 2 Bays] - [Center Full-View Ship] - [Right 2 Bays] */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* LEFT GANTRY COLUMN: [1] Primary Weapon + [2] Left Wing Module */}
              <div className="lg:col-span-3 flex flex-col justify-between gap-3.5 order-2 lg:order-1">
                {renderHardpointBayCard('primaryWeapon')}
                {renderHardpointBayCard('leftWingModule')}
              </div>

              {/* CENTER FULL-VIEW STARFIGHTER DRYDOCK STAGE */}
              <div className="lg:col-span-6 flex flex-col justify-between order-1 lg:order-2">
                <div className="relative rounded-2xl overflow-hidden border border-cyan-500/40 bg-slate-950 shadow-[0_0_45px_rgba(6,182,212,0.12)]">
                  {/* Top HUD Overlay inside Drydock Canvas */}
                  <div className="absolute top-11 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <div className="px-2.5 py-1 rounded-md bg-slate-950/85 border border-slate-800 backdrop-blur-sm">
                      <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold">
                        {chassis.subtitle}
                      </div>
                      <div className="text-xs text-slate-300 font-medium">
                        {chassis.passiveDesc}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(
                        Object.entries(SLOT_GANTRY_META) as [
                          SlotType,
                          (typeof SLOT_GANTRY_META)[SlotType],
                        ][]
                      ).map(([slotKey, meta]) => {
                        const mounted = loadout[slotKey];
                        const elem = mounted ? ELEMENT_META[mounted.element] : null;
                        const icon = mounted ? ELEMENT_ICONS[mounted.element] : '';
                        return (
                          <div
                            key={slotKey}
                            className={`px-2 py-1 rounded text-xs font-mono font-bold border backdrop-blur-sm ${
                              mounted
                                ? 'bg-slate-950/90 text-white border-slate-700'
                                : 'bg-slate-950/60 text-slate-500 border-slate-800 border-dashed'
                            }`}
                            style={
                              mounted && elem
                                ? {
                                    borderColor: `${elem.color}66`,
                                    color: elem.color,
                                  }
                                : undefined
                            }
                          >
                            #{meta.indexBadge} {mounted ? `${icon} C${mounted.tier}` : 'TRỐNG'}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Full-View Drydock Ship Canvas */}
                  <ShipPreviewCanvas
                    chassis={chassis}
                    loadout={loadout}
                    scale={2.2}
                    heightClass="h-[350px]"
                    isDrydockGantry={true}
                    highlightedSlot={activeHighlightedSlot}
                  />

                  {/* Bottom Callout Legend inside Drydock Stage */}
                  <div className="px-3.5 py-2 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <div className="flex items-center gap-2 text-cyan-300">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>
                        Bấm <strong>Tháo</strong> hoặc <strong>Lắp / Đổi</strong> ở 4 khoang xung quanh để thấy bộ phận trên tàu cập nhật tức thì
                      </span>
                    </div>
                    <div className="text-slate-400 tabular-nums">
                      Đã lắp:{' '}
                      <strong className="text-white">
                        {Object.values(loadout).filter(Boolean).length}/4
                      </strong>{' '}
                      cụm mô-đun
                    </div>
                  </div>
                </div>

                {/* Live Combat Telemetry & Active Synergy Bar directly underneath the Central Ship */}
                <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-xs font-mono uppercase text-slate-400">
                      Tổng Sát Thương
                    </div>
                    <div className="text-base font-black font-mono text-emerald-400 tabular-nums mt-0.5">
                      {Math.round(metrics.totalDamage)}{' '}
                      <span className="text-xs font-normal text-slate-400">DMG</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-xs font-mono uppercase text-slate-400">
                      Tốc Độ Xả Đạn
                    </div>
                    <div className="text-base font-black font-mono text-cyan-400 tabular-nums mt-0.5">
                      {fireRatePerSec}{' '}
                      <span className="text-xs font-normal text-slate-400">phát/s</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-xs font-mono uppercase text-slate-400">
                      Giáp & Khiên Từ Trường
                    </div>
                    <div className="text-base font-black font-mono text-blue-400 tabular-nums mt-0.5">
                      {metrics.maxHp} / {metrics.maxShield}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-xs font-mono uppercase text-slate-400">
                      Tản Nhiệt & Hút Đồ
                    </div>
                    <div className="text-base font-black font-mono text-amber-400 tabular-nums mt-0.5">
                      {Math.round(metrics.coolingRate)}/s · {metrics.tractorRadius}m
                    </div>
                  </div>
                </div>

                {/* Active Synergy Strip */}
                <div className="mt-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Cộng Hưởng Vũ Khí Đang Kích Hoạt ({activeSynergies.length}/6):
                    </span>
                  </div>

                  {activeSynergies.length === 0 ? (
                    <span className="text-xs text-slate-400">
                      Lắp đặt ít nhất 2 nguyên tố khác nhau lên tàu để mở khóa đạn Cộng Hưởng
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeSynergies.map((syn) => (
                        <span
                          key={syn.id}
                          className="px-2.5 py-0.5 rounded-md text-xs font-bold border"
                          style={{
                            color: syn.accentHex,
                            borderColor: `${syn.accentHex}66`,
                            backgroundColor: `${syn.accentHex}18`,
                          }}
                          title={syn.description}
                        >
                          ★ {syn.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT GANTRY COLUMN: [3] Right Wing Module + [4] Reactor Core & Drone */}
              <div className="lg:col-span-3 flex flex-col justify-between gap-3.5 order-3">
                {renderHardpointBayCard('rightWingModule')}
                {renderHardpointBayCard('reactorCore')}
              </div>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* SECTION 2: BOTTOM 3-TAB ENGINEERING & LOGISTICS DOCK                  */}
          {/* ===================================================================== */}
          <div className="rounded-2xl bg-slate-950/85 border border-slate-800 overflow-hidden">
            {/* Engineering Sub-Navigation Tabs */}
            <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button data-ui-button="standard"
                  onClick={() => setActiveTab('LOADOUT_INVENTORY')}
                  aria-pressed={activeTab === 'LOADOUT_INVENTORY'}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                    activeTab === 'LOADOUT_INVENTORY'
                      ? 'bg-cyan-500 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Kho linh kiện ({inventory.length})</span>
                </button>

                <button data-ui-button="standard"
                  onClick={() => setActiveTab('FUSION_LAB')}
                  aria-pressed={activeTab === 'FUSION_LAB'}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                    activeTab === 'FUSION_LAB'
                      ? 'bg-purple-500 text-slate-950 shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  <Wand2 className="w-4 h-4" />
                  <span>Hợp nhất</span>
                  {quickFusePairs.length > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-xs font-mono font-black ${
                        activeTab === 'FUSION_LAB'
                          ? 'bg-slate-950 text-purple-300'
                          : 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                      }`}
                    >
                      {quickFusePairs.length} gợi ý
                    </span>
                  )}
                </button>

                <button data-ui-button="standard"
                  onClick={() => setActiveTab('SYNERGY_HULL')}
                  aria-pressed={activeTab === 'SYNERGY_HULL'}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                    activeTab === 'SYNERGY_HULL'
                      ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Cộng hưởng & khung tàu</span>
                </button>
              </div>

              {commonParts.length > 0 && activeTab === 'LOADOUT_INVENTORY' && (
                <button data-ui-button="standard"
                  onClick={() => handleBulkScrapByRarity('COMMON')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-500/40 flex items-center gap-1.5 transition-all cursor-pointer tabular-nums"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Phân Rã Nhanh {commonParts.length} đồ Tiêu Chuẩn (+{commonScrapTotal} Scrap)
                  </span>
                </button>
              )}
            </div>

            <div className="p-4">
              {/* TAB 1: FULL INVENTORY CONVEYOR & STAT COMPARISON */}
              {activeTab === 'LOADOUT_INVENTORY' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button data-ui-button="standard"
                        onClick={() => setSelectedSlotFilter('ALL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          selectedSlotFilter === 'ALL'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        Tất Cả ({inventory.length})
                      </button>
                      {slots.map((slot) => {
                        const count = inventory.filter((p) => p.slot === slot).length;
                        return (
                          <button data-ui-button="standard"
                            key={slot}
                            onClick={() => {
                              setSelectedSlotFilter(slot);
                              setFocusedSlot(slot);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                              selectedSlotFilter === slot
                                ? 'bg-cyan-500 text-slate-950'
                                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            #{SLOT_GANTRY_META[slot].indexBadge}{' '}
                            {SLOT_GANTRY_META[slot].shortTitle} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-xs text-slate-400">
                      Bấm <strong>Lắp lên tàu</strong> để gắn mô-đun vào đúng vị trí trên giàn chiến cơ phía trên
                    </div>
                  </div>

                  {filteredInventory.length === 0 ? (
                    <div className="py-10 text-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40">
                      <p className="text-sm font-bold text-slate-300">
                        Không có linh kiện dự phòng nào trong danh mục này.
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Tiêu diệt gà vũ trụ hoặc bấm &ldquo;Tháo&rdquo; trên các bộ phận đang gắn quanh tàu để thử nghiệm cấu hình mới!
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {filteredInventory.map((part) => {
                        const elemMeta = ELEMENT_META[part.element];
                        const elemIcon = ELEMENT_ICONS[part.element];
                        const rarityMeta = RARITY_META[part.rarity];
                        const currentEquipped = loadout[part.slot];
                        const dmgDiff =
                          part.damageBonus -
                          (currentEquipped ? currentEquipped.damageBonus : 0);
                        const scrapVal = computeSalvageScrapValue(part);

                        return (
                          <div
                            key={part.id}
                            onMouseEnter={() => setHoveredSlot(part.slot)}
                            onMouseLeave={() => setHoveredSlot(null)}
                            className="rounded-xl border border-slate-800 bg-slate-900/90 hover:border-cyan-500/50 p-3.5 flex flex-col justify-between transition-all"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1.5 mb-2">
                                <span
                                  className="text-xs font-mono font-bold px-2 py-0.5 rounded border uppercase"
                                  style={{
                                    color: elemMeta.color,
                                    borderColor: `${elemMeta.color}55`,
                                    backgroundColor: `${elemMeta.color}15`,
                                  }}
                                >
                                  {elemIcon} {elemMeta.name}
                                </span>
                                <span
                                  className="text-xs font-mono font-black px-2 py-0.5 rounded uppercase"
                                  style={{
                                    color: rarityMeta.color,
                                    backgroundColor: `${rarityMeta.color}18`,
                                  }}
                                >
                                  {rarityMeta.label} · C{part.tier}
                                </span>
                              </div>

                              <div className="text-xs font-bold text-white">
                                {part.name}
                              </div>
                              <div className="text-xs font-mono text-cyan-300 mt-0.5">
                                Vị trí: #{SLOT_GANTRY_META[part.slot].indexBadge}{' '}
                                {SLOT_GANTRY_META[part.slot].shortTitle}
                              </div>

                              <div className="mt-2.5 grid grid-cols-3 gap-1 text-xs font-mono tabular-nums">
                                <div className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-center">
                                  <div className="text-slate-400">DMG</div>
                                  <div className="font-bold text-emerald-400">
                                    +{part.damageBonus}{' '}
                                    <span
                                      className={
                                        dmgDiff >= 0 ? 'text-emerald-300' : 'text-rose-400'
                                      }
                                    >
                                      ({dmgDiff >= 0 ? `+${dmgDiff}` : dmgDiff})
                                    </span>
                                  </div>
                                </div>
                                <div className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-center">
                                  <div className="text-slate-400">Tốc Bắn</div>
                                  <div className="font-bold text-cyan-300">
                                    +{Math.round(part.fireRateBonus * 100)}%
                                  </div>
                                </div>
                                <div className="px-1.5 py-1 rounded bg-slate-950 border border-slate-800 text-center">
                                  <div className="text-slate-400">Khiên</div>
                                  <div className="font-bold text-blue-300">
                                    +{part.shieldBonus}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center gap-2">
                              <button data-ui-button="standard"
                                onClick={() => onEquipPart(part)}
                                className="flex-1 py-1.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
                              >
                                Lắp lên tàu
                              </button>
                              <button data-ui-button="standard"
                                onClick={() => onSalvagePartToScrap(part.id)}
                                className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-slate-300 hover:text-rose-200 border border-slate-700 text-xs font-mono font-bold transition-all cursor-pointer tabular-nums"
                                title="Phân rã thành Scrap"
                              >
                                +{scrapVal}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: WEAPON FUSION CHAMBER */}
              {activeTab === 'FUSION_LAB' && (
                <div className="space-y-4">
                  {recentFuseBanner && (
                    <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs font-bold flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>{recentFuseBanner}</span>
                      </div>
                      <button data-ui-button="standard"
                        onClick={() => setRecentFuseBanner(null)}
                        className="text-xs font-mono underline cursor-pointer"
                      >
                        Đóng
                      </button>
                    </div>
                  )}

                  {/* Quick-Pair Recipe Suggestions */}
                  {quickFusePairs.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-purple-950/25 border border-purple-500/30">
                      <div className="text-xs font-black uppercase tracking-wider text-purple-300 mb-2 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        <span>Gợi Ý Cặp Phối Hợp Tối Ưu Từ Kho Đồ:</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {quickFusePairs.map((pair, idx) => (
                          <button data-ui-button="standard"
                            key={idx}
                            onClick={() => setFuseSelection([pair.a.id, pair.b.id])}
                            className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-purple-950/50 border border-purple-500/30 hover:border-purple-400 text-left transition-all cursor-pointer"
                          >
                            <div className="text-xs font-mono font-bold text-purple-300 uppercase">
                              {pair.reason}
                            </div>
                            <div className="text-xs font-bold text-white truncate mt-1">
                              1. {pair.a.name}
                            </div>
                            <div className="text-xs font-bold text-white truncate">
                              2. {pair.b.name}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Visual Fusion Workbench: [Part A] + [Part B] => [Preview Result] */}
                  <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center bg-slate-900/70 p-4 rounded-xl border border-slate-800">
                    {/* Slot A */}
                    <div className="lg:col-span-3 p-3.5 rounded-xl border border-slate-700 bg-slate-950 min-h-[130px] flex flex-col justify-between">
                      <div className="text-xs font-mono uppercase text-purple-300 font-bold">
                        PHÔI NGUYÊN LIỆU A
                      </div>
                      {fusePartA ? (
                        <div>
                          <div className="text-xs font-bold text-white mt-1">
                            {fusePartA.name}
                          </div>
                          <div className="text-xs font-mono text-slate-300 mt-1">
                            {ELEMENT_ICONS[fusePartA.element]}{' '}
                            {ELEMENT_META[fusePartA.element].name} · C{fusePartA.tier} (+
                            {fusePartA.damageBonus} DMG)
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic my-auto">
                          Chọn linh kiện thứ 1 bên dưới...
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-1 flex justify-center text-purple-400 font-black text-xl">
                      +
                    </div>

                    {/* Slot B */}
                    <div className="lg:col-span-3 p-3.5 rounded-xl border border-slate-700 bg-slate-950 min-h-[130px] flex flex-col justify-between">
                      <div className="text-xs font-mono uppercase text-purple-300 font-bold">
                        PHÔI NGUYÊN LIỆU B
                      </div>
                      {fusePartB ? (
                        <div>
                          <div className="text-xs font-bold text-white mt-1">
                            {fusePartB.name}
                          </div>
                          <div className="text-xs font-mono text-slate-300 mt-1">
                            {ELEMENT_ICONS[fusePartB.element]}{' '}
                            {ELEMENT_META[fusePartB.element].name} · C{fusePartB.tier} (+
                            {fusePartB.damageBonus} DMG)
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic my-auto">
                          Chọn linh kiện thứ 2 bên dưới...
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-1 flex justify-center text-emerald-400">
                      <ArrowRight className="w-6 h-6" />
                    </div>

                    {/* Output Preview */}
                    <div className="lg:col-span-3 p-3.5 rounded-xl border border-purple-500/50 bg-purple-950/20 min-h-[130px] flex flex-col justify-between">
                      <div className="text-xs font-mono uppercase text-emerald-300 font-bold">
                        KẾT QUẢ DỰ KIẾN (100% THÀNH CÔNG)
                      </div>
                      {fusionPreview ? (
                        <div>
                          <div className="text-xs font-black text-white mt-1">
                            {fusionPreview.name}
                          </div>
                          <div className="text-xs font-mono text-emerald-300 mt-1">
                            +{fusionPreview.damageBonus} DMG ·{' '}
                            {RARITY_META[fusionPreview.rarity].label} · Cấp{' '}
                            {fusionPreview.tier}
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <button data-ui-button="standard"
                              onClick={() => executeFusion(false)}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
                            >
                              Hợp Nhất Vào Kho
                            </button>
                            <button data-ui-button="standard"
                              onClick={() => executeFusion(true)}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
                            >
                              Hợp Nhất & Lắp lên tàu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic my-auto">
                          Chọn 2 linh kiện từ kho để xem trước thông số sau khi hợp nhất.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Selectable Inventory Grid for Fusion */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                    {inventory.map((part) => {
                      const isSelected = validFuseIds.includes(part.id);
                      const elemMeta = ELEMENT_META[part.element];
                      return (
                        <div
                          key={part.id}
                          onClick={() => toggleFuseSelect(part.id)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-purple-400 bg-purple-950/40 ring-1 ring-purple-400'
                              : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span style={{ color: elemMeta.color }} className="font-bold">
                              {ELEMENT_ICONS[part.element]} {elemMeta.name}
                            </span>
                            <span className="text-slate-300">
                              #{SLOT_GANTRY_META[part.slot].indexBadge} · C{part.tier}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white mt-1 truncate">
                            {part.name}
                          </div>
                          <div className="text-xs font-mono text-emerald-400 mt-1">
                            +{part.damageBonus} DMG
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: 6 ELEMENTAL SYNERGIES & PERMANENT HULL ENGINEERING */}
              {activeTab === 'SYNERGY_HULL' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* 6 Synergy Blueprint Cards */}
                  <div className="lg:col-span-7 space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Bản Đồ 6 Cộng Hưởng Nguyên Tố (Elemental Synergy Matrix)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SYNERGY_RULES.map((rule: SynergyRule) => {
                        const isActive = activeSynergies.some((s) => s.id === rule.id);
                        return (
                          <div
                            key={rule.id}
                            className={`p-3 rounded-xl border ${
                              isActive
                                ? 'border-amber-400/70 bg-amber-950/25'
                                : 'border-slate-800 bg-slate-900/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="text-xs font-black uppercase"
                                style={{ color: rule.accentHex }}
                              >
                                {rule.name}
                              </span>
                              <span
                                className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                                  isActive
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {isActive ? 'ĐÃ KÍCH HOẠT' : 'CHƯA ĐỦ NGUYÊN TỐ'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 mt-2">
                              {rule.elements.map((el) => {
                                const hasEl = equippedElements.has(el);
                                const meta = ELEMENT_META[el];
                                return (
                                  <span
                                    key={el}
                                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                                      hasEl
                                        ? 'bg-slate-950 text-white border-emerald-400/60'
                                        : 'bg-slate-950/50 text-slate-500 border-slate-800'
                                    }`}
                                  >
                                    {ELEMENT_ICONS[el]} {meta.name} {hasEl ? '✓' : '✗'}
                                  </span>
                                );
                              })}
                            </div>

                            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                              {rule.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Permanent Hull Engineering Upgrades */}
                  <div className="lg:col-span-5 space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300">
                      Gia Cố Khung Sườn Tàu Vĩnh Viễn
                    </h4>
                    <div className="space-y-2.5">
                      {[
                        {
                          key: 'hullLevel' as const,
                          label: 'Giáp Hợp Kim Khung Sườn',
                          desc: '+25 Máu Tối Đa (HP) mỗi cấp độ nâng cấp',
                          baseCost: 40,
                          icon: <Shield className="w-4 h-4 text-emerald-400" />,
                        },
                        {
                          key: 'shieldLevel' as const,
                          label: 'Tụ Điện Khiên Từ Trường',
                          desc: '+20 Khiên Năng Lượng & tăng tốc độ hồi khiên',
                          baseCost: 40,
                          icon: <Shield className="w-4 h-4 text-sky-400" />,
                        },
                        {
                          key: 'coolingLevel' as const,
                          label: 'Hệ Thống Van Xả Nhiệt Siêu Dẫn',
                          desc: '+15% Tốc độ làm mát súng & kéo dài Overdrive',
                          baseCost: 35,
                          icon: <Flame className="w-4 h-4 text-amber-400" />,
                        },
                        {
                          key: 'tractorLevel' as const,
                          label: 'Từ Trường Thu Hồi Phế Liệu',
                          desc: '+35m Bán kính hút linh kiện & lõi năng lượng rơi ra',
                          baseCost: 35,
                          icon: <Magnet className="w-4 h-4 text-cyan-400" />,
                        },
                      ].map((item) => {
                        const lvl = hullUpgrades[item.key];
                        const isMax = lvl >= 8;
                        const cost = lvl * item.baseCost;
                        const canAfford = !isMax && scrap >= cost;
                        return (
                          <div
                            key={item.key}
                            className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 mt-0.5">
                                {item.icon}
                              </div>
                              <div>
                                <div className="text-xs font-bold text-white">
                                  {item.label}{' '}
                                  <span className="text-cyan-400 font-mono">
                                    Lv.{lvl}/8
                                  </span>
                                </div>
                                <div className="text-xs text-slate-300 mt-0.5">
                                  {item.desc}
                                </div>
                              </div>
                            </div>

                            <button data-ui-button="standard"
                              onClick={() => onUpgradeHullStat(item.key)}
                              disabled={!canAfford}
                              className={`px-3 py-2 rounded-lg text-xs font-bold font-mono shrink-0 transition-all cursor-pointer tabular-nums ${
                                canAfford
                                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isMax ? 'TỐI ĐA' : `Nâng (${cost})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
