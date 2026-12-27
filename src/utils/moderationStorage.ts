import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ListingReport } from '../types';

export interface BlockedEntry {
  id: string;
  targetType: ListingReport['targetType'] | 'user';
  targetId: string;
  sellerId?: string;
  title: string;
  blockedAt: string;
}

const BLOCKED_STORAGE_KEY = 'sb_blocked_ugc_v1';
export const BLOCKED_CHANGED_EVENT = 'sb-blocked-ugc-changed';

export function buildBlockId(
  targetType: BlockedEntry['targetType'],
  targetId: string,
  sellerId?: string
): string {
  const cleanSeller = (sellerId || '').replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleanSeller && cleanSeller !== 'system') {
    return `user-${cleanSeller}`.slice(0, 128);
  }
  const cleanTarget = (targetId || 'item').replace(/[^a-zA-Z0-9_\-]/g, '-');
  return `${targetType}-${cleanTarget}`.slice(0, 128);
}

export function readLocalBlockedEntries(): BlockedEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BLOCKED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BlockedEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBlockedEntries(entries: BlockedEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(entries.slice(0, 200)));
    window.dispatchEvent(new CustomEvent(BLOCKED_CHANGED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalBlockedEntries(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BLOCKED_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(BLOCKED_CHANGED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function isEntryBlocked(
  entries: BlockedEntry[],
  targetType: BlockedEntry['targetType'],
  targetId: string,
  sellerId?: string
): boolean {
  if (!entries.length) return false;
  const cleanSeller = sellerId && sellerId !== 'system' ? sellerId : '';
  return entries.some((b) => {
    if (cleanSeller && b.sellerId && b.sellerId === cleanSeller) return true;
    return b.targetType === targetType && b.targetId === targetId;
  });
}

export async function blockUgcTarget(input: {
  targetType: BlockedEntry['targetType'];
  targetId: string;
  sellerId?: string;
  title: string;
}): Promise<BlockedEntry> {
  const cleanSeller =
    input.sellerId && input.sellerId !== 'system' ? input.sellerId.slice(0, 128) : undefined;
  const id = buildBlockId(input.targetType, input.targetId, cleanSeller);
  const entry: BlockedEntry = {
    id,
    targetType: cleanSeller ? 'user' : input.targetType,
    targetId: input.targetId.slice(0, 128),
    ...(cleanSeller ? { sellerId: cleanSeller } : {}),
    title: (input.title || 'Listing').trim().slice(0, 140),
    blockedAt: new Date().toISOString(),
  };

  const current = readLocalBlockedEntries().filter((e) => e.id !== id);
  writeLocalBlockedEntries([entry, ...current]);

  const uid = auth.currentUser?.uid;
  if (uid) {
    try {
      await setDoc(doc(db, 'users', uid, 'blockedItems', id), {
        id,
        targetType: entry.targetType,
        targetId: entry.targetId,
        sellerId: cleanSeller || '',
        title: entry.title,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Local block remains active even if cloud sync fails
    }
  }

  return entry;
}

export async function unblockUgcEntry(id: string): Promise<void> {
  const next = readLocalBlockedEntries().filter((e) => e.id !== id);
  writeLocalBlockedEntries(next);

  const uid = auth.currentUser?.uid;
  if (uid) {
    try {
      await deleteDoc(doc(db, 'users', uid, 'blockedItems', id));
    } catch {
      // Ignore cloud sync errors
    }
  }
}

export async function syncBlockedFromCloud(uid: string): Promise<BlockedEntry[]> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'blockedItems'));
    const cloudEntries: BlockedEntry[] = snap.docs.map((d) => {
      const data = d.data() as Partial<BlockedEntry> & { sellerId?: string };
      return {
        id: d.id,
        targetType: (data.targetType as BlockedEntry['targetType']) || 'business',
        targetId: String(data.targetId || d.id),
        ...(data.sellerId ? { sellerId: String(data.sellerId) } : {}),
        title: String(data.title || 'Blocked Item'),
        blockedAt: new Date().toISOString(),
      };
    });
    const map = new Map<string, BlockedEntry>();
    cloudEntries.forEach((e) => map.set(e.id, e));
    readLocalBlockedEntries().forEach((e) => {
      if (!map.has(e.id)) map.set(e.id, e);
    });
    const merged = Array.from(map.values());
    writeLocalBlockedEntries(merged);
    return merged;
  } catch {
    return readLocalBlockedEntries();
  }
}

export function useBlockedUgc(uid?: string | null) {
  const [blocked, setBlocked] = useState<BlockedEntry[]>(() => readLocalBlockedEntries());

  useEffect(() => {
    const sync = () => setBlocked(readLocalBlockedEntries());
    window.addEventListener(BLOCKED_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BLOCKED_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (uid) {
      void syncBlockedFromCloud(uid);
    }
  }, [uid]);

  return {
    blocked,
    isBlocked: (
      targetType: BlockedEntry['targetType'],
      targetId: string,
      sellerId?: string
    ) => isEntryBlocked(blocked, targetType, targetId, sellerId),
  };
}
