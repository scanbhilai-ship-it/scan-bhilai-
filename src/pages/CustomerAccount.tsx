import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Bookmark,
  Trophy,
  Inbox,
  LogIn,
  LogOut,
  Trash2,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Store,
  Sparkles,
  Ticket,
  MessageCircle,
} from 'lucide-react';
import Footer from '../components/Footer';
import BlockedUsersCard from '../components/BlockedUsersCard';
import DeleteAccountSection from '../components/DeleteAccountSection';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  closeServiceRequest,
  fetchMyEnquiries,
  fetchMyServiceRequests,
  fetchQuotesForRequest,
  fetchSavedItems,
  toggleSavedItem,
} from '../utils/platformApi';
import {
  fetchQuizEntries,
  formatQuizTimeSec,
} from '../utils/monetizationApi';
import {
  LocalQuizRecord,
  buildQuizCouponCode,
  clearActiveAccountRole,
  readAccountRole,
  readLocalQuizHistory,
  readLocalSavedShops,
  removeLocalSavedShop,
  saveAccountRole,
} from '../utils/customerStorage';
import {
  BusinessEnquiry,
  QuizEntry,
  SavedItem,
  ServiceQuote,
  ServiceRequest,
} from '../types';

type Tab = 'saved' | 'quiz' | 'enquiries';

interface UnifiedSavedShop {
  id: string;
  itemType: 'business' | 'offer';
  itemId: string;
  title: string;
  subtitle: string;
  image: string;
  source: 'cloud' | 'local';
}

const CustomerAccount: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const { user, isAdmin, signInWithGoogle, logout } = useBusinesses();
  const [tab, setTab] = useState<Tab>('saved');

  useEffect(() => {
    if (user?.uid && !isAdmin && readAccountRole(user.uid) === 'merchant') {
      navigate('/merchant', { replace: true });
    }
  }, [user?.uid, isAdmin, navigate]);

  const handleCustomerSignIn = async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn?.uid) {
      saveAccountRole('customer', signedIn.uid);
    }
  };

  const handleLogout = async () => {
    clearActiveAccountRole();
    await logout();
  };

  const handleSwitchToMerchant = () => {
    saveAccountRole('merchant', user?.uid);
    navigate('/merchant');
  };

  const [cloudSaved, setCloudSaved] = useState<SavedItem[]>([]);
  const [localSaved, setLocalSaved] = useState(() => readLocalSavedShops());
  const [quizHistory, setQuizHistory] = useState<LocalQuizRecord[]>(() =>
    readLocalQuizHistory(true)
  );
  const [liveQuizEntries, setLiveQuizEntries] = useState<QuizEntry[]>([]);
  const [copiedCoupon, setCopiedCoupon] = useState<string>('');
  const [enquiries, setEnquiries] = useState<BusinessEnquiry[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [quotesMap, setQuotesMap] = useState<Record<string, ServiceQuote[]>>({});
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);

  useEffect(() => {
    setLocalSaved(readLocalSavedShops());
    setQuizHistory(readLocalQuizHistory(true));
    void fetchQuizEntries(120)
      .then(setLiveQuizEntries)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setCloudSaved([]);
      setEnquiries([]);
      setRequests([]);
      setQuotesMap({});
      return;
    }
    void fetchSavedItems(user.uid)
      .then(setCloudSaved)
      .catch(() => {});

    setLoadingEnquiries(true);
    void fetchMyEnquiries(user.uid)
      .then((list) => {
        const sorted = [...list].sort((a, b) => {
          const at =
            typeof (a.createdAt as { toMillis?: () => number })?.toMillis === 'function'
              ? (a.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          const bt =
            typeof (b.createdAt as { toMillis?: () => number })?.toMillis === 'function'
              ? (b.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          return bt - at;
        });
        setEnquiries(sorted);
      })
      .catch(() => {})
      .finally(() => setLoadingEnquiries(false));

    void fetchMyServiceRequests(user.uid)
      .then(async (list) => {
        setRequests(list);
        for (const r of list) {
          const qs = await fetchQuotesForRequest(r.id);
          setQuotesMap((prev) => ({ ...prev, [r.id]: qs }));
        }
      })
      .catch(() => {});
  }, [user?.uid]);

  const savedShops = useMemo<UnifiedSavedShop[]>(() => {
    const map = new Map<string, UnifiedSavedShop>();
    cloudSaved.forEach((item) => {
      const key = `${item.itemType}:${item.itemId}`;
      map.set(key, {
        id: item.id,
        itemType: item.itemType,
        itemId: item.itemId,
        title: item.title,
        subtitle: item.subtitle,
        image: item.image,
        source: 'cloud',
      });
    });
    localSaved.forEach((item) => {
      const key = `${item.itemType}:${item.itemId}`;
      if (!map.has(key)) {
        map.set(key, {
          id: item.id,
          itemType: item.itemType,
          itemId: item.itemId,
          title: item.title,
          subtitle: item.subtitle,
          image: item.image,
          source: 'local',
        });
      }
    });
    return Array.from(map.values());
  }, [cloudSaved, localSaved]);

  const handleRemoveSaved = async (shop: UnifiedSavedShop) => {
    if (shop.source === 'cloud' && user?.uid) {
      await toggleSavedItem(user.uid, {
        itemType: shop.itemType,
        itemId: shop.itemId,
        title: shop.title,
        subtitle: shop.subtitle,
        image: shop.image,
      });
      setCloudSaved((prev) => prev.filter((x) => x.itemId !== shop.itemId));
    }
    removeLocalSavedShop(shop.itemId, shop.itemType);
    setLocalSaved(readLocalSavedShops());
  };

  // Compute live rank among all-correct entries for each week
  const enrichedQuizRecords = useMemo(() => {
    return quizHistory.map((rec) => {
      const liveMatch = liveQuizEntries.find((e) => e.id === rec.id);
      const score = liveMatch?.score ?? rec.score;
      const total = liveMatch?.totalQuestions ?? rec.totalQuestions;
      const completionTimeMs = liveMatch?.completionTimeMs ?? rec.completionTimeMs;
      const weekKey = liveMatch?.weekKey || rec.weekKey;
      const weekAllCorrect = liveQuizEntries
        .filter(
          (e) =>
            (!weekKey || !e.weekKey || e.weekKey === weekKey) &&
            e.score === e.totalQuestions &&
            typeof e.completionTimeMs === 'number'
        )
        .sort((a, b) => (a.completionTimeMs || 999999) - (b.completionTimeMs || 999999));
      const rankIdx = weekAllCorrect.findIndex((e) => e.id === rec.id);
      const rank = rankIdx >= 0 ? rankIdx + 1 : null;
      const isTop3Winner = rank !== null && rank <= 3 && score === total;
      const couponCode = buildQuizCouponCode(rec.id, weekKey);
      return {
        ...rec,
        score,
        totalQuestions: total,
        completionTimeMs,
        weekKey,
        winnerPhotoApproved: Boolean(liveMatch?.winnerPhotoApproved ?? rec.winnerPhotoApproved),
        rank,
        isTop3Winner,
        couponCode,
      };
    });
  }, [quizHistory, liveQuizEntries]);

  const handleCopyCoupon = (code: string) => {
    try {
      void navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedCoupon(code);
    window.setTimeout(() => setCopiedCoupon(''), 2000);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        {/* Clean Customer Panel Hero */}
        <section className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-brand-navy text-white pt-8 pb-12 px-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-200">
                <User className="h-3.5 w-3.5" />
                {isHi ? 'यूज़र पैनल • User Panel' : 'User Panel • यूज़र पैनल'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black">
                {user
                  ? user.displayName || user.email
                  : isHi
                    ? 'नमस्ते यूज़र!'
                    : 'Welcome, User!'}
              </h1>
              <p className="text-xs sm:text-sm text-white/80 max-w-xl">
                {user
                  ? user.email
                  : isHi
                    ? 'अपनी पसंदीदा दुकानें, खेले गए क्विज़ का स्कोर/कूपन और भेजी गई पूछताछ एक जगह देखें।'
                    : 'Access your saved shops, weekly quiz scores & digital coupons, and business enquiries in one clean place.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/20 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <MessageCircle className="h-4 w-4" />
                {isHi ? 'मेरी चैट' : 'My Chats'}
              </Link>
              {user ? (
                <button
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider"
                >
                  <LogOut className="h-4 w-4" /> {isHi ? 'लॉगआउट' : 'Logout'}
                </button>
              ) : (
                <button
                  onClick={() => void handleCustomerSignIn()}
                  className="inline-flex items-center gap-2 bg-white text-emerald-900 hover:bg-emerald-50 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-md"
                >
                  <LogIn className="h-4 w-4" />
                  {isHi ? 'Google से लॉगिन करें' : 'Sign in with Google'}
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          {/* 3 Clean Customer Panel Tabs */}
          <div className="bg-white rounded-2xl p-2 shadow-md border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                tab === 'saved'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {isHi
                ? `पसंदीदा दुकानें (${savedShops.length})`
                : `Saved Shops (${savedShops.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('quiz')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                tab === 'quiz'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Trophy className="h-4 w-4" />
              {isHi
                ? `क्विज़ और कूपन (${enrichedQuizRecords.length})`
                : `My Quiz & Coupons (${enrichedQuizRecords.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('enquiries')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                tab === 'enquiries'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Inbox className="h-4 w-4" />
              {isHi
                ? `मेरी पूछताछ (${enquiries.length + requests.length})`
                : `My Enquiries (${enquiries.length + requests.length})`}
            </button>
          </div>

          {/* TAB 1: Saved Shops / पसंदीदा दुकानें */}
          {tab === 'saved' && (
            <div className="space-y-4">
              {savedShops.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                  <Bookmark className="h-10 w-10 text-emerald-500 mx-auto" />
                  <h2 className="text-lg font-black text-brand-navy">
                    {isHi ? 'अभी कोई दुकान सेव नहीं की गई है' : 'No Saved Shops Yet'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {isHi
                      ? 'डायरेक्टरी में किसी भी दुकान को खोलें और "Save" बटन दबाएं — वह यहाँ आसानी से दिखती रहेगी।'
                      : 'Open any business in the directory and tap Save to bookmark your favorite local shops here.'}
                  </p>
                  <Link
                    to="/directory"
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
                  >
                    {isHi ? 'दुकानें देखें' : 'Browse Directory'}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {savedShops.map((shop) => (
                    <div
                      key={`${shop.source}-${shop.id}`}
                      className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow"
                    >
                      {shop.image ? (
                        <img
                          src={shop.image}
                          alt={shop.title}
                          className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                          <Store className="h-6 w-6" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="text-[9px] font-black uppercase text-emerald-700">
                          {shop.itemType === 'offer'
                            ? isHi
                              ? 'ऑफर'
                              : 'Offer'
                            : isHi
                              ? 'दुकान'
                              : 'Saved Shop'}
                        </span>
                        <Link
                          to={shop.itemType === 'business' ? `/business/${shop.itemId}` : '/offers'}
                          className="block font-black text-sm text-brand-navy truncate hover:text-emerald-700"
                        >
                          {shop.title}
                        </Link>
                        <p className="text-[11px] text-slate-500 truncate">{shop.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSaved(shop)}
                        title={isHi ? 'हटाएं' : 'Remove'}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl flex-shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: My Quiz & Coupons / क्विज़ और कूपन */}
          {tab === 'quiz' && (
            <div className="space-y-4">
              {enrichedQuizRecords.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                  <Trophy className="h-10 w-10 text-amber-500 mx-auto" />
                  <h2 className="text-lg font-black text-brand-navy">
                    {isHi ? 'अभी कोई क्विज़ नहीं खेला गया है' : 'No Quiz Entries Yet'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {isHi
                      ? 'भिलाई-दुर्ग साप्ताहिक क्विज़ खेलें और अपना स्कोर, समय व डिजिटल कूपन कार्ड यहाँ पाएं।'
                      : 'Play the free Bhilai-Durg Weekly Quiz to track your score, exact speed time, and digital coupons/status cards here.'}
                  </p>
                  <Link
                    to="/#weekly-quiz"
                    className="inline-flex items-center gap-2 bg-brand-navy hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
                  >
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    {isHi ? 'साप्ताहिक क्विज़ खेलें' : 'Go to Weekly Quiz'}
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {enrichedQuizRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className={`rounded-3xl border overflow-hidden shadow-sm ${
                        rec.isTop3Winner
                          ? 'bg-gradient-to-br from-amber-50 via-white to-emerald-50 border-amber-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                              {rec.weekTitle}
                            </p>
                            <h3 className="text-lg font-black text-brand-navy mt-0.5">
                              {rec.participantName}
                            </h3>
                          </div>
                          {rec.isTop3Winner ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase whitespace-nowrap">
                              <Trophy className="h-3 w-3" />
                              {isHi ? `टॉप #${rec.rank} विजेता` : `Top #${rec.rank} Winner`}
                            </span>
                          ) : rec.score === rec.totalQuestions ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase whitespace-nowrap">
                              {rec.rank
                                ? isHi
                                  ? `रैंक #${rec.rank}`
                                  : `Rank #${rec.rank}`
                                : isHi
                                  ? 'सभी सही'
                                  : 'All Correct'}
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase whitespace-nowrap">
                              {isHi ? 'सहभागी कार्ड' : 'Participant Card'}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                            <p className="text-[10px] font-black uppercase text-slate-500">
                              {isHi ? 'स्कोर' : 'Score'}
                            </p>
                            <p className="text-xl font-black text-brand-navy mt-0.5">
                              {rec.score}/{rec.totalQuestions}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
                            <p className="text-[10px] font-black uppercase text-sky-700 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {isHi ? 'समय' : 'Speed Time'}
                            </p>
                            <p className="text-xl font-black text-sky-900 mt-0.5 tabular-nums">
                              {formatQuizTimeSec(rec.completionTimeMs, isHi ? 'सेकंड' : 'sec')}
                            </p>
                          </div>
                        </div>

                        {/* Digital Coupon / Status Card */}
                        <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                              <Ticket className="h-3.5 w-3.5" />
                              {rec.isTop3Winner
                                ? isHi
                                  ? 'डिजिटल इनाम कूपन / स्टेटस कोड'
                                  : 'Digital Prize Coupon Code'
                                : isHi
                                  ? 'डिजिटल क्विज़ स्टेटस कार्ड कोड'
                                  : 'Digital Quiz Status Code'}
                            </p>
                            <p className="font-mono text-sm font-black text-brand-navy tracking-wider mt-0.5">
                              {rec.couponCode}
                            </p>
                            {rec.prizeText && rec.isTop3Winner && (
                              <p className="text-[11px] font-bold text-emerald-800 mt-0.5">
                                {rec.prizeText}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCoupon(rec.couponCode)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider hover:bg-slate-800"
                          >
                            {copiedCoupon === rec.couponCode ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-300" />
                                {isHi ? 'कॉपी हुआ' : 'Copied'}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                {isHi ? 'कोड कॉपी करें' : 'Copy Code'}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: My Enquiries / मेरी पूछताछ */}
          {tab === 'enquiries' && (
            <div className="space-y-4">
              {!user ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
                  <Inbox className="h-10 w-10 text-emerald-600 mx-auto" />
                  <h2 className="text-lg font-black text-brand-navy">
                    {isHi
                      ? 'अपनी पूछताछ देखने के लिए लॉगिन करें'
                      : 'Sign In to View Your Enquiries'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {isHi
                      ? 'आपने जिन दुकानों को पूछताछ भेजी है, उनकी पूरी सूची और जवाब यहाँ दिखेंगे।'
                      : 'Sign in with Google to see every business enquiry you sent and check its live reply status.'}
                  </p>
                  <button
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
                  >
                    <LogIn className="h-4 w-4" />
                    {isHi ? 'Google से लॉगिन करें' : 'Sign in with Google'}
                  </button>
                </div>
              ) : loadingEnquiries ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm font-bold text-slate-500">
                  {isHi ? 'पूछताछ लोड हो रही है...' : 'Loading your enquiries...'}
                </div>
              ) : enquiries.length === 0 && requests.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                  <Inbox className="h-10 w-10 text-slate-400 mx-auto" />
                  <h2 className="text-lg font-black text-brand-navy">
                    {isHi ? 'आपने अभी कोई पूछताछ नहीं भेजी है' : 'No Enquiries Sent Yet'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {isHi
                      ? 'किसी भी दुकान की प्रोफाइल से सीधा संदेश भेजें या "सर्विस चाहिए?" में अपनी आवश्यकता दर्ज करें।'
                      : 'Send a direct enquiry from any business profile or post a requirement in Need a Service.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      to="/directory"
                      className="inline-flex bg-brand-navy text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
                    >
                      {isHi ? 'दुकानें खोजें' : 'Explore Shops'}
                    </Link>
                    <Link
                      to="/requests"
                      className="inline-flex bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
                    >
                      {isHi ? 'सर्विस चाहिए?' : 'Need a Service?'}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {enquiries.length > 0 && (
                    <div className="space-y-3">
                      {enquiries.map((enq) => (
                        <div
                          key={enq.id}
                          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <Link
                                to={`/business/${enq.businessId}`}
                                className="font-black text-brand-navy text-base hover:text-emerald-700 inline-flex items-center gap-1"
                              >
                                {enq.businessName}
                                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                              </Link>
                              <p className="text-[11px] font-bold text-slate-500">
                                {enq.customerPhone}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                enq.status === 'replied'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : enq.status === 'closed'
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {enq.status === 'replied'
                                ? isHi
                                  ? 'जवाब मिला'
                                  : 'Replied'
                                : enq.status === 'closed'
                                  ? isHi
                                    ? 'बंद'
                                    : 'Closed'
                                  : isHi
                                    ? 'नई पूछताछ'
                                    : 'New'}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                            {enq.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {requests.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                        {isHi ? 'मेरी सर्विस रिक्वेस्ट' : 'My Service Requests'}
                      </h3>
                      {requests.map((r) => (
                        <div
                          key={r.id}
                          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="font-black text-brand-navy text-base">
                                {r.serviceTitle}
                              </h4>
                              <p className="text-xs text-slate-500">
                                {r.area ? `${r.area}, ` : ''}
                                {r.city} • {r.status}
                              </p>
                            </div>
                            {r.status === 'open' && (
                              <button
                                onClick={async () => {
                                  await closeServiceRequest(r.id);
                                  setRequests((prev) =>
                                    prev.map((x) =>
                                      x.id === r.id ? { ...x, status: 'closed' } : x
                                    )
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[10px] font-black uppercase"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {isHi ? 'बंद करें' : 'Close Request'}
                              </button>
                            )}
                          </div>
                          {(quotesMap[r.id] || []).length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                              <p className="text-[10px] font-black uppercase text-brand-green">
                                {isHi ? 'व्यापारियों के कोटेशन' : 'Merchant Quotations'}
                              </p>
                              {(quotesMap[r.id] || []).map((q) => (
                                <div
                                  key={q.id}
                                  className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs"
                                >
                                  <p className="font-black text-brand-navy">
                                    {q.businessName} — {q.priceNote}
                                  </p>
                                  <p className="text-slate-600 mt-0.5">{q.message}</p>
                                  <p className="font-bold text-emerald-700 mt-1">
                                    {isHi ? 'संपर्क' : 'Contact'}: {q.contactPhone}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="space-y-4">
            <BlockedUsersCard />
            <DeleteAccountSection />
          </div>

          {/* Subtle role switch link at the bottom only */}
          <div className="pt-6 text-center">
            <button
              type="button"
              onClick={handleSwitchToMerchant}
              className="text-xs font-bold text-slate-400 hover:text-brand-navy underline underline-offset-4 transition-colors"
            >
              {isHi ? 'व्यापारी के रूप में स्विच करें' : 'Switch to Merchant Panel'}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CustomerAccount;
