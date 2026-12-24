import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses, VALID_CATEGORIES } from '../context/BusinessContext';
import {
  Business,
  BusinessPlan,
  BillingCycle,
  BILLING_CYCLES,
  BILLING_CYCLE_DISCOUNT,
  PLAN_PRICES,
  PLAN_CYCLE_PRICES,
  PLAN_CYCLE_MRP,
  PLAN_CYCLE_MONTHLY,
  VERIFIED_BADGE_ADDON_PRICE,
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  getCycleLabel,
  getCycleShortLabel,
} from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  getPlanCapabilities,
  isBusinessExpired,
  parseGalleryTextarea,
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  safeExternalUrl,
} from '../utils/planFeatures';
import {
  FreeTrialCooldownCheck,
  FREE_TRIAL_RENEW_REF,
  checkFreeTrialCooldown,
  getFreeTrialActiveCooldownBlockMessage,
} from '../utils/freeTrialCooldown';
import FreeTrialRenewalCard from '../components/FreeTrialRenewalCard';
import { checkRateLimit, recordRateLimit } from '../utils/security';
import {
  checkDuplicateUtr,
  getDuplicateUtrMessage,
  isRealUtrRef,
} from '../utils/utrProtection';
import {
  compressSquareImageToDataUrl,
  generateAdBannerDataUrl,
  processCoverImageWithFallback,
} from '../utils/coverImageUpload';
import {
  buildGoogleMapsLink,
  parseCoordsFromMapsUrl,
  requestCurrentGpsPosition,
  reverseGeocodeOsm,
} from '../utils/locationHelpers';
import MapLocationPickerModal from '../components/MapLocationPickerModal';
import UpiPaymentModal from '../components/UpiPaymentModal';
import {
  Building2,
  Phone,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Info,
  ShieldCheck,
  QrCode,
  Clock,
  Tag,
  Image as ImageIcon,
  LogIn,
  IndianRupee,
  Crown,
  Sparkles,
  MessageCircle,
  Lock,
  ChevronDown,
  Camera,
  Upload,
  X,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  ExternalLink,
  Video,
  Share2,
  BadgeCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

const RegisterBusiness: React.FC = () => {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const {
    user,
    isAdmin,
    masterSettings,
    signInWithGoogle,
    createBusiness,
    myBusinesses,
  } = useBusinesses();
  const navigate = useNavigate();

  const initialPlanParam = searchParams.get('plan');
  const initialCycleParam = searchParams.get('cycle');
  const initialBadgeParam = searchParams.get('badge') === '1';
  const defaultPlan: BusinessPlan =
    initialPlanParam === 'vip' ||
    initialPlanParam === 'premium' ||
    initialPlanParam === 'starter' ||
    initialPlanParam === 'free'
      ? initialPlanParam
      : 'free';
  const defaultCycle: BillingCycle =
    initialCycleParam === '6m' || initialCycleParam === '12m' || initialCycleParam === '3m'
      ? initialCycleParam
      : '3m';

  const [selectedPlan, setSelectedPlan] = useState<BusinessPlan>(defaultPlan);
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>(defaultCycle);
  const [verifiedBadgeRequested, setVerifiedBadgeRequested] = useState<boolean>(initialBadgeParam);
  const [verificationDocNumber, setVerificationDocNumber] = useState('');
  const [verificationDocImage, setVerificationDocImage] = useState('');
  const [verifUploading, setVerifUploading] = useState(false);
  const [verifError, setVerifError] = useState('');
  const [verifInfo, setVerifInfo] = useState('');
  const verifCamRef = useRef<HTMLInputElement | null>(null);
  const verifGalRef = useRef<HTMLInputElement | null>(null);
  const [createdBusiness, setCreatedBusiness] = useState<Business | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showUpiModal, setShowUpiModal] = useState(false);

  useEffect(() => {
    if (
      initialPlanParam === 'vip' ||
      initialPlanParam === 'premium' ||
      initialPlanParam === 'starter' ||
      initialPlanParam === 'free'
    ) {
      setSelectedPlan(initialPlanParam);
    }
    if (
      initialCycleParam === '6m' ||
      initialCycleParam === '12m' ||
      initialCycleParam === '3m'
    ) {
      setSelectedCycle(initialCycleParam);
    }
    if (initialBadgeParam) {
      setVerifiedBadgeRequested(true);
    }
  }, [initialPlanParam, initialCycleParam, initialBadgeParam]);

  const [form, setForm] = useState({
    name: '',
    customId: '',
    category: 'shops',
    phone: '',
    whatsapp: '',
    address: '',
    timings: '10:00 AM - 9:00 PM',
    location: '',
    description: '',
    descriptionHi: '',
    offerTitle: '',
    offerBadge: '',
    image:
      'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80',
    paymentRef: '',
    videoUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    youtubeUrl: '',
    bannerUrl: '',
    hidePhone: false,
  });
  const [galleryText, setGalleryText] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadedInfo, setUploadedInfo] = useState<{ approxKb: number; width: number; height: number } | null>(null);
  const [bannerFallback, setBannerFallback] = useState<{
    reason: 'portrait' | 'too_small' | 'invalid' | 'manual';
    originalDataUrl?: string;
    originalWidth?: number;
    originalHeight?: number;
    originalApproxKb?: number;
  } | null>(null);
  const [bannerNotice, setBannerNotice] = useState('');
  const errorBoxRef = useRef<HTMLDivElement | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [locationError, setLocationError] = useState('');
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const defaultCoverImage =
    'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80';
  const isDataImage = form.image.startsWith('data:image/');
  const selectedCaps = getPlanCapabilities(selectedPlan);
  const extractedVideoId = extractYouTubeVideoId(form.videoUrl);
  const previewVideoEmbed = getYouTubeEmbedUrl(form.videoUrl);

  // Free Trial 2 WhatsApp Share Unlock (stored in localStorage; paid plans exempt)
  const FREE_TRIAL_SHARE_TARGET = 2;
  const SHARE_STORAGE_KEY = 'sb_free_trial_wa_shares';
  const [freeTrialShares, setFreeTrialShares] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = Number(window.localStorage.getItem(SHARE_STORAGE_KEY) || '0');
      if (!Number.isFinite(saved)) return 0;
      return Math.min(FREE_TRIAL_SHARE_TARGET, Math.max(0, Math.floor(saved)));
    } catch {
      return 0;
    }
  });
  // Live 90-day Free Trial cooldown check (same Gmail account OR same mobile number)
  const [freeTrialCooldown, setFreeTrialCooldown] =
    useState<FreeTrialCooldownCheck>({
      blocked: false,
      unlockDate: null,
      daysLeft: 0,
      source: null,
    });
  useEffect(() => {
    if (selectedPlan !== 'free' || isAdmin || !user) {
      setFreeTrialCooldown({
        blocked: false,
        unlockDate: null,
        daysLeft: 0,
        source: null,
      });
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkFreeTrialCooldown({
        uid: user.uid,
        email: user.email,
        phone: form.phone,
        whatsapp: form.whatsapp,
        myBusinesses,
      }).then((res) => {
        if (!cancelled) setFreeTrialCooldown(res);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectedPlan, isAdmin, user?.uid, user?.email, form.phone, form.whatsapp, myBusinesses]);

  const isFreeTrialBlockedByCooldown =
    selectedPlan === 'free' && !isAdmin && freeTrialCooldown.blocked;

  const isFreeTrialUnlocked =
    selectedPlan !== 'free' ||
    isAdmin ||
    (!isFreeTrialBlockedByCooldown && freeTrialShares >= FREE_TRIAL_SHARE_TARGET);
  const shareText = encodeURIComponent(
    'Scan Bhilai – Bhilai-Durg Smart QR Business Directory! Apna business add karein aur local offers dekhein: https://scan-bhilai.vercel.app/'
  );
  const whatsappShareUrl = `https://wa.me/?text=${shareText}`;

  const handleFreeTrialShareClick = () => {
    setFreeTrialShares((prev) => {
      const next = Math.min(FREE_TRIAL_SHARE_TARGET, prev + 1);
      try {
        window.localStorage.setItem(SHARE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      return next;
    });
  };

  const planPrice =
    selectedPlan === 'free' ? 0 : PLAN_CYCLE_PRICES[selectedPlan][selectedCycle];
  const planMrp =
    selectedPlan === 'free' ? 0 : PLAN_CYCLE_MRP[selectedPlan][selectedCycle];
  const badgeAddonPrice = verifiedBadgeRequested ? VERIFIED_BADGE_ADDON_PRICE : 0;
  const totalPayable = planPrice + badgeAddonPrice;
  const adminPhoneDigits = (masterSettings.paymentPhone || '7047100343').replace(/\D/g, '');
  const checkoutWhatsappHref = `https://wa.me/91${adminPhoneDigits}?text=${encodeURIComponent(
    `Hello Scan Bhilai Team! I want to activate my business via WhatsApp / UPI:\n` +
      `Business: ${form.name.trim() || 'New Business'}\n` +
      `Category: ${form.category}\n` +
      `Phone: ${form.phone.trim() || '-'}\n` +
      `Plan: ${selectedPlan.toUpperCase()} (${selectedPlan === 'free' ? '30-Day Free Trial - ₹0' : `${getCycleShortLabel(selectedCycle, 'en')} - ₹${planPrice.toLocaleString('en-IN')}`})\n` +
      `Verified Badge Add-on: ${verifiedBadgeRequested ? `YES (+₹${VERIFIED_BADGE_ADDON_PRICE}/yr)` : 'No'}${
        verifiedBadgeRequested && verificationDocNumber.trim()
          ? `\nGST/Reg No: ${verificationDocNumber.trim()}`
          : ''
      }\n` +
      `Exact Total Amount: ₹${totalPayable.toLocaleString('en-IN')}\n` +
      `${form.paymentRef.trim() ? `UTR/Ref: ${form.paymentRef.trim()}\n` : ''}` +
      `Please verify & activate my listing.`
  )}`;
  const activeUpiId = masterSettings.upiId || DEFAULT_UPI_ID;
  const activePayeeName = masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME;
  const upiUri = `upi://pay?pa=${encodeURIComponent(
    activeUpiId
  )}&pn=${encodeURIComponent(activePayeeName)}&am=${totalPayable}&cu=INR&tn=${encodeURIComponent(
    `SmartQR ${selectedPlan.toUpperCase()} ${selectedCycle.toUpperCase()}${verifiedBadgeRequested ? '+VERIF' : ''} - ${form.name || 'Listing'}`
  )}`;

  const handleVerifDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setVerifError('');
    setVerifInfo('');
    setVerifUploading(true);
    try {
      const result = await compressSquareImageToDataUrl(file, 500, 0.72, language, false);
      setVerificationDocImage(result.dataUrl);
      setVerifInfo(`Ready • ${result.width}x${result.height}px (~${result.approxKb} KB)`);
    } catch (err) {
      setVerifError(err instanceof Error ? err.message : 'Could not process document photo.');
    } finally {
      setVerifUploading(false);
    }
  };

  const handleSignIn = async () => {
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const getBannerDetails = () => ({
    name: form.name.trim() || (language === 'hi' ? 'आपका बिज़नेस' : 'Your Business'),
    categoryLabel:
      t.categories[form.category as keyof typeof t.categories] || form.category,
    offerTitle: form.offerTitle.trim(),
    offerBadge: form.offerBadge.trim(),
    address: form.address.trim() || 'Bhilai - Durg, CG',
    phone: form.phone.trim(),
  });

  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setBannerNotice('');
    setBannerFallback(null);
    setUploadedInfo(null);
    setUploadingImage(true);

    try {
      const result = await processCoverImageWithFallback(
        file,
        getBannerDetails(),
        language
      );
      setForm((prev) => ({ ...prev, image: result.dataUrl }));
      setUploadedInfo({
        approxKb: result.approxKb,
        width: result.width,
        height: result.height,
      });

      if (result.mode === 'auto_banner') {
        setBannerFallback({
          reason: result.reason || 'invalid',
          originalDataUrl: result.originalDataUrl,
          originalWidth: result.originalWidth,
          originalHeight: result.originalHeight,
          originalApproxKb: result.originalApproxKb,
        });
        if (result.reason === 'portrait') {
          setBannerNotice(
            language === 'hi'
              ? 'यह फोटो खड़ी (Vertical/Portrait) है जिससे टेक्स्ट कट सकता है, इसलिए हमने अपने आप एक 16:9 प्रोफेशनल ऐड बैनर (800×450) बना दिया है।'
              : 'Uploaded photo is Vertical/Portrait (which can crop text), so we automatically generated a crisp 16:9 Landscape Ad Banner (800×450px).'
          );
        } else if (result.reason === 'too_small') {
          setBannerNotice(
            language === 'hi'
              ? 'फोटो बहुत छोटी थी, इसलिए हमने अपने आप 800×450px का प्रोफेशनल ऐड बैनर बना दिया है।'
              : 'Uploaded photo was too small, so we automatically generated a sharp 800×450px Ad Banner.'
          );
        } else {
          setBannerNotice(
            language === 'hi'
              ? 'चुनी गई फाइल सही इमेज नहीं थी, इसलिए हमने अपने आप एक 16:9 प्रोफेशनल ऐड बैनर बना दिया है।'
              : 'Selected file could not be read cleanly, so we automatically generated a 16:9 Ad Banner.'
          );
        }
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : language === 'hi'
            ? 'फोटो प्रोसेस नहीं हो पाई।'
            : 'Could not process photo.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleManualGenerateBanner = () => {
    setUploadError('');
    try {
      const banner = generateAdBannerDataUrl(getBannerDetails());
      setForm((prev) => ({ ...prev, image: banner.dataUrl }));
      setUploadedInfo({
        approxKb: banner.approxKb,
        width: banner.width,
        height: banner.height,
      });
      setBannerFallback({ reason: 'manual' });
      setBannerNotice(
        language === 'hi'
          ? '16:9 ऐड बैनर तैयार है! नाम, ऑफर या नंबर बदलने पर फिर से क्लिक करके अपडेट कर सकते हैं।'
          : '16:9 Ad Banner generated! Click again anytime after editing your name, offer, or phone.'
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not generate ad banner.'
      );
    }
  };

  const handleUseOriginalAnyway = () => {
    if (!bannerFallback?.originalDataUrl) return;
    setForm((prev) => ({ ...prev, image: bannerFallback.originalDataUrl! }));
    setUploadedInfo({
      approxKb: bannerFallback.originalApproxKb || 0,
      width: bannerFallback.originalWidth || 0,
      height: bannerFallback.originalHeight || 0,
    });
    setBannerFallback(null);
    setBannerNotice(
      language === 'hi'
        ? 'आपकी ओरिजिनल फोटो सेट कर दी गई है।'
        : 'Your original uploaded photo has been applied.'
    );
  };

  const handleClearUploadedCover = () => {
    setUploadedInfo(null);
    setBannerFallback(null);
    setBannerNotice('');
    setUploadError('');
    setForm((prev) => ({ ...prev, image: defaultCoverImage }));
  };

  const triggerCoverPicker = (source: 'camera' | 'gallery') => {
    setUploadError('');
    if (source === 'camera') {
      cameraInputRef.current?.click();
    } else {
      galleryInputRef.current?.click();
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocationError('');
    setLocationStatus('');
    setLocatingGps(true);
    try {
      const point = await requestCurrentGpsPosition();
      const mapsUrl = buildGoogleMapsLink(point.lat, point.lng);
      const resolvedAddress = await reverseGeocodeOsm(point.lat, point.lng);
      setForm((prev) => ({
        ...prev,
        location: mapsUrl,
        address: resolvedAddress || prev.address,
      }));
      setLocationStatus(
        language === 'hi'
          ? `लोकेशन मिल गई (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`
          : `Location captured (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`
      );
    } catch (err) {
      setLocationError(
        err instanceof Error
          ? err.message
          : 'Could not detect your current GPS location.'
      );
    } finally {
      setLocatingGps(false);
    }
  };

  const handleMapLocationConfirm = (result: {
    lat: number;
    lng: number;
    mapsUrl: string;
    address: string;
  }) => {
    setLocationError('');
    setForm((prev) => ({
      ...prev,
      location: result.mapsUrl,
      address: result.address || prev.address,
    }));
    setLocationStatus(
      language === 'hi'
        ? `मैप से लोकेशन सेट हुई (${result.lat.toFixed(5)}, ${result.lng.toFixed(5)})`
        : `Pin saved (${result.lat.toFixed(5)}, ${result.lng.toFixed(5)})`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (uploadingImage) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया कवर फोटो अपलोड पूरी होने तक प्रतीक्षा करें।'
          : 'Please wait for the cover photo upload to finish.'
      );
      return;
    }

    if (!user) {
      await handleSignIn();
      return;
    }

    const isFreePlan = selectedPlan === 'free';
    if (isFreePlan && !isAdmin) {
      const latestCooldown = await checkFreeTrialCooldown({
        uid: user.uid,
        email: user.email,
        phone: form.phone,
        whatsapp: form.whatsapp,
        myBusinesses,
      });
      setFreeTrialCooldown(latestCooldown);
      if (latestCooldown.blocked && latestCooldown.unlockDate) {
        setErrorMsg(
          getFreeTrialActiveCooldownBlockMessage(
            latestCooldown.unlockDate,
            latestCooldown.source || 'account',
            language
          )
        );
        return;
      }
    }
    if (isFreePlan && !isAdmin && freeTrialShares < FREE_TRIAL_SHARE_TARGET) {
      setErrorMsg(
        language === 'hi'
          ? `फ्री ट्रायल अनलॉक करने के लिए Scan Bhilai को कम से कम ${FREE_TRIAL_SHARE_TARGET} लोगों या ग्रुप्स में WhatsApp पर शेयर करें (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`
          : `Free Trial unlock karne ke liye Scan Bhilai ko kam se kam ${FREE_TRIAL_SHARE_TARGET} logon ya groups mein WhatsApp par share karein (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`
      );
      return;
    }
    if (!isAdmin && !isFreePlan && !form.paymentRef.trim()) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया पेमेंट करने के बाद UPI Transaction / UTR नंबर दर्ज करें (या ₹0 में शुरू करने के लिए Free Trial प्लान चुनें)।'
          : 'Please complete the plan payment and enter your UPI Transaction / UTR reference number (or select the 30-Day Free Trial plan to start free).'
      );
      return;
    }

    if (!isAdmin && !isFreePlan && isRealUtrRef(form.paymentRef)) {
      const utrCheck = await checkDuplicateUtr(form.paymentRef);
      if (utrCheck.duplicate) {
        setErrorMsg(getDuplicateUtrMessage(language));
        return;
      }
    }

    if (!isAdmin) {
      const rl = checkRateLimit('business_register', 60_000, 3);
      if (!rl.allowed) {
        setErrorMsg(
          rl.hourlyExceeded
            ? `Submission limit reached — please wait ${Math.ceil(rl.waitSeconds / 60)} min before adding another business.`
            : `Please wait ${rl.waitSeconds}s before submitting another business listing.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await createBusiness(
        {
          ...form,
          gallery: parseGalleryTextarea(galleryText, selectedCaps.maxExtraPhotos),
          videoUrl: selectedCaps.video ? form.videoUrl : '',
          instagramUrl: selectedCaps.social ? form.instagramUrl : '',
          facebookUrl: selectedCaps.social ? form.facebookUrl : '',
          youtubeUrl: selectedCaps.social ? form.youtubeUrl : '',
          bannerUrl: selectedCaps.banner ? form.bannerUrl : '',
          plan: selectedPlan,
          billingCycle: isFreePlan ? '30d' : selectedCycle,
          paymentRef: isFreePlan ? 'FREE-TRIAL-30D' : form.paymentRef.trim(),
          paymentStatus: isAdmin ? 'paid' : 'pending',
          isActive: isAdmin,
          isVerified: isAdmin,
          verifiedBadgeRequested,
          verificationDocNumber: verifiedBadgeRequested ? verificationDocNumber.trim() : '',
          verificationDocImage: verifiedBadgeRequested ? verificationDocImage : '',
        },
        { asAdmin: isAdmin }
      );
      if (!isAdmin) {
        recordRateLimit('business_register');
      }
      setCreatedBusiness(created);
    } catch (err) {
      let friendly =
        err instanceof Error ? err.message : 'Could not save listing.';
      if (friendly.startsWith('{') && friendly.includes('"error"')) {
        try {
          const parsed = JSON.parse(friendly) as { error?: string; path?: string };
          friendly = parsed.error || friendly;
        } catch {
          // Keep original message
        }
      }
      setErrorMsg(friendly);
      window.setTimeout(() => {
        errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBusiness) {
    const permanentUrl = `${getPublicSiteOrigin()}/business/${createdBusiness.id}`;
    const isFreeCreated = createdBusiness.plan === 'free';
    const createdCycleLabel = getCycleLabel(createdBusiness.billingCycle, language);
    const createdCycleEn = getCycleLabel(createdBusiness.billingCycle, 'en');
    const createdBadgeAddon = createdBusiness.verifiedBadgeRequested
      ? VERIFIED_BADGE_ADDON_PRICE
      : 0;
    const createdTotal = (createdBusiness.planAmount || 0) + createdBadgeAddon;
    const whatsappPaymentText = encodeURIComponent(
      isFreeCreated && !createdBusiness.verifiedBadgeRequested
        ? `Hello Smart QR Team, I have submitted my business "${createdBusiness.name}" for the 30-Day FREE TRIAL plan. Permanent ID: ${createdBusiness.id}. Please activate my Free Trial QR!`
        : `Hello Smart QR Team, I have submitted my business "${createdBusiness.name}" (${createdBusiness.plan.toUpperCase()} Plan - ₹${createdBusiness.planAmount} ${createdCycleEn})${
            createdBusiness.verifiedBadgeRequested
              ? ` + Verified & Trusted Badge Add-on (₹${VERIFIED_BADGE_ADDON_PRICE}/yr)`
              : ''
          }. Total Payable: ₹${createdTotal}. Payment Ref/UTR: ${createdBusiness.paymentRef || 'Sending Screenshot'}. Permanent ID: ${createdBusiness.id}. Please verify & activate my QR!`
    );
    const whatsappHref = `https://wa.me/91${(
      masterSettings.paymentPhone || '7047100343'
    ).replace(/\D/g, '')}?text=${whatsappPaymentText}`;

    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 flex items-center justify-center p-6 md:p-8 bg-slate-50">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-lg w-full bg-white rounded-3xl p-8 md:p-10 shadow-2xl text-center border border-slate-100"
          >
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
              {createdBusiness.isActive ? (
                <CheckCircle2 className="h-10 w-10" />
              ) : (
                <Clock className="h-10 w-10 text-amber-600" />
              )}
            </div>

            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 bg-amber-50 text-amber-700 border border-amber-200">
              {createdBusiness.isActive
                ? isFreeCreated
                  ? language === 'hi'
                    ? '30 दिन फ्री ट्रायल लाइव'
                    : 'Free Trial Active'
                  : language === 'hi'
                    ? 'पेमेंट अप्रूव्ड & प्लान लाइव'
                    : 'Payment Approved & Active'
                : isFreeCreated
                  ? language === 'hi'
                    ? 'फ्री ट्रायल एक्टिवेशन पेंडिंग'
                    : 'Free Trial Activation Pending'
                  : language === 'hi'
                    ? 'पेमेंट वेरिफिकेशन पेंडिंग'
                    : 'Payment Verification Pending'}
            </span>

            <h2 className="text-2xl font-black text-slate-900 mb-3">
              {createdBusiness.isActive
                ? language === 'hi'
                  ? 'बिज़नेस सफलतापूर्वक सबमिट हो गया!'
                  : 'Business Successfully Submitted!'
                : language === 'hi'
                  ? 'बिज़नेस सफलतापूर्वक सबमिट हो गया!'
                  : 'Business Successfully Submitted!'}
            </h2>
            <p className="text-slate-500 mb-6 text-sm leading-relaxed">
              {createdBusiness.isActive
                ? language === 'hi'
                  ? 'आपका बिजनेस और परमानेंट QR कोड अब लाइव है और मास्टर QR पेज पर दिख रहा है।'
                  : 'Your business profile and permanent QR code are now active on the Master QR Directory!'
                : isFreeCreated
                  ? language === 'hi'
                    ? 'आपका 30 दिन का फ्री ट्रायल (₹0) आवेदन सेव हो गया है। एडमिन अप्रूव करते ही आपका परमानेंट QR लाइव हो जाएगा। 30 दिन बाद आप कभी भी Starter/Premium/VIP में अपग्रेड कर सकते हैं!'
                    : 'Your 30-Day Free Trial (₹0) request is saved. Once Admin approves, your Permanent QR will go live. After 30 days, upgrade anytime to Starter, Premium, or VIP to stay live!'
                  : language === 'hi'
                    ? `आपका ${createdBusiness.plan.toUpperCase()} प्लान (₹${createdBusiness.planAmount} ${createdCycleLabel}) सबमिट हो गया है। एडमिन द्वारा पेमेंट अप्रूव होने पर आपका QR प्लान लाइव होगा। वेरिफाइड बैज बिजनेस जानकारी की अलग से जाँच के बाद ही दिया जाता है।`
                    : `Your ${createdBusiness.plan.toUpperCase()} plan (₹${createdBusiness.planAmount} ${createdCycleEn}) application is saved. Your QR plan goes live after Admin approves payment. A Verified badge is granted only after separate Admin review of business details.`}
            </p>

            {createdBusiness.isActive ? (
              <div className="bg-slate-50 rounded-2xl p-6 mb-6 border border-slate-100 inline-block">
                <QRCodeSVG value={permanentUrl} size={160} level="H" />
                <p className="text-[10px] font-black uppercase text-brand-green tracking-widest mt-3">
                  Permanent QR ID: {createdBusiness.id}
                </p>
              </div>
            ) : (
              <div className="bg-amber-50/70 rounded-2xl p-5 mb-6 border border-amber-100 text-left text-xs space-y-2">
                <p className="font-black text-brand-navy">
                  {isFreeCreated
                    ? 'Plan: 30-Day Free Trial (₹0 today)'
                    : `Plan: ${createdBusiness.plan.toUpperCase()} (₹${createdBusiness.planAmount} ${createdCycleEn})`}
                </p>
                {!isFreeCreated && (
                  <p className="font-bold text-slate-600">
                    Payment Ref: {createdBusiness.paymentRef || 'Pending'}
                  </p>
                )}
                <p className="font-bold text-slate-600">
                  Reserved Permanent ID: /business/{createdBusiness.id}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {!createdBusiness.isActive && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-4 bg-green-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg flex items-center justify-center gap-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  {isFreeCreated
                    ? language === 'hi'
                      ? 'WhatsApp पर फ्री ट्रायल जल्दी चालू कराएं'
                      : 'Request Fast Free Trial Activation on WhatsApp'
                    : language === 'hi'
                      ? 'WhatsApp पर पेमेंट स्क्रीनशॉट भेजें'
                      : 'Send Payment Screenshot on WhatsApp'}
                </a>
              )}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => navigate('/merchant')}
                  className="flex-1 py-4 bg-brand-navy text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg"
                >
                  {language === 'hi' ? 'मर्चेंट पैनल खोलें' : 'Go to Merchant Panel'}
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100"
                >
                  {language === 'hi' ? 'होमपेज पर जाएं' : 'Go to Homepage'}
                </button>
              </div>
            </div>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col min-h-screen"
    >
      <main className="flex-1 bg-slate-50 py-8 md:py-14 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 text-center px-4">
            <span className="inline-flex items-center gap-1.5 bg-brand-navy text-brand-gold px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 shadow">
              <Crown className="h-3.5 w-3.5" />
              {language === 'hi'
                ? '30 दिन फ्री ट्रायल • 3, 6 या 12 महीने के पेड प्लान'
                : '30-DAY FREE TRIAL • 3, 6 OR 12 MONTH PLANS'}
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tighter uppercase italic">
              {t.registration.title}
            </h1>
            <p className="mt-3 text-slate-500 text-xs md:text-sm font-bold max-w-xl mx-auto">
              {language === 'hi'
                ? 'पहले 30 दिन ₹0 में शुरू करें या अभी पेड प्लान चुनकर तुरंत कैटेगरी लिस्टिंग व पूरा लाभ पाएं।'
                : 'Start free for 30 days with ₹0 today — or choose a paid plan to unlock Category Listing & full growth from Day 1.'}
            </p>
          </div>

          {/* Existing Owner QR Profiles */}
          {user && myBusinesses.length > 0 && (
            <div className="mb-8 bg-white rounded-3xl p-6 shadow-md border border-emerald-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-brand-navy uppercase italic text-sm flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-brand-green" />
                  {language === 'hi'
                    ? 'मेरे रजिस्टर्ड QR बिजनेस'
                    : 'My Registered QR Businesses'}
                </h3>
                <span className="text-[10px] font-bold text-slate-400">
                  {user.email}
                </span>
              </div>
              <div className="space-y-3">
                {myBusinesses.map((biz) => {
                  const bizExpired =
                    biz.paymentStatus === 'expired' ||
                    isBusinessExpired(biz.validUntil);
                  const isFreeExpired = biz.plan === 'free' && bizExpired;
                  return (
                    <div
                      key={biz.id}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-black text-sm text-brand-navy">
                            {biz.name}{' '}
                            <span className="text-[10px] text-brand-green uppercase">
                              ({biz.plan} • ₹{biz.planAmount || PLAN_PRICES[biz.plan]})
                            </span>
                          </p>
                          <p className="text-[10px] font-bold text-slate-500">
                            /business/{biz.id} •{' '}
                            {bizExpired
                              ? language === 'hi'
                                ? 'समाप्त / रुका हुआ (Expired / Paused)'
                                : 'Expired / Paused — Hidden from Directory'
                              : biz.paymentStatus === 'paid' && biz.isActive
                                ? `Active (Valid till ${biz.validUntil || 'Active'})`
                                : biz.paymentRef === FREE_TRIAL_RENEW_REF
                                  ? language === 'hi'
                                    ? 'फ्री ट्रायल रिन्यूअल पेंडिंग'
                                    : 'Free Trial Renewal Pending'
                                  : 'Payment Verification Pending'}
                          </p>
                        </div>
                        <Link
                          to={`/business/${biz.id}`}
                          className="px-4 py-2 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap"
                        >
                          {biz.isActive && !bizExpired ? 'Open QR' : 'Status'}
                        </Link>
                      </div>
                      {isFreeExpired && (
                        <FreeTrialRenewalCard business={biz} compact />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100">
            <div className="bg-brand-navy p-8 md:p-10 text-white relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-green/20 rounded-full blur-2xl -mr-16 -mt-16" />
              <h3 className="text-xl md:text-2xl font-black flex items-center gap-3 italic uppercase tracking-tighter relative z-10">
                <Building2 className="h-7 w-7 text-brand-green" />{' '}
                {t.registration.sectionTitle}
              </h3>
              <p className="text-white/70 text-xs md:text-sm mt-2 font-medium relative z-10">
                {language === 'hi'
                  ? 'प्रोफाइल सबमिशन, पेमेंट अप्रूवल और बिजनेस वेरिफिकेशन अलग-अलग चरण हैं। पेमेंट अप्रूव होने पर प्लान लाइव होता है; वेरिफाइड बैज अलग से एडमिन जाँच के बाद दिया जाता है।'
                  : 'Profile submission, payment approval, and business verification are separate steps. Your plan activates after payment approval; a Verified badge is granted only after separate Admin review.'}
              </p>
            </div>

            {!user && (
              <div className="p-6 md:p-8 bg-emerald-50/70 border-b border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <p className="font-black text-brand-navy text-sm">
                    {language === 'hi'
                      ? 'रजिस्टर करने के लिए Google से साइन इन करें'
                      : 'Sign in with Google to register your paid listing'}
                  </p>
                  <p className="text-xs text-slate-500 font-medium">
                    {language === 'hi'
                      ? 'साइन इन के बाद आप अपना प्लान चुनकर पेमेंट कर सकते हैं।'
                      : 'Sign in first so your business & payment status stays linked to your account.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-5 py-3 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4" /> Google Sign In
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                ref={errorBoxRef}
                role="alert"
                className="mx-4 sm:mx-6 mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-bold break-words whitespace-normal"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 md:p-10 space-y-6">
              {/* Step 1: Plan Selection (Free Trial + Paid Plans) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-brand-green" />
                    {language === 'hi'
                      ? '1. अपना प्लान और वैलिडिटी चुनें *'
                      : '1. Choose Your Plan & Validity *'}
                  </label>
                  <div className="inline-flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {BILLING_CYCLES.map((c) => {
                      const active = selectedCycle === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedCycle(c)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 ${
                            active
                              ? 'bg-brand-navy text-white shadow'
                              : 'text-slate-600 hover:bg-white'
                          }`}
                        >
                          <span>{getCycleShortLabel(c, language)}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[8px] font-black ${
                              active
                                ? c === '12m'
                                  ? 'bg-brand-gold text-brand-navy'
                                  : 'bg-emerald-400 text-slate-900'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {BILLING_CYCLE_DISCOUNT[c]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(
                    [
                      {
                        id: 'free' as BusinessPlan,
                        label: t.plans.free,
                        price: 0,
                        mrp: 0,
                        monthly: 0,
                        suffix: language === 'hi' ? ' / 30 दिन' : ' / 30d',
                        sub:
                          language === 'hi'
                            ? '₹0 आज • बाद में अपग्रेड'
                            : '₹0 Today • Upgrade Later',
                      },
                      {
                        id: 'starter' as BusinessPlan,
                        label: t.plans.starter,
                        price: PLAN_CYCLE_PRICES.starter[selectedCycle],
                        mrp: PLAN_CYCLE_MRP.starter[selectedCycle],
                        monthly: PLAN_CYCLE_MONTHLY.starter[selectedCycle],
                        suffix: getCycleLabel(selectedCycle, language),
                        sub:
                          language === 'hi'
                            ? 'बेसिक QR + 5 फोटो'
                            : 'Basic QR + 5 Photos',
                      },
                      {
                        id: 'premium' as BusinessPlan,
                        label: t.plans.premium,
                        price: PLAN_CYCLE_PRICES.premium[selectedCycle],
                        mrp: PLAN_CYCLE_MRP.premium[selectedCycle],
                        monthly: PLAN_CYCLE_MONTHLY.premium[selectedCycle],
                        suffix: getCycleLabel(selectedCycle, language),
                        sub:
                          language === 'hi'
                            ? 'कैटेगरी + फीचर्ड'
                            : 'Category + Featured',
                      },
                      {
                        id: 'vip' as BusinessPlan,
                        label: t.plans.vip,
                        price: PLAN_CYCLE_PRICES.vip[selectedCycle],
                        mrp: PLAN_CYCLE_MRP.vip[selectedCycle],
                        monthly: PLAN_CYCLE_MONTHLY.vip[selectedCycle],
                        suffix: getCycleLabel(selectedCycle, language),
                        sub:
                          language === 'hi'
                            ? 'टॉप रैंक + बैनर'
                            : 'Top Priority + Banner',
                      },
                    ] as const
                  ).map((p) => {
                    const active = selectedPlan === p.id;
                    const isFreeCard = p.id === 'free';
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlan(p.id)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all ${
                          active
                            ? isFreeCard
                              ? 'border-sky-500 bg-sky-50 shadow-md'
                              : 'border-brand-green bg-emerald-50/60 shadow-md'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1 gap-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-brand-navy">
                            {p.label}
                          </span>
                          {active && (
                            <CheckCircle2
                              className={`h-4 w-4 flex-shrink-0 ${
                                isFreeCard ? 'text-sky-600' : 'text-brand-green'
                              }`}
                            />
                          )}
                        </div>
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="text-xl font-black text-slate-900">
                            {p.price === 0 ? '₹0' : `₹${p.price.toLocaleString('en-IN')}`}
                          </span>
                          {p.mrp > 0 && (
                            <>
                              <span className="text-xs font-bold text-slate-400 line-through">
                                {p.mrp.toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] font-bold text-slate-700">
                                {BILLING_CYCLE_DISCOUNT[selectedCycle]}
                              </span>
                            </>
                          )}
                          <span className="text-[10px] font-bold text-slate-400">
                            {p.suffix}
                          </span>
                        </div>
                        {p.mrp > 0 && (
                          <div className="mt-1.5 inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[9px] font-bold">
                            ₹{p.monthly}/{language === 'hi' ? 'महीना' : 'mo'} •{' '}
                            {language === 'hi'
                              ? `₹${(p.mrp - p.price).toLocaleString('en-IN')} बचत`
                              : `Save ₹${(p.mrp - p.price).toLocaleString('en-IN')}`}
                            <CheckCircle2 className="h-3 w-3 fill-emerald-600 text-white" />
                          </div>
                        )}
                        <p className="text-[10px] font-bold text-slate-500 mt-1">
                          {p.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {t.registration.nameLabel} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      type="text"
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder={
                        language === 'hi'
                          ? 'जैसे: होटल लैंडमार्क'
                          : 'e.g. Hotel Landmark'
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi' ? 'कैटेगरी' : 'Category'} *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                  >
                    {VALID_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.categories[cat as keyof typeof t.categories] || cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {t.registration.phoneLabel} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Phone className="h-4 w-4" />
                    </div>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="7047100343"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {t.registration.whatsappLabel} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <ArrowRight className="h-4 w-4" />
                    </div>
                    <input
                      required
                      type="tel"
                      value={form.whatsapp}
                      onChange={(e) =>
                        setForm({ ...form, whatsapp: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="7047100343"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 cursor-pointer hover:border-emerald-300 transition-colors">
                <input
                  type="checkbox"
                  checked={Boolean(form.hidePhone)}
                  onChange={(e) =>
                    setForm({ ...form, hidePhone: e.target.checked })
                  }
                  className="mt-1 h-4 w-4 rounded accent-emerald-600 flex-shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-brand-navy">
                    {language === 'hi'
                      ? 'अपना नंबर विज्ञापन में छुपाएं — सिर्फ OLX जैसा चैट ऑप्शन दिखाएं'
                      : 'Hide my phone number on ad — Show Chat Only (OLX Style)'}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-900 mt-0.5 leading-snug">
                    {language === 'hi'
                      ? 'आपका फोन नंबर केवल एडमिन वेरिफिकेशन के लिए सुरक्षित रहेगा। ग्राहक बिना नंबर देखे वेबसाइट की चैट से आपसे संपर्क करेंगे।'
                      : 'Your phone number stays private for admin verification only. Customers will contact you directly through Scan Bhilai in-app Chat without seeing your number.'}
                  </p>
                </div>
              </label>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest ml-1">
                    {language === 'hi'
                      ? 'पूरा पता / लैंडमार्क (मकान/प्लॉट, सड़क, एरिया, पिनकोड) *'
                      : 'Full Street Address / Landmark (Plot/Shop, Area, Pincode) *'}
                  </label>
                  <div className="relative">
                    <div className="absolute top-4 left-0 pl-4 flex items-center pointer-events-none text-brand-green">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={form.address}
                      onChange={(e) =>
                        setForm({ ...form, address: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="e.g. Plot No. 12, Near St. Thomas College, Kailash Nagar, Bhilai - 490006, CG"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi' ? 'खुलने का समय' : 'Timings'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Clock className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      value={form.timings}
                      onChange={(e) =>
                        setForm({ ...form, timings: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="10:00 AM - 9:00 PM"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {t.registration.mapsLabel}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <input
                      type="url"
                      value={form.location}
                      onChange={(e) => {
                        setForm({ ...form, location: e.target.value });
                        setLocationStatus('');
                        setLocationError('');
                      }}
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="https://maps.google.com/..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={locatingGps}
                      onClick={handleUseCurrentLocation}
                      className="flex items-center justify-center gap-1.5 px-3 py-3 bg-brand-navy text-white rounded-xl font-black text-[10px] uppercase tracking-wider hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      {locatingGps ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin flex-shrink-0" />
                      ) : (
                        <LocateFixed className="h-3.5 w-3.5 flex-shrink-0" />
                      )}
                      <span>
                        {locatingGps
                          ? language === 'hi'
                            ? 'खोज रहा है...'
                            : 'Locating...'
                          : language === 'hi'
                            ? 'करंट लोकेशन'
                            : 'Use Current Location'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLocationError('');
                        setIsMapPickerOpen(true);
                      }}
                      className="flex items-center justify-center gap-1.5 px-3 py-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-emerald-100 active:scale-[0.98] transition-all"
                    >
                      <MapIcon className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>
                        {language === 'hi' ? 'मैप पर चुनें' : 'Pick on Map'}
                      </span>
                    </button>
                  </div>

                  {locationStatus && (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                        <span className="truncate">{locationStatus}</span>
                      </span>
                      {safeExternalUrl(form.location) && (
                        <a
                          href={safeExternalUrl(form.location) || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 hover:underline flex-shrink-0"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {locationError && (
                    <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-snug">
                      {locationError}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi'
                      ? 'कवर फोटो (URL या फोन से अपलोड)'
                      : 'Cover Image (URL or Upload)'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      inputMode="url"
                      value={isDataImage ? '' : form.image}
                      onChange={(e) => {
                        setForm({ ...form, image: e.target.value });
                        setUploadedInfo(null);
                        setUploadError('');
                      }}
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder={
                        isDataImage
                          ? language === 'hi'
                            ? 'फोन की फोटो चुनी गई (URL बदलने के लिए हटाएं)'
                            : 'Phone photo selected (click X to use URL)'
                          : 'https://images.unsplash.com/...'
                      }
                    />
                  </div>

                  {/* Hidden native mobile camera & gallery inputs */}
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleCoverFileSelect}
                    className="hidden"
                    aria-label={language === 'hi' ? 'कैमरा से फोटो खींचें' : 'Take Photo'}
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverFileSelect}
                    className="hidden"
                    aria-label={language === 'hi' ? 'गैलरी से चुनें' : 'Choose from Gallery'}
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => triggerCoverPicker('camera')}
                      className="flex items-center justify-center gap-2 px-3 py-3 bg-brand-navy text-white rounded-xl font-black text-[10px] uppercase tracking-wider hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      <Camera className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{language === 'hi' ? 'फोटो खींचें' : 'Take Photo'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => triggerCoverPicker('gallery')}
                      className="flex items-center justify-center gap-2 px-3 py-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-emerald-100 active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{language === 'hi' ? 'गैलरी से चुनें' : 'Choose Gallery'}</span>
                    </button>
                  </div>

                  {/* Manual 1-Click Ad Banner Generator */}
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={handleManualGenerateBanner}
                    className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-gradient-to-r from-brand-navy via-emerald-900 to-emerald-700 text-white border border-amber-400/70 rounded-xl font-black text-[10px] sm:text-[11px] uppercase tracking-wider shadow-sm hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                    <span>
                      {language === 'hi'
                        ? '✨ Auto-Generate Ad Banner (16:9)'
                        : '✨ Auto-Generate Ad Banner'}
                    </span>
                  </button>

                  {form.image && (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video w-full">
                      <img
                        src={form.image}
                        alt={language === 'hi' ? 'कवर फोटो प्रीव्यू' : 'Cover preview'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {uploadingImage && (
                        <div className="absolute inset-0 bg-brand-navy/70 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-white">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span className="text-[10px] font-black uppercase tracking-wider">
                            {language === 'hi' ? 'फोटो चेक व सेट हो रही है...' : 'Checking & optimizing photo...'}
                          </span>
                        </div>
                      )}
                      {isDataImage && !uploadingImage && (
                        <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow">
                          <CheckCircle2 className="h-3 w-3" />
                          {bannerFallback
                            ? language === 'hi'
                              ? `ऐड बैनर तैयार • 800×450 (~${uploadedInfo?.approxKb || 0} KB)`
                              : `Ad Banner • 800×450 (~${uploadedInfo?.approxKb || 0} KB)`
                            : uploadedInfo
                              ? language === 'hi'
                                ? `तैयार • ${uploadedInfo.width}×${uploadedInfo.height} (~${uploadedInfo.approxKb} KB)`
                                : `Ready • ${uploadedInfo.width}×${uploadedInfo.height} (~${uploadedInfo.approxKb} KB)`
                              : language === 'hi'
                                ? 'फोटो तैयार'
                                : 'Photo Ready'}
                        </span>
                      )}
                      {isDataImage && !uploadingImage && (
                        <button
                          type="button"
                          onClick={handleClearUploadedCover}
                          className="absolute top-2 right-2 h-7 w-7 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow hover:bg-white"
                          aria-label={language === 'hi' ? 'फोटो हटाएं' : 'Remove uploaded photo'}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {bannerNotice && (
                    <div className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 leading-snug space-y-2">
                      <p className="break-words whitespace-normal">{bannerNotice}</p>
                      {bannerFallback?.originalDataUrl && (
                        <button
                          type="button"
                          onClick={handleUseOriginalAnyway}
                          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-brand-navy underline decoration-emerald-600 hover:text-emerald-700"
                        >
                          {language === 'hi'
                            ? 'Use Original Image Anyway (अपनी ओरिजिनल फोटो रखें)'
                            : 'Use Original Image Anyway'}
                        </button>
                      )}
                    </div>
                  )}

                  {uploadError && (
                    <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-snug break-words whitespace-normal">
                      {uploadError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi'
                      ? 'स्पेशल ऑफर / कूपन (वैकल्पिक)'
                      : 'Special Offer / Coupon (Optional)'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Tag className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      value={form.offerTitle}
                      onChange={(e) =>
                        setForm({ ...form, offerTitle: e.target.value })
                      }
                      placeholder="e.g. Scan Bhilai dikhane par 10% chhoot ya Chai ke saath Samosa free"
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi'
                      ? 'ऑफर बैज (वैकल्पिक)'
                      : 'Offer Badge (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.offerBadge}
                    onChange={(e) =>
                      setForm({ ...form, offerBadge: e.target.value })
                    }
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-medium text-sm"
                    placeholder="e.g. 10% OFF / FREE"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                  {t.registration.aboutLabel} (English)
                </label>
                <div className="relative">
                  <div className="absolute top-4 left-4 text-slate-400">
                    <Info className="h-4 w-4" />
                  </div>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                    placeholder="Describe your services, offers, etc."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                  {t.registration.aboutLabel} (Hindi)
                </label>
                <textarea
                  rows={2}
                  value={form.descriptionHi}
                  onChange={(e) =>
                    setForm({ ...form, descriptionHi: e.target.value })
                  }
                  className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                  placeholder="अपनी सेवाओं, ऑफर्स आदि का विवरण दें"
                />
              </div>

              {/* Promotional Video (YouTube Link) — Starter, Premium & VIP only */}
              {selectedCaps.video ? (
                <div className="space-y-2.5 p-5 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-rose-500" />
                      {language === 'hi'
                        ? 'प्रमोशनल वीडियो (YouTube URL — वैकल्पिक)'
                        : 'Promotional Video (YouTube URL — Optional)'}
                    </label>
                    <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {selectedPlan.toUpperCase()}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="url"
                      value={form.videoUrl}
                      onChange={(e) =>
                        setForm({ ...form, videoUrl: e.target.value })
                      }
                      placeholder="https://youtube.com/watch?v=... | youtu.be/... | /shorts/..."
                      className="w-full pl-4 pr-10 py-3.5 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green font-bold text-sm text-slate-800"
                    />
                    {form.videoUrl && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, videoUrl: '' })}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
                        aria-label="Clear video URL"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {form.videoUrl.trim() && (
                    extractedVideoId && previewVideoEmbed ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            {language === 'hi'
                              ? 'YouTube वीडियो लिंक तैयार'
                              : 'Valid YouTube link detected'}
                          </span>
                          <span className="font-mono text-[10px] text-emerald-700">
                            ID: {extractedVideoId}
                          </span>
                        </div>
                        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-inner">
                          <iframe
                            src={previewVideoEmbed}
                            title="YouTube video preview"
                            className="w-full h-full"
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        {language === 'hi'
                          ? 'कृपया सही YouTube लिंक पेस्ट करें (watch?v=, youtu.be/, या /shorts/)'
                          : 'Please enter a valid YouTube link (watch?v=, youtu.be/, or /shorts/).'}
                      </p>
                    )
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 flex items-center gap-2.5 text-xs font-bold text-slate-500">
                  <Lock className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>
                    {language === 'hi'
                      ? 'प्रमोशनल YouTube वीडियो सुविधा Starter, Premium और VIP प्लान में उपलब्ध है (Free Trial में लॉक है)।'
                      : 'Promotional YouTube Video is locked on Free Trial — available on Starter, Premium, and VIP plans.'}
                  </span>
                </div>
              )}

              {/* Optional Collapsible Media / Social Section */}
              {selectedPlan !== 'free' && (
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => setShowExtras((v) => !v)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left"
                  >
                    <div>
                      <p className="text-xs font-black text-brand-navy uppercase tracking-wider">
                        {language === 'hi'
                          ? 'अतिरिक्त फोटो और सोशल लिंक (वैकल्पिक)'
                          : 'More Photos & Social Links (Optional)'}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                        {language === 'hi'
                          ? `आपके प्लान में कुल ${selectedCaps.totalPhotos} फोटो शामिल हैं`
                          : `Up to ${selectedCaps.totalPhotos} total photos included in ${selectedPlan.toUpperCase()}`}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-slate-400 transition-transform ${
                        showExtras ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showExtras && (
                    <div className="px-5 pb-5 space-y-4 border-t border-slate-200 pt-4 bg-white">
                      {selectedCaps.maxExtraPhotos > 0 && (
                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                            {language === 'hi'
                              ? `गैलरी फोटो लिंक (हर लाइन में 1 लिंक, अधिकतम ${selectedCaps.maxExtraPhotos})`
                              : `Extra Gallery Photo URLs (1 per line, max ${selectedCaps.maxExtraPhotos})`}
                          </label>
                          <textarea
                            rows={3}
                            value={galleryText}
                            onChange={(e) => setGalleryText(e.target.value)}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                          />
                        </div>
                      )}

                      {selectedCaps.social && (
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                              Instagram
                            </label>
                            <input
                              type="url"
                              value={form.instagramUrl}
                              onChange={(e) =>
                                setForm({ ...form, instagramUrl: e.target.value })
                              }
                              placeholder="https://instagram.com/..."
                              className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                              Facebook
                            </label>
                            <input
                              type="url"
                              value={form.facebookUrl}
                              onChange={(e) =>
                                setForm({ ...form, facebookUrl: e.target.value })
                              }
                              placeholder="https://facebook.com/..."
                              className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                              YouTube
                            </label>
                            <input
                              type="url"
                              value={form.youtubeUrl}
                              onChange={(e) =>
                                setForm({ ...form, youtubeUrl: e.target.value })
                              }
                              placeholder="https://youtube.com/..."
                              className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {selectedCaps.banner && (
                        <div>
                          <label className="text-[10px] font-black uppercase text-amber-600 tracking-widest">
                            VIP Home Banner URL
                          </label>
                          <input
                            type="url"
                            value={form.bannerUrl}
                            onChange={(e) =>
                              setForm({ ...form, bannerUrl: e.target.value })
                            }
                            placeholder="https://images.unsplash.com/..."
                            className="w-full mt-1 px-4 py-3 bg-amber-50/50 border border-amber-200 rounded-xl font-bold text-sm"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Optional Verified & Trusted Badge Add-on (₹499/Year) */}
              <div className="bg-emerald-50/80 border-2 border-emerald-200 rounded-3xl p-5 sm:p-6 space-y-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedBadgeRequested}
                    onChange={(e) => setVerifiedBadgeRequested(e.target.checked)}
                    className="mt-0.5 h-5 w-5 rounded border-emerald-400 text-brand-green focus:ring-brand-green flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-brand-navy text-sm flex items-center gap-1.5">
                        <BadgeCheck className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        Add Verified &amp; Trusted Badge (₹{VERIFIED_BADGE_ADDON_PRICE}/year - Physical/Document Verification)
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase">
                        +₹{VERIFIED_BADGE_ADDON_PRICE}/yr
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-600 mt-1">
                      Optional add-on. Submit your GST/Registration number or upload a Shop/GST photo (compressed free in-browser). Admin reviews &amp; enables the green Verified Tick in 1 click.
                    </p>
                    <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2">
                      {language === 'hi'
                        ? 'अस्वीकरण (Disclaimer): Verified Badge पेमेंट या फोटो अपलोड करते ही अपने-आप नहीं मिलेगा। यह बैज केवल दस्तावेज़ों की जाँच और Admin approval के बाद ही दिया जाएगा।'
                        : 'Disclaimer: The Verified & Trusted Badge is granted strictly after physical/document verification and manual Admin approval (not automatically upon payment).'}
                    </p>
                  </div>
                </label>

                {verifiedBadgeRequested && (
                  <div className="bg-white rounded-2xl p-4 border border-emerald-200 space-y-3">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                        GST / Shop Registration Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={verificationDocNumber}
                        onChange={(e) => setVerificationDocNumber(e.target.value)}
                        placeholder="e.g. 22AAAAA0000A1Z5 or Gumasta / Udyam No."
                        className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                        Shop / GST Document Photo (Optional • Zero Storage Cost)
                      </label>
                      <input
                        ref={verifCamRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleVerifDocUpload}
                        className="hidden"
                      />
                      <input
                        ref={verifGalRef}
                        type="file"
                        accept="image/*"
                        onChange={handleVerifDocUpload}
                        className="hidden"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={verifUploading}
                          onClick={() => verifCamRef.current?.click()}
                          className="py-2.5 px-3 bg-brand-navy text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                        >
                          <Camera className="h-3.5 w-3.5" /> Take Photo
                        </button>
                        <button
                          type="button"
                          disabled={verifUploading}
                          onClick={() => verifGalRef.current?.click()}
                          className="py-2.5 px-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                        >
                          <Upload className="h-3.5 w-3.5" /> Upload Proof
                        </button>
                      </div>
                      {verifUploading && (
                        <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Compressing proof image...
                        </p>
                      )}
                      {verificationDocImage && !verifUploading && (
                        <div className="flex items-center gap-3 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200">
                          <img
                            src={verificationDocImage}
                            alt="Verification proof preview"
                            className="w-14 h-14 rounded-lg object-cover border border-emerald-300"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-emerald-800 truncate">
                              {verifInfo || 'Proof photo ready'}
                            </p>
                            <p className="text-[10px] font-bold text-slate-500">
                              Visible to Admin for 1-click verification review.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setVerificationDocImage('');
                              setVerifInfo('');
                            }}
                            className="p-1.5 rounded-full bg-white text-slate-600 border border-slate-200"
                            aria-label="Remove proof photo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      {verifError && (
                        <p className="text-[11px] font-bold text-rose-700">{verifError}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Free Trial Info OR Paid UPI QR Section */}
              {selectedPlan === 'free' ? (
                <div className="bg-gradient-to-br from-sky-600 to-brand-navy text-white rounded-3xl p-6 md:p-8 space-y-4">
                  <span className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                    <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
                    {language === 'hi'
                      ? 'आज कोई पेमेंट नहीं • ₹0 फ्री ट्रायल'
                      : 'NO PAYMENT TODAY • ₹0 FREE TRIAL'}
                  </span>
                  <h4 className="text-lg md:text-xl font-black uppercase italic">
                    {language === 'hi'
                      ? '30 दिन बिल्कुल फ्री में आज़माएं!'
                      : 'Try Everything Basic Free for 30 Days!'}
                  </h4>
                  <p className="text-xs md:text-sm text-white/85 leading-relaxed">
                    {language === 'hi'
                      ? 'अभी आपको कोई UPI पेमेंट या UTR डालने की ज़रूरत नहीं है। एडमिन अप्रूव होते ही आपका परमानेंट QR चालू हो जाएगा। 30 दिन बाद आप अपनी सुविधा से 3 महीने (10% छूट), 6 महीने (15% छूट) या 1 साल (25% छूट) में अपग्रेड कर सकते हैं।'
                      : 'No UPI payment or UTR is needed today. Your permanent QR activates after quick Admin verification. After 30 days, upgrade to 3 Months (10% off), 6 Months (15% off), or 1 Year (25% off) without changing your QR.'}
                  </p>

                  {/* 90-Day Cooldown Block OR 2 WhatsApp Share Unlock Progress System */}
                  {isFreeTrialBlockedByCooldown && freeTrialCooldown.unlockDate ? (
                    <div className="bg-amber-500/20 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3 text-white">
                      <p className="text-xs font-black uppercase tracking-wider text-amber-200 flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        {language === 'hi'
                          ? '90-दिन का फ्री ट्रायल कूलडाउन सक्रिय'
                          : '90-Day Free Trial Cooldown Active'}
                      </p>
                      <p className="text-xs sm:text-sm font-bold leading-relaxed">
                        {getFreeTrialActiveCooldownBlockMessage(
                          freeTrialCooldown.unlockDate,
                          freeTrialCooldown.source || 'account',
                          language
                        )}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(['starter', 'premium', 'vip'] as BusinessPlan[]).map(
                          (upgradePlan) => (
                            <button
                              key={upgradePlan}
                              type="button"
                              onClick={() => setSelectedPlan(upgradePlan)}
                              className="px-4 py-2 rounded-xl bg-white text-brand-navy font-black text-[10px] uppercase tracking-wider hover:bg-emerald-50 shadow"
                            >
                              {language === 'hi'
                                ? `${upgradePlan.toUpperCase()} प्लान चुनें`
                                : `Switch to ${upgradePlan.toUpperCase()}`}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ) : (
                  <div className="bg-white/10 border border-white/20 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                        {freeTrialShares >= FREE_TRIAL_SHARE_TARGET
                          ? language === 'hi'
                            ? `बधाई हो! आपका 30-Day Free Trial अनलॉक हो गया (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`
                            : `Unlocked! Your 30-Day Free Trial is ready to submit (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`
                          : language === 'hi'
                            ? `फ्री ट्रायल अनलॉक करने के लिए Scan Bhilai को कम से कम ${FREE_TRIAL_SHARE_TARGET} लोगों या ग्रुप्स में WhatsApp पर शेयर करें (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`
                            : `Free Trial unlock karne ke liye Scan Bhilai ko kam se kam ${FREE_TRIAL_SHARE_TARGET} logon ya groups mein WhatsApp par share karein (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`}
                      </p>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black whitespace-nowrap ${
                          freeTrialShares >= FREE_TRIAL_SHARE_TARGET
                            ? 'bg-emerald-500 text-white'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        {freeTrialShares}/{FREE_TRIAL_SHARE_TARGET}
                      </span>
                    </div>

                    <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full transition-all duration-300 ${
                          ['w-0', 'w-1/2', 'w-full'][freeTrialShares] || 'w-0'
                        }`}
                      />
                    </div>

                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleFreeTrialShareClick}
                      className="w-full py-3.5 px-4 bg-green-500 hover:bg-green-600 active:scale-[0.98] text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-lg flex items-center justify-center gap-2 transition-all"
                    >
                      <Share2 className="h-4 w-4" />
                      {freeTrialShares >= FREE_TRIAL_SHARE_TARGET
                        ? language === 'hi'
                          ? `WhatsApp पर और शेयर करें (${FREE_TRIAL_SHARE_TARGET}/${FREE_TRIAL_SHARE_TARGET} पूरा)`
                          : `Share Again on WhatsApp (${FREE_TRIAL_SHARE_TARGET}/${FREE_TRIAL_SHARE_TARGET} Completed)`
                        : `Share on WhatsApp (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET})`}
                    </a>

                    {freeTrialShares >= FREE_TRIAL_SHARE_TARGET && (
                      <p className="text-[11px] font-bold text-emerald-200 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                        {language === 'hi'
                          ? 'अब आप नीचे "Submit Free Trial Listing" बटन दबाकर फॉर्म सबमिट कर सकते हैं।'
                          : 'You can now click "Submit Free Trial Listing" below.'}
                      </p>
                    )}
                  </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-brand-gold">
                        <Lock className="h-3.5 w-3.5" />
                        {language === 'hi' ? 'पेमेंट अनिवार्य है' : 'PAID ACTIVATION'}
                      </span>
                      <div className="flex items-baseline gap-2 flex-wrap mt-1">
                        <h4 className="text-xl font-black uppercase italic">
                          ₹{planPrice.toLocaleString('en-IN')}
                        </h4>
                        <span className="text-sm font-bold text-white/45 line-through">
                          {planMrp.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs font-bold text-emerald-300">
                          {BILLING_CYCLE_DISCOUNT[selectedCycle]}
                        </span>
                        <span className="text-[10px] font-bold text-white/60 uppercase">
                          {getCycleLabel(selectedCycle, language)}
                        </span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded text-[10px] font-bold">
                        {language === 'hi'
                          ? `₹${(planMrp - planPrice).toLocaleString('en-IN')} की बचत लागू`
                          : `You save ₹${(planMrp - planPrice).toLocaleString('en-IN')}`}
                        <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-400 text-slate-900" />
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-brand-green text-white rounded-full text-[10px] font-black uppercase tracking-widest w-fit">
                      {selectedPlan.toUpperCase()} • {getCycleShortLabel(selectedCycle, language)}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="bg-white p-3.5 rounded-2xl flex-shrink-0">
                      <QRCodeSVG value={upiUri} size={120} level="M" />
                    </div>
                    <div className="space-y-2 text-xs text-white/85 flex-1">
                      <p className="font-black text-white text-sm flex items-center gap-1.5">
                        <IndianRupee className="h-4 w-4 text-brand-green" />
                        {language === 'hi'
                          ? `UPI से ₹${planPrice.toLocaleString('en-IN')} पेमेंट करें:`
                          : `Scan UPI QR or Pay ₹${planPrice.toLocaleString('en-IN')} to activate:`}
                      </p>
                      <p className="font-bold">
                        Payee Name:{' '}
                        <span className="text-emerald-300">{activePayeeName}</span>
                      </p>
                      <p className="font-bold">
                        UPI ID:{' '}
                        <span className="text-emerald-300">{activeUpiId}</span>
                      </p>
                      <p className="font-bold">
                        PhonePe / GPay / WhatsApp:{' '}
                        <span className="text-emerald-300">
                          +91 {masterSettings.paymentPhone || '7047100343'}
                        </span>
                      </p>
                      <a
                        href={upiUri}
                        className="inline-flex items-center justify-center gap-2 mt-1 px-4 py-2.5 bg-brand-green hover:bg-emerald-600 text-white rounded-xl font-black text-[11px] uppercase tracking-wider shadow transition-all"
                      >
                        <QrCode className="h-4 w-4" />
                        Pay via UPI App (GPay / PhonePe / Paytm)
                      </a>
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        {language === 'hi'
                          ? 'पेमेंट करने के बाद नीचे Transaction ID / UTR नंबर डालें। एडमिन पेमेंट कन्फर्म करते ही आपका परमानेंट QR लाइव हो जाएगा।'
                          : 'After paying, enter your UPI Transaction / UTR ID below. Admin will verify payment and activate your permanent QR.'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-white/60 tracking-widest">
                      {language === 'hi'
                        ? 'UPI Transaction ID / UTR नंबर *'
                        : 'UPI Transaction ID / UTR Reference *'}
                    </label>
                    <input
                      required={!isAdmin}
                      type="text"
                      value={form.paymentRef}
                      onChange={(e) =>
                        setForm({ ...form, paymentRef: e.target.value })
                      }
                      className="w-full mt-2 px-4 py-3.5 bg-white/10 border border-white/20 rounded-xl font-bold text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-brand-green"
                      placeholder={
                        language === 'hi'
                          ? 'जैसे: UTR 432198765432 या WhatsApp पेमेंट'
                          : 'e.g. UTR 432198765432'
                      }
                    />
                  </div>
                </div>
              )}

              {(selectedPlan !== 'free' || verifiedBadgeRequested) && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowUpiModal(true)}
                    className="w-full py-4 px-5 bg-brand-navy hover:bg-slate-800 active:scale-[0.99] text-white rounded-2xl font-black uppercase tracking-wider text-xs md:text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <QrCode className="h-5 w-5" />
                    <span>Pay via UPI (Dynamic QR) • ₹{totalPayable.toLocaleString('en-IN')}</span>
                  </button>
                  <a
                    href={checkoutWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-4 px-5 bg-green-600 hover:bg-green-700 active:scale-[0.99] text-white rounded-2xl font-black uppercase tracking-wider text-xs md:text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>Activate via WhatsApp / UPI</span>
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || uploadingImage || verifUploading || !isFreeTrialUnlocked}
                className={`w-full py-5 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs md:text-sm shadow-xl hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3 italic disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 ${
                  selectedPlan === 'free'
                    ? isFreeTrialUnlocked
                      ? 'bg-sky-600 shadow-sky-900/20'
                      : 'bg-slate-400 shadow-none'
                    : 'bg-brand-green shadow-emerald-900/20'
                }`}
              >
                {submitting && <Loader2 className="h-5 w-5 animate-spin flex-shrink-0" />}
                {submitting
                  ? language === 'hi'
                    ? 'सेव हो रहा है...'
                    : 'Submitting...'
                  : isFreeTrialBlockedByCooldown
                    ? language === 'hi'
                      ? '90-दिन कूलडाउन सक्रिय — पेड प्लान चुनें'
                      : 'Free Trial Cooldown Active — Choose Paid Plan'
                    : selectedPlan === 'free' && !isFreeTrialUnlocked
                      ? `Unlock Free Trial (${freeTrialShares}/${FREE_TRIAL_SHARE_TARGET} WhatsApp Shares)`
                    : user
                      ? selectedPlan === 'free'
                        ? verifiedBadgeRequested
                          ? `Submit Free Trial + Verified Badge (₹${totalPayable.toLocaleString('en-IN')})`
                          : 'Submit Free Trial Listing'
                        : language === 'hi'
                          ? `₹${totalPayable.toLocaleString('en-IN')} (${getCycleShortLabel(selectedCycle, 'hi')}) के साथ सबमिट करें`
                          : `Submit Paid Listing (₹${totalPayable.toLocaleString('en-IN')} • ${getCycleShortLabel(selectedCycle, 'en')})`
                      : language === 'hi'
                        ? 'Google से लॉगिन करके सबमिट करें'
                        : 'Sign In & Continue'}{' '}
                {!submitting && <ArrowRight className="h-5 w-5 flex-shrink-0" />}
              </button>
            </form>
          </div>

          <div className="mt-12 flex items-center justify-center gap-4 text-slate-400">
            <div className="h-[1px] flex-1 bg-slate-200" />
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em]">
                {t.secureNetwork}
              </span>
            </div>
            <div className="h-[1px] flex-1 bg-slate-200" />
          </div>
        </div>
      </main>

      <MapLocationPickerModal
        isOpen={isMapPickerOpen}
        initialCoords={parseCoordsFromMapsUrl(form.location)}
        language={language}
        onClose={() => setIsMapPickerOpen(false)}
        onConfirm={handleMapLocationConfirm}
      />

      <UpiPaymentModal
        isOpen={showUpiModal}
        onClose={() => setShowUpiModal(false)}
        title={`${selectedPlan === 'free' ? 'Free Trial' : `${selectedPlan.toUpperCase()} (${getCycleShortLabel(selectedCycle, 'en')})`}${
          verifiedBadgeRequested ? ' + Verified Badge' : ''
        }`}
        amount={totalPayable}
        note={`ScanBhilai ${selectedPlan.toUpperCase()} ${selectedCycle.toUpperCase()}${verifiedBadgeRequested ? '+VERIF' : ''}`}
        upiId={activeUpiId}
        payeeName={activePayeeName}
        adminPhone={masterSettings.paymentPhone || '7047100343'}
        businessName={form.name.trim() || undefined}
        initialUtr={form.paymentRef}
        onUtrConfirm={(utr) => {
          setForm((prev) => ({ ...prev, paymentRef: utr }));
          setShowUpiModal(false);
        }}
      />

      <Footer />
    </motion.div>
  );
};

export default RegisterBusiness;
