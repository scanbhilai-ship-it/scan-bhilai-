import React from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { CheckCircle, ShieldCheck } from 'lucide-react';

const PricingPage: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <span className="text-brand-green font-black uppercase tracking-widest text-[10px] bg-emerald-50 px-4 py-1.5 rounded-full mb-4 inline-block">
              {language === 'hi'
                ? 'पेड वार्षिक मेंबरशिप प्लान'
                : 'Paid Annual Membership'}
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-brand-navy tracking-tighter uppercase italic">
              {t.choosePlan}
            </h1>
            <p className="mt-4 text-slate-500 max-w-2xl mx-auto font-medium">
              {t.choosePlanDesc}
            </p>
          </motion.div>

          <div className="grid gap-8 lg:grid-cols-3 lg:items-center max-w-6xl mx-auto mb-20 px-2 lg:px-0">
            {/* Starter */}
            <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border border-slate-100 shadow-xl flex flex-col group hover:shadow-2xl transition-all duration-300">
              <div className="bg-emerald-500 p-6 md:p-8 text-center text-white">
                <h4 className="text-xl md:text-2xl font-black uppercase tracking-widest italic">
                  {t.plans.starter}
                </h4>
              </div>
              <div className="p-8 md:p-10 flex-1 flex flex-col">
                <div className="text-center mb-8 md:mb-10">
                  <span className="text-5xl md:text-6xl font-black text-brand-navy">
                    ₹999
                  </span>
                  <span className="text-slate-400 font-bold uppercase text-sm">
                    {' '}
                    / {t.year}
                  </span>
                </div>
                <ul className="space-y-3 md:space-y-4 mb-10 md:mb-12 flex-1">
                  {t.plans.starterFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 text-sm font-bold text-slate-600"
                    >
                      <CheckCircle className="h-5 w-5 text-brand-green flex-shrink-0" />{' '}
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?plan=starter"
                  className="bg-emerald-500 w-full py-4 md:py-5 text-center text-white rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-xs md:text-sm shadow-lg shadow-emerald-100 active:scale-95 transition-transform"
                >
                  {t.selectPlan}
                </Link>
              </div>
            </div>

            {/* Premium */}
            <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border-4 md:border-8 border-brand-navy shadow-2xl flex flex-col relative lg:scale-105 z-10 group hover:shadow-brand-navy/20 transition-all duration-300">
              <div className="absolute top-4 right-4 md:top-6 md:right-6 bg-brand-gold text-brand-navy px-3 py-1.5 md:px-4 md:py-2 rounded-full text-[10px] md:text-xs font-black uppercase italic shadow-lg">
                {t.mostPopular}
              </div>
              <div className="bg-brand-navy p-6 md:p-8 text-center text-white">
                <h4 className="text-xl md:text-2xl font-black uppercase tracking-widest italic">
                  {t.plans.premium}
                </h4>
              </div>
              <div className="p-8 md:p-10 flex-1 flex flex-col">
                <div className="text-center mb-8 md:mb-10">
                  <span className="text-5xl md:text-6xl font-black text-brand-navy">
                    ₹2499
                  </span>
                  <span className="text-slate-400 font-bold uppercase text-sm">
                    {' '}
                    / {t.year}
                  </span>
                </div>
                <ul className="space-y-3 md:space-y-4 mb-10 md:mb-12 flex-1">
                  {t.plans.premiumFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 text-sm font-bold text-slate-700"
                    >
                      <CheckCircle className="h-5 w-5 text-brand-green flex-shrink-0" />{' '}
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?plan=premium"
                  className="bg-brand-navy w-full py-4 md:py-5 text-center text-white rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-xs md:text-sm shadow-lg shadow-blue-100 active:scale-95 transition-transform italic"
                >
                  {t.startGrowing}
                </Link>
              </div>
            </div>

            {/* VIP */}
            <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border border-slate-100 shadow-xl flex flex-col group hover:shadow-2xl transition-all duration-300">
              <div className="bg-orange-500 p-6 md:p-8 text-center text-white">
                <h4 className="text-xl md:text-2xl font-black uppercase tracking-widest italic">
                  {t.plans.vip}
                </h4>
              </div>
              <div className="p-8 md:p-10 flex-1 flex flex-col">
                <div className="text-center mb-8 md:mb-10">
                  <span className="text-5xl md:text-6xl font-black text-brand-navy">
                    ₹4999
                  </span>
                  <span className="text-slate-400 font-bold uppercase text-sm">
                    {' '}
                    / {t.year}
                  </span>
                </div>
                <ul className="space-y-3 md:space-y-4 mb-10 md:mb-12 flex-1">
                  {t.plans.vipFeatures.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-3 text-sm font-bold text-slate-600"
                    >
                      <CheckCircle className="h-5 w-5 text-brand-green flex-shrink-0" />{' '}
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register?plan=vip"
                  className="bg-orange-500 w-full py-4 md:py-5 text-center text-white rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-xs md:text-sm shadow-lg shadow-orange-100 active:scale-95 transition-transform"
                >
                  {t.goVip}
                </Link>
              </div>
            </div>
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
