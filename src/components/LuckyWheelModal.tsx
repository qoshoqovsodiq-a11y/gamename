import React, { useState } from 'react';
import { Gem, Gift, Sparkles, X } from 'lucide-react';
import { SPIN_COST_GEMS, WHEEL_REWARDS } from '../game/data';
import type { WheelReward } from '../game/types';

interface LuckyWheelModalProps {
  open: boolean;
  onClose: () => void;
  gems: number;
  infiniteMode: boolean;
  freeSpinReadyInSec: number;
  onSpinWin: (reward: WheelReward, usedFree: boolean) => void;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  open,
  onClose,
  gems,
  infiniteMode,
  freeSpinReadyInSec,
  onSpinWin,
}) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastWon, setLastWon] = useState<WheelReward | null>(null);

  if (!open) return null;

  const isFreeReady = infiniteMode || freeSpinReadyInSec <= 0;
  const canSpin = !spinning && (isFreeReady || gems >= SPIN_COST_GEMS);
  const sliceAngle = 360 / WHEEL_REWARDS.length;

  const handleSpin = () => {
    if (!canSpin) return;
    setSpinning(true);
    setLastWon(null);
    const usedFree = isFreeReady;

    const winIndex = Math.floor(Math.random() * WHEEL_REWARDS.length);
    const reward = WHEEL_REWARDS[winIndex];

    // Rotate so chosen slice lands directly under the top pointer (0 deg)
    const targetSliceCenter = winIndex * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - targetSliceCenter) % 360;
    const currentMod = rotation % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;

    setRotation(nextRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setLastWon(reward);
      onSpinWin(reward, usedFree);
    }, 2800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wheel-title"
      onClick={() => {
        if (!spinning) onClose();
      }}
    >
      <div
        className="animate-sheet-in w-full max-w-sm rounded-2xl border border-[#2E3647] bg-[#161A22] p-5 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#F5A623]" />
            <h2 id="wheel-title" className="font-display text-lg font-bold text-[#F4F5F7]">
              Omad G'ildiragi
            </h2>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label="Yopish"
            className="btn-tactile-hud flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#A8B2C5] hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-[#9BA3B4] font-mono-num">
          <Gem className="h-3.5 w-3.5 text-[#38BDF8]" />
          {infiniteMode ? '∞ Kristal' : `${gems} Kristal`}
        </p>

        {/* Wheel + top pointer */}
        <div className="relative mx-auto mt-4 flex h-60 w-60 items-center justify-center">
          {/* Pointer arrow */}
          <div className="absolute -top-2 left-1/2 z-20 -translate-x-1/2">
            <div className="h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-[#FFE082] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]" />
          </div>

          <svg
            viewBox="0 0 240 240"
            className="h-full w-full rounded-full border-4 border-[#F5A623]/70 shadow-[0_0_28px_rgba(245,166,35,0.22)]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 2.75s cubic-bezier(0.14, 0.92, 0.22, 1)' : 'none',
            }}
          >
            {WHEEL_REWARDS.map((rew, idx) => {
              const startRad = ((idx * sliceAngle - 90) * Math.PI) / 180;
              const endRad = (((idx + 1) * sliceAngle - 90) * Math.PI) / 180;
              const x1 = 120 + 116 * Math.cos(startRad);
              const y1 = 120 + 116 * Math.sin(startRad);
              const x2 = 120 + 116 * Math.cos(endRad);
              const y2 = 120 + 116 * Math.sin(endRad);
              const midDeg = idx * sliceAngle + sliceAngle / 2;

              return (
                <g key={rew.id}>
                  <path
                    d={`M 120 120 L ${x1} ${y1} A 116 116 0 0 1 ${x2} ${y2} Z`}
                    fill={rew.color}
                    fillOpacity="0.88"
                    stroke="#0E1014"
                    strokeWidth="2.5"
                  />
                  <g transform={`rotate(${midDeg - 90} 120 120)`}>
                    <text
                      x="182"
                      y="123"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="Outfit, system-ui, sans-serif"
                      fontWeight="800"
                      fontSize="8.9"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}
                    >
                      {rew.label}
                    </text>
                  </g>
                </g>
              );
            })}
            <circle cx="120" cy="120" r="22" fill="#0E1014" stroke="#FFE082" strokeWidth="3" />
            <circle cx="120" cy="120" r="8" fill="#F5A623" />
          </svg>
        </div>

        {lastWon && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/12 px-3 py-2 text-sm font-bold text-[#A7F3D0]">
            <Sparkles className="h-4 w-4 text-[#FDE047]" />
            Yutuq: {lastWon.label}!
          </div>
        )}

        <button
          type="button"
          onClick={handleSpin}
          disabled={!canSpin}
          className={`mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold ${
            canSpin
              ? 'btn-tactile-gold btn-sheen cursor-pointer'
              : 'btn-tactile-disabled cursor-not-allowed'
          }`}
        >
          {spinning
            ? 'Aylanmoqda...'
            : isFreeReady
              ? infiniteMode
                ? 'Aylantirish (∞ Bepul)'
                : 'Bepul aylantirish!'
              : `Aylantirish (${SPIN_COST_GEMS} Kristal)`}
        </button>

        {!isFreeReady && (
          <p className="mt-2 text-[11px] text-[#7D8698] font-mono-num">
            Keyingi bepul aylantirish: {Math.ceil(freeSpinReadyInSec)} s
          </p>
        )}
      </div>
    </div>
  );
};
