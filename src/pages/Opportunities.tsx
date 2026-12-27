import React, { useEffect, useState } from 'react';
import {
  Handshake,
  Lightbulb,
  Briefcase,
  ArrowLeftRight,
  ShieldAlert,
  CheckCircle2,
  LogIn,
  ShieldCheck,
  Flag,
  Ban,
} from 'lucide-react';
import Footer from '../components/Footer';
import ReportModal from '../components/ReportModal';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  createOpportunity,
  fetchMyOpportunities,
  fetchVerifiedOpportunities,
} from '../utils/platformApi';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { BusinessOpportunity, CITIES, OpportunityType } from '../types';

const Opportunities: React.FC = () => {
  const { language } = useLanguage();
  const { user, signInWithGoogle } = useBusinesses();
  const { isBlocked } = useBlockedUgc(user?.uid);
  const [activeTab, setActiveTab] = useState<OpportunityType>('idea');
  const [verifiedOpps, setVerifiedOpps] = useState<BusinessOpportunity[]>([]);
  const [myOpps, setMyOpps] = useState<BusinessOpportunity[]>([]);
  const [reportOpp, setReportOpp] = useState<BusinessOpportunity | null>(null);
  const [blockNotice, setBlockNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'Retail / Shop',
    city: 'Bhilai',
    description: '',
    estimatedCost: '',
    ownInvestment: '',
    requiredInvestment: '',
    budgetRange: '',
    partnerType: '',
    involvement: 'either' as 'active' | 'passive' | 'either',
    listingSide: 'selling' as 'selling' | 'buying',
    experience: '',
    timeline: '',
    supportingUrl: '',
    applicantName: '',
    phone: '',
    email: '',
  });

  const loadData = () => {
    void fetchVerifiedOpportunities(40).then(setVerifiedOpps);
    if (user?.uid) {
      void fetchMyOpportunities(user.uid)
        .then(setMyOpps)
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError('');
    setSubmittedId('');
    try {
      const res = await createOpportunity({
        type: activeTab,
        title: form.title,
        category: form.category,
        city: form.city,
        description: form.description,
        estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : undefined,
        ownInvestment: form.ownInvestment ? Number(form.ownInvestment) : undefined,
        requiredInvestment: form.requiredInvestment ? Number(form.requiredInvestment) : undefined,
        budgetRange: form.budgetRange || undefined,
        partnerType: form.partnerType || undefined,
        involvement: activeTab === 'investor' ? form.involvement : undefined,
        listingSide: activeTab === 'buy_sell' ? form.listingSide : undefined,
        experience: form.experience || undefined,
        timeline: form.timeline || undefined,
        supportingUrl: form.supportingUrl || undefined,
        applicantName: form.applicantName || user.displayName || 'Applicant',
        phone: form.phone,
        email: form.email || user.email || '',
      });
      setSubmittedId(res.applicationId);
      setForm({
        title: '',
        category: 'Retail / Shop',
        city: 'Bhilai',
        description: '',
        estimatedCost: '',
        ownInvestment: '',
        requiredInvestment: '',
        budgetRange: '',
        partnerType: '',
        involvement: 'either',
        listingSide: 'selling',
        experience: '',
        timeline: '',
        supportingUrl: '',
        applicantName: '',
        phone: '',
        email: '',
      });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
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
              <Handshake className="h-3.5 w-3.5" />
              SCAN BHILAI – BUSINESS OPPORTUNITY NETWORK
            </span>
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              {language === 'hi'
                ? 'बिजनेस आइडिया, पार्टनरशिप और बिजनेस खरीदें/बेचें'
                : 'Business Ideas, Partners & Buy/Sell'}
            </h1>
            <p className="text-sm text-white/75 mt-2 max-w-2xl">
              {language === 'hi'
                ? 'आपका नाम, मोबाइल नंबर और ईमेल पूरी तरह गोपनीय (प्राइवेट) रहते हैं और केवल एडमिन रिव्यू के लिए सुरक्षित होते हैं।'
                : 'Your name, phone and email are stored privately for Admin verification only and never shown publicly.'}
            </p>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-8">
          {/* Mandatory Legal Disclaimer */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-amber-900 leading-relaxed">
              {language === 'hi'
                ? 'महत्वपूर्ण अस्वीकरण: Scan Bhilai केवल एक परिचय/सूचना मंच है। हम किसी भी निवेश, मुनाफे या बिजनेस डील की गारंटी नहीं देते और न ही वेबसाइट के माध्यम से निवेश राशि एकत्र करते हैं। कृपया किसी भी समझौते से पहले स्वतंत्र जांच व कानूनी सलाह लें।'
                : 'Disclaimer: Scan Bhilai acts strictly as an introduction and listing platform. We do not collect investment funds, manage money, or guarantee returns. Please perform independent due diligence and seek legal advice before entering any agreement.'}
            </p>
          </div>

          {/* 3 Tabbed Forms */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('idea');
                  setSubmittedId('');
                }}
                className={`p-4 text-left flex items-center gap-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'idea'
                    ? 'bg-white text-brand-navy border-brand-green'
                    : 'text-slate-500 border-transparent hover:bg-white/60'
                }`}
              >
                <Lightbulb className="h-4 w-4 text-brand-green" />
                {language === 'hi' ? 'फॉर्म A: बिजनेस आइडिया' : 'Form A: Business Idea'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('investor');
                  setSubmittedId('');
                }}
                className={`p-4 text-left flex items-center gap-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'investor'
                    ? 'bg-white text-brand-navy border-brand-green'
                    : 'text-slate-500 border-transparent hover:bg-white/60'
                }`}
              >
                <Briefcase className="h-4 w-4 text-brand-green" />
                {language === 'hi' ? 'फॉर्म B: निवेशक / पार्टनर' : 'Form B: Investor / Partner'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('buy_sell');
                  setSubmittedId('');
                }}
                className={`p-4 text-left flex items-center gap-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'buy_sell'
                    ? 'bg-white text-brand-navy border-brand-green'
                    : 'text-slate-500 border-transparent hover:bg-white/60'
                }`}
              >
                <ArrowLeftRight className="h-4 w-4 text-brand-green" />
                {language === 'hi' ? 'फॉर्म C: बिजनेस खरीदें / बेचें' : 'Form C: Buy / Sell Business'}
              </button>
            </div>

            <div className="p-6">
              {submittedId ? (
                <div className="py-8 text-center space-y-3">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                  <h3 className="text-lg font-black text-brand-navy">
                    {language === 'hi' ? 'आवेदन सफलतापूर्वक दर्ज!' : 'Application Submitted!'}
                  </h3>
                  <p className="text-sm font-mono font-bold text-brand-green">
                    Application ID: {submittedId}
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {language === 'hi'
                      ? 'हमारी टीम आपके आवेदन की मैनुअल समीक्षा करेगी। आपका संपर्क विवरण गोपनीय रखा गया है।'
                      : 'Admin will manually review your application. You can track status below or in My Account.'}
                  </p>
                  <button
                    onClick={() => setSubmittedId('')}
                    className="px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase"
                  >
                    {language === 'hi' ? 'एक और आवेदन भेजें' : 'Submit Another'}
                  </button>
                </div>
              ) : !user ? (
                <div className="py-8 text-center space-y-4">
                  <p className="text-sm font-semibold text-slate-600">
                    {language === 'hi'
                      ? 'सुरक्षित और गोपनीय आवेदन के लिए कृपया Google से साइन इन करें।'
                      : 'Please sign in with Google to submit a confidential application and track review status.'}
                  </p>
                  <button
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 bg-brand-navy text-white px-5 py-3 rounded-xl text-xs font-black uppercase"
                  >
                    <LogIn className="h-4 w-4" />
                    {language === 'hi' ? 'Google से लॉगिन करें' : 'Sign in with Google'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      required
                      placeholder={
                        activeTab === 'idea'
                          ? language === 'hi'
                            ? 'बिजनेस आइडिया का नाम *'
                            : 'Idea / Venture Title *'
                          : activeTab === 'investor'
                            ? language === 'hi'
                              ? 'किस तरह के अवसर की तलाश है *'
                              : 'Opportunity Interest Title *'
                            : language === 'hi'
                              ? 'बिजनेस का शीर्षक (गोपनीय रखें) *'
                              : 'Listing Title (Keep Confidential) *'
                      }
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm sm:col-span-2"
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
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      required
                      placeholder={language === 'hi' ? 'इंडस्ट्री / कैटेगरी *' : 'Category / Sector *'}
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    {activeTab === 'idea' && (
                      <>
                        <input
                          type="number"
                          min="0"
                          placeholder={language === 'hi' ? 'अनुमानित कुल लागत (₹)' : 'Estimated Cost (₹)'}
                          value={form.estimatedCost}
                          onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder={language === 'hi' ? 'आपका अपना निवेश (₹)' : 'Own Investment (₹)'}
                          value={form.ownInvestment}
                          onChange={(e) => setForm({ ...form, ownInvestment: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder={language === 'hi' ? 'कितना निवेश चाहिए (₹)' : 'Required Investment (₹)'}
                          value={form.requiredInvestment}
                          onChange={(e) => setForm({ ...form, requiredInvestment: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                        <input
                          placeholder={language === 'hi' ? 'कैसा पार्टनर चाहिए' : 'Partner Type Needed'}
                          value={form.partnerType}
                          onChange={(e) => setForm({ ...form, partnerType: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                      </>
                    )}
                    {activeTab === 'investor' && (
                      <>
                        <input
                          placeholder={language === 'hi' ? 'बजट रेंज (जैसे ₹2L - ₹10L)' : 'Budget Range (e.g. ₹2L - ₹10L)'}
                          value={form.budgetRange}
                          onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                        <select
                          value={form.involvement}
                          onChange={(e) =>
                            setForm({ ...form, involvement: e.target.value as 'active' | 'passive' | 'either' })
                          }
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                        >
                          <option value="either">Active or Passive</option>
                          <option value="active">Active Partner</option>
                          <option value="passive">Silent / Passive Investor</option>
                        </select>
                      </>
                    )}
                    {activeTab === 'buy_sell' && (
                      <>
                        <select
                          value={form.listingSide}
                          onChange={(e) =>
                            setForm({ ...form, listingSide: e.target.value as 'selling' | 'buying' })
                          }
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                        >
                          <option value="selling">{language === 'hi' ? 'बिजनेस बेचना है (Selling)' : 'Selling Existing Business'}</option>
                          <option value="buying">{language === 'hi' ? 'बिजनेस खरीदना है (Buying)' : 'Buying Existing Business'}</option>
                        </select>
                        <input
                          placeholder={language === 'hi' ? 'अनुमानित कीमत / बजट' : 'Asking Price / Budget'}
                          value={form.budgetRange}
                          onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                        />
                      </>
                    )}
                    <input
                      placeholder={language === 'hi' ? 'टाइमलाइन (जैसे 3 महीने में)' : 'Timeline'}
                      value={form.timeline}
                      onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>

                  <textarea
                    required
                    rows={4}
                    placeholder={
                      language === 'hi'
                        ? 'प्रस्ताव / आइडिया / बिजनेस का विस्तृत विवरण (ध्यान दें: अपना फोन नंबर यहाँ न लिखें — नीचे प्राइवेट बॉक्स में लिखें)'
                        : 'Describe your proposal/requirement (Do NOT put your phone number here; use the private contact fields below)'
                    }
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />

                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
                    <p className="text-[11px] font-black uppercase text-emerald-800 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4" />
                      {language === 'hi'
                        ? 'गोपनीय संपर्क विवरण (पब्लिक को कभी नहीं दिखेंगे)'
                        : 'Private Contact Details (Visible Only to You & Admin)'}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        required
                        placeholder={language === 'hi' ? 'आपका पूरा नाम *' : 'Full Name *'}
                        value={form.applicantName}
                        onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        type="tel"
                        placeholder={language === 'hi' ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm"
                      />
                      <input
                        type="email"
                        placeholder={language === 'hi' ? 'ईमेल आईडी' : 'Email Address'}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-widest hover:bg-brand-navy/90 disabled:opacity-60"
                  >
                    {submitting
                      ? language === 'hi'
                        ? 'सबमिट हो रहा है...'
                        : 'Submitting...'
                      : language === 'hi'
                        ? 'गोपनीय आवेदन भेजें'
                        : 'Submit Confidential Application'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Public Admin-Verified Opportunities */}
          <section className="space-y-4">
            <h2 className="text-xl font-black text-brand-navy uppercase">
              {language === 'hi' ? 'वेरिफाइड पब्लिक अवसर' : 'Admin-Verified Opportunities'}
            </h2>
            {blockNotice && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-800">
                {blockNotice}
              </div>
            )}
            {verifiedOpps.filter((o) => !isBlocked('opportunity', o.id, o.ownerId)).length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                {language === 'hi'
                  ? 'अभी कोई पब्लिक वेरिफाइड अवसर लाइव नहीं है। ऊपर दिए गए फॉर्म से अपना गोपनीय आवेदन भेजें।'
                  : 'No publicly verified opportunities are active yet. Submit a confidential application using the forms above.'}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {verifiedOpps
                  .filter((o) => !isBlocked('opportunity', o.id, o.ownerId))
                  .map((opp) => (
                    <div key={opp.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">
                          {opp.type.replace('_', '/')}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono text-slate-400 mr-1">{opp.applicationId}</span>
                          <button
                            type="button"
                            onClick={() => setReportOpp(opp)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await blockUgcTarget({
                                targetType: 'opportunity',
                                targetId: opp.id,
                                sellerId: opp.ownerId,
                                title: opp.title,
                              });
                              setBlockNotice(
                                language === 'hi'
                                  ? 'अवसर / यूज़र को ब्लॉक कर दिया गया है।'
                                  : 'Blocked. This listing is now hidden from your feed.'
                              );
                              window.setTimeout(() => setBlockNotice(''), 3500);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title={language === 'hi' ? 'ब्लॉक करें' : 'Block'}
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="font-black text-brand-navy text-base">{opp.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {opp.category} • {opp.city}
                      </p>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-3">{opp.description}</p>
                      {opp.budgetRange && (
                        <p className="text-xs font-bold text-brand-green mt-3">Range: {opp.budgetRange}</p>
                      )}
                      <p className="text-[10px] text-slate-400 mt-3 pt-3 border-t border-slate-100">
                        {language === 'hi'
                          ? 'संपर्क के लिए Admin टीम (+91 7047100343) से Application ID बताएं।'
                          : 'Contact Admin (+91 7047100343) with Application ID for manual introduction.'}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </section>

          {/* My Submitted Applications */}
          {user && myOpps.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-base font-black text-brand-navy uppercase mb-4">
                {language === 'hi' ? 'मेरे सबमिट किए गए आवेदन' : 'My Applications'}
              </h2>
              <div className="space-y-2.5">
                {myOpps.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-black text-sm text-brand-navy">{o.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {o.applicationId} • {o.type} • {o.city}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-black uppercase text-brand-navy">
                      {o.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <ReportModal
        isOpen={Boolean(reportOpp)}
        onClose={() => setReportOpp(null)}
        targetType="opportunity"
        targetId={reportOpp?.id || ''}
        sellerId={reportOpp?.ownerId}
        targetTitle={reportOpp?.title || ''}
      />
      <Footer />
    </div>
  );
};

export default Opportunities;
