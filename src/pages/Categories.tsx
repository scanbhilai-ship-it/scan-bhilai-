import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Handshake,
  MapPin,
  Search,
  Store,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import Footer from '../components/Footer';
import CategoryThumb from '../components/CategoryThumb';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { isBusinessPubliclyLive } from '../utils/planFeatures';
import {
  MAIN_CATEGORIES,
  MainCategoryDef,
  normalizeCategoryId,
} from '../data/categories';

const BHILAI_AREAS: { en: string; hi: string }[] = [
  { en: 'Supela', hi: 'सुपेला' },
  { en: 'Nehru Nagar', hi: 'नेहरू नगर' },
  { en: 'Civic Centre', hi: 'सिविक सेंटर' },
  { en: 'Smriti Nagar', hi: 'स्मृति नगर' },
  { en: 'Sector 10', hi: 'सेक्टर 10' },
  { en: 'Power House', hi: 'पावर हाउस' },
  { en: 'Bhilai 3', hi: 'भिलाई 3' },
  { en: 'Risali', hi: 'रिसाली' },
  { en: 'Junwani', hi: 'जुनवानी' },
  { en: 'Kohka', hi: 'कोहका' },
  { en: 'Hudco', hi: 'हुडको' },
  { en: 'Sector 6', hi: 'सेक्टर 6' },
  { en: 'Durg', hi: 'दुर्ग' },
  { en: 'Rajnandgaon', hi: 'राजनांदगांव' },
];

const QUICK_HUBS = [
  {
    to: '/offers',
    labelEn: 'Local Offers',
    labelHi: 'लोकल ऑफर्स',
    icon: <Tag className="h-3.5 w-3.5" />,
  },
  {
    to: '/services',
    labelEn: 'Home Services',
    labelHi: 'होम सर्विस',
    icon: <Wrench className="h-3.5 w-3.5" />,
  },
  {
    to: '/properties',
    labelEn: 'Real Estate',
    labelHi: 'रियल एस्टेट',
    icon: <Building2 className="h-3.5 w-3.5" />,
  },
  {
    to: '/jobs',
    labelEn: 'Local Jobs',
    labelHi: 'लोकल जॉब्स',
    icon: <Briefcase className="h-3.5 w-3.5" />,
  },
  {
    to: '/opportunities',
    labelEn: 'Opportunities',
    labelHi: 'व्यापार अवसर',
    icon: <Handshake className="h-3.5 w-3.5" />,
  },
];

const Categories: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { businesses } = useBusinesses();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const explorerRef = useRef<HTMLElement | null>(null);

  const initialCat = searchParams.get('cat')
    ? normalizeCategoryId(searchParams.get('cat') || undefined)
    : MAIN_CATEGORIES[0].id;

  const [selectedId, setSelectedId] = useState<string>(initialCat);
  const [searchQuery, setSearchQuery] = useState('');

  const liveCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of businesses) {
      if (!isBusinessPubliclyLive(b)) continue;
      const canonical = normalizeCategoryId(b.category);
      map[canonical] = (map[canonical] || 0) + 1;
    }
    return map;
  }, [businesses]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MAIN_CATEGORIES;
    return MAIN_CATEGORIES.filter((cat) => {
      const catMatch =
        cat.en.toLowerCase().includes(q) ||
        cat.hi.toLowerCase().includes(q) ||
        cat.taglineEn.toLowerCase().includes(q) ||
        cat.taglineHi.toLowerCase().includes(q);
      const subMatch = cat.subcategories.some(
        (s) =>
          s.en.toLowerCase().includes(q) ||
          s.hi.toLowerCase().includes(q) ||
          s.query.toLowerCase().includes(q)
      );
      return catMatch || subMatch;
    });
  }, [searchQuery]);

  const activeCategory: MainCategoryDef =
    MAIN_CATEGORIES.find((c) => c.id === selectedId) || MAIN_CATEGORIES[0];

  const handleSelectCategory = (catId: string) => {
    setSelectedId(catId);
    window.requestAnimationFrame(() => {
      explorerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#f8fafc]">
      {/* Compact Hero Header */}
      <header className="bg-brand-navy text-white border-b-2 border-amber-400/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label={isHi ? 'वापस' : 'Back'}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center flex-shrink-0 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300 leading-tight">
                  {isHi
                    ? '14 मुख्य श्रेणियाँ · 70+ सब-कैटेगरी'
                    : '14 Main Categories · 70+ Sub-Categories'}
                </p>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight truncate">
                  {isHi
                    ? 'भिलाई-दुर्ग की सभी कैटेगरी'
                    : 'All Local Categories'}
                </h1>
              </div>
            </div>

            <Link
              to="/directory"
              className="hidden md:inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-brand-navy px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex-shrink-0 transition-colors"
            >
              {isHi ? 'पूरी डायरेक्टरी' : 'Full Directory'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Search Bar + Quick Hub Links */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="h-4 w-4 text-emerald-600 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isHi
                    ? 'कैटेगरी या सब-कैटेगरी खोजें (जैसे Optical, Jewellery, Job, AC)...'
                    : 'Search category or service (Optical, Jewellery, Jobs, AC)...'
                }
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-white text-brand-navy placeholder-slate-400 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400 shadow-lg"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-navy p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <nav className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {QUICK_HUBS.map((hub) => (
                <Link
                  key={hub.to}
                  to={hub.to}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white whitespace-nowrap flex-shrink-0 transition-colors"
                >
                  <span className="text-amber-300">{hub.icon}</span>
                  {isHi ? hub.labelHi : hub.labelEn}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Compact Landscape Category Grid (matches Home Browse Categories) */}
        <section aria-label={isHi ? 'मुख्य कैटेगरी ग्रिड' : 'Main categories grid'}>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-brand-navy">
              {isHi ? 'कैटेगरी चुनें' : 'Pick a Category'}
            </h2>
            <span className="text-[11px] font-bold text-slate-500">
              {isHi ? 'टैप करें → सब-कैटेगरी देखें' : 'Tap to see sub-categories'}
            </span>
          </div>

          {filteredCategories.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
              {!searchQuery.trim() && (
                <>
                  <Link
                    to="/directory"
                    className="group bg-white rounded-xl border-[3px] border-brand-navy overflow-hidden flex flex-row items-stretch h-[62px] sm:h-[64px] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-95 min-w-0"
                  >
                    <div className="relative w-[56px] sm:w-[64px] h-full overflow-hidden bg-slate-100 border-r border-black/10 flex-shrink-0">
                      <CategoryThumb
                        imageSrc="/categories/explore_all.jpg"
                        alt={isHi ? 'सभी देखें' : 'Explore All'}
                        categoryId="explore_all"
                        iconBg="bg-brand-navy text-white"
                        fallbackIcon={<Store className="h-5 w-5" />}
                        imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        iconClassName="h-5 w-5"
                        eager
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center px-2 sm:px-2.5 text-left bg-slate-100/95">
                      <span className="text-[12px] sm:text-[13px] font-black leading-tight line-clamp-2 tracking-tight text-brand-navy">
                        {isHi ? 'सभी देखें' : 'Explore All'}
                      </span>
                    </div>
                  </Link>

                  <Link
                    to="/offers"
                    className="group bg-white rounded-xl border-[3px] border-emerald-600 hover:border-emerald-700 overflow-hidden flex flex-row items-stretch h-[62px] sm:h-[64px] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-95 min-w-0"
                  >
                    <div className="relative w-[56px] sm:w-[64px] h-full overflow-hidden bg-slate-100 border-r border-black/10 flex-shrink-0">
                      <CategoryThumb
                        imageSrc="/categories/offers.jpg"
                        alt={isHi ? 'ऑफर्स' : 'Offers'}
                        categoryId="offers"
                        iconBg="bg-emerald-600 text-white"
                        fallbackIcon={<Tag className="h-5 w-5" />}
                        imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        iconClassName="h-5 w-5"
                        eager
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center px-2 sm:px-2.5 text-left bg-emerald-50">
                      <span className="text-[12px] sm:text-[13px] font-black leading-tight line-clamp-2 tracking-tight text-emerald-900">
                        {isHi ? 'ऑफर्स' : 'Offers'}
                      </span>
                    </div>
                  </Link>
                </>
              )}

              {filteredCategories.map((cat) => {
                const isSelected = cat.id === activeCategory.id;
                const count = liveCounts[cat.id] || 0;
                const title = isHi ? cat.shortHi : cat.shortEn;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    aria-pressed={isSelected}
                    className={`group text-left bg-white rounded-xl border-[3px] overflow-hidden flex flex-row items-stretch h-[62px] sm:h-[64px] transition-all active:scale-95 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? `${cat.cardBorder} ring-2 ring-offset-1 ring-emerald-500 shadow-md -translate-y-0.5`
                        : `${cat.cardBorder} shadow-sm hover:shadow-md hover:-translate-y-0.5`
                    }`}
                  >
                    <div className="relative w-[56px] sm:w-[64px] h-full overflow-hidden bg-slate-100 border-r border-black/10 flex-shrink-0">
                      <CategoryThumb
                        imageSrc={cat.image}
                        alt={isHi ? cat.hi : cat.en}
                        categoryId={cat.id}
                        iconBg={cat.iconBg}
                        imgClassName="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        iconClassName="h-5 w-5"
                        eager
                      />
                    </div>

                    <div className={`flex-1 min-w-0 flex flex-col justify-center px-2 sm:px-2.5 text-left ${cat.softBg}`}>
                      <span className={`text-[12px] sm:text-[13px] font-black leading-tight line-clamp-2 break-words tracking-tight ${cat.textAccent}`}>
                        {title}
                      </span>
                      <span className="text-[10px] font-bold text-slate-600 leading-tight mt-0.5 tabular-nums truncate">
                        {count > 0
                          ? `${count} ${isHi ? 'लिस्टिंग' : 'live'}`
                          : `${cat.subcategories.length} ${isHi ? 'सब-कैटेगरी' : 'sub'}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
              <p className="text-sm font-black text-brand-navy">
                {isHi
                  ? 'इस खोज के अनुसार कोई कैटेगरी नहीं मिली।'
                  : 'No matching categories found.'}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-black text-brand-green underline underline-offset-4"
              >
                {isHi ? 'सभी 14 कैटेगरी देखें' : 'Show all 14 categories'}
              </button>
            </div>
          )}
        </section>

        {/* Active Category Sub-Categories & Local Areas Explorer */}
        <section
          ref={explorerRef}
          className={`rounded-2xl sm:rounded-3xl border-[3px] ${activeCategory.cardBorder} bg-white shadow-sm overflow-hidden scroll-mt-20`}
        >
          <div className={`p-4 sm:p-6 border-b border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${activeCategory.softBg}`}>
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl overflow-hidden border-[3px] ${activeCategory.cardBorder} shadow-md flex-shrink-0 bg-white`}
              >
                <CategoryThumb
                  imageSrc={activeCategory.image}
                  alt={isHi ? activeCategory.hi : activeCategory.en}
                  categoryId={activeCategory.id}
                  iconBg={activeCategory.iconBg}
                  imgClassName="w-full h-full object-cover"
                  iconClassName="h-8 w-8"
                  eager
                />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isHi ? 'चुनी हुई कैटेगरी' : 'Selected Category'} ·{' '}
                  {liveCounts[activeCategory.id] || 0}{' '}
                  {isHi ? 'लाइव लिस्टिंग' : 'live listings'}
                </p>
                <h2 className="text-xl sm:text-2xl font-black text-brand-navy tracking-tight">
                  {isHi ? activeCategory.hi : activeCategory.en}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  {isHi ? activeCategory.taglineHi : activeCategory.taglineEn}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeCategory.directRoute && (
                <Link
                  to={activeCategory.directRoute}
                  className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
                >
                  {isHi ? 'स्पेशल हब' : 'Open Hub'}
                </Link>
              )}
              <Link
                to={`/category/${activeCategory.id}`}
                className="inline-flex items-center gap-2 bg-brand-green hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-colors"
              >
                {isHi ? 'सभी लिस्टिंग देखें' : 'View All Listings'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Sub-Categories */}
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3.5">
                {isHi ? 'सब-कैटेगरी चुनें' : 'Browse Sub-Categories'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activeCategory.subcategories.map((sub) => (
                  <Link
                    key={sub.id}
                    to={`/directory?category=${activeCategory.id}&sub=${encodeURIComponent(
                      sub.en
                    )}&search=${encodeURIComponent(sub.query)}`}
                    className={`group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-slate-200 hover:border-brand-green ${activeCategory.softBg} text-brand-navy text-sm font-bold transition-all hover:shadow-sm`}
                  >
                    <span className="truncate">{isHi ? sub.hi : sub.en}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand-green group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Bhilai-Durg-Rajnandgaon Areas */}
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5 mb-3.5">
                <MapPin className="h-3.5 w-3.5 text-brand-green" />
                {isHi
                  ? 'भिलाई · दुर्ग · राजनांदगांव क्षेत्र के अनुसार देखें'
                  : 'Filter by Bhilai · Durg · Rajnandgaon Area'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
                {BHILAI_AREAS.map((area) => (
                  <Link
                    key={area.en}
                    to={`/directory?category=${activeCategory.id}&area=${encodeURIComponent(
                      area.en
                    )}`}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-brand-green text-xs font-bold text-brand-navy transition-colors"
                  >
                    <span className="truncate">{isHi ? area.hi : area.en}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom Merchant CTA */}
            <div className="rounded-2xl bg-gradient-to-r from-brand-navy via-emerald-950 to-emerald-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-amber-400/50">
              <div>
                <p className="text-sm sm:text-base font-black text-white">
                  {isHi
                    ? `क्या आपका "${activeCategory.hi}" बिज़नेस भिलाई-दुर्ग में है?`
                    : `Own a ${activeCategory.en} business in Bhilai-Durg?`}
                </p>
                <p className="text-xs text-emerald-200 font-medium mt-1">
                  {isHi
                    ? '1 विज्ञापन 30 दिन ₹0 फ्री ट्रायल के साथ जोड़ें और सीधे कॉल व WhatsApp लीड पाएं।'
                    : 'Start with 1 free 30-day trial ad and receive direct calls & WhatsApp leads.'}
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-brand-navy px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap flex-shrink-0 transition-colors"
              >
                {isHi ? '+ अपना बिजनेस जोड़ें' : '+ Add Your Business'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Categories;
