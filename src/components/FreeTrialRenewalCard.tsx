import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Share2,
  CheckCircle2,
  RefreshCw,
  Crown,
  Clock,
  MessageCircle,
} from 'lucide-react';
import { Business } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  FREE_TRIAL_RENEW_REF,
  FREE_TRIAL_SHARE_TARGET,
  clearShareCount,
  formatDisplayDate,
  getFreeTrialExpiredCooldownMessage,
  getFreeTrialUnlockDate,
  getRenewShareStorageKey,
  incrementShareCount,
  isCooldownUnlocked,
  readShareCount,
} from '../utils/freeTrialCooldown';
import { buildWhatsAppLink, daysRemaining } from '../utils/planFeatures';

interface FreeTrialRenewalCardProps {
  business: Business;
  compact?: boolean;
  onRenewed?: () => void;
}

const SHARE_INVITE_URL = 'https://scan-bhilai.vercel.app/';

const FreeTrialRenewalCard: React.FC<FreeTrialRenewalCardProps> = ({
  business,
  compact = false,
  onRenewed,
}) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { requestFreeTrialRenewal, masterSettings } = useBusinesses();

  const unlockDate = useMemo(
    () => getFreeTrialUnlockDate(business),
    [business.plan, business.validUntil, business.createdAt]
  );
  const unlocked = isCooldownUnlocked(unlockDate);
  const daysLeft = unlockDate ? Math.max(0, daysRemaining(unlockDate) ?? 0) : 0;

  const isRenewalPending =
    business.paymentStatus === 'pending' &&
    business.paymentRef === FREE_TRIAL_RENEW_REF;

  const storageKey = getRenewShareStorageKey(business.id, unlockDate);
  const [shareCount, setShareCount] = useState<number>(() =>
    readShareCount(storageKey)
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  const shareMessage = isHi
    ? `Scan Bhilai – भिलाई-दुर्ग स्मार्ट QR बिजनेस डायरेक्टरी! मेरा बिजनेस देखें और अपना बिजनेस फ्री में जोड़ें:\n${SHARE_INVITE_URL}`
    : `Scan Bhilai – Bhilai-Durg Smart QR Business Directory! Add your business and explore local offers:\n${SHARE_INVITE_URL}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const adminWaHref = buildWhatsAppLink(
    masterSettings.paymentPhone || '7047100343',
    isHi
      ? `नमस्ते Scan Bhilai टीम! 90 दिन कूलडाउन पूरा होने के बाद मैंने ${FREE_TRIAL_SHARE_TARGET} WhatsApp शेयर पूरे करके "${business.name}" (ID: ${business.id}) का 30-दिन का Free Trial Renewal सबमिट किया है। कृपया इसे चालू कर दें।`
      : `Hello Scan Bhilai Team! After completing the 90-day cooldown and ${FREE_TRIAL_SHARE_TARGET} WhatsApp shares, I submitted a 30-Day Free Trial Renewal for "${business.name}" (ID: ${business.id}). Please activate my listing.`
  );

  const handleShareClick = () => {
    const next = incrementShareCount(storageKey);
    setShareCount(next);
  };

  const handleRenewSubmit = async () => {
    setErrorMsg('');
    setDoneMsg('');
    if (shareCount < FREE_TRIAL_SHARE_TARGET) {
      setErrorMsg(
        isHi
          ? `कृपया पहले कम से कम ${FREE_TRIAL_SHARE_TARGET} WhatsApp शेयर पूरे करें (${shareCount}/${FREE_TRIAL_SHARE_TARGET}).`
          : `Please complete at least ${FREE_TRIAL_SHARE_TARGET} WhatsApp shares first (${shareCount}/${FREE_TRIAL_SHARE_TARGET}).`
      );
      return;
    }

    setBusy(true);
    try {
      await requestFreeTrialRenewal(business.id);
      clearShareCount(storageKey);
      setDoneMsg(
        isHi
          ? 'रिन्यूअल अनुरोध सबमिट हो गया! एडमिन अप्रूव होते ही आपकी लिस्टिंग फिर से 30 दिनों के लिए लाइव हो जाएगी।'
          : 'Renewal request submitted! Once Admin approves, your listing will go live again for 30 days.'
      );
      onRenewed?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isHi
            ? 'रिन्यूअल अनुरोध सहेजा नहीं जा सका।'
            : 'Could not submit Free Trial renewal.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (isRenewalPending || doneMsg) {
    return (
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-2.5 text-sky-900 text-xs font-bold">
          <Clock className="h-4 w-4 text-sky-600 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {doneMsg ||
              (isHi
                ? 'आपका 30-दिन का Free Trial Renewal अनुरोध पेंडिंग है। एडमिन अप्रूव होते ही लिस्टिंग 30 दिन के लिए लाइव हो जाएगी।'
                : 'Your 30-Day Free Trial Renewal request is pending Admin approval. Once approved, your listing goes live for 30 more days.')}
          </p>
        </div>
        <a
          href={adminWaHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider w-full sm:w-auto"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {isHi
            ? 'WhatsApp पर जल्दी चालू कराएं'
            : 'Notify Admin on WhatsApp'}
        </a>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border space-y-3 ${
        unlocked
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-amber-50 border-amber-300'
      } ${compact ? 'p-3.5' : 'p-5'}`}
    >
      <div className="flex items-start gap-2.5">
        {unlocked ? (
          <RefreshCw className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        )}
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                unlocked
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {unlocked
                ? isHi
                  ? '90 दिन पूरे • फ्री रिन्यूअल तैयार'
                  : '90-Day Cooldown Complete'
                : isHi
                  ? 'समाप्त / रुका हुआ (Expired / Paused)'
                  : 'Expired / Paused'}
            </span>
            {!unlocked && unlockDate && (
              <span className="text-[10px] font-black text-amber-800">
                {isHi
                  ? `${daysLeft} दिन शेष • अनलॉक: ${formatDisplayDate(unlockDate, language)}`
                  : `${daysLeft} day(s) left • Unlocks ${formatDisplayDate(unlockDate, language)}`}
              </span>
            )}
          </div>

          <p className="text-xs font-bold text-slate-800 leading-relaxed">
            {unlocked
              ? isHi
                ? `आपके 90 दिन (3 महीने) पूरे हो चुके हैं! अब नीचे ${FREE_TRIAL_SHARE_TARGET} WhatsApp शेयर पूरे करके अपनी लिस्टिंग को फिर से 30 दिनों के लिए बिल्कुल मुफ्त रिन्यू करें।`
                : `Your 90-day cooldown is complete! Share Scan Bhilai ${FREE_TRIAL_SHARE_TARGET} times on WhatsApp below to renew your listing free for another 30 days.`
              : getFreeTrialExpiredCooldownMessage(unlockDate, language)}
          </p>
        </div>
      </div>

      {unlocked ? (
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-black text-brand-navy">
            <span>
              {isHi
                ? `WhatsApp शेयर प्रगति: ${shareCount}/${FREE_TRIAL_SHARE_TARGET}`
                : `WhatsApp Share Progress: ${shareCount}/${FREE_TRIAL_SHARE_TARGET}`}
            </span>
            {shareCount >= FREE_TRIAL_SHARE_TARGET && (
              <span className="inline-flex items-center gap-1 text-emerald-700 text-[10px] uppercase">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isHi ? 'अनलॉक हो गया' : 'Unlocked'}
              </span>
            )}
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full bg-gradient-to-r from-emerald-400 to-green-600 rounded-full transition-all duration-300 ${
                ['w-0', 'w-1/2', 'w-full'][shareCount] || 'w-0'
              }`}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleShareClick}
              className="flex-1 py-2.5 px-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <Share2 className="h-3.5 w-3.5" />
              {shareCount >= FREE_TRIAL_SHARE_TARGET
                ? isHi
                  ? `${FREE_TRIAL_SHARE_TARGET}/${FREE_TRIAL_SHARE_TARGET} पूरे • फिर शेयर करें`
                  : `${FREE_TRIAL_SHARE_TARGET}/${FREE_TRIAL_SHARE_TARGET} Done • Share More`
                : isHi
                  ? `WhatsApp पर शेयर करें (${shareCount}/${FREE_TRIAL_SHARE_TARGET})`
                  : `Share on WhatsApp (${shareCount}/${FREE_TRIAL_SHARE_TARGET})`}
            </a>
            <button
              type="button"
              disabled={busy || shareCount < FREE_TRIAL_SHARE_TARGET}
              onClick={() => void handleRenewSubmit()}
              className="flex-1 py-2.5 px-3.5 rounded-xl bg-brand-navy hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              {busy
                ? isHi
                  ? 'भेजा जा रहा है...'
                  : 'Submitting...'
                : isHi
                  ? '30 दिन फ्री रिन्यू करें'
                  : 'Renew Free (30 Days)'}
            </button>
          </div>
          {errorMsg && (
            <p className="text-[11px] font-bold text-rose-700">{errorMsg}</p>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <a
          href={buildWhatsAppLink(
            masterSettings.paymentPhone || '7047100343',
            isHi
              ? `नमस्ते Scan Bhilai टीम! मैं अपने बिजनेस "${business.name}" (ID: ${business.id}) का प्लान (Starter / Premium / VIP) WhatsApp पर एक्टिवेट करना चाहता/चाहती हूँ। कृपया प्लान विकल्प और जानकारी साझा करें।`
              : `Hello Scan Bhilai Team! I want to activate a paid plan (Starter / Premium / VIP) for my business "${business.name}" (ID: ${business.id}). Please share plan details.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {isHi ? 'WhatsApp पर एक्टिवेट करें' : 'Activate via WhatsApp'}
        </a>
        <Link
          to="/pricing"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-brand-navy text-[10px] font-black uppercase tracking-wider hover:bg-slate-50"
        >
          {isHi ? 'सभी प्लान देखें' : 'View Plans'}
        </Link>
      </div>
    </div>
  );
};

export default FreeTrialRenewalCard;
