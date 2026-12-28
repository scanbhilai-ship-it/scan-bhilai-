import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

interface PWAInstallButtonProps {
  compact?: boolean;
}

const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={isHi ? 'ऐप इंस्टॉल करें' : 'Install App'}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-navy hover:bg-slate-800 text-white font-black uppercase tracking-wider shadow-sm transition-all active:scale-95 ${
          compact
            ? 'h-8 px-2.5 text-[9px]'
            : 'px-3.5 py-2 text-[10px]'
        }`}
      >
        <Download className="h-3.5 w-3.5 text-brand-gold flex-shrink-0" />
        <span className="whitespace-nowrap">{isHi ? 'ऐप इंस्टॉल' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={isHi ? 'होम स्क्रीन पर जोड़ें' : 'Add to Home Screen'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-brand-navy font-black uppercase tracking-wider transition-all active:scale-95 ${
            compact ? 'h-8 px-2.5 text-[9px]' : 'px-3.5 py-2 text-[10px]'
          }`}
        >
          <Download className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
          <span className="whitespace-nowrap">{isHi ? 'ऐप जोड़ें' : 'Install'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[2500] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-black text-brand-navy">
                  {isHi ? 'iPhone / iPad पर ऐप इंस्टॉल करें' : 'Install Scan Bhilai on iOS'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                {isHi ? (
                  <>
                    1. नीचे Safari में <strong className="inline-flex items-center gap-0.5 text-brand-navy"><Share className="h-3.5 w-3.5" /> Share</strong> बटन दबाएं।<br />
                    2. स्क्रॉल करके <strong>Add to Home Screen</strong> चुनें और <strong>Add</strong> दबाएं।
                  </>
                ) : (
                  <>
                    1. Tap the <strong className="inline-flex items-center gap-0.5 text-brand-navy"><Share className="h-3.5 w-3.5" /> Share</strong> icon in Safari.<br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
              >
                {isHi ? 'ठीक है' : 'Got It'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
