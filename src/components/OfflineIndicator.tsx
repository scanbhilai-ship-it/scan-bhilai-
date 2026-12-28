import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const OfflineIndicator: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-[2400] flex items-center gap-2 rounded-full bg-amber-500 text-white px-3.5 py-2 text-[11px] font-black shadow-lg">
      <WifiOff className="h-3.5 w-3.5 flex-shrink-0" />
      <span>
        {isHi ? 'ऑफ़लाइन मोड — सेव डेटा दिख रहा है' : 'Offline Mode — Showing cached data'}
      </span>
    </div>
  );
};

export default OfflineIndicator;
