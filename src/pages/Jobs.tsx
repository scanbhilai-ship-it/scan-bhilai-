import React, { useEffect, useState } from 'react';
import { Briefcase, MapPin, Clock, CheckCircle2, LogIn, Plus, Flag, Ban } from 'lucide-react';
import Footer from '../components/Footer';
import ReportModal from '../components/ReportModal';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { createJobListing, fetchPublicJobs } from '../utils/platformApi';
import { blockUgcTarget, useBlockedUgc } from '../utils/moderationStorage';
import { JobListing } from '../types';

const Jobs: React.FC = () => {
  const { language } = useLanguage();
  const { user, isAdmin, signInWithGoogle } = useBusinesses();
  const { isBlocked } = useBlockedUgc(user?.uid);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [reportJob, setReportJob] = useState<JobListing | null>(null);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    title: '',
    category: 'Sales & Marketing',
    location: 'Bhilai',
    salaryRange: '',
    description: '',
    qualification: '',
    experience: '',
    contactMethod: '',
    deadline: '',
  });

  const loadJobs = () => {
    setLoading(true);
    fetchPublicJobs(80)
      .then(setJobs)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setNotice('');
    try {
      await createJobListing({ ...form, asAdmin: isAdmin });
      setNotice(
        isAdmin
          ? language === 'hi'
            ? 'जॉब पोस्ट लाइव कर दी गई है!'
            : 'Job listing published live!'
          : language === 'hi'
            ? 'जॉब वैकेंसी सबमिट हो गई है — एडमिन अप्रूवल के बाद लाइव दिखेगी।'
            : 'Job submitted! It will go live after Admin review.'
      );
      setShowForm(false);
      setForm({
        companyName: '',
        title: '',
        category: 'Sales & Marketing',
        location: 'Bhilai',
        salaryRange: '',
        description: '',
        qualification: '',
        experience: '',
        contactMethod: '',
        deadline: '',
      });
      loadJobs();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to submit job.');
    } finally {
      setSubmitting(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = jobs.filter(
    (j) =>
      !isBlocked('job', j.id, j.ownerId) &&
      (!q ||
        j.title.toLowerCase().includes(q) ||
        j.companyName.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.category.toLowerCase().includes(q))
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <main className="flex-1 pb-16">
        <section className="bg-brand-navy text-white pt-10 pb-14 px-4">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-3">
                <Briefcase className="h-3.5 w-3.5" />
                {language === 'hi' ? 'लोकल जॉब्स बोर्ड' : 'Local Jobs Board'}
              </span>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
                {language === 'hi' ? 'भिलाई-दुर्ग में लोकल जॉब्स' : 'Local Jobs & Vacancies'}
              </h1>
              <p className="text-sm text-white/75 mt-2 max-w-2xl">
                {language === 'hi'
                  ? 'नौकरी खोजने वालों के लिए पूरी तरह फ्री। डेडलाइन के बाद जॉब्स ऑटोमैटिक हाइड हो जाती हैं।'
                  : 'Completely free for job seekers. Listings are moderated and automatically hide after their deadline.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-brand-green text-white text-xs font-black uppercase tracking-wider w-fit"
            >
              <Plus className="h-4 w-4" />
              {language === 'hi' ? 'जॉब पोस्ट करें' : 'Post a Vacancy'}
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
                    {language === 'hi' ? 'जॉब वैकेंसी पोस्ट करने के लिए लॉगिन करें।' : 'Please sign in with Google to submit a job vacancy.'}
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
                    {language === 'hi' ? 'नई जॉब वैकेंसी सबमिट करें' : 'Submit Job Vacancy'}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      required
                      placeholder={language === 'hi' ? 'कंपनी / दुकान का नाम *' : 'Company / Shop Name *'}
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder={language === 'hi' ? 'पद / जॉब टाइटल *' : 'Job Title *'}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder={language === 'hi' ? 'कैटेगरी (जैसे सेल्स, ऑफिस)' : 'Category'}
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder={language === 'hi' ? 'लोकेशन *' : 'Location *'}
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder={language === 'hi' ? 'सैलरी रेंज (जैसे ₹12,000 - ₹18,000)' : 'Salary Range'}
                      value={form.salaryRange}
                      onChange={(e) => setForm({ ...form, salaryRange: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      type="date"
                      value={form.deadline}
                      onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder={language === 'hi' ? 'योग्यता (जैसे 12वीं / ग्रेजुएट)' : 'Qualification'}
                      value={form.qualification}
                      onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      placeholder={language === 'hi' ? 'अनुभव (जैसे फ्रेशर / 1 साल)' : 'Experience'}
                      value={form.experience}
                      onChange={(e) => setForm({ ...form, experience: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder={language === 'hi' ? 'अप्लाई करने का नंबर/ईमेल *' : 'Contact Phone / Email *'}
                      value={form.contactMethod}
                      onChange={(e) => setForm({ ...form, contactMethod: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder={language === 'hi' ? 'जॉब का पूरा विवरण...' : 'Job description & timings...'}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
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

          <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={language === 'hi' ? 'जॉब, कंपनी या एरिया खोजें...' : 'Search role, company or location...'}
              className="w-full px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="text-center py-12 text-sm font-bold text-slate-400">
              {language === 'hi' ? 'लोड हो रहा है...' : 'Loading jobs...'}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <Briefcase className="h-9 w-9 text-slate-300 mx-auto" />
              <p className="font-black text-brand-navy text-sm">
                {language === 'hi' ? 'अभी कोई अप्रूव्ड जॉब लाइव नहीं है।' : 'No active job openings right now.'}
              </p>
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'यदि आपको स्टाफ चाहिए तो ऊपर "जॉब पोस्ट करें" बटन से वैकेंसी जोड़ें।'
                  : 'Employers can submit openings using the button above.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((job) => (
                <div key={job.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-black uppercase text-brand-green">{job.category}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReportJob(job)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title={language === 'hi' ? 'रिपोर्ट करें' : 'Report'}
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await blockUgcTarget({
                            targetType: 'job',
                            targetId: job.id,
                            sellerId: job.ownerId,
                            title: job.title,
                          });
                          setNotice(
                            language === 'hi'
                              ? 'जॉब / यूज़र को ब्लॉक कर दिया गया है।'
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
                  <h3 className="font-black text-brand-navy text-base mt-1">{job.title}</h3>
                  <p className="text-xs font-bold text-slate-600">{job.companyName}</p>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-3">{job.description}</p>
                  <div className="mt-3 space-y-1 text-[11px] font-semibold text-slate-600">
                    <p className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-green" /> {job.location}
                    </p>
                    {job.salaryRange && <p>Salary: {job.salaryRange}</p>}
                    {(job.qualification || job.experience) && (
                      <p className="text-slate-500">
                        {[job.qualification, job.experience].filter(Boolean).join(' • ')}
                      </p>
                    )}
                    {job.deadline && (
                      <p className="flex items-center gap-1 text-amber-700">
                        <Clock className="h-3.5 w-3.5" /> Last Date: {job.deadline}
                      </p>
                    )}
                  </div>
                  <div className="mt-auto pt-4 border-t border-slate-100">
                    <p className="text-[10px] font-black uppercase text-slate-400">
                      {language === 'hi' ? 'आवेदन / संपर्क' : 'Apply / Contact'}
                    </p>
                    <p className="text-xs font-bold text-brand-navy mt-0.5 break-all">{job.contactMethod}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <ReportModal
        isOpen={Boolean(reportJob)}
        onClose={() => setReportJob(null)}
        targetType="job"
        targetId={reportJob?.id || ''}
        sellerId={reportJob?.ownerId}
        targetTitle={reportJob?.title || ''}
      />

      <Footer />
    </div>
  );
};

export default Jobs;
