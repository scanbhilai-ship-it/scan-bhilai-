import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tag,
  Search,
  MapPin,
  Clock,
  Bookmark,
  BookmarkCheck,
  Flag,
  Share2,
  Phone,
  Sparkles,
  Plus,
  Trophy,
  ArrowRight,
  Ban,
} from 'lucide-react';
import Footer from '../components/Footer';
import ReportModal from '../components/ReportModal';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { fetchPublicOffers, fetchSavedItems, toggleSavedItem } from '../utils/platformApi';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { trackOfferView } from '../utils/siteAnalytics';
import { CITIES, LocalOffer } from '../types';
import { getDisplayAddress } from '../utils/locationHelpers';

const Offers: React.FC = () => {
  const { language, t } = useLanguage();
  const { user, businesses } = useBusinesses();
  const { blocked, isBlocked } = useBlockedUgc(user?.uid);
  const [offers, setOffers] = useState<LocalOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [area, setArea] = useState('all');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [reportOffer, setReportOffer] = useState<LocalOffer | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    trackOfferView();
    fetchPublicOffers(80)
      .then(setOffers)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setSavedIds([]);
      return;
    }
    fetchSavedItems(user.uid)
      .then((items) => setSavedIds(items.filter((i) => i.itemType === 'offer').map((i) => i.itemId)))
      .catch(() => {});
  }, [user?.uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((o) => {
      if (isBlocked('offer', o.id, o.ownerId)) return false;
      const okQ =
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.businessName.toLowerCase().includes(q) ||
        o.itemName.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q);
      const okCat = category === 'all' || o.category === category;
      const okArea = area === 'all' || o.area.toLowerCase().includes(area.toLowerCase());
      return okQ && okCat && okArea;
    });
  }, [offers, search, category, area, blocked]);

  const handleSave = async (offer: LocalOffer) => {
    if (!user) {
      setNotice(language === 'hi' ? 'ऑफर सेव करने के लिए पहले लॉगिन करें।' : 'Please sign in from My Account to save offers.');
      return;
    }
    const saved = await toggleSavedItem(user.uid, {
      itemType: 'offer',
      itemId: offer.id,
      title: offer.title,
      subtitle: `${offer.businessName} • Valid till ${offer.endDate}`,
      image: offer.image || '',
    });
    setSavedIds((prev) => (saved ? [...prev, offer.id] : prev.filter((id) => id !== offer.id)));
  };

  const handleShare = async (offer: LocalOffer) => {
    const url = `${window.location.origin}/business/${offer.businessId}`;
    const text = `${offer.title} at ${offer.businessName} (Valid till ${offer.endDate}) — Scan Bhilai`;
    if (navigator.share) {
      try {
        await navigator.share({ title: offer.title, text, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNotice(language === 'hi' ? 'ऑफर लिंक कॉपी हो गया!' : 'Offer link copied!');
      setTimeout(() => setNotice(''), 2500);
    } catch {
      // Ignore
    }
  };

  const categoryKeys = Object.keys(t.categories).filter((k) => k !== 'more');

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16 w-full max-w-full overflow-x-hidden">
        <section className="bg-brand-navy text-white pt-10 pb-14 px-4">
          <div className="max-w-7xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-3">
              <Tag className="h-3.5 w-3.5" />
              {language === 'hi' ? 'एक्टिव लोकल ऑफर्स' : 'Active Local Offers'}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase">
              {language === 'hi' ? 'भिलाई-दुर्ग के ताज़ा ऑफर्स' : 'Local Offers & Deals'}
            </h1>
            <p className="text-sm text-white/75 mt-2 max-w-2xl">
              {language === 'hi'
                ? 'केवल एडमिन द्वारा अप्रूव्ड और वैलिड (नॉन-एक्सपायर्ड) ऑफर्स ही यहाँ दिखाई देते हैं।'
                : 'Only approved, active and non-expired offers published by registered businesses appear here.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/merchant"
                className="inline-flex items-center gap-1.5 bg-brand-green text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-emerald-600"
              >
                <Plus className="h-4 w-4" />
                {language === 'hi' ? 'अपना ऑफर जोड़ें' : 'Post Business Offer'}
              </Link>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 bg-slate-50">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={language === 'hi' ? 'ऑफर या दुकान खोजें...' : 'Search offers or shop...'}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold bg-slate-50 focus:outline-none"
            >
              <option value="all">{language === 'hi' ? 'सभी कैटेगरी' : 'All Categories'}</option>
              {categoryKeys.map((k) => (
                <option key={k} value={k}>
                  {t.categories[k as keyof typeof t.categories]}
                </option>
              ))}
            </select>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold bg-slate-50 focus:outline-none"
            >
              <option value="all">{language === 'hi' ? 'सभी शहर/एरिया' : 'All Cities / Areas'}</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-bold">
              {notice}
            </div>
          )}

          {loading ? (
            <div className="text-center py-16 text-sm font-bold text-slate-400">
              {language === 'hi' ? 'ऑफर्स लोड हो रहे हैं...' : 'Loading live offers...'}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Tag className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="font-black text-brand-navy text-base">
                {language === 'hi' ? 'अभी कोई एक्टिव ऑफर नहीं मिला' : 'No active approved offers right now'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {language === 'hi'
                  ? 'बिजनेस मालिक अपने मर्चेंट डैशबोर्ड से ऑफर सबमिट कर सकते हैं। एडमिन अप्रूवल के बाद वे तुरंत यहाँ लाइव दिखेंगे।'
                  : 'Merchants can submit offers from the Merchant Dashboard. Once approved by Admin, they automatically go live here and expire after their end date.'}
              </p>
              <Link
                to="/merchant"
                className="inline-flex items-center gap-1.5 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                {language === 'hi' ? 'मर्चेंट डैशबोर्ड खोलें' : 'Open Merchant Dashboard'}
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((offer) => {
                const isSaved = savedIds.includes(offer.id);
                return (
                  <div
                    key={offer.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                  >
                    {offer.image ? (
                      <div className="w-full aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
                        <img
                          src={offer.image}
                          alt={offer.title}
                          className="w-full h-full object-contain block"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="h-28 w-full bg-gradient-to-r from-brand-navy to-emerald-700 flex items-center justify-center text-white">
                        <Tag className="h-10 w-10 opacity-40" />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <Link
                          to={`/business/${offer.businessId}`}
                          className="text-[11px] font-black uppercase text-brand-green hover:underline truncate"
                        >
                          {offer.businessName}
                        </Link>
                        {offer.discountPercent ? (
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                            {offer.discountPercent}% OFF
                          </span>
                        ) : null}
                      </div>

                      <h3 className="font-black text-brand-navy text-base leading-snug">
                        {offer.title}
                      </h3>
                      {offer.itemName && (
                        <p className="text-xs font-semibold text-slate-600 mt-0.5">{offer.itemName}</p>
                      )}
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2">{offer.description}</p>

                      {(offer.offerPrice !== undefined || offer.originalPrice !== undefined) && (
                        <div className="mt-3 flex items-baseline gap-2">
                          {offer.offerPrice !== undefined && (
                            <span className="text-xl font-black text-brand-navy">
                              ₹{offer.offerPrice.toLocaleString('en-IN')}
                            </span>
                          )}
                          {offer.originalPrice !== undefined && offer.originalPrice > 0 && (
                            <span className="text-xs text-slate-400 line-through font-bold">
                              ₹{offer.originalPrice.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
                        <span className="flex items-start gap-1 break-words whitespace-normal min-w-0 max-w-full">
                          <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                          <span>
                            {(() => {
                              const biz = businesses.find((b) => b.id === offer.businessId);
                              return biz ? getDisplayAddress(biz) : offer.area;
                            })()}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Clock className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
                          {language === 'hi' ? `तक: ${offer.endDate}` : `Till ${offer.endDate}`}
                        </span>
                      </div>

                      {offer.terms && (
                        <p className="mt-2 text-[10px] text-slate-400 italic line-clamp-2">{offer.terms}</p>
                      )}

                      <div className="mt-auto pt-4 flex items-center gap-2 border-t border-slate-100">
                        <Link
                          to={`/business/${offer.businessId}`}
                          className="flex-1 text-center py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider"
                        >
                          {language === 'hi' ? 'बिजनेस' : 'Business'}
                        </Link>
                        {offer.contactPhone && (
                          <a
                            href={`tel:${offer.contactPhone}`}
                            className="p-2 rounded-xl bg-brand-green text-white"
                            title="Call"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleSave(offer)}
                          className={`p-2 rounded-xl border ${
                            isSaved
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                          title="Save Offer"
                        >
                          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShare(offer)}
                          className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600"
                          title="Share"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportOffer(offer)}
                          className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600"
                          title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await blockUgcTarget({
                              targetType: 'offer',
                              targetId: offer.id,
                              sellerId: offer.ownerId,
                              title: offer.title,
                            });
                            setNotice(
                              language === 'hi'
                                ? 'ऑफर / यूज़र को ब्लॉक कर दिया गया है।'
                                : 'Blocked. This offer is now hidden from your feed.'
                            );
                            window.setTimeout(() => setNotice(''), 3500);
                          }}
                          className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
                          title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Future Savings Club Honest Notice */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-brand-navy uppercase">
                {language === 'hi' ? 'स्मार्ट सेविंग्स क्लब (आगामी सुविधा)' : 'Smart Savings Club (Planned Future Feature)'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {language === 'hi'
                  ? 'अभी कोई ऑनलाइन भुगतान या सेविंग्स कार्ड सेल चालू नहीं है। सभी लोकल ऑफर्स सीधे बिजनेस मालिक द्वारा दिए जाते हैं।'
                  : 'Paid membership cards and digital coupon redemption are not yet active pending payment gateway and legal review. All listed offers are free to browse.'}
              </p>
            </div>
          </div>
          {/* Weekly Quiz Quick Access Card */}
          <div className="bg-gradient-to-r from-brand-navy via-emerald-900 to-emerald-700 rounded-2xl border border-amber-400/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-amber-400 text-brand-navy flex items-center justify-center flex-shrink-0 shadow">
                <Trophy className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white leading-snug">
                  {language === 'hi'
                    ? 'भिलाई-दुर्ग वीकली क्विज़'
                    : 'Bhilai-Durg Weekly Quiz'}
                </h3>
                <p className="text-xs text-emerald-200 font-semibold mt-0.5">
                  {language === 'hi'
                    ? 'सप्ताह के लोकल क्विज़ में भाग लें और विजेता लिस्ट व अपडेट देखें।'
                    : 'Join the weekly local quiz and check live rules, timer & winners.'}
                </p>
              </div>
            </div>
            <Link
              to="/#weekly-quiz"
              className="inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-brand-navy px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap flex-shrink-0 shadow transition-colors"
            >
              {language === 'hi' ? 'क्विज़ देखें' : 'Open Quiz'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <ReportModal
        isOpen={Boolean(reportOffer)}
        onClose={() => setReportOffer(null)}
        targetType="offer"
        targetId={reportOffer?.id || ''}
        sellerId={reportOffer?.ownerId}
        targetTitle={reportOffer?.title || ''}
      />

      <Footer />
    </div>
  );
};

export default Offers;
