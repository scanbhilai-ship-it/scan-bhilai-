import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  limit,
  limitToLast,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ChatListingType, ChatMessage, ChatThread } from '../types';
import { sanitizeSafeHttpUrl, sanitizeText } from './security';

function sanitizeIdPart(raw: string, maxLen: number): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLen);
}

function sanitizeChatImage(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/assets/') && trimmed.length <= 1000 && !/[\s<>"]/.test(trimmed)) {
    return trimmed;
  }
  // Keep chat thread docs lightweight (skip large base64 strings)
  if (trimmed.startsWith('data:')) return '';
  return sanitizeSafeHttpUrl(trimmed, 1000);
}

export function buildChatId(
  listingType: ChatListingType,
  listingId: string,
  buyerId: string
): string {
  const safeBuyer = buyerId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
  const safeListing = sanitizeIdPart(listingId, 60) || 'item';
  return `${listingType}_${safeListing}_${safeBuyer}`;
}

export function getTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const parsed = new Date(ts).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export interface CreateOrOpenChatParams {
  listingType: ChatListingType;
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  sellerId: string;
  sellerName: string;
}

export async function createOrOpenChat(
  params: CreateOrOpenChatParams
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google to start chatting.');
  }

  const buyerId = currentUser.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
  const sellerId = params.sellerId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);

  if (!sellerId || sellerId === 'system') {
    throw new Error('In-app chat is not available for this sample listing yet.');
  }
  if (buyerId === sellerId) {
    throw new Error('This is your own listing — open Chat Inbox to view buyer messages.');
  }

  const safeListingId = sanitizeIdPart(params.listingId, 128);
  if (!safeListingId) {
    throw new Error('Invalid listing reference.');
  }

  const chatId = buildChatId(params.listingType, safeListingId, buyerId);
  const chatRef = doc(db, 'chats', chatId);

  try {
    const existing = await getDoc(chatRef);
    if (existing.exists()) {
      return chatId;
    }

    const buyerName =
      sanitizeText(currentUser.displayName || currentUser.email?.split('@')[0] || 'User', 120) ||
      'User';
    const sellerName = sanitizeText(params.sellerName || 'Seller', 120) || 'Seller';
    const listingTitle = sanitizeText(params.listingTitle || 'Listing', 140) || 'Listing';
    const listingImage = sanitizeChatImage(params.listingImage);

    await setDoc(chatRef, {
      id: chatId,
      listingType: params.listingType,
      listingId: safeListingId,
      listingTitle,
      listingImage,
      buyerId,
      buyerName,
      sellerId,
      sellerName,
      participantIds: [buyerId, sellerId],
      lastMessage: '',
      lastMessageAt: serverTimestamp(),
      lastSenderId: '',
      unreadByBuyer: 0,
      unreadBySeller: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return chatId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}`);
  }
}

export async function sendChatMessage(
  chat: ChatThread,
  senderId: string,
  senderName: string,
  rawText: string
): Promise<void> {
  const cleanText = sanitizeText(rawText, 1000, { allowNewlines: true }).trim();
  if (!cleanText) return;

  const cleanSenderName = sanitizeText(senderName || 'User', 120) || 'User';
  const msgId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const isBuyer = senderId === chat.buyerId;

  const batch = writeBatch(db);
  batch.set(doc(db, 'chats', chat.id, 'messages', msgId), {
    id: msgId,
    senderId,
    senderName: cleanSenderName,
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'chats', chat.id), {
    lastMessage: cleanText.slice(0, 500),
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    unreadByBuyer: isBuyer ? 0 : Math.min(100000, (chat.unreadByBuyer || 0) + 1),
    unreadBySeller: isBuyer ? Math.min(100000, (chat.unreadBySeller || 0) + 1) : 0,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chat.id}/messages/${msgId}`);
  }
}

export async function markChatRead(
  chat: ChatThread,
  userId: string
): Promise<void> {
  const isBuyer = userId === chat.buyerId;
  const isSeller = userId === chat.sellerId;
  if (!isBuyer && !isSeller) return;

  const currentUnread = isBuyer ? chat.unreadByBuyer : chat.unreadBySeller;
  if (!currentUnread || currentUnread <= 0) return;

  try {
    await updateDoc(doc(db, 'chats', chat.id), {
      [isBuyer ? 'unreadByBuyer' : 'unreadBySeller']: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking read-receipt update
  }
}

export function subscribeMyChats(
  userId: string,
  onUpdate: (chats: ChatThread[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const buyerMap = new Map<string, ChatThread>();
  const sellerMap = new Map<string, ChatThread>();

  const emit = () => {
    const merged = new Map<string, ChatThread>();
    buyerMap.forEach((v, k) => merged.set(k, v));
    sellerMap.forEach((v, k) => merged.set(k, v));
    const list = Array.from(merged.values()).sort(
      (a, b) =>
        getTimestampMs(b.lastMessageAt || b.updatedAt) -
        getTimestampMs(a.lastMessageAt || a.updatedAt)
    );
    onUpdate(list);
  };

  const qBuyer = query(
    collection(db, 'chats'),
    where('buyerId', '==', userId),
    limit(50)
  );
  const qSeller = query(
    collection(db, 'chats'),
    where('sellerId', '==', userId),
    limit(50)
  );

  const unsubBuyer = onSnapshot(
    qBuyer,
    (snap) => {
      buyerMap.clear();
      snap.docs.forEach((d) => {
        buyerMap.set(d.id, { ...(d.data() as ChatThread), id: d.id });
      });
      emit();
    },
    (err) => {
      if ((err as { code?: string })?.code === 'unavailable') return;
      onError?.(err);
    }
  );

  const unsubSeller = onSnapshot(
    qSeller,
    (snap) => {
      sellerMap.clear();
      snap.docs.forEach((d) => {
        sellerMap.set(d.id, { ...(d.data() as ChatThread), id: d.id });
      });
      emit();
    },
    (err) => {
      if ((err as { code?: string })?.code === 'unavailable') return;
      onError?.(err);
    }
  );

  return () => {
    unsubBuyer();
    unsubSeller();
  };
}

export function subscribeChatMessages(
  chatId: string,
  onUpdate: (messages: ChatMessage[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        ...(d.data() as ChatMessage),
        id: d.id,
      }));
      onUpdate(list);
    },
    (err) => {
      if ((err as { code?: string })?.code === 'unavailable') return;
      onError?.(err);
    }
  );
}

export function getUnreadCountForUser(chat: ChatThread, userId: string): number {
  if (userId === chat.buyerId) return chat.unreadByBuyer || 0;
  if (userId === chat.sellerId) return chat.unreadBySeller || 0;
  return 0;
}

export function countTotalUnread(chats: ChatThread[], userId: string): number {
  return chats.reduce((sum, c) => sum + getUnreadCountForUser(c, userId), 0);
}
