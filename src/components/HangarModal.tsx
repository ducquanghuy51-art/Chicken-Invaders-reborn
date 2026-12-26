import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Check,
  Cpu,
  Crosshair,
  Flame,
  Layers,
  Magnet,
  Play,
  Shield,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
  X,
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
  launchLabel: string;
  onClose: () => void;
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
    shortTitle: 'Pháo chính',
    blueprintHint: 'Cụm nòng bắn chính gắn trực tiếp trước mũi chiến cơ',
    connectorSide: 'LEFT',
  },
  leftWingModule: {
    code: 'HARDPOINT 02 // PORT WING',
    indexBadge: '2',
    shortTitle: 'Cánh trái',
    blueprintHint: 'Giá treo vũ khí phụ trợ & nguyên tố bên cánh trái',
    connectorSide: 'LEFT',
  },
  rightWingModule: {
    code: 'HARDPOINT 03 // STARBOARD WING',
    indexBadge: '3',
    shortTitle: 'Cánh phải',
    blueprintHint: 'Giá treo vũ khí phụ trợ & nguyên tố bên cánh phải',
    connectorSide: 'RIGHT',
  },
  reactorCore: {
    code: 'HARDPOINT 04 // REACTOR & DRONE',
    indexBadge: '4',
    shortTitle: 'Lõi tàu',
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
  launchLabel,
  onClose,
  onEquipPart,
  onUnequipSlot,
  onUpgradeEquippedSlot,
  onSalvagePartToScrap,
  onFuseParts,
  onUpgradeHullStat,
  onCloseAndLaunch,
}) => {
  const inventorySectionRef = useRef<HTMLDivElement>(null);
  const overviewRef = useRef<HTMLElement>(null);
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

  const selectedSlot = focusedSlot ?? 'primaryWeapon';
  const selectedPart = loadout[selectedSlot];
  const selectedMeta = SLOT_GANTRY_META[selectedSlot];
  const selectedRarity = selectedPart ? RARITY_META[selectedPart.rarity] : null;
  const selectedCost = selectedPart ? selectedPart.tier * 45 : 0;
  const selectedSpares = inventory.filter((part) => part.slot === selectedSlot).length;

  const selectSlot = (slot: SlotType) => {
    setFocusedSlot(slot);
    setSelectedSlotFilter(slot);
    setActiveTab('LOADOUT_INVENTORY');
  };

  const viewSlotInventory = () => {
    selectSlot(selectedSlot);
    requestAnimationFrame(() => {
      inventorySectionRef.current?.scrollIntoView({ block: 'start' });
    });
  };

  return (
    <div data-dialog-overlay="" className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-xl flex items-center justify-center p-1.5 sm:p-4 overflow-y-auto">
      <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="hangar-title" className="w-full max-w-[1440px] bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
        {/* Top Command Bar */}
        <div className="hangar-topbar px-3.5 py-2.5 sm:px-5 sm:py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0">
          <div className="hangar-header-info flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="hangar-title" className="text-lg font-bold text-white">
                  Xưởng trang bị
                </h2>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                  Đợt {wave}
                </span>
              </div>
              <p className="hangar-intro text-xs text-slate-300 mt-0.5">
                Chọn khung tàu và lắp linh kiện để xem thay đổi trực tiếp.
              </p>
            </div>
          </div>

          <div className="hangar-header-actions flex items-center gap-3">
            {/* Scrap Wallet */}
            <div className="hangar-wallet px-4 py-2 rounded-xl bg-slate-900 border border-amber-500/40 flex items-center gap-2.5 shadow-inner">
              <Cpu className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-slate-300">
                  Phế liệu
                </div>
                <div className="text-base font-black font-mono text-amber-400 tabular-nums">
                  {scrap.toLocaleString()}{' '}

                </div>
              </div>
            </div>

            {/* Launch Button */}
            <button data-ui-button="standard"
              onClick={onCloseAndLaunch}
              className="hangar-launch px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black tracking-wider uppercase text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{launchLabel}</span>
            </button>
            <button data-ui-button="standard" type="button" className="hangar-close"
              onClick={onClose} aria-label="Đóng xưởng" title="Đóng xưởng">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Scrollable Engineering Workspace */}
        <div className="hangar-body flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <section ref={overviewRef} className="hangar-overview" aria-label="Cấu hình tàu">
            <div className="hangar-stage">
              <div className="hull-picker" role="group" aria-label="Khung tàu">
                <div className="section-label">Khung tàu</div>
                <div className="hull-options">
                  {HULL_CHASSIS_LIST.map((hull) => (
                    <button data-ui-button="standard" type="button" key={hull.id}
                      className="hull-option" aria-pressed={hull.id === chassis.id}
                      onClick={() => onSelectChassis(hull)}>
                      <span className="hull-dot" style={{ backgroundColor: hull.primaryColor }} />
                      {hull.name}
                    </button>
                  ))}
                </div>
              </div>
              <ShipPreviewCanvas chassis={chassis} loadout={loadout} scale={2.1}
                className="hangar-preview" heightClass="hangar-preview-canvas"
                isDrydockGantry={true} highlightedSlot={activeHighlightedSlot} />
              <div className="hangar-stats" aria-label="Thông số tàu">
                <div><span>Sát thương</span><strong>{Math.round(metrics.totalDamage)}</strong></div>
                <div><span>Tốc độ bắn</span><strong>{fireRatePerSec} <small>phát/s</small></strong></div>
                <div><span>Giáp / khiên</span><strong>{metrics.maxHp} / {metrics.maxShield}</strong></div>
                <div><span>Tản nhiệt / hút</span><strong>{Math.round(metrics.coolingRate)}/s · {metrics.tractorRadius}m</strong></div>
              </div>
              <div className="hangar-synergies">
                <Flame className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Cộng hưởng</span>
                {activeSynergies.length ? activeSynergies.map((syn) => (
                  <span key={syn.id} className="synergy-tag" style={{ color: syn.accentHex }}
                    title={syn.description}>{syn.name}</span>
                )) : <small>Chưa kích hoạt</small>}
              </div>
            </div>

            <div className="hangar-config">
              <div className="config-heading">
                <h3>Vị trí trang bị</h3>
                <span>{Object.values(loadout).filter(Boolean).length}/4 đã lắp</span>
              </div>
              <div className="slot-grid" role="group" aria-label="Chọn vị trí trang bị">
                {slots.map((slot) => {
                  const part = loadout[slot];
                  const meta = SLOT_GANTRY_META[slot];
                  return (
                    <button data-ui-button="standard" type="button" key={slot} className="slot-choice"
                      aria-pressed={selectedSlot === slot} onClick={() => selectSlot(slot)}>
                      <span className="slot-index">#{meta.indexBadge}</span>
                      <span className="slot-choice-copy">
                        <strong>{meta.shortTitle}</strong>
                        <small>{part ? part.name : 'Chưa lắp'}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="module-detail">
                <div className="module-detail-heading">
                  <div>
                    <div className="section-label">{selectedMeta.shortTitle}</div>
                    <h3>{selectedPart ? selectedPart.name : 'Vị trí trống'}</h3>
                  </div>
                  {selectedPart && selectedRarity && (
                    <span className="module-rarity" style={{ color: selectedRarity.color }}>
                      {selectedRarity.label} · C{selectedPart.tier}
                    </span>
                  )}
                </div>
                {selectedPart ? (
                  <>
                    <div className="module-stats">
                      <span>+{selectedPart.damageBonus} sát thương</span>
                      <span>+{Math.round(selectedPart.fireRateBonus * 100)}% tốc</span>
                      <span>+{selectedPart.shieldBonus} khiên</span>
                    </div>
                    <p>{selectedPart.specialEffect || selectedPart.description}</p>
                  </>
                ) : (
                  <p>{selectedMeta.blueprintHint}</p>
                )}
                <div className="module-actions">
                  {selectedPart && (
                    <>
                      <button data-ui-button="standard" type="button" className="module-upgrade"
                        disabled={selectedPart.tier >= 5 || scrap < selectedCost}
                        onClick={() => onUpgradeEquippedSlot(selectedSlot)}>
                        <ArrowUpCircle className="w-4 h-4" />
                        {selectedPart.tier >= 5 ? 'Cấp tối đa' : `Nâng cấp · ${selectedCost}`}
                      </button>
                      <button data-ui-button="standard" type="button" className="module-remove"
                        onClick={() => onUnequipSlot(selectedSlot)}>Tháo</button>
                    </>
                  )}
                  <button data-ui-button="standard" type="button" className="module-browse"
                    onClick={viewSlotInventory}>Xem linh kiện ({selectedSpares})</button>
                </div>
              </div>
            </div>
          </section>

          {/* ===================================================================== */}
          {/* SECTION 2: BOTTOM 3-TAB ENGINEERING & LOGISTICS DOCK                  */}
          {/* ===================================================================== */}
          <div ref={inventorySectionRef} className="hangar-inventory rounded-2xl bg-slate-950/85 border border-slate-800 overflow-hidden">
            {/* Engineering Sub-Navigation Tabs */}
            <div className="hangar-tabs px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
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

              <button data-ui-button="standard" type="button" className="back-to-ship"
                onClick={() => overviewRef.current?.scrollIntoView({ block: 'start' })}>
                <ArrowRight className="w-4 h-4 rotate-180" /> Về tàu
              </button>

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
                                onClick={() => {
                                  setFocusedSlot(part.slot);
                                  onEquipPart(part);
                                }}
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
