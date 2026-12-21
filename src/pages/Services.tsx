import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Palette,
  Globe,
  Share2,
  CreditCard,
  CheckCircle2,
  X,
  LogIn,
  Code2,
} from 'lucide-react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  createServiceOrder,
  fetchDigitalServices,
  fetchMyServiceOrders,
} from '../utils/platformApi';
import { DEFAULT_DIGITAL_SERVICES, DigitalService, ServiceOrder } from '../types';

function serviceIcon(cat: string) {
  if (cat === 'social') return <Share2 className="h-5 w-5" />;
  if (cat === 'website') return <Globe className="h-5 w-5" />;
  if (cat === 'design') return <CreditCard className="h-5 w-5" />;
  return <Palette className="h-5 w-5" />;
}

const Services: React.FC = () => {
  const { language } = useLanguage();
  const { user, signInWithGoogle } = useBusinesses();
  const [services, setServices] = useState<DigitalService[]>(DEFAULT_DIGITAL_SERVICES);
  const [myOrders, setMyOrders] = useState<ServiceOrder[]>([]);
  const [selected, setSelected] = useState<DigitalService | null>(null);
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    businessName: '',
    requirements: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void fetchDigitalServices().then((list) => setServices(list.filter((s) => s.isActive)));
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setMyOrders([]);
      return;
    }
    void fetchMyServiceOrders(user.uid)
      .then(setMyOrders)
      .catch(() => {});
  }, [user?.uid, successId]);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !user) return;
    setSubmitting(true);
    setError('');
    try {
      const id = await createServiceOrder({
        serviceId: selected.id,
        serviceTitle: selected.title,
        quotedPrice: selected.price,
        customerName: form.customerName || user.displayName || 'Customer',
        phone: form.phone,
        businessName: form.businessName,
        requirements: form.requirements,
      });
      setSuccessId(id);
      setForm({ customerName: '', phone: '', businessName: '', requirements: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-10 pb-14 px-4">
          <div className="max-w-7xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-3">
              <Code2 className="h-3.5 w-3.5" />
              {language === 'hi' ? 'डिजिटल सर्विसेज मार्केटप्लेस' : 'Digital Services Marketplace'}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase">
              {language === 'hi' ? 'डिजिटल सर्विसेज (वन-टाइम)' : 'One-Time Digital Services'}
            </h1>
            <p className="text-sm text-white/75 mt-2 max-w-2xl">
              {language === 'hi'
                ? 'ये सर्विसेज आपके वार्षिक Smart QR सब्सक्रिप्शन प्लान से अलग हैं। सोशल मीडिया सेटअप, डिजिटल कार्ड, बैनर डिज़ाइन या अपनी अलग वेबसाइट बनवाएं।'
                : 'These digital services are separate from annual Smart QR directory plans. Order social media setup, digital business cards, advanced profile design, or custom websites.'}
            </p>
            <div className="mt-4">
              <Link
                to="/pricing"
                className="text-xs font-bold text-emerald-300 hover:underline"
              >
                {language === 'hi' ? '← QR सब्सक्रिप्शन प्लान देखना चाहते हैं?' : '← Looking for Smart QR Subscription Plans?'}
              </Link>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-10">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col hover:shadow-md transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-brand-green flex items-center justify-center mb-4">
                  {serviceIcon(srv.category)}
                </div>
                <h3 className="font-black text-brand-navy text-lg leading-snug">
                  {language === 'hi' ? srv.titleHi || srv.title : srv.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 flex-1">
                  {language === 'hi' ? srv.descriptionHi || srv.description : srv.description}
                </p>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400">
                      {language === 'hi' ? 'शुल्क' : 'Price'}
                    </p>
                    <p className="text-lg font-black text-brand-navy">
                      {language === 'hi' ? srv.priceLabelHi || srv.priceLabel : srv.priceLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(srv);
                      setSuccessId('');
                      setError('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider hover:bg-brand-navy/90"
                  >
                    {language === 'hi' ? 'ऑर्डर करें' : 'Request Service'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {user && myOrders.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-base font-black text-brand-navy uppercase mb-4">
                {language === 'hi' ? 'मेरे सर्विस ऑर्डर' : 'My Service Requests'}
              </h2>
              <div className="space-y-3">
                {myOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-black text-sm text-brand-navy">{ord.serviceTitle}</p>
                      <p className="text-xs text-slate-500">
                        {ord.businessName} • ID: {ord.id}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-black uppercase text-slate-700">
                        {ord.status}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-black uppercase text-amber-800">
                        {language === 'hi' ? 'पेमेंट' : 'Payment'}: {ord.paymentStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {selected && (
        <div className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-black text-brand-navy uppercase">
              {language === 'hi' ? selected.titleHi || selected.title : selected.title}
            </h3>
            <p className="text-xs font-bold text-brand-green mt-0.5 mb-4">
              {language === 'hi' ? selected.priceLabelHi : selected.priceLabel}
            </p>

            {successId ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-brand-navy">
                  {language === 'hi'
                    ? 'आपका ऑर्डर दर्ज हो गया है! हमारी टीम जल्द संपर्क करेगी।'
                    : 'Order submitted! Our team will contact you to confirm scope and payment.'}
                </p>
                <p className="text-xs font-mono text-slate-500">Order ID: {successId}</p>
                <button
                  onClick={() => setSelected(null)}
                  className="px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase"
                >
                  {language === 'hi' ? 'बंद करें' : 'Done'}
                </button>
              </div>
            ) : !user ? (
              <div className="py-5 text-center space-y-4">
                <p className="text-xs text-slate-600">
                  {language === 'hi'
                    ? 'ऑर्डर सबमिट करने और स्टेटस ट्रैक करने के लिए Google से लॉगिन करें।'
                    : 'Please sign in with Google to submit and track your service order.'}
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
              <form onSubmit={handleOrder} className="space-y-3">
                <input
                  required
                  type="text"
                  placeholder={language === 'hi' ? 'आपका नाम' : 'Your Name'}
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  required
                  type="tel"
                  placeholder={language === 'hi' ? 'मोबाइल / WhatsApp नंबर' : 'Phone / WhatsApp'}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder={language === 'hi' ? 'दुकान / बिजनेस का नाम' : 'Business Name'}
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder={language === 'hi' ? 'आपको क्या चाहिए? संक्षिप्त में लिखें...' : 'Briefly describe your requirements...'}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <p className="text-[11px] text-slate-500">
                  {language === 'hi'
                    ? 'पेमेंट अभी मैनुअल वेरिफिकेशन (UPI / संपर्क के बाद) के माध्यम से होता है।'
                    : 'Payment is confirmed manually after requirement review (no auto-charge).'}
                </p>
                {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-brand-green text-white py-3 text-xs font-black uppercase tracking-widest disabled:opacity-60"
                >
                  {submitting
                    ? language === 'hi'
                      ? 'सबमिट हो रहा है...'
                      : 'Submitting...'
                    : language === 'hi'
                      ? 'ऑर्डर सबमिट करें'
                      : 'Submit Order'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default Services;
