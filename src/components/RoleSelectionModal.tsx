import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { User, Store, X, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { AccountRole, saveAccountRole } from '../utils/customerStorage';

interface RoleSelectionContentProps {
  onComplete?: (role: AccountRole) => void;
  onClose?: () => void;
  compact?: boolean;
}

export const RoleSelectionContent: React.FC<RoleSelectionContentProps> = ({
  onComplete,
  onClose,
  compact = false,
}) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { user, isAdmin, signInWithGoogle } = useBusinesses();
  const navigate = useNavigate();
  const [busyRole, setBusyRole] = useState<AccountRole | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectRole = async (role: AccountRole) => {
    setErrorMsg('');
    setBusyRole(role);
    try {
      let activeUid = user?.uid || null;
      if (!activeUid) {
        const signedInUser = await signInWithGoogle();
        activeUid = signedInUser?.uid || null;
        if (!activeUid) {
          setBusyRole(null);
          return;
        }
      }
      saveAccountRole(role, activeUid);
      onComplete?.(role);
      onClose?.();
      navigate(role === 'merchant' ? '/merchant' : '/account');
    } catch {
      setErrorMsg(
        isHi
          ? 'Google लॉगिन पूरा नहीं हो सका। कृपया दोबारा प्रयास करें।'
          : 'Google Sign-In could not be completed. Please try again.'
      );
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      <div className="text-center space-y-1.5">
        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-green">
          {isHi ? 'Scan Bhilai अकाउंट' : 'Scan Bhilai Account'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-black text-brand-navy">
          {isHi ? 'आप कैसे लॉगिन करना चाहते हैं?' : 'Choose Your Account Role'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          {isHi
            ? 'सिर्फ अपने काम की जानकारी देखने के लिए नीचे एक कार्ड चुनें।'
            : 'Select a card below to open a clean panel built only for you.'}
        </p>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-2.5 text-xs font-bold text-center">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Customer Login */}
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => void handleSelectRole('customer')}
          className="group text-left rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white p-6 hover:border-emerald-500 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-wait flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-900/15 group-hover:scale-105 transition-transform">
              {busyRole === 'customer' ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : (
                <User className="h-7 w-7" />
              )}
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-brand-navy leading-snug">
                {isHi ? 'मैं ग्राहक हूँ' : 'I am a Customer'}
              </h3>
              <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700 mt-0.5">
                {isHi ? '(Customer Login)' : '(मैं ग्राहक हूँ)'}
              </p>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
              {isHi
                ? 'पसंदीदा दुकानें, क्विज़ व ऑफर्स देखने के लिए'
                : 'To view saved shops, weekly quiz & local offers'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700 group-hover:translate-x-1 transition-transform">
            {busyRole === 'customer'
              ? isHi
                ? 'लॉगिन हो रहा है...'
                : 'Signing in...'
              : isHi
                ? user
                  ? 'ग्राहक पैनल खोलें'
                  : 'Google से लॉगिन करें'
                : user
                  ? 'Open Customer Panel'
                  : 'Continue with Google'}
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>

        {/* Card 2: Merchant Login */}
        <button
          type="button"
          disabled={busyRole !== null}
          onClick={() => void handleSelectRole('merchant')}
          className="group text-left rounded-3xl border-2 border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white p-6 hover:border-brand-navy hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-wait flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-brand-navy text-white flex items-center justify-center shadow-lg shadow-slate-900/15 group-hover:scale-105 transition-transform">
              {busyRole === 'merchant' ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : (
                <Store className="h-7 w-7 text-brand-green" />
              )}
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-brand-navy leading-snug">
                {isHi ? 'मैं व्यापारी हूँ' : 'I am a Merchant'}
              </h3>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600 mt-0.5">
                {isHi ? '(Merchant Login)' : '(मैं व्यापारी हूँ)'}
              </p>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
              {isHi
                ? 'अपना बिज़नेस रजिस्टर व मैनेज करने के लिए'
                : 'To register & manage your business, QR & leads'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-brand-navy group-hover:translate-x-1 transition-transform">
            {busyRole === 'merchant'
              ? isHi
                ? 'लॉगिन हो रहा है...'
                : 'Signing in...'
              : isHi
                ? user
                  ? 'व्यापारी पैनल खोलें'
                  : 'Google से लॉगिन करें'
                : user
                  ? 'Open Merchant Panel'
                  : 'Continue with Google'}
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>
      </div>

      {isAdmin && (
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              navigate('/admin');
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 py-3 px-4 text-xs font-black uppercase tracking-wider transition-all"
          >
            <ShieldCheck className="h-4 w-4 text-amber-600" />
            {isHi ? 'एडमिन पैनल खोलें (Admin)' : 'Open Admin Panel'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

interface RoleSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RoleSelectionModal: React.FC<RoleSelectionModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 sm:p-8 max-h-[92vh] overflow-y-auto overflow-x-hidden break-words"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-brand-navy hover:bg-slate-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <RoleSelectionContent onClose={onClose} compact />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RoleSelectionModal;
