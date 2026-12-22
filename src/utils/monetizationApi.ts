import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  BusinessLead,
  QuizEntry,
  QuizEntryContact,
  QuizSettings,
} from '../types';

export const DEFAULT_QUIZ_SETTINGS: QuizSettings = {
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
  await setDoc(doc(db, 'quizSettings', 'current'), {
    weekTitle: settings.weekTitle.trim().slice(0, 120),
    sponsorName: settings.sponsorName.trim().slice(0, 100),
    sponsorBannerText: settings.sponsorBannerText.trim().slice(0, 220),
    sponsorBannerUrl: (settings.sponsorBannerUrl || '').trim().slice(0, 1000),
    sponsorLink: (settings.sponsorLink || '').trim().slice(0, 300),
    prizeText: settings.prizeText.trim().slice(0, 160),
    questions: settings.questions.slice(0, 3),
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

export async function submitQuizEntry(input: {
  participantName: string;
  phone: string;
  score: number;
  totalQuestions: number;
  weekTitle: string;
  winnerPhoto?: string;
}): Promise<QuizEntry> {
  const id = `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanName = input.participantName.trim().slice(0, 80);
  const cleanPhone = input.phone.trim().slice(0, 20);
  const cleanPhoto =
    input.winnerPhoto &&
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(input.winnerPhoto) &&
    input.winnerPhoto.length <= 200000
      ? input.winnerPhoto
      : '';

  const entryPayload: Record<string, unknown> = {
    id,
    participantName: cleanName,
    score: input.score,
    totalQuestions: input.totalQuestions,
    weekTitle: input.weekTitle.trim().slice(0, 120),
    winnerPhotoApproved: false,
    createdAt: serverTimestamp(),
  };
  if (cleanPhoto) {
    entryPayload.winnerPhoto = cleanPhoto;
  }

  await setDoc(doc(db, 'quizEntries', id), entryPayload);
  await setDoc(doc(db, 'quizEntryContacts', id), {
    entryId: id,
    phone: cleanPhone,
    participantName: cleanName,
    createdAt: serverTimestamp(),
  });

  return {
    id,
    participantName: cleanName,
    score: input.score,
    totalQuestions: input.totalQuestions,
    weekTitle: input.weekTitle.trim().slice(0, 120),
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
    businessName: input.businessName.trim().slice(0, 120),
    businessWhatsapp: (input.businessWhatsapp || '').trim().slice(0, 20),
    businessOwnerId: (input.businessOwnerId || 'system').slice(0, 128),
    customerName: input.customerName.trim().slice(0, 100),
    customerPhone: input.customerPhone.trim().slice(0, 20),
    requirement: input.requirement.trim().slice(0, 1000),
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
