import React from 'react';
import { Clock, Sparkles } from 'lucide-react';
import { formatDurationShort, formatNumber } from '../game/engine';
import type { OfflineEarningsInfo } from '../game/types';

interface OfflineModalProps {
  info: OfflineEarningsInfo | null;
  onClaim: () => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ info, onClaim }) => {
  if (!info) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-title"
    >
      <div className="animate-sheet-in w-full max-w-sm rounded-2xl border border-[#2C3444] bg-[#161A22] p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
          <Clock className="h-6 w-6" />
        </div>
        <h2 id="offline-title" className="mt-3 font-display text-xl font-bold text-[#F4F5F7]">
          Xush kelibsiz!
        </h2>
        <p className="mt-1 text-xs text-[#8B93A5]">
          Siz {formatDurationShort(info.elapsedSeconds)} yo'q paytingizda avto-yordamchilar energiya
          yig'di:
        </p>
        <p className="mt-3 font-display text-3xl font-extrabold text-[#F5A623] font-mono-num">
          +{formatNumber(info.amount)}
        </p>
        <button
          type="button"
          onClick={onClaim}
          className="btn-tactile-emerald btn-sheen mt-5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold"
        >
          <Sparkles className="h-4 w-4" />
          Energiyani olish
        </button>
      </div>
    </div>
  );
};
