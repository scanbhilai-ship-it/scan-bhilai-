import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  MapPin,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Business } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface VipBannerCarouselProps {
  businesses: Business[];
}

const VipBannerCarousel: React.FC<VipBannerCarouselProps> = ({ businesses }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  const count = businesses.length;

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % count);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  if (count === 0) return null;

  const currentIdx = activeIndex % count;
  const current = businesses[currentIdx];
  const bannerImage = current.bannerUrl || current.image;

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % count);
  };

  // Cap visible dots so 16-30+ slides never overflow on 360px mobile screens
  const maxDots = 7;
  const dotWindowStart =
    count <= maxDots
      ? 0
      : Math.min(Math.max(0, currentIdx - Math.floor(maxDots / 2)), count - maxDots);
  const visibleDotIndices = Array.from(
    { length: Math.min(count, maxDots) },
    (_, offset) => dotWindowStart + offset
  );

  return (
    <section
      className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      <div className="flex items-center justify-between mb-2 px-1 gap-2 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Crown className="h-4 w-4 text-amber-500 flex-shrink-0" />
          <h3 className="text-[11px] sm:text-xs font-black text-brand-navy uppercase tracking-wider truncate">
            {isHi
              ? 'स्पॉटलाइट विज्ञापन व डेमो प्रोफाइल'
              : 'Featured Ads & Live Profiles'}
          </h3>
        </div>
        {count > 1 && (
          <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-widest flex-shrink-0">
            {currentIdx + 1} / {count}
          </span>
        )}
      </div>

      <div className="p-[2px] rounded-3xl bg-gradient-to-r from-amber-400 via-emerald-500 to-amber-400 shadow-lg shadow-emerald-900/10 w-full max-w-full overflow-hidden">
        <div
          onClick={() => navigate(`/business/${current.id}`)}
          className="relative h-52 sm:h-64 md:h-72 rounded-[22px] overflow-hidden cursor-pointer group bg-brand-navy w-full max-w-full"
        >
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ x: direction >= 0 ? '18%' : '-18%', opacity: 0.25 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: direction >= 0 ? '-18%' : '18%', opacity: 0.25 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={bannerImage}
                alt={current.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-brand-navy/95 via-brand-navy/75 to-brand-navy/25" />

              <div className="absolute inset-0 p-4 sm:p-8 md:p-10 flex flex-col justify-between min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 pr-8 sm:pr-0">
                  {current.isDemo ? (
                    <span className="inline-flex items-center gap-1 bg-amber-500 text-white px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      {isHi ? 'DEMO – सैंपल' : 'DEMO PROFILE'}
                    </span>
                  ) : current.isVerified ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-500 text-white px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      <ShieldCheck className="h-3 w-3" />
                      {isHi ? 'वेरिफाइड' : 'VERIFIED'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      <Store className="h-3 w-3" />
                      {isHi ? 'लाइव विज्ञापन' : 'LIVE AD'}
                    </span>
                  )}

                  {current.plan === 'vip' && (
                    <span className="inline-flex items-center gap-1 bg-amber-400 text-brand-navy px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      <Crown className="h-3 w-3" />
                      VIP
                    </span>
                  )}
                  {current.plan === 'premium' && (
                    <span className="inline-flex items-center gap-1 bg-sky-500 text-white px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      PRO
                    </span>
                  )}

                  {current.offerBadge && (
                    <span className="inline-flex items-center gap-1 bg-rose-600 text-white px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow">
                      <Sparkles className="h-3 w-3" />
                      {current.offerBadge}
                    </span>
                  )}
                </div>

                <div className="max-w-xl min-w-0 pr-8 sm:pr-12">
                  <h4 className="text-lg sm:text-3xl font-black text-white uppercase tracking-tight leading-tight drop-shadow break-words whitespace-normal line-clamp-2">
                    {current.name}
                  </h4>
                  {current.offerTitle && (
                    <p className="text-[11px] sm:text-sm text-amber-300 font-bold mt-1 line-clamp-1 break-words">
                      {current.offerTitle}
                    </p>
                  )}
                  {current.address && (
                    <p className="flex items-start gap-1 text-[10px] sm:text-xs text-emerald-200 font-semibold mt-1 break-words whitespace-normal line-clamp-2">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{current.address}</span>
                    </p>
                  )}
                  <div className="mt-3 sm:mt-4 inline-flex items-center gap-1.5 sm:gap-2 bg-white text-brand-navy px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-emerald-400 transition-colors shadow">
                    {isHi ? 'प्रोफाइल देखें' : 'View Profile'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous banner"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 hover:bg-white text-brand-navy flex items-center justify-center shadow-lg transition-colors"
              >
                <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next banner"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 hover:bg-white text-brand-navy flex items-center justify-center shadow-lg transition-colors"
              >
                <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <div className="absolute bottom-3 right-4 sm:bottom-4 sm:right-6 z-10 flex items-center gap-1.5">
                {visibleDotIndices.map((idx) => (
                  <button
                    key={businesses[idx].id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDirection(idx > currentIdx ? 1 : -1);
                      setActiveIndex(idx);
                    }}
                    className={`h-1.5 sm:h-2 rounded-full transition-all ${
                      idx === currentIdx ? 'w-5 sm:w-6 bg-amber-400' : 'w-1.5 sm:w-2 bg-white/50 hover:bg-white'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default VipBannerCarousel;
