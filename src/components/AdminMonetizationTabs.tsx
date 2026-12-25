import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Trash2,
  Trophy,
  Save,
  Inbox,
  RefreshCw,
  Award,
  XCircle,
  Bell,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  BusinessLead,
  QuizEntry,
  QuizEntryContact,
  QuizMode,
  QuizQuestion,
  QuizSettings,
  QuizWaitlistEntry,
} from '../types';
import {
  DEFAULT_QUIZ_SETTINGS,
  deleteLead,
  deleteQuizEntry,
  deleteQuizWaitlistEntry,
  fetchAllLeads,
  fetchQuizEntries,
  fetchQuizEntryContacts,
  fetchQuizSettings,
  fetchQuizWaitlist,
  formatQuizTimeSec,
  saveQuizSettings,
  toggleQuizWinnerApproval,
  updateLeadStatus,
} from '../utils/monetizationApi';

interface NotifyProps {
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export const AdminLeadsTab: React.FC<NotifyProps> = ({ onNotify }) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [leads, setLeads] = useState<BusinessLead[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeads = async () => {
    setLoading(true);
    const data = await fetchAllLeads();
    setLeads(data);
    setLoading(false);
  };

  useEffect(() => {
    void loadLeads();
  }, []);

  const handleStatusChange = async (
    lead: BusinessLead,
    nextStatus: BusinessLead['status']
  ) => {
    try {
      await updateLeadStatus(lead.id, nextStatus);
      setLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l))
      );
      onNotify(
        'ok',
        isHi
          ? `"${lead.businessName}" की लीड अब ${nextStatus === 'new' ? 'नई' : nextStatus === 'contacted' ? 'संपर्कित' : 'बंद'} हो गई।`
          : `Lead for "${lead.businessName}" marked ${nextStatus}.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : isHi ? 'स्टेटस अपडेट फेल।' : 'Status update failed.');
    }
  };

  const handleDelete = async (lead: BusinessLead) => {
    try {
      await deleteLead(lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      onNotify('ok', isHi ? 'लीड हटा दी गई।' : 'Lead deleted.');
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : isHi ? 'हटाने में त्रुटि।' : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-brand-navy uppercase italic flex items-center gap-2">
            <Inbox className="h-6 w-6 text-brand-green" />{' '}
            {isHi ? 'VIP और प्रीमियम लीड्स' : 'VIP & Premium Leads'}
          </h2>
          <p className="text-xs font-bold text-slate-500">
            {isHi
              ? '“मुफ्त कोटेशन / पूछताछ भेजें” फॉर्म से आई हुई लीड्स। 1 क्लिक में व्यापारी को WhatsApp पर भेजें।'
              : 'Enquiries submitted from “Get Free Quote / Send Enquiry” forms. Forward leads to merchants in 1 click on WhatsApp.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadLeads()}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-wider text-brand-navy inline-flex items-center gap-1.5 w-fit"
        >
          <RefreshCw className="h-3.5 w-3.5" /> {isHi ? 'रिफ्रेश' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm font-bold text-slate-400 border border-slate-200">
          {isHi ? 'लीड्स लोड हो रही हैं...' : 'Loading leads...'}
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm font-bold text-slate-500 border border-dashed border-slate-300">
          {isHi ? 'अभी तक कोई ग्राहक लीड प्राप्त नहीं हुई है।' : 'No customer leads received yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => {
            const merchantPhoneDigits = (lead.businessWhatsapp || '').replace(/\D/g, '');
            const waMerchantHref = merchantPhoneDigits
              ? `https://wa.me/91${merchantPhoneDigits}?text=${encodeURIComponent(
                  `New Scan Bhilai Lead for ${lead.businessName}!\nCustomer: ${lead.customerName}\nMobile: ${lead.customerPhone}\nRequirement: ${lead.requirement}\n\nPlease contact them soon!`
                )}`
              : '';
            return (
              <div
                key={lead.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-navy text-white text-[10px] font-black uppercase">
                      {lead.businessName}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        lead.status === 'new'
                          ? 'bg-amber-100 text-amber-800'
                          : lead.status === 'contacted'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {lead.status === 'new'
                        ? isHi ? 'नई' : 'new'
                        : lead.status === 'contacted'
                          ? isHi ? 'संपर्कित' : 'contacted'
                          : isHi ? 'बंद' : 'closed'}
                    </span>
                  </div>
                  <p className="text-sm font-black text-brand-navy">
                    {lead.customerName} •{' '}
                    <a
                      href={`tel:${lead.customerPhone}`}
                      className="text-brand-green hover:underline"
                    >
                      {lead.customerPhone}
                    </a>
                  </p>
                  <p className="text-xs text-slate-600 font-medium whitespace-pre-wrap">
                    {lead.requirement}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <select
                    value={lead.status}
                    onChange={(e) =>
                      void handleStatusChange(
                        lead,
                        e.target.value as BusinessLead['status']
                      )
                    }
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                    aria-label={isHi ? 'लीड स्थिति' : 'Lead status'}
                  >
                    <option value="new">{isHi ? 'नई' : 'New'}</option>
                    <option value="contacted">{isHi ? 'संपर्क किया गया' : 'Contacted'}</option>
                    <option value="closed">{isHi ? 'बंद' : 'Closed'}</option>
                  </select>

                  {waMerchantHref && (
                    <a
                      href={waMerchantHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />{' '}
                      {isHi ? 'व्यापारी को WhatsApp भेजें' : 'Send to Merchant WA'}
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDelete(lead)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600"
                    title={isHi ? 'लीड हटाएं' : 'Delete lead'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AdminQuizTab: React.FC<NotifyProps> = ({ onNotify }) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_QUIZ_SETTINGS);
  const [entries, setEntries] = useState<QuizEntry[]>([]);
  const [contacts, setContacts] = useState<Record<string, QuizEntryContact>>({});
  const [waitlist, setWaitlist] = useState<QuizWaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    const [s, e, c, w] = await Promise.all([
      fetchQuizSettings(),
      fetchQuizEntries(60),
      fetchQuizEntryContacts(),
      fetchQuizWaitlist(200),
    ]);
    setSettings(s);
    setEntries(e);
    setContacts(c);
    setWaitlist(w);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const updateQuestion = (
    idx: number,
    patch: Partial<QuizQuestion>
  ) => {
    setSettings((prev) => {
      const next = prev.questions.map((q, i) =>
        i === idx ? { ...q, ...patch } : q
      );
      return { ...prev, questions: next };
    });
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    setSettings((prev) => {
      const next = prev.questions.map((q, i) => {
        if (i !== qIdx) return q;
        const opts = [...q.options] as [string, string, string, string];
        opts[optIdx] = value;
        return { ...q, options: opts };
      });
      return { ...prev, questions: next };
    });
  };

  const handleModeSwitch = async (nextMode: QuizMode) => {
    const updated: QuizSettings = { ...settings, mode: nextMode };
    setSettings(updated);
    setSaving(true);
    try {
      await saveQuizSettings(updated);
      const label =
        nextMode === 'live'
          ? 'LIVE'
          : nextMode === 'off'
            ? 'OFF (Hidden)'
            : 'COMING SOON (Default)';
      onNotify(
        'ok',
        isHi ? `क्विज़ मोड बदलकर ${label} कर दिया गया।` : `Quiz Contest mode switched to ${label}.`
      );
    } catch (err) {
      onNotify(
        'err',
        err instanceof Error ? err.message : isHi ? 'क्विज़ मोड अपडेट फेल।' : 'Failed to update quiz mode.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveQuizSettings(settings);
      onNotify('ok', 'Weekly Quiz mode, sponsor, banner, prize & questions updated live!');
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save quiz settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWinner = async (entry: QuizEntry) => {
    const next = !entry.winnerPhotoApproved;
    try {
      await toggleQuizWinnerApproval(entry.id, next);
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entry.id ? { ...item, winnerPhotoApproved: next } : item
        )
      );
      onNotify(
        'ok',
        next
          ? `"${entry.participantName}" approved for Homepage Wall of Winners!`
          : `"${entry.participantName}" removed from Wall of Winners.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Approval toggle failed.');
    }
  };

  const handleDeleteEntry = async (entry: QuizEntry) => {
    try {
      await deleteQuizEntry(entry.id);
      setEntries((prev) => prev.filter((item) => item.id !== entry.id));
      onNotify('ok', `Deleted quiz entry by ${entry.participantName}.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleDeleteWaitlist = async (item: QuizWaitlistEntry) => {
    try {
      await deleteQuizWaitlistEntry(item.id);
      setWaitlist((prev) => prev.filter((w) => w.id !== item.id));
      onNotify('ok', `Removed ${item.name} from waitlist.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to delete waitlist entry.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center text-sm font-bold text-slate-400 border border-slate-200">
        {isHi ? 'क्विज़ और विजेता लोड हो रहे हैं...' : 'Loading quiz & winners...'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black text-brand-navy uppercase italic flex items-center gap-2">
              <Trophy className="h-6 w-6 text-amber-500" />{' '}
              {isHi ? 'साप्ताहिक क्विज़ और स्पॉन्सर सेटिंग्स' : 'Weekly Quiz & Sponsor Settings'}
            </h2>
            <p className="text-xs font-bold text-slate-500">
              {isHi
                ? '1 क्लिक में स्पॉन्सर नाम, बैनर, इनाम और 3 साप्ताहिक सवाल अपडेट करें।'
                : 'Update sponsor name, banner text/image, prize, and 3 weekly questions in 1 click.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-3 rounded-xl bg-brand-green hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving
              ? isHi ? 'सेव हो रहा है...' : 'Saving...'
              : isHi ? 'क्विज़ लाइव सेव करें' : 'Save Quiz Live'}
          </button>
        </div>

        {/* 3-Mode Selector (Saved to Firestore, Admin-only) */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-black uppercase tracking-wider text-brand-navy">
              {isHi ? 'होमपेज कॉन्टेस्ट मोड (एडमिन कंट्रोल)' : 'Homepage Contest Mode (Admin Control)'}
            </p>
            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-navy text-white">
              {isHi ? 'वर्तमान:' : 'Current:'}{' '}
              {isHi
                ? settings.mode === 'live'
                  ? 'लाइव'
                  : settings.mode === 'off'
                    ? 'बंद'
                    : 'जल्द आ रहा है'
                : (settings.mode || 'coming_soon').replace('_', ' ')}
            </span>
          </div>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  value: 'coming_soon' as QuizMode,
                  title: isHi ? 'जल्द आ रहा है (COMING SOON)' : 'COMING SOON',
                  subtitle: isHi
                    ? 'डिफ़ॉल्ट • बैनर + नोटिफ़ाई मी + स्पॉन्सर CTA'
                    : 'Default • Banner + Notify Me + Sponsor CTA',
                  activeCls: 'bg-amber-500 text-white border-amber-500 shadow',
                },
                {
                  value: 'live' as QuizMode,
                  title: isHi ? 'लाइव (LIVE)' : 'LIVE',
                  subtitle: isHi
                    ? 'पूरा क्विज़, WhatsApp अनलॉक व विजेता दीवार'
                    : 'Full quiz, WhatsApp unlock & Wall of Winners',
                  activeCls: 'bg-emerald-600 text-white border-emerald-600 shadow',
                },
                {
                  value: 'off' as QuizMode,
                  title: isHi ? 'बंद (OFF)' : 'OFF',
                  subtitle: isHi
                    ? 'होमपेज से यह सेक्शन पूरी तरह छुपाएं'
                    : 'Completely hide section from homepage',
                  activeCls: 'bg-rose-600 text-white border-rose-600 shadow',
                },
              ]
            ).map((opt) => {
              const active = (settings.mode || 'coming_soon') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleModeSwitch(opt.value)}
                  className={`text-left p-3.5 rounded-xl border transition-all disabled:opacity-60 ${
                    active
                      ? opt.activeCls
                      : 'bg-white text-slate-700 border-slate-200 hover:border-brand-navy'
                  }`}
                >
                  <p className="text-xs font-black uppercase tracking-wider">
                    {opt.title}
                  </p>
                  <p
                    className={`text-[11px] font-semibold mt-0.5 ${
                      active ? 'text-white/90' : 'text-slate-500'
                    }`}
                  >
                    {opt.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              {isHi ? 'कॉन्टेस्ट शीर्षक' : 'Contest Title'}
            </label>
            <input
              value={settings.weekTitle}
              onChange={(e) => setSettings({ ...settings, weekTitle: e.target.value })}
              className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              {isHi ? 'स्पॉन्सर नाम (“Sponsored By” में दिखेगा)' : 'Sponsor Name (shows in “Sponsored By” slot)'}
            </label>
            <input
              value={settings.sponsorName}
              onChange={(e) => setSettings({ ...settings, sponsorName: e.target.value })}
              placeholder={isHi ? 'जैसे: रॉयल प्रॉपर्टीज़ भिलाई' : 'e.g. Royal Properties Bhilai'}
              className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              {isHi ? 'बैनर टेक्स्ट' : 'Banner Text'}
            </label>
            <input
              value={settings.sponsorBannerText}
              onChange={(e) =>
                setSettings({ ...settings, sponsorBannerText: e.target.value })
              }
              className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              {isHi ? 'इनाम का विवरण' : 'Prize Text'}
            </label>
            <input
              value={settings.prizeText}
              onChange={(e) => setSettings({ ...settings, prizeText: e.target.value })}
              className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
            {isHi ? 'स्पॉन्सर बैनर फोटो URL (वैकल्पिक)' : 'Optional Sponsor Banner Image URL'}
          </label>
          <input
            value={settings.sponsorBannerUrl || ''}
            onChange={(e) =>
              setSettings({ ...settings, sponsorBannerUrl: e.target.value })
            }
            placeholder="https://images.unsplash.com/..."
            className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
          />
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-black uppercase tracking-wider text-brand-navy">
            {isHi ? '3 साप्ताहिक क्विज़ सवाल' : '3 Weekly Quiz Questions'}
          </h3>
          {settings.questions.map((q, qIdx) => (
            <div
              key={q.id}
              className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
            >
              <input
                value={q.question}
                onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                placeholder={`Question ${qIdx + 1}`}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-sm"
              />
              <div className="grid sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => (
                  <div key={optIdx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.id}`}
                      checked={q.correctIndex === optIdx}
                      onChange={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                      aria-label={`Correct option ${optIdx + 1}`}
                    />
                    <input
                      value={opt}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                      placeholder={`Option ${optIdx + 1}`}
                      className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-bold text-slate-400">
                {isHi ? 'सही उत्तर के पास वाला रेडियो बटन चुनें।' : 'Select the radio button beside the correct answer.'}
              </p>
            </div>
          ))}
        </div>
      </form>

      {/* Winner Entries & 1-Click Wall of Winners Approval */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-black text-brand-navy uppercase italic flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />{' '}
              {isHi
                ? `क्विज़ एंट्री और विजेता दीवार (${entries.length})`
                : `Quiz Entries & Wall of Winners (${entries.length})`}
            </h3>
            <p className="text-xs font-bold text-slate-500">
              {isHi
                ? 'प्रतिभागियों के मोबाइल नंबर सुरक्षित हैं (सिर्फ एडमिन को दिखते हैं)। विजेता फोटो को 1 क्लिक में होमपेज पर लाइव करें।'
                : 'Participant mobile numbers are private (visible only to Admin). Approve winner photos in 1 click to publish them on the homepage.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-3.5 py-2 bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-wider text-brand-navy inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isHi ? 'रिफ्रेश' : 'Refresh'}
          </button>
        </div>

        {entries.length === 0 ? (
          <p className="text-sm font-bold text-slate-400 py-8 text-center">
            {isHi ? 'अभी तक कोई क्विज़ एंट्री नहीं आई है।' : 'No quiz entries submitted yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {(() => {
              const sortedEntries = [...entries].sort((a, b) => {
                const aPerfect = a.score === a.totalQuestions ? 1 : 0;
                const bPerfect = b.score === b.totalQuestions ? 1 : 0;
                if (aPerfect !== bPerfect) return bPerfect - aPerfect;
                if (a.score !== b.score) return b.score - a.score;
                const aTime =
                  typeof a.completionTimeMs === 'number'
                    ? a.completionTimeMs
                    : Number.MAX_SAFE_INTEGER;
                const bTime =
                  typeof b.completionTimeMs === 'number'
                    ? b.completionTimeMs
                    : Number.MAX_SAFE_INTEGER;
                return aTime - bTime;
              });
              let perfectRank = 0;
              return sortedEntries.map((entry) => {
                const privatePhone = contacts[entry.id]?.phone || '—';
                const isPerfect = entry.score === entry.totalQuestions;
                const top3Rank = isPerfect ? ++perfectRank : 0;
                const isTop3Prize = isPerfect && top3Rank <= 3;
                return (
                <div
                  key={entry.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border ${
                    isTop3Prize
                      ? 'border-amber-300 bg-amber-50/60'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {entry.winnerPhoto ? (
                      <img
                        src={entry.winnerPhoto}
                        alt={entry.participantName}
                        className="w-14 h-14 rounded-full object-cover border-2 border-amber-400 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-brand-navy text-white flex items-center justify-center font-black text-base flex-shrink-0">
                        {entry.participantName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-black text-brand-navy text-sm flex flex-wrap items-center gap-1.5">
                        <span className="truncate">{entry.participantName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                          {entry.score}/{entry.totalQuestions}
                        </span>
                        {typeof entry.completionTimeMs === 'number' && (
                          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-black font-mono">
                            {formatQuizTimeSec(entry.completionTimeMs, 'sec')}
                          </span>
                        )}
                        {isTop3Prize && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-brand-navy text-[9px] font-black uppercase tracking-wider">
                            #{top3Rank} Prize Winner
                          </span>
                        )}
                      </p>
                      <p className="text-xs font-bold text-slate-600">
                        {isHi ? 'निजी मोबाइल:' : 'Private Mobile:'}{' '}
                        <span className="text-brand-navy">{privatePhone}</span>
                      </p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {entry.winnerPhoto
                          ? entry.winnerPhotoApproved
                            ? isHi ? 'होमपेज विजेता दीवार पर लाइव' : 'Live on Homepage Wall of Winners'
                            : isHi ? 'विजेता फोटो मंज़ूरी की प्रतीक्षा में' : 'Winner photo awaiting approval'
                          : isHi ? 'कोई विजेता सेल्फी अपलोड नहीं की गई' : 'No winner selfie uploaded'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {entry.winnerPhoto && (
                      <button
                        type="button"
                        onClick={() => void handleToggleWinner(entry)}
                        className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${
                          entry.winnerPhotoApproved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-500 hover:bg-amber-600 text-white'
                        }`}
                      >
                        {entry.winnerPhotoApproved ? (
                          <>
                            <XCircle className="h-3.5 w-3.5" />{' '}
                            {isHi ? 'विजेता फोटो हटाएं' : 'Remove Winner Photo'}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                            {isHi ? 'विजेता फोटो मंज़ूर करें' : 'Approve Winner Photo'}
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteEntry(entry)}
                      className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600"
                      title={isHi ? 'एंट्री हटाएं' : 'Delete entry'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            });
            })()}
          </div>
        )}
      </div>

      {/* Launch Waitlist (Notify Me signups) with 1-click WhatsApp */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-black text-brand-navy uppercase italic flex items-center gap-2">
              <Bell className="h-5 w-5 text-brand-green" />{' '}
              {isHi
                ? `क्विज़ लॉन्च वेटलिस्ट (${waitlist.length})`
                : `Quiz Launch Waitlist (${waitlist.length})`}
            </h3>
            <p className="text-xs font-bold text-slate-500">
              {isHi
                ? 'जिन यूज़र्स ने “Notify Me” पर क्लिक किया। क्विज़ लाइव होने पर उन्हें 1 क्लिक में WhatsApp भेजें।'
                : 'Users who clicked “Notify Me” in Coming Soon mode. Message them on WhatsApp in 1 click when the quiz goes live.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-3.5 py-2 bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-wider text-brand-navy inline-flex items-center gap-1.5 w-fit"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isHi ? 'रिफ्रेश' : 'Refresh'}
          </button>
        </div>

        {waitlist.length === 0 ? (
          <p className="text-sm font-bold text-slate-400 py-8 text-center">
            {isHi ? 'अभी तक कोई वेटलिस्ट साइनअप नहीं है।' : 'No waitlist signups yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {waitlist.map((item) => {
              const rawDigits = item.whatsapp.replace(/\D/g, '');
              const normalizedPhone =
                rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
              const waHref = normalizedPhone
                ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(
                    `नमस्ते ${item.name}! भिलाई-दुर्ग साप्ताहिक क्विज़ प्रतियोगिता अब लाइव है! अभी खेलें और शानदार इनाम जीतें:\nhttps://scan-bhilai.vercel.app/#weekly-quiz`
                  )}`
                : '';
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="font-black text-brand-navy text-sm truncate">
                      {item.name}
                    </p>
                    <p className="text-xs font-bold text-slate-600">
                      WhatsApp: <span className="text-brand-navy">{item.whatsapp}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />{' '}
                        {isHi ? 'WhatsApp पर सूचित करें' : 'Notify on WhatsApp'}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteWaitlist(item)}
                      className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600"
                      title={isHi ? 'वेटलिस्ट एंट्री हटाएं' : 'Delete waitlist entry'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
