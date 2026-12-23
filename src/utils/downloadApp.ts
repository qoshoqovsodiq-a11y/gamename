/**
 * Cross-device universal launcher download, Telegram share, and progress backup/restore utilities.
 * Web browsers cannot compile native .apk or .exe binaries directly, so we offer both 1-click
 * PWA install and a self-contained universal .html launcher that carries the player's save
 * snapshot (#sferasave=...) so upgrades never disappear when downloading or switching devices.
 */

export const SAVE_HASH_KEY = 'sferasave';
const MAX_ENCODED_URL_LEN = 18_000;
const MAX_DECODED_BYTES = 150_000;

export function getAppShareUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

export function getTelegramShareUrl(customUrl?: string): string {
  const url = customUrl || getAppShareUrl();
  const text =
    "Sfera Kuch — yangi o'yin! 110 ta sfera, 70 ta pet, 300 ta olmos buyum va Demon & Angel kuchlari. Telefon, PC va noutbukda darrov o'ynang!";
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(token: string): Uint8Array | null {
  try {
    const cleaned = token.trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!cleaned || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) return null;
    const padded = cleaned + '='.repeat((4 - (cleaned.length % 4)) % 4);
    if (typeof atob === 'function') {
      const binary = atob(padded);
      if (binary.length > MAX_DECODED_BYTES) return null;
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }
    const buf = Buffer.from(padded, 'base64');
    if (buf.length > MAX_DECODED_BYTES) return null;
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export function encodeSaveSnapshot(rawJson: string): string {
  const bytes = new TextEncoder().encode(rawJson);
  return `SK1_${bytesToBase64Url(bytes)}`;
}

export function decodeSaveSnapshot(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Support raw JSON pasted directly (from .json backup files)
  if (trimmed.startsWith('{')) {
    if (trimmed.length > MAX_DECODED_BYTES) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' ? trimmed : null;
    } catch {
      return null;
    }
  }
  const payload = trimmed.startsWith('SK1_') ? trimmed.slice(4) : trimmed;
  const bytes = base64UrlToBytes(payload);
  if (!bytes) return null;
  try {
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? json : null;
  } catch {
    return null;
  }
}

export function buildLauncherUrlWithSave(appUrl: string, compactSaveJson?: string | null): {
  url: string;
  embedded: boolean;
} {
  if (!compactSaveJson) return { url: appUrl, embedded: false };
  const token = encodeSaveSnapshot(compactSaveJson);
  if (token.length > MAX_ENCODED_URL_LEN) {
    return { url: appUrl, embedded: false };
  }
  const baseUrl = appUrl.split('#')[0];
  return { url: `${baseUrl}#${SAVE_HASH_KEY}=${encodeURIComponent(token)}`, embedded: true };
}

export function extractSaveFromHash(hash: string): string | null {
  if (!hash) return null;
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(rawHash);
  const token = params.get(SAVE_HASH_KEY);
  if (!token) return null;
  return decodeSaveSnapshot(token);
}

export function buildUniversalLauncherHtml(appUrl: string, hasEmbeddedSave = false): string {
  const safeUrl = appUrl.replace(/"/g, '&quot;');
  const subtitle = hasEmbeddedSave
    ? "O'yin va saqlangan barcha darajalaringiz birga ochilmoqda... Telefon, PC yoki noutbukda darrov davom eting."
    : "O'yin avtomatik ochilmoqda... Telefon, PC yoki noutbukda darrov ishlaydi. Agar ochilmasa, pastdagi tugmani bosing.";
  return `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sfera Kuch — O'yinni Ochish</title>
  <meta http-equiv="refresh" content="1;url=${safeUrl}" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: radial-gradient(circle at 30% 25%, #2b0f14 0%, #0d1016 55%, #07090d 100%);
      color: #f4f5f7;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 420px;
      border-radius: 24px;
      border: 1px solid #30394d;
      background: rgba(20, 24, 34, 0.96);
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
    }
    .orb {
      width: 86px;
      height: 86px;
      margin: 0 auto 18px;
      border-radius: 999px;
      background: radial-gradient(circle at 32% 28%, #fef08a, #f59e0b 45%, #b91c1c 85%, #1f0609);
      box-shadow: 0 0 38px rgba(245, 158, 11, 0.45);
    }
    h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 8px; }
    p { font-size: 13.5px; line-height: 1.55; color: #a8b2c5; margin-bottom: 20px; }
    a.btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 50px;
      border-radius: 14px;
      background: linear-gradient(180deg, #ffd166, #f59e0b);
      color: #241302;
      font-size: 16px;
      font-weight: 800;
      text-decoration: none;
      box-shadow: 0 4px 0 #92400e, 0 12px 26px rgba(245, 158, 11, 0.35);
    }
    .note {
      margin-top: 16px;
      font-size: 11.5px;
      color: #7d8698;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="orb"></div>
    <h1>Sfera Kuch</h1>
    <p>${subtitle}</p>
    <a class="btn" href="${safeUrl}">O'yinni ochish</a>
    <div class="note">
      Maslahat: Brauzer menyusidan <strong>"Ilovani o'rnatish"</strong> yoki <strong>"Bosh ekranga qo'shish"</strong> tugmasini bossangiz, o'yin oflayn ilova sifatida saqlanadi.
    </div>
  </div>
  <script>
    window.location.replace("${safeUrl}");
  </script>
</body>
</html>`;
}

export const OFFLINE_HTML_FILENAME = 'Sfera-Kuch-Offline.html';
export const EMBEDDED_SAVE_SCRIPT_ID = 'sfera-embedded-save';

export function injectEmbeddedSaveIntoHtml(html: string, compactSaveJson?: string | null): string {
  const withoutExisting = html.replace(
    new RegExp(
      `<script[^>]*id=["']${EMBEDDED_SAVE_SCRIPT_ID}["'][^>]*>[\\s\\S]*?<\\/script>\\s*`,
      'gi'
    ),
    ''
  );
  if (!compactSaveJson || !compactSaveJson.trim()) {
    return withoutExisting;
  }
  const safeJson = compactSaveJson
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const scriptTag = `<script id="${EMBEDDED_SAVE_SCRIPT_ID}" type="application/json">${safeJson}</script>\n  `;
  const headCloseIdx = withoutExisting.search(/<\/head>/i);
  if (headCloseIdx >= 0) {
    return (
      withoutExisting.slice(0, headCloseIdx) +
      scriptTag +
      withoutExisting.slice(headCloseIdx)
    );
  }
  return scriptTag + withoutExisting;
}

export function extractEmbeddedSaveFromDom(doc?: Document): string | null {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (!targetDoc) return null;
  try {
    const el = targetDoc.getElementById(EMBEDDED_SAVE_SCRIPT_ID);
    const raw = el?.textContent?.trim() ?? '';
    if (!raw) return null;
    if (raw.length > MAX_DECODED_BYTES) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? raw : null;
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function triggerOfflineGameDownload(
  compactSaveJson?: string | null,
  fallbackAppUrl?: string
): Promise<{ ok: boolean; embedded: boolean; mode: 'offline' | 'launcher' }> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, embedded: false, mode: 'offline' };
  }

  // Try fetching the real self-contained offline single-file HTML bundle first
  if (window.location.protocol !== 'file:') {
    try {
      const resp = await fetch(`./${OFFLINE_HTML_FILENAME}`, { cache: 'no-store' });
      if (resp.ok) {
        const baseHtml = await resp.text();
        if (baseHtml.includes('<div id="root"></div>') && baseHtml.includes('<script>')) {
          const finalHtml = injectEmbeddedSaveIntoHtml(baseHtml, compactSaveJson);
          const blob = new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
          downloadBlob(blob, OFFLINE_HTML_FILENAME);
          return {
            ok: true,
            embedded: Boolean(compactSaveJson && compactSaveJson.trim()),
            mode: 'offline',
          };
        }
      }
    } catch {
      // Fall through to universal launcher fallback
    }
  }

  // Fallback to online launcher HTML if offline bundle wasn't reachable
  const res = triggerOneClickDownload(fallbackAppUrl, compactSaveJson);
  return { ...res, mode: 'launcher' };
}

export function triggerOneClickDownload(
  customUrl?: string,
  compactSaveJson?: string | null
): { ok: boolean; embedded: boolean } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, embedded: false };
  }
  try {
    const baseAppUrl = customUrl || getAppShareUrl();
    const { url, embedded } = buildLauncherUrlWithSave(baseAppUrl, compactSaveJson);
    const html = buildUniversalLauncherHtml(url, embedded);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, 'Sfera-Kuch-Oyin.html');
    return { ok: true, embedded };
  } catch {
    return { ok: false, embedded: false };
  }
}

export function triggerJsonBackupDownload(rawJson: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const blob = new Blob([rawJson], { type: 'application/json;charset=utf-8' });
    downloadBlob(blob, 'Sfera-Kuch-Zaxira.json');
    return true;
  } catch {
    return false;
  }
}
