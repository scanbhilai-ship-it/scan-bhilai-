import React, { useState } from 'react';
import { Flag, X, CheckCircle2, LogIn } from 'lucide-react';
import { useBusinesses } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { createListingReport } from '../utils/platformApi';
import { ListingReport } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ListingReport['targetType'];
  targetId: string;
  targetTitle: string;
}

const REASONS = [
  { value: 'Wrong phone or address', hi: 'गलत फ़ोन नंबर या पता' },
  { value: 'Closed or fake business', hi: 'बंद या नकली बिजनेस' },
  { value: 'Expired or misleading offer', hi: 'एक्सपायर या भ्रामक ऑफर' },
  { value: 'Inappropriate content', hi: 'अनुचित सामग्री' },
  { value: 'Other issue', hi: 'अन्य समस्या' },
];

const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetTitle,
}) => {
  const { user, signInWithGoogle } = useBusinesses();
  const { language } = useLanguage();
  const [reason, setReason] = useState(REASONS[0].value);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createListingReport({
        targetType,
        targetId,
        reason,
        details: details.trim() || `Reported: ${targetTitle}`,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-brand-navy/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-100 p-5 sm:p-6 relative overflow-hidden break-words">
        <button
          onClick={() => {
            setDone(false);
            setDetails('');
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-rose-600 mb-3">
          <Flag className="h-5 w-5" />
          <h3 className="font-black text-base uppercase tracking-tight">
            {language === 'hi' ? 'गलत जानकारी रिपोर्ट करें' : 'Report Listing'}
          </h3>
        </div>
        <p className="text-xs text-slate-500 font-semibold mb-4 truncate">{targetTitle}</p>

        {done ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              {language === 'hi'
                ? 'आपकी रिपोर्ट एडमिन को भेज दी गई है।'
                : 'Your report has been submitted for admin review.'}
            </p>
            <button
              onClick={() => {
                setDone(false);
                setDetails('');
                onClose();
              }}
              className="mt-2 px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
            >
              {language === 'hi' ? 'बंद करें' : 'Close'}
            </button>
          </div>
        ) : !user ? (
          <div className="py-4 text-center space-y-4">
            <p className="text-xs text-slate-600">
              {language === 'hi'
                ? 'रिपोर्ट भेजने के लिए कृपया Google से साइन इन करें।'
                : 'Please sign in with Google to submit a report.'}
            </p>
            <button
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
            >
              <LogIn className="h-4 w-4" />
              {language === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                {language === 'hi' ? 'कारण चुनें' : 'Reason'}
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold focus:border-brand-green focus:outline-none"
              >
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {language === 'hi' ? r.hi : r.value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                {language === 'hi' ? 'विवरण (वैकल्पिक)' : 'Details (optional)'}
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={language === 'hi' ? 'सही जानकारी या समस्या लिखें...' : 'Describe the issue...'}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-green focus:outline-none"
              />
            </div>
            {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-rose-600 text-white py-3 text-xs font-black uppercase tracking-widest hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting
                ? language === 'hi'
                  ? 'भेजा जा रहा है...'
                  : 'Submitting...'
                : language === 'hi'
                  ? 'रिपोर्ट भेजें'
                  : 'Submit Report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ReportModal;
