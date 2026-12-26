import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpCircle, Check, ChevronRight, CircleDollarSign, Cpu, FlaskConical,
  Layers3, Link2, Plane, Plus, Shield, Sparkles, Trash2, Wrench, X, Zap,
  Flame, Magnet, Play,
} from 'lucide-react';
import {
  computeSalvageScrapValue, computeShipMetrics, ELEMENT_META, getActiveSynergies,
  HULL_CHASSIS_LIST, previewFusionResult, RARITY_META, SLOT_LABELS, SYNERGY_RULES,
} from '../game/salvageData';
import type {
  HullChassis, HullUpgrades, SalvagePart, ShipLoadout, SlotType,
} from '../game/types';
import { ShipPreviewCanvas } from './ShipPreviewCanvas';
import { ElementMark, HullArt, PartArt } from './HangarArt';
import './hangarStudio.css';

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
  onFuseParts: (a: SalvagePart, b: SalvagePart, autoEquip?: boolean) => void;
  onUpgradeHullStat: (stat: keyof HullUpgrades) => void;
  onCloseAndLaunch: () => void;
}

type StudioTab = 'inventory' | 'fusion' | 'synergy' | 'hull';
const SLOTS: SlotType[] = ['primaryWeapon', 'leftWingModule', 'rightWingModule', 'reactorCore'];
const TABS = [
  { id: 'inventory', label: 'Kho linh kiện', icon: Layers3, caption: 'Trang bị' },
  { id: 'fusion', label: 'Hợp nhất', icon: FlaskConical, caption: 'Chế tác' },
  { id: 'synergy', label: 'Cộng hưởng', icon: Link2, caption: 'Nguyên tố' },
  { id: 'hull', label: 'Khung tàu', icon: Plane, caption: 'Kỹ thuật' },
] as const;
const UPGRADES = [
  { key: 'hullLevel', title: 'Giáp khung', desc: '+25 giáp tối đa mỗi cấp', cost: 40, icon: Shield, color: '#62dcb1' },
  { key: 'shieldLevel', title: 'Khiên năng lượng', desc: '+20 khiên và tăng hồi phục', cost: 40, icon: Sparkles, color: '#5bcaff' },
  { key: 'coolingLevel', title: 'Tản nhiệt', desc: '+15% hiệu quả làm mát mỗi cấp', cost: 35, icon: Flame, color: '#ffad63' },
  { key: 'tractorLevel', title: 'Từ trường thu hồi', desc: '+35 m bán kính hút mỗi cấp', cost: 35, icon: Magnet, color: '#ba9cff' },
] as const;
const tint = (color: string) => ({ '--accent': color } as React.CSSProperties);

function PartIdentity({ part, large = false }: { part: SalvagePart; large?: boolean }) {
  const element = ELEMENT_META[part.element];
  return <div className={'studio-part-identity' + (large ? ' is-large' : '')} style={tint(element.color)}>
    <div className="studio-art-well"><PartArt element={part.element} slot={part.slot} /></div>
    <div className="studio-part-copy">
      <span className="studio-kicker"><ElementMark element={part.element} size={14} /> {element.name}</span>
      <strong>{part.name}</strong>
      <small>{SLOT_LABELS[part.slot].short} · Cấp {part.tier}</small>
    </div>
  </div>;
}

function PartCard({ part, equipped, onEquip, onScrap, confirming, setConfirming }: {
  part: SalvagePart; equipped: SalvagePart | null; onEquip: () => void; onScrap: () => void;
  confirming: boolean; setConfirming: (value: boolean) => void;
}) {
  const rarity = RARITY_META[part.rarity];
  const diff = part.damageBonus - (equipped?.damageBonus ?? 0);
  return <article className="studio-part-card" style={tint(ELEMENT_META[part.element].color)}>
    <div className="studio-card-top"><span className="studio-rarity" style={tint(rarity.color)}>{rarity.label}</span><span>C{part.tier}</span></div>
    <PartIdentity part={part} />
    <div className="studio-part-stats">
      <div><span>Sát thương</span><b>+{part.damageBonus} {equipped && <i title="Chênh lệch so với đang lắp" className={diff >= 0 ? 'positive' : 'negative'}>{diff >= 0 ? '+' : ''}{diff}</i>}</b></div>
      <div><span>Tốc bắn</span><b>+{Math.round(part.fireRateBonus * 100)}%</b></div>
      <div><span>Khiên</span><b>+{part.shieldBonus}</b></div>
    </div>
    {confirming ? <div className="studio-confirm">
      <span>Phân rã linh kiện này?</span>
      <button className="studio-btn danger" onClick={onScrap}>Phân rã</button>
      <button className="studio-btn" onClick={() => setConfirming(false)}>Hủy</button>
    </div> : <div className="studio-card-actions">
      <button className="studio-btn primary" onClick={onEquip}><Plus size={16}/> Lắp lên tàu</button>
      <button className="studio-btn icon" onClick={() => setConfirming(true)} title={'Phân rã +' + computeSalvageScrapValue(part)} aria-label={'Phân rã ' + part.name}><Trash2 size={16}/></button>
    </div>}
  </article>;
}

export const HangarModal: React.FC<HangarModalProps> = (props) => {
  const { chassis, onSelectChassis, loadout, inventory, scrap, hullUpgrades, wave, launchLabel,
    onClose, onEquipPart, onUnequipSlot, onUpgradeEquippedSlot, onSalvagePartToScrap,
    onFuseParts, onUpgradeHullStat, onCloseAndLaunch } = props;
  const [tab, setTab] = useState<StudioTab>('inventory');
  const [filter, setFilter] = useState<SlotType | 'ALL'>('ALL');
  const [slot, setSlot] = useState<SlotType>('primaryWeapon');
  const [selection, setSelection] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const stockRef = useRef<HTMLElement>(null);
  const metrics = computeShipMetrics(chassis, loadout, hullUpgrades);
  const activeSynergies = getActiveSynergies(loadout);
  const equippedElements = new Set(Object.values(loadout).filter(Boolean).map(p => p!.element));
  const selectedPart = loadout[slot];
  const commonParts = inventory.filter(p => p.rarity === 'COMMON');
  const selectedIds = selection.filter(id => inventory.some(p => p.id === id));
  const partA = inventory.find(p => p.id === selectedIds[0]);
  const partB = inventory.find(p => p.id === selectedIds[1]);
  const preview = partA && partB ? previewFusionResult(partA, partB) : null;
  const pairs = useMemo(() => {
    const first = new Map<string, SalvagePart>();
    const result: [SalvagePart, SalvagePart][] = [];
    for (const part of inventory) {
      const key = part.slot + ':' + part.element;
      const other = first.get(key);
      if (other) { result.push([other, part]); first.delete(key); }
      else first.set(key, part);
      if (result.length === 3) break;
    }
    return result;
  }, [inventory]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); setConfirm(null); }, [tab]);
  const chooseSlot = (next: SlotType) => { setSlot(next); setFilter(next); };
  const togglePart = (id: string) => {
    setNotice('');
    setSelection(prev => {
      const valid = prev.filter(v => inventory.some(p => p.id === v));
      if (valid.includes(id)) return valid.filter(v => v !== id);
      return valid.length >= 2 ? [valid[1], id] : [...valid, id];
    });
  };
  const fuse = (equip: boolean) => {
    if (!partA || !partB || !preview) return;
    onFuseParts(partA, partB, equip);
    setSelection([]);
    setNotice(equip ? 'Đã hợp nhất và lắp lên tàu.' : 'Đã hợp nhất vào kho linh kiện.');
  };
  const showSlot = (next: SlotType) => { chooseSlot(next); setTab('inventory'); };

  return <div data-dialog-overlay="" className="studio-overlay">
    <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="hangar-title" className="hangar-studio">
      <header className="studio-header">
        <div className="studio-brand">
          <div className="studio-emblem"><Wrench size={23}/></div>
          <div><div className="studio-eyebrow">Trạm kỹ thuật · Đợt {wave}</div><h2 id="hangar-title">Xưởng trang bị</h2></div>
        </div>
        <div className="studio-header-actions">
          <div className="studio-wallet"><CircleDollarSign size={19}/><span><small>Phế liệu</small><b>{scrap.toLocaleString('vi-VN')}</b></span></div>
          <button className="studio-btn primary launch" onClick={onCloseAndLaunch}><Play size={16} fill="currentColor"/><span>{launchLabel}</span></button>
          <button className="studio-btn icon" onClick={onClose} aria-label="Đóng xưởng"><X size={20}/></button>
        </div>
      </header>
      <nav className="studio-nav" aria-label="Khu vực xưởng">
        {TABS.map(({ id, label, icon: Icon, caption }) => <button key={id} className={'studio-tab ' + (tab === id ? 'active' : '')}
          aria-pressed={tab === id} onClick={() => setTab(id)}>
          <Icon size={19}/><span><strong>{label}</strong><small>{caption}</small></span>
          {id === 'inventory' && <em>{inventory.length}</em>}
        </button>)}
      </nav>
      <div className="studio-scroll" ref={scrollRef}>
        {tab === 'inventory' && <div className="studio-inventory-layout">
          <aside className="studio-ship-panel">
            <div className="studio-panel-heading"><span className="studio-eyebrow">Cấu hình hiện tại</span><h3>{chassis.name}</h3></div>
            <ShipPreviewCanvas chassis={chassis} loadout={loadout} scale={2.1} className="studio-preview"
              heightClass="studio-preview-canvas" compact isDrydockGantry highlightedSlot={slot}/>
            <div className="studio-metrics">
              <span><b>{Math.round(metrics.totalDamage)}</b>Sát thương</span>
              <span><b>{metrics.maxHp}</b>Giáp</span>
              <span><b>{metrics.maxShield}</b>Khiên</span>
            </div>
            <div className="studio-subheading"><h4>Vị trí trang bị</h4><span>{Object.values(loadout).filter(Boolean).length}/4</span></div>
            <div className="studio-slot-grid">
              {SLOTS.map(s => <button key={s} className={'studio-slot ' + (slot === s ? 'active' : '')} aria-pressed={slot === s} onClick={() => chooseSlot(s)}>
                <span className="slot-dot"/><span><b>{SLOT_LABELS[s].short}</b><small>{loadout[s]?.name || 'Trống'}</small></span>
              </button>)}
            </div>
            <div className="studio-equipped">
              {selectedPart ? <>
                <PartIdentity part={selectedPart}/>
                <p>{selectedPart.specialEffect || selectedPart.description}</p>
                <div className="studio-card-actions">
                  <button className="studio-btn primary" disabled={selectedPart.tier >= 5 || scrap < selectedPart.tier * 45}
                    onClick={() => onUpgradeEquippedSlot(slot)}><ArrowUpCircle size={16}/> {selectedPart.tier >= 5 ? 'Cấp tối đa' : 'Nâng · ' + selectedPart.tier * 45}</button>
                  {slot !== 'primaryWeapon' ? <button className="studio-btn" onClick={() => onUnequipSlot(slot)}>Tháo</button> :
                    <button className="studio-btn" onClick={() => { setFilter(slot); stockRef.current?.scrollIntoView({ block: 'start' }); }}>Tìm thay thế</button>}
                </div>
              </> : <p>Chọn linh kiện trong kho để lắp vào vị trí này.</p>}
            </div>
          </aside>
          <section className="studio-content" ref={stockRef}>
            <div className="studio-section-head"><div><span className="studio-eyebrow">Kho dự trữ</span><h3>Linh kiện</h3></div><span className="studio-count">{inventory.length} linh kiện</span></div>
            <div className="studio-filters" aria-label="Lọc theo vị trí">
              <button aria-pressed={filter === 'ALL'} onClick={() => setFilter('ALL')}>Tất cả</button>
              {SLOTS.map(s => <button key={s} aria-pressed={filter === s} onClick={() => { setFilter(s); setSlot(s); }}>{SLOT_LABELS[s].short}</button>)}
            </div>
            {commonParts.length > 0 && <div className="studio-bulk">
              {confirm === 'bulk' ? <>
                <span>Phân rã {commonParts.length} linh kiện tiêu chuẩn?</span>
                <button className="studio-btn danger" onClick={() => { commonParts.forEach(p => onSalvagePartToScrap(p.id)); setConfirm(null); }}>Xác nhận</button>
                <button className="studio-btn" onClick={() => setConfirm(null)}>Hủy</button>
              </> : <button className="studio-text-btn" onClick={() => setConfirm('bulk')}><Trash2 size={14}/> Phân rã đồ tiêu chuẩn ({commonParts.length})</button>}
            </div>}
            <div className="studio-card-grid">
              {inventory.filter(p => filter === 'ALL' || p.slot === filter).map(p => <PartCard key={p.id} part={p}
                equipped={loadout[p.slot]} confirming={confirm === p.id} setConfirming={v => setConfirm(v ? p.id : null)}
                onEquip={() => { setSlot(p.slot); onEquipPart(p); }} onScrap={() => { onSalvagePartToScrap(p.id); setConfirm(null); }}/>)}
            </div>
            {!inventory.some(p => filter === 'ALL' || p.slot === filter) && <div className="studio-empty"><Cpu size={28}/><b>Kho đang trống</b><span>Thu hồi linh kiện trong trận hoặc tháo trang bị trên tàu.</span>
              {filter !== 'ALL' && <button className="studio-btn" onClick={() => setFilter('ALL')}>Xem tất cả</button>}</div>}
          </section>
        </div>}
        {tab === 'fusion' && <section className="studio-content studio-fusion">
          <div className="studio-section-head"><div><span className="studio-eyebrow">Phòng chế tác</span><h3>Hợp nhất linh kiện</h3><p>Chọn hai linh kiện để tạo phôi mới tối đa cấp 5. Phôi A quyết định loại kết quả.</p></div></div>
          {notice && <div className="studio-notice"><Check size={17}/>{notice}</div>}
          <div className="studio-fusion-bench">
            {[partA, partB].map((part, index) => <React.Fragment key={index}>
              <div className={'studio-bench-cell ' + (part ? 'filled' : '')}>
                <span className="studio-eyebrow">Phôi {index === 0 ? 'A' : 'B'}</span>
                {part ? <><PartIdentity part={part} large/><button className="studio-text-btn" onClick={() => togglePart(part.id)}>Bỏ chọn</button></> :
                  <div className="studio-bench-empty"><Plus size={24}/><span>Chọn từ kho bên dưới</span></div>}
              </div>
              <div className="studio-bench-operator">{index === 0 ? <Plus size={21}/> : <ArrowRight size={22}/>}</div>
            </React.Fragment>)}
            <div className="studio-bench-cell result">
              <span className="studio-eyebrow">Kết quả dự kiến</span>
              {preview ? <><PartIdentity part={preview} large/><div className="studio-card-actions">
                <button className="studio-btn primary" onClick={() => fuse(false)}>Hợp nhất</button>
                <button className="studio-btn" onClick={() => fuse(true)}>Hợp nhất & lắp</button>
              </div></> : <div className="studio-bench-empty"><Sparkles size={24}/><span>Chờ hai phôi</span></div>}
            </div>
          </div>
          {pairs.length > 0 && <div className="studio-recommend"><div className="studio-subheading"><h4>Cặp đồng bộ gợi ý</h4><Sparkles size={16}/></div>
            <div className="studio-pair-list">{pairs.map(([a, b]) => <button key={a.id + b.id} onClick={() => { setSelection([a.id, b.id]); setNotice(''); }}>
              <ElementMark element={a.element}/><span>{SLOT_LABELS[a.slot].short} · {ELEMENT_META[a.element].name}</span><ChevronRight size={16}/>
            </button>)}</div></div>}
          <div className="studio-subheading"><h4>Chọn phôi từ kho</h4><span>{selectedIds.length}/2</span></div>
          <div className="studio-select-grid">{inventory.map(p => <button key={p.id} className={'studio-select-part ' + (selectedIds.includes(p.id) ? 'active' : '')}
            aria-pressed={selectedIds.includes(p.id)} onClick={() => togglePart(p.id)}>
            <PartIdentity part={p}/><span className="studio-selection-number">{selectedIds.includes(p.id) ? selectedIds.indexOf(p.id) === 0 ? 'A' : 'B' : '+'}</span>
          </button>)}</div>
          {!inventory.length && <div className="studio-empty">Chưa có linh kiện trong kho.</div>}
        </section>}
        {tab === 'synergy' && <section className="studio-content studio-synergy">
          <div className="studio-section-head"><div><span className="studio-eyebrow">Ma trận nguyên tố</span><h3>Cộng hưởng</h3><p>Lắp hai nguyên tố tương thích để kích hoạt hiệu ứng chiến đấu.</p></div>
            <span className="studio-count">{activeSynergies.length}/{SYNERGY_RULES.length} kích hoạt</span></div>
          <div className="studio-synergy-grid">{SYNERGY_RULES.map(rule => {
            const active = activeSynergies.some(s => s.id === rule.id);
            return <article key={rule.id} className={'studio-synergy-card ' + (active ? 'active' : '')} style={tint(rule.accentHex)}>
              <div className="studio-synergy-visual">
                {rule.elements.map((el, i) => <React.Fragment key={el}>
                  {i === 1 && <span className="studio-link-line"><Link2 size={16}/></span>}
                  <span className="studio-element-orb" style={tint(ELEMENT_META[el].color)}><ElementMark element={el} size={28}/></span>
                </React.Fragment>)}
                <span className={'studio-state ' + (active ? 'on' : '')}>{active ? 'Đã kích hoạt' : 'Chưa kích hoạt'}</span>
              </div>
              <h4>{rule.name}</h4><small>{rule.tagline}</small><p>{rule.description}</p>
              <div className="studio-element-list">{rule.elements.map(el => <span key={el} style={tint(ELEMENT_META[el].color)}>
                <ElementMark element={el} size={14}/>{ELEMENT_META[el].name}{equippedElements.has(el) && <Check size={13}/>}
              </span>)}</div>
            </article>;
          })}</div>
          <button className="studio-btn" onClick={() => { setFilter('ALL'); setTab('inventory'); }}><Layers3 size={16}/> Chọn linh kiện</button>
        </section>}
        {tab === 'hull' && <section className="studio-content studio-hull">
          <div className="studio-section-head"><div><span className="studio-eyebrow">Bến kỹ thuật</span><h3>Khung tàu</h3><p>Chọn thân tàu và gia cố các hệ thống vĩnh viễn.</p></div></div>
          <div className="studio-hull-layout">
            <div className="studio-hull-showcase">
              <ShipPreviewCanvas chassis={chassis} loadout={loadout} scale={2.1} className="studio-preview"
                heightClass="studio-preview-canvas" compact isDrydockGantry/>
              <div className="studio-hull-options">{HULL_CHASSIS_LIST.map(h => <button key={h.id} style={tint(h.primaryColor)}
                className={'studio-hull-option ' + (h.id === chassis.id ? 'active' : '')} aria-pressed={h.id === chassis.id} onClick={() => onSelectChassis(h)}>
                <HullArt hull={h}/><strong>{h.name}</strong><small>{h.subtitle}</small>{h.id === chassis.id && <span><Check size={13}/> Đang chọn</span>}
              </button>)}</div>
              <div className="studio-hull-passive"><Zap size={17}/><span>{chassis.passiveDesc}</span></div>
            </div>
            <div className="studio-upgrades"><div className="studio-subheading"><h4>Gia cố vĩnh viễn</h4></div>
              {UPGRADES.map(({ key, title, desc, cost, icon: Icon, color }) => {
                const level = hullUpgrades[key], price = level * cost, max = level >= 8;
                return <article className="studio-upgrade-card" key={key} style={tint(color)}>
                  <div className="studio-upgrade-icon"><Icon size={20}/></div>
                  <div className="studio-upgrade-copy"><strong>{title}</strong><small>{desc}</small>
                    <div className="studio-level" aria-label={'Cấp ' + level + ' trên 8'}>{Array.from({ length: 8 }, (_, i) => <i key={i} className={i < level ? 'filled' : ''}/>)}</div>
                  </div>
                  <button className="studio-btn" disabled={max || scrap < price} onClick={() => onUpgradeHullStat(key)}>{max ? 'Tối đa' : 'Nâng · ' + price}</button>
                </article>;
              })}
            </div>
          </div>
        </section>}
      </div>
    </div>
  </div>;
};
