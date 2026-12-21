import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { SiteAnalyticsDay } from '../types';

type CounterField = 'visits' | 'uniqueVisits' | 'masterQrScans' | 'offerViews' | 'requests';

function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

function emptyDayDoc(dateKey: string, initialField: CounterField) {
  return {
    dateKey,
    visits: initialField === 'visits' ? 1 : 0,
    uniqueVisits: initialField === 'uniqueVisits' ? 1 : 0,
    masterQrScans: initialField === 'masterQrScans' ? 1 : 0,
    offerViews: initialField === 'offerViews' ? 1 : 0,
    requests: initialField === 'requests' ? 1 : 0,
    updatedAt: serverTimestamp(),
  };
}

async function incrementSiteCounter(field: CounterField): Promise<void> {
  const dateKey = getTodayKey();
  const ref = doc(db, 'siteAnalytics', dateKey);
  try {
    await updateDoc(ref, {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await setDoc(ref, emptyDayDoc(dateKey, field));
    } catch {
      // Non-blocking best-effort metric
    }
  }
}

let visitTrackedInSession = false;

export async function trackSiteVisit(): Promise<void> {
  if (visitTrackedInSession || typeof window === 'undefined') return;
  visitTrackedInSession = true;

  const dateKey = getTodayKey();
  await incrementSiteCounter('visits');

  try {
    const uniqueKey = `sb_unique_${dateKey}`;
    if (!window.localStorage.getItem(uniqueKey)) {
      window.localStorage.setItem(uniqueKey, '1');
      await incrementSiteCounter('uniqueVisits');
    }
  } catch {
    // Ignore storage quota errors
  }

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('ref') === 'master' || params.get('qr') === 'master') {
      await incrementSiteCounter('masterQrScans');
    }
  } catch {
    // Ignore URL parse issues
  }
}

export function trackOfferView(): void {
  void incrementSiteCounter('offerViews');
}

export function trackServiceRequestCreated(): void {
  void incrementSiteCounter('requests');
}

export async function fetchSiteAnalytics(maxDays = 30): Promise<SiteAnalyticsDay[]> {
  try {
    const snap = await getDocs(query(collection(db, 'siteAnalytics'), limit(maxDays)));
    return snap.docs
      .map((d) => d.data() as SiteAnalyticsDay)
      .sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
  } catch {
    return [];
  }
}
