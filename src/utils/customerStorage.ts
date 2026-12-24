export interface LocalSavedShop {
  id: string;
  itemType: 'business' | 'offer';
  itemId: string;
  title: string;
  subtitle: string;
  image: string;
  savedAt: string;
}

export interface LocalQuizRecord {
  id: string;
  participantName: string;
  score: number;
  totalQuestions: number;
  completionTimeMs?: number;
  weekTitle: string;
  weekKey?: string;
  playedAt: string;
  sponsorName?: string;
  prizeText?: string;
  winnerPhotoApproved?: boolean;
}

export type AccountRole = 'customer' | 'merchant';

const LOCAL_SAVED_SHOPS_KEY = 'sb_saved_shops_local';
const LOCAL_QUIZ_HISTORY_KEY = 'sb_my_quiz_history';
const QUIZ_ATTEMPT_LOCK_PREFIX = 'scan_bhilai_quiz_attempt_';
const ACCOUNT_ROLE_ACTIVE_KEY = 'sb_account_role_active';
const ACCOUNT_ROLE_UID_PREFIX = 'sb_account_role_uid_';
export const ACCOUNT_ROLE_EVENT = 'sb-account-role-changed';

export function readAccountRole(uid?: string | null): AccountRole | null {
  if (typeof window === 'undefined') return null;
  try {
    if (uid) {
      const byUid = window.localStorage.getItem(`${ACCOUNT_ROLE_UID_PREFIX}${uid}`);
      if (byUid === 'customer' || byUid === 'merchant') return byUid;
    }
    const active = window.localStorage.getItem(ACCOUNT_ROLE_ACTIVE_KEY);
    if (active === 'customer' || active === 'merchant') return active;
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveAccountRole(role: AccountRole, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCOUNT_ROLE_ACTIVE_KEY, role);
    if (uid) {
      window.localStorage.setItem(`${ACCOUNT_ROLE_UID_PREFIX}${uid}`, role);
    }
    window.dispatchEvent(new CustomEvent(ACCOUNT_ROLE_EVENT, { detail: role }));
  } catch {
    // Ignore storage errors
  }
}

export function clearActiveAccountRole(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACCOUNT_ROLE_ACTIVE_KEY);
    window.dispatchEvent(new CustomEvent(ACCOUNT_ROLE_EVENT, { detail: null }));
  } catch {
    // Ignore storage errors
  }
}

export function readLocalSavedShops(): LocalSavedShop[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVED_SHOPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isLocalShopSaved(itemId: string, itemType: 'business' | 'offer' = 'business'): boolean {
  return readLocalSavedShops().some((s) => s.itemId === itemId && s.itemType === itemType);
}

export function toggleLocalSavedShop(item: {
  itemType: 'business' | 'offer';
  itemId: string;
  title: string;
  subtitle: string;
  image: string;
}): boolean {
  if (typeof window === 'undefined') return false;
  const current = readLocalSavedShops();
  const exists = current.some((s) => s.itemId === item.itemId && s.itemType === item.itemType);
  let next: LocalSavedShop[];
  if (exists) {
    next = current.filter((s) => !(s.itemId === item.itemId && s.itemType === item.itemType));
  } else {
    const id = `${item.itemType}-${item.itemId}`.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
    next = [
      {
        id,
        itemType: item.itemType,
        itemId: item.itemId.slice(0, 128),
        title: item.title.trim().slice(0, 140),
        subtitle: item.subtitle.trim().slice(0, 200),
        image: item.image.startsWith('data:image/')
          ? item.image.length <= 200000
            ? item.image
            : ''
          : item.image.slice(0, 1000),
        savedAt: new Date().toISOString(),
      },
      ...current,
    ].slice(0, 60);
  }
  try {
    window.localStorage.setItem(LOCAL_SAVED_SHOPS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(ACCOUNT_ROLE_EVENT, { detail: 'saved-changed' }));
  } catch {
    // Ignore storage quota errors
  }
  return !exists;
}

export function removeLocalSavedShop(itemId: string, itemType: 'business' | 'offer' = 'business'): void {
  if (typeof window === 'undefined') return;
  const next = readLocalSavedShops().filter(
    (s) => !(s.itemId === itemId && s.itemType === itemType)
  );
  try {
    window.localStorage.setItem(LOCAL_SAVED_SHOPS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(ACCOUNT_ROLE_EVENT, { detail: 'saved-changed' }));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalQuizRecord(record: LocalQuizRecord): void {
  if (typeof window === 'undefined') return;
  const current = readLocalQuizHistory(false);
  const filtered = current.filter((r) => r.id !== record.id);
  const next = [record, ...filtered].slice(0, 30);
  try {
    window.localStorage.setItem(LOCAL_QUIZ_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Reads all quiz attempts stored locally, including legacy/lock keys
 * written by WeeklyQuizSection (`scan_bhilai_quiz_attempt_<weekKey>`).
 */
export function readLocalQuizHistory(includeAttemptLocks = true): LocalQuizRecord[] {
  if (typeof window === 'undefined') return [];
  const map = new Map<string, LocalQuizRecord>();
  try {
    const raw = window.localStorage.getItem(LOCAL_QUIZ_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (item && typeof item.id === 'string') {
            map.set(item.id, item as LocalQuizRecord);
          }
        });
      }
    }
  } catch {
    // Ignore parse error
  }

  if (includeAttemptLocks) {
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key || !key.startsWith(QUIZ_ATTEMPT_LOCK_PREFIX)) continue;
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as Partial<LocalQuizRecord>;
        if (parsed && typeof parsed.id === 'string' && !map.has(parsed.id)) {
          map.set(parsed.id, {
            id: parsed.id,
            participantName: parsed.participantName || 'Participant',
            score: Number(parsed.score) || 0,
            totalQuestions: Number(parsed.totalQuestions) || 3,
            completionTimeMs:
              typeof parsed.completionTimeMs === 'number'
                ? parsed.completionTimeMs
                : undefined,
            weekTitle: parsed.weekTitle || 'Bhilai-Durg Weekly Quiz',
            weekKey: parsed.weekKey || key.replace(QUIZ_ATTEMPT_LOCK_PREFIX, ''),
            playedAt: parsed.playedAt || new Date().toISOString(),
            winnerPhotoApproved: Boolean(parsed.winnerPhotoApproved),
          });
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    String(b.playedAt || '').localeCompare(String(a.playedAt || ''))
  );
}

export function buildQuizCouponCode(entryId: string, weekKey?: string): string {
  const cleanId = (entryId || 'sb').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-6);
  const wk = (weekKey || 'WK').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  return `SB-${wk}-${cleanId}`;
}
