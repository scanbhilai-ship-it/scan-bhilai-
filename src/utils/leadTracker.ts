import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { BusinessStats } from '../types';

export type LeadEventType = 'views' | 'calls' | 'whatsapp' | 'maps' | 'shares';

export const EMPTY_BUSINESS_STATS: BusinessStats = {
  views: 0,
  calls: 0,
  whatsapp: 0,
  maps: 0,
  shares: 0,
};

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

/**
 * Records a single customer interaction without reading private stats.
 * Uses atomic increment(1) on update; falls back to initial create if doc does not exist yet.
 */
export async function trackBusinessEvent(
  businessId: string,
  event: LeadEventType
): Promise<void> {
  if (!businessId || !VALID_ID_RE.test(businessId)) return;

  if (event === 'views') {
    try {
      const key = `scanbhilai_viewed_${businessId}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // sessionStorage may be blocked in restricted contexts
    }
  }

  const ref = doc(db, 'businessStats', businessId);
  try {
    await updateDoc(ref, {
      [event]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'not-found' || code === 'permission-denied') {
      try {
        await setDoc(ref, {
          views: event === 'views' ? 1 : 0,
          calls: event === 'calls' ? 1 : 0,
          whatsapp: event === 'whatsapp' ? 1 : 0,
          maps: event === 'maps' ? 1 : 0,
          shares: event === 'shares' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking analytics
      }
    }
  }
}

export async function fetchBusinessStats(
  businessId: string
): Promise<BusinessStats | null> {
  if (!businessId || !VALID_ID_RE.test(businessId)) return null;
  try {
    const snap = await getDoc(doc(db, 'businessStats', businessId));
    if (!snap.exists()) return { ...EMPTY_BUSINESS_STATS };
    const data = snap.data() as Partial<BusinessStats>;
    return {
      views: Number(data.views || 0),
      calls: Number(data.calls || 0),
      whatsapp: Number(data.whatsapp || 0),
      maps: Number(data.maps || 0),
      shares: Number(data.shares || 0),
      updatedAt: data.updatedAt,
    };
  } catch {
    return null;
  }
}

export async function fetchAllBusinessStats(): Promise<
  Record<string, BusinessStats>
> {
  const result: Record<string, BusinessStats> = {};
  try {
    const q = query(collection(db, 'businessStats'), limit(150));
    const snap = await getDocs(q);
    snap.docs.forEach((d) => {
      const data = d.data() as Partial<BusinessStats>;
      result[d.id] = {
        views: Number(data.views || 0),
        calls: Number(data.calls || 0),
        whatsapp: Number(data.whatsapp || 0),
        maps: Number(data.maps || 0),
        shares: Number(data.shares || 0),
        updatedAt: data.updatedAt,
      };
    });
  } catch {
    // Non-blocking stats load
  }
  return result;
}
