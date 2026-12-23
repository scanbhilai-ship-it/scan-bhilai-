import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react';
import { Business } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface VipBannerCarouselProps {
  businesses: Business[];
}

const VipBannerCarousel: React.FC<VipBannerCarouselProps> = ({ businesses }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);

  const count = businesses.length;

  useEffect(() => {
    if (count <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [count]);

  if (count === 0) return null;

  const currentIdx = activeIndex % count;
  const current = businesses[currentIdx];
  const bannerImage = current.bannerUrl || current.image;

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % count);
  };

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-1.5">
          <Crown className="h-4 w-4 text-amber-500" />
          <h3 className="text-[11px] sm:text-xs font-black text-brand-navy uppercase tracking-wider">
            {language === 'hi' ? 'VIP स्पॉटलाइट बैनर' : 'VIP Spotlight Banner'}
          </h3>
        </div>
        {count > 1 && (
          <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-widest">
            {currentIdx + 1} / {count}
          </span>
        )}
      </div>

      <div className="p-[2px] rounded-3xl bg-gradient-to-r from-amber-400 via-emerald-500 to-amber-400 shadow-lg shadow-emerald-900/10">
      <div
        onClick={() => navigate(`/business/${current.id}`)}
        className="relative h-44 sm:h-60 md:h-68 rounded-[22px] overflow-hidden cursor-pointer group bg-brand-navy"
      >
        <img
          key={current.id}
          src={bannerImage}
          alt={current.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy/95 via-brand-navy/65 to-transparent" />

        <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {current.isDemo && (
              <span className="inline-flex items-center gap-1 bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow">
                {language === 'hi' ? 'DEMO – सैंपल प्रोफाइल' : 'DEMO – SAMPLE PROFILE'}
              </span>
            )}
            <span className="inline-flex items-center gap-1 bg-amber-400 text-brand-navy px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow">
              <Crown className="h-3 w-3" />
              VIP
            </span>
            {current.offerBadge && (
              <span className="inline-flex items-center gap-1 bg-brand-red text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow">
                <Sparkles className="h-3 w-3" />
                {current.offerBadge}
              </span>
            )}
          </div>

          <div className="max-w-lg">
            <h4 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight drop-shadow">
              {current.name}
            </h4>
            <p className="text-xs sm:text-sm text-emerald-300 font-bold mt-1.5 line-clamp-1">
              {current.offerTitle || current.address}
            </p>
            {current.isDemo && (
              <p className="text-[10px] sm:text-xs text-amber-200 font-bold mt-1">
                {language === 'hi'
                  ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                  : 'This is a sample profile, not a real registered business.'}
              </p>
            )}
            <div className="mt-4 inline-flex items-center gap-2 bg-white text-brand-navy px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-emerald-400 transition-colors shadow">
              {language === 'hi' ? 'प्रोफाइल देखें' : 'View Profile'}
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous VIP banner"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-brand-navy flex items-center justify-center shadow-lg transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next VIP banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-brand-navy flex items-center justify-center shadow-lg transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 right-6 flex items-center gap-1.5">
              {businesses.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Slide ${i + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(i);
                  }}
                  className={`h-2 rounded-full transition-all ${
                    i === currentIdx ? 'w-6 bg-amber-400' : 'w-2 bg-white/50 hover:bg-white'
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
