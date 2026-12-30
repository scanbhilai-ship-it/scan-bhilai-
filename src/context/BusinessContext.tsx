import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from '../firebase';
import {
  sanitizeText,
  sanitizeMapUrl,
  sanitizeYouTubeUrl,
  sanitizeSafeHttpUrl,
  sanitizeImageValue,
} from '../utils/security';
import {
  Business,
  BusinessPlan,
  BillingCycle,
  StoredBillingCycle,
  BILLING_CYCLE_DAYS,
  NetworkSettings,
  PaymentStatus,
  PLAN_CYCLE_PRICES,
  VERIFIED_BADGE_ADDON_PRICE,
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  getCycleFromAmount,
} from '../types';
import { mockBusinesses } from '../data';
import { getPlanCapabilities, isBusinessPubliclyLive } from '../utils/planFeatures';
import {
  FREE_TRIAL_DAYS,
  FREE_TRIAL_LIFETIME_UNLOCK,
  FREE_TRIAL_RENEW_REF,
  addDaysToIso,
  buildFreeTrialCooldownKeys,
  checkFreeTrialCooldown,
  getFreeTrialActiveCooldownBlockMessage,
  getFreeTrialUnlockDate,
  getTodayIsoLocal,
  isCooldownUnlocked,
  recordFreeTrialCooldown,
} from '../utils/freeTrialCooldown';
import {
  DUPLICATE_UTR_MESSAGE_EN,
  checkDuplicateUtr,
  hashUtrDocId,
  isRealUtrRef,
  recordUsedUtr,
} from '../utils/utrProtection';

import {
  MAIN_CATEGORY_IDS,
  LEGACY_CATEGORY_IDS,
  normalizeCategoryId,
} from '../data/categories';

export const VALID_CATEGORIES = MAIN_CATEGORY_IDS;

const ALL_ACCEPTED_CATEGORIES = new Set<string>([
  ...MAIN_CATEGORY_IDS,
  ...LEGACY_CATEGORY_IDS,
]);

export function getDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function getOneYearFromToday(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split('T')[0];
}

export function slugifyBusinessId(name: string, customSlug?: string): string {
  const base = (customSlug || name || 'business')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\-_\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base.slice(0, 80) || 'business';
}

export function sanitizeBusinessInput(
  raw: Partial<Business>,
  fallbackOwnerId: string
): Omit<Business, 'createdAt' | 'updatedAt'> {
  const cleanPhone = (raw.phone || '7047100343')
    .replace(/[^0-9+\-\s()]/g, '')
    .trim()
    .slice(0, 20);
  const validPhone = cleanPhone.length >= 7 ? cleanPhone : '7047100343';

  const cleanWhatsapp = (raw.whatsapp || validPhone)
    .replace(/[^0-9+\-\s()]/g, '')
    .trim()
    .slice(0, 20);
  const validWhatsapp =
    cleanWhatsapp.length >= 7 ? cleanWhatsapp : validPhone;

  const validCategory = ALL_ACCEPTED_CATEGORIES.has(String(raw.category || ''))
    ? normalizeCategoryId(raw.category)
    : 'salon_beauty_fashion';

  const validPlan: BusinessPlan =
    raw.plan === 'vip' ||
    raw.plan === 'premium' ||
    raw.plan === 'starter' ||
    raw.plan === 'free'
      ? raw.plan
      : 'starter';

  const validPaymentStatus: PaymentStatus =
    raw.paymentStatus === 'paid' ||
    raw.paymentStatus === 'expired' ||
    raw.paymentStatus === 'pending'
      ? raw.paymentStatus
      : 'pending';

  const cleanName = sanitizeText(raw.name || 'New Business', 120) || 'New Business';
  const safeName = cleanName.length >= 2 ? cleanName : `${cleanName} Shop`;

  const cleanId = (raw.id || slugifyBusinessId(safeName))
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 128);

  const ratingNum = Number(raw.rating);
  const safeRating = Number.isFinite(ratingNum)
    ? Math.min(5, Math.max(0, ratingNum))
    : 4.8;

  const reviewsNum = Number(raw.reviews);
  const safeReviews = Number.isFinite(reviewsNum)
    ? Math.min(1000000, Math.max(0, Math.round(reviewsNum)))
    : 1;

  const validCycle: StoredBillingCycle =
    validPlan === 'free'
      ? '30d'
      : raw.billingCycle === '6m' || raw.billingCycle === '12m' || raw.billingCycle === '3m'
        ? raw.billingCycle
        : getCycleFromAmount(validPlan, raw.planAmount);

  const computedPlanAmount =
    validPlan === 'free'
      ? 0
      : PLAN_CYCLE_PRICES[validPlan][validCycle as BillingCycle];

  const cleanGallery = Array.isArray(raw.gallery)
    ? raw.gallery
        .filter((u): u is string => typeof u === 'string')
        .map((u) => sanitizeSafeHttpUrl(u, 1000))
        .filter(Boolean)
        .slice(0, 14)
    : [];

  const cleanServices = Array.isArray(raw.services)
    ? raw.services
        .filter((s): s is string => typeof s === 'string')
        .map((s) => sanitizeText(s, 100))
        .filter(Boolean)
        .slice(0, 25)
    : [];

  const defaultCover =
    'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80';

  return {
    id: cleanId || `biz-${Date.now()}`,
    name: safeName,
    category: validCategory,
    subcategory: sanitizeText(raw.subcategory, 100),
    phone: validPhone,
    whatsapp: validWhatsapp,
    location: sanitizeMapUrl(raw.location, 500),
    address: sanitizeText(raw.address || 'Bhilai - Durg, CG', 250) || 'Bhilai - Durg, CG',
    timings:
      sanitizeText(raw.timings || '10:00 AM - 9:00 PM', 100, {
        allowNewlines: true,
      }) || '10:00 AM - 9:00 PM',
    description: sanitizeText(raw.description, 1500, { allowNewlines: true }),
    descriptionHi: sanitizeText(raw.descriptionHi || raw.description, 1500, {
      allowNewlines: true,
    }),
    offerTitle: sanitizeText(raw.offerTitle, 120),
    offerBadge: sanitizeText(raw.offerBadge, 40),
    image: sanitizeImageValue(raw.image, defaultCover),
    rating: safeRating,
    reviews: safeReviews,
    isVerified: Boolean(raw.isVerified),
    isFeatured: Boolean(raw.isFeatured),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    plan: validPlan,
    billingCycle: validCycle,
    planAmount: computedPlanAmount,
    paymentStatus: validPaymentStatus,
    paymentRef: sanitizeText(raw.paymentRef, 120),
    validUntil: sanitizeText(raw.validUntil, 40),
    ownerId:
      (raw.ownerId || fallbackOwnerId || 'system')
        .replace(/[^a-zA-Z0-9_\-]/g, '')
        .slice(0, 128) || 'system',
    gallery: cleanGallery,
    services: cleanServices,
    videoUrl: sanitizeYouTubeUrl(raw.videoUrl, 300),
    instagramUrl: sanitizeSafeHttpUrl(raw.instagramUrl, 300),
    facebookUrl: sanitizeSafeHttpUrl(raw.facebookUrl, 300),
    youtubeUrl: sanitizeYouTubeUrl(raw.youtubeUrl, 300),
    bannerUrl: sanitizeSafeHttpUrl(raw.bannerUrl, 1000),
    isDemo: Boolean(raw.isDemo),
    isSuspended: Boolean(raw.isSuspended),
    trustedOffers: Boolean(raw.trustedOffers),
    verifiedBadgeRequested: Boolean(raw.verifiedBadgeRequested),
    verificationDocNumber: sanitizeText(raw.verificationDocNumber, 80),
    verificationDocImage: sanitizeImageValue(raw.verificationDocImage, ''),
    hidePhone: Boolean(raw.hidePhone),
  };
}

export interface CreateBusinessInput {
  customId?: string;
  name: string;
  category: string;
  subcategory?: string;
  phone: string;
  whatsapp: string;
  location: string;
  address: string;
  timings: string;
  description: string;
  descriptionHi: string;
  offerTitle: string;
  offerBadge: string;
  image: string;
  rating?: number;
  reviews?: number;
  isVerified?: boolean;
  isFeatured?: boolean;
  isActive?: boolean;
  plan?: BusinessPlan;
  billingCycle?: StoredBillingCycle;
  paymentStatus?: PaymentStatus;
  paymentRef?: string;
  validUntil?: string;
  gallery?: string[];
  services?: string[];
  videoUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  bannerUrl?: string;
  isDemo?: boolean;
  isSuspended?: boolean;
  trustedOffers?: boolean;
  verifiedBadgeRequested?: boolean;
  verificationDocNumber?: string;
  verificationDocImage?: string;
  hidePhone?: boolean;
}

interface BusinessContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  businesses: Business[];
  realBusinessCount: number;
  isUsingDemoData: boolean;
  adminBusinesses: Business[];
  myBusinesses: Business[];
  loading: boolean;
  isCloudInitialized: boolean;
  masterSettings: NetworkSettings;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  getBusinessById: (id: string) => Promise<Business | null>;
  createBusiness: (
    input: CreateBusinessInput,
    options?: { asAdmin?: boolean }
  ) => Promise<Business>;
  updateBusiness: (
    id: string,
    updates: Partial<Business>,
    options?: { asAdmin?: boolean }
  ) => Promise<void>;
  requestFreeTrialRenewal: (id: string) => Promise<void>;
  deleteBusiness: (id: string) => Promise<void>;
  clearDemoBusinesses: () => Promise<number>;
  seedStarterBusinesses: () => Promise<void>;
  updateMasterSettings: (settings: Partial<NetworkSettings>) => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(
  undefined
);

export const DEFAULT_MASTER_SETTINGS: NetworkSettings = {
  initialized: false,
  masterTitle: 'Download the Smart QR Master Code',
  masterTitleHi: 'स्मार्ट क्यूआर मास्टर कोड डाउनलोड करें',
  masterSubtitle:
    'This single permanent QR code gives customers access to the entire Bhilai-Durg business network. All paid business additions, edits, and removals reflect automatically without changing this QR.',
  masterSubtitleHi:
    'यह एक परमानेंट मास्टर क्यूआर कोड ग्राहकों को पूरे भिलाई-दुर्ग बिजनेस नेटवर्क से जोड़ता है। किसी भी बिजनेस को जोड़ने, अपडेट करने या हटाने पर यह क्यूआर बदले बिना तुरंत अपडेट हो जाता है।',
  upiId: DEFAULT_UPI_ID,
  upiPayeeName: DEFAULT_UPI_PAYEE_NAME,
  paymentPhone: '7047100343',
  announcement: '',
  announcementHi: '',
  showDemoInPublic: false,
};

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudActiveBusinesses, setCloudActiveBusinesses] = useState<
    Business[]
  >([]);
  const [adminBusinesses, setAdminBusinesses] = useState<Business[]>([]);
  const [myBusinesses, setMyBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [masterSettings, setMasterSettings] = useState<NetworkSettings>(
    DEFAULT_MASTER_SETTINGS
  );

  // Strict admin lock: only verified scanbhilai@gmail.com account
  const isAdmin = isAdminEmail(user);
  const isCloudInitialized = Boolean(masterSettings.initialized);

  const visibleRealBusinesses = cloudActiveBusinesses.filter(
    (b) => !b.isDemo && !b.isSuspended && isBusinessPubliclyLive(b)
  );

  const visibleCloudDemoBusinesses = cloudActiveBusinesses.filter(
    (b) => b.isDemo && !b.isSuspended && isBusinessPubliclyLive(b)
  );

  const realBusinessCount = visibleRealBusinesses.length;

  // Always show ALL active real businesses first + ALL 16 demo profiles (deduplicated)
  // so every visitor, logged-in user, and merchant sees the exact same homepage directory.
  const combinedDemoMap = new Map<string, Business>();
  mockBusinesses.forEach((b) => {
    combinedDemoMap.set(b.id, { ...b, isDemo: true, isVerified: false });
  });
  visibleCloudDemoBusinesses.forEach((b) => {
    combinedDemoMap.set(b.id, { ...b, isDemo: true, isVerified: false });
  });

  const isUsingDemoData = visibleRealBusinesses.length === 0;

  const businesses: Business[] = [
    ...visibleRealBusinesses,
    ...Array.from(combinedDemoMap.values()),
  ];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.emailVerified) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: (currentUser.email || '').slice(0, 200),
              displayName: (currentUser.displayName || 'Business Owner').slice(
                0,
                120
              ),
              role: 'owner',
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-blocking profile sync
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const fetchMasterSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'networkSettings', 'master'));
      if (snap.exists()) {
        setMasterSettings({
          ...DEFAULT_MASTER_SETTINGS,
          ...(snap.data() as Partial<NetworkSettings>),
        });
      } else {
        setMasterSettings(DEFAULT_MASTER_SETTINGS);
      }
    } catch {
      setMasterSettings(DEFAULT_MASTER_SETTINGS);
    }
  }, []);

  useEffect(() => {
    fetchMasterSettings();
  }, [fetchMasterSettings]);

  useEffect(() => {
    const path = 'businesses';
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Business),
          id: d.id,
        }));
        setCloudActiveBusinesses(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        if ((error as { code?: string })?.code === 'unavailable') return;
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAdminBusinesses([]);
      return;
    }
    const path = 'businesses';
    const q = query(collection(db, path), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Business),
          id: d.id,
        }));
        setAdminBusinesses(items);
      },
      (error) => {
        if ((error as { code?: string })?.code === 'unavailable') return;
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, isAdmin]);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      setMyBusinesses([]);
      return;
    }
    const path = 'businesses';
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          ...(d.data() as Business),
          id: d.id,
        }));
        setMyBusinesses(items);
      },
      (error) => {
        if ((error as { code?: string })?.code === 'unavailable') return;
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, user?.uid]);

  const signInWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const getBusinessById = useCallback(
    async (id: string): Promise<Business | null> => {
      if (!id || !/^[a-zA-Z0-9_\-]+$/.test(id)) return null;
      const path = `businesses/${id}`;
      try {
        const snap = await getDoc(doc(db, 'businesses', id));
        if (snap.exists()) {
          return { ...(snap.data() as Business), id: snap.id };
        }
        const found = mockBusinesses.find((b) => b.id === id);
        return found ? { ...found, isDemo: true, isVerified: false } : null;
      } catch (error) {
        const found = mockBusinesses.find((b) => b.id === id);
        if (found) {
          return { ...found, isDemo: true, isVerified: false };
        }
        handleFirestoreError(error, OperationType.GET, path);
      }
    },
    []
  );

  const ensureCloudInitializedFlag = useCallback(async () => {
    if (masterSettings.initialized) return;
    const path = 'networkSettings/master';
    try {
      const payload = {
        initialized: true,
        masterTitle: masterSettings.masterTitle,
        masterTitleHi: masterSettings.masterTitleHi,
        masterSubtitle: masterSettings.masterSubtitle,
        masterSubtitleHi: masterSettings.masterSubtitleHi,
        upiId: masterSettings.upiId || DEFAULT_UPI_ID,
        upiPayeeName: masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME,
        paymentPhone: masterSettings.paymentPhone,
        announcement: (masterSettings.announcement || '').slice(0, 300),
        announcementHi: (masterSettings.announcementHi || '').slice(0, 300),
        showDemoInPublic: Boolean(masterSettings.showDemoInPublic),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'networkSettings', 'master'), payload);
      setMasterSettings({ ...payload, updatedAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [masterSettings]);

  const createBusiness = async (
    input: CreateBusinessInput,
    options?: { asAdmin?: boolean }
  ): Promise<Business> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Please sign in with Google first.');
    }

    const baseSlug = slugifyBusinessId(input.name, input.customId);
    let candidateId = baseSlug;
    try {
      const existingSnap = await getDoc(doc(db, 'businesses', candidateId));
      if (existingSnap.exists()) {
        candidateId = `${baseSlug.slice(0, 60)}-${Date.now().toString(36)}`;
      }
    } catch {
      candidateId = `${baseSlug.slice(0, 60)}-${Date.now().toString(36)}`;
    }

    const adminCreate = Boolean(options?.asAdmin && isAdmin);
    const chosenPlan: BusinessPlan =
      input.plan === 'vip' ||
      input.plan === 'premium' ||
      input.plan === 'starter' ||
      input.plan === 'free'
        ? input.plan
        : 'starter';

    // Strictly enforce ONE 30-day Free Trial ad per Gmail account or mobile number
    if (chosenPlan === 'free' && !adminCreate) {
      const cd = await checkFreeTrialCooldown({
        uid: currentUid,
        email: auth.currentUser?.email,
        phone: input.phone,
        whatsapp: input.whatsapp,
        myBusinesses,
        strictOneAd: true,
      });
      if (cd.blocked && cd.unlockDate) {
        throw new Error(
          getFreeTrialActiveCooldownBlockMessage(
            cd.unlockDate,
            cd.source || 'account',
            'en'
          )
        );
      }
    }

    const chosenCycle: StoredBillingCycle =
      chosenPlan === 'free'
        ? '30d'
        : input.billingCycle === '6m' || input.billingCycle === '12m' || input.billingCycle === '3m'
          ? input.billingCycle
          : '3m';

    const sanitized = sanitizeBusinessInput(
      {
        ...input,
        id: candidateId,
        ownerId: currentUid,
        plan: chosenPlan,
        billingCycle: chosenCycle,
        planAmount:
          chosenPlan === 'free'
            ? 0
            : PLAN_CYCLE_PRICES[chosenPlan][chosenCycle as BillingCycle],
        paymentStatus: adminCreate ? input.paymentStatus || 'paid' : 'pending',
        paymentRef: input.paymentRef || (chosenPlan === 'free' ? 'FREE-TRIAL-30D' : ''),
        validUntil: adminCreate
          ? input.validUntil ||
            (chosenPlan === 'free'
              ? getDaysFromToday(FREE_TRIAL_DAYS)
              : chosenCycle === '12m'
                ? getOneYearFromToday()
                : getDaysFromToday(BILLING_CYCLE_DAYS[chosenCycle as BillingCycle]))
          : '',
        isVerified: adminCreate ? Boolean(input.isVerified ?? true) : false,
        isFeatured: adminCreate ? Boolean(input.isFeatured ?? false) : false,
        isActive: adminCreate ? Boolean(input.isActive ?? true) : false,
      },
      currentUid
    );

    const path = `businesses/${sanitized.id}`;
    const hasRealUtr = isRealUtrRef(sanitized.paymentRef);
    const utrHash = hasRealUtr ? await hashUtrDocId(sanitized.paymentRef) : '';
    if (hasRealUtr && !adminCreate) {
      const utrCheck = await checkDuplicateUtr(sanitized.paymentRef);
      if (utrCheck.duplicate) {
        throw new Error(DUPLICATE_UTR_MESSAGE_EN);
      }
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'businesses', sanitized.id), {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (hasRealUtr && utrHash && !adminCreate) {
        const totalPaid =
          sanitized.planAmount +
          (sanitized.verifiedBadgeRequested ? VERIFIED_BADGE_ADDON_PRICE : 0);
        batch.set(doc(db, 'usedUtrs', utrHash), {
          id: utrHash,
          amount: Math.max(0, Math.min(500000, Math.round(totalPaid))),
          purpose:
            chosenPlan === 'free' && sanitized.verifiedBadgeRequested
              ? 'verified_badge'
              : 'business',
          businessId: sanitized.id,
          createdAt: serverTimestamp(),
        });
      }
      if (chosenPlan === 'free' && !adminCreate) {
        const trialEndDate =
          sanitized.validUntil || addDaysToIso(getTodayIsoLocal(), FREE_TRIAL_DAYS);
        const lockKeys = await buildFreeTrialCooldownKeys({
          uid: currentUid,
          email: auth.currentUser?.email,
          phone: sanitized.phone,
          whatsapp: sanitized.whatsapp,
        });
        for (const lk of lockKeys) {
          batch.set(doc(db, 'freeTrialCooldowns', lk.id), {
            id: lk.id,
            keyType: lk.keyType,
            trialEndDate,
            unlockDate: FREE_TRIAL_LIFETIME_UNLOCK,
            lastBusinessId: sanitized.id.slice(0, 128),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      if (hasRealUtr && adminCreate) {
        const totalPaid =
          sanitized.planAmount +
          (sanitized.verifiedBadgeRequested ? VERIFIED_BADGE_ADDON_PRICE : 0);
        await recordUsedUtr({
          rawUtr: sanitized.paymentRef,
          amount: totalPaid,
          purpose:
            chosenPlan === 'free' && sanitized.verifiedBadgeRequested
              ? 'verified_badge'
              : 'business',
          businessId: sanitized.id,
        });
      }
      if (chosenPlan === 'free' && adminCreate) {
        const trialEndDate =
          sanitized.validUntil || addDaysToIso(getTodayIsoLocal(), FREE_TRIAL_DAYS);
        await recordFreeTrialCooldown({
          uid: currentUid,
          email: '',
          phone: sanitized.phone,
          whatsapp: sanitized.whatsapp,
          businessId: sanitized.id,
          trialEndDate,
          permanent: true,
        });
      }
      if (adminCreate) {
        await ensureCloudInitializedFlag();
      }
      return sanitized;
    } catch (error) {
      if (hasRealUtr && !adminCreate) {
        const postCheck = await checkDuplicateUtr(sanitized.paymentRef);
        if (postCheck.duplicate) {
          throw new Error(DUPLICATE_UTR_MESSAGE_EN);
        }
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateBusiness = async (
    id: string,
    updates: Partial<Business>,
    options?: { asAdmin?: boolean }
  ): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Please sign in with Google first.');
    }
    const path = `businesses/${id}`;
    const adminUpdate = Boolean(options?.asAdmin && isAdmin);

    try {
      const ref = doc(db, 'businesses', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        throw new Error('Business not found in cloud database.');
      }
      const existingData = snap.data() as Business;

      if (adminUpdate) {
        const nextPlan = (updates.plan || existingData.plan || 'starter') as BusinessPlan;
        const nextCycle: StoredBillingCycle =
          nextPlan === 'free'
            ? '30d'
            : updates.billingCycle === '6m' ||
                updates.billingCycle === '12m' ||
                updates.billingCycle === '3m'
              ? updates.billingCycle
              : existingData.billingCycle === '6m' ||
                  existingData.billingCycle === '12m' ||
                  existingData.billingCycle === '3m'
                ? existingData.billingCycle
                : getCycleFromAmount(nextPlan, existingData.planAmount);
        const merged = sanitizeBusinessInput(
          {
            ...existingData,
            ...updates,
            id: existingData.id,
            ownerId: existingData.ownerId,
            plan: nextPlan,
            billingCycle: nextCycle,
            planAmount:
              nextPlan === 'free'
                ? 0
                : PLAN_CYCLE_PRICES[nextPlan][nextCycle as BillingCycle],
          },
          existingData.ownerId
        );
        await updateDoc(ref, {
          ...merged,
          updatedAt: serverTimestamp(),
        });
      } else {
        if (existingData.paymentStatus !== 'paid' || !existingData.isActive) {
          if (updates.paymentRef !== undefined && existingData.paymentStatus === 'pending') {
            const nextRef = updates.paymentRef.trim().slice(0, 120);
            if (isRealUtrRef(nextRef)) {
              const utrCheck = await checkDuplicateUtr(nextRef, id);
              if (utrCheck.duplicate) {
                throw new Error(DUPLICATE_UTR_MESSAGE_EN);
              }
              const utrHash = await hashUtrDocId(nextRef);
              const batch = writeBatch(db);
              batch.update(ref, {
                paymentRef: nextRef,
                updatedAt: serverTimestamp(),
              });
              if (utrHash && existingData.paymentRef !== nextRef) {
                const totalPaid =
                  (existingData.planAmount || 0) +
                  (existingData.verifiedBadgeRequested ? VERIFIED_BADGE_ADDON_PRICE : 0);
                batch.set(doc(db, 'usedUtrs', utrHash), {
                  id: utrHash,
                  amount: Math.max(0, Math.min(500000, Math.round(totalPaid))),
                  purpose: 'upgrade',
                  businessId: id,
                  createdAt: serverTimestamp(),
                });
              }
              await batch.commit();
              return;
            }
            await updateDoc(ref, {
              paymentRef: nextRef,
              updatedAt: serverTimestamp(),
            });
            return;
          }
          throw new Error(
            'Active paid subscription required before editing live QR profile.'
          );
        }

        const merged = sanitizeBusinessInput(
          {
            ...existingData,
            ...updates,
            id: existingData.id,
            ownerId: existingData.ownerId,
          },
          existingData.ownerId
        );
        const ownerCaps = getPlanCapabilities(existingData.plan);
        await updateDoc(ref, {
          name: merged.name,
          category: merged.category,
          subcategory: merged.subcategory || '',
          phone: merged.phone,
          whatsapp: merged.whatsapp,
          location: merged.location,
          address: merged.address,
          timings: merged.timings,
          description: merged.description,
          descriptionHi: merged.descriptionHi,
          offerTitle: merged.offerTitle,
          offerBadge: merged.offerBadge,
          image: merged.image,
          gallery: (merged.gallery || []).slice(0, ownerCaps.maxExtraPhotos),
          services: merged.services || [],
          videoUrl: ownerCaps.video ? merged.videoUrl || '' : existingData.videoUrl || '',
          instagramUrl: ownerCaps.social ? merged.instagramUrl || '' : existingData.instagramUrl || '',
          facebookUrl: ownerCaps.social ? merged.facebookUrl || '' : existingData.facebookUrl || '',
          youtubeUrl: ownerCaps.social ? merged.youtubeUrl || '' : existingData.youtubeUrl || '',
          bannerUrl: ownerCaps.banner ? merged.bannerUrl || '' : existingData.bannerUrl || '',
          hidePhone: Boolean(merged.hidePhone),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const requestFreeTrialRenewal = async (id: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      throw new Error('Please sign in with Google first.');
    }
    const path = `businesses/${id}`;
    try {
      const ref = doc(db, 'businesses', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        throw new Error('Business not found.');
      }
      const existingData = { ...(snap.data() as Business), id: snap.id };
      if (existingData.ownerId !== currentUid) {
        throw new Error('Only the business owner can request a Free Trial renewal.');
      }
      if (existingData.plan !== 'free') {
        throw new Error('Free renewal applies only to the 30-Day Free Trial plan.');
      }
      if (existingData.isSuspended) {
        throw new Error('Suspended listings cannot be renewed.');
      }

      const unlockDate = getFreeTrialUnlockDate(existingData);
      if (unlockDate && !isCooldownUnlocked(unlockDate)) {
        throw new Error(
          getFreeTrialActiveCooldownBlockMessage(unlockDate, 'account', 'en')
        );
      }

      const cd = await checkFreeTrialCooldown({
        uid: currentUid,
        email: auth.currentUser?.email,
        phone: existingData.phone,
        whatsapp: existingData.whatsapp,
        myBusinesses,
        excludeBusinessId: existingData.id,
      });
      if (cd.blocked && cd.unlockDate) {
        throw new Error(
          getFreeTrialActiveCooldownBlockMessage(
            cd.unlockDate,
            cd.source || 'phone',
            'en'
          )
        );
      }

      await updateDoc(ref, {
        paymentStatus: 'pending',
        paymentRef: FREE_TRIAL_RENEW_REF,
        isActive: false,
        updatedAt: serverTimestamp(),
      });

      const nextTrialEnd = addDaysToIso(getTodayIsoLocal(), FREE_TRIAL_DAYS);
      await recordFreeTrialCooldown({
        uid: currentUid,
        email: auth.currentUser?.email,
        phone: existingData.phone,
        whatsapp: existingData.whatsapp,
        businessId: existingData.id,
        trialEndDate: nextTrialEnd,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteBusiness = async (id: string): Promise<void> => {
    const path = `businesses/${id}`;
    try {
      await deleteDoc(doc(db, 'businesses', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const clearDemoBusinesses = async (): Promise<number> => {
    if (!isAdmin) {
      throw new Error('Admin access required to clear demo records.');
    }
    const demoDocs = adminBusinesses.filter((b) => b.isDemo === true);
    if (demoDocs.length === 0) return 0;
    try {
      const batch = writeBatch(db);
      for (const b of demoDocs) {
        batch.delete(doc(db, 'businesses', b.id));
      }
      await batch.commit();
      return demoDocs.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'businesses');
    }
  };

  const seedStarterBusinesses = async (): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid || !isAdmin) {
      throw new Error('Admin access required to seed starter directory.');
    }
    const path = 'businesses';
    try {
      const batch = writeBatch(db);
      for (const biz of mockBusinesses) {
        const clean = sanitizeBusinessInput(
          { ...biz, ownerId: currentUid, isDemo: true, isVerified: false },
          currentUid
        );
        const ref = doc(db, 'businesses', clean.id);
        batch.set(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const settingsRef = doc(db, 'networkSettings', 'master');
      batch.set(settingsRef, {
        initialized: true,
        masterTitle: masterSettings.masterTitle,
        masterTitleHi: masterSettings.masterTitleHi,
        masterSubtitle: masterSettings.masterSubtitle,
        masterSubtitleHi: masterSettings.masterSubtitleHi,
        upiId: masterSettings.upiId || DEFAULT_UPI_ID,
        upiPayeeName: masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME,
        paymentPhone: masterSettings.paymentPhone,
        announcement: (masterSettings.announcement || '').slice(0, 300),
        announcementHi: (masterSettings.announcementHi || '').slice(0, 300),
        showDemoInPublic: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await fetchMasterSettings();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const updateMasterSettings = async (
    settings: Partial<NetworkSettings>
  ): Promise<void> => {
    if (!isAdmin) {
      throw new Error('Admin access required.');
    }
    const path = 'networkSettings/master';
    try {
      const payload = {
        initialized: true,
        masterTitle: sanitizeText(
          settings.masterTitle ?? masterSettings.masterTitle,
          120
        ),
        masterTitleHi: sanitizeText(
          settings.masterTitleHi ?? masterSettings.masterTitleHi,
          120
        ),
        masterSubtitle: sanitizeText(
          settings.masterSubtitle ?? masterSettings.masterSubtitle,
          300
        ),
        masterSubtitleHi: sanitizeText(
          settings.masterSubtitleHi ?? masterSettings.masterSubtitleHi,
          300
        ),
        upiId: sanitizeText(settings.upiId ?? masterSettings.upiId ?? DEFAULT_UPI_ID, 120),
        upiPayeeName: sanitizeText(
          settings.upiPayeeName ?? masterSettings.upiPayeeName ?? DEFAULT_UPI_PAYEE_NAME,
          120
        ),
        paymentPhone: (
          settings.paymentPhone ?? masterSettings.paymentPhone
        )
          .replace(/[^0-9+\-\s()]/g, '')
          .slice(0, 20),
        announcement: sanitizeText(
          settings.announcement ?? masterSettings.announcement ?? '',
          300
        ),
        announcementHi: sanitizeText(
          settings.announcementHi ?? masterSettings.announcementHi ?? '',
          300
        ),
        showDemoInPublic:
          settings.showDemoInPublic ?? Boolean(masterSettings.showDemoInPublic),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'networkSettings', 'master'), payload);
      setMasterSettings({ ...payload, updatedAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  return (
    <BusinessContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        businesses,
        realBusinessCount,
        isUsingDemoData,
        adminBusinesses,
        myBusinesses,
        loading,
        isCloudInitialized,
        masterSettings,
        signInWithGoogle,
        logout,
        getBusinessById,
        createBusiness,
        updateBusiness,
        requestFreeTrialRenewal,
        deleteBusiness,
        clearDemoBusinesses,
        seedStarterBusinesses,
        updateMasterSettings,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusinesses = () => {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error('useBusinesses must be used within a BusinessProvider');
  }
  return ctx;
};
