import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export type UtrPurpose =
  | 'business'
  | 'upgrade'
  | 'verified_badge'
  | 'quiz_sponsor'
  | 'other';

export const DUPLICATE_UTR_MESSAGE_HI =
  'Yeh UTR number pehle hi use ho chuka hai (कृपया नया सही UPI Transaction ID दर्ज करें)।';
export const DUPLICATE_UTR_MESSAGE_EN =
  'Yeh UTR number pehle hi use ho chuka hai — this UTR / Transaction ID has already been submitted.';

export const getDuplicateUtrMessage = (language: 'en' | 'hi' = 'en'): string =>
  language === 'hi' ? DUPLICATE_UTR_MESSAGE_HI : DUPLICATE_UTR_MESSAGE_EN;

const NON_UTR_TOKENS = new Set([
  '',
  'NONE',
  'NA',
  'NIL',
  'PENDING',
  'CASH',
  'WAIVED',
  'FREETRIAL30D',
  'FREETRIALRENEW30D',
  'WHATSAPP',
  'SENDINGSCREENSHOT',
]);

/**
 * Normalizes a raw UTR / Transaction ID (strips spaces, "UTR" prefix, punctuation).
 */
export function normalizeUtr(raw: string): string {
  const upper = (raw || '').trim().toUpperCase();
  const withoutPrefix = upper.replace(/^(UTR|REF|TXN|TXNID|TRANSACTIONID)[:\s#\-]*/i, '');
  return withoutPrefix.replace(/[^A-Z0-9]/g, '');
}

/**
 * Returns true when the value looks like a real UPI UTR / Transaction ID
 * that should be checked for uniqueness (ignoring Free Trial sentinel values).
 */
export function isRealUtrRef(raw: string): boolean {
  const norm = normalizeUtr(raw);
  if (norm.length < 6) return false;
  if (NON_UTR_TOKENS.has(norm)) return false;
  if (norm.startsWith('FREETRIAL')) return false;
  return true;
}

/**
 * Computes a deterministic SHA-256 doc ID (`utr-<64hex>`) so zero raw UTRs
 * are stored publicly in Firestore lookup docs.
 */
export async function hashUtrDocId(raw: string): Promise<string> {
  const norm = normalizeUtr(raw);
  if (!norm) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`scanbhilai:utr:${norm}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `utr-${hex}`;
  }
  // Fallback deterministic 64-char hex hash if Web Crypto is unavailable
  let h1 = 0xdeadbeef ^ norm.length;
  let h2 = 0x41c6ce57 ^ norm.length;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  const repeated = (part(h1) + part(h2)).repeat(4).slice(0, 64);
  return `utr-${repeated}`;
}

export interface UtrCheckResult {
  duplicate: boolean;
  utrHash: string;
  normalized: string;
}

/**
 * Exact-key lookup against Firestore `/usedUtrs/{utrHash}` (no public list).
 */
export async function checkDuplicateUtr(
  rawUtr: string,
  excludeBusinessId?: string
): Promise<UtrCheckResult> {
  const normalized = normalizeUtr(rawUtr);
  if (!isRealUtrRef(rawUtr)) {
    return { duplicate: false, utrHash: '', normalized };
  }
  const utrHash = await hashUtrDocId(rawUtr);
  if (!utrHash) {
    return { duplicate: false, utrHash: '', normalized };
  }
  try {
    const snap = await getDoc(doc(db, 'usedUtrs', utrHash));
    if (!snap.exists()) {
      return { duplicate: false, utrHash, normalized };
    }
    const data = snap.data() as { businessId?: string };
    if (excludeBusinessId && data.businessId && data.businessId === excludeBusinessId) {
      return { duplicate: false, utrHash, normalized };
    }
    return { duplicate: true, utrHash, normalized };
  } catch {
    // Allow fallback server-side enforcement via immutable create-only rule
    return { duplicate: false, utrHash, normalized };
  }
}

/**
 * Records a hashed UTR in `/usedUtrs/{utrHash}` if signed in and verified.
 * Safe and idempotent for Admin activation sync (swallows already-exists error).
 */
export async function recordUsedUtr(params: {
  rawUtr: string;
  amount: number;
  purpose: UtrPurpose;
  businessId?: string;
}): Promise<void> {
  if (!auth.currentUser?.uid) return;
  if (!isRealUtrRef(params.rawUtr)) return;
  const utrHash = await hashUtrDocId(params.rawUtr);
  if (!utrHash) return;
  const safeBusinessId = (params.businessId || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const safeAmount = Math.max(0, Math.min(500000, Math.round(params.amount || 0)));
  try {
    const ref = doc(db, 'usedUtrs', utrHash);
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    await setDoc(ref, {
      id: utrHash,
      amount: safeAmount,
      purpose: params.purpose,
      businessId: safeBusinessId,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking for Admin sync; primary creation uses atomic batch
  }
}
