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
  Bell,
  FileText,
  Timer,
  Play,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import ShareCopyButtons from './ShareCopyButtons';
import UpiPaymentModal from './UpiPaymentModal';
import {
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  QUIZ_MAX_TIME_MS,
  QUIZ_MAX_TIME_SECONDS,
  QUIZ_SPONSOR_PRICE_AMOUNT,
  QUIZ_SPONSOR_PRICE_LABEL,
  QuizEntry,
  QuizSettings,
} from '../types';
import {
  DEFAULT_QUIZ_SETTINGS,
  checkQuizAttemptAlreadyUsed,
  fetchQuizEntries,
  fetchQuizSettings,
  formatQuizTimeSec,
  getQuizWeekKey,
  submitQuizEntry,
  submitQuizWaitlistEntry,
} from '../utils/monetizationApi';
import { saveLocalQuizRecord } from '../utils/customerStorage';
import { compressSquareImageToDataUrl } from '../utils/coverImageUpload';
import {
  downloadDataUrlPng,
  generateWinnerStatusCardDataUrl,
  shareStatusCardToWhatsApp,
} from '../utils/winnerStatusCard';
import { checkRateLimit, recordRateLimit } from '../utils/security';

const QUIZ_SHARE_UNLOCK_KEY = 'scan_bhilai_quiz_share_unlocked';
const QUIZ_ATTEMPT_LOCK_PREFIX = 'scan_bhilai_quiz_attempt_';
const QUIZ_SHARE_URL = 'https://scan-bhilai.vercel.app/#weekly-quiz';

// Pure Devanagari Hindi translations for default quiz questions & options
const DEFAULT_QUESTION_HI_MAP: Record<
  string,
  { question: string; options: string[] }
> = {
  'Which famous steel plant is Bhilai widely known for?': {
    question: 'भिलाई किस प्रसिद्ध इस्पात संयंत्र (स्टील प्लांट) के लिए जाना जाता है?',
    options: [
      'भिलाई इस्पात संयंत्र (सेल)',
      'बोकारो इस्पात संयंत्र',
      'राउरकेला इस्पात संयंत्र',
      'दुर्गापुर इस्पात संयंत्र',
    ],
  },
  'Which major commercial hub is located in the heart of Bhilai?': {
    question: 'भिलाई के मध्य में स्थित प्रमुख व्यावसायिक केंद्र कौन-सा है?',
    options: ['सिविक सेंटर', 'कनॉट प्लेस', 'एम.जी. रोड पुणे', 'पार्क स्ट्रीट'],
  },
  'Bhilai and Durg are twin cities located in which Indian state?': {
    question: 'भिलाई और दुर्ग जुड़वां शहर भारत के किस राज्य में स्थित हैं?',
    options: ['छत्तीसगढ़', 'महाराष्ट्र', 'मध्य प्रदेश', 'ओडिशा'],
  },
};

const DEFAULT_TEXT_HI_MAP: Record<string, string> = {
  'Bhilai-Durg Weekly Quiz': 'भिलाई-दुर्ग साप्ताहिक क्विज़',
  'Play free every week & share your Winner Status Card!':
    'हर सप्ताह निःशुल्क खेलें और अपना विजेता स्टेटस कार्ड शेयर करें!',
  'Winner spotlight + Sponsor Gift Voucher':
    'विजेता सम्मान और प्रायोजक उपहार वाउचर',
};

const WeeklyQuizSection: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { masterSettings } = useBusinesses();

  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_QUIZ_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [entries, setEntries] = useState<QuizEntry[]>([]);

  const [waitlistName, setWaitlistName] = useState('');
  const [waitlistWhatsapp, setWaitlistWhatsapp] = useState('');
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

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
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [quizUnlocked, setQuizUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(QUIZ_SHARE_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Precision 45-second stopwatch/countdown timer state
  const [quizStarted, setQuizStarted] = useState(false);
  const [startingQuiz, setStartingQuiz] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timeExpired, setTimeExpired] = useState(false);
  const timerStartRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const [deviceLockedEntry, setDeviceLockedEntry] = useState<QuizEntry | null>(null);

  const camInputRef = useRef<HTMLInputElement | null>(null);
  const galInputRef = useRef<HTMLInputElement | null>(null);

  const currentWeekKey = useMemo(
    () => getQuizWeekKey(settings.weekTitle),
    [settings.weekTitle]
  );

  const stopPrecisionTimer = (): number => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (timerStartRef.current === null) return elapsedMs;
    const finalMs = Math.min(
      QUIZ_MAX_TIME_MS,
      Math.max(100, Math.round(performance.now() - timerStartRef.current))
    );
    setElapsedMs(finalMs);
    return finalMs;
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // Load saved single-attempt lock for this device + week
  useEffect(() => {
    if (!settingsLoaded) return;
    try {
      const raw = localStorage.getItem(`${QUIZ_ATTEMPT_LOCK_PREFIX}${currentWeekKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as QuizEntry;
        if (parsed && typeof parsed.score === 'number') {
          setDeviceLockedEntry(parsed);
          setSubmittedEntry(parsed);
          return;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    setDeviceLockedEntry(null);
  }, [settingsLoaded, currentWeekKey]);

  const loadQuizData = async () => {
    try {
      const s = await fetchQuizSettings();
      setSettings(s);
      setSettingsLoaded(true);
      if ((s.mode || 'coming_soon') === 'live') {
        const e = await fetchQuizEntries(120);
        setEntries(e);
      }
    } catch {
      setSettingsLoaded(true);
    }
  };

  useEffect(() => {
    void loadQuizData();
  }, []);

  // Localized display helpers (maps default English strings to pure Hindi when Hindi is active)
  const displayWeekTitle = useMemo(() => {
    const raw = settings.weekTitle || 'Bhilai-Durg Weekly Quiz';
    if (!isHi) return raw;
    return DEFAULT_TEXT_HI_MAP[raw] || raw;
  }, [settings.weekTitle, isHi]);

  const displayBannerText = useMemo(() => {
    const raw = settings.sponsorBannerText || settings.prizeText;
    if (!isHi) return raw;
    return DEFAULT_TEXT_HI_MAP[raw] || raw;
  }, [settings.sponsorBannerText, settings.prizeText, isHi]);

  const displayPrizeText = useMemo(() => {
    const raw = settings.prizeText || 'Winner spotlight + Sponsor Gift Voucher';
    if (!isHi) return raw;
    return DEFAULT_TEXT_HI_MAP[raw] || raw;
  }, [settings.prizeText, isHi]);

  const displayQuestions = useMemo(() => {
    return settings.questions.map((q) => {
      if (!isHi) return q;
      const hi = DEFAULT_QUESTION_HI_MAP[q.question.trim()];
      if (!hi) return q;
      return {
        ...q,
        question: hi.question,
        options: q.options.map((opt, idx) => hi.options[idx] || opt),
      };
    });
  }, [settings.questions, isHi]);

  const sponsorPriceLabelLocalized = isHi
    ? `₹${QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} + 1 उपहार वाउचर`
    : QUIZ_SPONSOR_PRICE_LABEL;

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

  // Public Live Top-10 Leaderboard: ONLY all-correct entries for current week, fastest time first
  const leaderboard = useMemo(() => {
    return entries
      .filter((e) => {
        if (e.score !== e.totalQuestions) return false;
        if (e.weekKey) return e.weekKey === currentWeekKey;
        return e.weekTitle === settings.weekTitle;
      })
      .sort((a, b) => {
        const aTime =
          typeof a.completionTimeMs === 'number'
            ? a.completionTimeMs
            : Number.MAX_SAFE_INTEGER;
        const bTime =
          typeof b.completionTimeMs === 'number'
            ? b.completionTimeMs
            : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      })
      .slice(0, 10);
  }, [entries, currentWeekKey, settings.weekTitle]);

  const adminPhoneDigits = (masterSettings.paymentPhone || '7047100343').replace(
    /\D/g,
    ''
  );
  const sponsorWhatsappHref = `https://wa.me/91${adminPhoneDigits}?text=${encodeURIComponent(
    isHi
      ? `नमस्ते स्कैन भिलाई टीम! मैं अगले सप्ताह की भिलाई-दुर्ग साप्ताहिक क्विज़ प्रतियोगिता को प्रायोजित करना चाहता/चाहती हूँ (${sponsorPriceLabelLocalized})। कृपया उपलब्धता और भुगतान जानकारी साझा करें।`
      : `Hello Scan Bhilai Team! I want to sponsor next week's Bhilai-Durg Weekly Quiz Contest (${QUIZ_SPONSOR_PRICE_LABEL}). Please share availability & payment details.`
  )}`;

  const quizInviteMessage = isHi
    ? `स्कैन भिलाई की निःशुल्क '${displayWeekTitle}' प्रतियोगिता में भाग लें! ${
        displayPrizeText ? `इनाम: ${displayPrizeText}। ` : ''
      }केवल 3 आसान सवालों के जवाब दें और जीतें!\n${QUIZ_SHARE_URL}`
    : `Join the FREE ${displayWeekTitle} on Scan Bhilai! ${
        displayPrizeText ? `Prize: ${displayPrizeText}. ` : ''
      }Answer 3 quick questions & win!\n${QUIZ_SHARE_URL}`;
  const quizInviteWhatsappHref = `https://wa.me/?text=${encodeURIComponent(
    quizInviteMessage
  )}`;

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
          title: displayWeekTitle,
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
      setPhotoInfo(
        isHi
          ? `तैयार • ${result.width}x${result.height} पिक्सल (~${result.approxKb} KB)`
          : `Ready • ${result.width}x${result.height}px (~${result.approxKb} KB)`
      );

      // Immediately generate live 9:16 WhatsApp Status Card preview
      setCardBusy(true);
      const card = await generateWinnerStatusCardDataUrl({
        winnerName: participantName.trim() || (isHi ? 'चैंपियन' : 'Champion'),
        winnerPhotoDataUrl: result.dataUrl,
        score: calculatedScore,
        totalQuestions: settings.questions.length,
        sponsorName: settings.sponsorName,
        prizeText: displayPrizeText,
        language,
      });
      setStatusCardUrl(card);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'विजेता फोटो प्रोसेस नहीं हो सकी।'
            : 'Could not process winner photo.'
      );
    } finally {
      setPhotoBusy(false);
      setCardBusy(false);
    }
  };

  // Re-generate status card whenever name, photo, score, settings, or language changes
  useEffect(() => {
    if (!winnerPhoto) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void generateWinnerStatusCardDataUrl({
        winnerName: participantName.trim() || (isHi ? 'चैंपियन' : 'Champion'),
        winnerPhotoDataUrl: winnerPhoto,
        score: submittedEntry ? submittedEntry.score : calculatedScore,
        totalQuestions: settings.questions.length,
        sponsorName: settings.sponsorName,
        prizeText: displayPrizeText,
        language,
      }).then((url) => {
        if (!cancelled) setStatusCardUrl(url);
      });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    participantName,
    winnerPhoto,
    calculatedScore,
    settings,
    submittedEntry,
    language,
    isHi,
    displayPrizeText,
  ]);

  const handleStartQuizTimer = async () => {
    setSubmitError('');
    if (!quizUnlocked) {
      setSubmitError(
        isHi
          ? 'प्रतियोगिता शुरू करने से पहले ऊपर WhatsApp पर शेयर करके प्रवेश अनलॉक करें।'
          : 'Please share on WhatsApp above to unlock your entry before starting.'
      );
      return;
    }
    if (deviceLockedEntry) {
      setSubmitError(
        isHi
          ? 'आप इस सप्ताह का क्विज़ पहले ही खेल चुके हैं। प्रति सप्ताह केवल 1 प्रयास मान्य है।'
          : 'You have already attempted this week’s quiz. Only 1 attempt per week is allowed.'
      );
      return;
    }
    if (participantName.trim().length < 2) {
      setSubmitError(
        isHi
          ? 'टाइमर शुरू करने से पहले कृपया अपना पूरा नाम दर्ज करें।'
          : 'Please enter your full name before starting the timer.'
      );
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setSubmitError(
        isHi
          ? 'टाइमर शुरू करने से पहले कृपया सही मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid mobile number before starting the timer.'
      );
      return;
    }

    setStartingQuiz(true);
    try {
      const alreadyPlayed = await checkQuizAttemptAlreadyUsed(currentWeekKey, phone);
      if (alreadyPlayed) {
        setSubmitError(
          isHi
            ? 'इस मोबाइल नंबर से इस सप्ताह का क्विज़ पहले ही खेला जा चुका है। प्रति सप्ताह केवल 1 ही प्रयास की अनुमति है।'
            : 'This mobile number has already completed this week’s quiz. Only 1 attempt per week is allowed.'
        );
        return;
      }
      setAnswers({});
      setElapsedMs(0);
      setTimeExpired(false);
      setQuizStarted(true);
      timerStartRef.current = performance.now();
      timerIntervalRef.current = window.setInterval(() => {
        if (timerStartRef.current === null) return;
        const nextMs = Math.round(performance.now() - timerStartRef.current);
        if (nextMs >= QUIZ_MAX_TIME_MS) {
          setElapsedMs(QUIZ_MAX_TIME_MS);
          setTimeExpired(true);
          if (timerIntervalRef.current !== null) {
            window.clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
        } else {
          setElapsedMs(nextMs);
        }
      }, 30);
    } finally {
      setStartingQuiz(false);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!quizUnlocked) {
      setSubmitError(
        isHi
          ? 'प्रतियोगिता में भाग लेने के लिए इसे अपने WhatsApp स्टेटस पर लगाएं या किसी एक दोस्त/ग्रुप को शेयर करें।'
          : 'To unlock your contest entry, please post it on your WhatsApp Status or share it with a friend or group first.'
      );
      return;
    }
    if (deviceLockedEntry) {
      setSubmitError(
        isHi
          ? 'आप इस सप्ताह का क्विज़ पहले ही खेल चुके हैं।'
          : 'You have already attempted this week’s quiz.'
      );
      return;
    }
    if (!quizStarted) {
      setSubmitError(
        isHi
          ? 'कृपया पहले "क्विज़ शुरू करें (45 सेकंड टाइमर)" बटन दबाएं।'
          : 'Please click "Start 45s Quiz Timer" first.'
      );
      return;
    }
    if (!allAnswered && !timeExpired) {
      setSubmitError(
        isHi
          ? 'कृपया सभी 3 प्रश्नों के उत्तर चुनें।'
          : 'Please answer all 3 questions first.'
      );
      return;
    }
    if (participantName.trim().length < 2) {
      setSubmitError(
        isHi ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your name.'
      );
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setSubmitError(
        isHi
          ? 'कृपया सही मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid mobile number.'
      );
      return;
    }

    const rl = checkRateLimit('quiz_submit', 60_000, 3);
    if (!rl.allowed) {
      setSubmitError(
        rl.hourlyExceeded
          ? isHi
            ? `सीमा पूर्ण हो गई — कृपया पुनः सबमिट करने से पहले ${Math.ceil(rl.waitSeconds / 60)} मिनट प्रतीक्षा करें।`
            : `Rate limit reached — please wait ${Math.ceil(rl.waitSeconds / 60)} min before submitting again.`
          : isHi
            ? `कृपया अगली एंट्री भेजने से पहले ${rl.waitSeconds} सेकंड प्रतीक्षा करें।`
            : `Please wait ${rl.waitSeconds}s before submitting another quiz entry.`
      );
      return;
    }

    const finalTimeMs = timeExpired ? QUIZ_MAX_TIME_MS : stopPrecisionTimer();
    setSubmitting(true);
    try {
      const saved = await submitQuizEntry({
        participantName,
        phone,
        score: calculatedScore,
        totalQuestions: settings.questions.length,
        completionTimeMs: finalTimeMs,
        weekTitle: settings.weekTitle,
        weekKey: currentWeekKey,
        winnerPhoto: calculatedScore >= 2 ? winnerPhoto : '',
      });
      recordRateLimit('quiz_submit');
      setQuizStarted(false);
      setSubmittedEntry(saved);
      setDeviceLockedEntry(saved);
      try {
        localStorage.setItem(
          `${QUIZ_ATTEMPT_LOCK_PREFIX}${currentWeekKey}`,
          JSON.stringify({
            id: saved.id,
            participantName: saved.participantName,
            score: saved.score,
            totalQuestions: saved.totalQuestions,
            completionTimeMs: saved.completionTimeMs,
            weekTitle: saved.weekTitle,
            weekKey: saved.weekKey,
            winnerPhotoApproved: false,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
      saveLocalQuizRecord({
        id: saved.id,
        participantName: saved.participantName,
        score: saved.score,
        totalQuestions: saved.totalQuestions,
        completionTimeMs: saved.completionTimeMs,
        weekTitle: saved.weekTitle,
        weekKey: saved.weekKey,
        playedAt: new Date().toISOString(),
        sponsorName: settings.sponsorName || undefined,
        prizeText: displayPrizeText || undefined,
        winnerPhotoApproved: false,
      });
      setEntries((prev) => [saved, ...prev]);

      if (saved.winnerPhoto) {
        const url = await generateWinnerStatusCardDataUrl({
          winnerName: saved.participantName,
          winnerPhotoDataUrl: saved.winnerPhoto,
          score: saved.score,
          totalQuestions: saved.totalQuestions,
          sponsorName: settings.sponsorName,
          prizeText: displayPrizeText,
          language,
        });
        setStatusCardUrl(url);
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'QUIZ_ALREADY_ATTEMPTED') {
        setQuizStarted(false);
        setSubmitError(
          isHi
            ? 'इस मोबाइल नंबर से इस सप्ताह का क्विज़ पहले ही खेला जा चुका है। प्रति सप्ताह केवल 1 ही प्रयास की अनुमति है।'
            : 'This mobile number has already completed this week’s quiz. Only 1 attempt per week is allowed.'
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : isHi
              ? 'क्विज़ एंट्री सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।'
              : 'Could not save quiz entry. Please try again.'
        );
      }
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
      submittedEntry?.participantName || participantName || (isHi ? 'चैंपियन' : 'Champion'),
      settings.sponsorName,
      language
    );
    if (mode === 'downloaded') {
      setShareNote(
        isHi
          ? 'स्टेटस कार्ड डाउनलोड हो गया — इसे अपने WhatsApp स्टेटस पर शेयर करें!'
          : 'Status Card downloaded — open WhatsApp Status to post it!'
      );
    }
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaitlistError('');
    setWaitlistSuccess(false);

    if (waitlistName.trim().length < 2) {
      setWaitlistError(
        isHi ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your name.'
      );
      return;
    }
    if (waitlistWhatsapp.replace(/\D/g, '').length < 7) {
      setWaitlistError(
        isHi
          ? 'कृपया सही WhatsApp नंबर दर्ज करें।'
          : 'Please enter a valid WhatsApp number.'
      );
      return;
    }

    const rl = checkRateLimit('quiz_waitlist', 60_000, 3);
    if (!rl.allowed) {
      setWaitlistError(
        rl.hourlyExceeded
          ? isHi
            ? `सीमा पूर्ण हो गई — कृपया ${Math.ceil(rl.waitSeconds / 60)} मिनट बाद प्रयास करें।`
            : `Rate limit reached — please wait ${Math.ceil(rl.waitSeconds / 60)} min before trying again.`
          : isHi
            ? `कृपया ${rl.waitSeconds} सेकंड प्रतीक्षा करें।`
            : `Please wait ${rl.waitSeconds}s before submitting again.`
      );
      return;
    }

    setWaitlistSubmitting(true);
    try {
      await submitQuizWaitlistEntry({
        name: waitlistName,
        whatsapp: waitlistWhatsapp,
      });
      recordRateLimit('quiz_waitlist');
      setWaitlistName('');
      setWaitlistWhatsapp('');
      setWaitlistSuccess(true);
    } catch (err) {
      setWaitlistError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'सूचना अनुरोध सहेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
            : 'Could not save notification request. Please try again.'
      );
    } finally {
      setWaitlistSubmitting(false);
    }
  };

  const quizMode = settings.mode || 'coming_soon';

  if (!settingsLoaded || quizMode === 'off') {
    return null;
  }

  if (quizMode === 'coming_soon') {
    return (
      <section
        id="weekly-quiz"
        className="max-w-7xl mx-auto mt-10 px-4 sm:px-6 lg:px-8"
      >
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-brand-navy via-slate-900 to-emerald-950 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-amber-400 text-brand-navy text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isHi ? 'जल्द आ रहा है' : 'Coming Soon'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                  {isHi ? '100% निःशुल्क एंट्री' : '100% Free Entry'}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tight flex items-center gap-3">
                <Trophy className="h-7 w-7 text-amber-300 flex-shrink-0" />
                <span>
                  {isHi
                    ? 'भिलाई-दुर्ग साप्ताहिक क्विज़ प्रतियोगिता'
                    : 'Bhilai-Durg Weekly Quiz Contest'}
                </span>
              </h3>
              <p className="text-sm sm:text-base text-white/90 font-semibold leading-relaxed">
                {isHi
                  ? 'भिलाई-दुर्ग साप्ताहिक क्विज़ प्रतियोगिता जल्द शुरू हो रही है! शानदार इनाम जीतने के लिए तैयार रहें।'
                  : 'The Bhilai-Durg Weekly Quiz Contest is starting soon! Get ready to play free and win exciting prizes.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => setShowSponsorUpi(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-[11px] uppercase tracking-wider shadow-lg whitespace-nowrap transition-all"
              >
                <QrCode className="h-4 w-4" />
                <span>
                  {isHi
                    ? `UPI से ₹${QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} भुगतान करें`
                    : `Pay ₹${QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} via UPI`}
                </span>
              </button>
              <a
                href={sponsorWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-navy font-black text-[11px] tracking-wide shadow-lg transition-all"
              >
                <MessageCircle className="h-4 w-4 flex-shrink-0" />
                <span>
                  {isHi
                    ? 'अगले सप्ताह की क्विज़ प्रायोजित करें (Sponsor Launch Contest - ₹1,500 + 1 Gift Voucher)'
                    : `Sponsor Launch Contest (${QUIZ_SPONSOR_PRICE_LABEL})`}
                </span>
              </a>
            </div>
          </div>

          {/* Clear Fixed Prize Count Rule Banner (Hindi + English) */}
          <div className="bg-amber-400 text-brand-navy px-5 sm:px-8 py-3 border-b border-amber-500/40 text-center">
            <p className="text-xs sm:text-sm font-black leading-snug">
              <Trophy className="inline h-4 w-4 mr-1.5 -mt-0.5" />
              इस सप्ताह केवल Top 3 सबसे तेज़ सही जवाब देने वालों को ही स्पॉन्सर की तरफ़ से इनाम मिलेगा (Only Top 3 Fastest All-Correct entries win).
            </p>
          </div>

          <div className="p-6 sm:p-8 bg-gradient-to-br from-amber-50/60 via-white to-emerald-50/50">
            <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-black text-brand-navy">
                    {isHi ? 'सूचना पाएं' : 'Notify Me'}
                  </h4>
                  <p className="text-xs sm:text-sm font-medium text-slate-600">
                    {isHi
                      ? 'क्विज़ शुरू होते ही WhatsApp पर सबसे पहले सूचना पाने के लिए अपना नाम और नंबर दर्ज करें।'
                      : 'Enter your name and WhatsApp number to get notified as soon as the contest goes live.'}
                  </p>
                </div>
              </div>

              {waitlistSuccess ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3.5 flex items-center gap-2.5 text-emerald-800 text-xs sm:text-sm font-bold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                  <span>
                    {isHi
                      ? 'धन्यवाद! क्विज़ शुरू होते ही हम आपको WhatsApp पर सूचना देंगे।'
                      : "You're on the list! We'll message you on WhatsApp when the quiz launches."}
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleWaitlistSubmit}
                  className="grid sm:grid-cols-3 gap-3 items-center"
                >
                  <input
                    required
                    type="text"
                    value={waitlistName}
                    onChange={(e) => setWaitlistName(e.target.value)}
                    placeholder={isHi ? 'आपका नाम *' : 'Your Name *'}
                    maxLength={80}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green focus:bg-white"
                  />
                  <input
                    required
                    type="tel"
                    value={waitlistWhatsapp}
                    onChange={(e) => setWaitlistWhatsapp(e.target.value)}
                    placeholder={isHi ? 'WhatsApp नंबर *' : 'WhatsApp Number *'}
                    maxLength={20}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={waitlistSubmitting}
                    className="w-full py-3 px-4 rounded-xl bg-brand-green hover:bg-emerald-600 text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 disabled:opacity-60 transition-all"
                  >
                    {waitlistSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Bell className="h-4 w-4" />
                    )}
                    <span>
                      {waitlistSubmitting
                        ? isHi
                          ? 'सहेजा जा रहा है...'
                          : 'Saving...'
                        : isHi
                          ? 'सूचना पाएं'
                          : 'Notify Me'}
                    </span>
                  </button>
                </form>
              )}

              {waitlistError && (
                <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
                  {waitlistError}
                </p>
              )}
            </div>
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-brand-navy underline underline-offset-4 transition-colors"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Contest Rules / नियम व शर्तें</span>
              </button>
            </div>
          </div>
        </div>

        <UpiPaymentModal
          isOpen={showSponsorUpi}
          onClose={() => setShowSponsorUpi(false)}
          title={
            isHi
              ? `साप्ताहिक क्विज़ प्रायोजन (${sponsorPriceLabelLocalized})`
              : `Weekly Quiz Contest Sponsorship (${QUIZ_SPONSOR_PRICE_LABEL})`
          }
          amount={QUIZ_SPONSOR_PRICE_AMOUNT}
          note={
            isHi
              ? 'स्कैन भिलाई साप्ताहिक क्विज़ प्रायोजन'
              : 'ScanBhilai Weekly Quiz Sponsor'
          }
          upiId={masterSettings.upiId || DEFAULT_UPI_ID}
          payeeName={masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME}
          adminPhone={masterSettings.paymentPhone || '7047100343'}
        />

        {showRulesModal && (
          <div
            className="fixed inset-0 z-[2250] bg-brand-navy/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowRulesModal(false)}
          >
            <div
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 relative max-h-[88vh] overflow-y-auto space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                aria-label="Close contest rules"
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2.5 pr-8">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <h4 className="text-lg font-black text-brand-navy">
                  {isHi ? 'प्रतियोगिता के नियम व शर्तें' : 'Weekly Quiz Contest Rules'}
                </h4>
              </div>
              <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                {isHi ? (
                  <>
                    <li><strong>100% निःशुल्क एंट्री:</strong> इस साप्ताहिक क्विज़ में भाग लेने का कोई शुल्क नहीं है। यह केवल स्थानीय ज्ञान पर आधारित प्रतियोगिता है।</li>
                    <li><strong>केवल Top 3 विजेता:</strong> इस सप्ताह केवल Top 3 सबसे तेज़ सही जवाब देने वालों को ही स्पॉन्सर की तरफ़ से इनाम मिलेगा।</li>
                    <li><strong>45 सेकंड स्पीड टाइमर:</strong> क्विज़ शुरू होते ही 45 सेकंड का सटीक टाइमर (सेकंड + मिलीसेकंड) चलता है। सभी सही उत्तरों के साथ सबसे कम समय लेने वाले टॉप में रैंक होंगे।</li>
                    <li><strong>सिंगल अटेम्प्ट लॉक:</strong> एक डिवाइस / मोबाइल नंबर से एक सप्ताह के क्विज़ में केवल 1 बार भाग लेने की अनुमति है।</li>
                    <li><strong>एंट्री अनलॉक:</strong> प्रतियोगिता शुरू करने के लिए इसे अपने WhatsApp स्टेटस पर लगाना या किसी 1 दोस्त/ग्रुप को शेयर करना आवश्यक है।</li>
                    <li><strong>निष्पक्ष खेल व फोटो:</strong> विजेता फोटो Admin approval के बाद दिखेगी। फर्जी/डुप्लीकेट एंट्री पर डिसक्वालिफिकेशन होगा; Admin का निर्णय अंतिम होगा।</li>
                  </>
                ) : (
                  <>
                    <li><strong>100% Free Entry:</strong> There is no entry fee. This is a free, skill-based local knowledge contest.</li>
                    <li><strong>Fixed Top 3 Winners:</strong> Only the Top 3 Fastest All-Correct entries each week win sponsor prizes.</li>
                    <li><strong>45s Precision Timer:</strong> A live 45-second stopwatch records exact completion time (seconds + milliseconds) for transparent ranking.</li>
                    <li><strong>Single Attempt Lock:</strong> Only 1 attempt per device and mobile number is permitted per week to prevent cheating.</li>
                    <li><strong>Entry Unlock:</strong> Sharing the contest once on WhatsApp Status or with a friend/group unlocks weekly participation.</li>
                    <li><strong>Fair Play &amp; Photos:</strong> Winner photos appear strictly after Admin approval. Fake/duplicate entries are disqualified; Admin&apos;s decision is final.</li>
                  </>
                )}
              </ul>
              <p className="text-[11px] font-bold text-slate-500 pt-2 border-t border-slate-100">
                {isHi
                  ? 'सहायता / शिकायत संपर्क: scanbhilai@gmail.com'
                  : 'Support / Grievance Contact: scanbhilai@gmail.com'}
              </p>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="w-full py-3 rounded-xl bg-brand-navy text-white font-black text-xs uppercase tracking-wider hover:opacity-95"
              >
                {isHi ? 'समझ गया / बंद करें' : 'Got It / Close'}
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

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
                  {isHi ? '100% निःशुल्क एंट्री' : '100% Free Entry'}
                </span>
                {settings.sponsorName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-200 text-[9px] font-black uppercase tracking-wider">
                    {isHi
                      ? `प्रायोजक: ${settings.sponsorName}`
                      : `Sponsored By ${settings.sponsorName}`}
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-black uppercase italic tracking-tight">
                {isHi
                  ? `${displayWeekTitle} (100% निःशुल्क एंट्री)`
                  : displayWeekTitle}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 font-medium mt-0.5">
                {displayBannerText}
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
              <span>
                {isHi
                  ? `UPI से ₹${QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} भुगतान करें`
                  : `Pay ₹${QUIZ_SPONSOR_PRICE_AMOUNT.toLocaleString('en-IN')} via UPI`}
              </span>
            </button>
            <a
              href={sponsorWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-navy font-black text-[11px] uppercase tracking-wider shadow-lg whitespace-nowrap transition-all"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                {isHi
                  ? `अगले सप्ताह की क्विज़ प्रायोजित करें (${sponsorPriceLabelLocalized})`
                  : `Sponsor Next Week Contest (${QUIZ_SPONSOR_PRICE_LABEL})`}
              </span>
            </a>
          </div>
        </div>

        {/* Clear Fixed Prize Count Rule Banner (Hindi + English) */}
        <div className="bg-amber-400 text-brand-navy px-5 sm:px-8 py-3 border-b border-amber-500/40 text-center">
          <p className="text-xs sm:text-sm font-black leading-snug">
            <Trophy className="inline h-4 w-4 mr-1.5 -mt-0.5" />
            इस सप्ताह केवल Top 3 सबसे तेज़ सही जवाब देने वालों को ही स्पॉन्सर की तरफ़ से इनाम मिलेगा (Only Top 3 Fastest All-Correct entries win).
          </p>
        </div>

        {/* Optional Sponsor Image Banner */}
        {settings.sponsorBannerUrl && (
          <div className="bg-slate-900 border-b border-slate-200">
            <img
              src={settings.sponsorBannerUrl}
              alt={settings.sponsorName || (isHi ? 'क्विज़ प्रायोजक' : 'Quiz Sponsor')}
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
                      <CheckCircle2 className="h-4 w-4" />{' '}
                      {isHi
                        ? 'आपकी एंट्री लीडरबोर्ड में सहेजी गई'
                        : 'Entry Saved to Leaderboard'}
                    </span>
                    <h4 className="text-2xl font-black text-brand-navy mt-1">
                      {isHi
                        ? `${submittedEntry.participantName} ने ${submittedEntry.totalQuestions} में से ${submittedEntry.score} अंक प्राप्त किए!`
                        : `${submittedEntry.participantName} scored ${submittedEntry.score}/${submittedEntry.totalQuestions}!`}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {typeof submittedEntry.completionTimeMs === 'number' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-navy text-white text-xs font-black font-mono">
                          <Timer className="h-3.5 w-3.5 text-amber-300" />
                          {formatQuizTimeSec(submittedEntry.completionTimeMs, 'sec')}
                        </span>
                      )}
                      {submittedEntry.score === submittedEntry.totalQuestions ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isHi
                            ? 'सभी सही — लाइव टॉप 10 लीडरबोर्ड में शामिल!'
                            : 'All Correct — Ranked on Live Top 10!'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-200 text-slate-700 text-[11px] font-bold">
                          {isHi
                            ? 'लीडरबोर्ड के लिए सभी उत्तर सही होना ज़रूरी है'
                            : 'All answers must be correct to qualify for Top 10'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-600 mt-2">
                      {isHi
                        ? `इनाम: ${displayPrizeText}`
                        : `Prize Pool: ${displayPrizeText}`}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-[11px] font-black text-emerald-800">
                    <Lock className="h-3.5 w-3.5" />
                    {isHi
                      ? '1 प्रयास प्रति सप्ताह पूरा हुआ'
                      : '1 Attempt Per Week Completed'}
                  </span>
                </div>

                {statusCardUrl && (
                  <div className="grid sm:grid-cols-2 gap-4 items-center bg-white p-4 rounded-2xl border border-emerald-100">
                    <img
                      src={statusCardUrl}
                      alt={
                        isHi
                          ? 'स्कैन भिलाई विजेता स्टेटस कार्ड'
                          : 'Scan Bhilai Winner Status Card'
                      }
                      className="w-full max-w-[240px] mx-auto rounded-2xl shadow-xl border border-slate-200"
                    />
                    <div className="space-y-3">
                      <h5 className="text-sm font-black text-brand-navy uppercase">
                        {isHi
                          ? 'आपका 9:16 WhatsApp स्टेटस कार्ड तैयार है!'
                          : 'Your 9:16 WhatsApp Status Card is Ready!'}
                      </h5>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {isHi ? (
                          <>
                            इसे डाउनलोड करें या सीधे अपने WhatsApp स्टेटस पर शेयर करें। व्यवस्थापक (एडमिन) द्वारा स्वीकृत होते ही आपकी फोटो नीचे <strong>विजेताओं की दीवार</strong> में भी दिखेगी।
                          </>
                        ) : (
                          <>
                            Download or share directly to your WhatsApp Status. Once Admin approves your winner photo, it will also appear in the <strong>Wall of Winners</strong> below.
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadCard}
                        className="w-full py-3 px-4 rounded-xl bg-brand-navy text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95"
                      >
                        <Download className="h-4 w-4" />{' '}
                        {isHi ? 'स्टेटस कार्ड डाउनलोड करें' : 'Download Status Card'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareStatusCard()}
                        className="w-full py-3 px-4 rounded-xl bg-green-600 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-green-700"
                      >
                        <Share2 className="h-4 w-4" />{' '}
                        {isHi
                          ? 'WhatsApp स्टेटस पर लगाएं / शेयर करें'
                          : 'Share on WhatsApp Status'}
                      </button>
                      <ShareCopyButtons
                        title={
                          isHi
                            ? 'स्कैन भिलाई साप्ताहिक क्विज़ विजेता कार्ड'
                            : 'Scan Bhilai Weekly Quiz Winner Card'
                        }
                        text={
                          isHi
                            ? `${submittedEntry?.participantName || participantName || 'चैंपियन'} ने स्कैन भिलाई साप्ताहिक क्विज़ में ${settings.questions.length} में से ${submittedEntry?.score ?? calculatedScore} अंक पाए! अभी खेलें:`
                            : `${submittedEntry?.participantName || participantName || 'Champion'} scored ${submittedEntry?.score ?? calculatedScore}/${settings.questions.length} in the Scan Bhilai Weekly Quiz! Play now:`
                        }
                        url={QUIZ_SHARE_URL}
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
                          {isHi
                            ? 'निःशुल्क प्रवेश खोलने का आसान चरण'
                            : '1-Step Free Entry Unlock'}
                        </span>
                        <p className="text-sm font-bold text-slate-800 leading-snug">
                          {isHi
                            ? 'प्रतियोगिता में भाग लेने के लिए इसे अपने WhatsApp स्टेटस पर लगाएं या किसी एक दोस्त/ग्रुप को शेयर करें।'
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
                      <span>
                        {isHi
                          ? 'WhatsApp स्टेटस पर लगाएं / शेयर करें'
                          : 'Share / Put on WhatsApp Status'}
                      </span>
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {isHi
                        ? 'प्रवेश खुल गया है! अब आप नीचे दिए सवालों के जवाब देकर खेल सकते हैं।'
                        : 'Contest Entry Unlocked! Answer below to enter.'}
                    </span>
                  </div>
                )}

                {/* Step 2: Participant Details + Start 45s Precision Timer */}
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    !quizUnlocked
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : quizStarted
                        ? 'bg-brand-navy text-white border-brand-navy'
                        : 'bg-sky-50 border-sky-200'
                  }`}
                >
                  {!quizStarted ? (
                    <>
                      <p className="text-xs font-black uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
                        <Timer className="h-4 w-4 text-sky-600" />
                        {isHi
                          ? `चरण 2: नाम और नंबर भरें, फिर ${QUIZ_MAX_TIME_SECONDS} सेकंड का स्पीड टाइमर शुरू करें (प्रति सप्ताह 1 प्रयास)`
                          : `Step 2: Enter details & Start ${QUIZ_MAX_TIME_SECONDS}s Speed Timer (1 Attempt / Week)`}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          required
                          disabled={!quizUnlocked}
                          type="text"
                          value={participantName}
                          onChange={(e) => setParticipantName(e.target.value)}
                          placeholder={isHi ? 'आपका पूरा नाम *' : 'Your Full Name *'}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green disabled:cursor-not-allowed"
                        />
                        <input
                          required
                          disabled={!quizUnlocked}
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={
                            isHi ? 'मोबाइल नंबर (गोपनीय) *' : 'Mobile Number (Private) *'
                          }
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-brand-green disabled:cursor-not-allowed"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!quizUnlocked || startingQuiz}
                        onClick={() => void handleStartQuizTimer()}
                        className="w-full py-3.5 px-4 rounded-xl bg-brand-navy hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                      >
                        {startingQuiz ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Play className="h-4 w-4 fill-amber-300 text-amber-300" />
                        )}
                        <span>
                          {startingQuiz
                            ? isHi
                              ? 'जाँचा जा रहा है...'
                              : 'Checking Attempt Lock...'
                            : isHi
                              ? `क्विज़ शुरू करें (${QUIZ_MAX_TIME_SECONDS} सेकंड टाइमर)`
                              : `Start Quiz (${QUIZ_MAX_TIME_SECONDS}s Speed Timer)`}
                        </span>
                      </button>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
                          <Timer className="h-4 w-4" />
                          {timeExpired
                            ? isHi
                              ? 'समय समाप्त!'
                              : "Time's Up!"
                            : isHi
                              ? 'स्पीड टाइमर चालू है'
                              : 'Speed Timer Running'}
                        </span>
                        <div className="flex items-center gap-3 font-mono">
                          <span className="px-2.5 py-1 rounded-lg bg-white/15 text-white text-sm font-black">
                            {(elapsedMs / 1000).toFixed(2)}s
                          </span>
                          <span
                            className={`text-xs font-black ${
                              QUIZ_MAX_TIME_MS - elapsedMs <= 8000
                                ? 'text-rose-400'
                                : QUIZ_MAX_TIME_MS - elapsedMs <= 15000
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                            }`}
                          >
                            {((Math.max(0, QUIZ_MAX_TIME_MS - elapsedMs)) / 1000).toFixed(2)}s{' '}
                            {isHi ? 'शेष' : 'left'}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-75 rounded-full ${
                            QUIZ_MAX_TIME_MS - elapsedMs <= 8000
                              ? 'bg-rose-500'
                              : QUIZ_MAX_TIME_MS - elapsedMs <= 15000
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, ((QUIZ_MAX_TIME_MS - elapsedMs) / QUIZ_MAX_TIME_MS) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                      {timeExpired && (
                        <p className="text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                          {isHi
                            ? '45 सेकंड पूरे हो गए। अब नीचे "जमा करें" दबाकर अपना प्रयास सेव करें।'
                            : '45 seconds reached. Click Submit below to record your attempt.'}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Questions (locked & dimmed until timer starts for 100% fair timing) */}
                <div
                  className={`grid gap-4 transition-opacity ${
                    !quizStarted ? 'opacity-50 pointer-events-none select-none' : ''
                  }`}
                >
                  {displayQuestions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3"
                    >
                      <p className="text-sm font-black text-brand-navy">
                        {qIdx + 1}. {quizStarted ? q.question : isHi ? 'टाइमर शुरू होने पर सवाल दिखेगा...' : 'Question unlocks when timer starts...'}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const active = answers[q.id] === optIdx;
                          return (
                            <button
                              key={`${q.id}-${optIdx}`}
                              type="button"
                              disabled={!quizStarted || timeExpired}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all disabled:cursor-not-allowed ${
                                active
                                  ? 'bg-brand-navy text-white border-brand-navy shadow'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-green disabled:hover:border-slate-200'
                              }`}
                            >
                              {quizStarted ? opt : '••••••'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Winner Selfie / Photo Upload (shown when user answers all & scores 2+/3) */}
                {allAnswered && calculatedScore >= 2 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-amber-600" />
                        {isHi
                          ? `बधाई हो! आपका स्कोर ${settings.questions.length} में से ${calculatedScore} है — विजेता फोटो जोड़ें`
                          : `You Scored ${calculatedScore}/${settings.questions.length}! Add Winner Selfie / Photo`}
                      </p>
                      <span className="text-[10px] font-black text-amber-700">
                        {isHi ? 'अधिकतम 400×400 (निःशुल्क)' : 'Max 400×400px (Free)'}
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
                        <Camera className="h-3.5 w-3.5" />{' '}
                        {isHi ? 'सेल्फी लें' : 'Take Selfie'}
                      </button>
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => galInputRef.current?.click()}
                        className="py-2.5 px-3 rounded-xl bg-white border border-amber-300 text-amber-900 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <Upload className="h-3.5 w-3.5" />{' '}
                        {isHi ? 'गैलरी से फोटो चुनें' : 'Choose Photo'}
                      </button>
                    </div>

                    {photoBusy && (
                      <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />{' '}
                        {isHi
                          ? 'फोटो तैयार और स्टेटस कार्ड बन रहा है...'
                          : 'Compressing & generating card...'}
                      </p>
                    )}

                    {winnerPhoto && !photoBusy && (
                      <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-amber-200">
                        <img
                          src={winnerPhoto}
                          alt={isHi ? 'विजेता सेल्फी पूर्वावलोकन' : 'Winner selfie preview'}
                          className="w-14 h-14 rounded-full object-cover border-2 border-amber-400"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-emerald-700 truncate">
                            {photoInfo ||
                              (isHi ? 'विजेता फोटो तैयार है' : 'Winner photo ready')}
                          </p>
                          <p className="text-[10px] text-slate-500 font-bold">
                            {isHi
                              ? 'सबमिट करते ही आपका 9:16 WhatsApp स्टेटस कार्ड तैयार हो जाएगा!'
                              : '9:16 WhatsApp Status Card ready on submit!'}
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
                          aria-label={isHi ? 'विजेता फोटो हटाएं' : 'Remove winner photo'}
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
                            <Download className="h-3.5 w-3.5" />{' '}
                            {isHi
                              ? 'स्टेटस कार्ड डाउनलोड करें'
                              : 'Download Status Card'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShareStatusCard()}
                            className="px-3 py-2 rounded-xl bg-green-600 text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                          >
                            <Share2 className="h-3.5 w-3.5" />{' '}
                            {isHi
                              ? 'WhatsApp स्टेटस पर लगाएं / शेयर करें'
                              : 'Share on WhatsApp Status'}
                          </button>
                        </div>
                        <ShareCopyButtons
                          title={
                            isHi
                              ? 'स्कैन भिलाई साप्ताहिक क्विज़ विजेता कार्ड'
                              : 'Scan Bhilai Weekly Quiz Winner Card'
                          }
                          text={
                            isHi
                              ? `${participantName || 'चैंपियन'} ने स्कैन भिलाई साप्ताहिक क्विज़ में ${settings.questions.length} में से ${calculatedScore} अंक पाए! अभी खेलें:`
                              : `${participantName || 'Champion'} scored ${calculatedScore}/${settings.questions.length} in the Scan Bhilai Weekly Quiz! Play now:`
                          }
                          url={QUIZ_SHARE_URL}
                          fileDataUrl={statusCardUrl}
                          fileName="scan-bhilai-winner-status.png"
                          compact
                        />
                      </div>
                    )}

                    {photoError && (
                      <p className="text-[11px] font-bold text-rose-700">
                        {photoError}
                      </p>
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
                  disabled={!quizUnlocked || !quizStarted || submitting || photoBusy || (!allAnswered && !timeExpired)}
                  className="w-full py-4 rounded-2xl bg-brand-green hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                >
                  {!quizUnlocked
                    ? isHi
                      ? 'प्रवेश खोलने के लिए ऊपर WhatsApp पर शेयर करें'
                      : 'Share on WhatsApp Above to Unlock Entry'
                    : !quizStarted
                      ? isHi
                        ? `ऊपर "${QUIZ_MAX_TIME_SECONDS} सेकंड टाइमर" से क्विज़ शुरू करें`
                        : `Start the ${QUIZ_MAX_TIME_SECONDS}s Timer Above to Play`
                      : submitting
                        ? isHi
                          ? 'एंट्री भेजी जा रही है...'
                          : 'Submitting Entry...'
                        : isHi
                          ? `निःशुल्क क्विज़ एंट्री जमा करें (${(elapsedMs / 1000).toFixed(2)}s)`
                          : `Submit Free Quiz Entry (${(elapsedMs / 1000).toFixed(2)}s)`}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Wall of Winners */}
          <div className="space-y-5">
            {/* Wall of Winners (Admin-Approved Winner Photos) */}
            <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-600" />{' '}
                {isHi ? 'विजेताओं की दीवार' : 'Wall of Winners'}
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
                  {isHi
                    ? 'स्वीकृत साप्ताहिक विजेताओं की फोटो यहां दिखाई जाती हैं!'
                    : 'Approved weekly winner photos appear here!'}
                </p>
              )}
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs text-slate-600 font-medium">
              <p className="font-black text-brand-navy uppercase tracking-wider flex items-center gap-1.5">
                <Timer className="h-4 w-4 text-emerald-600" />
                {isHi ? 'पारदर्शी नियम' : 'Fair Play & Timing'}
              </p>
              <p>
                {isHi
                  ? 'अधिकतम समय सीमा 45 सेकंड है। सभी सही उत्तरों के साथ सबसे कम समय लेने वाले Top 3 प्रतिभागियों को इनाम मिलता है।'
                  : '45-second max limit. Only all-correct entries rank below — fastest 3 times win sponsor prizes.'}
              </p>
            </div>
          </div>
        </div>

        {/* Public Live Top 10 Leaderboard Table (All-Correct Fastest Entries Only) */}
        <div className="px-5 sm:px-8 pb-6 sm:pb-8">
          <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-brand-navy text-white flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm sm:text-base font-black uppercase tracking-wider flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-300" />
                {isHi ? 'लाइव टॉप 10 लीडरबोर्ड' : 'Live Top 10 Leaderboard'}
              </h4>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full">
                {isHi
                  ? 'केवल सभी सही उत्तर • सबसे तेज़ समय ऊपर'
                  : 'All-Correct Only • Fastest Time First'}
              </span>
            </div>

            {leaderboard.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 w-20">{isHi ? 'रैंक' : 'Rank'}</th>
                      <th className="py-3 px-4">{isHi ? 'प्रतिभागी का नाम' : 'Participant Name'}</th>
                      <th className="py-3 px-4">{isHi ? 'स्कोर' : 'Score'}</th>
                      <th className="py-3 px-4 text-right">{isHi ? 'समय' : 'Exact Time'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {leaderboard.map((item, idx) => {
                      const rank = idx + 1;
                      const isTop3 = rank <= 3;
                      return (
                        <tr
                          key={item.id}
                          className={isTop3 ? 'bg-amber-50/70' : 'bg-white'}
                        >
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-black ${
                                rank === 1
                                  ? 'bg-amber-400 text-brand-navy shadow-sm'
                                  : rank === 2
                                    ? 'bg-slate-300 text-brand-navy'
                                    : rank === 3
                                      ? 'bg-orange-300 text-brand-navy'
                                      : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {rank}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs sm:text-sm font-black text-brand-navy">
                                {item.participantName}
                              </span>
                              {isTop3 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400/90 text-brand-navy text-[9px] font-black uppercase tracking-wider">
                                  {isHi ? 'इनाम विजेता' : 'Prize Winner'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                              {item.score}/{item.totalQuestions} ✓
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm font-black text-brand-navy whitespace-nowrap">
                            {formatQuizTimeSec(item.completionTimeMs, 'sec')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-slate-500 font-semibold py-8 px-4 text-center">
                {isHi
                  ? 'अभी तक कोई 100% सही एंट्री नहीं हुई है — सबसे तेज़ सभी सही जवाब देकर #1 रैंक पाएं!'
                  : 'No all-correct entries yet this week — be the fastest to answer all questions correctly and take #1!'}
              </p>
            )}
          </div>
        </div>

        <div className="px-5 sm:px-8 py-3 bg-slate-50 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-brand-navy underline underline-offset-4 transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Contest Rules / नियम व शर्तें</span>
          </button>
        </div>
      </div>
      <UpiPaymentModal
        isOpen={showSponsorUpi}
        onClose={() => setShowSponsorUpi(false)}
        title={
          isHi
            ? `साप्ताहिक क्विज़ प्रायोजन (${sponsorPriceLabelLocalized})`
            : `Weekly Quiz Contest Sponsorship (${QUIZ_SPONSOR_PRICE_LABEL})`
        }
        amount={QUIZ_SPONSOR_PRICE_AMOUNT}
        note={
          isHi
            ? 'स्कैन भिलाई साप्ताहिक क्विज़ प्रायोजन'
            : 'ScanBhilai Weekly Quiz Sponsor'
        }
        upiId={masterSettings.upiId || DEFAULT_UPI_ID}
        payeeName={masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME}
        adminPhone={masterSettings.paymentPhone || '7047100343'}
      />

      {showRulesModal && (
        <div
          className="fixed inset-0 z-[2250] bg-brand-navy/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowRulesModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 relative max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              aria-label="Close contest rules"
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5 pr-8">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <h4 className="text-lg font-black text-brand-navy">
                {isHi ? 'प्रतियोगिता के नियम व शर्तें' : 'Weekly Quiz Contest Rules'}
              </h4>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
              {isHi ? (
                <>
                  <li><strong>100% निःशुल्क एंट्री:</strong> इस साप्ताहिक क्विज़ में भाग लेने का कोई शुल्क नहीं है। यह केवल स्थानीय ज्ञान पर आधारित प्रतियोगिता है।</li>
                  <li><strong>केवल Top 3 विजेता:</strong> इस सप्ताह केवल Top 3 सबसे तेज़ सही जवाब देने वालों को ही स्पॉन्सर की तरफ़ से इनाम मिलेगा।</li>
                  <li><strong>45 सेकंड स्पीड टाइमर:</strong> क्विज़ शुरू होते ही 45 सेकंड का सटीक टाइमर (सेकंड + मिलीसेकंड) चलता है। सभी सही उत्तरों के साथ सबसे कम समय लेने वाले टॉप में रैंक होंगे।</li>
                  <li><strong>सिंगल अटेम्प्ट लॉक:</strong> एक डिवाइस / मोबाइल नंबर से एक सप्ताह के क्विज़ में केवल 1 बार भाग लेने की अनुमति है।</li>
                  <li><strong>एंट्री अनलॉक:</strong> प्रतियोगिता शुरू करने के लिए इसे अपने WhatsApp स्टेटस पर लगाना या किसी 1 दोस्त/ग्रुप को शेयर करना आवश्यक है।</li>
                  <li><strong>निष्पक्ष खेल व फोटो:</strong> विजेता फोटो Admin approval के बाद दिखेगी। फर्जी/डुप्लीकेट एंट्री पर डिसक्वालिफिकेशन होगा; Admin का निर्णय अंतिम होगा।</li>
                </>
              ) : (
                <>
                  <li><strong>100% Free Entry:</strong> There is no entry fee. This is a free, skill-based local knowledge contest.</li>
                  <li><strong>Fixed Top 3 Winners:</strong> Only the Top 3 Fastest All-Correct entries each week win sponsor prizes.</li>
                  <li><strong>45s Precision Timer:</strong> A live 45-second stopwatch records exact completion time (seconds + milliseconds) for transparent ranking.</li>
                  <li><strong>Single Attempt Lock:</strong> Only 1 attempt per device and mobile number is permitted per week to prevent cheating.</li>
                  <li><strong>Entry Unlock:</strong> Sharing the contest once on WhatsApp Status or with a friend/group unlocks weekly participation.</li>
                  <li><strong>Fair Play &amp; Photos:</strong> Winner photos appear strictly after Admin approval. Fake/duplicate entries are disqualified; Admin&apos;s decision is final.</li>
                </>
              )}
            </ul>
            <p className="text-[11px] font-bold text-slate-500 pt-2 border-t border-slate-100">
              {isHi
                ? 'सहायता / शिकायत संपर्क: scanbhilai@gmail.com'
                : 'Support / Grievance Contact: scanbhilai@gmail.com'}
            </p>
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="w-full py-3 rounded-xl bg-brand-navy text-white font-black text-xs uppercase tracking-wider hover:opacity-95"
            >
              {isHi ? 'समझ गया / बंद करें' : 'Got It / Close'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default WeeklyQuizSection;
