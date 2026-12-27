import { ArrowRight, Boxes, Crosshair, Flag, RotateCcw, ShieldAlert, ShieldCheck, Trophy } from 'lucide-react';
import './missionResult.css';

type ResultStat = { label: string; value: number; icon: typeof Trophy };
type ResultAction = { label: string; onClick: () => void; icon: typeof ArrowRight };

export function MissionResultDialog({ outcome, title, subtitle, stats, primary, secondary }: {
  outcome: 'complete' | 'lost'; title: string; subtitle: string;
  stats: ResultStat[]; primary: ResultAction; secondary: ResultAction;
}) {
  const Emblem = outcome === 'complete' ? ShieldCheck : ShieldAlert;
  const Primary = primary.icon, Secondary = secondary.icon;
  return <div data-dialog-overlay="" className={'mission-result-overlay ' + outcome}>
    <section data-dialog-panel="" className="mission-result" role="dialog" aria-modal="true" aria-labelledby="mission-result-title">
      <div className="result-hero">
        <div className="result-emblem" aria-hidden="true"><Emblem size={32} strokeWidth={1.65}/></div>
        <div><div className="result-kicker">{outcome === 'complete' ? 'Tín hiệu chiến thắng' : 'Tín hiệu chiến đấu đã mất'}</div>
          <h2 id="mission-result-title">{title}</h2><p>{subtitle}</p></div>
      </div>
      <div className="result-metrics">
        {stats.map(({ label, value, icon: Icon }) => <div key={label} className="result-metric">
          <Icon size={18}/><span>{label}</span><strong>{value.toLocaleString('vi-VN')}</strong>
        </div>)}
      </div>
      <div className="result-choices">
        <button className="result-secondary-action" onClick={secondary.onClick}><Secondary size={17}/>{secondary.label}</button>
        <button className="result-primary-action" onClick={primary.onClick}><Primary size={17}/>{primary.label}<ArrowRight size={17}/></button>
      </div>
    </section>
  </div>;
}

export function CampaignEndDialog({ wave, score, highScore, defeated, salvaged, onRetry, onRestart }: {
  wave: number; score: number; highScore: number; defeated: number; salvaged: number;
  onRetry: () => void; onRestart: () => void;
}) {
  return <MissionResultDialog outcome="lost" title="Kết thúc chiến dịch"
    subtitle={'Chiến cơ đã thất thủ ở đợt ' + String(wave).padStart(2, '0') + '. Xem lại kết quả trước khi xuất kích.'}
    stats={[
      { label: 'Tổng điểm', value: score, icon: Trophy },
      { label: 'Kỷ lục', value: highScore, icon: ShieldCheck },
      { label: 'Địch hạ gục', value: defeated, icon: Crosshair },
      { label: 'Linh kiện thu hồi', value: salvaged, icon: Boxes },
    ]}
    primary={{ label: 'Chơi lại đợt ' + wave, onClick: onRetry, icon: RotateCcw }}
    secondary={{ label: 'Chiến dịch mới', onClick: onRestart, icon: Flag }}/>;
}
