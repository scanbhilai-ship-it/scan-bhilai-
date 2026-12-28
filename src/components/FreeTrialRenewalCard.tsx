import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Crown, MessageCircle } from 'lucide-react';
import { Business } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { buildWhatsAppLink } from '../utils/planFeatures';

interface FreeTrialRenewalCardProps {
  business: Business;
  compact?: boolean;
  onRenewed?: () => void;
}

const FreeTrialRenewalCard: React.FC<FreeTrialRenewalCardProps> = ({
  business,
  compact = false,
}) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { masterSettings } = useBusinesses();

  const upgradeWaHref = buildWhatsAppLink(
    masterSettings.paymentPhone || '7047100343',
    isHi
      ? `नमस्ते Scan Bhilai टीम! मेरे बिजनेस "${business.name}" (ID: ${business.id}) का 30-दिन का फ्री ट्रायल समाप्त हो गया है। मैं इसे Starter / Premium / VIP प्लान में अपग्रेड करके फिर से लाइव करना चाहता/चाहती हूँ। कृपया जानकारी साझा करें।`
      : `Hello Scan Bhilai Team! The 30-day Free Trial for my business "${business.name}" (ID: ${business.id}) has ended. I want to upgrade to a Starter / Premium / VIP plan to make it live again. Please share details.`
  );

  return (
    <div
      className={`rounded-2xl border bg-amber-50 border-amber-300 space-y-3 ${
        compact ? 'p-3.5' : 'p-5'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-600 text-white">
              {isHi
                ? 'फ्री ट्रायल समाप्त • Paused'
                : 'Free Trial Ended • Paused'}
            </span>
          </div>

          <p className="text-xs font-bold text-slate-800 leading-relaxed">
            {isHi
              ? 'आपका 30-दिन का फ्री ट्रायल (प्रति अकाउंट/मोबाइल नंबर केवल 1 विज्ञापन) समाप्त हो गया है। इस लिस्टिंग को फिर से लाइव करने या नया विज्ञापन लगाने के लिए Starter, Premium या VIP प्लान में अपग्रेड करें।'
              : 'Your 30-day Free Trial (strictly 1 ad per account/mobile number) has ended. Upgrade to a Starter, Premium, or VIP plan to make this listing live again or post another ad.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={upgradeWaHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {isHi ? 'WhatsApp पर अपग्रेड करें' : 'Upgrade via WhatsApp'}
        </a>
        <Link
          to="/pricing"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider"
        >
          <Crown className="h-3.5 w-3.5 text-brand-gold" />
          {isHi ? 'सभी प्लान देखें' : 'View Plans'}
        </Link>
      </div>
    </div>
  );
};

export default FreeTrialRenewalCard;
