import React, { useState } from 'react';
import { Check, Crown, Gem, KeyRound, Sparkles, X } from 'lucide-react';
import type { CodeRedeemResult } from '../game/types';

interface CodeModalProps {
  open: boolean;
  onClose: () => void;
  infiniteGems: boolean;
  redeemedCodes: string[];
  onRedeem: (code: string) => CodeRedeemResult;
}

export const CodeModal: React.FC<CodeModalProps> = ({
  open,
  onClose,
  infiniteGems,
  redeemedCodes,
  onRedeem,
}) => {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; title: string; subtitle: string } | null>(
    null
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRedeem(input);
    setFeedback({ ok: res.ok, title: res.title, subtitle: res.subtitle });
    if (res.ok) {
      setInput('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-in w-full max-w-md rounded-2xl border border-[#38BDF8]/40 bg-[#141822] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/15 text-[#FCD385]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 id="code-modal-title" className="font-display text-lg font-extrabold text-[#F4F5F7]">
                Maxfiy kod kiritish
              </h2>
              <p className="text-[11px] text-[#8B93A5]">
                Bonus va cheksiz olmos kodlarini kiriting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="btn-tactile-hud flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#A8B2C5] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* VIP Status Banner */}
        <div
          className={`mt-4 flex items-center justify-between rounded-xl border px-3.5 py-3 ${
            infiniteGems
              ? 'border-[#38BDF8]/60 bg-[#0EA5E9]/14 text-[#E0F2FE]'
              : 'border-[#252D3D] bg-[#10131B] text-[#9BA3B4]'
          }`}
        >
          <span className="flex items-center gap-2 text-xs font-bold">
            {infiniteGems ? (
              <Crown className="h-4 w-4 text-[#FACC15]" />
            ) : (
              <Gem className="h-4 w-4 text-[#38BDF8]" />
            )}
            {infiniteGems ? 'VIP Faol: Olmoslar CHEKSIZ (∞)' : 'Oddiy Olmos rejimi'}
          </span>
          {infiniteGems && (
            <span className="flex items-center gap-1 rounded-md bg-[#0EA5E9]/25 px-2 py-0.5 text-[10px] font-extrabold text-[#7DD3FC]">
              <Check className="h-3 w-3" />
              ∞
            </span>
          )}
        </div>

        {/* Code Input Form */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5">
          <label htmlFor="promo-code-input" className="text-xs font-semibold text-[#C9CFD9]">
            Kod:
          </label>
          <input
            id="promo-code-input"
            data-testid="promo-code-input"
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Kodni shu yerga kiriting..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-[48px] w-full rounded-xl border border-[#333D52] bg-[#0D1017] px-4 text-sm font-semibold text-[#F4F5F7] placeholder-[#5B6478] outline-none transition-colors focus:border-[#38BDF8]"
          />
          <button
            type="submit"
            data-testid="promo-code-submit"
            className="btn-tactile-gold btn-sheen flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-base font-extrabold"
          >
            <Sparkles className="h-4.5 w-4.5" />
            Kodni faollashtirish
          </button>
        </form>

        {/* Feedback */}
        {feedback && (
          <div
            data-testid="promo-code-feedback"
            role="status"
            className={`mt-3.5 rounded-xl border px-3.5 py-2.5 text-center ${
              feedback.ok
                ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#A7F3D0]'
                : 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[#FECACA]'
            }`}
          >
            <p className="text-xs font-extrabold">{feedback.title}</p>
            <p className="mt-0.5 text-[11px] opacity-90">{feedback.subtitle}</p>
          </div>
        )}

        {/* Redeemed count summary */}
        {redeemedCodes.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#8B93A5]">
            <span>Faol kodlar:</span>
            {redeemedCodes.map((c) => (
              <span
                key={c}
                className="rounded-md border border-[#2D3546] bg-[#1A202D] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#7DD3FC]"
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
