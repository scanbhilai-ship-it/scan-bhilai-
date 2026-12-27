import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import {
  ShieldCheck,
  Eye,
  Lock,
  Trash2,
  Clock,
  Mail,
  Phone,
  MapPin,
  Flag,
} from 'lucide-react';
import { motion } from 'motion/react';
import Footer from '../components/Footer';

const Privacy: React.FC = () => {
  const { t, language } = useLanguage();
  const isHi = language === 'hi';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 max-w-4xl w-full mx-auto py-12 md:py-16 px-4"
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-brand-green flex-shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-brand-navy uppercase italic">
              {t.privacy.title}
            </h1>
            <p className="text-xs font-bold text-slate-500 mt-1">
              {isHi
                ? 'अंतिम अपडेट: दिसंबर 2026 • स्कैन भिलाई (स्मार्ट QR बिजनेस नेटवर्क)'
                : 'Last Updated: December 2026 • Scan Bhilai (Smart QR Business Network)'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 md:p-12 shadow-xl border border-slate-100 space-y-8 text-slate-600 font-medium leading-relaxed">
          <section>
            <div className="flex items-center gap-2 text-brand-navy mb-3">
              <Eye className="h-5 w-5 text-brand-green" />
              <h2 className="text-xl font-black uppercase tracking-tight">
                {t.privacy.collectionTitle}
              </h2>
            </div>
            <p>{t.privacy.collectionText}</p>
          </section>

          <section>
            <div className="flex items-center gap-2 text-brand-navy mb-3">
              <Lock className="h-5 w-5 text-brand-green" />
              <h2 className="text-xl font-black uppercase tracking-tight">
                {t.privacy.securityTitle}
              </h2>
            </div>
            <p>{t.privacy.securityText}</p>
          </section>

          <section>
            <h2 className="text-xl font-black text-brand-navy mb-3 uppercase tracking-tight">
              {t.privacy.cookiesTitle}
            </h2>
            <p>{t.privacy.cookiesText}</p>
          </section>

          {/* Data Retention Period */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 md:p-6 space-y-3">
            <div className="flex items-center gap-2 text-brand-navy">
              <Clock className="h-5 w-5 text-brand-green flex-shrink-0" />
              <h2 className="text-lg md:text-xl font-black uppercase tracking-tight">
                {t.privacy.retentionTitle}
              </h2>
            </div>
            <p className="text-sm">{t.privacy.retentionText}</p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {t.privacy.retentionItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          {/* User-Generated Content, Reporting & Blocking */}
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 md:p-6 space-y-3">
            <div className="flex items-center gap-2 text-brand-navy">
              <Flag className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <h2 className="text-lg md:text-xl font-black uppercase tracking-tight">
                {t.privacy.ugcSafetyTitle}
              </h2>
            </div>
            <p className="text-sm text-slate-700">{t.privacy.ugcSafetyText}</p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {t.privacy.ugcSafetyItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          {/* Account & Data Deletion */}
          <section className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 md:p-6 space-y-3">
            <div className="flex items-center gap-2 text-brand-navy">
              <Trash2 className="h-5 w-5 text-rose-600 flex-shrink-0" />
              <h2 className="text-lg md:text-xl font-black uppercase tracking-tight">
                {t.privacy.deletionTitle}
              </h2>
            </div>
            <p className="text-sm text-slate-700">{t.privacy.deletionText}</p>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700">
              {t.privacy.deletionSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
            <div className="pt-2">
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider shadow-sm transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isHi
                  ? 'यूज़र पैनल में अकाउंट डिलीट करें →'
                  : 'Open User Panel to Delete Account →'}
              </Link>
            </div>
          </section>

          {/* Grievance Officer & Contact Details */}
          <section className="rounded-2xl bg-brand-navy text-white p-6 space-y-3">
            <h2 className="text-lg font-black uppercase tracking-wider text-emerald-300">
              {t.privacy.grievanceTitle}
            </h2>
            <p className="text-sm text-white/85">{t.privacy.grievanceText}</p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1 text-sm font-bold">
              <a
                href="mailto:scanbhilai@gmail.com"
                className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-4 py-2.5 rounded-xl border border-white/15"
              >
                <Mail className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                <span>scanbhilai@gmail.com</span>
              </a>
              <a
                href="tel:7047100343"
                className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-4 py-2.5 rounded-xl border border-white/15"
              >
                <Phone className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                <span>+91 7047100343</span>
              </a>
            </div>
            <p className="text-xs text-white/75 flex items-center gap-1.5 pt-1">
              <MapPin className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
              {isHi
                ? 'भिलाई-दुर्ग, छत्तीसगढ़, भारत • शिकायत पावती: 48 घंटे के भीतर • समाधान: 15 कार्यदिवस के भीतर'
                : 'Bhilai-Durg, Chhattisgarh, India • Acknowledgment: within 48 hours • Resolution: within 15 business days'}
            </p>
          </section>

          <div className="pt-2 flex flex-wrap gap-4 text-xs font-black uppercase tracking-wider">
            <Link to="/refund-policy" className="text-brand-green hover:underline">
              {isHi ? 'रिफंड एवं रद्दीकरण नीति देखें →' : 'View Refund & Cancellation Policy →'}
            </Link>
            <Link to="/terms" className="text-brand-navy hover:underline">
              {isHi ? 'नियम एवं शर्तें देखें →' : 'View Terms & Conditions →'}
            </Link>
          </div>
        </div>
      </motion.main>
      <Footer />
    </div>
  );
};

export default Privacy;
