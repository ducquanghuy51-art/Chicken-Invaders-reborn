import { ArrowUpLeft, ArrowUpRight, Cpu, Crosshair, Flame, House, Magnet, Pause, Play, Radar, Trophy, Volume2, VolumeX, Wrench, Zap } from 'lucide-react';
import { ELEMENT_META, SLOT_LABELS } from '../game/salvageData';
import type { ShipLoadout, SlotType } from '../game/types';
import './missionHud.css';

type HudReadings = {
  hp: number; maxHp: number; shield: number; maxShield: number; heat: number;
  overheated: boolean; overdriveEnergy: number; overdriveActive: boolean;
  comboMultiplier: number; enemiesRemaining: number; tractorActive: boolean;
};
type Props = {
  wave: number; score: number; readings: HudReadings; loadout: ShipLoadout; canOverdrive: boolean;
  isPaused: boolean; muted: boolean; onToggleMute: () => void;
  onOverdrive: () => void; onHome: () => void; onHangar: () => void; onPause: () => void;
};
const slots: { key: SlotType; icon: typeof Crosshair; label: string }[] = [
  { key: 'primaryWeapon', icon: Crosshair, label: 'Pháo' },
  { key: 'leftWingModule', icon: ArrowUpLeft, label: 'Cánh trái' },
  { key: 'rightWingModule', icon: ArrowUpRight, label: 'Cánh phải' },
  { key: 'reactorCore', icon: Cpu, label: 'Lõi' },
];
const percent = (value: number, max: number) => Math.min(100, Math.max(0, value / Math.max(1, max) * 100));

function Gauge({ label, value, max, tone }: { label: string; value: number; max: number; tone: 'hull' | 'shield' }) {
  return <div className={`mission-gauge mission-gauge--${tone}`}>
    <div className="mission-gauge-label"><span>{label}</span><strong>{value}<small> / {max}</small></strong></div>
    <div className="mission-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <i style={{ width: `${percent(value, max)}%` }} />
    </div>
  </div>;
}

export function MissionHud({ wave, score, readings: h, loadout, canOverdrive, isPaused, muted, onToggleMute, onOverdrive, onHome, onHangar, onPause }: Props) {
  const golden = h.heat >= 75 && h.heat <= 98 && !h.overheated;
  const power = h.overdriveActive ? 100 : percent(h.overdriveEnergy, 100);
  return <header className="mission-hud" aria-label="Thông tin nhiệm vụ">
    <div className="mission-id">
      <div className="mission-id-icon"><Radar size={19} strokeWidth={1.8} /></div>
      <div><span className="mission-eyebrow">Nhiệm vụ</span><strong>Đợt {String(wave).padStart(2, '0')}</strong>
        <div className="mission-status"><span><Crosshair size={12} /> {h.enemiesRemaining} mục tiêu</span>
          {h.tractorActive && <span className="mission-tractor-state" title="Tia hút đang bật" aria-label="Tia hút đang bật"><Magnet size={12}/></span>}</div>
      </div>
    </div>
    <div className="mission-score" title={`Điểm: ${score.toLocaleString('vi-VN')}`}>
      <span><Trophy size={13}/> Điểm</span>
      <strong>{score >= 1000000 ? new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(score) : score.toLocaleString('vi-VN')}</strong>
      {h.comboMultiplier > 1 && <small>×{h.comboMultiplier.toFixed(2)}</small>}
    </div>
    <div className="mission-vitals">
      <Gauge label="Giáp" value={h.hp} max={h.maxHp} tone="hull" />
      <Gauge label="Khiên" value={h.shield} max={h.maxShield} tone="shield" />
    </div>
    <div className="mission-power">
      <div className="mission-heat-label"><span><Flame size={14} /> Nhiệt</span>
        <strong className={h.overheated ? 'is-hot' : golden ? 'is-gold' : ''}>{h.heat}%</strong></div>
      <div className="mission-heat-track" role="progressbar" aria-label="Nhiệt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={h.heat}>
        <i className={h.overheated ? 'is-hot' : golden ? 'is-gold' : ''} style={{ width: `${percent(h.heat, 100)}%` }} />
      </div>
      <button className={`mission-overdrive ${h.overdriveActive ? 'is-active' : canOverdrive ? 'is-ready' : ''}`}
        onClick={onOverdrive} disabled={!canOverdrive} title="Kích hoạt Overdrive (Space)">
        <i style={{ width: `${power}%` }} /><span><Zap size={13} /> Overdrive</span>
        <strong>{h.overdriveActive ? 'Đang bật' : canOverdrive ? 'Sẵn sàng' : `${h.overdriveEnergy}%`}</strong>
      </button>
    </div>
    <div className="mission-modules" aria-label="Trang bị">
      {slots.map(({ key, icon: Icon, label }) => {
        const part = loadout[key];
        const title = `${SLOT_LABELS[key].name}: ${part ? `${part.name} · Cấp ${part.tier}` : 'Trống'}`;
        return <button key={key} onClick={onHangar} title={title} aria-label={`${label}: ${part ? `cấp ${part.tier}` : 'trống'}`}
          className={`mission-module ${part ? 'is-equipped' : ''}`}>
          <Icon size={15} className={part ? ELEMENT_META[part.element].textClass : ''} />
          <span>{part ? `C${part.tier}` : '—'}</span>
        </button>;
      })}
    </div>
    <nav className="mission-actions" aria-label="Điều khiển nhiệm vụ">
      <button onClick={onHome} title="Về trang chính" aria-label="Về trang chính"><House size={19} /></button>
      <button onClick={onHangar} title="Mở xưởng (H)" aria-label="Mở xưởng"><Wrench size={18} /></button>
      <button onClick={onToggleMute} title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
        {muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}
      </button>
      <button className={'mission-pause ' + (isPaused ? 'is-paused' : '')} onClick={onPause}
        title={isPaused ? 'Tiếp tục (P)' : 'Tạm dừng (P)'} aria-label={isPaused ? 'Tiếp tục' : 'Tạm dừng'} aria-pressed={isPaused}>
        {isPaused ? <Play size={19} fill="currentColor"/> : <Pause size={19}/>}
      </button>
    </nav>
  </header>;
}
