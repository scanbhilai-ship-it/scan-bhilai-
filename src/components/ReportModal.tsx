import React, { useState } from 'react';
import { Flag, X, CheckCircle2, LogIn, Ban } from 'lucide-react';
import { useBusinesses } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { createListingReport } from '../utils/platformApi';
import { blockUgcTarget } from '../utils/moderationStorage';
import { ListingReport } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ListingReport['targetType'];
  targetId: string;
  targetTitle: string;
  sellerId?: string;
}

const REASONS = [
  { value: 'Wrong phone or address', hi: 'गलत फ़ोन नंबर या पता' },
  { value: 'Closed or fake business', hi: 'बंद या नकली बिजनेस / स्कैम' },
  { value: 'Expired or misleading offer', hi: 'एक्सपायर या भ्रामक ऑफर' },
  { value: 'Spam or harassment', hi: 'स्पैम या अनुचित व्यवहार' },
  { value: 'Inappropriate content', hi: 'अनुचित / आपत्तिजनक सामग्री' },
  { value: 'Other issue', hi: 'अन्य समस्या' },
];

const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetTitle,
  sellerId,
}) => {
  const { user, signInWithGoogle } = useBusinesses();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [reason, setReason] = useState(REASONS[0].value);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [blockedOnlyDone, setBlockedOnlyDone] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const resetAndClose = () => {
    setDone(false);
    setBlockedOnlyDone(false);
    setAlsoBlock(false);
    setDetails('');
    setError('');
    onClose();
  };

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
      if (alsoBlock) {
        await blockUgcTarget({
          targetType,
          targetId,
          sellerId,
          title: targetTitle,
        });
      }
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'रिपोर्ट नहीं भेजी जा सकी।'
            : 'Unable to submit report.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlockNow = async () => {
    setSubmitting(true);
    try {
      await blockUgcTarget({
        targetType,
        targetId,
        sellerId,
        title: targetTitle,
      });
      setBlockedOnlyDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-brand-navy/60 backdrop-blur-sm p-4"
      onClick={(e) => {
        e.stopPropagation();
        resetAndClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-100 p-5 sm:p-6 relative overflow-hidden break-words"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-rose-600 mb-2">
          <Flag className="h-5 w-5" />
          <h3 className="font-black text-base uppercase tracking-tight">
            {isHi ? 'रिपोर्ट या ब्लॉक करें' : 'Report / Block Listing'}
          </h3>
        </div>
        <p className="text-xs text-slate-500 font-semibold mb-4 truncate">{targetTitle}</p>

        {done || blockedOnlyDone ? (
          <div className="py-5 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              {blockedOnlyDone
                ? isHi
                  ? 'यह यूज़र/लिस्टिंग ब्लॉक कर दी गई है और अब आपकी फीड में नहीं दिखेगी।'
                  : 'Blocked successfully. This listing/user is now hidden from your feed.'
                : alsoBlock
                  ? isHi
                    ? 'आपकी रिपोर्ट एडमिन को भेज दी गई है और इसे ब्लॉक भी कर दिया गया है।'
                    : 'Your report has been submitted for admin review and this listing/user is blocked.'
                  : isHi
                    ? 'आपकी रिपोर्ट एडमिन को भेज दी गई है।'
                    : 'Your report has been submitted for admin review.'}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-2 px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
            >
              {isHi ? 'बंद करें' : 'Close'}
            </button>
          </div>
        ) : !user ? (
          <div className="py-4 text-center space-y-4">
            <p className="text-xs text-slate-600">
              {isHi
                ? 'एडमिन को रिपोर्ट भेजने के लिए कृपया Google से साइन इन करें, या तुरंत ब्लॉक करके इसे छुपाएं।'
                : 'Sign in with Google to send a report to Admin, or block right away to hide this listing.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center justify-center gap-2 bg-brand-navy text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <LogIn className="h-4 w-4" />
                {isHi ? 'Google से लॉगिन करें' : 'Sign in with Google'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleBlockNow()}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-rose-50 text-rose-700 border border-rose-200 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                <Ban className="h-4 w-4" />
                {isHi ? 'सिर्फ ब्लॉक करें' : 'Block Only'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                {isHi ? 'कारण चुनें' : 'Reason'}
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold focus:border-brand-green focus:outline-none"
              >
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {isHi ? r.hi : r.value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                {isHi ? 'विवरण (वैकल्पिक)' : 'Details (optional)'}
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={isHi ? 'सही जानकारी या समस्या लिखें...' : 'Describe the issue...'}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-green focus:outline-none"
              />
            </div>
            <label className="flex items-start gap-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="mt-0.5 accent-rose-600"
              />
              <span>
                {isHi
                  ? 'इस यूज़र / लिस्टिंग को भी ब्लॉक करें और मेरी फीड से छुपाएं'
                  : 'Also block this user/listing and hide it from my feed'}
              </span>
            </label>
            {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleBlockNow()}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 flex-shrink-0"
              >
                <Ban className="h-3.5 w-3.5" />
                {isHi ? 'ब्लॉक' : 'Block'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-rose-600 text-white py-3 text-xs font-black uppercase tracking-widest hover:bg-rose-700 disabled:opacity-60"
              >
                {submitting
                  ? isHi
                    ? 'भेजा जा रहा है...'
                    : 'Submitting...'
                  : isHi
                    ? 'रिपोर्ट भेजें'
                    : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ReportModal;
