import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import QrShareModal from '../components/QrShareModal';
import ReportModal from '../components/ReportModal';
import ShareCopyButtons from '../components/ShareCopyButtons';
import StartChatButton from '../components/StartChatButton';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { Business } from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  getPlanCapabilities,
  isBusinessPubliclyLive,
  sortBusinessesByPlan,
} from '../utils/planFeatures';
import { trackBusinessEvent } from '../utils/leadTracker';
import { getDisplayAddress } from '../utils/locationHelpers';
import {
  ArrowLeft,
  Star,
  Phone,
  MessageCircle,
  ShieldCheck,
  Search,
  MapPin,
  QrCode,
  Flag,
  Ban,
} from 'lucide-react';
import { motion } from 'motion/react';

const CategoryView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { businesses, user } = useBusinesses();
  const { isBlocked } = useBlockedUgc(user?.uid);
  const navigate = useNavigate();
  const [showCategoryQr, setShowCategoryQr] = useState(false);
  const [selectedQrBiz, setSelectedQrBiz] = useState<Business | null>(null);
  const [reportBiz, setReportBiz] = useState<Business | null>(null);
  const [blockNotice, setBlockNotice] = useState('');

  const list = sortBusinessesByPlan(
    businesses.filter(
      (b) =>
        b.category === id &&
        isBusinessPubliclyLive(b) &&
        getPlanCapabilities(b.plan).categoryListing &&
        !isBlocked('business', b.id, b.ownerId)
    )
  );
  const realList = list.filter((b) => !b.isDemo);
  const demoList = list.filter((b) => Boolean(b.isDemo));
  const categoryName = t.categories[id as keyof typeof t.categories] || id || '';
  const publicOrigin = getPublicSiteOrigin();
  const categoryUrl = `${publicOrigin}/category/${id || ''}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden"
    >
      <main className="flex-1 bg-[#f8fafc] py-12 px-4 w-full max-w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-12">
            <div className="flex items-center gap-6">
              <button
                onClick={() => navigate('/')}
                className="h-12 w-12 bg-white shadow-xl border border-slate-100 text-brand-navy rounded-full flex items-center justify-center hover:bg-slate-50 transition-all hover:scale-110 active:scale-95"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-brand-green uppercase tracking-[0.2em] mb-1">
                  {language === 'hi' ? 'कैटेगरी देखें' : 'Browsing Category'}
                </span>
                <h2 className="text-4xl font-black text-brand-navy uppercase tracking-tighter italic">
                  {categoryName}
                </h2>
              </div>
            </div>

            {id && (
              <button
                onClick={() => setShowCategoryQr(true)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 hover:border-brand-green text-brand-navy rounded-2xl shadow-sm font-black text-xs uppercase tracking-widest transition-all hover:scale-105"
              >
                <QrCode className="h-4 w-4 text-brand-green" />
                {language === 'hi' ? 'कैटेगरी QR शेयर करें' : 'Category QR'}
              </button>
            )}
          </div>

          {list.length > 0 ? (
            <div className="space-y-12">
              {realList.length > 0 && (
                <section>
                  <div className="mb-6">
                    <span className="inline-block bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest mb-2">
                      {language === 'hi' ? 'रियल रजिस्टर्ड बिजनेस' : 'Real Business Profiles'}
                    </span>
                    <p className="text-xs text-slate-500 font-bold">
                      {language === 'hi'
                        ? 'एडमिन अप्रूवल के बाद लाइव किए गए वास्तविक बिजनेस प्रोफाइल।'
                        : 'Actual approved businesses registered on Scan Bhilai.'}
                    </p>
                  </div>
                  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {realList.map((bus) => (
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

                            <div className="absolute top-4 right-4 flex items-center gap-1.5">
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
                                className="bg-white/95 hover:bg-white text-brand-navy px-2.5 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 shadow transition-transform hover:scale-105"
                              >
                                <QrCode className="h-3.5 w-3.5 text-brand-green" /> QR
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReportBiz(bus);
                                }}
                                title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                                className="bg-white/95 hover:bg-rose-50 text-rose-600 p-1.5 rounded-xl shadow transition-colors"
                              >
                                <Flag className="h-3.5 w-3.5" />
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
                                className="bg-white/95 hover:bg-rose-50 text-slate-600 hover:text-rose-700 p-1.5 rounded-xl shadow transition-colors"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {(Boolean((bus.offerTitle || '').trim()) ||
                              Boolean((bus.offerBadge || '').trim())) && (
                              <span className="absolute bottom-3 right-3 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest shadow-lg shadow-amber-500/40 animate-pulse">
                                OFFER{bus.offerBadge ? ` • ${bus.offerBadge}` : ''}
                              </span>
                            )}
                          </div>

                          <div className="p-6 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-black text-xl text-brand-navy uppercase tracking-tighter leading-none">
                                {bus.name}
                              </h4>
                              <div className="flex items-center gap-1 bg-brand-gold/10 text-brand-gold px-2 py-1 rounded-lg text-xs font-black">
                                <Star className="h-3 w-3 fill-brand-gold" />{' '}
                                {bus.rating}
                              </div>
                            </div>
                            {getDisplayAddress(bus) && (
                              <p className="text-[11px] font-bold text-slate-600 flex items-start gap-1.5 mb-2 break-words whitespace-normal leading-snug">
                                <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                                <span className="min-w-0 break-words">{getDisplayAddress(bus)}</span>
                              </p>
                            )}
                            <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-6">
                              {language === 'hi'
                                ? bus.descriptionHi || bus.description
                                : bus.description}
                            </p>

                            <div className="mt-auto flex items-center gap-3 pt-6 border-t border-slate-50">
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
                                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-brand-green/90 shadow-lg shadow-emerald-900/10 disabled:opacity-60"
                                />
                              ) : (
                                <>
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
                                    <MessageCircle className="h-3.5 w-3.5" /> {t.whatsapp}
                                  </a>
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
                </section>
              )}

              {demoList.length > 0 && (
                <section>
                  <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
                    <span className="inline-block bg-amber-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest mb-1.5">
                      {language === 'hi' ? 'DEMO – सैंपल प्रोफाइल' : 'DEMO – SAMPLE PROFILE'}
                    </span>
                    <p className="text-xs text-amber-900 font-bold">
                      {language === 'hi'
                        ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                        : 'This is a sample profile, not a real registered business.'}
                    </p>
                  </div>
                  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {demoList.map((bus) => (
                      <div
                        key={bus.id}
                        onClick={() => navigate(`/business/${bus.id}`)}
                        className="group cursor-pointer"
                      >
                        <motion.div
                          layout
                          className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-amber-200 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 relative flex flex-col h-full"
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
                              <div className="bg-amber-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg uppercase tracking-wider">
                                {language === 'hi' ? 'DEMO – सैंपल प्रोफाइल' : 'DEMO – SAMPLE PROFILE'}
                              </div>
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

                            {(Boolean((bus.offerTitle || '').trim()) ||
                              Boolean((bus.offerBadge || '').trim())) && (
                              <span className="absolute bottom-3 right-3 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest shadow-lg shadow-amber-500/40 animate-pulse">
                                OFFER{bus.offerBadge ? ` • ${bus.offerBadge}` : ''}
                              </span>
                            )}
                          </div>

                          <div className="p-6 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-black text-xl text-brand-navy uppercase tracking-tighter leading-none">
                                {bus.name}
                              </h4>
                              <div className="flex items-center gap-1 bg-brand-gold/10 text-brand-gold px-2 py-1 rounded-lg text-xs font-black">
                                <Star className="h-3 w-3 fill-brand-gold" />{' '}
                                {bus.rating}
                              </div>
                            </div>
                            {getDisplayAddress(bus) && (
                              <p className="text-[11px] font-bold text-slate-600 flex items-start gap-1.5 mb-2 break-words whitespace-normal leading-snug">
                                <MapPin className="h-3.5 w-3.5 text-brand-green flex-shrink-0 mt-0.5" />
                                <span className="min-w-0 break-words">{getDisplayAddress(bus)}</span>
                              </p>
                            )}
                            <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-3">
                              {language === 'hi'
                                ? bus.descriptionHi || bus.description
                                : bus.description}
                            </p>
                            <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-4">
                              {language === 'hi'
                                ? 'यह एक सैंपल प्रोफाइल है, असली रजिस्टर्ड बिजनेस नहीं।'
                                : 'This is a sample profile, not a real registered business.'}
                            </p>

                            <div className="mt-auto flex items-center gap-3 pt-6 border-t border-slate-50">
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
                                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-brand-green/90 shadow-lg shadow-emerald-900/10 disabled:opacity-60"
                                />
                              ) : (
                                <>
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
                                    <MessageCircle className="h-3.5 w-3.5" /> {t.whatsapp}
                                  </a>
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
                </section>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-200 max-w-xl mx-auto">
              <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8" />
              </div>
              <p className="text-slate-600 font-bold">{t.noBusinesses}</p>
              <p className="text-xs text-slate-400 font-bold mt-2">
                {language === 'hi'
                  ? 'कैटेगरी लिस्टिंग केवल Premium और VIP प्लान में शामिल है।'
                  : 'Category page listing is included exclusively in Premium & VIP plans.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/pricing"
                  className="px-5 py-2.5 bg-brand-navy text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-brand-navy/90 transition-colors"
                >
                  {language === 'hi' ? 'प्लान देखें' : 'View Plans'}
                </Link>
                <Link
                  to={`/directory?category=${id || 'all'}`}
                  className="px-5 py-2.5 bg-slate-100 text-brand-navy rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-colors"
                >
                  {language === 'hi' ? 'सभी बिजनेस देखें' : 'Browse Directory'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <QrShareModal
        isOpen={showCategoryQr && Boolean(id)}
        onClose={() => setShowCategoryQr(false)}
        title={categoryName}
        badgeLabel={
          language === 'hi' ? 'यूनिक कैटेगरी QR' : 'Unique Category QR'
        }
        subtitle={
          language === 'hi'
            ? 'यह QR कोड स्कैन करने पर सीधे यही कैटेगरी खुलेगी — अपने ग्राहकों के साथ आसानी से शेयर करें।'
            : 'Scanning this QR opens only this category directly — easy to print or share.'
        }
        url={categoryUrl}
        fileName={`category-${id || 'list'}-QR.png`}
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

export default CategoryView;
