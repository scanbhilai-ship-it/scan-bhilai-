import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Footer from '../components/Footer';
import QrShareModal from '../components/QrShareModal';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { Business } from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  getPlanCapabilities,
  isBusinessPubliclyLive,
  sortBusinessesByPlan,
} from '../utils/planFeatures';
import { trackBusinessEvent } from '../utils/leadTracker';
import {
  Search,
  ShieldCheck,
  Phone,
  MessageCircle,
  Star,
  QrCode,
  MapPin,
} from 'lucide-react';
import { motion } from 'motion/react';

const Directory: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const { businesses } = useBusinesses();
  const navigate = useNavigate();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'all';

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedQrBiz, setSelectedQrBiz] = useState<Business | null>(null);
  const [showCategoryQr, setShowCategoryQr] = useState(false);
  const publicOrigin = getPublicSiteOrigin();

  const liveBusinesses = useMemo(
    () => sortBusinessesByPlan(businesses.filter(isBusinessPubliclyLive)),
    [businesses]
  );

  const filteredBusinesses = useMemo(() => {
    return liveBusinesses.filter((bus) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        bus.name.toLowerCase().includes(q) ||
        bus.description.toLowerCase().includes(q) ||
        (bus.descriptionHi || '').toLowerCase().includes(q) ||
        (bus.address || '').toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === 'all' || bus.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [liveBusinesses, searchQuery, selectedCategory]);

  const categories = Object.keys(t.categories).filter((c) => c !== 'more');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col min-h-screen"
    >
      <main className="flex-1 bg-[#f8fafc] pb-20">
        <div className="bg-brand-navy pt-12 pb-20 px-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 rounded-full blur-3xl -mr-32 -mt-32" />
          <div className="max-w-7xl mx-auto flex flex-col items-center relative z-10">
            <span className="bg-white/10 text-emerald-300 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 border border-white/10">
              {language === 'hi'
                ? `मास्टर QR डायरेक्टरी (${liveBusinesses.length} बिजनेस)`
                : `Master QR Directory (${liveBusinesses.length} Businesses)`}
            </span>
            <h2 className="text-4xl font-black text-white mb-8 italic uppercase tracking-tighter">
              {t.directory}
            </h2>

            <div className="w-full max-w-2xl bg-white rounded-3xl p-2 shadow-2xl flex items-center border-b-4 border-brand-green">
              <div className="pl-5 text-brand-navy">
                <Search className="h-6 w-6" />
              </div>
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                className="w-full py-5 px-5 text-brand-navy font-black placeholder-slate-400 focus:outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto -mt-10 px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="bg-white rounded-3xl p-5 shadow-xl border border-slate-100 flex flex-wrap gap-3 mb-10 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                selectedCategory === 'all'
                  ? 'pamphlet-green text-white shadow-lg shadow-emerald-900/20'
                  : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
              }`}
            >
              {t.all}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'pamphlet-green text-white shadow-lg shadow-emerald-900/20'
                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                }`}
              >
                {t.categories[cat as keyof typeof t.categories]}
              </button>
            ))}
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setShowCategoryQr(true)}
                className="ml-auto px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap bg-brand-navy text-white flex items-center gap-2 hover:bg-brand-navy/90 transition-all"
              >
                <QrCode className="h-4 w-4 text-emerald-400" />
                {language === 'hi' ? 'कैटेगरी QR' : 'Category QR'}
              </button>
            )}
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBusinesses.map((bus) => (
              <div
                key={bus.id}
                onClick={() => navigate(`/business/${bus.id}`)}
                className="group cursor-pointer"
              >
                <motion.div
                  layout
                  className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-slate-200 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 relative flex flex-col h-full"
                >
                  <div className="relative h-56">
                    <img
                      src={bus.image}
                      alt={bus.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      {bus.isVerified && (
                        <div className="bg-brand-green text-white text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg uppercase tracking-widest">
                          <ShieldCheck className="h-3 w-3" /> {t.verified}
                        </div>
                      )}
                      {bus.plan === 'vip' && (
                        <div className="vip-plan text-white text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg border border-white/20 uppercase tracking-widest italic">
                          VIP
                        </div>
                      )}
                      {bus.plan === 'premium' && (
                        <div className="premium-plan text-white text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg border border-white/20 uppercase tracking-widest italic">
                          PREMIUM
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedQrBiz(bus);
                      }}
                      title={
                        language === 'hi'
                          ? 'इस बिजनेस का अलग QR देखें'
                          : 'View unique business QR'
                      }
                      className="absolute top-4 right-4 bg-white/95 hover:bg-white text-brand-navy px-2.5 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 shadow transition-transform hover:scale-105"
                    >
                      <QrCode className="h-3.5 w-3.5 text-brand-green" /> QR
                    </button>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-black text-xl text-brand-navy uppercase tracking-tighter leading-none">
                        {bus.name}
                      </h4>
                      <div className="flex items-center gap-1 bg-brand-gold/10 text-brand-gold px-2 py-1 rounded-lg text-xs font-black">
                        <Star className="h-3 w-3 fill-brand-gold" /> {bus.rating}
                      </div>
                    </div>
                    {bus.address && (
                      <p className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mb-2">
                        <MapPin className="h-3 w-3 text-brand-green" /> {bus.address}
                      </p>
                    )}
                    <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-6">
                      {language === 'hi'
                        ? bus.descriptionHi || bus.description
                        : bus.description}
                    </p>

                    <div className="mt-auto flex items-center gap-3 pt-6 border-t border-slate-50">
                      <a
                        href={`tel:${bus.phone}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          trackBusinessEvent(bus.id, 'calls');
                        }}
                        className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-navy text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-brand-navy/90 hover:scale-105 active:scale-95"
                      >
                        <Phone className="h-3 w-3" /> {t.call}
                      </a>
                      {getPlanCapabilities(bus.plan).whatsapp ? (
                        <a
                          href={`https://wa.me/91${bus.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            trackBusinessEvent(bus.id, 'whatsapp');
                          }}
                          className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-brand-green/90 hover:scale-105 active:scale-95 shadow-lg shadow-emerald-900/10"
                        >
                          <MessageCircle className="h-3 w-3" /> {t.whatsapp}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/business/${bus.id}`);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-brand-navy rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-slate-200"
                        >
                          <QrCode className="h-3 w-3" /> {language === 'hi' ? 'कार्ड देखें' : 'View Card'}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            ))}
          </div>

          {filteredBusinesses.length === 0 && (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8" />
              </div>
              <p className="text-slate-500 font-bold">{t.noBusinessesFound}</p>
            </div>
          )}
        </div>
      </main>

      <QrShareModal
        isOpen={showCategoryQr && selectedCategory !== 'all'}
        onClose={() => setShowCategoryQr(false)}
        title={
          t.categories[selectedCategory as keyof typeof t.categories] ||
          selectedCategory
        }
        badgeLabel={
          language === 'hi' ? 'यूनिक कैटेगरी QR' : 'Unique Category QR'
        }
        subtitle={
          language === 'hi'
            ? 'यह QR कोड सीधे यही कैटेगरी खोलेगा।'
            : 'Scanning this QR opens only this category directly.'
        }
        url={`${publicOrigin}/category/${selectedCategory}`}
        fileName={`category-${selectedCategory}-QR.png`}
      />

      <QrShareModal
        isOpen={Boolean(selectedQrBiz)}
        onClose={() => setSelectedQrBiz(null)}
        title={selectedQrBiz?.name || ''}
        badgeLabel={
          language === 'hi'
            ? 'परमानेंट बिजनेस QR'
            : 'Permanent Business QR'
        }
        subtitle={
          language === 'hi'
            ? 'यह QR सिर्फ इसी बिजनेस की प्रोफाइल खोलेगा — डायरेक्ट किसी को भी शेयर करें।'
            : 'This unique QR opens only this business profile directly — share anytime.'
        }
        url={
          selectedQrBiz ? `${publicOrigin}/business/${selectedQrBiz.id}` : ''
        }
        fileName={`${selectedQrBiz?.id || 'business'}-Permanent-QR.png`}
        primaryActionLabel={
          language === 'hi' ? 'फुल प्रोफाइल खोलें' : 'Open Full Profile'
        }
        onPrimaryAction={
          selectedQrBiz
            ? () => {
                const bizId = selectedQrBiz.id;
                setSelectedQrBiz(null);
                navigate(`/business/${bizId}`);
              }
            : undefined
        }
      />

      <Footer />
    </motion.div>
  );
};

export default Directory;
