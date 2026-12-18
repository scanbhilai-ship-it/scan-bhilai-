import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ShieldCheck, Eye, Lock } from 'lucide-react';
import { motion } from 'motion/react';

const Privacy: React.FC = () => {
  const { t } = useLanguage();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto py-16 px-4"
    >
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-brand-green">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-black text-brand-navy uppercase italic">
          {t.privacy.title}
        </h1>
      </div>

      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-slate-100 space-y-6 text-slate-600 font-medium leading-relaxed">
        <section>
          <div className="flex items-center gap-2 text-brand-navy mb-3">
             <Eye className="h-5 w-5 text-brand-green" />
             <h3 className="text-xl font-black uppercase tracking-tight">{t.privacy.collectionTitle}</h3>
          </div>
          <p>{t.privacy.collectionText}</p>
        </section>
        
        <section>
          <div className="flex items-center gap-2 text-brand-navy mb-3">
             <Lock className="h-5 w-5 text-brand-green" />
             <h3 className="text-xl font-black uppercase tracking-tight">{t.privacy.securityTitle}</h3>
          </div>
          <p>{t.privacy.securityText}</p>
        </section>

        <section>
          <h3 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">{t.privacy.cookiesTitle}</h3>
          <p>{t.privacy.cookiesText}</p>
        </section>
      </div>
    </motion.div>
  );
};

export default Privacy;
