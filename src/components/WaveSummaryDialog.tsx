import { Boxes, CircleDollarSign, Play, Trophy, Wrench } from 'lucide-react';
import { MissionResultDialog } from './MissionResultDialog';

interface WaveSummaryDialogProps {
  wave: number; score: number; scrap: number; inventoryCount: number;
  onOpenHangar: () => void; onContinue: () => void;
}

export function WaveSummaryDialog({ wave, score, scrap, inventoryCount, onOpenHangar, onContinue }: WaveSummaryDialogProps) {
  return <MissionResultDialog outcome="complete" title={'Hoàn thành đợt ' + String(Math.max(1, wave - 1)).padStart(2, '0')}
    subtitle={'Đường bay đã thông. Chuẩn bị cho đợt ' + String(wave).padStart(2, '0') + '.'}
    stats={[
      { label: 'Tổng điểm', value: score, icon: Trophy },
      { label: 'Phế liệu', value: scrap, icon: CircleDollarSign },
      { label: 'Linh kiện trong kho', value: inventoryCount, icon: Boxes },
    ]}
    primary={{ label: 'Tiếp tục đợt ' + wave, onClick: onContinue, icon: Play }}
    secondary={{ label: 'Mở xưởng', onClick: onOpenHangar, icon: Wrench }}/>;
}
