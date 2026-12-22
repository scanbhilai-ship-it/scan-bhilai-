import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Trophy,
  Sparkles,
  Camera,
  Upload,
  Download,
  Share2,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Award,
  X,
  QrCode,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import ShareCopyButtons from './ShareCopyButtons';
import UpiPaymentModal from './UpiPaymentModal';
import {
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  QUIZ_SPONSOR_PRICE_AMOUNT,
  QUIZ_SPONSOR_PRICE_LABEL,
  QuizEntry,
  QuizSettings,
} from '../types';
import {
  DEFAULT_QUIZ_SETTINGS,
  fetchQuizEntries,
  fetchQuizSettings,
  submitQuizEntry,
} from '../utils/monetizationApi';
import { compressSquareImageToDataUrl } from '../utils/coverImageUpload';
import {
  downloadDataUrlPng,
  generateWinnerStatusCardDataUrl,
  shareStatusCardToWhatsApp,
} from '../utils/winnerStatusCard';
import { checkRateLimit, recordRateLimit } from '../utils/security';

const QUIZ_SHARE_UNLOCK_KEY = 'scan_bhilai_quiz_share_unlocked';
const QUIZ_SHARE_URL = 'https://scan-bhilai.vercel.app/#weekly-quiz';

const WeeklyQuizSection: React.FC = () => {
  const { language } = useLanguage();
  const { masterSettings } = useBusinesses();

  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_QUIZ_SETTINGS);
  const [entries, setEntries] = useState<QuizEntry[]>([]);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [participantName, setParticipantName] = useState('');
  const [phone, setPhone] = useState('');
  const [winnerPhoto, setWinnerPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoInfo, setPhotoInfo] = useState('');
  const [photoError, setPhotoError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedEntry, setSubmittedEntry] = useState<QuizEntry | null>(null);
  const [statusCardUrl, setStatusCardUrl] = useState('');
  const [cardBusy, setCardBusy] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [showSponsorUpi, setShowSponsorUpi] = useState(false);
  const [quizUnlocked, setQuizUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(QUIZ_SHARE_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });

  const camInputRef = useRef<HTMLInputElement | null>(null);
  const galInputRef = useRef<HTMLInputElement | null>(null);

  const loadQuizData = async () => {
    const [s, e] = await Promise.all([fetchQuizSettings(), fetchQuizEntries(40)]);
    setSettings(s);
    setEntries(e);
  };

  useEffect(() => {
    void loadQuizData();
  }, []);

  const allAnswered = settings.questions.every(
    (q) => typeof answers[q.id] === 'number'
  );

  const calculatedScore = useMemo(() => {
    return settings.questions.reduce((acc, q) => {
      return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
  }, [answers, settings.questions]);

  const approvedWinners = useMemo(
    () => entries.filter((e) => e.winnerPhotoApproved && Boolean(e.winnerPhoto)),
    [entries]
  );

  const leaderboard = useMemo(() => {
    return [...entries]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [entries]);

  const adminPhoneDigits = (masterSettings.paymentPhone || '7047100343').replace(
    /\D/g,
    ''
  );
  const sponsorWhatsappHref = `https://wa.me/91${adminPhoneDigits}?text=${encodeURIComponent(
    `Hello Scan Bhilai Team! I want to sponsor next week's Bhilai-Durg Weekly Quiz Contest (${QUIZ_SPONSOR_PRICE_LABEL}). Please share availability & payment details.`
  )}`;

  const quizInviteMessage =
    `Join the FREE ${settings.weekTitle || 'Bhilai-Durg Weekly Quiz'} on Scan Bhilai! ${
      settings.prizeText ? `Prize: ${settings.prizeText}. ` : ''
    }Answer 3 quick questions & win!\n${QUIZ_SHARE_URL}`;
  const quizInviteWhatsappHref = `https://wa.me/?text=${encodeURIComponent(quizInviteMessage)}`;

  const unlockQuizEntry = () => {
    setQuizUnlocked(true);
    setSubmitError('');
    try {
      localStorage.setItem(QUIZ_SHARE_UNLOCK_KEY, '1');
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  };

  const handleViralShareUnlock = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Unlock immediately on click and persist in localStorage
    unlockQuizEntry();

    // Prefer native Web Share API on mobile so users can post to WhatsApp Status or any group/friend
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      e.preventDefault();
      try {
        await navigator.share({
          title: settings.weekTitle || 'Bhilai-Durg Weekly Quiz',
          text: quizInviteMessage,
          url: QUIZ_SHARE_URL,
        });
      } catch {
        // User dismissed share sheet; entry remains unlocked per 1-step click condition
      }
    }
  };

  const handleWinnerPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError('');
    setPhotoInfo('');
    setPhotoBusy(true);
    try {
      const result = await compressSquareImageToDataUrl(
        file,
        400,
        0.72,
        language,
        true
      );
      setWinnerPhoto(result.dataUrl);
      setPhotoInfo(`Ready • ${result.width}x${result.height}px (~${result.approxKb} KB)`);

      // Immediately generate live 9:16 WhatsApp Status Card preview
      setCardBusy(true);
      const card = await generateWinnerStatusCardDataUrl({
        winnerName: participantName.trim() || 'Champion',
        winnerPhotoDataUrl: result.dataUrl,
        score: calculatedScore,
        totalQuestions: settings.questions.length,
        sponsorName: settings.sponsorName,
        prizeText: settings.prizeText,
      });
      setStatusCardUrl(card);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Could not process winner photo.'
      );
    } finally {
      setPhotoBusy(false);
      setCardBusy(false);
    }
  };

  useEffect(() => {
    if (!winnerPhoto) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void generateWinnerStatusCardDataUrl({
        winnerName: participantName.trim() || 'Champion',
        winnerPhotoDataUrl: winnerPhoto,
        score: submittedEntry ? submittedEntry.score : calculatedScore,
        totalQuestions: settings.questions.length,
        sponsorName: settings.sponsorName,
        prizeText: settings.prizeText,
      }).then((url) => {
        if (!cancelled) setStatusCardUrl(url);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [participantName, winnerPhoto, calculatedScore, settings, submittedEntry]);

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!quizUnlocked) {
      setSubmitError(
        language === 'hi'
          ? 'Contest mein entry unlock karne ke liye ise apne WhatsApp Status par lagayein ya kisi ek friend/group ko share karein.'
          : 'To unlock your contest entry, please post it on your WhatsApp Status or share it with a friend/group first.'
      );
      return;
    }
    if (!allAnswered) {
      setSubmitError(
        language === 'hi'
          ? 'कृपया सभी 3 प्रश्नों के उत्तर चुनें।'
          : 'Please answer all 3 questions first.'
      );
      return;
    }
    if (participantName.trim().length < 2) {
      setSubmitError(
        language === 'hi' ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your name.'
      );
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setSubmitError(
        language === 'hi'
          ? 'कृपया सही मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid mobile number.'
      );
      return;
    }

    const rl = checkRateLimit('quiz_submit', 60_000, 3);
    if (!rl.allowed) {
      setSubmitError(
        rl.hourlyExceeded
          ? `Rate limit reached — please wait ${Math.ceil(rl.waitSeconds / 60)} min before submitting again.`
          : `Please wait ${rl.waitSeconds}s before submitting another quiz entry.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitQuizEntry({
        participantName,
        phone,
        score: calculatedScore,
        totalQuestions: settings.questions.length,
        weekTitle: settings.weekTitle,
        winnerPhoto: calculatedScore >= 2 ? winnerPhoto : '',
      });
      recordRateLimit('quiz_submit');
      setSubmittedEntry(saved);
      setEntries((prev) => [saved, ...prev]);

      if (saved.winnerPhoto && !statusCardUrl) {
        const url = await generateWinnerStatusCardDataUrl({
          winnerName: saved.participantName,
          winnerPhotoDataUrl: saved.winnerPhoto,
          score: saved.score,
          totalQuestions: saved.totalQuestions,
          sponsorName: settings.sponsorName,
          prizeText: settings.prizeText,
        });
        setStatusCardUrl(url);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save quiz entry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCard = () => {
    if (!statusCardUrl) return;
    downloadDataUrlPng(
      statusCardUrl,
      `scan-bhilai-winner-${(participantName || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
    );
  };

  const handleShareStatusCard = async () => {
    if (!statusCardUrl) return;
    setShareNote('');
    const mode = await shareStatusCardToWhatsApp(
      statusCardUrl,
      submittedEntry?.participantName || participantName || 'Champion',
      settings.sponsorName
    );
    if (mode === 'downloaded') {
      setShareNote(
        language === 'hi'
          ? 'Status Card डाउनलोड हो गया — इसे WhatsApp Status में शेयर करें!'
          : 'Status Card downloaded — open WhatsApp Status to post it!'
      );
    }
  };

  const handlePlayAgain = () => {
    setAnswers({});
    setSubmittedEntry(null);
    setSubmitError('');
    setShareNote('');
  };

  return (
    <section
      id="weekly-quiz"
      className="max-w-7xl mx-auto mt-10 px-4 sm:px-6 lg:px-8"
    >
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-lg overflow-hidden">
        {/* Sponsored By Banner Slot */}
        <div className="bg-gradient-to-r from-brand-navy via-slate-900 to-emerald-950 text-white p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center flex-shrink-0">
              <Trophy className="h-7 w-7 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-brand-navy text-[9px] font-black uppercase tracking-widest">
                  100% Free Entry
                </span>
                {settings.sponsorName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-200 text-[9px] font-black uppercase tracking-wider">
                    Sponsored By {settings.sponsorName}
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-black uppercase italic tracking-tight">
                {settings.weekTitle || 'Bhilai-Durg Weekly Quiz'}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 font-medium mt-0.5">
                {settings.sponsorBannerText || settings.prizeText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowSponsorUpi(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-[11px] uppercase tracking-wider shadow-lg whitespace-nowrap transition-all"
            >
              <QrCode className="h-4 w-4" />
              <span>Pay ₹{QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} via UPI</span>
            </button>
            <a
              href={sponsorWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-navy font-black text-[11px] uppercase tracking-wider shadow-lg whitespace-nowrap transition-all"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                Sponsor Next Week Contest ({QUIZ_SPONSOR_PRICE_LABEL})
              </span>
            </a>
          </div>
        </div>

        {/* Optional Sponsor Image Banner */}
        {settings.sponsorBannerUrl && (
          <div className="bg-slate-900 border-b border-slate-200">
            <img
              src={settings.sponsorBannerUrl}
              alt={settings.sponsorName || 'Quiz Sponsor'}
              className="w-full max-h-44 object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <div className="p-5 sm:p-8 grid lg:grid-cols-3 gap-6">
          {/* Quiz Play / Result Column */}
          <div className="lg:col-span-2 space-y-5">
            {submittedEntry ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Entry Saved to Leaderboard
                    </span>
                    <h4 className="text-2xl font-black text-brand-navy mt-1">
                      {submittedEntry.participantName} scored{' '}
                      {submittedEntry.score}/{submittedEntry.totalQuestions}!
                    </h4>
                    <p className="text-xs font-bold text-slate-600 mt-1">
                      Prize Pool: {settings.prizeText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-black text-brand-navy uppercase tracking-wider hover:bg-slate-50"
                  >
                    Play Again
                  </button>
                </div>

                {statusCardUrl && (
                  <div className="grid sm:grid-cols-2 gap-4 items-center bg-white p-4 rounded-2xl border border-emerald-100">
                    <img
                      src={statusCardUrl}
                      alt="Scan Bhilai Winner Status Card"
                      className="w-full max-w-[240px] mx-auto rounded-2xl shadow-xl border border-slate-200"
                    />
                    <div className="space-y-3">
                      <h5 className="text-sm font-black text-brand-navy uppercase">
                        Your 9:16 WhatsApp Status Card is Ready!
                      </h5>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Download or share directly to your WhatsApp Status. Once Admin approves your winner photo, it will also appear in the <strong>Wall of Winners</strong> below.
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadCard}
                        className="w-full py-3 px-4 rounded-xl bg-brand-navy text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95"
                      >
                        <Download className="h-4 w-4" /> Download Status Card
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareStatusCard()}
                        className="w-full py-3 px-4 rounded-xl bg-green-600 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-green-700"
                      >
                        <Share2 className="h-4 w-4" /> Share on WhatsApp Status
                      </button>
                      <ShareCopyButtons
                        title="Scan Bhilai Weekly Quiz Winner Card"
                        text={`${submittedEntry?.participantName || participantName || 'Champion'} scored ${submittedEntry?.score ?? calculatedScore}/${settings.questions.length} in the Scan Bhilai Weekly Quiz! Play now:`}
                        url="https://scan-bhilai.vercel.app/#weekly-quiz"
                        fileDataUrl={statusCardUrl}
                        fileName="scan-bhilai-winner-status.png"
                        className="w-full"
                      />
                      {shareNote && (
                        <p className="text-[11px] font-bold text-emerald-700">
                          {shareNote}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitQuiz} className="space-y-4">
                {!quizUnlocked ? (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400/25 border border-amber-400/50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Lock className="h-5 w-5 text-amber-800" />
                      </div>
                      <div className="space-y-1">
                        <span className="inline-block text-[10px] font-black uppercase tracking-widest text-amber-800">
                          {language === 'hi' ? '1-Step Viral Entry Unlock' : '1-Step Free Entry Unlock'}
                        </span>
                        <p className="text-sm font-bold text-slate-800 leading-snug">
                          {language === 'hi'
                            ? 'Contest mein entry unlock karne ke liye ise apne WhatsApp Status par lagayein ya kisi ek friend/group ko share karein.'
                            : 'To unlock your contest entry, post it on your WhatsApp Status or share it with a friend or group.'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={quizInviteWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => void handleViralShareUnlock(e)}
                      className="w-full py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 active:scale-[0.99] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 transition-all"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>Share / Put on WhatsApp Status</span>
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {language === 'hi'
                        ? 'Quiz Entry Unlocked! Ab aap quiz khel sakte hain.'
                        : 'Contest Entry Unlocked! Answer below to enter.'}
                    </span>
                  </div>
                )}

                <div className={`grid gap-4 transition-opacity ${!quizUnlocked ? 'opacity-60' : ''}`}>
                  {settings.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3"
                    >
                      <p className="text-sm font-black text-brand-navy">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const active = answers[q.id] === optIdx;
                          return (
                            <button
                              key={`${q.id}-${optIdx}`}
                              type="button"
                              disabled={!quizUnlocked}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all disabled:cursor-not-allowed ${
                                active
                                  ? 'bg-brand-navy text-white border-brand-navy shadow'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-green disabled:hover:border-slate-200'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Participant Details */}
                <div className={`grid sm:grid-cols-2 gap-3 pt-1 ${!quizUnlocked ? 'opacity-60' : ''}`}>
                  <input
                    required
                    disabled={!quizUnlocked}
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green focus:bg-white disabled:cursor-not-allowed"
                  />
                  <input
                    required
                    disabled={!quizUnlocked}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile Number (Private) *"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green focus:bg-white disabled:cursor-not-allowed"
                  />
                </div>

                {/* Winner Selfie / Photo Upload (shown when user answers all & scores 2+/3) */}
                {allAnswered && calculatedScore >= 2 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-amber-600" />
                        You Scored {calculatedScore}/{settings.questions.length}! Add Winner Selfie / Photo
                      </p>
                      <span className="text-[10px] font-black text-amber-700">
                        Max 400×400px (Free)
                      </span>
                    </div>

                    <input
                      ref={camInputRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleWinnerPhotoFile}
                      className="hidden"
                    />
                    <input
                      ref={galInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleWinnerPhotoFile}
                      className="hidden"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => camInputRef.current?.click()}
                        className="py-2.5 px-3 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <Camera className="h-3.5 w-3.5" /> Take Selfie
                      </button>
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => galInputRef.current?.click()}
                        className="py-2.5 px-3 rounded-xl bg-white border border-amber-300 text-amber-900 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <Upload className="h-3.5 w-3.5" /> Choose Photo
                      </button>
                    </div>

                    {photoBusy && (
                      <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Compressing & generating card...
                      </p>
                    )}

                    {winnerPhoto && !photoBusy && (
                      <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-amber-200">
                        <img
                          src={winnerPhoto}
                          alt="Winner selfie preview"
                          className="w-14 h-14 rounded-full object-cover border-2 border-amber-400"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-emerald-700 truncate">
                            {photoInfo || 'Winner photo ready'}
                          </p>
                          <p className="text-[10px] text-slate-500 font-bold">
                            9:16 WhatsApp Status Card ready on submit!
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setWinnerPhoto('');
                            setStatusCardUrl('');
                            setPhotoInfo('');
                          }}
                          className="p-1.5 rounded-full bg-slate-100 text-slate-600"
                          aria-label="Remove winner photo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {statusCardUrl && !cardBusy && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleDownloadCard}
                            className="px-3 py-2 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                          >
                            <Download className="h-3.5 w-3.5" /> Download Status Card
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShareStatusCard()}
                            className="px-3 py-2 rounded-xl bg-green-600 text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                          >
                            <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp Status
                          </button>
                        </div>
                        <ShareCopyButtons
                          title="Scan Bhilai Weekly Quiz Winner Card"
                          text={`${participantName || 'Champion'} scored ${calculatedScore}/${settings.questions.length} in the Scan Bhilai Weekly Quiz! Play now:`}
                          url="https://scan-bhilai.vercel.app/#weekly-quiz"
                          fileDataUrl={statusCardUrl}
                          fileName="scan-bhilai-winner-status.png"
                          compact
                        />
                      </div>
                    )}

                    {photoError && (
                      <p className="text-[11px] font-bold text-rose-700">{photoError}</p>
                    )}
                  </div>
                )}

                {submitError && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!quizUnlocked || submitting || photoBusy}
                  className="w-full py-4 rounded-2xl bg-brand-green hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                >
                  {!quizUnlocked
                    ? 'Share on WhatsApp Above to Unlock Entry'
                    : submitting
                      ? 'Submitting Entry...'
                      : 'Submit Free Quiz Entry'}
                </button>
              </form>
            )}
          </div>

          {/* Leaderboard & Wall of Winners Column */}
          <div className="space-y-5">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-brand-navy flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" /> Weekly Leaderboard
              </h4>
              {leaderboard.length > 0 ? (
                <div className="space-y-2">
                  {leaderboard.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-100"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-brand-navy text-white text-[10px] font-black flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {item.participantName}
                        </span>
                      </div>
                      <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {item.score}/{item.totalQuestions}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 font-medium">
                  Be the first to play this week&apos;s quiz!
                </p>
              )}
            </div>

            {/* Wall of Winners (Admin-Approved Winner Photos) */}
            <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-600" /> Wall of Winners
              </h4>
              {approvedWinners.length > 0 ? (
                <div className="grid grid-cols-3 gap-2.5">
                  {approvedWinners.slice(0, 6).map((w) => (
                    <div
                      key={`wall-${w.id}`}
                      className="bg-white rounded-xl p-2 border border-amber-200 text-center shadow-sm"
                    >
                      <img
                        src={w.winnerPhoto}
                        alt={w.participantName}
                        className="w-14 h-14 mx-auto rounded-full object-cover border-2 border-amber-400"
                      />
                      <p className="text-[10px] font-black text-brand-navy truncate mt-1.5">
                        {w.participantName}
                      </p>
                      <p className="text-[9px] font-bold text-emerald-700">
                        {w.score}/{w.totalQuestions}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-amber-900/75 font-medium">
                  Approved weekly winner photos appear here!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <UpiPaymentModal
        isOpen={showSponsorUpi}
        onClose={() => setShowSponsorUpi(false)}
        title={`Weekly Quiz Contest Sponsorship (${QUIZ_SPONSOR_PRICE_LABEL})`}
        amount={QUIZ_SPONSOR_PRICE_AMOUNT}
        note="ScanBhilai Weekly Quiz Sponsor"
        upiId={masterSettings.upiId || DEFAULT_UPI_ID}
        payeeName={masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME}
        adminPhone={masterSettings.paymentPhone || '7047100343'}
      />
    </section>
  );
};

export default WeeklyQuizSection;
