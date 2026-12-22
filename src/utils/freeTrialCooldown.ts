import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { Business } from '../types';
import { daysRemaining } from './planFeatures';

export const FREE_TRIAL_DAYS = 30;
export const FREE_TRIAL_COOLDOWN_DAYS = 90;
export const FREE_TRIAL_SHARE_TARGET = 10;
export const FREE_TRIAL_INITIAL_REF = 'FREE-TRIAL-30D';
export const FREE_TRIAL_RENEW_REF = 'FREE-TRIAL-RENEW-30D';

export function normalizePhoneKey(raw?: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeEmailKey(raw?: string | null): string {
  return (raw || '').trim().toLowerCase();
}

export function isIsoDate(val?: string): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim()));
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIso(isoDate: string, days: number): string {
  const base = isIsoDate(isoDate)
    ? new Date(`${isoDate.trim()}T00:00:00`)
    : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createdAtToIso(createdAt: unknown): string | null {
  if (!createdAt) return null;
  if (createdAt instanceof Timestamp) {
    return createdAt.toDate().toISOString().split('T')[0];
  }
  if (createdAt instanceof Date) {
    return createdAt.toISOString().split('T')[0];
  }
  if (typeof createdAt === 'string') {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }
  if (
    typeof createdAt === 'object' &&
    createdAt !== null &&
    'seconds' in createdAt &&
    typeof (createdAt as { seconds?: unknown }).seconds === 'number'
  ) {
    const dt = new Date((createdAt as { seconds: number }).seconds * 1000);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toISOString().split('T')[0];
    }
  }
  return null;
}

/**
 * Computes the exact date when a business becomes eligible for its next Free Trial:
 * - If validUntil exists: validUntil + 90 days (3 months after expiry).
 * - Otherwise if createdAt exists: createdAt + 120 days (30d trial + 90d cooldown).
 */
export function getFreeTrialUnlockDate(biz: Partial<Business>): string | null {
  if (biz.plan !== 'free') return null;
  if (isIsoDate(biz.validUntil)) {
    return addDaysToIso(biz.validUntil, FREE_TRIAL_COOLDOWN_DAYS);
  }
  const createdIso = createdAtToIso(biz.createdAt);
  if (createdIso) {
    return addDaysToIso(createdIso, FREE_TRIAL_DAYS + FREE_TRIAL_COOLDOWN_DAYS);
  }
  return null;
}

export function isCooldownUnlocked(unlockDate: string | null): boolean {
  if (!unlockDate || !isIsoDate(unlockDate)) return true;
  const rem = daysRemaining(unlockDate);
  return rem === null || rem <= 0;
}

export function formatDisplayDate(
  isoDate: string | null | undefined,
  language: 'en' | 'hi'
): string {
  if (!isoDate || !isIsoDate(isoDate)) return language === 'hi' ? 'जल्द' : 'soon';
  const dt = new Date(`${isoDate.trim()}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getFreeTrialExpiredCooldownMessage(
  unlockDate: string | null,
  language: 'en' | 'hi'
): string {
  const dateLabel = formatDisplayDate(unlockDate, language);
  if (language === 'hi') {
    return `आपका 30-दिन का फ्री ट्रायल समाप्त हो गया है। अगला फ्री ट्रायल आप 90 दिन (3 महीने) बाद दोबारा ले सकते हैं (अनलॉक तारीख: ${dateLabel}), या तुरंत चालू रखने के लिए Starter, Premium या VIP प्लान चुनें।`;
  }
  return `Your 30-day Free Trial has expired. You can claim the next Free Trial again after 90 days (3 months) on ${dateLabel}, or choose a Starter, Premium, or VIP plan to go live immediately.`;
}

export function getFreeTrialActiveCooldownBlockMessage(
  unlockDate: string,
  source: 'account' | 'phone',
  language: 'en' | 'hi'
): string {
  const dateLabel = formatDisplayDate(unlockDate, language);
  const rem = Math.max(1, daysRemaining(unlockDate) ?? 1);
  if (language === 'hi') {
    const who =
      source === 'phone' ? 'इस मोबाइल नंबर' : 'इस Gmail अकाउंट';
    return `${who} से पहले ही 30-दिन का फ्री ट्रायल उपयोग किया जा चुका है। 90 दिन का कूलडाउन पूरा होने तक (${rem} दिन शेष — अनलॉक तारीख: ${dateLabel}) दोबारा फ्री ट्रायल सबमिट नहीं हो सकता। तुरंत लाइव करने के लिए Starter, Premium या VIP प्लान चुनें।`;
  }
  const who =
    source === 'phone' ? 'this mobile number' : 'this Gmail account';
  return `A 30-day Free Trial was already used with ${who}. You cannot submit another Free Trial until the 90-day cooldown ends (${rem} day(s) left — unlock date: ${dateLabel}). Choose a Starter, Premium, or VIP plan to go live immediately.`;
}

async function sha256Short(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(value)
    );
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  // Safe deterministic fallback if subtle crypto is unavailable
  let h1 = 0xdeadbeef ^ value.length;
  let h2 = 0x41c6ce57 ^ value.length;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface CooldownKeyEntry {
  id: string;
  keyType: 'email' | 'phone';
}

export async function buildFreeTrialCooldownKeys(params: {
  uid?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
}): Promise<CooldownKeyEntry[]> {
  const result: CooldownKeyEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = async (prefix: string, raw: string, keyType: 'email' | 'phone') => {
    if (!raw) return;
    const digest = await sha256Short(`${prefix}:${raw}`);
    const id = `ft_${prefix}_${digest}`;
    if (!seen.has(id)) {
      seen.add(id);
      result.push({ id, keyType });
    }
  };

  if (params.uid) {
    await pushUnique('uid', params.uid.trim(), 'email');
  }
  const emailKey = normalizeEmailKey(params.email);
  if (emailKey) {
    await pushUnique('em', emailKey, 'email');
  }
  const phoneKey = normalizePhoneKey(params.phone);
  if (phoneKey) {
    await pushUnique('ph', phoneKey, 'phone');
  }
  const waKey = normalizePhoneKey(params.whatsapp);
  if (waKey) {
    await pushUnique('ph', waKey, 'phone');
  }

  return result;
}

export interface FreeTrialCooldownCheck {
  blocked: boolean;
  unlockDate: string | null;
  daysLeft: number;
  source: 'account' | 'phone' | null;
  lastBusinessId?: string;
}

export async function checkFreeTrialCooldown(params: {
  uid?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  myBusinesses?: Business[];
  excludeBusinessId?: string;
}): Promise<FreeTrialCooldownCheck> {
  let latestUnlock: string | null = null;
  let source: 'account' | 'phone' | null = null;
  let lastBusinessId: string | undefined;

  const consider = (
    unlockDate: string | null,
    src: 'account' | 'phone',
    bizId?: string
  ) => {
    if (!unlockDate || !isIsoDate(unlockDate)) return;
    if (!latestUnlock || unlockDate > latestUnlock) {
      latestUnlock = unlockDate;
      source = src;
      lastBusinessId = bizId;
    }
  };

  // 1) Direct check on owner's existing Free Trial businesses (covers legacy records too)
  if (Array.isArray(params.myBusinesses)) {
    for (const biz of params.myBusinesses) {
      if (biz.plan !== 'free') continue;
      if (params.excludeBusinessId && biz.id === params.excludeBusinessId) continue;
      const unlock = getFreeTrialUnlockDate(biz);
      consider(unlock, 'account', biz.id);
    }
  }

  // 2) Exact-key lookup in freeTrialCooldowns (hashed IDs; zero PII leakage)
  if (params.uid) {
    const keys = await buildFreeTrialCooldownKeys({
      uid: params.uid,
      email: params.email,
      phone: params.phone,
      whatsapp: params.whatsapp,
    });
    for (const key of keys) {
      try {
        const snap = await getDoc(doc(db, 'freeTrialCooldowns', key.id));
        if (!snap.exists()) continue;
        const data = snap.data() as {
          unlockDate?: string;
          lastBusinessId?: string;
        };
        if (
          params.excludeBusinessId &&
          data.lastBusinessId === params.excludeBusinessId
        ) {
          continue;
        }
        consider(
          data.unlockDate || null,
          key.keyType === 'phone' ? 'phone' : 'account',
          data.lastBusinessId
        );
      } catch {
        // Non-fatal fallback; local account check still applies
      }
    }
  }

  if (!latestUnlock) {
    return { blocked: false, unlockDate: null, daysLeft: 0, source: null };
  }

  const remaining = daysRemaining(latestUnlock) ?? 0;
  return {
    blocked: remaining > 0,
    unlockDate: latestUnlock,
    daysLeft: Math.max(0, remaining),
    source,
    lastBusinessId,
  };
}

export async function recordFreeTrialCooldown(params: {
  uid?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  businessId: string;
  trialEndDate: string;
}): Promise<void> {
  const safeTrialEnd = isIsoDate(params.trialEndDate)
    ? params.trialEndDate
    : addDaysToIso(getTodayIsoLocal(), FREE_TRIAL_DAYS);
  const unlockDate = addDaysToIso(safeTrialEnd, FREE_TRIAL_COOLDOWN_DAYS);
  const keys = await buildFreeTrialCooldownKeys({
    uid: params.uid,
    email: params.email,
    phone: params.phone,
    whatsapp: params.whatsapp,
  });

  await Promise.all(
    keys.map(async (key) => {
      try {
        await setDoc(doc(db, 'freeTrialCooldowns', key.id), {
          id: key.id,
          keyType: key.keyType,
          trialEndDate: safeTrialEnd,
          unlockDate,
          lastBusinessId: params.businessId.slice(0, 128),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking if a previous stricter cooldown rule denies lowering unlockDate
      }
    })
  );
}

export function getRenewShareStorageKey(
  businessId: string,
  unlockDate: string | null
): string {
  return `sb_free_trial_renew_${businessId}_${unlockDate || 'ready'}`;
}

export function readShareCount(storageKey: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(storageKey) || '0');
    if (!Number.isFinite(val)) return 0;
    return Math.min(FREE_TRIAL_SHARE_TARGET, Math.max(0, Math.floor(val)));
  } catch {
    return 0;
  }
}

export function incrementShareCount(storageKey: string): number {
  const next = Math.min(FREE_TRIAL_SHARE_TARGET, readShareCount(storageKey) + 1);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function clearShareCount(storageKey: string): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  }
}
