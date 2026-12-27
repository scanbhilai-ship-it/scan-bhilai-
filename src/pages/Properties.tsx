import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Plus, LogIn, CheckCircle2, Flag, Ban } from 'lucide-react';
import Footer from '../components/Footer';
import ReportModal from '../components/ReportModal';
import StartChatButton from '../components/StartChatButton';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { createPropertyListing, fetchPublicProperties } from '../utils/platformApi';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { CITIES, PropertyListing } from '../types';

const Properties: React.FC = () => {
  const { language } = useLanguage();
  const { user, isAdmin, signInWithGoogle } = useBusinesses();
  const { isBlocked } = useBlockedUgc(user?.uid);
  const [items, setItems] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [reportProp, setReportProp] = useState<PropertyListing | null>(null);
  const [filterType, setFilterType] = useState('all');
  const [filterListing, setFilterListing] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    propertyType: 'flat' as PropertyListing['propertyType'],
    listingType: 'sale' as PropertyListing['listingType'],
    posterRole: 'owner' as PropertyListing['posterRole'],
    city: 'Bhilai',
    area: '',
    price: '',
    title: '',
    description: '',
    photosText: '',
    contactPreference: '',
  });

  const loadProperties = () => {
    setLoading(true);
    fetchPublicProperties(80)
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProperties();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setNotice('');
    try {
      const photos = form.photosText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await createPropertyListing({
        propertyType: form.propertyType,
        listingType: form.listingType,
        posterRole: form.posterRole,
        city: form.city,
        area: form.area,
        price: Number(form.price) || 0,
        title: form.title,
        description: form.description,
        photos,
        contactPreference: form.contactPreference,
        asAdmin: isAdmin,
      });
      setNotice(
        isAdmin
          ? language === 'hi'
            ? 'प्रॉपर्टी लिस्टिंग लाइव हो गई है!'
            : 'Property listing published live!'
          : language === 'hi'
            ? 'प्रॉपर्टी सबमिट हो गई है — एडमिन अप्रूवल के बाद लाइव दिखेगी।'
            : 'Property submitted! It will appear publicly after Admin approval.'
      );
      setShowForm(false);
      setForm({
        propertyType: 'flat',
        listingType: 'sale',
        posterRole: 'owner',
        city: 'Bhilai',
        area: '',
        price: '',
        title: '',
        description: '',
        photosText: '',
        contactPreference: '',
      });
      loadProperties();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to submit property.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = items.filter((p) => {
    if (isBlocked('property', p.id, p.ownerId)) return false;
    const okT = filterType === 'all' || p.propertyType === filterType;
    const okL = filterListing === 'all' || p.listingType === filterListing;
    const okC = filterCity === 'all' || p.city.toLowerCase() === filterCity.toLowerCase();
    return okT && okL && okC;
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-10 pb-14 px-4">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-3">
                <Building2 className="h-3.5 w-3.5" />
                {language === 'hi' ? 'प्रॉपर्टी फाइंडर' : 'Property Finder'}
              </span>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
                {language === 'hi' ? 'भिलाई-दुर्ग प्रॉपर्टी लिस्टिंग्स' : 'Buy, Sell & Rent Properties'}
              </h1>
              <p className="text-sm text-white/75 mt-2 max-w-2xl">
                {language === 'hi'
                  ? 'फ्लैट, मकान, प्लॉट, दुकान और ऑफिस — ओनर और एजेंट स्पष्ट पहचान के साथ।'
                  : 'Flats, houses, plots, shops and offices with clear Owner vs Agent badges and Admin moderation.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-brand-green text-white text-xs font-black uppercase tracking-wider w-fit"
            >
              <Plus className="h-4 w-4" />
              {language === 'hi' ? 'प्रॉपर्टी जोड़ें' : 'Submit Property'}
            </button>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {showForm && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6">
              {!user ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm text-slate-600">
                    {language === 'hi' ? 'प्रॉपर्टी जोड़ने के लिए लॉगिन करें।' : 'Please sign in with Google to submit a property.'}
                  </p>
                  <button
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase"
                  >
                    <LogIn className="h-4 w-4" /> Sign in with Google
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <h2 className="font-black text-brand-navy uppercase text-base mb-2">
                    {language === 'hi' ? 'प्रॉपर्टी विवरण दर्ज करें' : 'Submit Property Details'}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <select
                      value={form.propertyType}
                      onChange={(e) => setForm({ ...form, propertyType: e.target.value as PropertyListing['propertyType'] })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      <option value="flat">Flat / Apartment</option>
                      <option value="house">House / Villa</option>
                      <option value="plot">Plot / Land</option>
                      <option value="shop">Shop / Commercial</option>
                      <option value="office">Office Space</option>
                      <option value="other">Other</option>
                    </select>
                    <select
                      value={form.listingType}
                      onChange={(e) => setForm({ ...form, listingType: e.target.value as PropertyListing['listingType'] })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      <option value="sale">{language === 'hi' ? 'बिक्री (Sale)' : 'For Sale'}</option>
                      <option value="rent">{language === 'hi' ? 'किराया (Rent)' : 'For Rent'}</option>
                    </select>
                    <select
                      value={form.posterRole}
                      onChange={(e) => setForm({ ...form, posterRole: e.target.value as PropertyListing['posterRole'] })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      <option value="owner">{language === 'hi' ? 'मालिक (Owner)' : 'Owner'}</option>
                      <option value="agent">{language === 'hi' ? 'एजेंट / ब्रोकर (Agent)' : 'Agent / Broker'}</option>
                    </select>
                    <select
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      required
                      placeholder={language === 'hi' ? 'टाइटल (जैसे 2BHK Flat Smriti Nagar) *' : 'Listing Title *'}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm sm:col-span-2"
                    />
                    <input
                      required
                      type="number"
                      min="0"
                      placeholder={language === 'hi' ? 'कीमत / किराया (₹) *' : 'Price / Rent (₹) *'}
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder={language === 'hi' ? 'एरिया / लोकेशन *' : 'Area / Locality *'}
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder={
                        language === 'hi'
                          ? 'संपर्क तरीका (जैसे: सिर्फ चैट / सुबह 10 से शाम 6) *'
                          : 'Contact Preference (e.g. Chat Only or timing) *'
                      }
                      value={form.contactPreference}
                      onChange={(e) => setForm({ ...form, contactPreference: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder={language === 'hi' ? 'साइज़, सुविधाएं और विवरण...' : 'Area size, amenities and details...'}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={2}
                    placeholder={language === 'hi' ? 'फोटो URL (हर लाइन में एक, वैकल्पिक)' : 'Photo URLs (one per line, optional)'}
                    value={form.photosText}
                    onChange={(e) => setForm({ ...form, photosText: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-widest disabled:opacity-60"
                  >
                    {submitting
                      ? language === 'hi'
                        ? 'सबमिट हो रहा है...'
                        : 'Submitting...'
                      : language === 'hi'
                        ? 'रिव्यू के लिए भेजें'
                        : 'Submit for Review'}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm grid gap-3 sm:grid-cols-3">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold bg-slate-50"
            >
              <option value="all">{language === 'hi' ? 'सभी प्रॉपर्टी टाइप' : 'All Property Types'}</option>
              <option value="flat">Flat</option>
              <option value="house">House</option>
              <option value="plot">Plot</option>
              <option value="shop">Shop</option>
              <option value="office">Office</option>
            </select>
            <select
              value={filterListing}
              onChange={(e) => setFilterListing(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold bg-slate-50"
            >
              <option value="all">{language === 'hi' ? 'बिक्री और किराया दोनों' : 'Sale & Rent'}</option>
              <option value="sale">{language === 'hi' ? 'केवल बिक्री' : 'For Sale'}</option>
              <option value="rent">{language === 'hi' ? 'केवल किराया' : 'For Rent'}</option>
            </select>
            <select
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold bg-slate-50"
            >
              <option value="all">{language === 'hi' ? 'सभी शहर' : 'All Cities'}</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="text-center py-12 text-sm font-bold text-slate-400">
              {language === 'hi' ? 'लोड हो रहा है...' : 'Loading properties...'}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <Building2 className="h-9 w-9 text-slate-300 mx-auto" />
              <p className="font-black text-brand-navy text-sm">
                {language === 'hi' ? 'अभी कोई अप्रूव्ड प्रॉपर्टी लाइव नहीं है।' : 'No approved properties listed right now.'}
              </p>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'प्रॉपर्टी मालिक या एजेंट ऊपर दिए गए बटन से अपनी लिस्टिंग भेज सकते हैं।'
                  : 'Owners and agents can submit listings above for moderation.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((prop) => (
                <div key={prop.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                  {prop.photos[0] ? (
                    <div className="w-full aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
                      <img
                        src={prop.photos[0]}
                        alt={prop.title}
                        className="w-full h-full object-contain block"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="h-28 bg-slate-100 flex items-center justify-center text-slate-400">
                      <Building2 className="h-10 w-10" />
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-brand-navy text-white text-[10px] font-black uppercase">
                          {prop.listingType}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            prop.posterRole === 'owner'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {prop.posterRole}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setReportProp(prop)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await blockUgcTarget({
                              targetType: 'property',
                              targetId: prop.id,
                              sellerId: prop.ownerId,
                              title: prop.title,
                            });
                            setNotice(
                              language === 'hi'
                                ? 'प्रॉपर्टी / यूज़र को ब्लॉक कर दिया गया है।'
                                : 'Blocked. This listing is now hidden from your feed.'
                            );
                            window.setTimeout(() => setNotice(''), 3500);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                          title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-black text-brand-navy text-base">{prop.title}</h3>
                    <p className="text-lg font-black text-brand-green mt-1">
                      ₹{prop.price.toLocaleString('en-IN')}
                      {prop.listingType === 'rent' ? ' / mo' : ''}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-green" /> {prop.area}, {prop.city}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-3">{prop.description}</p>
                    <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase text-slate-400">
                          {language === 'hi' ? 'संपर्क' : 'Contact'}
                        </p>
                        <p className="text-xs font-bold text-brand-navy mt-0.5 truncate">
                          {prop.contactPreference}
                        </p>
                      </div>
                      <StartChatButton
                        listingType="property"
                        listingId={prop.id}
                        listingTitle={prop.title}
                        listingImage={prop.photos[0] || ''}
                        sellerId={prop.ownerId}
                        sellerName={prop.posterRole === 'owner' ? 'Property Owner' : 'Property Agent'}
                        label={language === 'hi' ? 'चैट करें' : 'Chat'}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-green hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex-shrink-0 shadow-sm disabled:opacity-60"
                        onError={(msg) => {
                          setNotice(msg);
                          window.setTimeout(() => setNotice(''), 4000);
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <ReportModal
        isOpen={Boolean(reportProp)}
        onClose={() => setReportProp(null)}
        targetType="property"
        targetId={reportProp?.id || ''}
        sellerId={reportProp?.ownerId}
        targetTitle={reportProp?.title || ''}
      />

      <Footer />
    </div>
  );
};

export default Properties;
