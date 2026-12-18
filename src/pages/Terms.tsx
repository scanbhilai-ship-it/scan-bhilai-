import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Shield, FileText, Scale } from 'lucide-react';
import { motion } from 'motion/react';

const Terms: React.FC = () => {
  const { t } = useLanguage();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto py-16 px-4"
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
        </section>

        <section>
          <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.terms.usageTitle}</h3>
          <p>{t.terms.usageText}</p>
        </section>
      </div>
    </motion.div>
  );
};

export default Terms;
