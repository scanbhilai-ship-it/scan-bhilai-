import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Tag,
  BarChart3,
  Inbox,
  MessageSquarePlus,
  CreditCard,
  LogIn,
  Plus,
  Trash2,
  QrCode,
  CheckCircle2,
  ExternalLink,
  Send,
  MessageCircle,
  Heart,
  Phone,
  Calendar,
} from 'lucide-react';
import Footer from '../components/Footer';
import BlockedUsersCard from '../components/BlockedUsersCard';
import DeleteAccountSection from '../components/DeleteAccountSection';
import QrShareModal from '../components/QrShareModal';
import FreeTrialRenewalCard from '../components/FreeTrialRenewalCard';
import BusinessLikesModal from '../components/BusinessLikesModal';
import { RoleSelectionContent } from '../components/RoleSelectionModal';
import { getBusinessDateRange, isBusinessExpired } from '../utils/planFeatures';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { fetchBusinessStats } from '../utils/leadTracker';
import {
  BusinessLikeSummary,
  fetchOwnerLikesSummaryMap,
} from '../utils/likesApi';
import {
  clearActiveAccountRole,
  readAccountRole,
  saveAccountRole,
} from '../utils/customerStorage';
import {
  createLocalOffer,
  deleteLocalOffer,
  fetchMerchantEnquiries,
  fetchOpenServiceRequests,
  fetchOwnerOffers,
  submitServiceQuote,
  todayIsoDate,
  updateEnquiryStatus,
} from '../utils/platformApi';
import {
  fetchOwnerLeads,
  updateLeadStatus,
} from '../utils/monetizationApi';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  Business,
  BusinessEnquiry,
  BusinessLead,
  BusinessStats,
  LocalOffer,
  ServiceRequest,
} from '../types';

type Tab = 'overview' | 'businesses' | 'offers' | 'enquiries' | 'leads' | 'subscription';

const MerchantDashboard: React.FC = () => {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { user, isAdmin, myBusinesses, masterSettings, logout, updateBusiness } = useBusinesses();
  const [tab, setTab] = useState<Tab>('overview');

  useEffect(() => {
    if (user?.uid && !isAdmin && readAccountRole(user.uid) === 'customer') {
      navigate('/account', { replace: true });
    }
  }, [user?.uid, isAdmin, navigate]);

  const handleLogout = async () => {
    clearActiveAccountRole();
    await logout();
  };

  const handleSwitchToCustomer = () => {
    saveAccountRole('customer', user?.uid);
    navigate('/account');
  };
  const [statsMap, setStatsMap] = useState<Record<string, BusinessStats>>({});
  const [likesMap, setLikesMap] = useState<Record<string, BusinessLikeSummary>>({});
  const [likesBiz, setLikesBiz] = useState<Business | null>(null);
  const [offers, setOffers] = useState<LocalOffer[]>([]);
  const [enquiries, setEnquiries] = useState<BusinessEnquiry[]>([]);
  const [quoteLeads, setQuoteLeads] = useState<BusinessLead[]>([]);
  const [openRequests, setOpenRequests] = useState<ServiceRequest[]>([]);
  const [qrBiz, setQrBiz] = useState<Business | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Quick edit services / offer / timings for first selected business
  const [editBizId, setEditBizId] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [servicesText, setServicesText] = useState('');
  const [editOfferTitle, setEditOfferTitle] = useState('');
  const [savingBiz, setSavingBiz] = useState(false);

  // New Offer Form
  const [offerForm, setOfferForm] = useState({
    businessId: '',
    title: '',
    itemName: '',
    description: '',
    originalPrice: '',
    offerPrice: '',
    discountPercent: '',
    startDate: todayIsoDate(),
    endDate: todayIsoDate(),
    image: '',
    terms: '',
  });
  const [creatingOffer, setCreatingOffer] = useState(false);

  // Quote Form
  const [quoteReqId, setQuoteReqId] = useState('');
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteMsg, setQuoteMsg] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    void fetchOwnerOffers(user.uid)
      .then(setOffers)
      .catch(() => {});
    void fetchMerchantEnquiries(user.uid)
      .then(setEnquiries)
      .catch(() => {});
    void fetchOwnerLeads(user.uid)
      .then(setQuoteLeads)
      .catch(() => {});
    void fetchOpenServiceRequests(40).then(setOpenRequests);

    myBusinesses.forEach((b) => {
      void fetchBusinessStats(b.id).then((st) => {
        if (st) {
          setStatsMap((prev) => ({ ...prev, [b.id]: st }));
        }
      });
    });

    if (myBusinesses.length > 0) {
      void fetchOwnerLikesSummaryMap(myBusinesses.map((b) => b.id)).then(setLikesMap);
    }

    if (myBusinesses.length > 0 && !offerForm.businessId) {
      setOfferForm((p) => ({ ...p, businessId: myBusinesses[0].id }));
    }
    if (myBusinesses.length > 0 && !editBizId) {
      setEditBizId(myBusinesses[0].id);
      setEditAddress(myBusinesses[0].address || '');
      setServicesText((myBusinesses[0].services || []).join(', '));
      setEditOfferTitle(myBusinesses[0].offerTitle || '');
    }
  }, [user?.uid, myBusinesses.length]);

  if (!user) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-10 max-w-2xl w-full">
            <RoleSelectionContent />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const totals = (Object.values(statsMap) as BusinessStats[]).reduce<{
    views: number;
    calls: number;
    whatsapp: number;
    maps: number;
    shares: number;
  }>(
    (acc, s) => ({
      views: acc.views + (s.views || 0),
      calls: acc.calls + (s.calls || 0),
      whatsapp: acc.whatsapp + (s.whatsapp || 0),
      maps: acc.maps + (s.maps || 0),
      shares: acc.shares + (s.shares || 0),
    }),
    { views: 0, calls: 0, whatsapp: 0, maps: 0, shares: 0 }
  );

  const handleSaveQuickBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBizId) return;
    setSavingBiz(true);
    setStatusMsg('');
    try {
      const services = servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateBusiness(editBizId, {
        ...(editAddress.trim() ? { address: editAddress.trim() } : {}),
        services,
        offerTitle: editOfferTitle,
      });
      setStatusMsg(language === 'hi' ? 'पूरा पता, सेवाएं व ऑफर अपडेट हो गए!' : 'Full address, services & offer updated!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to update business.');
    } finally {
      setSavingBiz(false);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBiz = myBusinesses.find((b) => b.id === offerForm.businessId) || myBusinesses[0];
    if (!targetBiz) {
      setStatusMsg(language === 'hi' ? 'पहले एक बिजनेस रजिस्टर करें।' : 'Please register a business first.');
      return;
    }
    setCreatingOffer(true);
    setStatusMsg('');
    try {
      await createLocalOffer({
        businessId: targetBiz.id,
        businessName: targetBiz.name,
        category: targetBiz.category,
        area: targetBiz.address || 'Bhilai',
        title: offerForm.title,
        itemName: offerForm.itemName,
        description: offerForm.description,
        originalPrice: offerForm.originalPrice ? Number(offerForm.originalPrice) : undefined,
        offerPrice: offerForm.offerPrice ? Number(offerForm.offerPrice) : undefined,
        discountPercent: offerForm.discountPercent ? Number(offerForm.discountPercent) : undefined,
        startDate: offerForm.startDate,
        endDate: offerForm.endDate,
        image: offerForm.image,
        terms: offerForm.terms,
        contactPhone: targetBiz.phone,
        trusted: Boolean(targetBiz.trustedOffers),
      });
      setStatusMsg(
        targetBiz.trustedOffers
          ? language === 'hi'
            ? 'ऑफर सीधे लाइव हो गया!'
            : 'Offer published live!'
          : language === 'hi'
            ? 'ऑफर सबमिट हो गया — एडमिन अप्रूवल के बाद लाइव दिखेगा।'
            : 'Offer submitted for Admin approval!'
      );
      setOfferForm({
        ...offerForm,
        title: '',
        itemName: '',
        description: '',
        originalPrice: '',
        offerPrice: '',
        discountPercent: '',
        image: '',
        terms: '',
      });
      const updated = await fetchOwnerOffers(user.uid);
      setOffers(updated);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to publish offer.');
    } finally {
      setCreatingOffer(false);
    }
  };

  const handleDeleteOffer = async (id: string) => {
    await deleteLocalOffer(id);
    setOffers((prev) => prev.filter((o) => o.id !== id));
  };

  const handleSendQuote = async (req: ServiceRequest) => {
    const biz = myBusinesses[0];
    if (!biz) return;
    await submitServiceQuote({
      requestId: req.id,
      businessId: biz.id,
      businessName: biz.name,
      priceNote: quotePrice,
      message: quoteMsg,
      contactPhone: biz.phone,
    });
    setStatusMsg(language === 'hi' ? 'कोटेशन भेज दिया गया!' : 'Quotation sent!');
    setQuoteReqId('');
    setQuotePrice('');
    setQuoteMsg('');
  };

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: language === 'hi' ? 'ओवरव्यू' : 'Overview', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { key: 'businesses', label: language === 'hi' ? 'मेरी दुकानें व QR' : 'My Business & QR', icon: <Store className="h-3.5 w-3.5" /> },
    { key: 'enquiries', label: language === 'hi' ? `पूछताछ (${enquiries.length + quoteLeads.length})` : `Enquiries (${enquiries.length + quoteLeads.length})`, icon: <Inbox className="h-3.5 w-3.5" /> },
    { key: 'leads', label: language === 'hi' ? 'ग्राहक लीड्स' : 'Customer Leads', icon: <MessageSquarePlus className="h-3.5 w-3.5" /> },
    { key: 'offers', label: language === 'hi' ? 'ऑफर्स' : 'Offers', icon: <Tag className="h-3.5 w-3.5" /> },
    { key: 'subscription', label: language === 'hi' ? 'प्लान व सहायता' : 'Plan & Help', icon: <CreditCard className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-8 pb-12 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                {language === 'hi' ? 'व्यापारी पैनल • Merchant Panel' : 'Merchant Panel • व्यापारी पैनल'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-black mt-1">
                {user.displayName || user.email}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 px-3.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <MessageCircle className="h-4 w-4" />
                {language === 'hi' ? 'चैट इनबॉक्स' : 'Chat Inbox'}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-3.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <LogIn className="h-4 w-4 rotate-180" />
                {language === 'hi' ? 'लॉगआउट' : 'Logout'}
              </button>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 bg-brand-green hover:bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <Plus className="h-4 w-4" />
                {language === 'hi' ? 'अपना बिजनेस रजिस्टर करें' : 'Apna Business Register Karein'}
              </Link>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          <div className="bg-white rounded-2xl p-2 shadow-md border border-slate-200 flex gap-1.5 overflow-x-auto">
            {tabs.map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap ${
                  tab === item.key ? 'bg-brand-navy text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {statusMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {myBusinesses.length === 0 && (
            <div className="bg-gradient-to-br from-emerald-50 to-white rounded-3xl border-2 border-emerald-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                  <Store className="h-3 w-3" />
                  {language === 'hi' ? 'शुरू करें' : 'Get Started'}
                </span>
                <h2 className="text-xl font-black text-brand-navy">
                  {language === 'hi'
                    ? 'अभी आपका कोई बिजनेस रजिस्टर्ड नहीं है'
                    : 'No Business Registered Yet'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                  {language === 'hi'
                    ? 'अपना बिजनेस रजिस्टर करें और तुरंत परमानेंट QR कोड, एक्टिव प्लान ट्रैकिंग और ग्राहकों की सीधी पूछताछ (Leads) पाएं।'
                    : 'Register your shop or service to get your permanent QR code, active plan & expiry tracking, and direct customer enquiries.'}
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-brand-green hover:bg-emerald-600 text-white px-6 py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                {language === 'hi' ? 'अपना बिजनेस रजिस्टर करें' : 'Apna Business Register Karein'}
              </Link>
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Profile Views', val: totals.views },
                  { label: 'Calls', val: totals.calls },
                  { label: 'WhatsApp', val: totals.whatsapp },
                  { label: 'Maps', val: totals.maps },
                  { label: 'Shares', val: totals.shares },
                ].map((k) => (
                  <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                    <p className="text-2xl font-black text-brand-navy">{k.val}</p>
                    <p className="text-[10px] font-black uppercase text-slate-400 mt-1">{k.label}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-[10px] font-black uppercase text-slate-400">My Businesses</p>
                  <p className="text-3xl font-black text-brand-navy mt-1">{myBusinesses.length}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-[10px] font-black uppercase text-slate-400">My Offers</p>
                  <p className="text-3xl font-black text-brand-green mt-1">{offers.length}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('enquiries')}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-amber-300 transition-colors"
                >
                  <p className="text-[10px] font-black uppercase text-slate-400">
                    {language === 'hi' ? 'ग्राहक पूछताछ / लीड्स' : 'Enquiries & Leads'}
                  </p>
                  <p className="text-3xl font-black text-amber-600 mt-1">
                    {enquiries.length + quoteLeads.length}
                  </p>
                </button>
                {(() => {
                  const totalLikes = (Object.values(likesMap) as BusinessLikeSummary[]).reduce(
                    (s, x) => s + x.total,
                    0
                  );
                  const totalUnseen = (Object.values(likesMap) as BusinessLikeSummary[]).reduce(
                    (s, x) => s + x.unseen,
                    0
                  );
                  const firstUnseenBiz = myBusinesses.find(
                    (b) => (likesMap[b.id]?.unseen || 0) > 0
                  ) || myBusinesses[0];
                  return (
                    <button
                      type="button"
                      onClick={() => firstUnseenBiz && setLikesBiz(firstUnseenBiz)}
                      className={`text-left rounded-2xl border p-5 transition-all relative ${
                        totalUnseen > 0
                          ? 'bg-gradient-to-br from-rose-500 to-pink-600 border-rose-400 text-white shadow-lg ring-2 ring-amber-300'
                          : 'bg-white border-rose-200 text-brand-navy hover:bg-rose-50'
                      }`}
                    >
                      {totalUnseen > 0 && (
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-amber-300 text-brand-navy text-[9px] font-black uppercase animate-pulse">
                          {totalUnseen} {language === 'hi' ? 'नए' : 'NEW'}
                        </span>
                      )}
                      <p
                        className={`text-[10px] font-black uppercase flex items-center gap-1 ${
                          totalUnseen > 0 ? 'text-rose-100' : 'text-rose-600'
                        }`}
                      >
                        <Heart className="h-3 w-3 fill-current" />
                        {language === 'hi' ? 'कुल लाइक' : 'Total Likes'}
                      </p>
                      <p className="text-3xl font-black mt-1">{totalLikes}</p>
                      <p
                        className={`text-[10px] font-bold mt-1 ${
                          totalUnseen > 0 ? 'text-rose-100' : 'text-slate-400'
                        }`}
                      >
                        {language === 'hi' ? 'देखने के लिए क्लिक करें →' : 'Tap to see who liked →'}
                      </p>
                    </button>
                  );
                })()}
              </div>

              {myBusinesses.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-brand-green flex-shrink-0" />
                    <h3 className="text-sm font-black uppercase tracking-wide text-brand-navy">
                      {language === 'hi'
                        ? 'मेरे विज्ञापनों की वैधता तारीख (कब से कब तक)'
                        : 'My Ad Validity Dates (Start – End)'}
                    </h3>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {myBusinesses.map((biz) => {
                      const dr = getBusinessDateRange(biz, language);
                      return (
                        <div
                          key={`ov-date-${biz.id}`}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                            dr.isExpired
                              ? 'bg-rose-50 border-rose-200'
                              : dr.isPending
                                ? 'bg-amber-50 border-amber-200'
                                : 'bg-emerald-50/70 border-emerald-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-brand-navy truncate">
                              {biz.name}
                            </p>
                            <p className="text-[11px] font-bold text-slate-700 mt-0.5 break-words">
                              {dr.rangeText ||
                                (language === 'hi'
                                  ? 'तारीख एक्टिवेशन के बाद अपडेट होगी'
                                  : 'Date updates upon activation')}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase whitespace-nowrap flex-shrink-0 ${
                              dr.isExpired
                                ? 'bg-rose-600 text-white'
                                : dr.isPending
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-brand-green text-white'
                            }`}
                          >
                            {dr.isExpired
                              ? language === 'hi'
                                ? 'समाप्त'
                                : 'Expired'
                              : dr.daysLeft !== null
                                ? language === 'hi'
                                  ? `${dr.daysLeft} दिन शेष`
                                  : `${dr.daysLeft}d left`
                                : language === 'hi'
                                  ? 'पेंडिंग'
                                  : 'Pending'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {myBusinesses
                .filter(
                  (b) =>
                    b.plan === 'free' &&
                    (b.paymentStatus === 'expired' || isBusinessExpired(b.validUntil))
                )
                .map((biz) => (
                  <div key={`ov-cd-${biz.id}`} className="space-y-1.5">
                    <p className="text-xs font-black uppercase tracking-wider text-rose-700">
                      {biz.name}
                    </p>
                    <FreeTrialRenewalCard business={biz} />
                  </div>
                ))}
            </div>
          )}

          {tab === 'businesses' && (
            <div className="space-y-5">
              {myBusinesses.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                  <p className="font-black text-brand-navy">
                    {language === 'hi' ? 'अभी कोई बिजनेस इस अकाउंट से नहीं जुड़ा है।' : 'No businesses linked to this account yet.'}
                  </p>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 bg-brand-green text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase"
                  >
                    <Plus className="h-4 w-4" />
                    {language === 'hi' ? 'अपना बिजनेस रजिस्टर करें' : 'Apna Business Register Karein'}
                  </Link>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    {myBusinesses.map((biz) => {
                      const bizExpired =
                        biz.paymentStatus === 'expired' ||
                        isBusinessExpired(biz.validUntil);
                      const dr = getBusinessDateRange(biz, language);
                      return (
                        <div key={biz.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-black text-brand-navy text-lg">{biz.name}</h3>
                              <p className="text-xs text-slate-500 uppercase font-bold">
                                Plan: {biz.plan} • Status: {bizExpired ? 'Expired / Paused' : biz.paymentStatus}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase whitespace-nowrap ${
                                bizExpired
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : biz.isActive
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {bizExpired
                                ? 'Expired / Paused'
                                : biz.isActive
                                  ? 'Live'
                                  : 'Pending'}
                            </span>
                          </div>
                          <div
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                              dr.isExpired
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : dr.isPending
                                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                                  : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 min-w-0 break-words">
                              <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                              <span>
                                <strong className="uppercase text-[10px] mr-1">
                                  {language === 'hi' ? 'अवधि:' : 'Ad Period:'}
                                </strong>
                                {dr.rangeText ||
                                  (language === 'hi'
                                    ? 'एक्टिवेशन पेंडिंग'
                                    : 'Pending Activation')}
                              </span>
                            </span>
                            {!dr.isExpired && dr.daysLeft !== null && (
                              <span className="px-2 py-0.5 rounded-full bg-white/90 border border-emerald-200 text-[10px] font-black text-emerald-700 whitespace-nowrap">
                                {language === 'hi'
                                  ? `${dr.daysLeft} दिन शेष`
                                  : `${dr.daysLeft}d left`}
                              </span>
                            )}
                          </div>
                          {bizExpired && biz.plan === 'free' && (
                            <FreeTrialRenewalCard business={biz} compact />
                          )}
                          <div className="flex flex-wrap gap-2">
                            <Link
                              to={`/business/${biz.id}`}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Open & Full Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setQrBiz(biz)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase"
                            >
                              <QrCode className="h-3.5 w-3.5" /> Download QR
                            </button>
                            {(() => {
                              const ls = likesMap[biz.id] || { total: 0, unseen: 0 };
                              return (
                                <button
                                  type="button"
                                  onClick={() => setLikesBiz(biz)}
                                  className={`relative inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                                    ls.unseen > 0
                                      ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white border-rose-500 shadow-md ring-2 ring-amber-300'
                                      : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                  }`}
                                >
                                  <Heart className={`h-3.5 w-3.5 ${ls.unseen > 0 ? 'fill-amber-300 text-amber-300' : 'fill-rose-500'}`} />
                                  {language === 'hi'
                                    ? ls.unseen > 0
                                      ? `${ls.total} लाइक (${ls.unseen} नए!)`
                                      : `लाइक (${ls.total})`
                                    : ls.unseen > 0
                                      ? `${ls.total} Likes (${ls.unseen} NEW)`
                                      : `Likes (${ls.total})`}
                                  {ls.unseen > 0 && (
                                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping absolute -top-1 -right-1" />
                                  )}
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSaveQuickBiz} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <h3 className="font-black text-sm text-brand-navy uppercase">
                      {language === 'hi' ? 'पूरा पता, सेवाएं व मेन ऑफर जल्दी अपडेट करें' : 'Quick Update Full Address, Services & Main Offer'}
                    </h3>
                    <select
                      value={editBizId}
                      onChange={(e) => {
                        const chosen = myBusinesses.find((b) => b.id === e.target.value);
                        setEditBizId(e.target.value);
                        setEditAddress(chosen?.address || '');
                        setServicesText((chosen?.services || []).join(', '));
                        setEditOfferTitle(chosen?.offerTitle || '');
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                    >
                      {myBusinesses.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      placeholder={
                        language === 'hi'
                          ? 'पूरा पता / लैंडमार्क (मकान/प्लॉट, सड़क, एरिया, पिनकोड)'
                          : 'Full Street Address / Landmark (Plot/Shop, Street, Area, Pincode)'
                      }
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2.5 text-sm font-semibold focus:outline-none focus:border-brand-green"
                    />
                    <input
                      placeholder={language === 'hi' ? 'सर्विस कॉमा से अलग लिखें (जैसे AC Repair, Gas Refill)' : 'Services (comma separated)'}
                      value={servicesText}
                      onChange={(e) => setServicesText(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder={language === 'hi' ? 'मेन प्रोफाइल ऑफर' : 'Main Profile Offer'}
                      value={editOfferTitle}
                      onChange={(e) => setEditOfferTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={savingBiz}
                      className="px-5 py-2.5 rounded-xl bg-brand-green text-white text-xs font-black uppercase disabled:opacity-60"
                    >
                      {savingBiz ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {tab === 'offers' && (
            <div className="space-y-6">
              {myBusinesses.length === 0 ? (
                <p className="bg-white rounded-2xl p-6 text-sm text-slate-600 border border-slate-200">
                  Register a business first to publish offers.
                </p>
              ) : (
                <form onSubmit={handleCreateOffer} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                  <h3 className="font-black text-brand-navy uppercase text-base">
                    {language === 'hi' ? 'नया ऑफर पब्लिश करें' : 'Create Local Offer'}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <select
                      value={offerForm.businessId}
                      onChange={(e) => setOfferForm({ ...offerForm, businessId: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      {myBusinesses.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                    <input
                      required
                      placeholder="Offer Title *"
                      value={offerForm.title}
                      onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Product / Service Name"
                      value={offerForm.itemName}
                      onChange={(e) => setOfferForm({ ...offerForm, itemName: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Original Price (₹)"
                      value={offerForm.originalPrice}
                      onChange={(e) => setOfferForm({ ...offerForm, originalPrice: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Offer Price (₹)"
                      value={offerForm.offerPrice}
                      onChange={(e) => setOfferForm({ ...offerForm, offerPrice: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Discount %"
                      value={offerForm.discountPercent}
                      onChange={(e) => setOfferForm({ ...offerForm, discountPercent: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="date"
                      value={offerForm.startDate}
                      onChange={(e) => setOfferForm({ ...offerForm, startDate: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="date"
                      value={offerForm.endDate}
                      onChange={(e) => setOfferForm({ ...offerForm, endDate: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Image URL (optional)"
                      value={offerForm.image}
                      onChange={(e) => setOfferForm({ ...offerForm, image: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Description & Terms"
                    value={offerForm.description}
                    onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={creatingOffer}
                    className="px-6 py-2.5 rounded-xl bg-brand-green text-white text-xs font-black uppercase tracking-wider disabled:opacity-60"
                  >
                    {creatingOffer ? 'Publishing...' : 'Submit Offer'}
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {offers.map((o) => (
                  <div
                    key={o.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-black text-brand-navy text-sm">{o.title}</p>
                      <p className="text-xs text-slate-500">
                        {o.businessName} • Valid {o.startDate} → {o.endDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[10px] font-black uppercase">
                        {o.approvalStatus}
                      </span>
                      <button
                        onClick={() => void handleDeleteOffer(o.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-6">
              {/* Direct Quote Leads (from business profile Request Quote / Enquiry form) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-black text-sm text-brand-navy uppercase tracking-wide">
                    {language === 'hi'
                      ? `डायरेक्ट कोट / इंक्वायरी लीड्स (${quoteLeads.length})`
                      : `Direct Quote / Enquiry Leads (${quoteLeads.length})`}
                  </h3>
                  {quoteLeads.filter((l) => l.status === 'new').length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                      {quoteLeads.filter((l) => l.status === 'new').length}{' '}
                      {language === 'hi' ? 'नई' : 'NEW'}
                    </span>
                  )}
                </div>
                {quoteLeads.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                    {language === 'hi'
                      ? 'अभी तक कोई डायरेक्ट कोट या इंक्वायरी नहीं आई है।'
                      : 'No direct quote or enquiry leads yet.'}
                  </div>
                ) : (
                  quoteLeads.map((lead) => {
                    const cleanDigits = lead.customerPhone.replace(/\D/g, '');
                    const waNum = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                    return (
                      <div
                        key={lead.id}
                        className={`bg-white rounded-2xl border p-4 space-y-2.5 ${
                          lead.status === 'new'
                            ? 'border-amber-300 ring-1 ring-amber-200'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-black text-sm text-brand-navy">
                              {lead.customerName}
                            </p>
                            <p className="text-xs text-brand-green font-bold">
                              {lead.customerPhone} • {lead.businessName}
                            </p>
                          </div>
                          <select
                            value={lead.status}
                            onChange={async (e) => {
                              const next = e.target.value as BusinessLead['status'];
                              try {
                                await updateLeadStatus(lead.id, next);
                                setQuoteLeads((prev) =>
                                  prev.map((x) =>
                                    x.id === lead.id ? { ...x, status: next } : x
                                  )
                                );
                              } catch {
                                setStatusMsg(
                                  language === 'hi'
                                    ? 'स्टेटस अपडेट नहीं हो सका।'
                                    : 'Could not update lead status.'
                                );
                              }
                            }}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold bg-slate-50"
                          >
                            <option value="new">{language === 'hi' ? 'नया (New)' : 'New'}</option>
                            <option value="contacted">{language === 'hi' ? 'बात हुई (Contacted)' : 'Contacted'}</option>
                            <option value="closed">{language === 'hi' ? 'बंद (Closed)' : 'Closed'}</option>
                          </select>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {lead.requirement}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <a
                            href={`tel:${lead.customerPhone}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                          >
                            <Phone className="h-3 w-3" />
                            {language === 'hi' ? 'कॉल करें' : 'Call'}
                          </a>
                          {waNum.length >= 10 && (
                            <a
                              href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                                `नमस्ते ${lead.customerName}, ${lead.businessName} से संपर्क कर रहे हैं।`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-green text-white text-[10px] font-black uppercase"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Standard Business Enquiries */}
              <div className="space-y-3">
                <h3 className="font-black text-sm text-brand-navy uppercase tracking-wide">
                  {language === 'hi'
                    ? `अन्य ग्राहक पूछताछ (${enquiries.length})`
                    : `Customer Enquiries (${enquiries.length})`}
                </h3>
                {enquiries.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                    {language === 'hi' ? 'अभी कोई अन्य पूछताछ नहीं है।' : 'No customer enquiries yet.'}
                  </div>
                ) : (
                  enquiries.map((enq) => (
                    <div key={enq.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-black text-sm text-brand-navy">{enq.customerName}</p>
                          <p className="text-xs text-brand-green font-bold">{enq.customerPhone} • {enq.businessName}</p>
                        </div>
                        <select
                          value={enq.status}
                          onChange={async (e) => {
                            const next = e.target.value as BusinessEnquiry['status'];
                            await updateEnquiryStatus(enq.id, next);
                            setEnquiries((prev) => prev.map((x) => (x.id === enq.id ? { ...x, status: next } : x)));
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="new">New</option>
                          <option value="replied">Replied</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                      <p className="text-xs text-slate-600">{enq.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'leads' && (
            <div className="space-y-3">
              {openRequests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No open customer service requests right now.
                </div>
              ) : (
                openRequests.map((req) => (
                  <div key={req.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black uppercase text-brand-green">{req.category}</span>
                        <h4 className="font-black text-brand-navy text-sm">{req.serviceTitle}</h4>
                        <p className="text-xs text-slate-500">
                          {req.area ? `${req.area}, ` : ''}{req.city} {req.budget ? `• Budget: ${req.budget}` : ''}
                        </p>
                      </div>
                      {myBusinesses.length > 0 && (
                        <button
                          onClick={() => setQuoteReqId(quoteReqId === req.id ? '' : req.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                        >
                          <Send className="h-3 w-3" /> Send Quote
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{req.description}</p>
                    {quoteReqId === req.id && (
                      <div className="pt-3 border-t border-slate-100 grid gap-2 sm:grid-cols-3">
                        <input
                          placeholder="Estimated Price"
                          value={quotePrice}
                          onChange={(e) => setQuotePrice(e.target.value)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                        />
                        <input
                          placeholder="Short message"
                          value={quoteMsg}
                          onChange={(e) => setQuoteMsg(e.target.value)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                        />
                        <button
                          onClick={() => void handleSendQuote(req)}
                          className="rounded-xl bg-brand-green text-white text-xs font-black uppercase px-3 py-2"
                        >
                          Submit Quote
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'subscription' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-black text-brand-navy uppercase">
                {language === 'hi' ? 'सब्सक्रिप्शन व सहायता' : 'Subscription & Support'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                {language === 'hi'
                  ? 'प्लान एक्टिवेट या रिन्यू करने के लिए नीचे "WhatsApp पर एक्टिवेट करें" बटन दबाएं या सपोर्ट से संपर्क करें:'
                  : 'To activate or renew your plan, tap "Activate via WhatsApp" below or contact support:'}{' '}
                <strong>+91 {masterSettings.paymentPhone || '7047100343'}</strong>
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={`https://wa.me/91${(masterSettings.paymentPhone || '7047100343').replace(/\D/g, '')}?text=${encodeURIComponent(
                    'Hello Scan Bhilai Team! I want to activate or renew a business plan via WhatsApp. Please share details.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-black uppercase"
                >
                  <MessageCircle className="h-4 w-4" />
                  {language === 'hi' ? 'WhatsApp पर एक्टिवेट करें' : 'Activate via WhatsApp'}
                </a>
                <Link
                  to="/pricing"
                  className="px-4 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase"
                >
                  {language === 'hi' ? 'सभी प्लान देखें' : 'View Plans & Renewal Pricing'}
                </Link>
                <Link
                  to="/services"
                  className="px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black uppercase"
                >
                  {language === 'hi' ? 'डिजिटल सर्विसेज' : 'Order Digital Services'}
                </Link>
              </div>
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
              onClick={handleSwitchToCustomer}
              className="text-xs font-bold text-slate-400 hover:text-brand-navy underline underline-offset-4 transition-colors"
            >
              {language === 'hi' ? 'यूज़र पैनल में स्विच करें' : 'Switch to User Panel'}
            </button>
          </div>
        </div>
      </main>

      <QrShareModal
        isOpen={Boolean(qrBiz)}
        onClose={() => setQrBiz(null)}
        title={qrBiz?.name || ''}
        badgeLabel="Permanent Business QR"
        subtitle="Download or share your unique permanent QR code."
        url={qrBiz ? `${getPublicSiteOrigin()}/business/${qrBiz.id}` : ''}
        fileName={`${qrBiz?.id || 'business'}-Permanent-QR.png`}
      />

      <BusinessLikesModal
        isOpen={Boolean(likesBiz)}
        onClose={() => setLikesBiz(null)}
        businessId={likesBiz?.id || ''}
        businessName={likesBiz?.name || ''}
        onSeenCleared={(bizId, totalCount) => {
          setLikesMap((prev) => ({
            ...prev,
            [bizId]: { total: totalCount, unseen: 0 },
          }));
        }}
      />

      <Footer />
    </div>
  );
};

export default MerchantDashboard;
