import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Footer from '../components/Footer';
import QrShareModal from '../components/QrShareModal';
import ReportModal from '../components/ReportModal';
import ShareCopyButtons from '../components/ShareCopyButtons';
import StartChatButton from '../components/StartChatButton';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { Business, CITIES } from '../types';
import {
  MAIN_CATEGORIES,
  getCategoryLabel,
  getMainCategoryById,
  normalizeCategoryId,
} from '../data/categories';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  getBusinessDateRange,
  getPlanCapabilities,
  isBusinessPubliclyLive,
  sortBusinessesByPlan,
} from '../utils/planFeatures';
import { trackBusinessEvent } from '../utils/leadTracker';
import { getDisplayAddress } from '../utils/locationHelpers';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import {
  fetchAllBusinessLikeCounts,
  fetchBusinessLikesForOwner,
  toggleBusinessLike,
} from '../utils/likesApi';
import {
  readLocalSavedShops,
  toggleLocalSavedShop,
} from '../utils/customerStorage';
import { fetchSavedItems, toggleSavedItem } from '../utils/platformApi';
import {
  Search,
  ShieldCheck,
  Phone,
  MessageCircle,
  QrCode,
  MapPin,
  Flag,
  Ban,
  Tag,
  AlertTriangle,
  Heart,
  Calendar,
} from 'lucide-react';
import { motion } from 'motion/react';

const Directory: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const { businesses, isUsingDemoData, user, isAdmin, signInWithGoogle } = useBusinesses();
  const { blocked, isBlocked } = useBlockedUgc(user?.uid);
  const navigate = useNavigate();
  const initialSearch = searchParams.get('search') || '';
  const initialCategoryRaw = searchParams.get('category') || 'all';
  const initialCategory =
    initialCategoryRaw === 'all' ? 'all' : normalizeCategoryId(initialCategoryRaw);
  const initialArea = searchParams.get('area') || 'all';
  const initialSub = searchParams.get('sub') || 'all';

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedSub, setSelectedSub] = useState<string>(initialSub);
  const [selectedLocation, setSelectedLocation] = useState<string>(initialArea);
  const [onlyWithOffers, setOnlyWithOffers] = useState<boolean>(false);
  const [selectedQrBiz, setSelectedQrBiz] = useState<Business | null>(null);
  const [reportBiz, setReportBiz] = useState<Business | null>(null);
  const [blockNotice, setBlockNotice] = useState('');
  const [showCategoryQr, setShowCategoryQr] = useState(false);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [unseenLikeCounts, setUnseenLikeCounts] = useState<Record<string, number>>({});
  const [likedBizIds, setLikedBizIds] = useState<string[]>(() =>
    readLocalSavedShops()
      .filter((s) => s.itemType === 'business')
      .map((s) => s.itemId)
  );
  const publicOrigin = getPublicSiteOrigin();

  useEffect(() => {
    void fetchAllBusinessLikeCounts().then(setLikeCounts);
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    void fetchSavedItems(user.uid)
      .then((items) => {
        const cloudIds = items
          .filter((i) => i.itemType === 'business')
          .map((i) => i.itemId);
        const localIds = readLocalSavedShops()
          .filter((s) => s.itemType === 'business')
          .map((s) => s.itemId);
        setLikedBizIds(Array.from(new Set([...localIds, ...cloudIds])));
      })
      .catch(() => {});
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setUnseenLikeCounts({});
      return;
    }
    const ownedIds = businesses
      .filter((b) => !b.isDemo && (isAdmin || b.ownerId === user.uid))
      .map((b) => b.id);
    if (ownedIds.length === 0) return;
    let active = true;
    void Promise.all(
      ownedIds.map(async (bizId) => {
        const list = await fetchBusinessLikesForOwner(bizId);
        return [bizId, list.filter((l) => !l.seenByOwner).length] as const;
      })
    ).then((pairs) => {
      if (!active) return;
      const map: Record<string, number> = {};
      pairs.forEach(([id, count]) => {
        if (count > 0) map[id] = count;
      });
      setUnseenLikeCounts(map);
    });
    return () => {
      active = false;
    };
  }, [user?.uid, isAdmin, businesses.length]);

  const handleToggleLike = async (e: React.MouseEvent, bus: Business) => {
    e.stopPropagation();
    if (bus.isDemo) return;
    if (!user?.uid) {
      setBlockNotice(
        language === 'hi'
          ? 'लाइक करने के लिए कृपया पहले Google से लॉगिन करें।'
          : 'Please sign in with Google to like this ad.'
      );
      window.setTimeout(() => setBlockNotice(''), 3000);
      try {
        await signInWithGoogle();
      } catch {
        // User cancelled sign-in
      }
      return;
    }
    const payload = {
      itemType: 'business' as const,
      itemId: bus.id,
      title: bus.name,
      subtitle: bus.address || bus.category,
      image: bus.bannerUrl || bus.image || '',
    };
    try {
      const result = await toggleBusinessLike({
        businessId: bus.id,
        businessOwnerId: bus.ownerId || 'system',
      });
      setLikeCounts((prev) => ({ ...prev, [bus.id]: result.count }));
      setLikedBizIds((prev) =>
        result.liked
          ? Array.from(new Set([...prev, bus.id]))
          : prev.filter((id) => id !== bus.id)
      );
      const localNow = toggleLocalSavedShop(payload);
      if (localNow !== result.liked) {
        toggleLocalSavedShop(payload);
      }
      void toggleSavedItem(user.uid, payload).catch(() => {});
    } catch {
      setBlockNotice(
        language === 'hi'
          ? 'लाइक अपडेट नहीं हो सका। कृपया दोबारा प्रयास करें।'
          : 'Could not update like. Please try again.'
      );
      window.setTimeout(() => setBlockNotice(''), 3000);
    }
  };

  const liveBusinesses = useMemo(
    () =>
      sortBusinessesByPlan(
        businesses.filter(
          (b) => isBusinessPubliclyLive(b) && !isBlocked('business', b.id, b.ownerId)
        )
      ),
    [businesses, blocked]
  );

  const filteredBusinesses = useMemo(() => {
    return liveBusinesses.filter((bus) => {
      const q = searchQuery.trim().toLowerCase();
      const servicesText = (bus.services || []).join(' ').toLowerCase();
      const matchesSearch =
        !q ||
        bus.name.toLowerCase().includes(q) ||
        (bus.subcategory || '').toLowerCase().includes(q) ||
        bus.description.toLowerCase().includes(q) ||
        (bus.descriptionHi || '').toLowerCase().includes(q) ||
        (bus.address || '').toLowerCase().includes(q) ||
        servicesText.includes(q);

      const matchesCategory =
        selectedCategory === 'all' ||
        normalizeCategoryId(bus.category) === normalizeCategoryId(selectedCategory);

      const matchesSub =
        selectedSub === 'all' ||
        (bus.subcategory || '').toLowerCase() === selectedSub.toLowerCase() ||
        bus.description.toLowerCase().includes(selectedSub.toLowerCase()) ||
        servicesText.includes(selectedSub.toLowerCase());

      const matchesLocation =
        selectedLocation === 'all' ||
        (bus.address || '').toLowerCase().includes(selectedLocation.toLowerCase()) ||
        (bus.location || '').toLowerCase().includes(selectedLocation.toLowerCase());

      const matchesOffer =
        !onlyWithOffers ||
        Boolean((bus.offerTitle || '').trim() || (bus.offerBadge || '').trim());

      return matchesSearch && matchesCategory && matchesSub && matchesLocation && matchesOffer;
    });
  }, [liveBusinesses, searchQuery, selectedCategory, selectedSub, selectedLocation, onlyWithOffers]);

  const activeCategoryDef =
    selectedCategory !== 'all' ? getMainCategoryById(selectedCategory) : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden"
    >
      <main className="flex-1 bg-[#f8fafc] pb-20 w-full max-w-full overflow-x-hidden">
        <div className="bg-brand-navy pt-10 pb-16 px-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 rounded-full blur-3xl -mr-32 -mt-32" />
          <div className="max-w-7xl mx-auto flex flex-col items-center relative z-10">
            <span className="bg-white/10 text-emerald-300 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 border border-white/10">
              {language === 'hi'
                ? `मास्टर QR डायरेक्टरी (${liveBusinesses.length} प्रोफाइल)`
                : `Master QR Directory (${liveBusinesses.length} Profiles)`}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-6 italic uppercase tracking-tighter text-center">
              {t.directory}
            </h2>

            <div className="w-full max-w-2xl bg-white rounded-2xl p-1.5 shadow-2xl flex items-center border-b-4 border-brand-green">
              <div className="pl-4 text-brand-navy">
                <Search className="h-5 w-5" />
              </div>
              <input
                type="text"
                placeholder={
                  language === 'hi'
                    ? 'नाम, सर्विस, पता या कैटेगरी खोजें...'
                    : 'Search business name, service, area or category...'
                }
                className="w-full py-3.5 px-3 text-brand-navy font-semibold placeholder-slate-400 focus:outline-none text-sm sm:text-base min-w-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto -mt-8 px-4 sm:px-6 lg:px-8 relative z-20">
          {isUsingDemoData && (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs font-bold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span>
                {language === 'hi'
                  ? 'डेमो डेटा नोटिस: ये सैंपल बिजनेस प्रोफाइल हैं, असली रजिस्ट्रेशन नहीं।'
                  : 'Demo Data Notice: These are sample preview profiles, not real registered businesses.'}
              </span>
            </div>
          )}

          <div className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100 space-y-3 mb-8">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-brand-navy focus:outline-none focus:border-brand-green"
              >
                <option value="all">{language === 'hi' ? 'सभी शहर/एरिया' : 'All Cities'}</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyWithOffers((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black uppercase tracking-wider border transition-all ${
                  onlyWithOffers
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                {language === 'hi' ? 'ऑफर वाले बिजनेस' : 'With Offers'}
              </button>

              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setShowCategoryQr(true)}
                  className="ml-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-brand-navy text-white flex items-center gap-1.5"
                >
                  <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                  {language === 'hi' ? 'कैटेगरी QR' : 'Category QR'}
                </button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSub('all');
                }}
                className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-brand-green text-white shadow'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {t.all}
              </button>
              {MAIN_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSelectedSub('all');
                  }}
                  className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-brand-green text-white shadow'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {language === 'hi' ? cat.shortHi : cat.shortEn}
                </button>
              ))}
            </div>

            {activeCategoryDef && (
              <div className="flex gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedSub('all')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-colors ${
                    selectedSub === 'all'
                      ? 'bg-brand-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {language === 'hi' ? 'सभी उप-श्रेणियाँ' : 'All Sub-Categories'}
                </button>
                {activeCategoryDef.subcategories.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSub(sub.en)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors ${
                      selectedSub.toLowerCase() === sub.en.toLowerCase()
                        ? 'bg-brand-navy text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {language === 'hi' ? sub.hi : sub.en}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBusinesses.map((bus) => (
              <div
                key={bus.id}
                onClick={() => navigate(`/business/${bus.id}`)}
                className="group cursor-pointer"
              >
                <motion.div
                  layout
                  className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-slate-200 hover:shadow-xl transition-all duration-300 relative flex flex-col h-full"
                >
                  {/* Pure Uncropped Ad Image (zero overlays) */}
                  <div className="w-full aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
                    <img
                      src={bus.image}
                      alt={bus.name}
                      className="w-full h-full object-contain block"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Clean Badge & Actions Strip Below Image */}
                  <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      {bus.isDemo ? (
                        <div className="bg-amber-500 text-white text-[8.5px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {language === 'hi' ? 'DEMO' : 'DEMO'}
                        </div>
                      ) : (
                        bus.isVerified && (
                          <div className="bg-brand-green text-white text-[8.5px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 uppercase tracking-wider">
                            <ShieldCheck className="h-3 w-3" /> {t.verified}
                          </div>
                        )
                      )}
                      {bus.plan === 'vip' && (
                        <div className="vip-plan text-white text-[8.5px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                          VIP
                        </div>
                      )}
                      {bus.plan === 'premium' && (
                        <div className="premium-plan text-white text-[8.5px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                          PREMIUM
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!bus.isDemo && (() => {
                        const isLiked = likedBizIds.includes(bus.id);
                        const count = likeCounts[bus.id] || 0;
                        const unseen = unseenLikeCounts[bus.id] || 0;
                        return (
                          <button
                            type="button"
                            onClick={(e) => void handleToggleLike(e, bus)}
                            title={
                              unseen > 0
                                ? language === 'hi'
                                  ? `${unseen} नए लाइक!`
                                  : `${unseen} new likes!`
                                : language === 'hi'
                                  ? 'लाइक करें'
                                  : 'Like'
                            }
                            className={`relative px-2 py-1 rounded-lg border text-[9px] font-black inline-flex items-center gap-1 transition-all ${
                              unseen > 0
                                ? 'bg-rose-600 border-rose-500 text-white shadow ring-2 ring-amber-300'
                                : isLiked
                                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                                  : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            <Heart
                              className={`h-3 w-3 ${
                                unseen > 0
                                  ? 'fill-amber-300 text-amber-300'
                                  : isLiked
                                    ? 'fill-rose-500 text-rose-500'
                                    : ''
                              }`}
                            />
                            {count > 0 && <span>{count}</span>}
                            {unseen > 0 && (
                              <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping absolute -top-0.5 -right-0.5" />
                            )}
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedQrBiz(bus);
                        }}
                        title={language === 'hi' ? 'यूनिक QR देखें' : 'View unique QR'}
                        className="bg-white hover:bg-emerald-50 border border-slate-200 text-brand-navy px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1"
                      >
                        <QrCode className="h-3 w-3 text-brand-green" /> QR
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportBiz(bus);
                        }}
                        title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                        className="bg-white hover:bg-rose-50 border border-slate-200 text-rose-600 p-1 rounded-lg"
                      >
                        <Flag className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await blockUgcTarget({
                            targetType: 'business',
                            targetId: bus.id,
                            sellerId: bus.ownerId,
                            title: bus.name,
                          });
                          setBlockNotice(
                            language === 'hi'
                              ? 'लिस्टिंग / यूज़र को ब्लॉक कर दिया गया है।'
                              : 'Blocked. This listing is now hidden from your feed.'
                          );
                          window.setTimeout(() => setBlockNotice(''), 3500);
                        }}
                        title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                        className="bg-white hover:bg-rose-50 border border-slate-200 text-slate-600 hover:text-rose-700 p-1 rounded-lg"
                      >
                        <Ban className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex justify-between items-start gap-2 mb-1.5">
                      <h4 className="font-black text-lg text-brand-navy uppercase tracking-tight leading-snug">
                        {bus.name}
                      </h4>
                      {(Boolean((bus.offerTitle || '').trim()) ||
                        Boolean((bus.offerBadge || '').trim())) && (
                        <span className="bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow shadow-amber-500/30 animate-pulse">
                          OFFER{bus.offerBadge ? ` • ${bus.offerBadge}` : ''}
                        </span>
                      )}
                    </div>
                    {getDisplayAddress(bus) && (
                      <p className="text-[11px] font-bold text-slate-600 flex items-start gap-1.5 mb-2 break-words whitespace-normal leading-snug">
                        <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                        <span className="min-w-0 break-words">{getDisplayAddress(bus)}</span>
                      </p>
                    )}
                    {!bus.isDemo && (() => {
                      const dr = getBusinessDateRange(bus, language);
                      if (!dr.rangeText) return null;
                      return (
                        <p className="text-[10.5px] font-bold text-emerald-700 flex items-center gap-1.5 mb-2 break-words leading-snug">
                          <Calendar className="h-3 w-3 flex-shrink-0" />
                          <span className="min-w-0 break-words">{dr.rangeText}</span>
                        </p>
                      );
                    })()}
                    <p className="text-xs sm:text-sm text-slate-500 font-medium line-clamp-2 mb-3">
                      {language === 'hi'
                        ? bus.descriptionHi || bus.description
                        : bus.description}
                    </p>
                    {bus.isDemo && (
                      <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-3">
                        {language === 'hi'
                          ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                          : 'This is a sample profile, not a real registered business.'}
                      </p>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-4 border-t border-slate-100">
                      {bus.hidePhone ? (
                        <StartChatButton
                          listingType="business"
                          listingId={bus.id}
                          listingTitle={bus.name}
                          listingImage={bus.image}
                          sellerId={bus.ownerId}
                          sellerName={bus.name}
                          isDemo={bus.isDemo}
                          label={language === 'hi' ? 'चैट करें' : 'Chat Now'}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600 disabled:opacity-60"
                        />
                      ) : (
                        <>
                          <a
                            href={`tel:${bus.phone}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              trackBusinessEvent(bus.id, 'calls');
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-brand-navy text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-brand-navy/90"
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
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600"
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
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-slate-100 text-brand-navy rounded-xl text-[10px] font-black uppercase tracking-wider"
                            >
                              <QrCode className="h-3 w-3" /> {language === 'hi' ? 'कार्ड' : 'Card'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    <ShareCopyButtons
                      compact
                      className="mt-2.5"
                      title={bus.name}
                      text={`Check out ${bus.name} on Scan Bhilai!`}
                      url={`${publicOrigin}/business/${bus.id}`}
                      onShare={() => trackBusinessEvent(bus.id, 'shares')}
                    />
                  </div>
                </motion.div>
              </div>
            ))}
          </div>

          {filteredBusinesses.length === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 mt-4">
              <div className="w-14 h-14 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-3">
                <Search className="h-7 w-7" />
              </div>
              <p className="text-slate-500 font-bold text-sm">{t.noBusinessesFound}</p>
            </div>
          )}
        </div>
      </main>

      <QrShareModal
        isOpen={showCategoryQr && selectedCategory !== 'all'}
        onClose={() => setShowCategoryQr(false)}
        title={getCategoryLabel(selectedCategory, language)}
        badgeLabel={language === 'hi' ? 'यूनिक कैटेगरी QR' : 'Unique Category QR'}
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
        badgeLabel={language === 'hi' ? 'परमानेंट बिजनेस QR' : 'Permanent Business QR'}
        subtitle={
          language === 'hi'
            ? 'यह QR सिर्फ इसी बिजनेस की प्रोफाइल खोलेगा।'
            : 'This unique QR opens only this business profile directly.'
        }
        url={selectedQrBiz ? `${publicOrigin}/business/${selectedQrBiz.id}` : ''}
        fileName={`${selectedQrBiz?.id || 'business'}-Permanent-QR.png`}
        primaryActionLabel={language === 'hi' ? 'फुल प्रोफाइल खोलें' : 'Open Full Profile'}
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

      {blockNotice && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[1500] bg-brand-navy text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl">
          {blockNotice}
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportBiz)}
        onClose={() => setReportBiz(null)}
        targetType="business"
        targetId={reportBiz?.id || ''}
        sellerId={reportBiz?.ownerId}
        targetTitle={reportBiz?.name || ''}
      />

      <Footer />
    </motion.div>
  );
};

export default Directory;
