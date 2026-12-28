import React, { useState, useMemo, useEffect, useRef } from 'react';
import Footer from '../components/Footer';
import QrShareModal from '../components/QrShareModal';
import PlanTierBreakdown from '../components/PlanTierBreakdown';
import PlanComparisonTable from '../components/PlanComparisonTable';
import VipBannerCarousel from '../components/VipBannerCarousel';
import WeeklyQuizSection from '../components/WeeklyQuizSection';
import ShareCopyButtons from '../components/ShareCopyButtons';
import StartChatButton from '../components/StartChatButton';
import ReportModal from '../components/ReportModal';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  getPlanCapabilities,
  isBusinessPubliclyLive,
  sortBusinessesByPlan,
} from '../utils/planFeatures';
import { trackBusinessEvent } from '../utils/leadTracker';
import { getDisplayAddress } from '../utils/locationHelpers';
import { fetchPublicOffers, fetchPublicJobs, fetchSavedItems, toggleSavedItem } from '../utils/platformApi';
import {
  fetchAllBusinessLikeCounts,
  fetchBusinessLikesForOwner,
  toggleBusinessLike,
} from '../utils/likesApi';
import { DEFAULT_QUIZ_SETTINGS, fetchQuizSettings } from '../utils/monetizationApi';
import {
  ACCOUNT_ROLE_EVENT,
  readLocalSavedShops,
  toggleLocalSavedShop,
} from '../utils/customerStorage';
import { LocalOffer, JobListing, QuizSettings } from '../types';
import {
  Briefcase,
  Building2,
  Crown,
  Megaphone,
  MessageSquarePlus,
  Tag,
  Handshake,
  Search,
  Home as HomeIcon,
  Hotel,
  Settings,
  ShoppingBag,
  Wrench,
  GraduationCap,
  Stethoscope,
  Smartphone,
  Truck,
  Plus,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Zap,
  Users,
  Phone,
  MapPin,
  QrCode,
  CheckCircle,
  Utensils,
  Camera,
  Dumbbell,
  Car,
  Sparkles,
  Star,
  Store,
  MessageSquare,
  Heart,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Flag,
  Ban,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Business,
  BillingCycle,
  BILLING_CYCLES,
  BILLING_CYCLE_DISCOUNT,
  PLAN_CYCLE_PRICES,
  PLAN_CYCLE_MRP,
  PLAN_CYCLE_MONTHLY,
  getCycleLabel,
  getCycleShortLabel,
} from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';

const Home: React.FC = () => {
  const { t, language } = useLanguage();
  const { businesses, masterSettings, realBusinessCount, user, isAdmin, signInWithGoogle } = useBusinesses();
  const { blocked, isBlocked } = useBlockedUgc(user?.uid);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [masterFilterCategory, setMasterFilterCategory] = useState<string>('all');
  const [previewQrBusiness, setPreviewQrBusiness] = useState<Business | null>(null);
  const [reportBiz, setReportBiz] = useState<Business | null>(null);
  const [blockNotice, setBlockNotice] = useState('');
  const [showCategoryQr, setShowCategoryQr] = useState(false);
  const categorySliderRef = useRef<HTMLDivElement>(null);
  const scrollCategorySlider = (dir: 'left' | 'right') => {
    const el = categorySliderRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -280 : 280, behavior: 'smooth' });
  };
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('3m');
  const [liveOffers, setLiveOffers] = useState<LocalOffer[]>([]);
  const [liveJobs, setLiveJobs] = useState<JobListing[]>([]);
  const [quizSettings, setQuizSettings] = useState<QuizSettings>(DEFAULT_QUIZ_SETTINGS);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [unseenLikeCounts, setUnseenLikeCounts] = useState<Record<string, number>>({});
  const [savedBizIds, setSavedBizIds] = useState<string[]>(() =>
    readLocalSavedShops()
      .filter((s) => s.itemType === 'business')
      .map((s) => s.itemId)
  );

  useEffect(() => {
    void fetchPublicOffers(6).then(setLiveOffers);
    void fetchPublicJobs(4).then(setLiveJobs);
    void fetchQuizSettings().then(setQuizSettings);
    void fetchAllBusinessLikeCounts().then(setLikeCounts);
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setUnseenLikeCounts({});
      return;
    }
    const owned = businesses.filter((b) => isAdmin || b.ownerId === user.uid);
    if (owned.length === 0) return;
    let active = true;
    void Promise.all(
      owned.slice(0, 20).map(async (b) => {
        const list = await fetchBusinessLikesForOwner(b.id);
        return [b.id, list.filter((x) => !x.seenByOwner).length] as const;
      })
    ).then((pairs) => {
      if (!active) return;
      const map: Record<string, number> = {};
      for (const [id, unseen] of pairs) {
        if (unseen > 0) map[id] = unseen;
      }
      setUnseenLikeCounts(map);
    });
    return () => {
      active = false;
    };
  }, [user?.uid, isAdmin, businesses.length]);

  useEffect(() => {
    const syncLocal = () => {
      setSavedBizIds(
        readLocalSavedShops()
          .filter((s) => s.itemType === 'business')
          .map((s) => s.itemId)
      );
    };
    window.addEventListener(ACCOUNT_ROLE_EVENT, syncLocal);
    window.addEventListener('storage', syncLocal);
    return () => {
      window.removeEventListener(ACCOUNT_ROLE_EVENT, syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    void fetchSavedItems(user.uid)
      .then((items) => {
        const cloudIds = items
          .filter((i) => i.itemType === 'business')
          .map((i) => i.itemId);
        const localIds = readLocalSavedShops()
          .filter((s) => s.itemType === 'business')
          .map((s) => s.itemId);
        setSavedBizIds(Array.from(new Set([...localIds, ...cloudIds])));
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleToggleSaveBiz = async (
    e: React.MouseEvent,
    bus: Business
  ) => {
    e.stopPropagation();
    if (!user?.uid) {
      setBlockNotice(
        language === 'hi'
          ? 'लाइक करने के लिए कृपया पहले Google से लॉगिन करें।'
          : 'Please sign in with Google to like this ad.'
      );
      window.setTimeout(() => setBlockNotice(''), 3000);
      try {
        await signInWithGoogle();
      } catch {
        // User cancelled sign-in
      }
      return;
    }
    const payload = {
      itemType: 'business' as const,
      itemId: bus.id,
      title: bus.name,
      subtitle: bus.address || bus.category,
      image: bus.bannerUrl || bus.image || '',
    };
    try {
      const result = await toggleBusinessLike({
        businessId: bus.id,
        businessOwnerId: bus.ownerId || 'system',
      });
      setLikeCounts((prev) => ({ ...prev, [bus.id]: result.count }));
      setSavedBizIds((prev) =>
        result.liked
          ? Array.from(new Set([...prev, bus.id]))
          : prev.filter((id) => id !== bus.id)
      );
      const localNow = toggleLocalSavedShop(payload);
      if (localNow !== result.liked) {
        toggleLocalSavedShop(payload);
      }
      void toggleSavedItem(user.uid, payload).catch(() => {});
    } catch {
      setBlockNotice(
        language === 'hi'
          ? 'लाइक अपडेट नहीं हो सका। कृपया दोबारा प्रयास करें।'
          : 'Could not update like. Please try again.'
      );
      window.setTimeout(() => setBlockNotice(''), 3000);
    }
  };

  const categories = [
    { id: 'property', icon: <HomeIcon className="h-5 w-5" />, label: t.categories.property, color: 'bg-indigo-900' },
    { id: 'hotels', icon: <Hotel className="h-5 w-5" />, label: t.categories.hotels, color: 'bg-blue-800' },
    { id: 'industrial', icon: <Settings className="h-5 w-5" />, label: t.categories.industrial, color: 'bg-slate-700' },
    { id: 'shops', icon: <ShoppingBag className="h-5 w-5" />, label: t.categories.shops, color: 'bg-pink-600' },
    { id: 'repair', icon: <Wrench className="h-5 w-5" />, label: t.categories.repair, color: 'bg-emerald-600' },
    { id: 'education', icon: <GraduationCap className="h-5 w-5" />, label: t.categories.education, color: 'bg-indigo-600' },
    { id: 'health', icon: <Stethoscope className="h-5 w-5" />, label: t.categories.health, color: 'bg-red-600' },
    { id: 'electronics', icon: <Smartphone className="h-5 w-5" />, label: t.categories.electronics, color: 'bg-indigo-800' },
    { id: 'transport', icon: <Truck className="h-5 w-5" />, label: t.categories.transport, color: 'bg-amber-600' },
    { id: 'food', icon: <Utensils className="h-5 w-5" />, label: t.categories.food, color: 'bg-orange-600' },
    { id: 'wedding', icon: <Camera className="h-5 w-5" />, label: t.categories.wedding, color: 'bg-pink-600' },
    { id: 'gym', icon: <Dumbbell className="h-5 w-5" />, label: t.categories.gym, color: 'bg-emerald-600' },
    { id: 'auto', icon: <Car className="h-5 w-5" />, label: t.categories.auto, color: 'bg-slate-800' },
    { id: 'beauty', icon: <Sparkles className="h-5 w-5" />, label: t.categories.beauty, color: 'bg-purple-600' },
    { id: 'more', icon: <Plus className="h-5 w-5" />, label: t.categories.more, color: 'bg-slate-400' },
  ];

  // Strictly Real Live Ads FIRST (VIP -> PRO -> Starter -> Free), followed by ALL 16 Demo Profiles
  const sortRealFirstThenDemos = (list: Business[]) => {
    const real = sortBusinessesByPlan(list.filter((b) => !b.isDemo));
    const demos = sortBusinessesByPlan(list.filter((b) => Boolean(b.isDemo)));
    return [...real, ...demos];
  };

  const liveBusinesses = useMemo(
    () =>
      sortRealFirstThenDemos(
        businesses.filter(
          (b) => isBusinessPubliclyLive(b) && !isBlocked('business', b.id, b.ownerId)
        )
      ),
    [businesses, blocked]
  );

  // Top auto-sliding carousel: ALL real live businesses first + ALL 16 demo profiles
  const carouselBusinesses = liveBusinesses;

  const featured = useMemo(
    () => liveBusinesses.filter((b) => b.isFeatured),
    [liveBusinesses]
  );

  const merchantProfileOffers = useMemo(
    () =>
      liveBusinesses.filter(
        (b) => !b.isDemo && Boolean((b.offerTitle || '').trim())
      ),
    [liveBusinesses]
  );

  const hasAnyTodayOffers =
    liveOffers.length > 0 || merchantProfileOffers.length > 0;

  const tickerItems = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'offer' | 'quiz';
      badge: string;
      label: string;
      to?: string;
    }> = [];

    liveOffers.forEach((off) => {
      const title = language === 'hi' ? off.titleHi || off.title : off.title;
      const badge =
        off.discountBadge || (language === 'hi' ? 'ऑफर' : 'OFFER');
      items.push({
        id: `offer-${off.id}`,
        kind: 'offer',
        badge,
        label: off.businessName ? `${off.businessName}: ${title}` : title,
        to: '/offers',
      });
    });

    merchantProfileOffers.slice(0, 6).forEach((bus) => {
      const title =
        language === 'hi'
          ? bus.offerTitleHi || bus.offerTitle || ''
          : bus.offerTitle || '';
      if (!title.trim()) return;
      items.push({
        id: `biz-offer-${bus.id}`,
        kind: 'offer',
        badge:
          bus.offerBadge || (language === 'hi' ? 'डील' : 'DEAL'),
        label: `${bus.name}: ${title}`,
        to: '/offers',
      });
    });

    // Ensure strip always shows live offer teasers even if no offers are posted yet
    if (items.length === 0) {
      const fallbackOffers = liveBusinesses
        .filter((b) => Boolean((b.offerTitle || '').trim()))
        .slice(0, 4);
      if (fallbackOffers.length > 0) {
        fallbackOffers.forEach((bus) => {
          items.push({
            id: `demo-offer-${bus.id}`,
            kind: 'offer',
            badge:
              bus.offerBadge || (language === 'hi' ? 'ऑफर' : 'OFFER'),
            label: `${bus.name}: ${bus.offerTitle}`,
            to: '/offers',
          });
        });
      } else {
        items.push({
          id: 'offers-cta',
          kind: 'offer',
          badge: language === 'hi' ? 'ऑफर' : 'DEALS',
          label:
            language === 'hi'
              ? 'भिलाई-दुर्ग के ताज़ा लोकल ऑफर्स देखें'
              : 'Tap to explore Today’s Local Offers in Bhilai-Durg',
          to: '/offers',
        });
      }
    }

    // Interleave Weekly Quiz / Sawal teasers so offers & questions scroll together
    const quizStatusBadge =
      quizSettings.mode === 'live'
        ? language === 'hi'
          ? 'सवाल LIVE'
          : 'QUIZ LIVE'
        : language === 'hi'
          ? 'साप्ताहिक सवाल'
          : 'WEEKLY QUIZ';

    items.push({
      id: 'quiz-main',
      kind: 'quiz',
      badge: quizStatusBadge,
      label:
        quizSettings.prizeText && quizSettings.mode === 'live'
          ? `${quizSettings.weekTitle} • ${quizSettings.prizeText}`
          : language === 'hi'
            ? 'भिलाई-दुर्ग सवाल खेलें और इनाम जीतें!'
            : 'Play Bhilai-Durg Weekly Quiz & Win Prizes!',
    });

    const firstQuestion = quizSettings.questions?.[0]?.question;
    if (firstQuestion) {
      items.push({
        id: 'quiz-q1',
        kind: 'quiz',
        badge: language === 'hi' ? 'आज का सवाल' : 'Q&A',
        label: firstQuestion,
      });
    }

    return items;
  }, [liveOffers, merchantProfileOffers, liveBusinesses, quizSettings, language]);

  const scrollToWeeklyQuiz = () => {
    const el = document.getElementById('weekly-quiz');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const allMasterBusinesses = useMemo(() => {
    return liveBusinesses.filter((b) => {
      const matchesCat =
        masterFilterCategory === 'all' || b.category === masterFilterCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        (b.descriptionHi || '').toLowerCase().includes(q) ||
        getDisplayAddress(b).toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [liveBusinesses, masterFilterCategory, searchQuery]);

  const masterTitle =
    language === 'hi'
      ? masterSettings?.masterTitleHi || t.masterQRTitle
      : masterSettings?.masterTitle || t.masterQRTitle;

  const masterSubtitle =
    language === 'hi'
      ? masterSettings?.masterSubtitleHi || t.masterQRDesc
      : masterSettings?.masterSubtitle || t.masterQRDesc;

  const downloadMasterQR = () => {
    const svg = document.querySelector('.master-qr-container svg') as SVGElement;
    if (!svg) return;

    try {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = 1200;
        canvas.height = 1280;
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 120, 90, 960, 960);

          ctx.fillStyle = '#001b3b';
          ctx.font = 'bold 54px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SCANBHILAI MASTER QR NETWORK', 600, 1130);

          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 30px Inter, sans-serif';
          ctx.fillText('PERMANENT MASTER QR • ALL BUSINESS PROFILES', 600, 1195);

          const pngFile = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.download = 'Smart-QR-Network-Master.png';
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden"
    >
      <main className="flex-1 pb-24 lg:pb-16 w-full max-w-full overflow-x-hidden">
        {(masterSettings.announcement || masterSettings.announcementHi) && (
          <div className="bg-brand-navy text-white px-4 py-2.5 text-center text-xs font-bold flex items-center justify-center gap-2 border-b border-emerald-500/30">
            <Megaphone className="h-3.5 w-3.5 text-brand-gold flex-shrink-0" />
            <span>
              {language === 'hi'
                ? masterSettings.announcementHi || masterSettings.announcement
                : masterSettings.announcement || masterSettings.announcementHi}
            </span>
          </div>
        )}

        {/* 2. Featured Ads & Live Profiles Auto-Sliding Banner (right below Header Search Bar) */}
        <VipBannerCarousel businesses={carouselBusinesses} />

        {/* 3. 'Browse Categories' 2-Row Left-Right Scrollable Icon Bar (right below Banner) */}
        <section className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-5">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h2 className="text-sm sm:text-base font-black text-brand-navy uppercase tracking-wider flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <span className="truncate">
                {language === 'hi' ? 'श्रेणियाँ देखें' : 'Browse Categories'}
              </span>
            </h2>
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollCategorySlider('left')}
                  aria-label="Scroll categories left"
                  className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50 text-brand-navy flex items-center justify-center transition-colors shadow-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategorySlider('right')}
                  aria-label="Scroll categories right"
                  className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50 text-brand-navy flex items-center justify-center transition-colors shadow-sm"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <Link
                to="/categories"
                className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 hover:text-brand-navy transition-colors whitespace-nowrap"
              >
                {language === 'hi' ? 'सभी देखें →' : 'View All →'}
              </Link>
            </div>
          </div>

          <div
            ref={categorySliderRef}
            className="grid grid-rows-2 grid-flow-col auto-cols-[78px] sm:auto-cols-[96px] gap-2 sm:gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth scrollbar-hide"
          >
            {[
              {
                to: '/directory',
                label: language === 'hi' ? 'सभी' : 'Explore All',
                icon: <Store className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-brand-navy text-white',
              },
              {
                to: '/offers',
                label: language === 'hi' ? 'ऑफर्स' : 'Local Offers',
                icon: <Tag className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-emerald-600 text-white',
              },
              {
                to: '/category/education',
                label: language === 'hi' ? 'शिक्षा' : 'Education',
                icon: <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-indigo-600 text-white',
              },
              {
                to: '/category/food',
                label: language === 'hi' ? 'फूड' : 'Food & Cafe',
                icon: <Utensils className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-orange-500 text-white',
              },
              {
                to: '/category/health',
                label: language === 'hi' ? 'मेडिकल' : 'Medical',
                icon: <Stethoscope className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-rose-600 text-white',
              },
              {
                to: '/services',
                label: language === 'hi' ? 'सर्विसेज' : 'Services',
                icon: <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-teal-600 text-white',
              },
              {
                to: '/properties',
                label: language === 'hi' ? 'प्रॉपर्टी' : 'Real Estate',
                icon: <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-slate-700 text-white',
              },
              {
                to: '/opportunities',
                label: language === 'hi' ? 'व्यापार अवसर' : 'Business Opportunity',
                icon: <Handshake className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-amber-500 text-brand-navy',
              },
              {
                to: '/category/hotels',
                label: t.categories.hotels,
                icon: <Hotel className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-blue-800 text-white',
              },
              {
                to: '/category/shops',
                label: t.categories.shops,
                icon: <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-pink-600 text-white',
              },
              {
                to: '/category/repair',
                label: t.categories.repair,
                icon: <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-emerald-700 text-white',
              },
              {
                to: '/category/electronics',
                label: t.categories.electronics,
                icon: <Smartphone className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-indigo-800 text-white',
              },
              {
                to: '/category/transport',
                label: t.categories.transport,
                icon: <Truck className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-amber-600 text-white',
              },
              {
                to: '/category/wedding',
                label: t.categories.wedding,
                icon: <Camera className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-fuchsia-600 text-white',
              },
              {
                to: '/category/gym',
                label: t.categories.gym,
                icon: <Dumbbell className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-emerald-600 text-white',
              },
              {
                to: '/category/auto',
                label: t.categories.auto,
                icon: <Car className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-slate-800 text-white',
              },
              {
                to: '/category/beauty',
                label: t.categories.beauty,
                icon: <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-purple-600 text-white',
              },
              {
                to: '/category/industrial',
                label: t.categories.industrial,
                icon: <Settings className="h-4 w-4 sm:h-5 sm:w-5" />,
                badge: 'bg-slate-600 text-white',
              },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group snap-start bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-400 p-2 sm:p-2.5 flex flex-col items-center justify-center gap-1.5 text-center shadow-sm hover:shadow-md transition-all active:scale-95 min-w-0"
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform flex-shrink-0 ${item.badge}`}
                >
                  {item.icon}
                </div>
                <span className="text-[9px] sm:text-[10px] font-black text-brand-navy leading-tight line-clamp-2 break-words">
                  {item.label}
                </span>
              </Link>
            ))}

            {/* Right-end 'View All →' Arrow Button inside the 2-row horizontal slider */}
            <Link
              to="/categories"
              className="group row-span-2 snap-end bg-gradient-to-b from-brand-navy via-emerald-900 to-brand-green rounded-2xl border-2 border-amber-400/80 p-2.5 sm:p-3 flex flex-col items-center justify-center gap-2 text-center shadow-md hover:shadow-lg transition-all active:scale-95 min-w-0"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-amber-400 group-hover:bg-amber-300 text-brand-navy flex items-center justify-center shadow group-hover:translate-x-0.5 transition-all flex-shrink-0">
                <ArrowRight className="h-5 w-5 stroke-[2.75]" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-black text-white uppercase tracking-wide leading-tight break-words">
                {language === 'hi' ? 'सभी देखें' : 'View All'}
              </span>
              <span className="text-[8px] font-bold text-emerald-200 uppercase tracking-wider">
                {language === 'hi' ? 'सब श्रेणियाँ' : 'See All →'}
              </span>
            </Link>
          </div>
        </section>

        {/* 3b. Offers & Weekly Quiz Scrolling Patti (moved from Bottom Nav Offers button) */}
        <section
          aria-label={
            language === 'hi' ? 'ताज़ा ऑफर्स और सवाल' : 'Live Offers and Weekly Quiz'
          }
          className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-3 w-full overflow-hidden"
        >
          <div className="flex items-stretch rounded-2xl overflow-hidden border border-emerald-700/30 bg-gradient-to-r from-brand-navy via-[#062b4d] to-emerald-950 shadow-md">
            {/* Pinned clickable Offers button */}
            <Link
              to="/offers"
              className="flex-shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-brand-green hover:from-emerald-400 hover:to-emerald-600 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider border-r border-amber-300/60 transition-colors active:scale-[0.98]"
            >
              <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300 flex-shrink-0" />
              <span className="whitespace-nowrap">
                {language === 'hi' ? 'ऑफर्स देखें' : 'Offers'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-amber-200 hidden sm:inline flex-shrink-0" />
            </Link>

            {/* Smooth Auto-Scrolling Ticker Viewport */}
            <div className="sb-marquee-viewport flex-1 min-w-0 overflow-hidden flex items-center py-2">
              <div className="sb-marquee-track items-center gap-6 px-4">
                {[...tickerItems, ...tickerItems].map((item, idx) =>
                  item.kind === 'offer' ? (
                    <Link
                      key={`${item.id}-${idx}`}
                      to={item.to || '/offers'}
                      className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-bold text-white hover:text-amber-300 transition-colors flex-shrink-0"
                    >
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-brand-navy text-[9px] font-black uppercase tracking-wider">
                        <Tag className="h-2.5 w-2.5" />
                        {item.badge}
                      </span>
                      <span>{item.label}</span>
                      <span className="text-emerald-400/70 pl-2">•</span>
                    </Link>
                  ) : (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      onClick={scrollToWeeklyQuiz}
                      className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-bold text-emerald-100 hover:text-amber-300 transition-colors flex-shrink-0 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider">
                        <Trophy className="h-2.5 w-2.5 text-amber-200" />
                        {item.badge}
                      </span>
                      <span>{item.label}</span>
                      <span className="text-emerald-400/70 pl-2">•</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Hero Section & 4 Main Action Buttons */}
        <section className="relative bg-white pt-7 pb-10 mt-5 overflow-hidden border-y border-slate-100">
          <div className="absolute top-0 right-0 w-1/4 h-48 bg-brand-navy rounded-bl-[80px] hidden lg:flex items-center justify-center -mr-16">
            <div className="text-white text-right pr-20 max-w-xs">
              <h3 className="text-lg font-bold leading-tight">
                {language === 'hi'
                  ? 'भिलाई • दुर्ग • राजनांदगांव'
                  : 'Bhilai • Durg • Rajnandgaon'}
              </h3>
              <p className="text-[11px] text-emerald-300 mt-1 font-semibold">
                {language === 'hi' ? 'एक परमानेंट मास्टर QR' : 'One Permanent Master QR'}
              </p>
            </div>
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:w-3/4">
              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="inline-flex items-center gap-2 bg-emerald-50 text-brand-green px-3.5 py-1.5 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-widest mb-4"
              >
                <div className="w-2 h-2 bg-brand-green rounded-full animate-pulse flex-shrink-0" />
                <span>SCAN BHILAI • LOCAL TRUST • DIGITAL GROWTH</span>
              </motion.div>

              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-brand-navy leading-[1.03]"
              >
                {language === 'hi' ? (
                  <>
                    आपके शहर का अपना{' '}
                    <span className="text-brand-green">डिजिटल बिजनेस नेटवर्क।</span>
                  </>
                ) : (
                  <>
                    Your City. Your Business.{' '}
                    <span className="text-brand-green">One Smart QR Network.</span>
                  </>
                )}
              </motion.h1>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mt-4 text-slate-600 text-sm sm:text-base max-w-2xl font-medium leading-relaxed"
              >
                {language === 'hi'
                  ? 'एक स्मार्ट डिजिटल प्लेटफॉर्म पर लोकल बिजनेस, ऑफर्स, डिजिटल सर्विसेज, जॉब्स, प्रॉपर्टी और व्यापार अवसर खोजें।'
                  : 'Discover local businesses, offers, services, jobs, properties and business opportunities through one smart digital platform.'}
              </motion.p>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-6 w-full max-w-xl relative overflow-hidden"
              >
                <div className="flex items-center w-full max-w-full overflow-hidden bg-white rounded-2xl p-1.5 shadow-xl shadow-slate-200/70 border border-slate-200">
                  <div className="pl-3 text-slate-400">
                    <Search className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    placeholder={
                      language === 'hi'
                        ? 'दुकान, सर्विस, ऑफर या व्यापार अवसर खोजें...'
                        : 'Search shops, services, offers or business opportunities...'
                    }
                    className="w-full py-3 px-3 text-slate-800 placeholder-slate-400 focus:outline-none text-sm sm:text-base font-medium min-w-0"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        navigate(`/directory?search=${encodeURIComponent(searchQuery)}`);
                      }
                    }}
                  />
                  <button
                    onClick={() =>
                      navigate(`/directory?search=${encodeURIComponent(searchQuery)}`)
                    }
                    className="bg-brand-green text-white px-4 sm:px-6 py-3 rounded-xl font-black hover:bg-emerald-600 transition-all active:scale-95 uppercase tracking-widest text-xs flex-shrink-0"
                  >
                    {t.search}
                  </button>
                </div>
              </motion.div>

              <div className="mt-6 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
                <Link
                  to="/directory"
                  className="inline-flex items-center justify-center gap-1.5 bg-brand-navy text-white px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider hover:bg-brand-navy/90 shadow-md"
                >
                  <Store className="h-3.5 w-3.5 text-brand-green" />
                  {language === 'hi' ? 'डायरेक्टरी देखें' : 'Explore Directory'}
                </Link>
                <Link
                  to="/offers"
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider hover:bg-emerald-700 shadow-md"
                >
                  <Tag className="h-3.5 w-3.5" />
                  {language === 'hi' ? 'लोकल ऑफर्स' : 'Find Local Offers'}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-1.5 bg-white text-brand-navy border border-slate-200 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5 text-brand-green" />
                  {language === 'hi' ? 'बिजनेस जोड़ें' : 'Add Your Business'}
                </Link>
                <Link
                  to="/opportunities"
                  className="inline-flex items-center justify-center gap-1.5 bg-amber-50 text-amber-900 border border-amber-200 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider hover:bg-amber-100"
                >
                  <Handshake className="h-3.5 w-3.5 text-amber-700" />
                  {language === 'hi' ? 'व्यापार अवसर' : 'Business Opportunity'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5a. Today's Local Offers */}
        <section className="max-w-7xl mx-auto mt-8 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-4 gap-3">
            <h3 className="text-lg sm:text-xl font-black text-brand-navy flex items-center gap-2 uppercase tracking-tight">
              <Tag className="h-5 w-5 text-brand-green" />
              {language === 'hi' ? 'आज के लोकल ऑफर्स' : "Today's Local Offers"}
            </h3>
            <Link
              to="/offers"
              className="text-[11px] font-black text-brand-green uppercase tracking-wider flex items-center gap-1 hover:underline"
            >
              {language === 'hi' ? 'सभी ऑफर्स' : 'View All'} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {hasAnyTodayOffers ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {liveOffers.slice(0, 3).map((off) => (
                <div
                  key={off.id}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
                >
                  {off.image && (
                    <div className="w-full aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
                      <img
                        src={off.image}
                        alt={off.title}
                        className="w-full h-full object-contain block"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase text-brand-green tracking-wider truncate">
                        {off.businessName}
                      </span>
                      {off.discountPercent ? (
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                          {off.discountPercent}% OFF
                        </span>
                      ) : null}
                    </div>
                    <h4 className="font-black text-brand-navy text-sm line-clamp-1">{off.title}</h4>
                    {(() => {
                      const matchedBiz = liveBusinesses.find((b) => b.id === off.businessId);
                      const fullAddress = matchedBiz
                        ? getDisplayAddress(matchedBiz)
                        : off.area;
                      return fullAddress ? (
                        <p className="flex items-start gap-1 text-[11px] font-semibold text-slate-600 mt-1 break-words whitespace-normal leading-snug">
                          <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                          <span>{fullAddress}</span>
                        </p>
                      ) : null;
                    })()}
                    <p className="text-[11px] text-slate-500 mt-1">
                      {language === 'hi' ? `वैलिडिटी: ${off.endDate}` : `Valid till ${off.endDate}`}
                    </p>
                    <div className="mt-auto pt-3 flex gap-2">
                      <Link
                        to="/offers"
                        className="flex-1 text-center py-2 rounded-xl bg-brand-green text-white text-[10px] font-black uppercase"
                      >
                        {language === 'hi' ? 'ऑफर देखें' : 'View Offer'}
                      </Link>
                      <Link
                        to={`/business/${off.businessId}`}
                        className="flex-1 text-center py-2 rounded-xl bg-slate-100 text-brand-navy text-[10px] font-black uppercase"
                      >
                        {language === 'hi' ? 'बिजनेस देखें' : 'View Business'}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
              {merchantProfileOffers
                .slice(0, Math.max(0, 6 - Math.min(3, liveOffers.length)))
                .map((bus) => (
                  <div
                    key={`biz-offer-${bus.id}`}
                    className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden flex flex-col"
                  >
                    {bus.image && (
                      <div className="w-full aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
                        <img
                          src={bus.image}
                          alt={bus.offerTitle}
                          className="w-full h-full object-contain block"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase text-brand-green tracking-wider truncate">
                          {bus.name}
                        </span>
                        <span className="bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                          OFFER{bus.offerBadge ? ` • ${bus.offerBadge}` : ''}
                        </span>
                      </div>
                      <h4 className="font-black text-brand-navy text-sm line-clamp-2">
                        {bus.offerTitle}
                      </h4>
                      {getDisplayAddress(bus) && (
                        <p className="flex items-start gap-1 text-[11px] font-semibold text-slate-600 mt-1 break-words whitespace-normal leading-snug">
                          <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                          <span>{getDisplayAddress(bus)}</span>
                        </p>
                      )}
                      <div className="mt-auto pt-3">
                        <Link
                          to={`/business/${bus.id}`}
                          className="block w-full text-center py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider hover:opacity-90"
                        >
                          {language === 'hi' ? 'ऑफर / बिजनेस देखें' : 'View Business Offer'}
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-600 font-medium text-center sm:text-left">
                {language === 'hi'
                  ? 'अभी कोई अप्रूव्ड ऑफर लाइव नहीं है। बिजनेस मालिक अपने डैशबोर्ड से ऑफर जोड़ सकते हैं।'
                  : 'No active approved offers right now. Registered merchants can publish offers from their dashboard.'}
              </p>
              <Link
                to="/merchant"
                className="px-4 py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap"
              >
                {language === 'hi' ? 'ऑफर पोस्ट करें' : 'Post an Offer'}
              </Link>
            </div>
          )}
        </section>

        {/* 5b. Automated Sponsored Bhilai-Durg Weekly Quiz Contest + Wall of Winners */}
        <WeeklyQuizSection />

        {/* 6. 4 Quick Action Cards: Need a Service, Local Jobs, Property Finder, Business Opportunities */}
        <section className="max-w-7xl mx-auto mt-8 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/requests"
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-brand-green flex items-center justify-center">
                <MessageSquarePlus className="h-5 w-5" />
              </div>
              <h4 className="font-black text-brand-navy text-sm uppercase">
                {language === 'hi' ? 'सर्विस चाहिए?' : 'Need a Service?'}
              </h4>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'अपनी ज़रूरत लिखें और लोकल बिजनेस से कोटेशन पाएं।'
                  : 'Post your requirement privately and receive quotes from local businesses.'}
              </p>
            </Link>

            <Link
              to="/jobs"
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Briefcase className="h-5 w-5" />
              </div>
              <h4 className="font-black text-brand-navy text-sm uppercase">
                {language === 'hi' ? 'लोकल जॉब्स' : 'Local Jobs'}
              </h4>
              <p className="text-xs text-slate-500">
                {liveJobs.length > 0
                  ? language === 'hi'
                    ? `${liveJobs.length} एक्टिव जॉब ओपनिंग्स देखें।`
                    : `Browse ${liveJobs.length} active local openings.`
                  : language === 'hi'
                    ? 'भिलाई-दुर्ग में नौकरी खोजें या वैकेंसी पोस्ट करें।'
                    : 'Browse local openings or post a vacancy for free review.'}
              </p>
            </Link>

            <Link
              to="/properties"
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Building2 className="h-5 w-5" />
              </div>
              <h4 className="font-black text-brand-navy text-sm uppercase">
                {language === 'hi' ? 'प्रॉपर्टी फाइंडर' : 'Property Finder'}
              </h4>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'बिक्री और किराये के लिए मकान, प्लॉट, फ्लैट व दुकान।'
                  : 'Browse flats, houses, plots, shops and offices for sale or rent.'}
              </p>
            </Link>

            <Link
              to="/opportunities"
              className="bg-brand-navy text-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <Handshake className="h-5 w-5" />
              </div>
              <h4 className="font-black text-white text-sm uppercase">
                {language === 'hi' ? 'व्यापार अवसर' : 'Business Opportunities'}
              </h4>
              <p className="text-xs text-white/75">
                {language === 'hi'
                  ? 'बिजनेस आइडिया, पार्टनरशिप या बिजनेस खरीदें/बेचें।'
                  : 'Submit business ideas, find partners, or buy/sell local businesses.'}
              </p>
            </Link>
          </div>
        </section>

        {/* 7a. Featured Ads Small Horizontal Slider */}
        {featured.length > 0 && masterFilterCategory === 'all' && !searchQuery && (
          <section className="max-w-7xl mx-auto mt-10 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg sm:text-xl font-black text-brand-navy flex items-center gap-2 uppercase tracking-tighter italic">
                <TrendingUp className="h-5 w-5 text-brand-green" />
                {t.featuredBusinesses}
              </h3>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {featured.map((bus) => (
                <Link
                  key={`feat-${bus.id}`}
                  to={`/business/${bus.id}`}
                  className="min-w-[280px] max-w-[320px] bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-start gap-3 flex-shrink-0"
                >
                  <img
                    src={bus.image}
                    alt={bus.name}
                    className="w-14 h-14 rounded-xl object-cover flex-shrink-0 mt-0.5"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    {bus.isDemo ? (
                      <span className="inline-block bg-amber-400 text-brand-navy text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider mb-1">
                        DEMO PROFILE • डेमो प्रोफ़ाइल
                      </span>
                    ) : (
                      <span className="inline-block bg-gradient-to-r from-emerald-500 to-amber-400 text-brand-navy text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider mb-1">
                        REAL LIVE AD • असली विज्ञापन
                      </span>
                    )}
                    <p className="font-black text-sm text-brand-navy break-words whitespace-normal uppercase leading-snug">
                      {bus.name}
                    </p>
                    <p className="text-[10px] font-bold text-brand-green uppercase tracking-wider">
                      {t.categories[bus.category as keyof typeof t.categories] ||
                        bus.category}
                    </p>
                    {getDisplayAddress(bus) && (
                      <p className="mt-1 flex items-start gap-1 text-[10px] font-semibold text-slate-600 leading-snug break-words whitespace-normal">
                        <MapPin className="h-3 w-3 text-brand-green flex-shrink-0 mt-0.5" />
                        <span className="min-w-0 break-words">{getDisplayAddress(bus)}</span>
                      </p>
                    )}
                    <ShareCopyButtons
                      compact
                      className="mt-2"
                      title={bus.name}
                      text={`Check out ${bus.name} on Scan Bhilai! ${getDisplayAddress(bus)}`}
                      url={`${getPublicSiteOrigin()}/business/${bus.id}`}
                      onShare={() => trackBusinessEvent(bus.id, 'shares')}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 7b. 2-Column Vertical Scrolling Business Grid (Real Live Ads First + All 16 Demo Profiles) */}
        <section
          id="master-qr-profiles"
          className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-8"
        >
          <div className="flex flex-wrap items-end justify-between mb-3 gap-2">
            <div>
              <span className="text-[9px] sm:text-[10px] font-black text-brand-green uppercase tracking-[0.18em]">
                {language === 'hi'
                  ? `${realBusinessCount} असली लाइव विज्ञापन • 16 डेमो प्रोफ़ाइल`
                  : `${realBusinessCount} Real Live Ads • 16 Demo Profiles`}
              </span>
              <h2 className="text-lg sm:text-2xl font-black text-brand-navy flex items-center gap-2 uppercase tracking-tight">
                <QrCode className="h-5 w-5 text-brand-green flex-shrink-0" />
                {language === 'hi'
                  ? 'भिलाई-दुर्ग लाइव बिजनेस डायरेक्टरी'
                  : 'Local Business Directory'}
              </h2>
            </div>
            <Link
              to="/directory"
              className="text-[10px] font-black text-brand-navy flex items-center gap-1.5 uppercase tracking-wider bg-white px-3.5 py-2 rounded-full shadow-sm border border-slate-200 hover:border-emerald-400"
            >
              {t.viewAll} ({liveBusinesses.length})
              <ArrowRight className="h-3 w-3 text-brand-green" />
            </Link>
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-2 scrollbar-hide">
            <button
              type="button"
              onClick={() => setMasterFilterCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                masterFilterCategory === 'all'
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.all} ({liveBusinesses.length})
            </button>
            {categories
              .filter((c) => c.id !== 'more')
              .map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setMasterFilterCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                    masterFilterCategory === cat.id
                      ? 'bg-brand-green text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            {masterFilterCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setShowCategoryQr(true)}
                className="px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap bg-brand-navy text-white flex items-center gap-1 shadow-sm"
              >
                <QrCode className="h-3 w-3 text-emerald-400" />
                {language === 'hi' ? 'कैटेगरी QR' : 'Category QR'}
              </button>
            )}
          </div>

          {(() => {
            const renderDirectoryCard = (bus: Business) => {
              const isSaved = savedBizIds.includes(bus.id);
              const coverImg = bus.bannerUrl || bus.image;
              return (
                <div
                  key={bus.id}
                  onClick={() => navigate(`/business/${bus.id}`)}
                  className="group cursor-pointer min-w-0 w-full"
                >
                  <motion.div
                    whileHover={{ y: -3 }}
                    className={`w-full max-w-full min-w-0 bg-white rounded-2xl overflow-hidden shadow-sm border transition-all h-full flex flex-col ${
                      bus.isDemo
                        ? 'border-slate-200/90 hover:border-amber-300'
                        : 'border-emerald-300 ring-1 ring-emerald-100 hover:border-emerald-500 hover:shadow-lg'
                    }`}
                  >
                    {/* Pure Uncropped Ad Image (zero badges/text on image) */}
                    <div className="w-full aspect-[16/10] sm:aspect-[16/9] bg-slate-950 flex items-center justify-center overflow-hidden">
                      <img
                        src={coverImg}
                        alt={bus.name}
                        className="w-full h-full object-contain block"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Clean Badge & Save Bar Directly Below Image */}
                    <div className="flex items-center justify-between gap-1.5 px-2.5 sm:px-3 py-1.5 bg-slate-50 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        {bus.isDemo ? (
                          <span className="inline-flex items-center bg-amber-400 text-brand-navy text-[7px] sm:text-[8.5px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wide leading-tight">
                            DEMO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[7px] sm:text-[8.5px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wide leading-tight">
                            <ShieldCheck className="h-2.5 w-2.5 flex-shrink-0" />
                            <span>LIVE</span>
                          </span>
                        )}
                        <span className="bg-white border border-slate-200 text-brand-navy text-[7.5px] sm:text-[8.5px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider truncate max-w-[90px] sm:max-w-[130px]">
                          {t.categories[bus.category as keyof typeof t.categories] || bus.category}
                        </span>
                        {(Boolean((bus.offerTitle || '').trim()) ||
                          Boolean((bus.offerBadge || '').trim())) && (
                          <span className="bg-gradient-to-r from-amber-400 to-rose-500 text-white text-[7px] sm:text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                            OFFER
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => void handleToggleSaveBiz(e, bus)}
                        aria-label={isSaved ? 'Unlike ad' : 'Like ad'}
                        className={`relative h-6 sm:h-7 px-2 rounded-full inline-flex items-center justify-center gap-1 border flex-shrink-0 text-[9px] sm:text-[10px] font-black transition-all active:scale-90 ${
                          (unseenLikeCounts[bus.id] || 0) > 0
                            ? 'bg-gradient-to-r from-rose-600 to-pink-600 border-rose-500 text-white shadow-md ring-2 ring-rose-300'
                            : isSaved
                              ? 'bg-rose-500 border-rose-500 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300'
                        }`}
                      >
                        <Heart className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${isSaved || (unseenLikeCounts[bus.id] || 0) > 0 ? 'fill-white' : ''}`} />
                        <span>{likeCounts[bus.id] || 0}</span>
                        {(unseenLikeCounts[bus.id] || 0) > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping absolute -top-0.5 -right-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="p-2.5 sm:p-4 flex-1 flex flex-col min-w-0">
                      <div className="flex items-start justify-between gap-1 mb-1">
                        <h3 className="font-black text-xs sm:text-base text-brand-navy uppercase tracking-tight leading-snug break-words whitespace-normal min-w-0">
                          {bus.name}
                        </h3>
                        <div className="hidden sm:flex items-center gap-0.5 bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-lg text-[10px] font-black flex-shrink-0">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          {bus.rating}
                        </div>
                      </div>

                      {/* Complete Full Street Address / Landmark (never truncated) */}
                      {getDisplayAddress(bus) && (
                        <p className="text-[10px] sm:text-[11px] font-semibold text-slate-600 flex items-start gap-1 mb-2 break-words whitespace-normal leading-snug min-w-0">
                          <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                          <span className="min-w-0 break-words">{getDisplayAddress(bus)}</span>
                        </p>
                      )}

                      <div className="mt-auto flex items-center gap-1.5 pt-2 border-t border-slate-100">
                        {bus.hidePhone ? (
                          <StartChatButton
                            listingType="business"
                            listingId={bus.id}
                            listingTitle={bus.name}
                            listingImage={bus.image}
                            sellerId={bus.ownerId}
                            sellerName={bus.name}
                            isDemo={bus.isDemo}
                            label={language === 'hi' ? 'चैट करें' : 'Chat Now'}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-brand-green hover:bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-60"
                          />
                        ) : (
                          <>
                            <a
                              href={`tel:${bus.phone}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                trackBusinessEvent(bus.id, 'calls');
                              }}
                              aria-label={t.call}
                              className="flex-1 flex items-center justify-center gap-1 py-2 bg-brand-navy hover:bg-slate-800 text-white rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all active:scale-95"
                            >
                              <Phone className="h-3.5 w-3.5 text-emerald-400" />
                              <span>{t.call}</span>
                            </a>
                            {getPlanCapabilities(bus.plan).whatsapp ? (
                              <a
                                href={`https://wa.me/91${bus.whatsapp.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  trackBusinessEvent(bus.id, 'whatsapp');
                                }}
                                aria-label={t.whatsapp}
                                className="w-9 sm:w-auto sm:px-3 py-2 bg-brand-green hover:bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all active:scale-95 flex-shrink-0"
                              >
                                <Zap className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{t.whatsapp}</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewQrBusiness(bus);
                                }}
                                aria-label="QR"
                                className="w-9 sm:w-auto sm:px-3 py-2 bg-slate-100 hover:bg-slate-200 text-brand-navy rounded-xl text-[10px] font-black flex items-center justify-center gap-1 flex-shrink-0"
                              >
                                <QrCode className="h-3.5 w-3.5 text-brand-green" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2 mt-1.5 pt-1.5 border-t border-slate-50">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportBiz(bus);
                          }}
                          title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                          className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Flag className="h-2.5 w-2.5" />
                          <span>{language === 'hi' ? 'रिपोर्ट' : 'Report'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            await blockUgcTarget({
                              targetType: 'business',
                              targetId: bus.id,
                              sellerId: bus.ownerId,
                              title: bus.name,
                            });
                            setBlockNotice(
                              language === 'hi'
                                ? 'लिस्टिंग / यूज़र को ब्लॉक कर दिया गया है।'
                                : 'Blocked. This listing is now hidden from your feed.'
                            );
                            window.setTimeout(() => setBlockNotice(''), 3500);
                          }}
                          title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                          className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-400 hover:text-rose-700 transition-colors"
                        >
                          <Ban className="h-2.5 w-2.5" />
                          <span>{language === 'hi' ? 'ब्लॉक' : 'Block'}</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            };

            if (allMasterBusinesses.length === 0) {
              return (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
                  <p className="text-slate-500 font-bold">{t.noBusinessesFound}</p>
                </div>
              );
            }

            // Place the Mid-Page Emerald-Gold Promo Strip cleanly in the middle of the 2-column grid
            const rawSplit = Math.max(4, Math.ceil(allMasterBusinesses.length / 2));
            const splitAt =
              allMasterBusinesses.length > 4
                ? rawSplit % 2 === 0
                  ? rawSplit
                  : Math.min(allMasterBusinesses.length, rawSplit + 1)
                : allMasterBusinesses.length;
            const firstHalf = allMasterBusinesses.slice(0, splitAt);
            const secondHalf = allMasterBusinesses.slice(splitAt);

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {firstHalf.map(renderDirectoryCard)}
                </div>

                {/* Mid-Page Emerald-Gold Merchant Promo Strip */}
                <Link
                  to="/pricing"
                  className="block relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-navy via-emerald-900 to-emerald-700 border border-amber-400/70 p-4 sm:px-6 sm:py-5 shadow-lg hover:shadow-xl transition-all group"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-400 text-brand-navy flex items-center justify-center flex-shrink-0 shadow">
                        <Crown className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-base font-black text-white leading-snug break-words">
                          दिखेगा तभी तो बिकेगा — Highlight Your Business on Top
                        </p>
                        <p className="text-[10px] sm:text-xs font-semibold text-emerald-200 mt-0.5">
                          {language === 'hi'
                            ? 'गोल्ड VIP बैज, टॉप स्पॉटलाइट बैनर और ज़्यादा ग्राहक कॉल्स पाएं।'
                            : 'Get featured on the top sliding banner, Gold VIP badge & more local calls.'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center justify-center gap-1.5 bg-amber-400 group-hover:bg-amber-300 text-brand-navy px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider shadow whitespace-nowrap flex-shrink-0 w-full sm:w-auto transition-colors">
                      {language === 'hi' ? 'प्लान देखें व एक्टिवेट करें →' : 'View Plans & Activate →'}
                    </span>
                  </div>
                </Link>

                {secondHalf.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                    {secondHalf.map(renderDirectoryCard)}
                  </div>
                )}
              </div>
            );
          })()}
        </section>

        {/* Main Network Master QR Section */}
        <section className="max-w-7xl mx-auto mt-12 px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-[2rem] p-6 md:p-10 shadow-xl shadow-emerald-100 flex flex-col md:flex-row items-center gap-6 border border-emerald-50">
            <div className="md:w-2/3 space-y-4">
              <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse" />
                {t.masterQRLabel} •{' '}
                {language === 'hi' ? 'परमानेंट मास्टर कोड' : 'PERMANENT MASTER QR'}
              </div>
              <h3 className="text-2xl font-black text-slate-900 leading-tight uppercase italic tracking-tighter">
                {masterTitle}
              </h3>
              <p className="text-slate-500 leading-relaxed text-sm font-medium">
                {masterSubtitle}
              </p>
              <div className="flex flex-wrap gap-4 items-center">
                <button
                  onClick={downloadMasterQR}
                  className="bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-600 transition-all flex items-center gap-2 text-xs uppercase tracking-widest"
                >
                  <QrCode className="h-4 w-4" /> {t.downloadMasterQR}
                </button>
                <a
                  href="#master-qr-profiles"
                  className="text-brand-navy font-black text-[10px] uppercase tracking-widest hover:underline px-2"
                >
                  {realBusinessCount === 0
                    ? language === 'hi'
                      ? `${liveBusinesses.length} डेमो QR प्रोफाइल →`
                      : `${liveBusinesses.length} Demo QR Profiles →`
                    : liveBusinesses.some((b) => b.isDemo)
                      ? language === 'hi'
                        ? `${realBusinessCount} रियल + ${liveBusinesses.filter((b) => b.isDemo).length} डेमो QR प्रोफाइल →`
                        : `${realBusinessCount} Real + ${liveBusinesses.filter((b) => b.isDemo).length} Demo QR Profiles →`
                      : language === 'hi'
                        ? `${realBusinessCount} रियल लाइव QR प्रोफाइल →`
                        : `${realBusinessCount} Real Live QR Profiles →`}
                </a>
              </div>
            </div>

            <div className="md:w-1/3 flex flex-col items-center">
              <div className="master-qr-container p-4 bg-slate-50 rounded-[1.5rem] ring-4 ring-emerald-50 mb-3">
                <QRCodeSVG
                  value={`${getPublicSiteOrigin()}/`}
                  size={150}
                  level="H"
                  includeMargin={false}
                />
              </div>
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                {t.scanMe}
              </span>
            </div>
          </div>
        </section>

        {/* Kaise Kaam Karta Hai? - Premium Horizontal Infographic Row */}
        <section className="mt-12 mb-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto rounded-[2.5rem] overflow-hidden shadow-2xl relative bg-gradient-to-r from-[#001B4D] to-[#002E7A] p-8 md:p-12 border border-white/10">
            <div className="relative mb-12 px-2">
              <h3 className="text-2xl md:text-4xl font-black text-white tracking-tighter mb-3 uppercase italic">
                {t.howItWorks}
              </h3>
              <div className="h-[2px] w-[180px] bg-sky-300/40" />
            </div>

            <div className="flex items-start justify-between gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x">
              {[
                {
                  icon: (
                    <div className="relative flex items-center justify-center">
                      <Smartphone className="h-12 w-12 text-brand-green" />
                      <div className="absolute inset-0 flex items-center justify-center pt-2">
                        <QrCode className="h-6 w-6 text-brand-green" strokeWidth={2.5} />
                      </div>
                    </div>
                  ),
                  text: t.steps.step1,
                  bgColor: 'bg-white',
                },
                {
                  icon: (
                    <div className="relative flex flex-col items-center justify-center">
                      <Smartphone className="h-12 w-12 text-brand-green" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-0.5 flex flex-col gap-1">
                        <div className="w-5 h-[1.5px] bg-brand-green/40" />
                        <div className="w-5 h-[1.5px] bg-brand-green/40" />
                        <div className="w-5 h-[1.5px] bg-brand-green/40" />
                      </div>
                    </div>
                  ),
                  text: t.steps.step2,
                  bgColor: 'bg-white',
                },
                {
                  icon: <Store className="h-12 w-12 text-brand-gold" strokeWidth={2.5} />,
                  text: t.steps.step3,
                  bgColor: 'bg-white',
                },
                {
                  icon: (
                    <div className="relative flex items-center justify-center">
                      <Phone
                        className="h-12 w-12 text-brand-green fill-brand-green/10"
                        strokeWidth={2.5}
                      />
                      <div className="absolute -top-1 -right-1 bg-white rounded-full p-1.5 shadow-md border border-[#25d366]/20">
                        <MessageSquare
                          className="h-6 w-6 text-[#25d366] fill-[#25d366]/10"
                          strokeWidth={2.5}
                        />
                      </div>
                    </div>
                  ),
                  text: t.steps.step4,
                  bgColor: 'bg-white',
                },
              ].map((step, i) => (
                <React.Fragment key={i}>
                  <div className="flex-shrink-0 w-[200px] md:w-auto md:flex-1 flex flex-col items-center group snap-center">
                    <div
                      className={`w-32 h-32 md:w-36 md:h-36 ${step.bgColor} rounded-full flex items-center justify-center mb-6 shadow-xl relative border-4 border-brand-navy/10 transition-all duration-500 group-hover:scale-110 group-hover:border-sky-400/30`}
                    >
                      <div className="transition-transform duration-500 flex items-center justify-center">
                        {step.icon}
                      </div>
                    </div>
                    <p className="text-white text-xs md:text-sm font-black text-center whitespace-pre-line leading-tight tracking-tight uppercase italic px-1 opacity-90">
                      {step.text}
                    </p>
                  </div>

                  {i < 3 && (
                    <div className="flex-shrink-0 flex items-center justify-center h-32 md:h-36 px-1">
                      <svg
                        width="30"
                        height="18"
                        viewBox="0 0 40 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="text-white/30 drop-shadow-md"
                      >
                        <path
                          d="M28 4L36 12L28 20M4 12H34"
                          stroke="currentColor"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* What You Get Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl border border-slate-100 flex flex-col lg:flex-row gap-12">
            <div className="lg:w-1/3">
              <div className="bg-brand-green text-white inline-block px-5 py-2 rounded-xl text-lg font-black uppercase tracking-tight mb-8 italic">
                {t.whatYouGet.title}
              </div>
              <div className="space-y-5">
                {[
                  {
                    icon: <Users className="h-5 w-5" />,
                    title: t.whatYouGet.profile,
                    color: 'bg-brand-green',
                    desc: t.whatYouGet.profileDesc,
                  },
                  {
                    icon: <QrCode className="h-5 w-5" />,
                    title: t.whatYouGet.qrCode,
                    color: 'bg-red-500',
                    desc: t.whatYouGet.qrCodeDesc,
                  },
                  {
                    icon: <TrendingUp className="h-5 w-5" />,
                    title: t.whatYouGet.visibility,
                    color: 'bg-brand-navy',
                    desc: t.whatYouGet.visibilityDesc,
                  },
                  {
                    icon: <Phone className="h-5 w-5" />,
                    title: t.whatYouGet.easyConnect,
                    color: 'bg-brand-green',
                    desc: t.whatYouGet.easyConnectDesc,
                  },
                  {
                    icon: <Camera className="h-5 w-5" />,
                    title: t.whatYouGet.media,
                    color: 'bg-orange-500',
                    desc: t.whatYouGet.mediaDesc,
                  },
                  {
                    icon: <ShieldCheck className="h-5 w-5" />,
                    title: t.whatYouGet.badge,
                    color: 'bg-brand-navy',
                    desc: t.whatYouGet.badgeDesc,
                  },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 group">
                    <div
                      className={`flex-shrink-0 w-10 h-10 ${item.color} text-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}
                    >
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="font-black text-brand-navy leading-none mb-1 text-sm uppercase italic tracking-tighter">
                        {item.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-bold">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:w-2/3">
              <div className="bg-brand-navy rounded-[2rem] p-8 h-full text-white relative overflow-hidden">
                <div className="absolute bottom-0 right-0 w-64 h-64 bg-brand-green/10 rounded-full blur-3xl -mr-32 -mb-32" />
                <h3 className="text-xl font-black mb-8 italic uppercase tracking-widest">
                  {t.whereVisible.title}
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  {t.whereVisible.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/10 group hover:bg-white/10 transition-all"
                    >
                      <CheckCircle className="h-4 w-4 text-brand-green" />
                      <span className="text-xs font-bold text-white/90">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex gap-3">
                  <div className="flex-1 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center gap-3">
                    <QrCode className="h-10 w-10 text-brand-green" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/60">
                      Permanent QR Profile
                    </span>
                  </div>
                  <div className="flex-1 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center gap-3">
                    <Smartphone className="h-10 w-10 text-brand-green" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/60">
                      Master QR Directory
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Growth Plans Section */}
        <section className="max-w-7xl mx-auto mt-16 px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="bg-slate-200 text-slate-600 inline-block px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3">
              {t.pricingPlans}
            </div>
            <h3 className="text-3xl font-black text-brand-navy uppercase italic tracking-tighter">
              {t.choosePlan}
            </h3>
            <p className="text-xs md:text-sm text-slate-500 font-bold mt-2">
              {language === 'hi'
                ? 'जितना लंबा प्लान लेंगे, हर महीना उतना ही सस्ता पड़ेगा!'
                : 'Longer duration = bigger savings every month!'}
            </p>
            <div className="mt-5 inline-flex flex-wrap justify-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
              {BILLING_CYCLES.map((c) => {
                const active = billingCycle === c;
                const badge =
                  c === '12m'
                    ? language === 'hi'
                      ? '25% छूट'
                      : 'Save 25%'
                    : c === '6m'
                      ? language === 'hi'
                        ? '15% छूट'
                        : 'Save 15%'
                      : language === 'hi'
                        ? '10% छूट'
                        : '10% off';
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBillingCycle(c)}
                    className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-brand-navy text-white shadow-md'
                        : 'text-slate-600 hover:bg-white/70'
                    }`}
                  >
                    <span>{getCycleShortLabel(c, language)}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[8px] font-black ${
                        active
                          ? c === '12m'
                            ? 'bg-brand-gold text-brand-navy'
                            : 'bg-emerald-400 text-slate-900'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
            {/* Free 30-Day Trial */}
            <div className="bg-gradient-to-b from-sky-50/70 to-white rounded-[2rem] overflow-hidden border-2 border-dashed border-sky-400 shadow-lg flex flex-col relative group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="absolute top-3 right-3 bg-sky-600 text-white px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider shadow">
                {t.plans.freeBadge}
              </div>
              <div className="bg-sky-600 p-4 pt-9 text-center text-white">
                <h4 className="text-lg font-black uppercase tracking-widest italic">
                  {t.plans.free}
                </h4>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <span className="text-4xl font-black text-brand-navy">₹0</span>
                  <span className="block text-sky-700 font-black uppercase text-[10px] mt-1 tracking-wider">
                    {t.plans.freeDuration}
                  </span>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 px-2.5 py-1 rounded-md text-[10px] font-bold">
                    {language === 'hi' ? '₹0 आज लागू' : 'Free trial applied'}
                    <CheckCircle className="h-3.5 w-3.5 fill-sky-600 text-white" />
                  </div>
                </div>
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.freeFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-sky-600 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?plan=free"
                  className="bg-sky-600 hover:bg-sky-700 w-full py-3 text-center text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-sky-100 active:scale-95 transition-transform"
                >
                  {t.startFree}
                </Link>
              </div>
            </div>

            {/* Starter */}
            <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-xl flex flex-col group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="starter-plan p-4 pt-9 text-center text-white">
                <h4 className="text-lg font-black uppercase tracking-widest italic">
                  {t.plans.starter}
                </h4>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-1.5 flex-wrap">
                    <span className="text-3xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.starter[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.starter[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {BILLING_CYCLE_DISCOUNT[billingCycle]}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md text-[10px] font-bold">
                    {language === 'hi'
                      ? `₹${(PLAN_CYCLE_MRP.starter[billingCycle] - PLAN_CYCLE_PRICES.starter[billingCycle]).toLocaleString('en-IN')} की बचत`
                      : `Save ₹${(PLAN_CYCLE_MRP.starter[billingCycle] - PLAN_CYCLE_PRICES.starter[billingCycle]).toLocaleString('en-IN')}`}
                    <CheckCircle className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="block text-slate-500 font-black uppercase text-[10px] mt-1.5">
                    {getCycleLabel(billingCycle, language)} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.starter[billingCycle]}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="starter"
                  selectedCycle={billingCycle}
                  onSelectCycle={setBillingCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.starterFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={`/register?plan=starter&cycle=${billingCycle}`}
                  className="starter-plan w-full py-3 text-center text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-emerald-100 active:scale-95 transition-transform"
                >
                  {t.selectPlan}
                </Link>
              </div>
            </div>

            {/* Premium */}
            <div className="bg-white rounded-[2rem] overflow-hidden border-4 border-brand-navy shadow-2xl flex flex-col relative z-10 group hover:shadow-brand-navy/20 transition-all duration-300 transform xl:scale-[1.03]">
              <div className="absolute top-3 right-3 bg-brand-gold text-brand-navy px-2 py-1 rounded-full text-[8px] font-black uppercase italic shadow-lg">
                {t.mostPopular}
              </div>
              <div className="premium-plan p-4 pt-9 text-center text-white">
                <h4 className="text-lg font-black uppercase tracking-widest italic">
                  {t.plans.premium}
                </h4>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-1.5 flex-wrap">
                    <span className="text-3xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.premium[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.premium[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {BILLING_CYCLE_DISCOUNT[billingCycle]}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md text-[10px] font-bold">
                    {language === 'hi'
                      ? `₹${(PLAN_CYCLE_MRP.premium[billingCycle] - PLAN_CYCLE_PRICES.premium[billingCycle]).toLocaleString('en-IN')} की बचत`
                      : `Save ₹${(PLAN_CYCLE_MRP.premium[billingCycle] - PLAN_CYCLE_PRICES.premium[billingCycle]).toLocaleString('en-IN')}`}
                    <CheckCircle className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="block text-slate-500 font-black uppercase text-[10px] mt-1.5">
                    {getCycleLabel(billingCycle, language)} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.premium[billingCycle]}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="premium"
                  selectedCycle={billingCycle}
                  onSelectCycle={setBillingCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.premiumFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-bold text-slate-700"
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={`/register?plan=premium&cycle=${billingCycle}`}
                  className="premium-plan w-full py-3 text-center text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-100 active:scale-95 transition-transform"
                >
                  {t.startGrowing}
                </Link>
              </div>
            </div>

            {/* VIP */}
            <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-xl flex flex-col group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="vip-plan p-4 pt-9 text-center text-white">
                <h4 className="text-lg font-black uppercase tracking-widest italic">
                  {t.plans.vip}
                </h4>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-1.5 flex-wrap">
                    <span className="text-3xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.vip[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.vip[billingCycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {BILLING_CYCLE_DISCOUNT[billingCycle]}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md text-[10px] font-bold">
                    {language === 'hi'
                      ? `₹${(PLAN_CYCLE_MRP.vip[billingCycle] - PLAN_CYCLE_PRICES.vip[billingCycle]).toLocaleString('en-IN')} की बचत`
                      : `Save ₹${(PLAN_CYCLE_MRP.vip[billingCycle] - PLAN_CYCLE_PRICES.vip[billingCycle]).toLocaleString('en-IN')}`}
                    <CheckCircle className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="block text-slate-500 font-black uppercase text-[10px] mt-1.5">
                    {getCycleLabel(billingCycle, language)} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.vip[billingCycle]}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="vip"
                  selectedCycle={billingCycle}
                  onSelectCycle={setBillingCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.vipFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={`/register?plan=vip&cycle=${billingCycle}`}
                  className="vip-plan w-full py-3 text-center text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-orange-100 active:scale-95 transition-transform"
                >
                  {t.goVip}
                </Link>
              </div>
            </div>
          </div>
          <PlanComparisonTable />
          <p className="text-center text-xs font-bold text-slate-500 mt-4">
            {language === 'hi'
              ? 'पहले 30 दिन ₹0 फ्री में आज़माएं — फिर 90 दिन (10% छूट), 180 दिन (15% छूट) या 365 दिन (25% छूट) में अपग्रेड करें। आपका QR कोड कभी नहीं बदलेगा!'
              : 'Try ₹0 Free for 30 days — upgrade anytime to 90 Days (10% off), 180 Days (15% off), or 365 Days (25% off). Your permanent QR code stays the same!'}
          </p>
        </section>

        {/* Benefits & Visibility Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 mb-16">
          <div className="bg-slate-50 rounded-[2.5rem] p-8 md:p-12 flex flex-col md:flex-row items-center gap-10 border border-slate-200 shadow-inner">
            <div className="md:w-1/2 space-y-8">
              <h3 className="text-3xl font-black text-brand-navy leading-none uppercase italic tracking-tighter">
                {t.plans.benefitsTitle}
              </h3>
              <div className="grid gap-3">
                {[
                  { icon: <Users className="text-brand-green" />, label: t.plans.moreCustomers },
                  { icon: <TrendingUp className="text-brand-green" />, label: t.plans.moreVisibility },
                  { icon: <ShieldCheck className="text-brand-green" />, label: t.plans.moreCredibility },
                  { icon: <Zap className="text-brand-green" />, label: t.plans.moreGrowth },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="p-2 bg-emerald-50 rounded-xl">
                      {React.cloneElement(item.icon as React.ReactElement, {
                        className: 'h-5 w-5',
                      })}
                    </div>
                    <span className="font-black text-brand-navy uppercase tracking-tighter text-xs">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:w-1/2 space-y-8">
              <div className="space-y-3">
                <h3 className="text-3xl font-black text-brand-navy leading-tight uppercase italic tracking-tighter">
                  {t.whereVisible.title}
                </h3>
                <p className="text-slate-500 font-bold leading-relaxed text-sm">
                  {t.choosePlanDesc}
                </p>
              </div>

              <div className="space-y-2">
                {t.whereVisible.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-slate-600 font-bold bg-white/50 p-2.5 rounded-xl border border-slate-100"
                  >
                    <CheckCircle className="h-5 w-5 text-brand-green flex-shrink-0" />
                    <span className="text-xs">{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 pamphlet-green text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-emerald-200 hover:scale-105 transition-all uppercase tracking-widest text-[10px]"
                >
                  {t.joinNow} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quick QR Share Modal for Individual Business */}
      <QrShareModal
        isOpen={Boolean(previewQrBusiness)}
        onClose={() => setPreviewQrBusiness(null)}
        title={previewQrBusiness?.name || ''}
        badgeLabel={
          language === 'hi' ? 'परमानेंट बिजनेस QR' : 'Permanent Business QR'
        }
        subtitle={
          language === 'hi'
            ? 'इस बिजनेस में कोई भी बदलाव करने पर यही QR कोड हमेशा अपडेटेड प्रोफाइल खोलेगा — इसे डायरेक्ट किसी को भी शेयर करें।'
            : 'This unique QR opens only this business profile directly and updates automatically.'
        }
        url={
          previewQrBusiness
            ? `${getPublicSiteOrigin()}/business/${previewQrBusiness.id}`
            : ''
        }
        fileName={`${previewQrBusiness?.id || 'business'}-Permanent-QR.png`}
        primaryActionLabel={
          language === 'hi' ? 'फुल प्रोफाइल खोलें' : 'Open Full Profile'
        }
        onPrimaryAction={
          previewQrBusiness
            ? () => {
                const id = previewQrBusiness.id;
                setPreviewQrBusiness(null);
                navigate(`/business/${id}`);
              }
            : undefined
        }
      />

      {/* Quick QR Share Modal for Selected Category */}
      <QrShareModal
        isOpen={showCategoryQr && masterFilterCategory !== 'all'}
        onClose={() => setShowCategoryQr(false)}
        title={
          t.categories[masterFilterCategory as keyof typeof t.categories] ||
          masterFilterCategory
        }
        badgeLabel={
          language === 'hi' ? 'यूनिक कैटेगरी QR' : 'Unique Category QR'
        }
        subtitle={
          language === 'hi'
            ? 'यह QR कोड स्कैन करने पर सीधे यही कैटेगरी खुलेगी।'
            : 'Scanning this unique QR opens only this category directly.'
        }
        url={`${getPublicSiteOrigin()}/category/${masterFilterCategory}`}
        fileName={`category-${masterFilterCategory}-QR.png`}
      />

      {blockNotice && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[1500] bg-brand-navy text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl">
          {blockNotice}
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportBiz)}
        onClose={() => setReportBiz(null)}
        targetType="business"
        targetId={reportBiz?.id || ''}
        sellerId={reportBiz?.ownerId}
        targetTitle={reportBiz?.name || ''}
      />

      <Footer />
    </motion.div>
  );
};

export default Home;
