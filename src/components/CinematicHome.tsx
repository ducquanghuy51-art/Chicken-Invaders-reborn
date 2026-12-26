import { ArrowRight, BookOpen, Cpu, Play, RotateCcw, Trophy, Volume2, VolumeX, Wrench } from 'lucide-react';
import { HULL_CHASSIS_LIST } from '../game/salvageData';
import type { HullChassis } from '../game/types';
import { HullArt } from './HangarArt';
import './cinematicHome.css';

interface Props {
  chassis: HullChassis;
  wave: number;
  scrap: number;
  highScore: number;
  muted: boolean;
  onSelectChassis: (hull: HullChassis) => void;
  onPlay: () => void;
  onRestart: () => void;
  onHangar: () => void;
  onCodex: () => void;
  onToggleMute: () => void;
}

function CommandInsignia() {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M24 3 42 13v21L24 45 6 34V13L24 3Z" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M24 9 36 16v14L24 38 12 30V16L24 9Z" stroke="currentColor" opacity=".45"/>
    <path d="m24 12 5 15-5 8-5-8 5-15Z" fill="currentColor"/>
    <path d="m18 23-7-4 3 8 6 4m10-8 7-4-3 8-6 4" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
  </svg>;
}

function FlightPortrait({ chassis }: { chassis: HullChassis }) {
  return <div className="home-flight-art" key={chassis.id}>
    <img src={'/home/' + chassis.id.toLowerCase() + '.webp'} alt={'Minh họa chiến cơ ' + chassis.name} draggable={false}/>
  </div>;
}

export function CinematicHome(props: Props) {
  const { chassis, wave, scrap, highScore, muted } = props;
  return <section className="cinematic-home">
    <div className="home-backdrop" aria-hidden="true"/>
    <div className="home-shade" aria-hidden="true"/>
    <div className="home-frame">
      <header className="home-header">
        <div className="home-command"><span className="home-insignia"><CommandInsignia/></span>
          <span><strong>Trạm chỉ huy</strong><small>Chicken Invaders Reborn</small></span>
        </div>
        <div className="home-header-actions">
          <div className="home-resource" title="Phế liệu"><Cpu size={17}/><span><small>Phế liệu</small><b>{scrap.toLocaleString('vi-VN')}</b></span></div>
          <div className="home-resource score" title="Điểm cao nhất"><Trophy size={17}/><span><small>Kỷ lục</small><b>{highScore.toLocaleString('vi-VN')}</b></span></div>
          <button className="home-icon-btn" onClick={props.onToggleMute} aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
            {muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}
          </button>
        </div>
      </header>
      <div className="home-main">
        <div className="home-intro">
          <div className="home-overline"><i/> Chiến dịch không gian</div>
          <h1 className="home-title" aria-label="Chicken Invaders Reborn"><span>Chicken</span><span>Invaders</span><em>Reborn</em></h1>
          <p className="home-story">Nâng cấp chiến cơ, thu hồi công nghệ và dẫn đầu cuộc phản công trước hạm đội Gà Vũ Trụ.</p>
          <div className="home-actions">
            <button className="home-play" onClick={props.onPlay}>
              <span className="home-play-symbol"><Play size={20} fill="currentColor"/></span>
              <span><strong>{wave > 1 ? 'Tiếp tục' : 'Chơi ngay'}</strong><small>Đợt {String(wave).padStart(2, '0')}</small></span>
              <ArrowRight className="home-play-arrow" size={19}/>
            </button>
            <div className="home-secondary">
              <button onClick={props.onHangar}><Wrench size={17}/> Xưởng trang bị</button>
              <button onClick={props.onCodex}><BookOpen size={17}/> Cẩm nang</button>
              {wave > 1 && <button onClick={props.onRestart}><RotateCcw size={17}/> Chơi mới</button>}
            </div>
          </div>
        </div>
        <div className="home-fleet">
          <div className="home-flight-stage">
            <div className="home-flight-orbit" aria-hidden="true"/>
            <FlightPortrait chassis={chassis}/>
            <div className="home-flight-caption"><i/><span><small>Chiến cơ hiện tại</small><strong>{chassis.name}</strong></span></div>
          </div>
          <div className="home-fleet-picker">
            <div className="home-picker-label"><span>Chọn chiến cơ</span><i/></div>
            <div className="home-hull-grid">
              {HULL_CHASSIS_LIST.map(hull => <button key={hull.id} className={'home-hull ' + (chassis.id === hull.id ? 'selected' : '')}
                style={{ '--hull-color': hull.primaryColor } as React.CSSProperties} aria-pressed={chassis.id === hull.id} aria-label={hull.name} title={hull.name}
                onClick={() => props.onSelectChassis(hull)}>
                <HullArt hull={hull}/><span><strong><span className="home-hull-full">{hull.name}</span><span className="home-hull-short">{hull.id === 'TITAN' ? 'Aegis' : hull.id === 'VALKYRIE' ? 'Valkyrie' : 'Vanguard'}</span></strong><small>Giáp {hull.baseHp} · Khiên {hull.baseShield}</small></span>
              </button>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
