import React, { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Crosshair, Layers } from 'lucide-react';
import { drawCyberChicken } from '../game/canvasRenderer';
import {
  ELEMENT_META,
  ENEMY_PROFILES,
  PART_BLUEPRINTS,
  RARITY_META,
  SLOT_LABELS,
  SYNERGY_RULES,
} from '../game/salvageData';
import { EnemyEntity, EnemyKind } from '../game/types';

interface CodexModalProps {
  onClose: () => void;
}

const EnemyHoloPreview: React.FC<{ kind: EnemyKind }> = ({ kind }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 130;
    const H = 110;
    canvas.width = W;
    canvas.height = H;

    const isBoss = kind === 'BOSS_DREADNOUGHT' || kind === 'BOSS_EMPEROR';
    const dummyEnemy: EnemyEntity = {
      id: `preview_${kind}`,
      kind,
      name: kind,
      x: W / 2,
      y: H / 2 + 6,
      targetX: W / 2,
      targetY: H / 2 + 6,
      vx: 0,
      vy: 0,
      radius: isBoss ? 28 : 23,
      hp: 100,
      maxHp: 100,
      armor: 5,
      isBoss,
      phase: 1,
      shootTimer: 1,
      animPhase: 0,
      slowTimer: 0,
      burnTimer: 0,
      hitFlash: 0,
      leftWingHp: 100,
      rightWingHp: 100,
    };

    let animId = 0;
    let time = 0;
    let lastNow = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      time += dt;

      ctx.fillStyle = '#070B12';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.5)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }

      ctx.save();
      if (isBoss) {
        ctx.translate(W / 2, H / 2 + 6);
        ctx.scale(0.68, 0.68);
        ctx.translate(-W / 2, -(H / 2 + 6));
      }
      drawCyberChicken(ctx, dummyEnemy, time);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [kind]);

  return (
    <canvas
      ref={canvasRef}
      className="enemy-preview w-[130px] h-[110px] rounded-xl border border-slate-800 bg-[#070B12] shrink-0"
    />
  );
};

export const CodexModal: React.FC<CodexModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'ENEMIES' | 'SYNERGIES' | 'BLUEPRINTS'>('ENEMIES');

  return (
    <div data-dialog-overlay="" className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md overflow-y-auto p-2 sm:p-4 md:p-8 flex items-center justify-center">
      <div data-dialog-panel="" role="dialog" aria-modal="true" aria-labelledby="codex-title" className="w-full max-w-[1080px] bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 md:p-8 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-3 pb-3 sm:pb-5 border-b border-slate-800">
          <div className="min-w-0">
            <p className="text-xs sm:text-xs text-sky-400 font-medium">
              CƠ SỞ DỮ LIỆU CHIẾN THUẬT
            </p>
            <h2 id="codex-title" className="text-lg sm:text-2xl font-bold text-slate-100 mt-0.5">
              Cẩm nang chiến đấu
            </h2>
          </div>

          <button data-ui-button="standard"
            onClick={onClose}
            className="px-3 sm:px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Segmented Control */}
        <div className="codex-tabs flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl w-full sm:w-fit max-w-full overflow-x-auto mt-3 sm:mt-5">
          <button data-ui-button="standard"
            onClick={() => setTab('ENEMIES')}
            aria-pressed={tab === 'ENEMIES'}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'ENEMIES'
                ? 'bg-slate-800 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Kẻ địch</span>
          </button>
          <button data-ui-button="standard"
            onClick={() => setTab('SYNERGIES')}
            aria-pressed={tab === 'SYNERGIES'}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'SYNERGIES'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hợp nhất vũ khí</span>
          </button>
          <button data-ui-button="standard"
            onClick={() => setTab('BLUEPRINTS')}
            aria-pressed={tab === 'BLUEPRINTS'}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'BLUEPRINTS'
                ? 'bg-slate-800 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Linh kiện</span>
          </button>
        </div>

        {/* Content */}
        <div className="mt-6 max-h-[62vh] overflow-y-auto pr-1">
          {tab === 'ENEMIES' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ENEMY_PROFILES.map((enemy) => (
                <div
                  key={enemy.kind}
                  className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-4"
                >
                  <EnemyHoloPreview kind={enemy.kind} />
                  <div className="min-w-0 flex-1">
                    <div className="enemy-meta flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span>{enemy.role}</span>
                      <span className="font-mono text-amber-400 tabular-nums">
                        Rơi đồ: {Math.round(enemy.dropChance * 100)}%
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-100 mt-1 truncate">
                      {enemy.name}
                    </h3>
                    <div className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                      HP {enemy.baseHp} · Giáp {enemy.armor} · Hệ {ELEMENT_META[enemy.preferredElement].name}
                    </div>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {enemy.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'SYNERGIES' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SYNERGY_RULES.map((syn) => (
                <div
                  key={syn.id}
                  className="p-4 rounded-xl bg-slate-950/80 border border-slate-800"
                >
                  <div className="text-xs text-slate-400">{syn.tagline}</div>
                  <h3 className="text-base font-bold text-amber-300 mt-1">
                    {syn.name}
                  </h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    {syn.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'BLUEPRINTS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {PART_BLUEPRINTS.map((bp) => {
                const elem = ELEMENT_META[bp.element];
                const rarity = RARITY_META[bp.baseRarity];
                return (
                  <div
                    key={bp.blueprintId}
                    className="p-4 rounded-xl bg-slate-950/80 border border-slate-800"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{SLOT_LABELS[bp.slot].name}</span>
                      <span className={rarity.textClass}>{rarity.label}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-100 mt-1">
                      {bp.name}
                    </h3>
                    <div className="text-xs mt-1">
                      <span className={elem.textClass}>{elem.name}</span>
                      <span className="text-slate-500"> · </span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        Sát thương gốc {bp.baseDamage} · Khiên +{bp.baseShield}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-2">{bp.description}</p>
                    <p className="text-sm text-sky-300 mt-1">{bp.specialEffect}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
