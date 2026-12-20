import React from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { CheckCircle, CheckCircle2, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import { PLAN_PRICES, PLAN_MRP_PRICES } from '../types';

const PricingPage: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <span className="text-brand-green font-black uppercase tracking-widest text-[10px] bg-emerald-50 px-4 py-1.5 rounded-full mb-4 inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {language === 'hi'
                ? '₹0 में शुरू करें • कभी भी अपग्रेड करें'
                : 'Start Free (30 Days) • Upgrade Anytime'}
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-brand-navy tracking-tighter uppercase italic">
              {t.choosePlan}
            </h1>
            <p className="mt-4 text-slate-500 max-w-2xl mx-auto font-medium">
              {language === 'hi'
                ? 'पहले 30 दिन बिल्कुल फ्री में जुड़ें और रिज़ल्ट देखें — या अभी पेड प्लान चुनकर तुरंत कैटेगरी लिस्टिंग, ऑफर और ज़्यादा ग्राहक पाएं।'
                : 'Start with a 30-day Free Trial to experience real customer scans — or go paid today for Category Listing, WhatsApp leads, and Featured growth.'}
            </p>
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
                      ₹{PLAN_PRICES.starter.toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_MRP_PRICES.starter.toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      10% off
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {language === 'hi' ? 'छूट लागू हो गई' : 'Discount applied'}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-400 font-bold uppercase text-xs block mt-2">
                    {t.year}
                  </span>
                </div>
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
                <Link
                  to="/register?plan=starter"
                  className="bg-emerald-500 hover:bg-emerald-600 w-full py-4 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100 active:scale-95 transition-all"
                >
                  {t.selectPlan}
                </Link>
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
                      ₹{PLAN_PRICES.premium.toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_MRP_PRICES.premium.toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      10% off
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {language === 'hi' ? 'छूट लागू हो गई' : 'Discount applied'}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-400 font-bold uppercase text-xs block mt-2">
                    {t.year}
                  </span>
                  <span className="inline-block mt-2 bg-emerald-50 text-brand-green px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                    {language === 'hi'
                      ? 'कैटेगरी लिस्टिंग शामिल'
                      : 'Includes Category Listing'}
                  </span>
                </div>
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
                <Link
                  to="/register?plan=premium"
                  className="bg-brand-navy hover:bg-brand-navy/90 w-full py-4 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-100 active:scale-95 transition-all italic"
                >
                  {t.startGrowing}
                </Link>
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
                      ₹{PLAN_PRICES.vip.toLocaleString('en-IN')}
                    </span>
                    <span className="text-base font-bold text-slate-400 line-through">
                      {PLAN_MRP_PRICES.vip.toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      10% off
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md text-[11px] font-bold">
                    {language === 'hi' ? 'छूट लागू हो गई' : 'Discount applied'}
                    <CheckCircle2 className="h-3.5 w-3.5 fill-emerald-600 text-white" />
                  </div>
                  <span className="text-slate-400 font-bold uppercase text-xs block mt-2">
                    {t.year}
                  </span>
                </div>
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
                <Link
                  to="/register?plan=vip"
                  className="bg-orange-500 hover:bg-orange-600 w-full py-4 text-center text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-orange-100 active:scale-95 transition-all"
                >
                  {t.goVip}
                </Link>
              </div>
            </div>
          </div>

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
                  ? 'अभी ₹0 देकर Free Trial शुरू करें। 30 दिन बाद अपनी पसंद से Starter (₹1,299/yr), Premium (₹3,249/yr) या VIP (₹6,499/yr) चुनकर अपग्रेड करें — आपका QR कोड वही रहेगा। जो अभी पेमेंट करेंगे, उन्हें पहले ही दिन से पूरे फायदे और कैटेगरी लिस्टिंग मिलेगी!'
                  : 'Join free today for 30 days with zero risk. After 30 days, upgrade to Starter (₹1,299/yr), Premium (₹3,249/yr), or VIP (₹6,499/yr) while keeping the exact same permanent QR code. Businesses paying today unlock full benefits & Category Listing from Day 1.'}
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

      <Footer />
    </div>
  );
};

export default PricingPage;
