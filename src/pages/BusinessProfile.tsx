import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses, slugifyBusinessId } from '../context/BusinessContext';
import {
  MAIN_CATEGORIES,
  getSubcategoriesForCategory,
  normalizeCategoryId,
} from '../data/categories';
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { mockBusinesses } from '../data';
import {
  Business,
  BusinessStats,
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
} from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  buildWhatsAppLink,
  getPlanCapabilities,
  getYouTubeEmbedUrl,
  isBusinessExpired,
  parseGalleryTextarea,
  getBusinessDateRange,
  safeExternalUrl,
} from '../utils/planFeatures';
import {
  fetchBusinessStats,
  trackBusinessEvent,
} from '../utils/leadTracker';
import { downloadPromoPoster } from '../utils/promoPoster';
import ReportModal from '../components/ReportModal';
import { blockUgcTarget, unblockUgcEntry, buildBlockId, useBlockedUgc } from '../utils/moderationStorage';
import ShareCopyButtons from '../components/ShareCopyButtons';
import FreeTrialRenewalCard from '../components/FreeTrialRenewalCard';
import BusinessLikesModal from '../components/BusinessLikesModal';
import StartChatButton from '../components/StartChatButton';
import { hasExternalQrEntryState } from '../components/QrBackGuard';
import {
  fetchBusinessLikeCount,
  fetchBusinessLikesForOwner,
  hasUserLikedBusiness,
  toggleBusinessLike,
} from '../utils/likesApi';
import {
  createBusinessEnquiry,
  fetchSavedItems,
  toggleSavedItem,
} from '../utils/platformApi';
import {
  isLocalShopSaved,
  toggleLocalSavedShop,
} from '../utils/customerStorage';
import { submitBusinessLead } from '../utils/monetizationApi';
import { checkRateLimit, recordRateLimit } from '../utils/security';
import {
  getDirectionsHref,
  getDisplayAddress,
  getOsmEmbedUrl,
  isGenericAddress,
  parseCoordsFromMapsUrl,
} from '../utils/locationHelpers';
import {
  Bookmark,
  BookmarkCheck,
  Heart,
  Flag,
  Ban,
  RotateCcw,
  Send,
  Wrench,
  ArrowLeft,
  Phone,
  MessageCircle,
  MapPin,
  Navigation,
  Share2,
  ShieldCheck,
  Star,
  Info,
  Zap,
  QrCode as QrIcon,
  Clock,
  Edit3,
  Check,
  X,
  Copy,
  Layers,
  Lock,
  Eye,
  Image as ImageIcon,
  Video,
  Download,
  ExternalLink,
  AlertTriangle,
  Crown,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

function normalizeLooseSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9\-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function decodeFirestoreRestValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return undefined;
  const v = val as Record<string, unknown>;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    const arr = (v.arrayValue as { values?: unknown[] })?.values;
    return Array.isArray(arr) ? arr.map(decodeFirestoreRestValue) : [];
  }
  if ('mapValue' in v) {
    const fields = (v.mapValue as { fields?: Record<string, unknown> })?.fields;
    if (!fields) return {};
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = decodeFirestoreRestValue(fv);
    }
    return out;
  }
  return undefined;
}

async function fetchBusinessViaRest(docId: string): Promise<Business | null> {
  if (!docId || !/^[a-zA-Z0-9_\-]+$/.test(docId)) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/businesses/${encodeURIComponent(docId)}`;
    const res = await fetch(url, { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      name?: string;
      fields?: Record<string, unknown>;
    };
    if (!json.fields) return null;
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(json.fields)) {
      out[k] = decodeFirestoreRestValue(fv);
    }
    const resolvedId =
      (typeof out.id === 'string' && out.id) ||
      json.name?.split('/').pop() ||
      docId;
    return { ...(out as unknown as Business), id: resolvedId };
  } catch {
    return null;
  }
}

const BusinessProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const {
    businesses,
    loading: contextLoading,
    user,
    isAdmin,
    masterSettings,
    updateBusiness,
    signInWithGoogle,
  } = useBusinesses();

  const rawId = (() => {
    if (id) return id;
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/\/business\/([^/?#]+)/i);
      if (m?.[1]) return m[1];
    }
    return '';
  })();

  const cleanId = (() => {
    if (!rawId) return '';
    try {
      return decodeURIComponent(rawId).trim().replace(/\/+$/, '');
    } catch {
      return rawId.trim().replace(/\/+$/, '');
    }
  })();

  const findFallbackBusiness = (
    targetId: string,
    liveList: Business[]
  ): Business | null => {
    if (!targetId) return null;
    const lower = targetId.toLowerCase();
    const targetSlug = slugifyBusinessId(targetId);
    const loose = normalizeLooseSlug(targetId);

    const matchInList = (list: Business[]): Business | null => {
      const exact =
        list.find((b) => b.id === targetId) ||
        list.find((b) => b.id.toLowerCase() === lower) ||
        list.find((b) => slugifyBusinessId(b.name) === targetSlug) ||
        list.find((b) => normalizeLooseSlug(b.id) === loose) ||
        list.find((b) => normalizeLooseSlug(b.name) === loose) ||
        null;
      if (exact) return exact;
      if (loose.length >= 6) {
        return (
          list.find((b) => {
            const bIdLoose = normalizeLooseSlug(b.id);
            const bNameLoose = normalizeLooseSlug(b.name);
            return (
              (bIdLoose.length >= 6 &&
                (loose.startsWith(bIdLoose) || bIdLoose.startsWith(loose))) ||
              (bNameLoose.length >= 6 &&
                (loose.startsWith(bNameLoose) || bNameLoose.startsWith(loose)))
            );
          }) || null
        );
      }
      return null;
    };

    const fromLive = matchInList(liveList);
    if (fromLive) {
      return fromLive.isDemo
        ? { ...fromLive, isDemo: true, isVerified: false }
        : fromLive;
    }

    const fromDemo = matchInList(mockBusinesses);
    if (fromDemo) {
      return { ...fromDemo, isDemo: true, isVerified: false };
    }

    return null;
  };

  const businessesRef = useRef<Business[]>(businesses);
  businessesRef.current = businesses;
  const contextLoadingRef = useRef<boolean>(contextLoading);
  contextLoadingRef.current = contextLoading;

  const { isBlocked } = useBlockedUgc(user?.uid);
  const [business, setBusiness] = useState<Business | null>(() => {
    return findFallbackBusiness(cleanId, businesses);
  });
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);
  const [cloudCheckDone, setCloudCheckDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [qrLinkCopied, setQrLinkCopied] = useState(false);
  const [stats, setStats] = useState<BusinessStats | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [posterBusy, setPosterBusy] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  // Edit Modal State (for Admin or Owner)
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [editForm, setEditForm] = useState<Partial<Business>>({});
  const [galleryText, setGalleryText] = useState('');

  // Customer Save / Like / Enquiry / Report state
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [unseenLikes, setUnseenLikes] = useState(0);
  const [likeBusy, setLikeBusy] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [enqForm, setEnqForm] = useState({ customerName: '', customerPhone: '', message: '' });
  const [enqSending, setEnqSending] = useState(false);
  const [enqStatus, setEnqStatus] = useState('');
  const [chatNotice, setChatNotice] = useState('');

  // Public VIP / Premium Lead Generation Form (no login required)
  const [leadForm, setLeadForm] = useState({
    customerName: '',
    customerPhone: '',
    requirement: '',
  });
  const [leadSending, setLeadSending] = useState(false);
  const [leadError, setLeadError] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState<{
    name: string;
    phone: string;
    requirement: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let resolvedFromCloud = false;
    let restTried = false;

    if (!cleanId) {
      setBusiness(null);
      setLoading(false);
      setCloudCheckDone(true);
      setNotFoundError(true);
      return;
    }

    setCloudCheckDone(false);

    const applyFallbackOrWait = () => {
      if (cancelled || resolvedFromCloud) return;
      setCloudCheckDone(true);
      const fallback = findFallbackBusiness(cleanId, businessesRef.current);
      if (fallback) {
        setBusiness(fallback);
        setNotFoundError(false);
        setLoading(false);
        return;
      }
      // Wait for BusinessContext active list before declaring Not Found
      if (contextLoadingRef.current) {
        setLoading(true);
        setNotFoundError(false);
        return;
      }
      setBusiness(null);
      setNotFoundError(true);
      setLoading(false);
    };

    const attemptRestFallback = async () => {
      if (restTried || cancelled || resolvedFromCloud) return;
      restTried = true;
      const restDoc = await fetchBusinessViaRest(cleanId);
      if (cancelled || resolvedFromCloud) return;
      if (restDoc) {
        resolvedFromCloud = true;
        setCloudCheckDone(true);
        setBusiness(restDoc);
        setNotFoundError(false);
        setLoading(false);
        return;
      }
      const looseDocId = normalizeLooseSlug(cleanId);
      if (looseDocId && looseDocId !== cleanId) {
        const altRestDoc = await fetchBusinessViaRest(looseDocId);
        if (cancelled || resolvedFromCloud) return;
        if (altRestDoc) {
          resolvedFromCloud = true;
          setCloudCheckDone(true);
          setBusiness(altRestDoc);
          setNotFoundError(false);
          setLoading(false);
          return;
        }
      }
      applyFallbackOrWait();
    };

    // Immediately show any matching live/demo business to avoid blank flicker
    const instantMatch = findFallbackBusiness(cleanId, businessesRef.current);
    if (instantMatch) {
      setBusiness(instantMatch);
      setNotFoundError(false);
      setLoading(false);
    } else {
      setLoading(true);
      setNotFoundError(false);
    }

    if (!/^[a-zA-Z0-9_\-]+$/.test(cleanId)) {
      void attemptRestFallback();
      return () => {
        cancelled = true;
      };
    }

    // Fire a lightweight direct REST GET immediately if we don't have a cached match,
    // so restricted mobile QR-scanner WebViews never get stuck waiting on WebChannel.
    if (!instantMatch) {
      void attemptRestFallback();
    }

    const ref = doc(db, 'businesses', cleanId);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (cancelled) return;
        const fromCache = snap.metadata.fromCache;
        if (snap.exists()) {
          resolvedFromCloud = true;
          setCloudCheckDone(true);
          const data = { ...(snap.data() as Business), id: snap.id };
          setBusiness(data);
          setNotFoundError(false);
          setLoading(false);
        } else if (!fromCache) {
          // Confirmed missing from server — try loose REST & fallback match
          void attemptRestFallback();
        } else {
          // Empty local cache snapshot — verify directly with server before failing
          void getDocFromServer(ref)
            .then((srvSnap) => {
              if (cancelled || resolvedFromCloud) return;
              if (srvSnap.exists()) {
                resolvedFromCloud = true;
                setCloudCheckDone(true);
                setBusiness({ ...(srvSnap.data() as Business), id: srvSnap.id });
                setNotFoundError(false);
                setLoading(false);
              } else {
                void attemptRestFallback();
              }
            })
            .catch(() => {
              void attemptRestFallback();
            });
        }
      },
      () => {
        if (cancelled) return;
        // onSnapshot error (e.g., carrier/WebView issue) — fall back to REST & live context
        void attemptRestFallback();
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [cleanId]);

  // Once live context businesses finish loading, resolve any remaining pending/not-found
  // state by matching exact, case-insensitive, loose slug, or prefix match.
  useEffect(() => {
    if (!cleanId) return;
    if (business && !notFoundError) return;
    const match = findFallbackBusiness(cleanId, businesses);
    if (match) {
      setBusiness(match);
      setNotFoundError(false);
      setLoading(false);
    } else if (!contextLoading && cloudCheckDone && !business) {
      setLoading(false);
      setNotFoundError(true);
    }
  }, [businesses, contextLoading, cloudCheckDone, business, notFoundError, cleanId]);

  const permanentUrl = `${getPublicSiteOrigin()}/business/${encodeURIComponent(
    (business?.id || cleanId).trim()
  )}`;
  const isOwner = Boolean(user && business && business.ownerId === user.uid);
  const isExpired = Boolean(
    business &&
      (business.paymentStatus === 'expired' ||
        isBusinessExpired(business.validUntil))
  );
  const isPaidAndActive = Boolean(
    business &&
      business.paymentStatus === 'paid' &&
      business.isActive &&
      !isExpired
  );
  const canEdit = Boolean(
    business && (isAdmin || (isOwner && isPaidAndActive))
  );
  const caps = getPlanCapabilities(business?.plan);

  useEffect(() => {
    if (!business?.id || business.isDemo || isExpired) return;
    trackBusinessEvent(business.id, 'views');
  }, [business?.id, business?.isDemo, isExpired]);

  useEffect(() => {
    if (!business?.id || (!isAdmin && !isOwner)) {
      setStats(null);
      return;
    }
    let cancelled = false;
    fetchBusinessStats(business.id).then((data) => {
      if (!cancelled) setStats(data);
    });
    return () => {
      cancelled = true;
    };
  }, [business?.id, isAdmin, isOwner]);

  useEffect(() => {
    if (!business?.id) {
      setIsSaved(false);
      return;
    }
    const locallySaved = isLocalShopSaved(business.id, 'business');
    if (!user?.uid) {
      setIsSaved(locallySaved);
      return;
    }
    let cancelled = false;
    fetchSavedItems(user.uid)
      .then((items) => {
        if (!cancelled) {
          setIsSaved(
            locallySaved ||
              items.some((i) => i.itemType === 'business' && i.itemId === business.id)
          );
        }
      })
      .catch(() => {
        if (!cancelled) setIsSaved(locallySaved);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid, business?.id]);

  const handleToggleSave = async () => {
    if (!business) return;
    const payload = {
      itemType: 'business' as const,
      itemId: business.id,
      title: business.name,
      subtitle: business.address || business.category,
      image: business.image,
    };
    if (!user) {
      const savedLocal = toggleLocalSavedShop(payload);
      setIsSaved(savedLocal);
      setSaveMessage(
        savedLocal
          ? language === 'hi'
            ? 'यह दुकान आपके यूज़र पैनल में सेव हो गई।'
            : 'Saved to your User Panel.'
          : language === 'hi'
            ? 'पसंदीदा दुकानों से हटाया गया।'
            : 'Removed from Saved Shops.'
      );
      return;
    }
    const saved = await toggleSavedItem(user.uid, payload);
    if (saved && !isLocalShopSaved(business.id, 'business')) {
      toggleLocalSavedShop(payload);
    } else if (!saved && isLocalShopSaved(business.id, 'business')) {
      toggleLocalSavedShop(payload);
    }
    setIsSaved(saved);
    setSaveMessage(
      saved
        ? language === 'hi'
          ? 'यह दुकान आपके यूज़र पैनल में सेव हो गई।'
          : 'Saved to your User Panel.'
        : language === 'hi'
          ? 'पसंदीदा दुकानों से हटाया गया।'
          : 'Removed from Saved Shops.'
    );
  };

  useEffect(() => {
    if (!business?.id) return;
    let active = true;
    void fetchBusinessLikeCount(business.id).then((c) => {
      if (active) setLikeCount(c);
    });
    if (user?.uid) {
      void hasUserLikedBusiness(business.id, user.uid).then((liked) => {
        if (active) setIsLiked(liked);
      });
      if (isAdmin || business.ownerId === user.uid) {
        void fetchBusinessLikesForOwner(business.id).then((rows) => {
          if (!active) return;
          setLikeCount((prev) => Math.max(prev, rows.length));
          setUnseenLikes(rows.filter((r) => !r.seenByOwner).length);
        });
      } else {
        setUnseenLikes(0);
      }
    } else {
      setIsLiked(false);
      setUnseenLikes(0);
    }
    return () => {
      active = false;
    };
  }, [business?.id, business?.ownerId, user?.uid, isAdmin]);

  const handleToggleLike = async () => {
    if (!business || likeBusy) return;
    if (business.isDemo) {
      setSaveMessage(
        language === 'hi'
          ? 'यह डेमो सैंपल प्रोफाइल है — लाइक और पूछताछ असली रजिस्टर्ड विज्ञापनों पर लाइव सेव होते हैं।'
          : 'This is a demo sample profile — likes and enquiries save live on real registered ads.'
      );
      return;
    }
    if (!user?.uid) {
      setSaveMessage(
        language === 'hi'
          ? 'लाइक करने के लिए कृपया Google से लॉगिन करें।'
          : 'Please sign in with Google to like this ad.'
      );
      try {
        await signInWithGoogle();
      } catch {
        // User cancelled
      }
      return;
    }
    setLikeBusy(true);
    try {
      const res = await toggleBusinessLike({
        businessId: business.id,
        businessOwnerId: business.ownerId || 'system',
      });
      setIsLiked(res.liked);
      setLikeCount(res.count);
      setSaveMessage(
        res.liked
          ? language === 'hi'
            ? 'आपने इस विज्ञापन को लाइक किया!'
            : 'You liked this ad!'
          : language === 'hi'
            ? 'लाइक हटाया गया।'
            : 'Like removed.'
      );
    } catch {
      setSaveMessage(
        language === 'hi'
          ? 'लाइक अपडेट नहीं हो सका। कृपया दोबारा प्रयास करें।'
          : 'Could not update like. Please try again.'
      );
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !business) {
      setEnqStatus(language === 'hi' ? 'इन्क्वायरी भेजने के लिए कृपया लॉगिन करें।' : 'Please sign in with Google first.');
      return;
    }
    if (business.isDemo) {
      setEnqStatus(language === 'hi' ? 'यह डेमो प्रोफाइल है।' : 'Enquiries are disabled on demo preview profiles.');
      return;
    }
    setEnqSending(true);
    setEnqStatus('');
    try {
      await createBusinessEnquiry({
        businessId: business.id,
        businessName: business.name,
        businessOwnerId: business.ownerId,
        customerName: enqForm.customerName || user.displayName || 'Customer',
        customerPhone: enqForm.customerPhone,
        message: enqForm.message,
      });
      setEnqStatus(language === 'hi' ? 'आपकी इन्क्वायरी बिजनेस मालिक को भेज दी गई है!' : 'Your enquiry has been sent to the business owner!');
      setEnqForm({ customerName: '', customerPhone: '', message: '' });
    } catch (err) {
      setEnqStatus(err instanceof Error ? err.message : 'Failed to send enquiry.');
    } finally {
      setEnqSending(false);
    }
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setLeadError('');
    if (leadForm.customerName.trim().length < 2) {
      setLeadError('Please enter your name.');
      return;
    }
    if (leadForm.customerPhone.replace(/\D/g, '').length < 7) {
      setLeadError('Please enter a valid mobile number.');
      return;
    }
    if (leadForm.requirement.trim().length < 3) {
      setLeadError('Please briefly describe your requirement.');
      return;
    }
    if (business.isDemo) {
      setLeadError('Demo profile preview — quote leads save live on real Premium & VIP businesses.');
      return;
    }
    const rl = checkRateLimit('lead_submit', 45_000, 5);
    if (!rl.allowed) {
      setLeadError(
        rl.hourlyExceeded
          ? `Too many quote requests from this device — please wait ${Math.ceil(rl.waitSeconds / 60)} min.`
          : `Please wait ${rl.waitSeconds}s before sending another quote request.`
      );
      return;
    }
    setLeadSending(true);
    try {
      await submitBusinessLead({
        businessId: business.id,
        businessName: business.name,
        businessWhatsapp: business.whatsapp || business.phone,
        businessOwnerId: business.ownerId || 'system',
        customerName: leadForm.customerName,
        customerPhone: leadForm.customerPhone,
        requirement: leadForm.requirement,
      });
      recordRateLimit('lead_submit');
      setLeadSubmitted({
        name: leadForm.customerName.trim(),
        phone: leadForm.customerPhone.trim(),
        requirement: leadForm.requirement.trim(),
      });
      setLeadForm({ customerName: '', customerPhone: '', requirement: '' });
    } catch (err) {
      setLeadError(
        err instanceof Error ? err.message : 'Could not send enquiry. Please try again.'
      );
    } finally {
      setLeadSending(false);
    }
  };

  const openEditModal = () => {
    if (!business) return;
    setEditForm({
      name: business.name,
      category: business.category,
      phone: business.phone,
      whatsapp: business.whatsapp,
      location: business.location,
      address: business.address,
      timings: business.timings,
      description: business.description,
      descriptionHi: business.descriptionHi,
      offerTitle: business.offerTitle,
      offerBadge: business.offerBadge,
      image: business.image,
      videoUrl: business.videoUrl || '',
      instagramUrl: business.instagramUrl || '',
      facebookUrl: business.facebookUrl || '',
      youtubeUrl: business.youtubeUrl || '',
      bannerUrl: business.bannerUrl || '',
      hidePhone: Boolean(business.hidePhone),
    });
    setGalleryText((business.gallery || []).join('\n'));
    setSaveMessage('');
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    setSaveMessage('');
    try {
      const maxGallery = isAdmin ? 14 : caps.maxExtraPhotos;
      await updateBusiness(
        business.id,
        {
          ...editForm,
          gallery: parseGalleryTextarea(galleryText, maxGallery),
        },
        { asAdmin: isAdmin }
      );
      setIsEditing(false);
      setSaveMessage(
        language === 'hi'
          ? 'प्रोफाइल अपडेट हो गया! वही QR कोड अब नया डेटा दिखाएगा।'
          : 'Profile updated live! The same permanent QR code now shows the updated details.'
      );
      setTimeout(() => setSaveMessage(''), 4000);
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Failed to update business.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPoster = async () => {
    if (!business) return;
    const svg = qrWrapperRef.current?.querySelector('svg') as SVGElement | null;
    if (!svg) return;
    setPosterBusy(true);
    try {
      await downloadPromoPoster(business, permanentUrl, svg);
    } finally {
      setPosterBusy(false);
    }
  };

  const shareProfile = async () => {
    if (!business) return;
    trackBusinessEvent(business.id, 'shares');
    const shareData = {
      title: business.name,
      text: t.shareDesc,
      url: permanentUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        copyToClipboard();
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard
      .writeText(permanentUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const copyPermanentQRLink = () => {
    navigator.clipboard
      .writeText(permanentUrl)
      .then(() => {
        setQrLinkCopied(true);
        setTimeout(() => setQrLinkCopied(false), 2000);
      })
      .catch(() => {});
  };

  const downloadQR = () => {
    if (!business) return;
    const svg = document.querySelector('.qr-container svg') as SVGElement;
    if (!svg) return;

    try {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = 1200;
        canvas.height = 1320;
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 140, 100, 920, 920);

          ctx.fillStyle = '#001b3b';
          ctx.font = 'bold 46px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(business.name.toUpperCase(), 600, 1110);

          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 28px Inter, sans-serif';
          ctx.fillText('PERMANENT SMART QR • SCANBHILAI', 600, 1175);

          ctx.fillStyle = '#64748b';
          ctx.font = 'bold 22px Inter, sans-serif';
          ctx.fillText(permanentUrl.slice(0, 64), 600, 1230);

          const pngFile = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.download = `${business.id}-Permanent-QR.png`;
          downloadLink.href = pngFile;
          downloadLink.click();
        }
      };
      img.src =
        'data:image/svg+xml;base64,' +
        btoa(unescape(encodeURIComponent(svgData)));
    } catch (e) {
      console.error(e);
      window.print();
    }
  };

  if (loading && !business) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 flex items-center justify-center p-8 bg-slate-50">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">
              {language === 'hi' ? 'प्रोफाइल लोड हो रहा है...' : 'Loading Live QR Profile...'}
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (notFoundError || !business) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 flex items-center justify-center p-8 bg-slate-50">
          <div className="max-w-md w-full bg-white rounded-3xl p-10 shadow-xl border border-slate-100 text-center">
            <h2 className="text-2xl font-black text-brand-navy mb-2">
              {t.businessNotFound}
            </h2>
            <p className="text-sm text-slate-500 mb-3">
              {language === 'hi'
                ? 'यह बिजनेस प्रोफाइल अभी उपलब्ध नहीं है, पेमेंट पेंडिंग है, या रिन्यूअल की जरूरत है। एक्टिवेशन के लिए +91 7047100343 पर संपर्क करें।'
                : 'This business profile is inactive, pending payment verification, or expired. Contact +91 7047100343 to activate.'}
            </p>
            {cleanId && (
              <p className="text-[11px] font-mono text-slate-400 mb-5 break-all">
                ID: {cleanId}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('/directory')}
                className="px-6 py-3 bg-brand-green text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg"
              >
                {language === 'hi' ? 'सभी बिजनेस देखें' : 'Browse Directory'}
              </button>
              <button
                onClick={() => navigate('/categories')}
                className="px-6 py-3 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest shadow"
              >
                {language === 'hi' ? 'कैटेगरी देखें' : 'Categories'}
              </button>
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-slate-100 text-brand-navy rounded-xl font-black text-xs uppercase tracking-widest"
              >
                {language === 'hi' ? 'होम पेज' : 'Home'}
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isExpired && !isAdmin) {
    const renewMsg = `नमस्ते ScanBhilai टीम! 🙏\nमेरा Smart QR प्रोफाइल "${business.name}" (ID: ${business.id}) समाप्त हो गया है। कृपया इसे रिन्यू करने में मदद करें।`;
    const renewHref = buildWhatsAppLink(
      masterSettings.paymentPhone || '7047100343',
      renewMsg
    );
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 flex items-center justify-center p-6 bg-slate-50">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 md:p-10 shadow-xl border border-amber-200 text-center space-y-5">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <div>
              <span className="inline-block bg-rose-50 text-rose-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-2 border border-rose-100">
                {language === 'hi' ? 'प्लान समाप्त' : 'Plan Expired'}
              </span>
              <h2 className="text-2xl font-black text-brand-navy uppercase">
                {business.name}
              </h2>
              {business.validUntil && (
                <p className="text-xs font-bold text-slate-400 mt-1">
                  {language === 'hi'
                    ? `वैलिडिटी समाप्त: ${business.validUntil}`
                    : `Expired on: ${business.validUntil}`}
                </p>
              )}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {language === 'hi'
                ? 'इस बिजनेस का सब्सक्रिप्शन समाप्त हो गया है। आपका परमानेंट QR लिंक यही रहेगा — रिन्यू करते ही यह दोबारा लाइव हो जाएगा।'
                : 'This subscription has expired. The permanent QR link remains reserved and goes live again as soon as it is renewed.'}
            </p>
            {isOwner && business.plan === 'free' && (
              <div className="text-left">
                <FreeTrialRenewalCard business={business} compact />
              </div>
            )}
            <div className="bg-slate-50 rounded-2xl p-4 text-xs font-bold text-slate-700 border border-slate-100">
              <p>
                Payee Name:{' '}
                <span className="text-brand-navy">
                  {masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME}
                </span>
              </p>
              <p className="mt-1">
                UPI ID:{' '}
                <span className="text-brand-navy">
                  {masterSettings.upiId || DEFAULT_UPI_ID}
                </span>
              </p>
              <p className="mt-1">
                {language === 'hi' ? 'सहायता नंबर:' : 'Support:'} +91{' '}
                {masterSettings.paymentPhone || '7047100343'}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <a
                href={renewHref}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
              >
                <MessageCircle className="h-4 w-4" />
                {language === 'hi' ? 'WhatsApp से रिन्यू करें' : 'Renew on WhatsApp'}
              </a>
              <div className="flex gap-2.5">
                <Link
                  to="/pricing"
                  className="flex-1 py-3 bg-brand-navy text-white rounded-xl font-black text-[10px] uppercase tracking-widest"
                >
                  {language === 'hi' ? 'प्लान देखें' : 'View Plans'}
                </Link>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 py-3 bg-slate-100 text-brand-navy rounded-xl font-black text-[10px] uppercase tracking-widest"
                >
                  {language === 'hi' ? 'होम पेज' : 'Home'}
                </button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const displayAddress = getDisplayAddress(business);
  const hasDetailedAddress = !isGenericAddress(displayAddress);
  const mapsHref = getDirectionsHref(business);
  const mapCoords = parseCoordsFromMapsUrl(business.location || '');
  const mapEmbedUrl = mapCoords ? getOsmEmbedUrl(mapCoords.lat, mapCoords.lng) : null;

  const copyFullAddress = () => {
    if (!displayAddress) return;
    navigator.clipboard?.writeText(`${business.name}\n${displayAddress}`).catch(() => {});
    setAddressCopied(true);
    window.setTimeout(() => setAddressCopied(false), 2500);
  };

  const galleryPhotos = [
    business.image,
    ...(business.gallery || []).filter((u) => u && u !== business.image),
  ].slice(0, isAdmin ? 15 : caps.totalPhotos);

  const youtubeEmbed = caps.video ? getYouTubeEmbedUrl(business.videoUrl) : null;
  const igUrl = caps.social ? safeExternalUrl(business.instagramUrl) : null;
  const fbUrl = caps.social ? safeExternalUrl(business.facebookUrl) : null;
  const ytUrl = caps.social ? safeExternalUrl(business.youtubeUrl) : null;
  const hasSocialLinks = Boolean(igUrl || fbUrl || ytUrl);
  const canDownloadPoster = Boolean(
    isAdmin || (isOwner && (business.plan === 'premium' || business.plan === 'vip'))
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden pb-24 lg:pb-0"
    >
      <main className="flex-1 bg-[#f8fafc] w-full max-w-full overflow-x-hidden">
        {/* Top Action Strip (kept completely off the ad image) */}
        <div className="bg-brand-navy border-b border-white/10 w-full">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const state = window.history.state as { idx?: number } | null;
                if (hasExternalQrEntryState()) {
                  navigate(-1);
                } else if (typeof state?.idx === 'number' && state.idx > 0) {
                  navigate(-1);
                } else {
                  navigate('/', { replace: true });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/15 hover:bg-white/25 text-white rounded-full text-xs font-black uppercase tracking-wider border border-white/20 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4 text-white" />
              <span>{language === 'hi' ? 'वापस' : 'Back'}</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              {canEdit && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="px-3 py-2 bg-brand-gold text-brand-navy rounded-full font-black text-[10px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 shadow hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{language === 'hi' ? 'एडिट करें' : 'Edit'}</span>
                </button>
              )}
              <Link
                to="/"
                className="px-3 py-2 bg-white/15 hover:bg-white/25 text-white rounded-full font-black text-[10px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 border border-white/20 transition-colors whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{language === 'hi' ? 'मास्टर QR' : 'Master QR'}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Full Uncropped Advertisement Image (zero overlays, zero cropping) */}
        <div className="w-full bg-slate-950 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setLightboxImage(business.image)}
            aria-label={language === 'hi' ? 'विज्ञापन बड़ा करके देखें' : 'View full advertisement image'}
            className="w-full max-w-7xl mx-auto flex items-center justify-center bg-slate-950 cursor-zoom-in"
          >
            <img
              src={business.image}
              alt={business.name}
              className="w-full h-auto max-h-[75vh] object-contain block mx-auto"
              referrerPolicy="no-referrer"
            />
          </button>
        </div>

        {/* Clean Info Strip Below the Ad Image */}
        <div className="w-full bg-brand-navy text-white border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="pamphlet-green text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow">
                {t.categories[normalizeCategoryId(business.category) as keyof typeof t.categories] ||
                  business.category}
                {business.subcategory ? ` · ${business.subcategory}` : ''}
              </span>
              {business.isDemo ? (
                <span className="bg-amber-500 text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow">
                  {language === 'hi' ? 'DEMO – सैंपल प्रोफाइल' : 'DEMO – SAMPLE PROFILE'}
                </span>
              ) : (
                business.isVerified && (
                  <span className="bg-white/15 text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full flex items-center gap-1.5 border border-white/20 shadow">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-green" />{' '}
                    {t.verified}
                  </span>
                )
              )}
              {!business.isActive && (
                <span className="bg-amber-500 text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow">
                  {language === 'hi' ? 'पेंडिंग / छुपा हुआ' : 'Pending / Hidden'}
                </span>
              )}
              {business.plan === 'free' && (
                <span className="bg-sky-600 text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full flex items-center gap-1.5 shadow ring-1 ring-white/30 uppercase tracking-widest italic">
                  {language === 'hi' ? 'फ्री ट्रायल' : 'Free Trial'}
                </span>
              )}
              {business.plan === 'vip' && (
                <span className="vip-plan text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full flex items-center gap-1.5 shadow ring-1 ring-white/30 uppercase tracking-widest italic">
                  VIP Member
                </span>
              )}
              {business.plan === 'premium' && (
                <span className="premium-plan text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-full flex items-center gap-1.5 shadow ring-1 ring-white/30 uppercase tracking-widest italic">
                  Premium Member
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight uppercase leading-tight break-words whitespace-normal">
              {business.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2.5 text-sm">
              <div className="flex items-center gap-1.5 text-brand-gold">
                <Star className="h-4 w-4 sm:h-5 sm:w-5 fill-brand-gold flex-shrink-0" />
                <span className="font-black text-sm sm:text-base">{business.rating}</span>
                <span className="text-white/70 text-xs font-bold italic">
                  ({business.reviews} {t.reviewsLabel})
                </span>
              </div>
              {displayAddress && (
                <div className="flex items-start gap-1.5 text-white/95 font-bold text-xs min-w-0 max-w-full">
                  <MapPin className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="break-words whitespace-normal min-w-0">{displayAddress}</span>
                </div>
              )}
              {business.timings && (
                <div className="flex items-start gap-1.5 text-white/85 font-bold text-xs min-w-0 max-w-full">
                  <Clock className="h-4 w-4 text-brand-gold flex-shrink-0 mt-0.5" />
                  <span className="break-words whitespace-pre-line min-w-0">{business.timings}</span>
                </div>
              )}
              {(!business.isDemo || isOwner || isAdmin) && (() => {
                const dr = getBusinessDateRange(business, language);
                if (!dr.rangeText) return null;
                return (
                  <div className="flex items-center gap-1.5 bg-white/10 border border-white/20 px-2.5 py-1 rounded-full text-emerald-200 font-bold text-[11px] min-w-0 max-w-full">
                    <Calendar className="h-3.5 w-3.5 text-emerald-300 flex-shrink-0" />
                    <span className="break-words whitespace-normal min-w-0">
                      {language === 'hi' ? 'विज्ञापन अवधि: ' : 'Ad Validity: '}
                      {dr.rangeText}
                      {!dr.isExpired && dr.daysLeft !== null && (
                        <span className="text-amber-300 font-black ml-1.5">
                          ({language === 'hi' ? `${dr.daysLeft} दिन शेष` : `${dr.daysLeft}d left`})
                        </span>
                      )}
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {business.isDemo && (
          <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
            <div className="bg-amber-50 border border-amber-300 text-amber-900 px-5 py-3.5 rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-2.5 shadow-sm">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <span>
                <strong>
                  {language === 'hi' ? 'DEMO – सैंपल प्रोफाइल: ' : 'DEMO – SAMPLE PROFILE: '}
                </strong>
                {language === 'hi'
                  ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                  : 'This is a sample profile, not a real registered business.'}
              </span>
            </div>
          </div>
        )}

        {isExpired && isAdmin && (
          <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
            <div className="bg-amber-50 border border-amber-300 text-amber-900 px-5 py-3.5 rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <span>
                {language === 'hi'
                  ? `एडमिन व्यू: यह प्रोफाइल एक्सपायर है (${business.validUntil || 'Expired'}) और पब्लिक को नहीं दिख रहा है।`
                  : `Admin View: This profile is expired (${business.validUntil || 'Expired'}) and hidden from public visitors.`}
              </span>
            </div>
          </div>
        )}

        {saveMessage && (
          <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl font-bold text-sm flex items-center gap-2 shadow-sm">
              <Check className="h-5 w-5 text-brand-green flex-shrink-0" />
              <span>{saveMessage}</span>
            </div>
          </div>
        )}

        {(isAdmin || isOwner) && stats && (
          <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-brand-navy flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-brand-green" />
                  {language === 'hi' ? 'लाइव कस्टमर क्लिक रिपोर्ट' : 'Live Customer Lead Report'}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {language === 'hi' ? 'सिर्फ मालिक और एडमिन के लिए' : 'Owner & Admin Only'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2 sm:gap-3 text-center">
                {[
                  { label: language === 'hi' ? 'व्यूज' : 'Views', val: stats.views, cls: 'bg-sky-50 text-sky-700' },
                  { label: language === 'hi' ? 'कॉल्स' : 'Calls', val: stats.calls, cls: 'bg-emerald-50 text-emerald-700' },
                  { label: 'WhatsApp', val: stats.whatsapp, cls: 'bg-green-50 text-green-700' },
                  { label: language === 'hi' ? 'मैप' : 'Maps', val: stats.maps, cls: 'bg-indigo-50 text-indigo-700' },
                  { label: language === 'hi' ? 'शेयर' : 'Shares', val: stats.shares, cls: 'bg-amber-50 text-amber-700' },
                ].map((item) => (
                  <div key={item.label} className={`${item.cls} rounded-2xl py-2.5 px-1`}>
                    <p className="text-lg sm:text-xl font-black leading-none">{item.val}</p>
                    <p className="text-[9px] font-black uppercase tracking-wider mt-1 opacity-80">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-10 grid gap-6 sm:gap-10 lg:grid-cols-3 overflow-hidden">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6 sm:space-y-8 min-w-0 w-full max-w-full">
            <section className="bg-white w-full max-w-full rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-xl border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-[100px] -mr-16 -mt-16 -z-0" />
              <div className="relative z-10 w-full max-w-full min-w-0">
                <h3 className="text-lg sm:text-xl font-black text-brand-navy flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-5 uppercase tracking-tighter italic break-words whitespace-normal">
                  <Info className="h-5 w-5 sm:h-6 sm:w-6 text-brand-green flex-shrink-0" /> {t.description}
                </h3>
                <p className="text-slate-600 text-sm sm:text-base md:text-lg leading-relaxed font-medium break-words whitespace-normal max-w-full">
                  {language === 'hi'
                    ? business.descriptionHi || business.description
                    : business.description}
                </p>
                <div className="mt-6 pt-6 border-t border-slate-100 grid sm:grid-cols-2 gap-3 sm:gap-4 text-xs font-bold text-slate-600 w-full max-w-full">
                  <div className="flex items-start gap-2.5 sm:gap-3 bg-slate-50 p-3.5 rounded-2xl min-w-0 w-full max-w-full overflow-hidden">
                    <MapPin className="h-4 w-4 text-brand-green flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700 mb-0.5">
                        {language === 'hi' ? 'पूरा पता / लैंडमार्क' : 'Full Address / Landmark'}
                      </p>
                      <span className="block text-slate-800 font-bold break-words whitespace-normal leading-snug">
                        {displayAddress}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 sm:gap-3 bg-slate-50 p-3.5 rounded-2xl min-w-0 w-full max-w-full overflow-hidden">
                    <Clock className="h-4 w-4 text-brand-navy flex-shrink-0 mt-0.5" />
                    <span className="break-words whitespace-pre-line min-w-0 flex-1">{business.timings || '10:00 AM - 9:00 PM'}</span>
                  </div>
                </div>

                {Array.isArray(business.services) && business.services.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-slate-100 w-full max-w-full overflow-hidden">
                    <h4 className="text-xs font-black uppercase tracking-wider text-brand-navy flex items-center gap-1.5 mb-3">
                      <Wrench className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
                      {language === 'hi' ? 'उपलब्ध सेवाएं / प्रोडक्ट्स' : 'Services Offered'}
                    </h4>
                    <div className="flex flex-wrap gap-2 w-full max-w-full">
                      {business.services.map((srv, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 text-xs font-bold break-words whitespace-normal max-w-full"
                        >
                          {srv}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={likeBusy}
                    onClick={() => void handleToggleLike()}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all active:scale-95 disabled:opacity-60 ${
                      isLiked
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                        : 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-white' : ''}`} />
                    {language === 'hi' ? 'लाइक' : 'Like'} ({likeCount})
                  </button>
                  {(isOwner || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => setShowLikesModal(true)}
                      className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all active:scale-95 ${
                        unseenLikes > 0
                          ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white border-rose-500 shadow-md ring-2 ring-amber-300'
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${unseenLikes > 0 ? 'fill-amber-300 text-amber-300' : 'fill-rose-500'}`} />
                      {language === 'hi'
                        ? unseenLikes > 0
                          ? `${unseenLikes} नए लाइक देखें`
                          : `किसने लाइक किया (${likeCount})`
                        : unseenLikes > 0
                          ? `${unseenLikes} New Likes`
                          : `Who Liked (${likeCount})`}
                      {unseenLikes > 0 && (
                        <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping absolute -top-1 -right-1" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border ${
                      isSaved
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-brand-navy border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                    {isSaved
                      ? language === 'hi'
                        ? 'सेव है'
                        : 'Saved'
                      : language === 'hi'
                        ? 'सेव करें'
                        : 'Save'}
                  </button>
                  <StartChatButton
                    listingType="business"
                    listingId={business.id}
                    listingTitle={business.name}
                    listingImage={business.image}
                    sellerId={business.ownerId}
                    sellerName={business.name}
                    isDemo={business.isDemo}
                    label={language === 'hi' ? 'चैट करें' : 'Chat Now'}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-brand-green text-white hover:bg-emerald-600 shadow-sm disabled:opacity-60"
                    onError={(msg) => {
                      setChatNotice(msg);
                      window.setTimeout(() => setChatNotice(''), 4000);
                    }}
                  />
                  {!business.isDemo && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEnqStatus('');
                          setShowEnquiry(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-brand-navy text-white hover:bg-brand-navy/90"
                      >
                        <Send className="h-3.5 w-3.5 text-emerald-400" />
                        {language === 'hi' ? 'इन्क्वायरी भेजें' : 'Send Enquiry'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReport(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        {language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                      </button>
                      {isBlocked('business', business.id, business.ownerId) ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await unblockUgcEntry(
                              buildBlockId('business', business.id, business.ownerId)
                            );
                            setChatNotice(
                              language === 'hi'
                                ? 'इस बिजनेस / यूज़र को अनब्लॉक कर दिया गया है।'
                                : 'Unblocked. This listing is visible in your feed again.'
                            );
                            window.setTimeout(() => setChatNotice(''), 3500);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {language === 'hi' ? 'अनब्लॉक करें' : 'Unblock'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await blockUgcTarget({
                              targetType: 'business',
                              targetId: business.id,
                              sellerId: business.ownerId,
                              title: business.name,
                            });
                            setChatNotice(
                              language === 'hi'
                                ? 'इस बिजनेस / यूज़र को ब्लॉक कर दिया गया है। अब यह आपकी लिस्ट में नहीं दिखेगा।'
                                : 'Blocked. Listings and chats from this seller are now hidden from your feed.'
                            );
                            window.setTimeout(() => setChatNotice(''), 4000);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                        </button>
                      )}
                    </>
                  )}
                </div>
                {chatNotice && (
                  <p className="mt-3 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    {chatNotice}
                  </p>
                )}
              </div>
            </section>

            {/* Dedicated Full Address & Visit Directions Card */}
            <section className="bg-white w-full max-w-full rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 shadow-xl border-2 border-emerald-200 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-lg sm:text-xl font-black text-brand-navy flex items-center gap-2.5 uppercase tracking-tight italic">
                  <span className="w-9 h-9 rounded-xl bg-emerald-50 text-brand-green flex items-center justify-center flex-shrink-0 border border-emerald-200">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span>
                    {language === 'hi'
                      ? 'पूरा पता और पहुँचने का रास्ता'
                      : 'Full Address & Visit Us'}
                  </span>
                </h3>
                {canEdit && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase tracking-wider hover:bg-amber-200 transition-colors"
                  >
                    <Edit3 className="h-3 w-3" />
                    {language === 'hi' ? 'पता अपडेट करें' : 'Edit Address'}
                  </button>
                )}
              </div>

              {!hasDetailedAddress && canEdit && (
                <div className="mb-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-2xl p-3.5 text-xs font-bold flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug break-words">
                      {language === 'hi'
                        ? 'पूरा सड़क पता अभी खाली या अधूरा है। कृपया ऊपर "पता अपडेट करें" दबाकर दुकान/बिल्डिंग, सड़क, लैंडमार्क और पिनकोड जोड़ें ताकि ग्राहक आसानी से पहुँच सकें।'
                        : 'Full street address is missing or incomplete. Click "Edit Address" to add building/plot number, street, nearby landmark & pincode so customers can visit easily.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700 mb-1">
                    {language === 'hi' ? 'स्टेट / सड़क का पूरा पता व लैंडमार्क' : 'Complete Street Address / Landmark'}
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-brand-navy leading-relaxed break-words whitespace-normal">
                    {displayAddress}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-emerald-200/70 text-xs font-bold text-slate-700">
                  <div className="flex items-start gap-2 min-w-0">
                    <Clock className="h-4 w-4 text-brand-green flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase tracking-wider text-slate-500">
                        {language === 'hi' ? 'खुलने का समय' : 'Visiting Hours'}
                      </span>
                      <span className="break-words whitespace-pre-line">
                        {business.timings || '10:00 AM - 9:00 PM'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 min-w-0">
                    {business.hidePhone ? (
                      <Lock className="h-4 w-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Phone className="h-4 w-4 text-brand-navy flex-shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <span className="block text-[9px] font-black uppercase tracking-wider text-slate-500">
                        {business.hidePhone
                          ? language === 'hi'
                            ? 'संपर्क (नंबर सुरक्षित)'
                            : 'Contact (Phone Private)'
                          : language === 'hi'
                            ? 'कॉल / हेल्पलाइन'
                            : 'Phone / Helpline'}
                      </span>
                      {business.hidePhone ? (
                        <span className="text-emerald-800 font-black text-xs">
                          {language === 'hi'
                            ? 'इन-ऐप चैट द्वारा संपर्क करें'
                            : 'Hidden for privacy — Use Chat'}
                        </span>
                      ) : (
                        <a
                          href={`tel:${business.phone}`}
                          onClick={() => trackBusinessEvent(business.id, 'calls')}
                          className="text-brand-navy hover:text-brand-green font-black break-words"
                        >
                          {business.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackBusinessEvent(business.id, 'maps')}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-green hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
                  >
                    <Navigation className="h-4 w-4 flex-shrink-0" />
                    <span>
                      {language === 'hi' ? 'Google Maps में रास्ता देखें' : 'Get Directions'}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={copyFullAddress}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-slate-50 text-brand-navy border border-slate-300 text-xs font-black uppercase tracking-wider transition-all"
                  >
                    {addressCopied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        <span>{language === 'hi' ? 'पता कॉपी हो गया!' : 'Address Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-brand-green flex-shrink-0" />
                        <span>{language === 'hi' ? 'पूरा पता कॉपी करें' : 'Copy Address'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {mapEmbedUrl && (
                <div className="mt-4 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <iframe
                    src={mapEmbedUrl}
                    title={`${business.name} map preview`}
                    className="w-full h-52 sm:h-60 border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </section>

            {showEnquiry && (
              <div className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl relative overflow-hidden break-words">
                  <button
                    onClick={() => setShowEnquiry(false)}
                    className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <h3 className="text-lg font-black text-brand-navy uppercase mb-1">
                    {language === 'hi' ? 'इन्क्वायरी भेजें' : 'Send Enquiry'}
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">{business.name}</p>
                  <form onSubmit={handleSendEnquiry} className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder={language === 'hi' ? 'आपका नाम' : 'Your Name'}
                      value={enqForm.customerName}
                      onChange={(e) => setEnqForm({ ...enqForm, customerName: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      placeholder={language === 'hi' ? 'मोबाइल नंबर' : 'Mobile Number'}
                      value={enqForm.customerPhone}
                      onChange={(e) => setEnqForm({ ...enqForm, customerPhone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder={language === 'hi' ? 'आपकी आवश्यकता लिखें...' : 'What do you need?'}
                      value={enqForm.message}
                      onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    {enqStatus && (
                      <p className="text-xs font-bold text-emerald-700">{enqStatus}</p>
                    )}
                    <button
                      type="submit"
                      disabled={enqSending}
                      className="w-full rounded-xl bg-brand-green text-white py-3 text-xs font-black uppercase tracking-widest disabled:opacity-60"
                    >
                      {enqSending
                        ? language === 'hi'
                          ? 'भेजा जा रहा है...'
                          : 'Sending...'
                        : language === 'hi'
                          ? 'मैसेज भेजें'
                          : 'Send Enquiry'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            <ReportModal
              isOpen={showReport}
              onClose={() => setShowReport(false)}
              targetType="business"
              targetId={business.id}
              sellerId={business.ownerId}
              targetTitle={business.name}
            />

            {(Boolean((business.offerTitle || '').trim()) ||
              Boolean((business.offerBadge || '').trim())) && (
              <section className="w-full max-w-full bg-brand-green rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 text-white shadow-2xl shadow-emerald-200 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
                <div className="relative z-10 w-full max-w-full min-w-0">
                  <h3 className="text-lg sm:text-xl font-black flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-5 uppercase tracking-tighter italic break-words whitespace-normal">
                    <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-brand-gold flex-shrink-0" />{' '}
                    {t.specialOffers}
                  </h3>
                  <div className="space-y-4 w-full max-w-full">
                    <div className="w-full max-w-full overflow-hidden bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 group">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-black text-brand-navy text-base sm:text-lg md:text-xl uppercase tracking-tighter leading-snug mb-1.5 sm:mb-2 break-words whitespace-normal">
                          {business.offerTitle || business.offerBadge}
                        </h4>
                        <p className="text-xs md:text-sm text-slate-400 font-bold break-words whitespace-normal">
                          {t.showProfileOffer}
                        </p>
                      </div>
                      {business.offerBadge && (
                        <div className="starter-plan text-white px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl text-base sm:text-lg md:text-xl font-black shadow-lg break-words whitespace-normal w-fit max-w-full flex-shrink-0">
                          {business.offerBadge}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Contact Actions (Plan-wise Locks + Chat-Only Privacy Mode) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {business.hidePhone ? (
                <StartChatButton
                  listingType="business"
                  listingId={business.id}
                  listingTitle={business.name}
                  listingImage={business.image}
                  sellerId={business.ownerId}
                  sellerName={business.name}
                  isDemo={business.isDemo}
                  label={language === 'hi' ? 'ऑनलाइन चैट' : 'Chat Now'}
                  iconClassName="h-7 w-7 text-white"
                  className="col-span-2 flex flex-col items-center justify-center p-6 bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500 rounded-[2rem] shadow-xl hover:-translate-y-1 transition-all group gap-2 font-black text-xs uppercase tracking-widest disabled:opacity-60"
                  onError={(msg) => {
                    setChatNotice(msg);
                    window.setTimeout(() => setChatNotice(''), 4000);
                  }}
                />
              ) : (
                <>
                  <a
                    href={`tel:${business.phone}`}
                    onClick={() => trackBusinessEvent(business.id, 'calls')}
                    className="flex flex-col items-center justify-center p-6 bg-white border border-slate-100 rounded-[2rem] shadow-xl hover:-translate-y-2 hover:shadow-2xl transition-all group"
                  >
                    <div className="h-14 w-14 pamphlet-green text-white rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform">
                      <Phone className="h-7 w-7" />
                    </div>
                    <span className="text-xs font-black text-brand-navy uppercase tracking-widest">
                      {t.call}
                    </span>
                  </a>

                  {caps.whatsapp ? (
                    <a
                      href={`https://wa.me/91${business.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => trackBusinessEvent(business.id, 'whatsapp')}
                      className="flex flex-col items-center justify-center p-6 bg-white border border-slate-100 rounded-[2rem] shadow-xl hover:-translate-y-2 hover:shadow-2xl transition-all group"
                    >
                      <div className="h-14 w-14 bg-green-500 text-white rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform">
                        <MessageCircle className="h-7 w-7" />
                      </div>
                      <span className="text-xs font-black text-brand-navy uppercase tracking-widest">
                        {t.whatsapp}
                      </span>
                    </a>
                  ) : (
                    <StartChatButton
                      listingType="business"
                      listingId={business.id}
                      listingTitle={business.name}
                      listingImage={business.image}
                      sellerId={business.ownerId}
                      sellerName={business.name}
                      isDemo={business.isDemo}
                      label={language === 'hi' ? 'चैट करें' : 'Chat'}
                      iconClassName="h-7 w-7 text-brand-green"
                      className="flex flex-col items-center justify-center gap-2 p-6 bg-emerald-50 border border-emerald-200 rounded-[2rem] shadow-lg hover:-translate-y-1 transition-all text-xs font-black text-emerald-900 uppercase tracking-widest disabled:opacity-60"
                      onError={(msg) => {
                        setChatNotice(msg);
                        window.setTimeout(() => setChatNotice(''), 4000);
                      }}
                    />
                  )}
                </>
              )}

              {caps.map ? (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackBusinessEvent(business.id, 'maps')}
                  className="flex flex-col items-center justify-center p-6 bg-white border border-slate-100 rounded-[2rem] shadow-xl hover:-translate-y-2 hover:shadow-2xl transition-all group"
                >
                  <div className="h-14 w-14 pamphlet-navy text-white rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform">
                    <MapPin className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-black text-brand-navy uppercase tracking-widest">
                    {t.location}
                  </span>
                </a>
              ) : (
                <Link
                  to="/pricing"
                  className="flex flex-col items-center justify-center p-6 bg-slate-100/80 border border-dashed border-slate-300 rounded-[2rem] text-center opacity-80 hover:opacity-100 transition-opacity"
                >
                  <div className="h-14 w-14 bg-slate-300 text-slate-600 rounded-full flex items-center justify-center mb-4">
                    <Lock className="h-6 w-6" />
                  </div>
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider">
                    {t.location}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 mt-0.5">
                    {language === 'hi' ? 'पेड प्लान में' : 'Starter+'}
                  </span>
                </Link>
              )}

              <button
                onClick={shareProfile}
                className="flex flex-col items-center justify-center p-6 bg-white border border-slate-100 rounded-[2rem] shadow-xl hover:-translate-y-2 hover:shadow-2xl transition-all group"
              >
                <div className="h-14 w-14 pamphlet-gold text-white rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform">
                  <Share2 className="h-7 w-7" />
                </div>
                <span className="text-xs font-black text-brand-navy uppercase tracking-widest">
                  {copied ? t.copied : t.shareAction}
                </span>
              </button>
            </div>

            {/* Universal Social Media Share & Copy Link Bar */}
            <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-black text-brand-navy uppercase tracking-wider">
                  Share This Business
                </p>
                <p className="text-[11px] text-slate-500 font-medium truncate">
                  Share directly on WhatsApp, Facebook, Instagram, Telegram &amp; more.
                </p>
              </div>
              <ShareCopyButtons
                className="sm:w-64 flex-shrink-0"
                title={business.name}
                text={`Check out ${business.name} on Scan Bhilai! ${displayAddress}`}
                url={permanentUrl}
                onShare={() => trackBusinessEvent(business.id, 'shares')}
              />
            </div>

            {/* VIP / Premium Inline Lead Generation Form */}
            {(business.plan === 'premium' || business.plan === 'vip') && (
              <section className="bg-gradient-to-br from-brand-navy via-slate-900 to-emerald-950 rounded-[2.5rem] p-7 md:p-9 text-white shadow-2xl border border-emerald-500/30">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-brand-navy text-[9px] font-black uppercase tracking-widest mb-2">
                      <Crown className="h-3 w-3" /> {business.plan.toUpperCase()} Priority Enquiry
                    </span>
                    <h3 className="text-xl md:text-2xl font-black uppercase italic tracking-tight">
                      Get Free Quote / Send Enquiry
                    </h3>
                    <p className="text-xs text-white/75 font-medium mt-1">
                      Leave your details — {business.name} will contact you directly with a quote.
                    </p>
                  </div>
                </div>

                {leadSubmitted ? (
                  <div className="bg-white text-slate-800 rounded-2xl p-5 space-y-3">
                    <p className="text-sm font-black text-emerald-700 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" />
                      Enquiry Submitted! We&apos;ll notify {business.name}.
                    </p>
                    <p className="text-xs text-slate-600">
                      For an instant reply, you can also send this enquiry straight to {business.name} on WhatsApp:
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {business.hidePhone ? (
                        <StartChatButton
                          listingType="business"
                          listingId={business.id}
                          listingTitle={business.name}
                          listingImage={business.image}
                          sellerId={business.ownerId}
                          sellerName={business.name}
                          isDemo={business.isDemo}
                          label={language === 'hi' ? 'सीधे चैट करें' : 'Open Live Chat'}
                          iconClassName="h-4 w-4"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-green hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider"
                        />
                      ) : (
                        <a
                          href={`https://wa.me/91${(business.whatsapp || business.phone).replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Hello ${business.name}! New Scan Bhilai Enquiry:\nName: ${leadSubmitted.name}\nMobile: ${leadSubmitted.phone}\nRequirement: ${leadSubmitted.requirement}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-black uppercase tracking-wider"
                        >
                          <MessageCircle className="h-4 w-4" /> Send on WhatsApp Now
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setLeadSubmitted(null)}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 text-brand-navy text-xs font-black uppercase tracking-wider"
                      >
                        Send Another
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitLead} className="space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        required
                        type="text"
                        value={leadForm.customerName}
                        onChange={(e) =>
                          setLeadForm({ ...leadForm, customerName: e.target.value })
                        }
                        placeholder="Your Name *"
                        className="w-full px-4 py-3.5 rounded-xl bg-white text-slate-800 font-bold text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                      <input
                        required
                        type="tel"
                        value={leadForm.customerPhone}
                        onChange={(e) =>
                          setLeadForm({ ...leadForm, customerPhone: e.target.value })
                        }
                        placeholder="Mobile Number *"
                        className="w-full px-4 py-3.5 rounded-xl bg-white text-slate-800 font-bold text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={leadForm.requirement}
                      onChange={(e) =>
                        setLeadForm({ ...leadForm, requirement: e.target.value })
                      }
                      placeholder="Your requirement / quote details *"
                      className="w-full px-4 py-3 rounded-xl bg-white text-slate-800 font-bold text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    {leadError && (
                      <p className="text-xs font-bold text-amber-200 bg-white/10 border border-amber-300/30 rounded-xl px-3.5 py-2">
                        {leadError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={leadSending}
                      className="w-full py-4 rounded-2xl bg-brand-green hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 transition-all"
                    >
                      <Send className="h-4 w-4" />
                      {leadSending ? 'Sending Enquiry...' : 'Get Free Quote / Send Enquiry'}
                    </button>
                  </form>
                )}
              </section>
            )}

            {/* Photo Gallery (1 Free / 5 Starter / 15 Premium & VIP) */}
            {galleryPhotos.length > 1 && (
              <section className="bg-white rounded-[2.5rem] p-7 md:p-8 shadow-xl border border-slate-100">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-black text-brand-navy flex items-center gap-2.5 uppercase tracking-tight italic">
                    <ImageIcon className="h-5 w-5 text-brand-green" />
                    {language === 'hi' ? 'फोटो गैलरी' : 'Photo Gallery'}
                  </h3>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {galleryPhotos.length} / {isAdmin ? 15 : caps.totalPhotos}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {galleryPhotos.map((photoUrl, idx) => (
                    <button
                      key={`${photoUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxImage(photoUrl)}
                      className="aspect-square rounded-2xl overflow-hidden bg-slate-950/5 border border-slate-200 flex items-center justify-center group"
                    >
                      <img
                        src={photoUrl}
                        alt={`${business.name} ${idx + 1}`}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Business Video (Starter / Premium / VIP) */}
            {youtubeEmbed && (
              <section className="bg-white rounded-[2.5rem] p-7 md:p-8 shadow-xl border border-slate-100">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <h3 className="text-lg font-black text-brand-navy flex items-center gap-2.5 uppercase tracking-tight italic">
                    <Video className="h-5 w-5 text-rose-500" />
                    {language === 'hi' ? 'प्रमोशनल वीडियो' : 'Promotional Video'}
                  </h3>
                  {safeExternalUrl(business.videoUrl) && (
                    <a
                      href={safeExternalUrl(business.videoUrl) || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-black uppercase tracking-wider text-rose-600 hover:underline inline-flex items-center gap-1"
                    >
                      YouTube <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 shadow-inner">
                  <iframe
                    src={youtubeEmbed}
                    title={`${business.name} promotional video`}
                    className="w-full h-full"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </section>
            )}

            {/* Social Media Links (Premium / VIP) */}
            {hasSocialLinks && (
              <section className="bg-white rounded-[2.5rem] p-7 md:p-8 shadow-xl border border-slate-100">
                <h3 className="text-lg font-black text-brand-navy flex items-center gap-2.5 uppercase tracking-tight italic mb-5">
                  <ExternalLink className="h-5 w-5 text-brand-green" />
                  {language === 'hi' ? 'सोशल मीडिया पर जुड़ें' : 'Connect on Social Media'}
                </h3>
                <div className="flex flex-wrap gap-3">
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow hover:scale-105 transition-transform flex items-center gap-2"
                    >
                      Instagram <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {fbUrl && (
                    <a
                      href={fbUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow hover:scale-105 transition-transform flex items-center gap-2"
                    >
                      Facebook <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {ytUrl && (
                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-3 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow hover:scale-105 transition-transform flex items-center gap-2"
                    >
                      YouTube <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar / Permanent Dynamic QR */}
          <div className="space-y-6 sm:space-y-8 min-w-0 w-full max-w-full">
            <div className="w-full max-w-full bg-white rounded-3xl sm:rounded-[3rem] p-5 sm:p-8 md:p-10 shadow-2xl border border-slate-100 text-center relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-brand-navy rounded-bl-full -mr-12 -mt-12 group-hover:w-32 group-hover:h-32 transition-all" />

              <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-brand-green px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-4 border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-green animate-pulse" />
                {language === 'hi' ? 'परमानेंट डायनामिक QR' : 'Permanent Live QR'}
              </div>

              <div
                ref={qrWrapperRef}
                className="qr-container relative inline-block max-w-full overflow-hidden p-4 sm:p-6 bg-slate-50 rounded-3xl sm:rounded-[2.5rem] mb-5 shadow-inner ring-4 ring-slate-100"
              >
                <QRCodeSVG
                  value={permanentUrl}
                  size={180}
                  level="H"
                  includeMargin={false}
                  className="max-w-full h-auto"
                />
              </div>

              <h4 className="font-black text-brand-navy mb-2 uppercase tracking-tighter italic text-xl">
                {t.scanToConnect}
              </h4>
              <p className="text-xs text-slate-500 px-2 font-bold leading-relaxed mb-4">
                {language === 'hi'
                  ? 'यह QR कोड परमानेंट है। प्रोफाइल में कोई भी बदलाव करने पर यही QR कोड नया डेटा दिखाएगा — QR बदलने की जरूरत नहीं!'
                  : 'This QR code is permanent. Any updates to phone, offers, or details reflect automatically without changing this QR.'}
              </p>

              <button
                onClick={copyPermanentQRLink}
                className="w-full py-2.5 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-600 flex items-center justify-center gap-2 transition-colors mb-5 truncate"
              >
                <Copy className="h-3.5 w-3.5 text-brand-navy flex-shrink-0" />
                <span className="truncate">
                  {qrLinkCopied
                    ? language === 'hi'
                      ? 'परमानेंट लिंक कॉपी हो गया!'
                      : 'Permanent QR Link Copied!'
                    : `/business/${business.id}`}
                </span>
              </button>

              <div className="space-y-2.5">
                <button
                  onClick={downloadQR}
                  className="flex items-center justify-center gap-3 w-full py-4 pamphlet-green text-white rounded-[1.5rem] font-black shadow-xl shadow-emerald-200 hover:scale-105 transition-all uppercase tracking-widest text-xs"
                >
                  <QrIcon className="h-5 w-5" /> {t.downloadQR}
                </button>
                {canDownloadPoster && (
                  <button
                    type="button"
                    disabled={posterBusy}
                    onClick={handleDownloadPoster}
                    className="flex items-center justify-center gap-2 w-full py-3.5 bg-brand-navy text-white rounded-[1.5rem] font-black hover:bg-brand-navy/90 transition-all uppercase tracking-widest text-[11px] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4 text-emerald-400" />
                    {posterBusy
                      ? language === 'hi'
                        ? 'पोस्टर बन रहा है...'
                        : 'Creating Poster...'
                      : language === 'hi'
                        ? 'प्रोमो पोस्टर डाउनलोड करें'
                        : 'Download Promo Poster'}
                  </button>
                )}
              </div>
            </div>

            <div className="w-full max-w-full bg-brand-navy rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 text-white relative overflow-hidden break-words whitespace-normal">
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-brand-green/20 rounded-full blur-3xl -mr-16 -mb-16" />
              <div className="bg-white/10 backdrop-blur-md inline-block px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-4 border border-white/10">
                {language === 'hi' ? 'मास्टर QR से जुड़ा है' : 'Linked to Master QR'}
              </div>
              <p className="text-lg font-black leading-tight italic uppercase tracking-tighter mb-4">
                {t.connectBhilai}
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-xs font-black text-emerald-400 uppercase tracking-widest hover:underline mb-4"
              >
                {language === 'hi'
                  ? 'सभी मास्टर QR बिजनेस देखें →'
                  : 'Explore All Master QR Profiles →'}
              </Link>
              <div className="mt-4 flex items-center gap-4 pt-4 border-t border-white/10">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg flex-shrink-0 ${
                    business.isDemo
                      ? 'bg-amber-500'
                      : business.isVerified
                        ? 'bg-brand-green'
                        : 'bg-slate-600'
                  }`}
                >
                  {business.isDemo ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : (
                    <ShieldCheck className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <p
                    className={`text-xs font-black leading-none mb-1 ${
                      business.isDemo ? 'text-amber-300' : 'text-emerald-400'
                    }`}
                  >
                    {business.isDemo
                      ? language === 'hi'
                        ? 'DEMO – सैंपल प्रोफाइल'
                        : 'DEMO – SAMPLE PROFILE'
                      : business.isVerified
                        ? t.smartQrVerified
                        : business.paymentStatus === 'paid'
                          ? language === 'hi'
                            ? 'पेमेंट अप्रूव्ड • वेरिफिकेशन पेंडिंग'
                            : 'PAYMENT APPROVED • VERIFICATION PENDING'
                          : language === 'hi'
                            ? 'समीक्षा पेंडिंग'
                            : 'PENDING REVIEW'}
                  </p>
                  <p className="text-[10px] text-white/60 font-bold">
                    {business.isDemo
                      ? language === 'hi'
                        ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                        : 'This is a sample profile, not a real registered business.'
                      : business.isVerified
                        ? t.safeTrusted
                        : business.paymentStatus === 'paid'
                          ? language === 'hi'
                            ? 'पेमेंट अप्रूव्ड है; एडमिन बिजनेस जानकारी की अलग से जाँच करेंगे।'
                            : 'Payment is approved; business details await separate Admin verification.'
                          : language === 'hi'
                            ? 'आवेदन जमा है — अभी लाइव या वेरीफाइड नहीं।'
                            : 'Submission received — not yet live or verified.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Keep QR visitors exploring the main Scan Bhilai network */}
        <section className="max-w-7xl mx-auto px-4 lg:px-8 pb-12">
          <div className="bg-gradient-to-r from-brand-navy to-slate-900 text-white rounded-[2rem] p-6 md:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
                {language === 'hi'
                  ? 'SCAN BHILAI • स्मार्ट QR नेटवर्क'
                  : 'SCAN BHILAI • SMART QR NETWORK'}
              </p>
              <h3 className="text-xl md:text-2xl font-black uppercase tracking-tight italic">
                {language === 'hi'
                  ? 'और भी लोकल बिजनेस, ऑफर्स और सर्विसेज देखें'
                  : 'Explore More Local Businesses, Offers & Services'}
              </h3>
              <p className="text-xs md:text-sm text-white/75 font-medium">
                {language === 'hi'
                  ? 'भिलाई-दुर्ग के सभी भरोसेमंद बिजनेस, ऑफर्स, जॉब्स और प्रॉपर्टी एक ही जगह पर खोजें।'
                  : 'Discover trusted local businesses, offers, jobs and properties across Bhilai-Durg in one place.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 flex-shrink-0">
              <Link
                to={business.category ? `/category/${business.category}` : '/directory'}
                className="px-5 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-colors"
              >
                {language === 'hi'
                  ? `${t.categories[business.category as keyof typeof t.categories] || business.category} देखें`
                  : `More ${t.categories[business.category as keyof typeof t.categories] || business.category}`}
              </Link>
              <Link
                to="/"
                className="px-5 py-3 bg-brand-green hover:bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg transition-colors"
              >
                {language === 'hi' ? 'मेन वेबसाइट खोलें →' : 'Visit Main Website →'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Live Profile Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overflow-x-hidden">
          <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 md:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto overflow-x-hidden break-words">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-black text-brand-navy uppercase italic">
                  {language === 'hi'
                    ? 'परमानेंट QR प्रोफाइल अपडेट करें'
                    : 'Update Permanent QR Profile'}
                </h3>
                <p className="text-xs font-bold text-brand-green mt-1">
                  ID: /business/{business.id} (Permanent)
                </p>
              </div>
              <button
                onClick={() => setIsEditing(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Business Name
                  </label>
                  <input
                    required
                    value={editForm.name || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, name: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Category
                  </label>
                  <select
                    value={normalizeCategoryId(editForm.category)}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value, subcategory: '' })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  >
                    {MAIN_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {language === 'hi' ? cat.hi : cat.en}
                      </option>
                    ))}
                  </select>
                  <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mt-3">
                    {language === 'hi' ? 'सब-कैटेगरी' : 'Sub-Category'}
                  </label>
                  <select
                    value={editForm.subcategory || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, subcategory: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                  >
                    <option value="">{language === 'hi' ? '— चुनें —' : '— Select —'}</option>
                    {getSubcategoriesForCategory(editForm.category).map((sub) => (
                      <option key={sub.id} value={sub.en}>
                        {language === 'hi' ? sub.hi : sub.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Phone
                  </label>
                  <input
                    required
                    value={editForm.phone || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, phone: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    WhatsApp
                  </label>
                  <input
                    required
                    value={editForm.whatsapp || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, whatsapp: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.hidePhone)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, hidePhone: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                />
                <span className="text-xs font-bold text-emerald-950 leading-snug">
                  <span className="block font-black">
                    {language === 'hi'
                      ? 'मेरा मोबाइल नंबर छुपाएं — सिर्फ चैट ऑप्शन रखें'
                      : 'Hide my phone number — Chat Only'}
                  </span>
                  <span className="text-[11px] font-medium text-emerald-800">
                    {language === 'hi'
                      ? 'ग्राहकों को आपका फोन नंबर नहीं दिखेगा, वे सीधे Scan Bhilai चैट से बात करेंगे।'
                      : 'Customers will not see your phone/WhatsApp publicly and will contact you via private in-app Chat.'}
                  </span>
                </span>
              </label>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest">
                    {language === 'hi'
                      ? 'पूरा पता / लैंडमार्क (मकान/प्लॉट, सड़क, एरिया, पिनकोड) *'
                      : 'Full Street Address / Landmark (Plot/Shop, Street, Area, Pincode) *'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={editForm.address || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, address: e.target.value })
                    }
                    placeholder={
                      language === 'hi'
                        ? 'उदा. प्लॉट नं. 12, सेंट थॉमस कॉलेज के पास, कैलाश नगर, भिलाई - 490006, छ.ग.'
                        : 'e.g. Plot No. 12, Near St. Thomas College, Kailash Nagar, Bhilai - 490006, CG'
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-brand-green"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {language === 'hi' ? 'खुलने का समय (Enter से नया समय जोड़ें)' : 'Timings (Press Enter for new slot)'}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={100}
                    value={editForm.timings || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, timings: e.target.value })
                    }
                    placeholder={
                      language === 'hi'
                        ? 'सुबह 5:00 से 10:00\nशाम 5:00 से 10:00'
                        : 'Morning: 5:00 AM - 10:00 AM\nEvening: 5:00 PM - 10:00 PM'
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-brand-green whitespace-pre-wrap resize-y"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Special Offer Title
                  </label>
                  <input
                    value={editForm.offerTitle || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, offerTitle: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Offer Badge (e.g. -15%)
                  </label>
                  <input
                    value={editForm.offerBadge || ''}
                    onChange={(e) =>
                      setEditForm({ ...editForm, offerBadge: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Google Maps Link
                </label>
                <input
                  value={editForm.location || ''}
                  onChange={(e) =>
                    setEditForm({ ...editForm, location: e.target.value })
                  }
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Cover Image URL
                </label>
                <input
                  value={editForm.image || ''}
                  onChange={(e) =>
                    setEditForm({ ...editForm, image: e.target.value })
                  }
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  value={editForm.description || ''}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Description (Hindi)
                </label>
                <textarea
                  rows={2}
                  value={editForm.descriptionHi || ''}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      descriptionHi: e.target.value,
                    })
                  }
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              {/* Plan-gated Media & Social Fields */}
              <div className="pt-3 border-t border-slate-100 space-y-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-navy flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  {language === 'hi'
                    ? 'गैलरी, वीडियो और सोशल मीडिया'
                    : 'Gallery, Video & Social Links'}
                </p>

                {isAdmin || caps.maxExtraPhotos > 0 ? (
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      {language === 'hi'
                        ? `अतिरिक्त फोटो लिंक (हर लाइन में 1 लिंक, अधिकतम ${isAdmin ? 14 : caps.maxExtraPhotos})`
                        : `Extra Photo URLs (1 per line, max ${isAdmin ? 14 : caps.maxExtraPhotos})`}
                    </label>
                    <textarea
                      rows={3}
                      value={galleryText}
                      onChange={(e) => setGalleryText(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-[11px] font-bold text-slate-500 flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                    {language === 'hi'
                      ? 'अतिरिक्त फोटो गैलरी Starter (5 फोटो) व Premium/VIP (15 फोटो) में मिलती है।'
                      : 'Photo gallery unlocks on Starter (5 photos) and Premium/VIP (15 photos).'}
                  </div>
                )}

                {isAdmin || caps.video ? (
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      YouTube Video URL
                    </label>
                    <input
                      value={editForm.videoUrl || ''}
                      onChange={(e) =>
                        setEditForm({ ...editForm, videoUrl: e.target.value })
                      }
                      placeholder="https://youtu.be/..."
                      className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                    />
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-[11px] font-bold text-slate-500 flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                    {language === 'hi'
                      ? 'YouTube वीडियो Starter/Premium/VIP प्लान में और सोशल लिंक Premium/VIP प्लान में उपलब्ध हैं।'
                      : 'YouTube video unlocks on Starter/Premium/VIP; Social links unlock on Premium/VIP plans.'}
                  </div>
                )}

                {(isAdmin || caps.social) && (
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                        Instagram URL
                      </label>
                      <input
                        value={editForm.instagramUrl || ''}
                        onChange={(e) =>
                          setEditForm({ ...editForm, instagramUrl: e.target.value })
                        }
                        placeholder="https://instagram.com/..."
                        className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                        Facebook URL
                      </label>
                      <input
                        value={editForm.facebookUrl || ''}
                        onChange={(e) =>
                          setEditForm({ ...editForm, facebookUrl: e.target.value })
                        }
                        placeholder="https://facebook.com/..."
                        className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                        YouTube Channel
                      </label>
                      <input
                        value={editForm.youtubeUrl || ''}
                        onChange={(e) =>
                          setEditForm({ ...editForm, youtubeUrl: e.target.value })
                        }
                        placeholder="https://youtube.com/..."
                        className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                      />
                    </div>
                  </div>
                )}

                {(isAdmin || caps.banner) && (
                  <div>
                    <label className="text-[10px] font-black uppercase text-amber-600 tracking-widest">
                      VIP Home Banner Image URL
                    </label>
                    <input
                      value={editForm.bannerUrl || ''}
                      onChange={(e) =>
                        setEditForm({ ...editForm, bannerUrl: e.target.value })
                      }
                      placeholder="https://images.unsplash.com/..."
                      className="w-full mt-1 px-4 py-3 bg-amber-50/50 border border-amber-200 rounded-xl font-bold text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase tracking-widest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-brand-green text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Live Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Gallery Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[2100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close preview"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Preview"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {business && (
        <BusinessLikesModal
          isOpen={showLikesModal}
          onClose={() => setShowLikesModal(false)}
          businessId={business.id}
          businessName={business.name}
          onSeenCleared={(_bizId, totalCount) => {
            setUnseenLikes(0);
            setLikeCount(totalCount);
          }}
        />
      )}

      <Footer />
    </motion.div>
  );
};

export default BusinessProfile;
