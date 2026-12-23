import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  Laptop,
  MonitorDown,
  Save,
  Send,
  Share,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { compactSerializeState, hasSaveProgress } from '../game/engine';
import type { GameSaveState } from '../game/types';
import {
  decodeSaveSnapshot,
  encodeSaveSnapshot,
  getAppShareUrl,
  getTelegramShareUrl,
  triggerJsonBackupDownload,
  triggerOfflineGameDownload,
} from '../utils/downloadApp';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  state: GameSaveState;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onInstallClick: () => Promise<boolean>;
  onRestoreSave: (rawJson: string) => boolean;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  onClose,
  state,
  isInstallable,
  isInstalled,
  isIOS,
  isAndroid,
  onInstallClick,
  onRestoreSave,
}) => {
  const playerHasProgress = hasSaveProgress(state);
  const [includeProgress, setIncludeProgress] = useState(true);
  const [downloadedMsg, setDownloadedMsg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [backupCopied, setBackupCopied] = useState(false);
  const [exeGuideOpen, setExeGuideOpen] = useState(false);
  const [exeCopied, setExeCopied] = useState(false);
  const [apkGuideOpen, setApkGuideOpen] = useState(false);
  const [apkCopied, setApkCopied] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [restoreFeedback, setRestoreFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const shareUrl = getAppShareUrl();
  const telegramUrl = getTelegramShareUrl(shareUrl);
  const shouldEmbed = playerHasProgress && includeProgress;

  const handleUniversalDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const compact = shouldEmbed ? compactSerializeState(state) : null;
      const res = await triggerOfflineGameDownload(compact, shareUrl);
      if (res.ok) {
        if (res.mode === 'offline') {
          setDownloadedMsg(
            res.embedded
              ? 'Oflayn o‘yin yuklandi (darajangiz bilan)!'
              : 'Yuklandi: Sfera-Kuch-Offline.html'
          );
        } else {
          setDownloadedMsg(
            res.embedded
              ? 'Yuklab olindi (darajangiz bilan)!'
              : 'Yuklab olindi: Sfera-Kuch-Oyin.html'
          );
        }
        window.setTimeout(() => setDownloadedMsg(null), 3600);
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyExeCommands = async () => {
    const cmds = 'npm install\nnpm run build\ncd desktop\nnpm install\nnpm run dist:win';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(cmds);
      } else {
        const area = document.createElement('textarea');
        area.value = cmds;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setExeCopied(true);
      window.setTimeout(() => setExeCopied(false), 2600);
    } catch {
      // ignore
    }
  };

  const handleCopyApkCommands = async () => {
    const cmds = 'npm install\nnpm run build\ncd mobile\nnpm install\nnpx cap add android\nnpx cap sync android\ncd android && ./gradlew assembleDebug';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(cmds);
      } else {
        const area = document.createElement('textarea');
        area.value = cmds;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setApkCopied(true);
      window.setTimeout(() => setApkCopied(false), 2600);
    } catch {
      // ignore
    }
  };

  const handleCopyBackupCode = async () => {
    try {
      const code = encodeSaveSnapshot(compactSerializeState(state));
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const area = document.createElement('textarea');
        area.value = code;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setBackupCopied(true);
      window.setTimeout(() => setBackupCopied(false), 2600);
    } catch {
      setRestoreFeedback({ ok: false, text: "Kodni nusxalab bo'lmadi." });
    }
  };

  const handleDownloadJsonBackup = () => {
    const ok = triggerJsonBackupDownload(compactSerializeState(state));
    if (ok) {
      setRestoreFeedback({ ok: true, text: 'Zaxira fayl (Sfera-Kuch-Zaxira.json) yuklandi!' });
    }
  };

  const handleRestoreFromText = () => {
    const decoded = decodeSaveSnapshot(restoreText);
    if (!decoded) {
      setRestoreFeedback({
        ok: false,
        text: "Noto'g'ri saqlash kodi yoki fayl.",
      });
      return;
    }
    const ok = onRestoreSave(decoded);
    if (ok) {
      setRestoreText('');
      setRestoreFeedback({ ok: true, text: 'Darajangiz va buyumlaringiz tiklandi!' });
    } else {
      setRestoreFeedback({ ok: false, text: "Tiklashda xatolik yuz berdi." });
    }
  };

  const handleRestoreFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const decoded = decodeSaveSnapshot(raw);
      if (!decoded) {
        setRestoreFeedback({ ok: false, text: "Fayl formati noto'g'ri." });
        return;
      }
      const ok = onRestoreSave(decoded);
      setRestoreFeedback(
        ok
          ? { ok: true, text: 'Zaxira fayldan muvaffaqiyatli tiklandi!' }
          : { ok: false, text: "Faylni tiklab bo'lmadi." }
      );
    } catch {
      setRestoreFeedback({ ok: false, text: "Faylni o'qib bo'lmadi." });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#2C3444] bg-[#161A22] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5A623]/15 text-[#F5A623]">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 id="install-modal-title" className="font-display text-lg font-bold text-[#F4F5F7]">
                Yuklab olish va ulashish
              </h2>
              <p className="text-xs text-[#8B93A5]">Telefon, PC, Noutbuk va Telegram uchun</p>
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

        <div className="mt-3 space-y-2">
          {/* 1-Click PWA Install when supported */}
          {isInstalled ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3 text-xs text-[#A7F3D0]">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#10B981]" />
              <span>Ilova ushbu qurilmaga allaqachon o‘rnatilgan!</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              data-testid="pwa-install-btn"
              onClick={async () => {
                const ok = await onInstallClick();
                if (ok) onClose();
              }}
              className="btn-tactile-emerald btn-sheen flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold"
            >
              <Smartphone className="h-4.5 w-4.5" />
              1 bosishda ilova qilib o‘rnatish (PWA)
            </button>
          ) : null}

          {/* Option to embed current progress inside downloaded file */}
          {playerHasProgress && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#2B3446] bg-[#11141B] px-3 py-2.5 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                data-testid="embed-progress-checkbox"
                checked={includeProgress}
                onChange={(e) => setIncludeProgress(e.target.checked)}
                className="h-4 w-4 accent-[#F5A623]"
              />
              <span>
                Hozirgi darajam va buyumlarimni faylga birga saqlash (yuklab olgandan keyin yo‘qolmaydi)
              </span>
            </label>
          )}

          {/* 1-Click Standalone Offline Game Download for Phone, PC & Laptop */}
          <button
            type="button"
            data-testid="universal-download-btn"
            disabled={downloading}
            onClick={handleUniversalDownload}
            className="btn-tactile-gold btn-sheen flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold disabled:opacity-75"
          >
            {downloadedMsg ? (
              <>
                <Check className="h-4.5 w-4.5" />
                {downloadedMsg}
              </>
            ) : downloading ? (
              <>
                <Download className="h-4.5 w-4.5 animate-pulse" />
                Oflayn fayl tayyorlanmoqda...
              </>
            ) : (
              <>
                <Laptop className="h-4.5 w-4.5" />
                100% Oflayn yuklab olish (PC / Telefon)
              </>
            )}
          </button>
          <p className="px-1 text-center text-[11px] leading-snug text-[#98A2B3]">
            Yuklangan <strong className="text-[#F4F5F7]">Sfera-Kuch-Offline.html</strong> faylini
            PC yoki telefonda <strong className="text-[#34D399]">internetsiz</strong> ochib
            o‘ynashingiz mumkin.
          </p>

          {/* Share via Telegram + Copy link */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="telegram-share-link"
              className="btn-tactile-sky flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
            >
              <Send className="h-4 w-4" />
              Telegramga tashlash
            </a>
            <button
              type="button"
              data-testid="copy-link-btn"
              onClick={handleCopyLink}
              className="btn-tactile-slate flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#F4F5F7]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#10B981]" />
                  Nusxalandi!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#CBD5E1]" />
                  Havolani nusxalash
                </>
              )}
            </button>
          </div>
        </div>

        {/* Save Backup & Restore Section */}
        <div className="mt-3.5 rounded-xl border border-[#2B3446] bg-[#11141B] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#F4F5F7]">
            <Save className="h-3.5 w-3.5 text-[#34D399]" />
            Zaxira nusxa (daraja yo‘qolmasligi uchun)
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#98A2B3]">
            Yangi qurilma yoki o‘rnatilgan ilovaga o‘tsangiz, shu yerdan saqlab va darrov tiklab oling.
          </p>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="copy-backup-btn"
              onClick={handleCopyBackupCode}
              className="btn-tactile-slate flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold text-[#F4F5F7]"
            >
              {backupCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  Kod nusxalandi
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  Saqlash kodi
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="download-backup-btn"
              onClick={handleDownloadJsonBackup}
              className="btn-tactile-slate flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold text-[#F4F5F7]"
            >
              <FileJson className="h-3.5 w-3.5 text-[#F5A623]" />
              Zaxira (.json)
            </button>
          </div>

          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              data-testid="restore-save-input"
              value={restoreText}
              onChange={(e) => {
                setRestoreText(e.target.value);
                if (restoreFeedback) setRestoreFeedback(null);
              }}
              placeholder="Saqlash kodini joylashtiring..."
              aria-label="Saqlash kodi"
              className="min-w-0 flex-1 rounded-xl border border-[#2C3444] bg-[#0E1014] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#34D399] focus:outline-none"
            />
            <button
              type="button"
              data-testid="restore-save-btn"
              onClick={handleRestoreFromText}
              disabled={!restoreText.trim()}
              className={`min-h-[38px] shrink-0 rounded-xl px-3 text-xs font-extrabold ${
                restoreText.trim()
                  ? 'btn-tactile-emerald cursor-pointer'
                  : 'btn-tactile-disabled cursor-not-allowed'
              }`}
            >
              Tiklash
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="hidden"
              onChange={handleRestoreFromFile}
            />
            <button
              type="button"
              data-testid="restore-file-btn"
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#7DD3FC] hover:underline"
            >
              <Upload className="h-3.5 w-3.5" />
              .json fayldan tiklash
            </button>
          </div>

          {restoreFeedback && (
            <p
              role="status"
              data-testid="restore-feedback"
              className={`mt-2 text-[11px] font-semibold ${
                restoreFeedback.ok ? 'text-[#34D399]' : 'text-[#FCA5A5]'
              }`}
            >
              {restoreFeedback.text}
            </p>
          )}
        </div>

        {/* Windows / PC .EXE Guide */}
        <div className="mt-2.5 rounded-xl border border-[#2B3446] bg-[#11141B] p-2.5">
          <button
            type="button"
            data-testid="exe-guide-toggle"
            onClick={() => setExeGuideOpen((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-bold text-[#F4F5F7]"
          >
            <span className="flex items-center gap-1.5">
              <MonitorDown className="h-4 w-4 text-[#60A5FA]" />
              Windows PC uchun haqiqiy .EXE tayyorlash
            </span>
            <span className="text-[10.5px] font-semibold text-[#7DD3FC]">
              {exeGuideOpen ? 'Yopish' : "Ko'rish"}
            </span>
          </button>

          {exeGuideOpen && (
            <div className="mt-2 space-y-2 border-t border-[#222834] pt-2 text-[11px] leading-relaxed text-[#A8B2C5]">
              <p>
                Bu muhitda Windows <strong className="text-[#F4F5F7]">.exe</strong> faylini
                to‘g‘ridan-to‘g‘ri yig‘adigan kompilyator yo‘q, lekin{' '}
                <strong className="text-[#34D399]">2 ta 1-bosishlik .EXE yig‘gich</strong> qo‘shildi:
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[#CBD5E1]">
                <li>
                  <strong className="text-[#F5A623]">Avtomatik (GitHub):</strong>{' '}
                  <code className="rounded bg-[#0B0D12] px-1 text-[10px]">
                    .github/workflows/build-windows-exe.yml
                  </code>{' '}
                  — GitHub Actions’da bitta bosish bilan 2 ta haqiqiy{' '}
                  <strong>.exe</strong> yuklab olinadi.
                </li>
                <li>
                  <strong className="text-[#F5A623]">Kompyuterda (Windows):</strong>{' '}
                  <code className="rounded bg-[#0B0D12] px-1 text-[10px]">
                    desktop/EXE-YIGISH.bat
                  </code>{' '}
                  faylini ikki marta bosing — <strong className="text-[#34D399]">desktop/release/</strong>{' '}
                  o‘zi ochiladi!
                </li>
              </ul>
              <pre className="overflow-x-auto rounded-lg border border-[#222834] bg-[#0B0D12] p-2 font-mono text-[10.5px] text-[#E2E8F0]">
{`npm install
npm run build
cd desktop
npm install
npm run dist:win`}
              </pre>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-[#98A2B3]">
                  Natija: <strong className="text-[#34D399]">Setup.exe + Portable.exe</strong>
                </span>
                <button
                  type="button"
                  data-testid="copy-exe-cmds-btn"
                  onClick={handleCopyExeCommands}
                  className="btn-tactile-slate flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[10.5px] font-bold text-[#F4F5F7]"
                >
                  {exeCopied ? (
                    <>
                      <Check className="h-3 w-3 text-[#10B981]" />
                      Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-[#7DD3FC]" />
                      Buyruqlarni nusxalash
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Android .APK Guide */}
        <div className="mt-2 rounded-xl border border-[#2B3446] bg-[#11141B] p-2.5">
          <button
            type="button"
            data-testid="apk-guide-toggle"
            onClick={() => setApkGuideOpen((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-bold text-[#F4F5F7]"
          >
            <span className="flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-[#34D399]" />
              Android telefon uchun haqiqiy .APK tayyorlash
            </span>
            <span className="text-[10.5px] font-semibold text-[#7DD3FC]">
              {apkGuideOpen ? 'Yopish' : "Ko'rish"}
            </span>
          </button>

          {apkGuideOpen && (
            <div className="mt-2 space-y-2 border-t border-[#222834] pt-2 text-[11px] leading-relaxed text-[#A8B2C5]">
              <p>
                Bu muhitda Android <strong className="text-[#F4F5F7]">.apk</strong> yig‘adigan
                Java/SDK yo‘q, lekin{' '}
                <strong className="text-[#34D399]">2 ta haqiqiy .APK yig‘gich</strong> tayyorlandi:
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[#CBD5E1]">
                <li>
                  <strong className="text-[#F5A623]">Avtomatik (GitHub):</strong>{' '}
                  <code className="rounded bg-[#0B0D12] px-1 text-[10px]">
                    .github/workflows/build-android-apk.yml
                  </code>{' '}
                  — GitHub Actions’da bitta bosish bilan 100% oflayn{' '}
                  <strong>Sfera-Kuch-Offline.apk</strong> yuklab olinadi.
                </li>
                <li>
                  <strong className="text-[#F5A623]">Kompyuterda (Windows):</strong>{' '}
                  <code className="rounded bg-[#0B0D12] px-1 text-[10px]">
                    mobile/APK-YIGISH.bat
                  </code>{' '}
                  faylini ikki marta bosing (Node.js + JDK 21/Android SDK kerak).
                </li>
              </ul>
              <pre className="overflow-x-auto rounded-lg border border-[#222834] bg-[#0B0D12] p-2 font-mono text-[10.5px] text-[#E2E8F0]">
{`npm install
npm run build
cd mobile
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug`}
              </pre>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-[#98A2B3]">
                  Natija: <strong className="text-[#34D399]">Sfera-Kuch-Offline.apk</strong>
                </span>
                <button
                  type="button"
                  data-testid="copy-apk-cmds-btn"
                  onClick={handleCopyApkCommands}
                  className="btn-tactile-slate flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[10.5px] font-bold text-[#F4F5F7]"
                >
                  {apkCopied ? (
                    <>
                      <Check className="h-3 w-3 text-[#10B981]" />
                      Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-[#7DD3FC]" />
                      Buyruqlarni nusxalash
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-2.5 rounded-xl border border-[#252B37] bg-[#11141B] p-2.5 text-[11px] leading-snug text-[#A8B2C5]">
          <strong className="text-[#F4F5F7]">Muhim:</strong> Hozirning o‘zida Chrome/Edge orqali{' '}
          <strong className="text-[#34D399]">Ilovani o‘rnatish (PWA)</strong> tugmasini bossangiz,
          o‘yin PC da xuddi <strong className="text-[#F4F5F7]">.exe</strong> kabi alohida oyna va
          ish stoli belgisi bilan oflayn ishlaydi.
        </p>

        <div className="mt-2.5 space-y-2 rounded-xl border border-[#252B37] bg-[#11141B] p-2.5 text-[11px] leading-snug text-[#B5BCCB]">
          {!isIOS || isAndroid ? (
            <div>
              <p className="font-semibold text-[#F4F5F7]">Android / PC / Noutbuk (Chrome / Edge):</p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                <li>
                  Menyudan <strong className="text-[#F5A623]">Ilovani o‘rnatish</strong> yoki
                  manzil qatoridagi o‘rnatish belgisini bosing.
                </li>
                <li>O‘yin alohida oyna va belgi bilan ish stoliga qo‘shiladi.</li>
              </ol>
            </div>
          ) : null}

          <div className={!isIOS || isAndroid ? 'border-t border-[#222834] pt-2' : ''}>
            <p className="flex items-center gap-1.5 font-semibold text-[#F4F5F7]">
              <Share className="h-3.5 w-3.5 text-[#38BDF8]" />
              iPhone / iPad (Safari):
            </p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>
                Pastdagi <strong className="text-[#F5A623]">Share</strong> →{' '}
                <strong className="text-[#F5A623]">Add to Home Screen</strong> bandini tanlang.
              </li>
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-tactile-slate mt-2.5 min-h-[40px] w-full cursor-pointer rounded-xl px-4 py-2 text-sm font-bold text-[#F4F5F7]"
        >
          Yopish
        </button>
      </div>
    </div>
  );
};
