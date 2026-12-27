import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Business } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getDisplayAddress } from '../utils/locationHelpers';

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
          className="relative rounded-[22px] overflow-hidden cursor-pointer group bg-brand-navy w-full max-w-full flex flex-col"
        >
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ x: direction >= 0 ? '14%' : '-14%', opacity: 0.35 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: direction >= 0 ? '-14%' : '14%', opacity: 0.35 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="w-full flex flex-col"
            >
              {/* Pure Uncropped Banner Image */}
              <div className="relative w-full h-48 sm:h-64 md:h-72 bg-slate-950 flex items-center justify-center overflow-hidden">
                <img
                  src={bannerImage}
                  alt={current.name}
                  className="w-full h-full object-contain block"
                  referrerPolicy="no-referrer"
                />
                {count > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous banner"
                      className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/25 flex items-center justify-center shadow-lg transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next banner"
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/25 flex items-center justify-center shadow-lg transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Clean Info Strip Below Banner Image (zero overlap over the ad) */}
              <div className="bg-brand-navy px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col gap-2 min-w-0 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {current.isDemo ? (
                      <span className="inline-flex items-center bg-amber-500 text-brand-navy px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide shadow">
                        DEMO PROFILE • डेमो प्रोफ़ाइल
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-emerald-500 to-amber-400 text-brand-navy px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide shadow">
                        <ShieldCheck className="h-3 w-3" />
                        REAL LIVE AD • असली विज्ञापन
                      </span>
                    )}

                    {current.plan === 'vip' && !current.isDemo && (
                      <span className="inline-flex items-center gap-1 bg-amber-400 text-brand-navy px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">
                        <Crown className="h-3 w-3" />
                        VIP
                      </span>
                    )}
                    {current.plan === 'premium' && !current.isDemo && (
                      <span className="inline-flex items-center gap-1 bg-sky-500 text-white px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">
                        PRO
                      </span>
                    )}
                    {current.offerBadge && (
                      <span className="inline-flex items-center gap-1 bg-rose-600 text-white px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">
                        <Sparkles className="h-3 w-3" />
                        {current.offerBadge}
                      </span>
                    )}
                  </div>

                  {count > 1 && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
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
                          className={`h-1.5 rounded-full transition-all ${
                            idx === currentIdx
                              ? 'w-5 bg-amber-400'
                              : 'w-1.5 bg-white/40 hover:bg-white'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <h4 className="text-base sm:text-xl font-black text-white uppercase tracking-tight leading-snug break-words whitespace-normal">
                      {current.name}
                    </h4>
                    {current.offerTitle && (
                      <p className="text-[11px] sm:text-xs text-amber-300 font-bold mt-0.5 break-words whitespace-normal leading-snug">
                        {current.offerTitle}
                      </p>
                    )}
                    {getDisplayAddress(current) && (
                      <p className="mt-1 flex items-start gap-1 text-[10px] sm:text-xs text-emerald-200 font-semibold leading-snug break-words whitespace-normal">
                        <MapPin className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{getDisplayAddress(current)}</span>
                      </p>
                    )}
                  </div>

                  <span className="inline-flex items-center justify-center gap-1.5 bg-white text-brand-navy px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-emerald-400 transition-colors shadow whitespace-nowrap flex-shrink-0 w-fit">
                    {isHi ? 'पूरी जानकारी देखें' : 'View Details'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

export default VipBannerCarousel;
