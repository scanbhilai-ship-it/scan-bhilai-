/**
 * Security utilities for Scan Bhilai:
 * - XSS-safe text sanitization (strips HTML tags, script/event vectors, control chars)
 * - Safe URL validation (allows strictly http/https, blocks javascript:/data:/vbscript:)
 * - Client-side anti-spam cooldown & rate-limiting backed by localStorage
 */

const DANGEROUS_SCHEME_RE = /^(javascript|vbscript|data|file|blob):/i;
const SCRIPT_TAG_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const HTML_TAG_RE = /<\/?[^>]+(>|$)/g;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strips script blocks, HTML tags, angle brackets, and control characters,
 * then strictly enforces maxLen. Safe for Hindi/English Unicode text.
 */
export function sanitizeText(
  value: unknown,
  maxLen: number,
  options?: { allowNewlines?: boolean }
): string {
  if (typeof value !== 'string') return '';
  let clean = value
    .replace(SCRIPT_TAG_RE, '')
    .replace(HTML_TAG_RE, '')
    .replace(/[<>]/g, '')
    .replace(CONTROL_CHAR_RE, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '');

  if (!options?.allowNewlines) {
    clean = clean.replace(/[\r\n\t]+/g, ' ');
  } else {
    clean = clean.replace(/\r\n/g, '\n');
  }
  return clean.trim().slice(0, maxLen);
}

/**
 * Validates and normalizes an external URL to strictly http: or https:.
 * Returns empty string for invalid, empty, or dangerous URLs (e.g. javascript:).
 */
export function sanitizeSafeHttpUrl(url: unknown, maxLen = 500): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.replace(CONTROL_CHAR_RE, '').trim();
  if (!trimmed) return '';
  if (DANGEROUS_SCHEME_RE.test(trimmed)) return '';
  if (/[<>"]/.test(trimmed)) return '';

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return '';
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    if (parsed.href.length > maxLen) {
      return '';
    }
    return parsed.href;
  } catch {
    return '';
  }
}

/**
 * Allows only valid YouTube URLs (youtube.com, www.youtube.com, m.youtube.com, youtu.be).
 */
export function sanitizeYouTubeUrl(url: unknown, maxLen = 300): string {
  const safe = sanitizeSafeHttpUrl(url, maxLen);
  if (!safe) return '';
  try {
    const host = new URL(safe).hostname.toLowerCase();
    const isYt =
      host === 'youtu.be' ||
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com';
    return isYt ? safe : '';
  } catch {
    return '';
  }
}

/**
 * Checks whether a map link is a safe http/https URL.
 */
export function sanitizeMapUrl(url: unknown, maxLen = 500): string {
  return sanitizeSafeHttpUrl(url, maxLen);
}

/**
 * Validates image fields: allows empty string, safe https/http URL, local /assets/ path,
 * or compressed Base64 JPEG/PNG/WEBP data URL within 200 KB.
 */
export function sanitizeImageValue(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const candidate = val.trim();
  if (!candidate) return fallback;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(candidate)) {
    return candidate.length <= 500000 ? candidate : fallback;
  }
  if (/^\/assets\/[^\s<>"]+$/.test(candidate) && candidate.length <= 1000) {
    return candidate;
  }
  const safeUrl = sanitizeSafeHttpUrl(candidate, 1000);
  return safeUrl || fallback;
}

/**
 * Checks if a device/browser action is currently on cooldown or over its hourly cap.
 */
export function checkRateLimit(
  actionKey: string,
  cooldownMs: number,
  maxPerHour = 10
): { allowed: boolean; waitSeconds: number; hourlyExceeded: boolean } {
  try {
    const storageKey = `sb_rl_${actionKey}`;
    const raw = localStorage.getItem(storageKey);
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const parsed: number[] = raw ? (JSON.parse(raw) as number[]) : [];
    const recent = Array.isArray(parsed)
      ? parsed.filter((ts) => typeof ts === 'number' && ts > oneHourAgo && ts <= now)
      : [];

    if (recent.length > 0) {
      const lastTs = recent[recent.length - 1];
      const elapsed = now - lastTs;
      if (elapsed < cooldownMs) {
        return {
          allowed: false,
          waitSeconds: Math.ceil((cooldownMs - elapsed) / 1000),
          hourlyExceeded: false,
        };
      }
    }

    if (recent.length >= maxPerHour) {
      const oldest = recent[0];
      const waitSeconds = Math.max(1, Math.ceil((oldest + 60 * 60 * 1000 - now) / 1000));
      return {
        allowed: false,
        waitSeconds,
        hourlyExceeded: true,
      };
    }

    return { allowed: true, waitSeconds: 0, hourlyExceeded: false };
  } catch {
    return { allowed: true, waitSeconds: 0, hourlyExceeded: false };
  }
}

/**
 * Records a successful submission timestamp for rate limiting.
 */
export function recordRateLimit(actionKey: string): void {
  try {
    const storageKey = `sb_rl_${actionKey}`;
    const raw = localStorage.getItem(storageKey);
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const parsed: number[] = raw ? (JSON.parse(raw) as number[]) : [];
    const recent = Array.isArray(parsed)
      ? parsed.filter((ts) => typeof ts === 'number' && ts > oneHourAgo && ts <= now)
      : [];
    recent.push(now);
    localStorage.setItem(storageKey, JSON.stringify(recent.slice(-20)));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}
