import { Archive, ArrowRightLeft, Pause, Radar, ShieldAlert, Swords, Wrench } from 'lucide-react';
import { ELEMENT_META, SLOT_LABELS } from '../game/salvageData';
import type { SalvagePart } from '../game/types';
import { PartArt } from './HangarArt';
import './missionFeedback.css';

export type MissionNotice = {
  kind: 'wave' | 'boss' | 'ambush';
  title: string;
  detail: string;
};

export function MissionAnnouncement({ notice }: { notice: MissionNotice }) {
  const Icon = notice.kind === 'wave' ? Radar : notice.kind === 'boss' ? ShieldAlert : Swords;
  const label = notice.kind === 'wave' ? 'Tín hiệu chiến thuật' : notice.kind === 'boss' ? 'Mục tiêu chủ lực' : 'Cảnh báo phục kích';
  return <div className={'mission-announcement mission-announcement--' + notice.kind} role="status">
    <span className="announcement-icon"><Icon size={19}/></span>
    <div><small>{label}</small><strong>{notice.title}</strong>{notice.detail && <span>{notice.detail}</span>}</div>
  </div>;
}

export function PauseIndicator() {
  return <div className="mission-pause-indicator" role="status">
    <Pause size={19} fill="currentColor"/><span>Đã tạm dừng</span>
  </div>;
}

export function QuickSwapNotice({ part, onReplace, onStore }: {
  part: SalvagePart; onReplace: () => void; onStore: () => void;
}) {
  return <aside className="quick-swap" aria-label="Linh kiện vừa thu hồi" style={{ '--swap-accent': ELEMENT_META[part.element].color } as React.CSSProperties}>
    <div className="quick-swap-art"><PartArt element={part.element} slot={part.slot}/></div>
    <div className="quick-swap-copy"><small><Wrench size={12}/> Đã thu hồi</small>
      <strong title={part.name}>{part.name}</strong><span>{SLOT_LABELS[part.slot].short} · Cấp {part.tier}</span></div>
    <div className="quick-swap-actions">
      <button className="replace" onClick={onReplace} aria-label="Thay thế ngay" title="Thay thế ngay (F)"><ArrowRightLeft size={20}/></button>
      <button onClick={onStore} aria-label="Cất vào kho" title="Cất vào kho"><Archive size={20}/></button>
    </div>
  </aside>;
}
