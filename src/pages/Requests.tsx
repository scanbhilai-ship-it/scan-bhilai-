import React, { useEffect, useState } from 'react';
import {
  MessageSquarePlus,
  ShieldCheck,
  MapPin,
  Clock,
  CheckCircle2,
  LogIn,
  Send,
  X,
  Flag,
  Ban,
} from 'lucide-react';
import Footer from '../components/Footer';
import ReportModal from '../components/ReportModal';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  createServiceRequest,
  fetchOpenServiceRequests,
  submitServiceQuote,
} from '../utils/platformApi';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { trackServiceRequestCreated } from '../utils/siteAnalytics';
import { CITIES, ServiceRequest } from '../types';

const Requests: React.FC = () => {
  const { language, t } = useLanguage();
  const { user, myBusinesses, signInWithGoogle } = useBusinesses();
  const { isBlocked } = useBlockedUgc(user?.uid);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [reportReq, setReportReq] = useState<ServiceRequest | null>(null);

  const [form, setForm] = useState({
    displayName: '',
    phone: '',
    email: '',
    city: 'Bhilai',
    area: '',
    category: 'repair',
    serviceTitle: '',
    budget: '',
    description: '',
    preferredContact: 'whatsapp' as 'call' | 'whatsapp' | 'platform',
    preferredTime: '',
    shareContactWithMatches: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Merchant quote modal
  const [quoteTarget, setQuoteTarget] = useState<ServiceRequest | null>(null);
  const [quoteForm, setQuoteForm] = useState({ priceNote: '', message: '', contactPhone: '' });
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteDone, setQuoteDone] = useState('');

  const loadRequests = () => {
    setLoading(true);
    fetchOpenServiceRequests(60)
      .then(setRequests)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setErrMsg('');
    setMsg('');
    try {
      await createServiceRequest({
        ...form,
        displayName: form.displayName || user.displayName || 'Customer',
      });
      trackServiceRequestCreated();
      setMsg(
        language === 'hi'
          ? 'आपकी रिक्वेस्ट सुरक्षित रूप से सबमिट हो गई है! आपका मोबाइल नंबर पब्लिक में नहीं दिखाया जाएगा।'
          : 'Request posted! Your mobile number is stored privately and never shown publicly.'
      );
      setForm({
        displayName: '',
        phone: '',
        email: '',
        city: 'Bhilai',
        area: '',
        category: 'repair',
        serviceTitle: '',
        budget: '',
        description: '',
        preferredContact: 'whatsapp',
        preferredTime: '',
        shareContactWithMatches: false,
      });
      setShowForm(false);
      loadRequests();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget || myBusinesses.length === 0) return;
    setQuoteBusy(true);
    setQuoteDone('');
    try {
      const activeBiz = myBusinesses[0];
      await submitServiceQuote({
        requestId: quoteTarget.id,
        businessId: activeBiz.id,
        businessName: activeBiz.name,
        priceNote: quoteForm.priceNote,
        message: quoteForm.message,
        contactPhone: quoteForm.contactPhone || activeBiz.phone,
      });
      setQuoteDone(
        language === 'hi'
          ? 'आपका कोटेशन कस्टमर को भेज दिया गया है!'
          : 'Your quotation has been sent to the customer!'
      );
      setQuoteForm({ priceNote: '', message: '', contactPhone: '' });
    } catch (err) {
      setQuoteDone(err instanceof Error ? err.message : 'Failed to send quote.');
    } finally {
      setQuoteBusy(false);
    }
  };

  const catKeys = Object.keys(t.categories).filter((k) => k !== 'more');
  const visible = requests.filter(
    (r) => !isBlocked('request', r.id, r.ownerId) && (filterCat === 'all' || r.category === filterCat)
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-10 pb-14 px-4">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-3">
                <MessageSquarePlus className="h-3.5 w-3.5" />
                {language === 'hi' ? 'कस्टमर सर्विस मार्केटप्लेस' : 'Customer Request Marketplace'}
              </span>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
                {language === 'hi' ? 'क्या आपको कोई सर्विस चाहिए?' : 'Need a Service?'}
              </h1>
              <p className="text-sm text-white/75 mt-2 max-w-2xl">
                {language === 'hi'
                  ? 'अपनी आवश्यकता पोस्ट करें — आपका फ़ोन नंबर पूरी तरह प्राइवेट रहता है और लोकल रजिस्टर्ड बिजनेस आपको कोटेशन भेज सकते हैं।'
                  : 'Post what you need. Your mobile number stays private while registered local businesses send you quotations.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="px-5 py-3 rounded-xl bg-brand-green text-white text-xs font-black uppercase tracking-wider hover:bg-emerald-600 shadow-lg w-fit"
            >
              {showForm
                ? language === 'hi'
                  ? 'फॉर्म बंद करें'
                  : 'Close Form'
                : language === 'hi'
                  ? 'रिक्वेस्ट पोस्ट करें'
                  : 'Post a Request'}
            </button>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          {msg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          {showForm && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6">
              {!user ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm font-semibold text-slate-600">
                    {language === 'hi'
                      ? 'प्राइवेट रिक्वेस्ट पोस्ट करने और कोटेशन देखने के लिए Google से साइन इन करें।'
                      : 'Sign in with Google to post your request securely and view merchant quotations.'}
                  </p>
                  <button
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase"
                  >
                    <LogIn className="h-4 w-4" />
                    {language === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3.5 py-2 text-xs font-bold">
                    <ShieldCheck className="h-4 w-4 flex-shrink-0" />
                    {language === 'hi'
                      ? 'सुरक्षा गारंटी: आपका फ़ोन नंबर पब्लिक लिस्ट में कभी नहीं दिखाया जाएगा।'
                      : 'Privacy First: Your phone number is stored in a private record and hidden from public view.'}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      required
                      placeholder={language === 'hi' ? 'आपका नाम *' : 'Your Name *'}
                      value={form.displayName}
                      onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      type="tel"
                      placeholder={language === 'hi' ? 'मोबाइल नंबर (प्राइवेट) *' : 'Mobile Number (Private) *'}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <select
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      placeholder={language === 'hi' ? 'एरिया / सेक्टर (जैसे नेहरू नगर)' : 'Area / Sector (e.g. Nehru Nagar)'}
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      {catKeys.map((k) => (
                        <option key={k} value={k}>
                          {t.categories[k as keyof typeof t.categories]}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder={language === 'hi' ? 'बजट (वैकल्पिक)' : 'Budget (optional)'}
                      value={form.budget}
                      onChange={(e) => setForm({ ...form, budget: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <input
                    required
                    placeholder={language === 'hi' ? 'क्या काम / सर्विस चाहिए? (संक्षेप में) *' : 'Service Required (Short Title) *'}
                    value={form.serviceTitle}
                    onChange={(e) => setForm({ ...form, serviceTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder={language === 'hi' ? 'पूरा विवरण लिखें...' : 'Describe your requirement in detail...'}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={form.preferredContact}
                      onChange={(e) =>
                        setForm({ ...form, preferredContact: e.target.value as 'call' | 'whatsapp' | 'platform' })
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                    >
                      <option value="whatsapp">{language === 'hi' ? 'संपर्क: WhatsApp' : 'Preferred: WhatsApp'}</option>
                      <option value="call">{language === 'hi' ? 'संपर्क: कॉल' : 'Preferred: Call'}</option>
                      <option value="platform">{language === 'hi' ? 'संपर्क: प्लेटफॉर्म कोटेशन' : 'Preferred: Platform Quote Only'}</option>
                    </select>
                    <input
                      placeholder={language === 'hi' ? 'सही समय (जैसे शाम 5-8 बजे)' : 'Preferred Time (e.g. 5 PM - 8 PM)'}
                      value={form.preferredTime}
                      onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.shareContactWithMatches}
                      onChange={(e) => setForm({ ...form, shareContactWithMatches: e.target.checked })}
                      className="mt-0.5"
                    />
                    <span>
                      {language === 'hi'
                        ? 'एडमिन को जरूरत पड़ने पर केवल वेरिफाइड संबंधित बिजनेस के साथ मेरा संपर्क साझा करने की अनुमति दें।'
                        : 'Allow Admin to share my contact manually with matched verified businesses.'}
                    </span>
                  </label>
                  {errMsg && <p className="text-xs font-bold text-rose-600">{errMsg}</p>}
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
                        ? 'रिक्वेस्ट भेजें'
                        : 'Submit Request'}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl p-3 border border-slate-200 flex gap-2 overflow-x-auto">
            <button
              onClick={() => setFilterCat('all')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase whitespace-nowrap ${
                filterCat === 'all' ? 'bg-brand-green text-white' : 'bg-slate-50 text-slate-600'
              }`}
            >
              {t.all}
            </button>
            {catKeys.map((k) => (
              <button
                key={k}
                onClick={() => setFilterCat(k)}
                className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase whitespace-nowrap ${
                  filterCat === k ? 'bg-brand-green text-white' : 'bg-slate-50 text-slate-600'
                }`}
              >
                {t.categories[k as keyof typeof t.categories]}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12 text-sm font-bold text-slate-400">
              {language === 'hi' ? 'लोड हो रहा है...' : 'Loading open requests...'}
            </div>
          ) : visible.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <MessageSquarePlus className="h-9 w-9 text-slate-300 mx-auto" />
              <p className="font-black text-brand-navy text-sm">
                {language === 'hi' ? 'अभी कोई ओपन सर्विस रिक्वेस्ट नहीं है।' : 'No open service requests right now.'}
              </p>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'ऊपर "रिक्वेस्ट पोस्ट करें" बटन दबाकर अपनी जरूरत लिखें।'
                  : 'Use "Post a Request" above to get quotes from local businesses.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((req) => (
                <div key={req.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">
                      {t.categories[req.category as keyof typeof t.categories] || req.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReportReq(req)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await blockUgcTarget({
                            targetType: 'request',
                            targetId: req.id,
                            sellerId: req.ownerId,
                            title: req.serviceTitle,
                          });
                          setMsg(
                            language === 'hi'
                              ? 'रिक्वेस्ट / यूज़र को ब्लॉक कर दिया गया है।'
                              : 'Blocked. This listing is now hidden from your feed.'
                          );
                          window.setTimeout(() => setMsg(''), 3500);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-black text-brand-navy text-base leading-snug">{req.serviceTitle}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">{req.description}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-green" /> {req.area ? `${req.area}, ` : ''}{req.city}
                    </span>
                    {req.budget && <span className="font-bold text-brand-navy">Budget: {req.budget}</span>}
                    {req.preferredTime && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {req.preferredTime}
                      </span>
                    )}
                  </div>
                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400">
                      {language === 'hi' ? 'फ़ोन प्राइवेट' : 'Contact Private'}
                    </span>
                    {myBusinesses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteTarget(req);
                          setQuoteDone('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                      >
                        <Send className="h-3 w-3 text-emerald-400" />
                        {language === 'hi' ? 'कोटेशन भेजें' : 'Send Quote'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {quoteTarget && (
        <div className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setQuoteTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-black text-brand-navy uppercase text-base mb-1">
              {language === 'hi' ? 'कोटेशन भेजें' : 'Send Quotation'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{quoteTarget.serviceTitle}</p>
            <form onSubmit={handleQuote} className="space-y-3">
              <input
                required
                placeholder={language === 'hi' ? 'अनुमानित कीमत (जैसे ₹500 - ₹800)' : 'Price Estimate (e.g. ₹500 - ₹800)'}
                value={quoteForm.priceNote}
                onChange={(e) => setQuoteForm({ ...quoteForm, priceNote: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <input
                placeholder={language === 'hi' ? 'आपका संपर्क नंबर' : 'Your Contact Phone'}
                value={quoteForm.contactPhone}
                onChange={(e) => setQuoteForm({ ...quoteForm, contactPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder={language === 'hi' ? 'अपनी सेवा का विवरण लिखें...' : 'Message to customer...'}
                value={quoteForm.message}
                onChange={(e) => setQuoteForm({ ...quoteForm, message: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {quoteDone && <p className="text-xs font-bold text-emerald-700">{quoteDone}</p>}
              <button
                type="submit"
                disabled={quoteBusy}
                className="w-full py-3 rounded-xl bg-brand-green text-white text-xs font-black uppercase tracking-widest disabled:opacity-60"
              >
                {quoteBusy
                  ? language === 'hi'
                    ? 'भेजा जा रहा है...'
                    : 'Sending...'
                  : language === 'hi'
                    ? 'कोटेशन सबमिट करें'
                    : 'Submit Quote'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportReq)}
        onClose={() => setReportReq(null)}
        targetType="request"
        targetId={reportReq?.id || ''}
        sellerId={reportReq?.ownerId}
        targetTitle={reportReq?.serviceTitle || ''}
      />

      <Footer />
    </div>
  );
};

export default Requests;
