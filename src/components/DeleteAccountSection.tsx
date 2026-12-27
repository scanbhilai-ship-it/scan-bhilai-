import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, AlertTriangle, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { deleteCurrentUserAccount } from '../utils/accountDeletion';

const DeleteAccountSection: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const { user, isAdmin } = useBusinesses();

  const [isOpen, setIsOpen] = useState(false);
  const [confirmCheck, setConfirmCheck] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [deletedDone, setDeletedDone] = useState(false);

  if (!user) return null;

  const canConfirm = confirmCheck && confirmText.trim().toUpperCase() === 'DELETE' && !busy;

  const handleClose = () => {
    if (busy) return;
    setIsOpen(false);
    setConfirmCheck(false);
    setConfirmText('');
    setErrorMsg('');
  };

  const handleConfirmDelete = async () => {
    if (!canConfirm) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await deleteCurrentUserAccount();
      setDeletedDone(true);
      window.setTimeout(() => {
        navigate('/', { replace: true });
      }, 1500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || '');
      const lower = msg.toLowerCase();
      if (lower.includes('popup-closed-by-user') || lower.includes('cancelled')) {
        setErrorMsg(
          isHi
            ? 'सुरक्षा सत्यापन पूरा नहीं हुआ। कृपया दोबारा Google लॉगिन करके अकाउंट डिलीट करें।'
            : 'Re-authentication was cancelled. Please confirm with Google to delete your account.'
        );
      } else {
        setErrorMsg(
          msg ||
            (isHi
              ? 'अकाउंट डिलीट करने में समस्या आई। कृपया थोड़ी देर बाद दोबारा कोशिश करें।'
              : 'Could not delete account right now. Please try again.')
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-rose-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h3 className="text-sm font-black uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 flex-shrink-0" />
            {isHi ? 'अकाउंट स्थायी रूप से हटाएं' : 'Delete Account Permanently'}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            {isAdmin
              ? isHi
                ? 'एडमिन सुरक्षा के कारण मुख्य एडमिन अकाउंट यहाँ से डिलीट नहीं किया जा सकता।'
                : 'For platform safety, the primary Admin account cannot be deleted from this panel.'
              : isHi
                ? 'अपना Google लॉगिन अकाउंट, सेव की गई दुकानें, ब्लॉक लिस्ट, भेजी गई पूछताछ और अपनी लिस्टिंग्स स्थायी रूप से डिलीट करें।'
                : 'Permanently delete your Scan Bhilai login account, saved shops, blocked list, sent enquiries, and your published listings.'}
          </p>
        </div>
        {!isAdmin && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setIsOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider shadow-sm whitespace-nowrap flex-shrink-0 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            {isHi ? 'अकाउंट डिलीट करें' : 'Delete Account'}
          </button>
        )}
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-[2200] bg-brand-navy/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 relative space-y-4">
            <button
              type="button"
              onClick={handleClose}
              aria-label={isHi ? 'बंद करें' : 'Close'}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>

            {deletedDone ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-black text-brand-navy">
                  {isHi ? 'अकाउंट डिलीट हो गया' : 'Account Deleted'}
                </h3>
                <p className="text-xs text-slate-600">
                  {isHi
                    ? 'आपका अकाउंट और व्यक्तिगत डेटा स्थायी रूप से हटा दिया गया है। होम पेज पर भेजा जा रहा है...'
                    : 'Your account and personal data have been permanently removed. Redirecting home...'}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 pr-8">
                  <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-brand-navy">
                      {isHi ? 'क्या आप वाकई अकाउंट डिलीट करना चाहते हैं?' : 'Delete Your Account Permanently?'}
                    </h3>
                    <p className="text-xs text-rose-700 font-bold mt-0.5">{user.email}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {isHi
                    ? 'यह कार्य वापस नहीं किया जा सकता। आपकी प्रोफाइल, सेव की गई दुकानें, ब्लॉक लिस्ट, पूछताछ और आपके द्वारा डाली गई लिस्टिंग्स स्थायी रूप से हटा दी जाएंगी। (कानूनी सुरक्षा/एंटी-फ्रॉड हैश रिकॉर्ड को छोड़कर।)'
                    : 'This action cannot be undone. Your profile, saved shops, blocked list, sent enquiries, and your own listings will be permanently deleted (excluding legally required hashed anti-fraud records).'}
                </p>

                <label className="flex items-start gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmCheck}
                    onChange={(e) => setConfirmCheck(e.target.checked)}
                    className="mt-0.5 accent-rose-600"
                  />
                  <span>
                    {isHi
                      ? 'मैं समझता/समझती हूँ कि मेरा अकाउंट और डेटा स्थायी रूप से डिलीट हो जाएगा।'
                      : 'I understand my account and data will be permanently deleted.'}
                  </span>
                </label>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                    {isHi ? 'पुष्टि करने के लिए DELETE टाइप करें' : 'Type DELETE to confirm'}
                  </label>
                  <input
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-black uppercase tracking-widest focus:border-rose-500 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={busy}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-black uppercase tracking-wider hover:bg-slate-50"
                  >
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={!canConfirm}
                    onClick={() => void handleConfirmDelete()}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-200 disabled:text-rose-400 text-white text-xs font-black uppercase tracking-wider transition-colors"
                  >
                    {busy
                      ? isHi
                        ? 'डिलीट हो रहा है...'
                        : 'Deleting...'
                      : isHi
                        ? 'हाँ, डिलीट करें'
                        : 'Yes, Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default DeleteAccountSection;
