import React, { useEffect, useState } from 'react';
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
  getCycleLabel,
  getCycleShortLabel,
} from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  getPlanCapabilities,
  parseGalleryTextarea,
} from '../utils/planFeatures';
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
  const [createdBusiness, setCreatedBusiness] = useState<Business | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
  }, [initialPlanParam, initialCycleParam]);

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
    offerTitle: 'Smart QR Discount',
    offerBadge: '-10%',
    image:
      'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80',
    paymentRef: '',
    videoUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    youtubeUrl: '',
    bannerUrl: '',
  });
  const [galleryText, setGalleryText] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const selectedCaps = getPlanCapabilities(selectedPlan);

  const planPrice =
    selectedPlan === 'free' ? 0 : PLAN_CYCLE_PRICES[selectedPlan][selectedCycle];
  const planMrp =
    selectedPlan === 'free' ? 0 : PLAN_CYCLE_MRP[selectedPlan][selectedCycle];
  const upiUri = `upi://pay?pa=${encodeURIComponent(
    masterSettings.upiId || '7047100343@ybl'
  )}&pn=${encodeURIComponent('ScanBhilai Smart QR')}&am=${planPrice}&cu=INR&tn=${encodeURIComponent(
    `SmartQR ${selectedPlan.toUpperCase()} ${selectedCycle.toUpperCase()} - ${form.name || 'Listing'}`
  )}`;

  const handleSignIn = async () => {
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      await handleSignIn();
      return;
    }

    const isFreePlan = selectedPlan === 'free';
    if (!isAdmin && !isFreePlan && !form.paymentRef.trim()) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया पेमेंट करने के बाद UPI Transaction / UTR नंबर दर्ज करें (या ₹0 में शुरू करने के लिए Free Trial प्लान चुनें)।'
          : 'Please complete the plan payment and enter your UPI Transaction / UTR reference number (or select the 30-Day Free Trial plan to start free).'
      );
      return;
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
        },
        { asAdmin: isAdmin }
      );
      setCreatedBusiness(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save listing.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBusiness) {
    const permanentUrl = `${getPublicSiteOrigin()}/business/${createdBusiness.id}`;
    const isFreeCreated = createdBusiness.plan === 'free';
    const createdCycleLabel = getCycleLabel(createdBusiness.billingCycle, language);
    const createdCycleEn = getCycleLabel(createdBusiness.billingCycle, 'en');
    const whatsappPaymentText = encodeURIComponent(
      isFreeCreated
        ? `Hello Smart QR Team, I have submitted my business "${createdBusiness.name}" for the 30-Day FREE TRIAL plan. Permanent ID: ${createdBusiness.id}. Please activate my Free Trial QR!`
        : `Hello Smart QR Team, I have submitted my business "${createdBusiness.name}" (${createdBusiness.plan.toUpperCase()} Plan - ₹${createdBusiness.planAmount} ${createdCycleEn}). Payment Ref/UTR: ${createdBusiness.paymentRef || 'Sending Screenshot'}. Permanent ID: ${createdBusiness.id}. Please verify & activate my QR!`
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
                ? t.registration.successTitle
                : language === 'hi'
                  ? 'बिजनेस सबमिट हो गया!'
                  : 'Application Submitted!'}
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
                  onClick={() => navigate(`/business/${createdBusiness.id}`)}
                  className="flex-1 py-4 bg-brand-navy text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg"
                >
                  {language === 'hi' ? 'स्टेटस / प्रोफाइल देखें' : 'View Profile Status'}
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100"
                >
                  {t.registration.backBtn}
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
                {myBusinesses.map((biz) => (
                  <div
                    key={biz.id}
                    className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100 gap-3"
                  >
                    <div>
                      <p className="font-black text-sm text-brand-navy">
                        {biz.name}{' '}
                        <span className="text-[10px] text-brand-green uppercase">
                          ({biz.plan} • ₹{biz.planAmount || PLAN_PRICES[biz.plan]})
                        </span>
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">
                        /business/{biz.id} •{' '}
                        {biz.paymentStatus === 'paid' && biz.isActive
                          ? `Active (Valid till ${biz.validUntil || 'Active'})`
                          : biz.paymentStatus === 'expired'
                            ? 'Expired — Renewal Required'
                            : 'Payment Verification Pending'}
                      </p>
                    </div>
                    <Link
                      to={`/business/${biz.id}`}
                      className="px-4 py-2 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap"
                    >
                      {biz.isActive ? 'Open QR' : 'Status'}
                    </Link>
                  </div>
                ))}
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
              <div className="mx-6 mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-bold">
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

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi' ? 'पता / मार्केट' : 'Shop Address'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) =>
                        setForm({ ...form, address: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="Civic Centre, Bhilai"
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
                <div className="space-y-2">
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
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi'
                      ? 'कवर फोटो लिंक (URL)'
                      : 'Cover Image URL'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                    <input
                      type="url"
                      value={form.image}
                      onChange={(e) =>
                        setForm({ ...form, image: e.target.value })
                      }
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi' ? 'स्पेशल ऑफर' : 'Special Offer Title'}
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
                      className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    {language === 'hi' ? 'डिस्काउंट बैज' : 'Offer Badge'}
                  </label>
                  <input
                    type="text"
                    value={form.offerBadge}
                    onChange={(e) =>
                      setForm({ ...form, offerBadge: e.target.value })
                    }
                    className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-green focus:bg-white font-bold text-slate-800"
                    placeholder="-10%"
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

              {/* Optional Collapsible Media / Video / Social Section */}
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
                          ? 'अतिरिक्त फोटो, वीडियो और सोशल लिंक (वैकल्पिक)'
                          : 'More Photos, Video & Social Links (Optional)'}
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

                      {selectedCaps.video && (
                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                            YouTube Video URL
                          </label>
                          <input
                            type="url"
                            value={form.videoUrl}
                            onChange={(e) =>
                              setForm({ ...form, videoUrl: e.target.value })
                            }
                            placeholder="https://youtu.be/..."
                            className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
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

              {/* Step 2: Free Trial Info OR Paid UPI QR Section */}
              {selectedPlan === 'free' ? (
                <div className="bg-gradient-to-br from-sky-600 to-brand-navy text-white rounded-3xl p-6 md:p-8 space-y-3">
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
                        UPI ID:{' '}
                        <span className="text-emerald-300">
                          {masterSettings.upiId || '7047100343@ybl'}
                        </span>
                      </p>
                      <p className="font-bold">
                        PhonePe / GPay / WhatsApp:{' '}
                        <span className="text-emerald-300">
                          +91 {masterSettings.paymentPhone || '7047100343'}
                        </span>
                      </p>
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

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-5 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs md:text-sm shadow-xl hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3 italic disabled:opacity-60 ${
                  selectedPlan === 'free'
                    ? 'bg-sky-600 shadow-sky-900/20'
                    : 'bg-brand-green shadow-emerald-900/20'
                }`}
              >
                {submitting
                  ? language === 'hi'
                    ? 'सेव हो रहा है...'
                    : 'Submitting...'
                  : user
                    ? selectedPlan === 'free'
                      ? language === 'hi'
                        ? '30 दिन फ्री ट्रायल शुरू करें (₹0)'
                        : 'Start 30-Day Free Trial (₹0)'
                      : language === 'hi'
                        ? `₹${planPrice.toLocaleString('en-IN')} (${getCycleShortLabel(selectedCycle, 'hi')}) के साथ सबमिट करें`
                        : `Submit Paid Listing (₹${planPrice.toLocaleString('en-IN')} • ${getCycleShortLabel(selectedCycle, 'en')})`
                    : language === 'hi'
                      ? 'Google से लॉगिन करके सबमिट करें'
                      : 'Sign In & Continue'}{' '}
                <ArrowRight className="h-5 w-5" />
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

      <Footer />
    </motion.div>
  );
};

export default RegisterBusiness;
