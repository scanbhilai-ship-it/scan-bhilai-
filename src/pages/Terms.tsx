import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Scale } from 'lucide-react';
import { motion } from 'motion/react';
import Footer from '../components/Footer';

const Terms: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 max-w-4xl w-full mx-auto py-12 md:py-16 px-4"
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-brand-green">
            <Scale className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-black text-brand-navy uppercase italic">
            {t.terms.title}
          </h1>
        </div>

        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-slate-100 space-y-6 text-slate-600 font-medium leading-relaxed">
          <section>
            <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.terms.introTitle}</h3>
            <p>{t.terms.introText}</p>
          </section>

          <section>
            <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.terms.listingTitle}</h3>
            <p>{t.terms.listingText}</p>
          </section>

          <section>
            <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.terms.paymentTitle}</h3>
            <p>{t.terms.paymentText}</p>
            <Link
              to="/refund-policy"
              className="inline-block mt-2 text-xs font-black uppercase tracking-wider text-brand-green hover:underline"
            >
              {language === 'hi'
                ? 'विस्तृत रिफंड एवं रद्दीकरण नीति पढ़ें →'
                : 'Read full Refund & Cancellation Policy →'}
            </Link>
          </section>

          <section>
            <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.terms.usageTitle}</h3>
            <p>{t.terms.usageText}</p>
          </section>
        </div>
      </motion.main>
      <Footer />
    </div>
  );
};

export default Terms;
