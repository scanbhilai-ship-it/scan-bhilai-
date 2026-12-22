import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import PlanTierBreakdown from '../components/PlanTierBreakdown';
import PlanComparisonTable from '../components/PlanComparisonTable';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { motion } from 'motion/react';
import { CheckCircle, CheckCircle2, ShieldCheck, Sparkles, ArrowRight, MessageCircle, BadgeCheck, QrCode } from 'lucide-react';
import UpiPaymentModal from '../components/UpiPaymentModal';
import {
  BillingCycle,
  BILLING_CYCLES,
  BILLING_CYCLE_DISCOUNT,
  PLAN_CYCLE_PRICES,
  PLAN_CYCLE_MRP,
  PLAN_CYCLE_MONTHLY,
  VERIFIED_BADGE_ADDON_PRICE,
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  getCycleLabel,
  getCycleShortLabel,
} from '../types';

const PricingPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { masterSettings } = useBusinesses();
  const [cycle, setCycle] = useState<BillingCycle>('3m');
  const [includeVerifiedBadge, setIncludeVerifiedBadge] = useState(false);
  const [upiModal, setUpiModal] = useState<{
    title: string;
    amount: number;
    note: string;
  } | null>(null);

  const openPlanUpi = (plan: 'starter' | 'premium' | 'vip') => {
    const base = PLAN_CYCLE_PRICES[plan][cycle];
    const total = base + (includeVerifiedBadge ? VERIFIED_BADGE_ADDON_PRICE : 0);
    setUpiModal({
      title: `${plan.toUpperCase()} Plan (${getCycleShortLabel(cycle, 'en')})${
        includeVerifiedBadge ? ' + Verified Badge' : ''
      }`,
      amount: total,
      note: `ScanBhilai ${plan.toUpperCase()} ${cycle.toUpperCase()}${
        includeVerifiedBadge ? '+VERIF' : ''
      }`,
    });
  };

  const badgeQuery = includeVerifiedBadge ? '&badge=1' : '';
  const adminPhoneDigits = (masterSettings.paymentPhone || '7047100343').replace(/\D/g, '');
  const buildPlanWaHref = (plan: 'starter' | 'premium' | 'vip') => {
    const base = PLAN_CYCLE_PRICES[plan][cycle];
    const total = base + (includeVerifiedBadge ? VERIFIED_BADGE_ADDON_PRICE : 0);
    const msg = `Hello Scan Bhilai Team! I want to activate the ${plan.toUpperCase()} Plan (${getCycleShortLabel(cycle, 'en')} - ₹${base.toLocaleString('en-IN')})${
      includeVerifiedBadge
        ? ` + Verified & Trusted Badge Add-on (₹${VERIFIED_BADGE_ADDON_PRICE}/year)`
        : ''
    }. Total Amount: ₹${total.toLocaleString('en-IN')}. Please share UPI / activation details.`;
    return `https://wa.me/91${adminPhoneDigits}?text=${encodeURIComponent(msg)}`;
  };
  const badgeOnlyWaHref = `https://wa.me/91${adminPhoneDigits}?text=${encodeURIComponent(
    `Hello Scan Bhilai Team! I want to add the Verified & Trusted Badge (₹${VERIFIED_BADGE_ADDON_PRICE}/year - Physical/Document Verification) to my business profile. Please share UPI details.`
  )}`;

  const cycleLabel = getCycleLabel(cycle, language);
  const discountTag = BILLING_CYCLE_DISCOUNT[cycle];
  const savingsText = (plan: 'starter' | 'premium' | 'vip') => {
    const saved = PLAN_CYCLE_MRP[plan][cycle] - PLAN_CYCLE_PRICES[plan][cycle];
    return language === 'hi'
      ? `₹${saved.toLocaleString('en-IN')} की बचत`
      : `Save ₹${saved.toLocaleString('en-IN')}`;
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <span className="text-brand-green font-black uppercase tracking-widest text-[10px] bg-emerald-50 px-4 py-1.5 rounded-full mb-4 inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {language === 'hi'
                ? '₹0 में शुरू करें • लंबा प्लान = ज़्यादा बचत'
                : 'Start Free (30 Days) • Longer Plan = Bigger Savings'}
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-brand-navy tracking-tighter uppercase italic">
              {t.choosePlan}
            </h1>
            <p className="mt-4 text-slate-500 max-w-2xl mx-auto font-medium">
              {language === 'hi'
                ? '3 महीने, 6 महीने या 1 साल चुनें — जितना लंबा प्लान लेंगे, हर महीना उतना ही सस्ता पड़ेगा!'
                : 'Pick 3 Months, 6 Months, or 1 Year — the longer you commit, the lower your monthly cost!'}
            </p>

            {/* Billing Duration Selector */}
            <div className="mt-8 inline-flex flex-wrap justify-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
              {BILLING_CYCLES.map((c) => {
                const active = cycle === c;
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
                    onClick={() => setCycle(c)}
                    className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                      active
                        ? 'bg-brand-navy text-white shadow-lg scale-[1.02]'
                        : 'text-slate-600 hover:bg-white/70'
                    }`}
                  >
                    <span>{getCycleShortLabel(c, language)}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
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
            {cycle === '12m' && (
              <p className="mt-3 text-xs font-black text-emerald-700">
                {language === 'hi'
                  ? '★ सबसे ज़्यादा बचत — 3 महीने की तुलना में पूरे 1 साल पर लगभग 1 महीना से भी ज़्यादा फ्री!'
                  : '★ Best Value — Save 25% compared to paying every 3 months!'}
              </p>
            )}
          </motion.div>

          {/* 4-Plan Grid */}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch max-w-7xl mx-auto mb-12 px-2 lg:px-0">
            {/* Free 30-Day Trial */}
            <div className="bg-gradient-to-b from-sky-50/70 to-white rounded-[2rem] overflow-hidden border-2 border-dashed border-sky-400 shadow-lg flex flex-col relative group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="absolute top-3 right-3 bg-sky-600 text-white px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow">
                {t.plans.freeBadge}
              </div>
              <div className="bg-sky-600 p-6 text-center text-white pt-10">
                <h4 className="text-xl font-black uppercase tracking-widest italic">
                  {t.plans.free}
                </h4>
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <span className="text-5xl font-black text-brand-navy">₹0</span>
                  <span className="block text-sky-700 font-black uppercase text-xs mt-1 tracking-wider">
                    {t.plans.freeDuration}
                  </span>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {language === 'hi' ? '₹0 आज लागू' : 'Free trial applied'}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-sky-600 text-white" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 mt-2 leading-snug">
                    {t.plans.freeHook}
                  </p>
                </div>
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.freeFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-4 w-4 text-sky-600 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?plan=free"
                  className="bg-sky-600 hover:bg-sky-700 w-full py-4 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-sky-100 active:scale-95 transition-all"
                >
                  {t.startFree}
                </Link>
              </div>
            </div>

            {/* Starter */}
            <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-200 shadow-xl flex flex-col group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="bg-emerald-500 p-6 text-center text-white pt-10">
                <h4 className="text-xl font-black uppercase tracking-widest italic">
                  {t.plans.starter}
                </h4>
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-2 flex-wrap">
                    <span className="text-4xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.starter[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.starter[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {discountTag}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {savingsText('starter')}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-500 font-black uppercase text-xs block mt-2">
                    {cycleLabel} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.starter[cycle].toLocaleString('en-IN')}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="starter"
                  selectedCycle={cycle}
                  onSelectCycle={setCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.starterFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-4 w-4 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-2">
                  <Link
                    to={`/register?plan=starter&cycle=${cycle}${badgeQuery}`}
                    className="block bg-emerald-500 hover:bg-emerald-600 w-full py-3.5 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100 active:scale-95 transition-all"
                  >
                    {t.selectPlan}
                  </Link>
                  <button
                    type="button"
                    onClick={() => openPlanUpi('starter')}
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-brand-navy hover:bg-slate-800 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Pay via UPI (₹{(PLAN_CYCLE_PRICES.starter[cycle] + (includeVerifiedBadge ? VERIFIED_BADGE_ADDON_PRICE : 0)).toLocaleString('en-IN')})
                  </button>
                  <a
                    href={buildPlanWaHref('starter')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Activate via WhatsApp / UPI
                  </a>
                </div>
              </div>
            </div>

            {/* Premium */}
            <div className="bg-white rounded-[2rem] overflow-hidden border-4 border-brand-navy shadow-2xl flex flex-col relative xl:scale-[1.03] z-10 group hover:shadow-brand-navy/20 transition-all duration-300">
              <div className="absolute top-3 right-3 bg-brand-gold text-brand-navy px-3 py-1 rounded-full text-[9px] font-black uppercase italic shadow-lg">
                {t.mostPopular}
              </div>
              <div className="bg-brand-navy p-6 text-center text-white pt-10">
                <h4 className="text-xl font-black uppercase tracking-widest italic">
                  {t.plans.premium}
                </h4>
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-2 flex-wrap">
                    <span className="text-4xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.premium[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.premium[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {discountTag}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {savingsText('premium')}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-500 font-black uppercase text-xs block mt-2">
                    {cycleLabel} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.premium[cycle].toLocaleString('en-IN')}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                  <span className="inline-block mt-2 bg-emerald-50 text-brand-green px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                    {language === 'hi'
                      ? 'कैटेगरी लिस्टिंग शामिल'
                      : 'Includes Category Listing'}
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="premium"
                  selectedCycle={cycle}
                  onSelectCycle={setCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.premiumFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs font-bold text-slate-700"
                    >
                      <CheckCircle className="h-4 w-4 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-2">
                  <Link
                    to={`/register?plan=premium&cycle=${cycle}${badgeQuery}`}
                    className="block bg-brand-navy hover:bg-brand-navy/90 w-full py-3.5 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-100 active:scale-95 transition-all italic"
                  >
                    {t.startGrowing}
                  </Link>
                  <button
                    type="button"
                    onClick={() => openPlanUpi('premium')}
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Pay via UPI (₹{(PLAN_CYCLE_PRICES.premium[cycle] + (includeVerifiedBadge ? VERIFIED_BADGE_ADDON_PRICE : 0)).toLocaleString('en-IN')})
                  </button>
                  <a
                    href={buildPlanWaHref('premium')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Activate via WhatsApp / UPI
                  </a>
                </div>
              </div>
            </div>

            {/* VIP */}
            <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-200 shadow-xl flex flex-col group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="bg-orange-500 p-6 text-center text-white pt-10">
                <h4 className="text-xl font-black uppercase tracking-widest italic">
                  {t.plans.vip}
                </h4>
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <div className="text-center mb-5">
                  <div className="flex items-baseline justify-center gap-2 flex-wrap">
                    <span className="text-4xl font-black text-slate-900">
                      ₹{PLAN_CYCLE_PRICES.vip[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_CYCLE_MRP.vip[cycle].toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {discountTag}
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {savingsText('vip')}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-500 font-black uppercase text-xs block mt-2">
                    {cycleLabel} •{' '}
                    <span className="text-brand-green">
                      ₹{PLAN_CYCLE_MONTHLY.vip[cycle].toLocaleString('en-IN')}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </span>
                </div>
                <PlanTierBreakdown
                  plan="vip"
                  selectedCycle={cycle}
                  onSelectCycle={setCycle}
                />
                <ul className="space-y-3 mb-7 flex-1">
                  {t.plans.vipFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs font-bold text-slate-600"
                    >
                      <CheckCircle className="h-4 w-4 text-brand-green flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-2">
                  <Link
                    to={`/register?plan=vip&cycle=${cycle}${badgeQuery}`}
                    className="block bg-orange-500 hover:bg-orange-600 w-full py-3.5 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-orange-100 active:scale-95 transition-all"
                  >
                    {t.goVip}
                  </Link>
                  <button
                    type="button"
                    onClick={() => openPlanUpi('vip')}
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-brand-navy hover:bg-slate-800 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Pay via UPI (₹{(PLAN_CYCLE_PRICES.vip[cycle] + (includeVerifiedBadge ? VERIFIED_BADGE_ADDON_PRICE : 0)).toLocaleString('en-IN')})
                  </button>
                  <a
                    href={buildPlanWaHref('vip')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-black uppercase tracking-wider text-[10px] transition-all"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Activate via WhatsApp / UPI
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Verified & Trusted Badge Add-on (₹499/Year) */}
          <div className="max-w-5xl mx-auto mb-12 bg-emerald-50 border-2 border-emerald-200 rounded-[2rem] p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
            <label className="flex items-start gap-4 cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={includeVerifiedBadge}
                onChange={(e) => setIncludeVerifiedBadge(e.target.checked)}
                className="mt-1 h-5 w-5 rounded border-emerald-400 text-brand-green focus:ring-brand-green flex-shrink-0"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BadgeCheck className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base md:text-lg font-black text-brand-navy">
                    Add Verified &amp; Trusted Badge (₹{VERIFIED_BADGE_ADDON_PRICE}/year - Physical/Document Verification)
                  </h3>
                </div>
                <p className="text-xs md:text-sm text-slate-600 font-medium mt-1">
                  Optional add-on for any plan. Submit your Shop/GST photo or registration number during signup. Once Admin reviews and approves your proof, the green Verified Tick appears on your business card and profile.
                </p>
                <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2">
                  {language === 'hi'
                    ? 'अस्वीकरण: Verified Badge केवल दस्तावेज़ों की जाँच होने के बाद Admin approval से ही मिलेगा।'
                    : 'Disclaimer: Badge is granted strictly after documents are checked and approved by the Admin.'}
                </p>
              </div>
            </label>
            <div className="flex flex-col gap-2 flex-shrink-0">
              <span className="px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase tracking-wider text-center">
                {includeVerifiedBadge
                  ? `Included (+₹${VERIFIED_BADGE_ADDON_PRICE}/yr)`
                  : `Optional +₹${VERIFIED_BADGE_ADDON_PRICE}/yr`}
              </span>
              <button
                type="button"
                onClick={() =>
                  setUpiModal({
                    title: `Verified & Trusted Badge (1 Year)`,
                    amount: VERIFIED_BADGE_ADDON_PRICE,
                    note: 'ScanBhilai Verified Badge',
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-navy hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap"
              >
                <QrCode className="h-3.5 w-3.5" />
                Pay ₹{VERIFIED_BADGE_ADDON_PRICE} via UPI
              </button>
              <a
                href={badgeOnlyWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Activate Badge via WA
              </a>
            </div>
          </div>

          <PlanComparisonTable />

          {/* Upgrade / How Free Trial Works Banner */}
          <div className="max-w-5xl mx-auto mb-16 bg-gradient-to-r from-brand-navy to-slate-900 text-white rounded-[2rem] p-6 md:p-10 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <span className="inline-block bg-brand-gold text-brand-navy px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-2">
                {language === 'hi'
                  ? 'फ्री ट्रायल → पेड ग्रोथ'
                  : 'Try Free → Pay When You Grow'}
              </span>
              <h3 className="text-xl md:text-2xl font-black uppercase italic">
                {language === 'hi'
                  ? '30 दिन बाद वही QR कोड चालू रखें!'
                  : 'Keep Your Same Permanent QR After 30 Days!'}
              </h3>
              <p className="text-xs md:text-sm text-white/75 mt-2 max-w-2xl leading-relaxed">
                {language === 'hi'
                  ? 'अभी ₹0 देकर 30 दिन Free Trial शुरू करें। उसके बाद अपनी सुविधा से 3 महीने, 6 महीने या 1 साल का प्लान चुनें — आपका QR कोड वही रहेगा और 1 साल पर पूरे 25% तक की बचत मिलेगी।'
                  : 'Start free today for 30 days with zero risk. Upgrade anytime to 3-Month, 6-Month (15% off), or 1-Year (25% off) plans while keeping the exact same permanent QR code.'}
              </p>
            </div>
            <Link
              to="/register?plan=free"
              className="px-6 py-4 bg-brand-green hover:bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 whitespace-nowrap shadow-lg"
            >
              {t.startFree} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="max-w-4xl mx-auto bg-slate-50 rounded-[2rem] md:rounded-[3rem] p-8 md:p-16 text-center border border-slate-100 mx-2 md:mx-auto">
            <ShieldCheck className="h-12 w-12 text-brand-navy mx-auto mb-6" />
            <h3 className="text-2xl font-black text-brand-navy mb-4 uppercase italic">
              {language === 'hi'
                ? 'कस्टम या मल्टी-ब्रांच प्लान चाहिए?'
                : 'Need a Custom Plan?'}
            </h3>
            <p className="text-slate-500 font-medium mb-8">
              {language === 'hi'
                ? 'एजेंसियों या मल्टीपल ब्रांच वाले बिजनेस के लिए हम कस्टम पेड पैकेज देते हैं।'
                : 'For agencies or multiple business listings, we offer tailored paid packages with dedicated support.'}
            </p>
            <Link
              to="/contact"
              className="inline-block bg-white text-brand-navy border-2 border-brand-navy px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-brand-navy hover:text-white transition-all"
            >
              {language === 'hi' ? 'संपर्क करें' : 'Talk To Sales'}
            </Link>
          </div>
        </div>
      </main>

      <UpiPaymentModal
        isOpen={Boolean(upiModal)}
        onClose={() => setUpiModal(null)}
        title={upiModal?.title || ''}
        amount={upiModal?.amount || 0}
        note={upiModal?.note || 'ScanBhilai Payment'}
        upiId={masterSettings.upiId || DEFAULT_UPI_ID}
        payeeName={masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME}
        adminPhone={masterSettings.paymentPhone || '7047100343'}
      />

      <Footer />
    </div>
  );
};

export default PricingPage;
