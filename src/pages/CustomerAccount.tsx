import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Bookmark,
  MessageSquarePlus,
  ShoppingBag,
  Handshake,
  LogIn,
  LogOut,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  closeServiceRequest,
  fetchMyOpportunities,
  fetchMyServiceOrders,
  fetchMyServiceRequests,
  fetchQuotesForRequest,
  fetchSavedItems,
  toggleSavedItem,
} from '../utils/platformApi';
import {
  BusinessOpportunity,
  SavedItem,
  ServiceOrder,
  ServiceQuote,
  ServiceRequest,
} from '../types';

type Tab = 'saved' | 'requests' | 'orders' | 'opportunities' | 'settings';

const CustomerAccount: React.FC = () => {
  const { language } = useLanguage();
  const { user, signInWithGoogle, logout } = useBusinesses();
  const [tab, setTab] = useState<Tab>('saved');
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [quotesMap, setQuotesMap] = useState<Record<string, ServiceQuote[]>>({});
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [opps, setOpps] = useState<BusinessOpportunity[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    void fetchSavedItems(user.uid)
      .then(setSaved)
      .catch(() => {});
    void fetchMyServiceRequests(user.uid)
      .then(async (list) => {
        setRequests(list);
        for (const r of list) {
          const qs = await fetchQuotesForRequest(r.id);
          setQuotesMap((prev) => ({ ...prev, [r.id]: qs }));
        }
      })
      .catch(() => {});
    void fetchMyServiceOrders(user.uid)
      .then(setOrders)
      .catch(() => {});
    void fetchMyOpportunities(user.uid)
      .then(setOpps)
      .catch(() => {});
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 max-w-md w-full text-center space-y-4">
            <User className="h-12 w-12 text-brand-green mx-auto" />
            <h1 className="text-2xl font-black text-brand-navy uppercase">
              {language === 'hi' ? 'मेरा अकाउंट' : 'Customer Account'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {language === 'hi'
                ? 'सेव किए गए बिजनेस, पसंदीदा ऑफर्स, अपनी सर्विस रिक्वेस्ट और डिजिटल सर्विस ऑर्डर देखने के लिए फ्री लॉगिन करें।'
                : 'Sign in free with Google to access saved businesses, favorite offers, your service requests, merchant quotations and orders.'}
            </p>
            <button
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 bg-brand-navy text-white py-3 rounded-xl text-xs font-black uppercase tracking-widest"
            >
              <LogIn className="h-4 w-4" />
              {language === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-8 pb-12 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                {language === 'hi' ? 'कस्टमर डैशबोर्ड' : 'My Account'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-black mt-1">
                {user.displayName || user.email}
              </h1>
              <p className="text-xs text-white/70">{user.email}</p>
            </div>
            <button
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-black uppercase"
            >
              <LogOut className="h-4 w-4" /> {language === 'hi' ? 'लॉगआउट' : 'Logout'}
            </button>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-6">
          <div className="bg-white rounded-2xl p-2 shadow-md border border-slate-200 flex gap-1.5 overflow-x-auto">
            {[
              { id: 'saved', label: `Saved (${saved.length})`, icon: <Bookmark className="h-3.5 w-3.5" /> },
              { id: 'requests', label: `Requests (${requests.length})`, icon: <MessageSquarePlus className="h-3.5 w-3.5" /> },
              { id: 'orders', label: `Orders (${orders.length})`, icon: <ShoppingBag className="h-3.5 w-3.5" /> },
              { id: 'opportunities', label: `Opportunities (${opps.length})`, icon: <Handshake className="h-3.5 w-3.5" /> },
              { id: 'settings', label: 'Settings', icon: <User className="h-3.5 w-3.5" /> },
            ].map((tItem) => (
              <button
                key={tItem.id}
                onClick={() => setTab(tItem.id as Tab)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase whitespace-nowrap ${
                  tab === tItem.id ? 'bg-brand-navy text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tItem.icon}
                {tItem.label}
              </button>
            ))}
          </div>

          {tab === 'saved' && (
            saved.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                No saved businesses or offers yet.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {saved.map((item) => (
                  <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
                    {item.image && (
                      <img src={item.image} alt={item.title} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" referrerPolicy="no-referrer" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-[9px] font-black uppercase text-brand-green">{item.itemType}</span>
                      <Link
                        to={item.itemType === 'business' ? `/business/${item.itemId}` : '/offers'}
                        className="block font-black text-sm text-brand-navy truncate hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await toggleSavedItem(user.uid, item);
                        setSaved((prev) => prev.filter((x) => x.id !== item.id));
                      }}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'requests' && (
            requests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                <p className="text-sm text-slate-500">You have not posted any service requests yet.</p>
                <Link to="/requests" className="inline-flex bg-brand-green text-white px-4 py-2 rounded-xl text-xs font-black uppercase">
                  Need a Service?
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((r) => (
                  <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-black text-brand-navy text-base">{r.serviceTitle}</h3>
                        <p className="text-xs text-slate-500">{r.area ? `${r.area}, ` : ''}{r.city} • {r.status}</p>
                      </div>
                      {r.status === 'open' && (
                        <button
                          onClick={async () => {
                            await closeServiceRequest(r.id);
                            setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'closed' } : x)));
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[10px] font-black uppercase"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Close Request
                        </button>
                      )}
                    </div>
                    {(quotesMap[r.id] || []).length > 0 ? (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <p className="text-[10px] font-black uppercase text-brand-green">Merchant Quotations</p>
                        {(quotesMap[r.id] || []).map((q) => (
                          <div key={q.id} className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs">
                            <p className="font-black text-brand-navy">{q.businessName} — {q.priceNote}</p>
                            <p className="text-slate-600 mt-0.5">{q.message}</p>
                            <p className="font-bold text-emerald-700 mt-1">Contact: {q.contactPhone}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No merchant quotations received yet.</p>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'orders' && (
            orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                No digital service orders yet.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-black text-sm text-brand-navy">{ord.serviceTitle}</p>
                      <p className="text-xs text-slate-500">{ord.businessName} • ID: {ord.id}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[10px] font-black uppercase">{ord.status}</span>
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black uppercase">Payment: {ord.paymentStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'opportunities' && (
            opps.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                No business opportunity applications submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {opps.map((o) => (
                  <div key={o.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-black text-sm text-brand-navy">{o.title}</p>
                      <p className="text-xs text-slate-500">{o.applicationId} • {o.type} • {o.city}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">
                      {o.status}
                    </span>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'settings' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-xl">
              <h3 className="font-black text-brand-navy uppercase">Account & Privacy</h3>
              <p className="text-xs text-slate-600">
                Signed in as <strong>{user.email}</strong>. To request permanent deletion of your account or private records, please contact Support on <strong>+91 7047100343</strong>.
              </p>
              <Link
                to="/merchant"
                className="inline-flex px-4 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase"
              >
                Switch to Merchant Dashboard
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CustomerAccount;
