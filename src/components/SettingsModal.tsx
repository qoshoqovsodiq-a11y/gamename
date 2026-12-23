import React, { useState } from 'react';
import {
  Download,
  Infinity as InfinityIcon,
  KeyRound,
  RotateCcw,
  Volume2,
  VolumeX,
  Vibrate,
  X,
} from 'lucide-react';
import { formatDurationShort, formatNumber } from '../game/engine';
import type { GameSaveState } from '../game/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  state: GameSaveState;
  onToggleSound: () => void;
  onToggleVibration: () => void;
  onToggleInfiniteMode: () => void;
  onOpenInstall: () => void;
  onOpenCodes: () => void;
  onResetAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  state,
  onToggleSound,
  onToggleVibration,
  onToggleInfiniteMode,
  onOpenInstall,
  onOpenCodes,
  onResetAll,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const statRows = [
    { label: 'Jami bosishlar', value: formatNumber(state.stats.totalTaps) },
    { label: 'Jami energiya', value: state.settings.infiniteMode ? '∞' : formatNumber(state.lifetimeEnergyEarned) },
    { label: 'Kritik zarbalar', value: formatNumber(state.stats.totalCrits) },
    { label: 'Eng yaxshi kombo', value: `${state.stats.bestCombo}×` },
    { label: 'Oltin sferalar', value: formatNumber(state.stats.goldenOrbsCaught) },
    { label: "Omad g'ildiragi", value: formatNumber(state.stats.spinsCompleted) },
    { label: 'Bajarilgan vazifalar', value: formatNumber(state.stats.questsCompleted) },
    { label: "O'yin vaqti", value: formatDurationShort(state.stats.playTimeSec) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div
        className="animate-sheet-in w-full max-w-md rounded-2xl border border-[#2C3444] bg-[#161A22] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-modal-title" className="font-display text-lg font-bold text-[#F4F5F7]">
            Sozlamalar va statistika
          </h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label="Yopish"
            className="btn-tactile-hud flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#A8B2C5] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Infinite Sandbox Toggle */}
        <button
          type="button"
          onClick={onToggleInfiniteMode}
          className={`mt-4 flex min-h-[50px] w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-sm font-extrabold ${
            state.settings.infiniteMode
              ? 'btn-tactile-violet btn-sheen'
              : 'btn-tactile-slate text-[#E5E7EB]'
          }`}
        >
          <span className="flex items-center gap-2">
            <InfinityIcon
              className={`h-4.5 w-4.5 ${state.settings.infiniteMode ? 'text-[#210741]' : 'text-[#C084FC]'}`}
            />
            Cheksiz Rejim (Bepul kuchayish)
          </span>
          <span className="text-xs font-mono-num">
            {state.settings.infiniteMode ? 'YOQILGAN' : "O'CHIRILGAN"}
          </span>
        </button>

        {/* Controls */}
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleSound}
            className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold ${
              state.settings.soundEnabled
                ? 'btn-tactile-emerald'
                : 'btn-tactile-slate text-[#9BA3B4]'
            }`}
          >
            {state.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            Ovoz: {state.settings.soundEnabled ? 'Bor' : "Yo'q"}
          </button>

          <button
            type="button"
            onClick={onToggleVibration}
            className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold ${
              state.settings.vibrationEnabled
                ? 'btn-tactile-gold'
                : 'btn-tactile-slate text-[#9BA3B4]'
            }`}
          >
            <Vibrate className="h-4 w-4" />
            Tebranish: {state.settings.vibrationEnabled ? 'Bor' : "Yo'q"}
          </button>
        </div>

        {/* Stats grid */}
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-[#252B37] bg-[#11141B] p-4">
          {statRows.map((row) => (
            <div key={row.label} className="flex flex-col">
              <span className="text-[11px] text-[#7D8698]">{row.label}</span>
              <span className="font-display text-base font-bold text-[#F4F5F7] font-mono-num">
                {row.value}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCodes();
            }}
            className="btn-tactile-sky flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
          >
            <KeyRound className="h-4 w-4" />
            Maxfiy kod
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstall();
            }}
            className="btn-tactile-slate flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#F4F5F7]"
          >
            <Download className="h-4 w-4 text-[#F5A623]" />
            Ilova o'rnatish
          </button>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-tactile-slate mt-2.5 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-[#EF4444]/40 px-4 py-2 text-xs font-bold text-[#FCA5A5] hover:border-[#EF4444]/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Natijalarni tozalash (Qaytadan boshlash)
          </button>
        ) : (
          <div className="mt-2.5 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-3">
            <p className="text-xs font-medium text-[#FECACA]">
              Haqiqatan ham barcha energiya, kuch va yutuqlarni o'chirmoqchimisiz?
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAll();
                  onClose();
                }}
                className="btn-tactile-crimson min-h-[40px] flex-1 cursor-pointer rounded-xl text-xs font-extrabold"
              >
                Ha, o'chirish
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="btn-tactile-slate min-h-[40px] flex-1 cursor-pointer rounded-xl text-xs font-bold text-[#F4F5F7]"
              >
                Bekor qilish
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
