import { Play, Wrench } from 'lucide-react';

interface WaveSummaryDialogProps {
  wave: number;
  score: number;
  scrap: number;
  inventoryCount: number;
  onOpenHangar: () => void;
  onContinue: () => void;
}

export function WaveSummaryDialog({
  wave, score, scrap, inventoryCount, onOpenHangar, onContinue,
}: WaveSummaryDialogProps) {
  return (
    <div data-dialog-overlay="" className="fixed inset-0 z-40 flex items-center justify-center">
      <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="wave-title"
        className="wave-summary w-full max-w-lg">
        <div className="wave-eyebrow">Kết quả chiến đấu</div>
        <h2 id="wave-title">Hoàn thành đợt {wave - 1}</h2>
        <div className="wave-stats">
          <div><span>Điểm</span><strong>{score.toLocaleString()}</strong></div>
          <div><span>Phế liệu</span><strong>{scrap.toLocaleString()}</strong></div>
          <div><span>Linh kiện</span><strong>{inventoryCount} món</strong></div>
        </div>
        <div className="result-actions">
          <button data-ui-button="standard" type="button" className="result-secondary" onClick={onOpenHangar}>
            <Wrench className="w-4 h-4" /><span>Nâng cấp tàu tại xưởng</span>
          </button>
          <button data-ui-button="standard" type="button" className="result-primary" onClick={onContinue}>
            <Play className="w-4 h-4 fill-current" /><span>Tiếp tục đợt {wave}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
