import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  BusinessLead,
  QUIZ_MAX_TIME_MS,
  QuizEntry,
  QuizEntryContact,
  QuizMode,
  QuizSettings,
  QuizWaitlistEntry,
} from '../types';
import {
  sanitizeText,
  sanitizeSafeHttpUrl,
  sanitizeImageValue,
} from './security';

function normalizeQuizMode(raw: unknown): QuizMode {
  if (raw === 'live' || raw === 'off' || raw === 'coming_soon') return raw;
  return 'coming_soon';
}

export const DEFAULT_QUIZ_SETTINGS: QuizSettings = {
  mode: 'coming_soon',
  weekTitle: 'Bhilai-Durg Weekly Quiz',
  sponsorName: '',
  sponsorBannerText: 'Play free every week & share your Winner Status Card!',
  sponsorBannerUrl: '',
  sponsorLink: '',
  prizeText: 'Winner spotlight + Sponsor Gift Voucher',
  questions: [
    {
      id: 'q1',
      question: 'Which famous steel plant is Bhilai widely known for?',
      options: [
        'Bhilai Steel Plant (SAIL)',
        'Bokaro Steel Plant',
        'Rourkela Steel Plant',
        'Durgapur Steel Plant',
      ],
      correctIndex: 0,
    },
    {
      id: 'q2',
      question: 'Which major commercial hub is located in the heart of Bhilai?',
      options: ['Civic Centre', 'Connaught Place', 'MG Road Pune', 'Park Street'],
      correctIndex: 0,
    },
    {
      id: 'q3',
      question: 'Bhilai and Durg are twin cities located in which Indian state?',
      options: ['Chhattisgarh', 'Maharashtra', 'Madhya Pradesh', 'Odisha'],
      correctIndex: 0,
    },
  ],
};

export async function fetchQuizSettings(): Promise<QuizSettings> {
  try {
    const snap = await getDoc(doc(db, 'quizSettings', 'current'));
    if (!snap.exists()) return DEFAULT_QUIZ_SETTINGS;
    const data = snap.data() as Partial<QuizSettings>;
    const questions =
      Array.isArray(data.questions) && data.questions.length === 3
        ? data.questions
        : DEFAULT_QUIZ_SETTINGS.questions;
    return {
      mode: normalizeQuizMode(data.mode),
      weekTitle: data.weekTitle || DEFAULT_QUIZ_SETTINGS.weekTitle,
      sponsorName: data.sponsorName || '',
      sponsorBannerText:
        data.sponsorBannerText || DEFAULT_QUIZ_SETTINGS.sponsorBannerText,
      sponsorBannerUrl: data.sponsorBannerUrl || '',
      sponsorLink: data.sponsorLink || '',
      prizeText: data.prizeText || DEFAULT_QUIZ_SETTINGS.prizeText,
      questions,
      updatedAt: data.updatedAt,
    };
  } catch {
    return DEFAULT_QUIZ_SETTINGS;
  }
}

export async function saveQuizSettings(settings: QuizSettings): Promise<void> {
  const cleanQuestions = settings.questions.slice(0, 3).map((q, idx) => ({
    id: (q.id || `q${idx + 1}`).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 20) || `q${idx + 1}`,
    question: sanitizeText(q.question, 220),
    options: (Array.isArray(q.options) ? q.options : [])
      .slice(0, 4)
      .map((opt) => sanitizeText(opt, 100)),
    correctIndex: Math.min(3, Math.max(0, Math.round(Number(q.correctIndex) || 0))),
  }));
  await setDoc(doc(db, 'quizSettings', 'current'), {
    mode: normalizeQuizMode(settings.mode),
    weekTitle: sanitizeText(settings.weekTitle, 120) || 'Bhilai-Durg Weekly Quiz',
    sponsorName: sanitizeText(settings.sponsorName, 100),
    sponsorBannerText: sanitizeText(settings.sponsorBannerText, 220),
    sponsorBannerUrl: sanitizeSafeHttpUrl(settings.sponsorBannerUrl, 1000),
    sponsorLink: sanitizeSafeHttpUrl(settings.sponsorLink, 300),
    prizeText: sanitizeText(settings.prizeText, 160),
    questions: cleanQuestions,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchQuizEntries(maxItems = 40): Promise<QuizEntry[]> {
  try {
    const q = query(
      collection(db, 'quizEntries'),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<QuizEntry, 'id'>),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function fetchQuizEntryContacts(): Promise<Record<string, QuizEntryContact>> {
  try {
    const snap = await getDocs(query(collection(db, 'quizEntryContacts'), limit(200)));
    const map: Record<string, QuizEntryContact> = {};
    snap.docs.forEach((d) => {
      const data = d.data() as QuizEntryContact;
      map[d.id] = data;
    });
    return map;
  } catch {
    return {};
  }
}

/**
 * Computes a stable ISO week identifier (YYYY-Www) combined with the quiz week title
 * so each participant gets exactly 1 attempt per week (resets automatically next week
 * or when Admin launches a new week title).
 */
export function getQuizWeekKey(weekTitle: string): string {
  const now = new Date();
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const isoWeek = `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  const slug = (weekTitle || 'weekly')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'weekly';
  return `${isoWeek}-${slug}`;
}

export function formatQuizTimeSec(ms?: number, suffix = 'sec'): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '—';
  const clamped = Math.min(QUIZ_MAX_TIME_MS, ms);
  return `${(clamped / 1000).toFixed(2)} ${suffix}`;
}

function normalizeQuizPhoneDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
  return digits.slice(-12);
}

export async function hashQuizAttemptLockId(
  weekKey: string,
  phone: string
): Promise<string> {
  const phoneDigits = normalizeQuizPhoneDigits(phone);
  if (!phoneDigits || phoneDigits.length < 7) return '';
  const raw = `scanbhilai:quizlock:${weekKey}:${phoneDigits}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `qa-${hex}`;
  }
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `qa-${(part(h1) + part(h2)).repeat(4).slice(0, 64)}`;
}

export async function checkQuizAttemptAlreadyUsed(
  weekKey: string,
  phone: string
): Promise<boolean> {
  const lockId = await hashQuizAttemptLockId(weekKey, phone);
  if (!lockId) return false;
  try {
    const snap = await getDoc(doc(db, 'quizAttemptLocks', lockId));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function submitQuizEntry(input: {
  participantName: string;
  phone: string;
  score: number;
  totalQuestions: number;
  completionTimeMs: number;
  weekTitle: string;
  weekKey?: string;
  winnerPhoto?: string;
}): Promise<QuizEntry> {
  const id = `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanName = sanitizeText(input.participantName, 80);
  const cleanPhone = input.phone.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 20);
  const safeTotal = Math.min(10, Math.max(1, Math.round(Number(input.totalQuestions) || 3)));
  const safeScore = Math.min(safeTotal, Math.max(0, Math.round(Number(input.score) || 0)));
  const safeTimeMs = Math.min(
    QUIZ_MAX_TIME_MS,
    Math.max(100, Math.round(Number(input.completionTimeMs) || QUIZ_MAX_TIME_MS))
  );
  const cleanWeek = sanitizeText(input.weekTitle, 120) || 'Bhilai-Durg Weekly Quiz';
  const cleanWeekKey = (input.weekKey || getQuizWeekKey(cleanWeek))
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, 64);
  const cleanPhoto = sanitizeImageValue(input.winnerPhoto, '');

  const lockId = await hashQuizAttemptLockId(cleanWeekKey, cleanPhone);
  if (lockId) {
    const alreadyUsed = await checkQuizAttemptAlreadyUsed(cleanWeekKey, cleanPhone);
    if (alreadyUsed) {
      throw new Error('QUIZ_ALREADY_ATTEMPTED');
    }
  }

  const entryPayload: Record<string, unknown> = {
    id,
    participantName: cleanName,
    score: safeScore,
    totalQuestions: safeTotal,
    completionTimeMs: safeTimeMs,
    weekTitle: cleanWeek,
    weekKey: cleanWeekKey,
    winnerPhotoApproved: false,
    createdAt: serverTimestamp(),
  };
  if (cleanPhoto) {
    entryPayload.winnerPhoto = cleanPhoto;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'quizEntries', id), entryPayload);
    batch.set(doc(db, 'quizEntryContacts', id), {
      entryId: id,
      phone: cleanPhone,
      participantName: cleanName,
      createdAt: serverTimestamp(),
    });
    if (lockId) {
      batch.set(doc(db, 'quizAttemptLocks', lockId), {
        id: lockId,
        weekKey: cleanWeekKey,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    if (lockId) {
      const postCheck = await checkQuizAttemptAlreadyUsed(cleanWeekKey, cleanPhone);
      if (postCheck) {
        throw new Error('QUIZ_ALREADY_ATTEMPTED');
      }
    }
    throw err;
  }

  return {
    id,
    participantName: cleanName,
    score: safeScore,
    totalQuestions: safeTotal,
    completionTimeMs: safeTimeMs,
    weekTitle: cleanWeek,
    weekKey: cleanWeekKey,
    winnerPhoto: cleanPhoto || undefined,
    winnerPhotoApproved: false,
  };
}

export async function attachWinnerPhoto(entryId: string, photoDataUrl: string): Promise<void> {
  // Admin-only update per firestore.rules; participants submit photo during quiz submission
  await updateDoc(doc(db, 'quizEntries', entryId), {
    winnerPhoto: photoDataUrl,
  });
}

export async function toggleQuizWinnerApproval(
  entryId: string,
  approved: boolean
): Promise<void> {
  await updateDoc(doc(db, 'quizEntries', entryId), {
    winnerPhotoApproved: approved,
  });
}

export async function deleteQuizEntry(entryId: string): Promise<void> {
  await deleteDoc(doc(db, 'quizEntries', entryId));
  try {
    await deleteDoc(doc(db, 'quizEntryContacts', entryId));
  } catch {
    // Non-fatal if contact sub-doc already missing
  }
}

export async function submitQuizWaitlistEntry(input: {
  name: string;
  whatsapp: string;
}): Promise<QuizWaitlistEntry> {
  const id = `wait-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanName = sanitizeText(input.name, 80);
  const cleanWhatsapp = input.whatsapp
    .replace(/[^0-9+\-\s()]/g, '')
    .trim()
    .slice(0, 20);
  await setDoc(doc(db, 'quizWaitlist', id), {
    id,
    name: cleanName,
    whatsapp: cleanWhatsapp,
    createdAt: serverTimestamp(),
  });
  return {
    id,
    name: cleanName,
    whatsapp: cleanWhatsapp,
  };
}

export async function fetchQuizWaitlist(maxItems = 200): Promise<QuizWaitlistEntry[]> {
  try {
    const q = query(
      collection(db, 'quizWaitlist'),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<QuizWaitlistEntry, 'id'>),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function deleteQuizWaitlistEntry(id: string): Promise<void> {
  await deleteDoc(doc(db, 'quizWaitlist', id));
}

export async function submitBusinessLead(input: {
  businessId: string;
  businessName: string;
  businessWhatsapp?: string;
  businessOwnerId: string;
  customerName: string;
  customerPhone: string;
  requirement: string;
}): Promise<BusinessLead> {
  const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    id,
    businessId: input.businessId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128),
    businessName: sanitizeText(input.businessName, 120),
    businessWhatsapp: (input.businessWhatsapp || '')
      .replace(/[^0-9+\-\s()]/g, '')
      .trim()
      .slice(0, 20),
    businessOwnerId:
      (input.businessOwnerId || 'system')
        .replace(/[^a-zA-Z0-9_\-]/g, '')
        .slice(0, 128) || 'system',
    customerName: sanitizeText(input.customerName, 100),
    customerPhone: input.customerPhone.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 20),
    requirement: sanitizeText(input.requirement, 1000, { allowNewlines: true }),
    status: 'new' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'leads', id), payload);
  return payload;
}

export async function fetchAllLeads(): Promise<BusinessLead[]> {
  try {
    const q = query(
      collection(db, 'leads'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<BusinessLead, 'id'>),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function fetchOwnerLeads(ownerId: string): Promise<BusinessLead[]> {
  if (!ownerId) return [];
  try {
    const q = query(
      collection(db, 'leads'),
      where('businessOwnerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      ...(d.data() as Omit<BusinessLead, 'id'>),
      id: d.id,
    }));
    return list.sort((a, b) => {
      const ta =
        (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
      const tb =
        (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
      return tb - ta;
    });
  } catch {
    return [];
  }
}

export async function updateLeadStatus(
  leadId: string,
  status: BusinessLead['status']
): Promise<void> {
  await updateDoc(doc(db, 'leads', leadId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLead(leadId: string): Promise<void> {
  await deleteDoc(doc(db, 'leads', leadId));
}
