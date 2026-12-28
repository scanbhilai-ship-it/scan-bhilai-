import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface BusinessLikeEntry {
  userId: string;
  businessId: string;
  businessOwnerId: string;
  userName: string;
  userPhoto: string;
  seenByOwner: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessLikeSummary {
  total: number;
  unseen: number;
}

function getSafeUserName(): string {
  const u = auth.currentUser;
  const raw = (u?.displayName || u?.email?.split('@')[0] || 'Scan Bhilai User').trim();
  return raw.slice(0, 100) || 'Scan Bhilai User';
}

function getSafeUserPhoto(): string {
  const url = (auth.currentUser?.photoURL || '').trim();
  if (/^https?:\/\/[^\s<>"]+$/i.test(url) && url.length <= 500) {
    return url;
  }
  return '';
}

function toTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null) {
    if ('toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
      return (ts as { toMillis: () => number }).toMillis();
    }
    if ('seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
      return (ts as { seconds: number }).seconds * 1000;
    }
  }
  return 0;
}

export function formatLikeTime(ts: unknown, isHi: boolean): string {
  const ms = toTimestampMs(ts);
  if (!ms) return isHi ? 'अभी' : 'Just now';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return isHi ? 'अभी' : 'Just now';
  if (diffMin < 60) return isHi ? `${diffMin} मिनट पहले` : `${diffMin}m ago`;
  const d = new Date(ms);
  return d.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Fetch public numeric like counts for up to 200 businesses in a single query.
 */
export async function fetchAllBusinessLikeCounts(): Promise<Record<string, number>> {
  try {
    const snap = await getDocs(query(collection(db, 'businessLikeCounts'), limit(200)));
    const map: Record<string, number> = {};
    snap.forEach((d) => {
      const data = d.data() as { count?: unknown };
      const c = Number(data.count);
      map[d.id] = Number.isFinite(c) && c > 0 ? Math.floor(c) : 0;
    });
    return map;
  } catch {
    return {};
  }
}

export async function fetchBusinessLikeCount(businessId: string): Promise<number> {
  try {
    const snap = await getDoc(doc(db, 'businessLikeCounts', businessId));
    if (!snap.exists()) return 0;
    const c = Number((snap.data() as { count?: unknown }).count);
    return Number.isFinite(c) && c > 0 ? Math.floor(c) : 0;
  } catch {
    return 0;
  }
}

export async function hasUserLikedBusiness(
  businessId: string,
  userId?: string | null
): Promise<boolean> {
  if (!userId) return false;
  try {
    const snap = await getDoc(doc(db, 'businesses', businessId, 'likes', userId));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Atomically toggle the signed-in user's like on a business and keep the public numeric counter in sync.
 */
export async function toggleBusinessLike(params: {
  businessId: string;
  businessOwnerId: string;
}): Promise<{ liked: boolean; count: number }> {
  const user = auth.currentUser;
  if (!user?.uid) {
    throw new Error('SIGN_IN_REQUIRED');
  }
  const bizId = params.businessId.trim();
  const ownerId = (params.businessOwnerId || 'system').trim();
  const likeRef = doc(db, 'businesses', bizId, 'likes', user.uid);
  const countRef = doc(db, 'businessLikeCounts', bizId);

  const [likeSnap, countSnap] = await Promise.all([
    getDoc(likeRef),
    getDoc(countRef),
  ]);

  const currentCount = countSnap.exists()
    ? Math.max(0, Math.floor(Number((countSnap.data() as { count?: unknown }).count) || 0))
    : 0;

  const batch = writeBatch(db);
  if (likeSnap.exists()) {
    batch.delete(likeRef);
    const nextCount = Math.max(0, currentCount - 1);
    if (countSnap.exists()) {
      batch.update(countRef, {
        count: currentCount <= 1 ? 0 : increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(countRef, {
        businessId: bizId,
        count: 0,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { liked: false, count: nextCount };
  }

  batch.set(likeRef, {
    userId: user.uid,
    businessId: bizId,
    businessOwnerId: ownerId,
    userName: getSafeUserName(),
    userPhoto: getSafeUserPhoto(),
    seenByOwner: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  if (countSnap.exists()) {
    batch.update(countRef, {
      count: increment(1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(countRef, {
      businessId: bizId,
      count: 1,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return { liked: true, count: currentCount + 1 };
}

/**
 * Owner / Admin only: fetch who liked a specific business, sorted newest first.
 */
export async function fetchBusinessLikesForOwner(
  businessId: string
): Promise<BusinessLikeEntry[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'businesses', businessId, 'likes'), limit(150))
    );
    const rows = snap.docs.map((d) => d.data() as BusinessLikeEntry);
    rows.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
    return rows;
  } catch {
    return [];
  }
}

/**
 * Owner / Admin only: fetch total & unseen counts for a list of owned businesses.
 */
export async function fetchOwnerLikesSummaryMap(
  businessIds: string[]
): Promise<Record<string, BusinessLikeSummary>> {
  const result: Record<string, BusinessLikeSummary> = {};
  await Promise.all(
    businessIds.map(async (bizId) => {
      const list = await fetchBusinessLikesForOwner(bizId);
      const unseen = list.filter((l) => !l.seenByOwner).length;
      result[bizId] = { total: list.length, unseen };
    })
  );
  return result;
}

/**
 * Owner / Admin only: mark all unseen likes on a business as viewed so the highlight clears.
 */
export async function markBusinessLikesSeen(
  businessId: string,
  entries: BusinessLikeEntry[]
): Promise<void> {
  const unseen = entries.filter((e) => !e.seenByOwner);
  if (unseen.length === 0) return;
  const batch = writeBatch(db);
  for (const entry of unseen.slice(0, 400)) {
    batch.update(doc(db, 'businesses', businessId, 'likes', entry.userId), {
      seenByOwner: true,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
