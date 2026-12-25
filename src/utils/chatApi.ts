import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  limit,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, OperationType } from '../firebase';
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

function logChatFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string
): void {
  const errObj = error as { code?: string; message?: string };
  console.error(
    'Firestore Error:',
    JSON.stringify({
      code: errObj?.code || 'unknown',
      error: error instanceof Error ? error.message : String(error),
      operationType,
      path,
      authInfo: {
        userId: auth.currentUser?.uid || null,
        email: auth.currentUser?.email || null,
        emailVerified: auth.currentUser?.emailVerified ?? null,
      },
    })
  );
}

export class ChatError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'ChatError';
    this.code = code;
  }
}

export function formatChatError(err: unknown, isHi: boolean): string {
  const rawCode = (err as { code?: string })?.code || '';
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = `${rawCode} ${rawMsg}`.toLowerCase();

  if (lower.includes('popup-closed-by-user') || lower.includes('cancelled-popup-request')) {
    return isHi
      ? 'लॉगिन पूरा नहीं हुआ। कृपया Google से लॉगिन करके फिर से प्रयास करें।'
      : 'Sign-in was cancelled. Please sign in with Google to chat.';
  }
  if (lower.includes('popup-blocked')) {
    return isHi
      ? 'ब्राउज़र ने लॉगिन पॉपअप रोक दिया। कृपया पॉपअप अनुमति देकर फिर प्रयास करें।'
      : 'Your browser blocked the sign-in popup. Please allow popups and try again.';
  }
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return isHi
      ? 'चैट करने की अनुमति नहीं मिली। कृपया दोबारा Google लॉगिन करें और फिर प्रयास करें।'
      : 'Permission denied while accessing chat. Please sign in again and retry.';
  }
  if (lower.includes('unauthenticated')) {
    return isHi
      ? 'कृपया चैट करने के लिए पहले Google से लॉगिन करें।'
      : 'Please sign in with Google to continue chatting.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return isHi
      ? 'इंटरनेट या सर्वर कनेक्शन कमजोर है। कृपया दोबारा प्रयास करें।'
      : 'Network or server is temporarily unavailable. Please try again.';
  }
  if (lower.includes('failed-precondition')) {
    return isHi
      ? 'चैट लोड करने में तकनीकी समस्या आई। कृपया पेज रिफ्रेश करें।'
      : 'Could not load messages right now. Please refresh and try again.';
  }
  if (lower.includes('own listing')) {
    return isHi
      ? 'यह आपका अपना विज्ञापन है — ग्राहकों के मैसेज देखने के लिए चैट इनबॉक्स खोलें।'
      : 'This is your own listing — open Chat Inbox to view buyer messages.';
  }
  if (lower.includes('sample listing')) {
    return isHi
      ? 'यह सैंपल डेमो प्रोफाइल है — असली रजिस्टर्ड बिजनेस पर लाइव चैट चालू रहती है।'
      : 'Sample demo profile — live in-app chat is active on real registered listings.';
  }

  // Avoid showing raw JSON blobs to end users
  if (rawMsg.trim().startsWith('{') && rawMsg.trim().endsWith('}')) {
    return isHi
      ? 'मैसेज नहीं भेजा जा सका। कृपया थोड़ी देर बाद दोबारा कोशिश करें।'
      : 'Could not complete chat action. Please try again shortly.';
  }

  return (
    rawMsg ||
    (isHi
      ? 'चैट में समस्या आई। कृपया दोबारा प्रयास करें।'
      : 'Something went wrong with chat. Please try again.')
  );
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
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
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
    throw new ChatError('Please sign in with Google to start chatting.', 'unauthenticated');
  }

  const buyerId = currentUser.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
  const sellerId = params.sellerId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);

  if (!sellerId || sellerId === 'system') {
    throw new ChatError(
      'In-app chat is not available for this sample listing yet.',
      'invalid-argument'
    );
  }
  if (buyerId === sellerId) {
    throw new ChatError(
      'This is your own listing — open Chat Inbox to view buyer messages.',
      'own-listing'
    );
  }

  const safeListingId = sanitizeIdPart(params.listingId, 128);
  if (!safeListingId) {
    throw new ChatError('Invalid listing reference.', 'invalid-argument');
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
    logChatFirestoreError(error, OperationType.WRITE, `chats/${chatId}`);
    const code = (error as { code?: string })?.code;
    throw new ChatError(
      error instanceof Error ? error.message : 'Failed to start chat.',
      code
    );
  }
}

export async function sendChatMessage(
  chat: ChatThread,
  senderName: string,
  rawText: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new ChatError('Please sign in with Google to send messages.', 'unauthenticated');
  }
  const senderId = currentUser.uid;
  const cleanText = sanitizeText(rawText, 1000, { allowNewlines: true }).trim();
  if (!cleanText) return;

  const cleanSenderName =
    sanitizeText(
      senderName || currentUser.displayName || currentUser.email?.split('@')[0] || 'User',
      120
    ) || 'User';
  const msgId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const isBuyer = senderId === chat.buyerId;
  const nextUnreadBuyer = isBuyer
    ? 0
    : Math.max(0, Math.min(100000, Math.round(Number(chat.unreadByBuyer) || 0) + 1));
  const nextUnreadSeller = isBuyer
    ? Math.max(0, Math.min(100000, Math.round(Number(chat.unreadBySeller) || 0) + 1))
    : 0;

  const batch = writeBatch(db);
  batch.set(doc(db, 'chats', chat.id, 'messages', msgId), {
    id: msgId,
    senderId,
    senderName: cleanSenderName,
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'chats', chat.id), {
    lastMessage: cleanText.slice(0, 480),
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    unreadByBuyer: nextUnreadBuyer,
    unreadBySeller: nextUnreadSeller,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    logChatFirestoreError(error, OperationType.WRITE, `chats/${chat.id}/messages/${msgId}`);
    const code = (error as { code?: string })?.code;
    throw new ChatError(
      error instanceof Error ? error.message : 'Failed to send message.',
      code
    );
  }
}

export async function markChatRead(
  chat: ChatThread,
  userId: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== userId) return;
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

export function subscribeChatById(
  chatId: string,
  onUpdate: (chat: ChatThread | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const ref = doc(db, 'chats', chatId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate({ ...(snap.data() as ChatThread), id: snap.id });
    },
    (err) => {
      logChatFirestoreError(err, OperationType.GET, `chats/${chatId}`);
      if ((err as { code?: string })?.code === 'unavailable') return;
      onError?.(err);
    }
  );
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
      logChatFirestoreError(err, OperationType.LIST, 'chats');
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
      logChatFirestoreError(err, OperationType.LIST, 'chats');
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
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({
          ...(d.data() as ChatMessage),
          id: d.id,
        }))
        .sort((a, b) => {
          const ta = getTimestampMs(a.createdAt) || Number.MAX_SAFE_INTEGER;
          const tb = getTimestampMs(b.createdAt) || Number.MAX_SAFE_INTEGER;
          return ta - tb;
        });
      onUpdate(list);
    },
    (err) => {
      logChatFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`);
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
