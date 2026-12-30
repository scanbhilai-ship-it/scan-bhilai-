import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import {
  useBusinesses,
  slugifyBusinessId,
  getOneYearFromToday,
  getDaysFromToday,
} from '../context/BusinessContext';
import {
  MAIN_CATEGORIES,
  getSubcategoriesForCategory,
  normalizeCategoryId,
} from '../data/categories';
import {
  LayoutDashboard,
  Store,
  QrCode,
  CheckCircle,
  XCircle,
  ShieldCheck,
  AlertCircle,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Download,
  ExternalLink,
  LogOut,
  Search,
  UploadCloud,
  Copy,
  X,
  IndianRupee,
  BadgeCheck,
  MessageCircle,
  Clock,
  AlertTriangle,
  Crown,
  Inbox,
  Trophy,
  Languages,
  Calendar,
} from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Business,
  BusinessPlan,
  BusinessStats,
  BillingCycle,
  StoredBillingCycle,
  BILLING_CYCLE_DAYS,
  PaymentStatus,
  PLAN_PRICES,
  PLAN_CYCLE_PRICES,
  VERIFIED_BADGE_ADDON_PRICE,
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  getCycleFromAmount,
  getCycleShortLabel,
} from '../types';
import { getPublicSiteOrigin } from '../utils/siteUrl';
import {
  isRealUtrRef,
  normalizeUtr,
  recordUsedUtr,
} from '../utils/utrProtection';
import {
  buildAdminWhatsAppMessage,
  buildWhatsAppLink,
  daysRemaining,
  getBusinessDateRange,
  isBusinessExpired,
  isBusinessExpiringSoon,
  parseGalleryTextarea,
} from '../utils/planFeatures';
import {
  FREE_TRIAL_DAYS,
  FREE_TRIAL_RENEW_REF,
  recordFreeTrialCooldown,
} from '../utils/freeTrialCooldown';
import { fetchAllBusinessStats } from '../utils/leadTracker';
import { downloadPromoPoster } from '../utils/promoPoster';
import AdminPlatformTabs from '../components/AdminPlatformTabs';
import { AdminLeadsTab, AdminQuizTab } from '../components/AdminMonetizationTabs';
import {
  downloadKnownFirestoreBackup,
  BackupResult,
  BACKUP_KNOWN_ROOT_COLLECTIONS,
  BACKUP_KNOWN_SUBCOLLECTIONS,
  BACKUP_LIMITATIONS,
} from '../utils/adminBackup';

const DEFAULT_FORM = {
  name: '',
  customId: '',
  category: 'hotels_dining',
  subcategory: '',
  phone: '7047100343',
  whatsapp: '7047100343',
  address: 'Bhilai, CG',
  timings: '10:00 AM - 9:00 PM',
  location: 'https://maps.google.com/?q=Bhilai',
  description: '',
  descriptionHi: '',
  offerTitle: 'Smart QR Discount',
  offerBadge: '-10%',
  image:
    'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80',
  plan: 'starter' as BusinessPlan,
  billingCycle: '3m' as BillingCycle,
  paymentStatus: 'paid' as PaymentStatus,
  paymentRef: 'PAID-DIRECT',
  validUntil: getDaysFromToday(90),
  isVerified: true,
  isFeatured: false,
  isActive: true,
  videoUrl: '',
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  bannerUrl: '',
  hidePhone: false,
};

const AdminDashboard: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const {
    user,
    authReady,
    isAdmin,
    adminBusinesses,
    isCloudInitialized,
    masterSettings,
    logout,
    createBusiness,
    updateBusiness,
    deleteBusiness,
    seedStarterBusinesses,
    updateMasterSettings,
  } = useBusinesses();

  const [activeTab, setActiveTab] = useState<'overview' | 'businesses' | 'leads' | 'quiz' | 'platform' | 'masterqr'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'free' | 'pending' | 'expiring' | 'expired'>('all');
  const [quickPlanMap, setQuickPlanMap] = useState<Record<string, BusinessPlan>>({});
  const [quickExpiryMap, setQuickExpiryMap] = useState<Record<string, string>>({});
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);

  const [busyAction, setBusyAction] = useState(false);
  const [posterBusy, setPosterBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [statsMap, setStatsMap] = useState<Record<string, BusinessStats>>({});

  // Add/Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingBiz, setEditingBiz] = useState<Business | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [galleryText, setGalleryText] = useState('');

  // QR Modal & Delete Confirm Modal
  const [qrModalBiz, setQrModalBiz] = useState<Business | null>(null);
  const [confirmDeleteBiz, setConfirmDeleteBiz] = useState<Business | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Read-only Known Data Backup state (Admin only)
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupResult, setBackupResult] = useState<BackupResult | null>(null);
  const [showBackupScope, setShowBackupScope] = useState(false);

  const handleDownloadBackup = async () => {
    if (!isAdmin) {
      notify('err', 'Admin access required to download backups.');
      return;
    }
    setBackupBusy(true);
    setBackupResult(null);
    try {
      const result = await downloadKnownFirestoreBackup();
      setBackupResult(result);
      if (result.manifest.hasErrors) {
        notify(
          'err',
          `Backup downloaded with ${result.manifest.errors.length} error(s). Review details below.`
        );
      } else {
        notify(
          'ok',
          `Backup JSON verified & downloaded (${result.manifest.totalDocuments} docs).`
        );
      }
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Failed to export backup JSON.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setStatsMap({});
      return;
    }
    fetchAllBusinessStats().then(setStatsMap);
  }, [authReady, isAdmin, adminBusinesses.length]);

  // Master QR & Payment Settings Form
  const [masterForm, setMasterForm] = useState({
    masterTitle: masterSettings.masterTitle || '',
    masterTitleHi: masterSettings.masterTitleHi || '',
    masterSubtitle: masterSettings.masterSubtitle || '',
    masterSubtitleHi: masterSettings.masterSubtitleHi || '',
    upiId: masterSettings.upiId || DEFAULT_UPI_ID,
    upiPayeeName: masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME,
    paymentPhone: masterSettings.paymentPhone || '7047100343',
  });

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const filteredList = useMemo(() => {
    return adminBusinesses.filter((b) => {
      const expired = b.paymentStatus === 'expired' || isBusinessExpired(b.validUntil);
      const expiringSoon = b.paymentStatus === 'paid' && isBusinessExpiringSoon(b.validUntil, 7);
      if (statusFilter === 'paid' && (b.paymentStatus !== 'paid' || b.plan === 'free' || expired)) return false;
      if (statusFilter === 'free' && b.plan !== 'free') return false;
      if (statusFilter === 'pending' && b.paymentStatus !== 'pending') return false;
      if (statusFilter === 'expiring' && !expiringSoon) return false;
      if (statusFilter === 'expired' && !expired) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.paymentRef || '').toLowerCase().includes(q) ||
        (b.address || '').toLowerCase().includes(q)
      );
    });
  }, [adminBusinesses, statusFilter, searchQuery]);

  const duplicateUtrSet = useMemo(() => {
    const counts = new Map<string, number>();
    adminBusinesses.forEach((b) => {
      if (!isRealUtrRef(b.paymentRef)) return;
      const norm = normalizeUtr(b.paymentRef);
      counts.set(norm, (counts.get(norm) || 0) + 1);
    });
    const dupes = new Set<string>();
    counts.forEach((cnt, norm) => {
      if (cnt > 1) dupes.add(norm);
    });
    return dupes;
  }, [adminBusinesses]);

  const activeCount = adminBusinesses.filter(
    (b) => b.isActive && b.paymentStatus !== 'expired' && !isBusinessExpired(b.validUntil)
  ).length;
  const pendingPaymentCount = adminBusinesses.filter((b) => b.paymentStatus === 'pending').length;
  const expiringSoonCount = adminBusinesses.filter(
    (b) => b.paymentStatus === 'paid' && isBusinessExpiringSoon(b.validUntil, 7)
  ).length;
  const expiredCount = adminBusinesses.filter(
    (b) => b.paymentStatus === 'expired' || isBusinessExpired(b.validUntil)
  ).length;
  const paidRevenue = adminBusinesses
    .filter((b) => b.paymentStatus === 'paid' && b.plan !== 'free')
    .reduce((sum, b) => sum + (b.planAmount ?? PLAN_PRICES[b.plan] ?? 0), 0);

  const openAddModal = () => {
    setEditingBiz(null);
    setForm({
      ...DEFAULT_FORM,
      validUntil: getDaysFromToday(90),
    });
    setGalleryText('');
    setShowModal(true);
  };

  const openEditModal = (biz: Business) => {
    setEditingBiz(biz);
    const detectedCycle: BillingCycle =
      biz.plan === 'free'
        ? '3m'
        : biz.billingCycle === '6m' || biz.billingCycle === '12m' || biz.billingCycle === '3m'
          ? biz.billingCycle
          : getCycleFromAmount(biz.plan, biz.planAmount);
    setForm({
      name: biz.name,
      customId: biz.id,
      category: normalizeCategoryId(biz.category),
      subcategory: biz.subcategory || '',
      phone: biz.phone,
      whatsapp: biz.whatsapp,
      address: biz.address || '',
      timings: biz.timings || '',
      location: biz.location || '',
      description: biz.description || '',
      descriptionHi: biz.descriptionHi || '',
      offerTitle: biz.offerTitle || '',
      offerBadge: biz.offerBadge || '',
      image: biz.image || '',
      plan: biz.plan || 'starter',
      billingCycle: detectedCycle,
      paymentStatus: biz.paymentStatus || 'pending',
      paymentRef: biz.paymentRef || '',
      validUntil: biz.validUntil || '',
      isVerified: biz.isVerified,
      isFeatured: biz.isFeatured,
      isActive: biz.isActive,
      videoUrl: biz.videoUrl || '',
      instagramUrl: biz.instagramUrl || '',
      facebookUrl: biz.facebookUrl || '',
      youtubeUrl: biz.youtubeUrl || '',
      bannerUrl: biz.bannerUrl || '',
      hidePhone: Boolean(biz.hidePhone),
    });
    setGalleryText((biz.gallery || []).join('\n'));
    setShowModal(true);
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    const parsedGallery = parseGalleryTextarea(galleryText, 14);
    try {
      if (editingBiz) {
        await updateBusiness(
          editingBiz.id,
          {
            name: form.name,
            category: form.category,
            phone: form.phone,
            whatsapp: form.whatsapp,
            address: form.address,
            timings: form.timings,
            location: form.location,
            description: form.description,
            descriptionHi: form.descriptionHi,
            offerTitle: form.offerTitle,
            offerBadge: form.offerBadge,
            image: form.image,
            gallery: parsedGallery,
            videoUrl: form.videoUrl,
            instagramUrl: form.instagramUrl,
            facebookUrl: form.facebookUrl,
            youtubeUrl: form.youtubeUrl,
            bannerUrl: form.bannerUrl,
            plan: form.plan,
            billingCycle: (form.plan === 'free' ? '30d' : form.billingCycle) as StoredBillingCycle,
            planAmount:
              form.plan === 'free'
                ? 0
                : PLAN_CYCLE_PRICES[form.plan][form.billingCycle],
            paymentStatus: form.paymentStatus,
            paymentRef: form.paymentRef,
            validUntil: form.validUntil,
            isVerified: form.isVerified,
            isFeatured: form.isFeatured,
            isActive: form.isActive,
            hidePhone: form.hidePhone,
          },
          { asAdmin: true }
        );
        notify('ok', `Updated "${form.name}". Permanent QR (/business/${editingBiz.id}) stays the same!`);
      } else {
        const created = await createBusiness(
          {
            customId: form.customId,
            name: form.name,
            category: form.category,
            phone: form.phone,
            whatsapp: form.whatsapp,
            address: form.address,
            timings: form.timings,
            location: form.location,
            description: form.description,
            descriptionHi: form.descriptionHi,
            offerTitle: form.offerTitle,
            offerBadge: form.offerBadge,
            image: form.image,
            gallery: parsedGallery,
            videoUrl: form.videoUrl,
            instagramUrl: form.instagramUrl,
            facebookUrl: form.facebookUrl,
            youtubeUrl: form.youtubeUrl,
            bannerUrl: form.bannerUrl,
            plan: form.plan,
            billingCycle: (form.plan === 'free' ? '30d' : form.billingCycle) as StoredBillingCycle,
            paymentStatus: form.paymentStatus,
            paymentRef: form.paymentRef,
            validUntil: form.validUntil,
            isVerified: form.isVerified,
            isFeatured: form.isFeatured,
            isActive: form.isActive,
            hidePhone: form.hidePhone,
          },
          { asAdmin: true }
        );
        notify('ok', `Added "${created.name}" with permanent QR (/business/${created.id})!`);
      }
      setShowModal(false);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleApproveAndActivate = async (biz: Business) => {
    try {
      const cycle: BillingCycle =
        biz.plan === 'free'
          ? '3m'
          : biz.billingCycle === '6m' || biz.billingCycle === '12m' || biz.billingCycle === '3m'
            ? biz.billingCycle
            : getCycleFromAmount(biz.plan, biz.planAmount);
      const isRenewalOrExpired =
        biz.paymentRef === FREE_TRIAL_RENEW_REF ||
        !biz.validUntil ||
        isBusinessExpired(biz.validUntil);
      const nextValidUntil = isRenewalOrExpired
        ? biz.plan === 'free'
          ? getDaysFromToday(FREE_TRIAL_DAYS)
          : cycle === '12m'
            ? getOneYearFromToday()
            : getDaysFromToday(BILLING_CYCLE_DAYS[cycle])
        : biz.validUntil;
      await updateBusiness(
        biz.id,
        {
          paymentStatus: 'paid',
          isActive: true,
          isVerified: true,
          validUntil: nextValidUntil,
        },
        { asAdmin: true }
      );
      if (biz.plan === 'free') {
        await recordFreeTrialCooldown({
          uid: biz.ownerId,
          phone: biz.phone,
          whatsapp: biz.whatsapp,
          businessId: biz.id,
          trialEndDate: nextValidUntil,
        });
      }
      if (isRealUtrRef(biz.paymentRef)) {
        const totalPaid =
          (biz.planAmount ?? PLAN_PRICES[biz.plan] ?? 0) +
          (biz.verifiedBadgeRequested ? VERIFIED_BADGE_ADDON_PRICE : 0);
        await recordUsedUtr({
          rawUtr: biz.paymentRef,
          amount: totalPaid,
          purpose:
            biz.plan === 'free' && biz.verifiedBadgeRequested
              ? 'verified_badge'
              : 'business',
          businessId: biz.id,
        });
      }
      notify(
        'ok',
        biz.plan === 'free'
          ? `30-Day Free Trial activated! "${biz.name}" is LIVE until ${nextValidUntil} (1-ad Free Trial lock recorded).`
          : `Payment verified (${getCycleShortLabel(cycle, 'en')})! "${biz.name}" is LIVE until ${nextValidUntil}.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Activation failed.');
    }
  };

  const handleMarkExpired = async (biz: Business) => {
    try {
      await updateBusiness(
        biz.id,
        {
          paymentStatus: 'expired',
          isActive: false,
        },
        { asAdmin: true }
      );
      notify('ok', `"${biz.name}" marked expired & removed from public Master QR.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleToggleField = async (
    biz: Business,
    field: 'isActive' | 'isVerified' | 'isFeatured' | 'trustedOffers' | 'isSuspended'
  ) => {
    try {
      await updateBusiness(
        biz.id,
        { [field]: !biz[field] },
        { asAdmin: true }
      );
      notify('ok', `${biz.name} updated live.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleQuickPlanSave = async (biz: Business) => {
    const nextPlan = quickPlanMap[biz.id] ?? biz.plan;
    const nextExpiry = quickExpiryMap[biz.id] ?? biz.validUntil ?? '';
    const nextCycle: BillingCycle =
      nextPlan === 'free'
        ? '3m'
        : biz.billingCycle === '6m' || biz.billingCycle === '12m' || biz.billingCycle === '3m'
          ? biz.billingCycle
          : getCycleFromAmount(biz.plan, biz.planAmount);
    const nextAmount =
      nextPlan === 'free' ? 0 : PLAN_CYCLE_PRICES[nextPlan][nextCycle];
    try {
      await updateBusiness(
        biz.id,
        {
          plan: nextPlan,
          billingCycle: (nextPlan === 'free' ? '30d' : nextCycle) as StoredBillingCycle,
          planAmount: nextAmount,
          validUntil: nextExpiry,
          paymentStatus: 'paid',
          isActive: true,
        },
        { asAdmin: true }
      );
      notify(
        'ok',
        `Updated "${biz.name}" to ${nextPlan.toUpperCase()}${nextExpiry ? ` (valid till ${nextExpiry})` : ''}.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Quick plan update failed.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteBiz) return;
    setBusyAction(true);
    try {
      await deleteBusiness(confirmDeleteBiz.id);
      notify('ok', `Removed "${confirmDeleteBiz.name}" from database and Master QR page.`);
      setConfirmDeleteBiz(null);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSeedStarter = async () => {
    setBusyAction(true);
    try {
      await seedStarterBusinesses();
      notify('ok', 'All 20 starter demo businesses across 14 categories synced to cloud database!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveMasterSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await updateMasterSettings(masterForm);
      notify('ok', 'Master QR & UPI Payment settings updated live!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const downloadSvgAsPng = (selector: string, title: string, filename: string) => {
    const svg = document.querySelector(selector) as SVGElement;
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 1200;
      canvas.height = 1300;
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 140, 100, 920, 920);
        ctx.fillStyle = '#001b3b';
        ctx.font = 'bold 46px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title.toUpperCase(), 600, 1115);
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 28px Inter, sans-serif';
        ctx.fillText('PERMANENT SMART QR • SCANBHILAI', 600, 1185);
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    };
    img.src =
      'data:image/svg+xml;base64,' +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user || !isAdmin) {
      const timer = window.setTimeout(() => {
        navigate('/', { replace: true });
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [authReady, user, isAdmin, navigate]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-rose-100 text-center space-y-5">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm border border-rose-100">
            <XCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-brand-navy uppercase italic tracking-tight">
              {language === 'hi' ? 'एक्सेस अस्वीकृत (Access Denied)' : 'Access Denied'}
            </h1>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              {language === 'hi'
                ? 'आपको इस पेज को देखने की अनुमति नहीं है। आपको सीधे होम पेज पर भेजा जा रहा है...'
                : 'You do not have permission to access this page. Redirecting you to the homepage...'}
            </p>
          </div>
          <Link
            to="/"
            replace
            className="inline-flex w-full items-center justify-center gap-2 py-3.5 bg-brand-navy hover:bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg transition-all"
          >
            {language === 'hi' ? 'होम पेज पर जाएं' : 'Go to Homepage'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 p-6 flex flex-col">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-9 h-9 bg-brand-navy rounded-xl flex items-center justify-center text-white">
            <LayoutDashboard className="h-5 w-5 text-brand-green" />
          </div>
          <div>
            <h1 className="font-black text-brand-navy text-lg tracking-tighter uppercase italic leading-none">
              Smart QR
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {isHi ? 'पेड एडमिन पैनल' : 'Paid Admin Panel'}
            </p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {[
            { id: 'overview', label: isHi ? 'ओवरव्यू' : 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
            { id: 'businesses', label: isHi ? `बिज़नेस (${adminBusinesses.length})` : `Businesses (${adminBusinesses.length})`, icon: <Store className="h-4 w-4" /> },
            { id: 'leads', label: isHi ? 'लीड्स' : 'Leads', icon: <Inbox className="h-4 w-4" /> },
            { id: 'quiz', label: isHi ? 'क्विज़ व विजेता' : 'Quiz & Winners', icon: <Trophy className="h-4 w-4" /> },
            { id: 'platform', label: isHi ? 'प्लेटफ़ॉर्म क्यू' : 'Platform Queues', icon: <ShieldCheck className="h-4 w-4" /> },
            { id: 'masterqr', label: isHi ? 'मास्टर QR व UPI' : 'Master QR & UPI', icon: <QrCode className="h-4 w-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as 'overview' | 'businesses' | 'leads' | 'quiz' | 'platform' | 'masterqr');
                if (item.id === 'masterqr') {
                  setMasterForm({
                    masterTitle: masterSettings.masterTitle || '',
                    masterTitleHi: masterSettings.masterTitleHi || '',
                    masterSubtitle: masterSettings.masterSubtitle || '',
                    masterSubtitleHi: masterSettings.masterSubtitleHi || '',
                    upiId: masterSettings.upiId || DEFAULT_UPI_ID,
                    upiPayeeName: masterSettings.upiPayeeName || DEFAULT_UPI_PAYEE_NAME,
                    paymentPhone: masterSettings.paymentPhone || '7047100343',
                  });
                }
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === item.id
                  ? 'bg-brand-navy text-white shadow-lg shadow-brand-navy/20'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-6 pt-6 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={() => setLanguage(isHi ? 'en' : 'hi')}
            className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-brand-navy border border-emerald-200 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
            aria-label={isHi ? 'भाषा बदलें (English)' : 'Switch Language (हिंदी)'}
          >
            <Languages className="h-3.5 w-3.5 text-brand-green" />
            {isHi ? 'English में देखें' : 'हिंदी में देखें'}
          </button>
          <p className="text-[10px] font-bold text-slate-400 truncate">
            {user.email}
          </p>
          <button
            onClick={logout}
            className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <LogOut className="h-3.5 w-3.5" /> {isHi ? 'साइन आउट' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl">
        {feedback && (
          <div
            className={`mb-6 px-5 py-4 rounded-2xl text-sm font-bold flex items-center justify-between shadow-sm border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button onClick={() => setFeedback(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!isCloudInitialized && (
          <div className="mb-8 bg-brand-navy text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <span className="inline-block bg-brand-green px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-2">
                {isHi ? 'पहली बार क्लाउड सेटअप' : 'First-Time Cloud Setup'}
              </span>
              <h3 className="text-xl font-black uppercase italic">
                {isHi ? '16 स्टार्टर बिज़नेस लाइव डेटाबेस में जोड़ें' : 'Import 16 Starter Businesses to Live Database'}
              </h3>
              <p className="text-xs text-white/75 mt-1 max-w-xl">
                Abhi aapka database naya hai. Niche button par click karke sabhi 16 Bhilai-Durg businesses ko Firebase mein save karein taaki aap unke plans, payment aur QR profiles control kar sakein.
              </p>
            </div>
            <button
              onClick={handleSeedStarter}
              disabled={busyAction}
              className="px-6 py-4 bg-brand-green text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg whitespace-nowrap disabled:opacity-60"
            >
              <UploadCloud className="h-4 w-4" />
              {busyAction
                ? isHi ? 'इम्पोर्ट हो रहा है...' : 'Importing...'
                : isHi ? 'स्टार्टर बिज़नेस सिंक करें' : 'Sync Starter Businesses'}
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <h2 className="text-2xl font-black text-brand-navy uppercase italic">
                  {isHi ? 'पेड नेटवर्क ओवरव्यू' : 'Paid Network Overview'}
                </h2>
                <p className="text-slate-500 text-sm font-bold">
                  {isHi
                    ? 'मास्टर QR डायरेक्टरी में लाइव करने से पहले पेमेंट मंज़ूर करें।'
                    : 'Approve payments before businesses go live on the Master QR Directory.'}
                </p>
              </div>
              <button
                onClick={openAddModal}
                className="pamphlet-green text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg"
              >
                <Plus className="h-4 w-4" /> {isHi ? 'पेड बिज़नेस जोड़ें' : 'Add Paid Business'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              {[
                { label: isHi ? 'कुल पेड कमाई' : 'Total Paid Revenue', value: `₹${paidRevenue.toLocaleString('en-IN')}`, icon: <IndianRupee className="h-5 w-5" />, color: 'bg-emerald-600' },
                { label: isHi ? 'मास्टर QR पर लाइव' : 'Live on Master QR', value: activeCount, icon: <QrCode className="h-5 w-5" />, color: 'bg-blue-600' },
                { label: isHi ? 'लंबित पेमेंट' : 'Pending Payments', value: pendingPaymentCount, icon: <AlertCircle className="h-5 w-5" />, color: 'bg-amber-500' },
                { label: isHi ? 'समाप्ति ≤7 दिन / समाप्त' : 'Expiring ≤7d / Expired', value: `${expiringSoonCount} / ${expiredCount}`, icon: <Clock className="h-5 w-5" />, color: 'bg-rose-500' },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4"
                >
                  <div
                    className={`w-12 h-12 ${stat.color} text-white rounded-xl flex items-center justify-center shadow-lg`}
                  >
                    {stat.icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-black text-brand-navy tracking-tighter">
                      {stat.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {(expiringSoonCount > 0 || expiredCount > 0) && (
              <div className="mb-8 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-amber-900 text-xs font-bold">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                  <span>
                    {expiringSoonCount > 0 &&
                      (isHi
                        ? `${expiringSoonCount} बिज़नेस अगले 7 दिनों में समाप्त होने वाले हैं। `
                        : `${expiringSoonCount} business(es) expiring within 7 days. `)}
                    {expiredCount > 0 &&
                      (isHi
                        ? `${expiredCount} बिज़नेस पहले ही समाप्त हो चुके हैं और वेबसाइट से छुपा दिए गए हैं।`
                        : `${expiredCount} business(es) already expired & auto-hidden from public site.`)}
                  </span>
                </div>
                <div className="flex gap-2">
                  {expiringSoonCount > 0 && (
                    <button
                      onClick={() => {
                        setStatusFilter('expiring');
                        setActiveTab('businesses');
                      }}
                      className="px-3.5 py-2 bg-amber-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider"
                    >
                      {isHi ? 'समाप्ति वाले देखें' : 'View Expiring'}
                    </button>
                  )}
                  {expiredCount > 0 && (
                    <button
                      onClick={() => {
                        setStatusFilter('expired');
                        setActiveTab('businesses');
                      }}
                      className="px-3.5 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider"
                    >
                      {isHi ? 'समाप्त देखें' : 'View Expired'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-black text-brand-navy uppercase italic">
                  {isHi ? 'हाल की लिस्टिंग और पेमेंट स्थिति' : 'Recent Listings & Payment Status'}
                </h3>
                <button
                  onClick={() => setActiveTab('businesses')}
                  className="text-brand-green text-xs font-black uppercase tracking-widest hover:underline"
                >
                  {isHi ? 'सभी मैनेज करें →' : 'Manage All →'}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                        {isHi ? 'बिज़नेस और प्लान' : 'Business & Plan'}
                      </th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                        {isHi ? 'पेमेंट और QR स्थिति' : 'Payment & QR Status'}
                      </th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">
                        {isHi ? 'एक्शन' : 'Actions'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {adminBusinesses.slice(0, 8).map((biz) => (
                      <tr key={biz.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={biz.image}
                              alt=""
                              className="w-10 h-10 rounded-xl object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="text-sm font-black text-brand-navy leading-none mb-1">
                                {biz.name}
                              </p>
                              <p className="text-[10px] text-slate-500 font-bold uppercase">
                                {biz.plan} (₹{biz.planAmount ?? PLAN_PRICES[biz.plan]}
                                {biz.plan === 'free'
                                  ? ' / 30d'
                                  : ` / ${biz.billingCycle || getCycleFromAmount(biz.plan, biz.planAmount)}`}
                                ) • /business/{biz.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {biz.paymentStatus === 'paid' && biz.isActive ? (
                            biz.plan === 'free' ? (
                              <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full text-[10px] font-black uppercase">
                                <CheckCircle className="h-3 w-3" /> {isHi ? 'फ्री ट्रायल लाइव' : 'Free Trial Live'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[10px] font-black uppercase">
                                <CheckCircle className="h-3 w-3" /> {isHi ? 'पेड और लाइव' : 'Paid & Live'}
                              </span>
                            )
                          ) : biz.paymentStatus === 'expired' ? (
                            <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2.5 py-1 rounded-full text-[10px] font-black uppercase">
                              <XCircle className="h-3 w-3" /> {isHi ? 'समाप्त' : 'Expired'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full text-[10px] font-black uppercase">
                              <AlertCircle className="h-3 w-3" />{' '}
                              {biz.plan === 'free'
                                ? isHi ? 'ट्रायल लंबित' : 'Trial Pending'
                                : isHi ? 'पेमेंट लंबित' : 'Payment Pending'}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {biz.paymentStatus !== 'paid' && (
                            <button
                              onClick={() => handleApproveAndActivate(biz)}
                              className="px-3 py-1.5 bg-brand-green text-white rounded-lg text-[10px] font-black uppercase"
                            >
                              {biz.plan === 'free'
                                ? isHi ? 'ट्रायल चालू करें' : 'Activate Trial'
                                : isHi ? 'सत्यापित व लाइव करें' : 'Verify & Activate'}
                            </button>
                          )}
                          <button
                            onClick={() => setQrModalBiz(biz)}
                            className="p-2 text-brand-green hover:bg-emerald-50 rounded-lg"
                            title="View Permanent QR"
                          >
                            <QrCode className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(biz)}
                            className="p-2 text-brand-navy hover:bg-slate-100 rounded-lg"
                            title="Edit Business"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {adminBusinesses.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-6 py-10 text-center text-sm text-slate-400 font-bold">
                          No cloud businesses yet. Click "Sync Starter Businesses" or "Add Paid Business".
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="font-black text-brand-navy uppercase italic text-base flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-brand-green flex-shrink-0" />
                    {isHi ? 'डेटा बैकअप डाउनलोड (रीड-ओनली)' : 'Known Data Backup (Read-Only)'}
                  </h3>
                  <p className="text-xs font-bold text-slate-600">
                    {isHi
                      ? 'कॉन्फ़िगर किए गए सभी Firestore डेटा और सब-कलेक्शन को वेरिफ़ाइड JSON के रूप में डाउनलोड करें।'
                      : 'Downloads explicitly configured Firestore collections & nested subcollections as verified JSON with manifest, timestamps, skipped paths, and errors. Zero database writes occur.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  disabled={backupBusy || !isAdmin}
                  className="px-5 py-3 bg-brand-navy hover:bg-brand-navy/90 disabled:opacity-60 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow whitespace-nowrap flex-shrink-0"
                >
                  <Download className="h-4 w-4 text-emerald-400" />
                  {backupBusy
                    ? isHi ? 'बैकअप बन रहा है...' : 'Exporting Backup...'
                    : isHi ? 'बैकअप JSON डाउनलोड करें' : 'Download Backup JSON'}
                </button>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs font-bold text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isHi
                    ? 'चेतावनी: यह सिर्फ ज्ञात (Known) कलेक्शन का बैकअप है, पूर्ण डेटाबेस एक्सपोर्ट की गारंटी नहीं है।'
                    : <>Warning: This is a <strong>Known Data Backup</strong>, NOT a guaranteed complete database export. Unknown collections/subcollections, rules-restricted doc IDs, Auth accounts, and Security Rules are not discovered by the browser SDK.</>}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowBackupScope((prev) => !prev)}
                className="text-[11px] font-black uppercase tracking-wider text-brand-navy hover:underline"
              >
                {showBackupScope
                  ? isHi ? 'बैकअप स्कोप छुपाएं ▲' : 'Hide Exact Backup Scope & Limitations ▲'
                  : isHi ? 'बैकअप स्कोप व सीमाएं देखें ▼' : 'Show Exact Backup Scope & Limitations ▼'}
              </button>

              {showBackupScope && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid gap-4 md:grid-cols-2 text-xs text-slate-700">
                  <div>
                    <p className="font-black uppercase text-[10px] tracking-wider text-brand-navy mb-2">
                      Root Collections ({BACKUP_KNOWN_ROOT_COLLECTIONS.length})
                    </p>
                    <ul className="space-y-1 font-medium list-disc pl-4">
                      {BACKUP_KNOWN_ROOT_COLLECTIONS.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="font-black uppercase text-[10px] tracking-wider text-brand-navy mb-2">
                        Nested Subcollections ({BACKUP_KNOWN_SUBCOLLECTIONS.length})
                      </p>
                      <ul className="space-y-1 font-medium list-disc pl-4">
                        {BACKUP_KNOWN_SUBCOLLECTIONS.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-black uppercase text-[10px] tracking-wider text-amber-700 mb-2">
                        Honest Limitations
                      </p>
                      <ul className="space-y-1 font-medium list-disc pl-4 text-slate-600">
                        {BACKUP_LIMITATIONS.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {backupResult && (
                <div
                  className={`rounded-2xl p-4 border text-xs space-y-2 ${
                    backupResult.manifest.hasErrors
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <p className="font-black flex items-center gap-1.5">
                    {backupResult.manifest.hasErrors ? (
                      <AlertCircle className="h-4 w-4 text-rose-600" />
                    ) : (
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    )}
                    {backupResult.fileName} ({(backupResult.fileSizeBytes / 1024).toFixed(1)} KB) — JSON{' '}
                    {backupResult.jsonVerified ? 'Parse Verified' : 'Unverified'}
                  </p>
                  <p className="font-bold">
                    Total documents exported: {backupResult.manifest.totalDocuments} • Skipped paths:{' '}
                    {backupResult.manifest.skippedCount} • Errors:{' '}
                    {backupResult.manifest.errors.length}
                  </p>
                  {backupResult.manifest.errors.length > 0 && (
                    <div className="bg-white/80 rounded-xl p-3 border border-rose-200 space-y-1">
                      <p className="font-black text-[10px] uppercase tracking-wider text-rose-700">
                        Export Errors Reported
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                        {backupResult.manifest.errors.map((e, idx) => (
                          <li key={`${e.path}-${idx}`}>
                            <strong>{e.path}</strong>: {e.message}
                            {e.code ? ` (${e.code})` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {backupResult.manifest.skipped.length > 0 && (
                    <div className="bg-white/80 rounded-xl p-3 border border-slate-200 text-slate-700 space-y-1">
                      <p className="font-black text-[10px] uppercase tracking-wider text-slate-500">
                        Skipped / Restricted Paths ({backupResult.manifest.skipped.length})
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] max-h-36 overflow-y-auto">
                        {backupResult.manifest.skipped.map((s, idx) => (
                          <li key={`${s.path}-${idx}`}>
                            <strong>{s.path}</strong>: {s.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'businesses' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
              <div>
                <h2 className="text-2xl font-black text-brand-navy uppercase italic">
                  {isHi ? 'पेड QR बिज़नेस मैनेज करें' : 'Manage Paid QR Businesses'}
                </h2>
                <p className="text-xs font-bold text-slate-500">
                  {isHi
                    ? 'UPI पेमेंट जांचें, स्थायी QR कोड सक्रिय करें, जानकारी बदलें या अनपेड खाते बंद करें।'
                    : 'Verify UPI payments, activate permanent QR codes, edit details, or expire/delete unpaid accounts.'}
                </p>
              </div>
              <button
                onClick={openAddModal}
                className="pamphlet-green text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg"
              >
                <Plus className="h-4 w-4" /> {isHi ? 'पेड बिज़नेस जोड़ें' : 'Add Paid Business'}
              </button>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-6 flex flex-col sm:flex-row gap-3">
              <div className="flex-1 flex items-center gap-2 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isHi
                      ? 'बिज़नेस का नाम, UTR पेमेंट रेफ या ID खोजें...'
                      : 'Search by business name, UTR payment ref, or ID...'
                  }
                  className="w-full bg-transparent text-sm font-bold focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {(['all', 'paid', 'free', 'pending', 'expiring', 'expired'] as const).map((f) => {
                  const filterLabels: Record<typeof f, string> = isHi
                    ? {
                        all: 'सभी',
                        paid: 'पेड',
                        free: 'फ्री',
                        pending: 'लंबित',
                        expiring: `समाप्त हो रहे (${expiringSoonCount})`,
                        expired: 'समाप्त',
                      }
                    : {
                        all: 'all',
                        paid: 'paid',
                        free: 'free',
                        pending: 'pending',
                        expiring: `Expiring (${expiringSoonCount})`,
                        expired: 'expired',
                      };
                  return (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-3.5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                      statusFilter === f
                        ? 'bg-brand-navy text-white'
                        : f === 'expiring' && expiringSoonCount > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {filterLabels[f]}
                  </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              {filteredList.map((biz) => {
                const daysLeft = daysRemaining(biz.validUntil);
                const bizExpired = biz.paymentStatus === 'expired' || isBusinessExpired(biz.validUntil);
                const bizExpiring = !bizExpired && biz.paymentStatus === 'paid' && isBusinessExpiringSoon(biz.validUntil, 7);
                const bizStats = statsMap[biz.id];
                const waMode = bizExpired ? 'expired' : bizExpiring ? 'renewal' : 'welcome';
                const bizPublicUrl = `${getPublicSiteOrigin()}/business/${biz.id}`;
                const waHref = buildWhatsAppLink(
                  biz.whatsapp || biz.phone,
                  buildAdminWhatsAppMessage(biz, bizPublicUrl, waMode)
                );
                return (
                <div
                  key={biz.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={biz.image}
                      alt={biz.name}
                      className="w-16 h-16 rounded-2xl object-cover flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-black text-brand-navy text-base uppercase">
                          {biz.name}
                        </h4>
                        {biz.isDemo && (
                          <span className="px-2 py-0.5 bg-amber-500 text-white rounded text-[10px] font-black uppercase">
                            DEMO
                          </span>
                        )}
                        {biz.isSuspended && (
                          <span className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-black uppercase">
                            Suspended
                          </span>
                        )}
                        <span className="px-2 py-0.5 bg-brand-navy text-white rounded text-[10px] font-black uppercase">
                          {biz.plan} ₹{biz.planAmount ?? PLAN_PRICES[biz.plan]}
                          {biz.plan === 'free'
                            ? ' / 30d'
                            : ` / ${biz.billingCycle || getCycleFromAmount(biz.plan, biz.planAmount)}`}
                        </span>
                        {biz.paymentStatus === 'pending' &&
                          biz.paymentRef === FREE_TRIAL_RENEW_REF && (
                            <span className="px-2 py-0.5 bg-sky-600 text-white rounded text-[10px] font-black uppercase">
                              Trial Renewal (2/2 Shares)
                            </span>
                          )}
                        {bizExpired ? (
                          <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[10px] font-black uppercase">
                            {isHi ? 'समाप्त / रुका हुआ' : 'Expired / Paused'}
                          </span>
                        ) : bizExpiring ? (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-black uppercase">
                            {isHi ? `${daysLeft} दिन शेष • रिन्यू करें` : `${daysLeft}d left • Renew Soon`}
                          </span>
                        ) : biz.paymentStatus === 'paid' && biz.isActive ? (
                          biz.plan === 'free' ? (
                            <span className="px-2 py-0.5 bg-sky-50 text-sky-700 rounded text-[10px] font-black uppercase">
                              {isHi ? 'फ्री ट्रायल • लाइव' : 'Free Trial • Live'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-black uppercase">
                              {isHi ? 'पेड और लाइव' : 'Paid & Live'}
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-[10px] font-black uppercase">
                            {biz.plan === 'free'
                              ? isHi ? 'ट्रायल लंबित' : 'Trial Pending'
                              : isHi ? 'पेमेंट लंबित' : 'Payment Pending'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-500 mt-1">
                        Permanent URL: <span className="text-brand-green">/business/{biz.id}</span> •{' '}
                        {biz.phone}
                      </p>
                      {(() => {
                        const dr = getBusinessDateRange(biz, isHi ? 'hi' : 'en');
                        return (
                          <p className="text-[11px] font-bold mt-1 flex flex-wrap items-center gap-1.5 text-slate-600">
                            <Calendar className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
                            <span>
                              {isHi ? 'विज्ञापन अवधि:' : 'Ad Period:'}{' '}
                              <span className="text-brand-navy font-black">
                                {dr.rangeText || biz.validUntil || (isHi ? 'एक्टिव नहीं हुआ' : 'Not activated')}
                              </span>
                            </span>
                            {daysLeft !== null && !bizExpired && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black">
                                {isHi ? `${daysLeft} दिन शेष` : `${daysLeft}d left`}
                              </span>
                            )}
                          </p>
                        );
                      })()}
                      {(() => {
                        const baseAmount = biz.planAmount ?? PLAN_PRICES[biz.plan] ?? 0;
                        const badgeFee = biz.verifiedBadgeRequested
                          ? VERIFIED_BADGE_ADDON_PRICE
                          : 0;
                        const totalAmount = baseAmount + badgeFee;
                        const isDupUtr =
                          isRealUtrRef(biz.paymentRef) &&
                          duplicateUtrSet.has(normalizeUtr(biz.paymentRef));
                        return (
                          <div
                            className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-3 py-2 border text-[11px] font-bold ${
                              isDupUtr
                                ? 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 font-black text-brand-navy">
                              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                              Amount: ₹{totalAmount.toLocaleString('en-IN')}
                              {badgeFee > 0 && (
                                <span className="text-[10px] font-bold text-slate-500">
                                  (Plan ₹{baseAmount.toLocaleString('en-IN')} + Badge ₹{badgeFee})
                                </span>
                              )}
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="inline-flex items-center gap-1.5 flex-wrap">
                              <span>UTR:</span>
                              <span className="font-mono font-black text-brand-navy bg-white px-2 py-0.5 rounded border border-slate-200">
                                {biz.paymentRef || 'None'}
                              </span>
                              {biz.paymentRef && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard
                                      ?.writeText(biz.paymentRef)
                                      .then(() => notify('ok', 'UTR copied!'))
                                      .catch(() => {});
                                  }}
                                  className="text-[10px] font-black uppercase text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                  title="Copy UTR"
                                >
                                  <Copy className="h-3 w-3" /> Copy
                                </button>
                              )}
                              {isDupUtr && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" /> Duplicate UTR!
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })()}
                      {(biz.verifiedBadgeRequested || biz.verificationDocNumber || biz.verificationDocImage) && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[10px] font-bold text-emerald-900">
                          <BadgeCheck className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                          <span>
                            Verified Badge Add-on Requested
                            {biz.verificationDocNumber ? ` • Doc: ${biz.verificationDocNumber}` : ''}
                          </span>
                          {biz.verificationDocImage && (
                            <button
                              type="button"
                              onClick={() => setProofPreviewUrl(biz.verificationDocImage || null)}
                              className="px-2 py-0.5 rounded bg-white border border-emerald-300 text-emerald-800 font-black uppercase hover:bg-emerald-100"
                            >
                              View Proof Photo
                            </button>
                          )}
                        </div>
                      )}
                      {bizStats && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-black">
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700">
                            👁 {bizStats.views} Views
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            📞 {bizStats.calls} Calls
                          </span>
                          <span className="px-2 py-0.5 rounded bg-green-50 text-green-700">
                            💬 {bizStats.whatsapp} WA
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            📍 {bizStats.maps} Maps
                          </span>
                        </div>
                      )}
                      {/* 1-Click Inline Plan & Expiry Update */}
                      <div className="mt-3 flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2">
                        <select
                          value={quickPlanMap[biz.id] ?? biz.plan}
                          onChange={(e) =>
                            setQuickPlanMap((prev) => ({
                              ...prev,
                              [biz.id]: e.target.value as BusinessPlan,
                            }))
                          }
                          aria-label={`Plan for ${biz.name}`}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[10px] font-black uppercase text-brand-navy"
                        >
                          <option value="free">Free</option>
                          <option value="starter">Starter</option>
                          <option value="premium">Premium</option>
                          <option value="vip">VIP</option>
                        </select>
                        <input
                          type="date"
                          value={quickExpiryMap[biz.id] ?? biz.validUntil ?? ''}
                          onChange={(e) =>
                            setQuickExpiryMap((prev) => ({
                              ...prev,
                              [biz.id]: e.target.value,
                            }))
                          }
                          aria-label={`Expiry date for ${biz.name}`}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() => void handleQuickPlanSave(biz)}
                          className="px-3 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navy/90 text-white text-[10px] font-black uppercase tracking-wider"
                        >
                          {isHi ? 'प्लान सेव करें' : 'Save Plan'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleField(biz, 'isVerified')}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border ${
                        biz.isVerified
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : biz.verifiedBadgeRequested
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-400 hover:bg-emerald-100'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {biz.isVerified
                        ? isHi ? 'सत्यापित ✓' : 'Verified ✓'
                        : isHi ? 'वेरिफ़ाइड बैज दें' : 'Approve Verified Badge'}
                    </button>

                    {biz.paymentStatus !== 'paid' || !biz.isActive ? (
                      <button
                        onClick={() => handleApproveAndActivate(biz)}
                        className="px-3 py-2 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />{' '}
                        {biz.plan === 'free'
                          ? isHi ? '30 दिन ट्रायल चालू करें' : 'Activate 30d Trial'
                          : isHi ? 'सत्यापित व लाइव करें' : 'Verify & Activate'}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleMarkExpired(biz)}
                        className="px-3 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> {isHi ? 'समाप्त / रोकें' : 'Expire / Pause'}
                      </button>
                    )}

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      title={
                        waMode === 'expired'
                          ? 'Send Expired Renewal WhatsApp'
                          : waMode === 'renewal'
                            ? 'Send Renewal Reminder WhatsApp'
                            : 'Send Welcome QR WhatsApp'
                      }
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                        waMode === 'expired'
                          ? 'bg-rose-600 text-white'
                          : waMode === 'renewal'
                            ? 'bg-amber-500 text-white'
                            : 'bg-green-600 text-white'
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {waMode === 'expired'
                        ? isHi ? 'रिन्यू WA' : 'Renew WA'
                        : waMode === 'renewal'
                          ? isHi ? 'याद दिलाएं WA' : 'Remind WA'
                          : isHi ? 'वेलकम WA' : 'Welcome WA'}
                    </a>

                    <button
                      onClick={() => handleToggleField(biz, 'isActive')}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border ${
                        biz.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {biz.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {biz.isActive ? (isHi ? 'दिख रहा है' : 'Visible') : (isHi ? 'छुपा है' : 'Hidden')}
                    </button>

                    <button
                      onClick={() => handleToggleField(biz, 'isFeatured')}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border ${
                        biz.isFeatured
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" /> {isHi ? 'फ़ीचर्ड' : 'Featured'}
                    </button>

                    <button
                      onClick={() => handleToggleField(biz, 'trustedOffers')}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                        biz.trustedOffers
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {biz.trustedOffers
                        ? isHi ? 'भरोसेमंद ऑफर' : 'Trusted Offers'
                        : isHi ? 'मैनुअल ऑफर' : 'Manual Offers'}
                    </button>

                    <button
                      onClick={() => handleToggleField(biz, 'isSuspended')}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                        biz.isSuspended
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {biz.isSuspended ? (isHi ? 'निलंबित' : 'Suspended') : (isHi ? 'रोकें' : 'Suspend')}
                    </button>

                    <button
                      onClick={() => setQrModalBiz(biz)}
                      className="px-3 py-2 bg-brand-navy text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                    >
                      <QrCode className="h-3.5 w-3.5 text-brand-green" /> QR
                    </button>

                    <button
                      onClick={() => openEditModal(biz)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-brand-navy rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> {isHi ? 'एडिट' : 'Edit'}
                    </button>

                    <button
                      onClick={() => setConfirmDeleteBiz(biz)}
                      className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl"
                      title={isHi ? 'बिज़नेस हटाएं' : 'Delete Business'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'leads' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <AdminLeadsTab onNotify={notify} />
          </motion.div>
        )}

        {activeTab === 'quiz' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <AdminQuizTab onNotify={notify} />
          </motion.div>
        )}

        {activeTab === 'platform' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <AdminPlatformTabs />
          </motion.div>
        )}

        {activeTab === 'masterqr' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
              <div className="admin-master-qr p-6 bg-slate-50 rounded-3xl ring-4 ring-emerald-50 text-center">
                <QRCodeSVG
                  value={`${getPublicSiteOrigin()}/`}
                  size={200}
                  level="H"
                />
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-green mt-3">
                  {isHi ? 'स्थायी मास्टर QR' : 'Permanent Master QR'}
                </p>
              </div>
              <div className="flex-1 space-y-4">
                <h2 className="text-2xl font-black text-brand-navy uppercase italic">
                  {isHi ? 'मास्टर QR और पेमेंट कलेक्शन' : 'Master QR & Payment Collection'}
                </h2>
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  Yeh aapka <strong>Permanent Master QR Code</strong> hai ({getPublicSiteOrigin()}/). Ismein abhi <strong>{activeCount}</strong> paid active businesses dikh rahe hain. Niche apni UPI ID aur Payment WhatsApp number set karein taaki naye businesses registration par aapko seedha pay kar sakein.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      downloadSvgAsPng(
                        '.admin-master-qr svg',
                        'SCANBHILAI MASTER QR NETWORK',
                        'ScanBhilai-Master-QR.png'
                      )
                    }
                    className="pamphlet-green text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg"
                  >
                    <Download className="h-4 w-4" />{' '}
                    {isHi ? 'मास्टर QR PNG डाउनलोड' : 'Download Master QR PNG'}
                  </button>
                  <Link
                    to="/"
                    className="bg-brand-navy text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2"
                  >
                    <ExternalLink className="h-4 w-4" />{' '}
                    {isHi ? 'मास्टर QR पेज खोलें' : 'Open Master QR Page'}
                  </Link>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSaveMasterSettings}
              className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-5"
            >
              <h3 className="text-lg font-black text-brand-navy uppercase italic">
                {isHi ? 'UPI पेमेंट और मास्टर QR हेडलाइन' : 'UPI Payment & Master QR Headlines'}
              </h3>
              <div className="grid sm:grid-cols-3 gap-4 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100">
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    {isHi ? 'भुगतान प्राप्तकर्ता नाम (UPI ऐप में दिखेगा)' : 'Payee Name (Shown in UPI App)'}
                  </label>
                  <input
                    required
                    value={masterForm.upiPayeeName}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, upiPayeeName: e.target.value })
                    }
                    placeholder="Anurag Nath Tiwari"
                    className="w-full mt-1 px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    {isHi ? 'आपकी UPI ID (बिज़नेस पेमेंट के लिए)' : 'Your UPI ID (For Business Payments)'}
                  </label>
                  <input
                    required
                    value={masterForm.upiId}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, upiId: e.target.value })
                    }
                    placeholder="tiwari08anurag-2@okaxis"
                    className="w-full mt-1 px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    {isHi ? 'पेमेंट WhatsApp / फ़ोन नंबर' : 'Payment WhatsApp / Phone Number'}
                  </label>
                  <input
                    required
                    value={masterForm.paymentPhone}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, paymentPhone: e.target.value })
                    }
                    placeholder="7047100343"
                    className="w-full mt-1 px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {isHi ? 'मास्टर QR शीर्षक (अंग्रेजी)' : 'Master QR Title (English)'}
                  </label>
                  <input
                    value={masterForm.masterTitle}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, masterTitle: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {isHi ? 'मास्टर QR शीर्षक (हिंदी)' : 'Master QR Title (Hindi)'}
                  </label>
                  <input
                    value={masterForm.masterTitleHi}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, masterTitleHi: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {isHi ? 'मास्टर QR विवरण (अंग्रेजी)' : 'Master QR Description (English)'}
                  </label>
                  <textarea
                    rows={3}
                    value={masterForm.masterSubtitle}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, masterSubtitle: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {isHi ? 'मास्टर QR विवरण (हिंदी)' : 'Master QR Description (Hindi)'}
                  </label>
                  <textarea
                    rows={3}
                    value={masterForm.masterSubtitleHi}
                    onChange={(e) =>
                      setMasterForm({ ...masterForm, masterSubtitleHi: e.target.value })
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busyAction}
                className="px-6 py-3.5 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg"
              >
                {busyAction
                  ? isHi ? 'सेव हो रहा है...' : 'Saving...'
                  : isHi ? 'पेमेंट व मास्टर QR सेटिंग्स सेव करें' : 'Save Payment & Master QR Settings'}
              </button>
            </form>
          </motion.div>
        )}
      </main>

      {/* Add / Edit Business Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-black text-brand-navy uppercase italic">
                  {editingBiz
                    ? `${isHi ? 'एडिट:' : 'Edit:'} ${editingBiz.name}`
                    : isHi ? 'नया पेड स्थायी QR बिज़नेस जोड़ें' : 'Add Paid Permanent QR Business'}
                </h3>
                <p className="text-xs font-bold text-brand-green mt-1">
                  {editingBiz
                    ? `Permanent QR ID: /business/${editingBiz.id} (Cannot break old printed QR)`
                    : `Preview QR URL: /business/${slugifyBusinessId(form.name, form.customId)}`}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBusiness} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Business Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                {!editingBiz ? (
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Permanent QR Slug (optional)
                    </label>
                    <input
                      value={form.customId}
                      onChange={(e) => setForm({ ...form, customId: e.target.value })}
                      placeholder="auto-from-name"
                      className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Permanent QR ID (Locked)
                    </label>
                    <input
                      disabled
                      value={editingBiz.id}
                      className="w-full mt-1 px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl font-bold text-sm text-slate-500"
                    />
                  </div>
                )}
              </div>

              {/* Plan & Payment Controls */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100">
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    Plan Tier
                  </label>
                  <select
                    value={form.plan}
                    onChange={(e) => {
                      const nextPlan = e.target.value as BusinessPlan;
                      const nextValidUntil =
                        nextPlan === 'free'
                          ? getDaysFromToday(30)
                          : form.billingCycle === '12m'
                            ? getOneYearFromToday()
                            : getDaysFromToday(BILLING_CYCLE_DAYS[form.billingCycle]);
                      setForm({ ...form, plan: nextPlan, validUntil: nextValidUntil });
                    }}
                    className="w-full mt-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs"
                  >
                    <option value="free">Free Trial (₹0 - 30d)</option>
                    <option value="starter">
                      Starter (₹{PLAN_CYCLE_PRICES.starter[form.billingCycle].toLocaleString('en-IN')})
                    </option>
                    <option value="premium">
                      Premium (₹{PLAN_CYCLE_PRICES.premium[form.billingCycle].toLocaleString('en-IN')})
                    </option>
                    <option value="vip">
                      VIP (₹{PLAN_CYCLE_PRICES.vip[form.billingCycle].toLocaleString('en-IN')})
                    </option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    Duration
                  </label>
                  <select
                    disabled={form.plan === 'free'}
                    value={form.plan === 'free' ? '30d' : form.billingCycle}
                    onChange={(e) => {
                      const nextCycle = e.target.value as BillingCycle;
                      const nextValidUntil =
                        nextCycle === '12m'
                          ? getOneYearFromToday()
                          : getDaysFromToday(BILLING_CYCLE_DAYS[nextCycle]);
                      setForm({
                        ...form,
                        billingCycle: nextCycle,
                        validUntil: nextValidUntil,
                      });
                    }}
                    className="w-full mt-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {form.plan === 'free' ? (
                      <option value="30d">30 Days Free</option>
                    ) : (
                      <>
                        <option value="3m">3 Months • 90 Days (10% off)</option>
                        <option value="6m">6 Months • 180 Days (15% off)</option>
                        <option value="12m">1 Year • 365 Days (25% off)</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    Payment Status
                  </label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="w-full mt-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    UTR / Payment Ref
                  </label>
                  <input
                    value={form.paymentRef}
                    onChange={(e) =>
                      setForm({ ...form, paymentRef: e.target.value })
                    }
                    placeholder="UTR / Cash"
                    className="w-full mt-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-brand-navy tracking-widest">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={form.validUntil}
                    onChange={(e) =>
                      setForm({ ...form, validUntil: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Category
                  </label>
                  <select
                    value={normalizeCategoryId(form.category)}
                    onChange={(e) => setForm({ ...form, category: e.target.value, subcategory: '' })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  >
                    {MAIN_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {isHi ? cat.hi : cat.en}
                      </option>
                    ))}
                  </select>
                  <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mt-3">
                    {isHi ? 'सब-कैटेगरी' : 'Sub-Category'}
                  </label>
                  <select
                    value={form.subcategory || ''}
                    onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                    className="w-full mt-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                  >
                    <option value="">{isHi ? '— चुनें —' : '— Select —'}</option>
                    {getSubcategoriesForCategory(form.category).map((sub) => (
                      <option key={sub.id} value={sub.en}>
                        {isHi ? sub.hi : sub.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    {isHi ? 'खुलने का समय (Enter से नया समय)' : 'Timings (Press Enter for new slot)'}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={100}
                    value={form.timings}
                    onChange={(e) => setForm({ ...form, timings: e.target.value })}
                    placeholder={
                      isHi
                        ? 'सुबह 5:00 से 10:00\nशाम 5:00 से 10:00'
                        : 'Morning: 5:00 AM - 10:00 AM\nEvening: 5:00 PM - 10:00 PM'
                    }
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-brand-green whitespace-pre-wrap resize-y"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Phone *
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    WhatsApp *
                  </label>
                  <input
                    required
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-emerald-700 tracking-widest">
                  Full Street Address / Landmark (Plot/Shop, Street, Area, Pincode) *
                </label>
                <textarea
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="e.g. Plot No. 12, Near St. Thomas College, Kailash Nagar, Bhilai - 490006, CG"
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Offer Title
                  </label>
                  <input
                    value={form.offerTitle}
                    onChange={(e) => setForm({ ...form, offerTitle: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Offer Badge
                  </label>
                  <input
                    value={form.offerBadge}
                    onChange={(e) => setForm({ ...form, offerBadge: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Google Maps URL
                </label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Cover Image URL
                </label>
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Description (Hindi)
                </label>
                <textarea
                  rows={2}
                  value={form.descriptionHi}
                  onChange={(e) =>
                    setForm({ ...form, descriptionHi: e.target.value })
                  }
                  className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              {/* Gallery, Video, Social Links & VIP Banner */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-navy flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  Gallery, Video, Social Media & VIP Banner
                </p>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    Extra Gallery Image URLs (1 per line, max 14)
                  </label>
                  <textarea
                    rows={3}
                    value={galleryText}
                    onChange={(e) => setGalleryText(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      YouTube Video URL (Premium/VIP)
                    </label>
                    <input
                      value={form.videoUrl}
                      onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                      placeholder="https://youtu.be/..."
                      className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-amber-600 tracking-widest">
                      VIP Home Banner URL
                    </label>
                    <input
                      value={form.bannerUrl}
                      onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full mt-1 px-3 py-2.5 bg-amber-50/50 border border-amber-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Instagram URL
                    </label>
                    <input
                      value={form.instagramUrl}
                      onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                      className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Facebook URL
                    </label>
                    <input
                      value={form.facebookUrl}
                      onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                      className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      YouTube Channel
                    </label>
                    <input
                      value={form.youtubeUrl}
                      onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                      className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-black text-brand-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  {isHi ? 'मास्टर QR पेज पर दिखाएं' : 'Show on Master QR Page'}
                </label>
                <label className="flex items-center gap-2 text-xs font-black text-brand-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) =>
                      setForm({ ...form, isVerified: e.target.checked })
                    }
                  />
                  {isHi ? 'सत्यापित बैज' : 'Verified Badge'}
                </label>
                <label className="flex items-center gap-2 text-xs font-black text-brand-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm({ ...form, isFeatured: e.target.checked })
                    }
                  />
                  {isHi ? 'फ़ीचर्ड हाइलाइट' : 'Featured Highlight'}
                </label>
                <label className="flex items-center gap-2 text-xs font-black text-emerald-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hidePhone}
                    onChange={(e) =>
                      setForm({ ...form, hidePhone: e.target.checked })
                    }
                  />
                  {isHi ? 'फ़ोन नंबर छुपाएं (सिर्फ चैट)' : 'Hide Phone (Chat Only)'}
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase tracking-widest"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="flex-1 py-3.5 pamphlet-green text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg"
                >
                  {busyAction
                    ? isHi ? 'सेव हो रहा है...' : 'Saving...'
                    : editingBiz
                      ? isHi ? 'लाइव प्रोफ़ाइल अपडेट करें' : 'Update Live Profile'
                      : isHi ? 'स्थायी QR बनाएं' : 'Create Permanent QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Individual Business QR Modal */}
      {qrModalBiz && (
        <div
          className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrModalBiz(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-8 text-center shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setQrModalBiz(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="inline-block bg-emerald-50 text-brand-green px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3">
              {isHi ? 'स्थायी बिज़नेस QR' : 'Permanent Business QR'}
            </span>
            <h4 className="font-black text-xl text-brand-navy uppercase tracking-tight mb-4">
              {qrModalBiz.name}
            </h4>
            <div className="admin-biz-qr inline-block p-5 bg-slate-50 rounded-3xl ring-4 ring-slate-100 mb-4">
              <QRCodeSVG
                value={`${getPublicSiteOrigin()}/business/${qrModalBiz.id}`}
                size={190}
                level="H"
              />
            </div>
            <button
              onClick={() => {
                const url = `${getPublicSiteOrigin()}/business/${qrModalBiz.id}`;
                navigator.clipboard.writeText(url).then(() => {
                  setCopiedId(qrModalBiz.id);
                  setTimeout(() => setCopiedId(null), 2000);
                });
              }}
              className="w-full py-2.5 px-3 bg-slate-100 rounded-xl text-[10px] font-bold text-slate-600 flex items-center justify-center gap-2 mb-4"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === qrModalBiz.id
                ? 'Copied Permanent Link!'
                : `/business/${qrModalBiz.id}`}
            </button>
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    downloadSvgAsPng(
                      '.admin-biz-qr svg',
                      qrModalBiz.name,
                      `${qrModalBiz.id}-Permanent-QR.png`
                    )
                  }
                  className="flex-1 py-3 pamphlet-green text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5"
                >
                  <Download className="h-4 w-4" /> QR PNG
                </button>
                <Link
                  to={`/business/${qrModalBiz.id}`}
                  className="flex-1 py-3 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="h-4 w-4" /> Open
                </Link>
              </div>
              <button
                type="button"
                disabled={posterBusy}
                onClick={async () => {
                  const svg = document.querySelector('.admin-biz-qr svg') as SVGElement | null;
                  if (!svg) return;
                  setPosterBusy(true);
                  try {
                    await downloadPromoPoster(
                      qrModalBiz,
                      `${getPublicSiteOrigin()}/business/${qrModalBiz.id}`,
                      svg
                    );
                  } finally {
                    setPosterBusy(false);
                  }
                }}
                className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-brand-navy rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {posterBusy ? 'Creating Poster...' : 'Download Promo Poster PNG'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteBiz && (
        <div
          className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteBiz(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-8 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-black text-lg text-brand-navy uppercase mb-2">
              {isHi ? 'बिज़नेस हटाएं?' : 'Delete Business?'}
            </h4>
            <p className="text-xs text-slate-500 font-bold mb-6">
              {isHi
                ? <>क्या आप वाकई <strong>{confirmDeleteBiz.name}</strong> को हटाना चाहते हैं? यह मास्टर QR पेज और डेटाबेस से हट जाएगा।</>
                : <>Are you sure you want to delete <strong>{confirmDeleteBiz.name}</strong>? This removes it from the Master QR page and database.</>}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeleteBiz(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase"
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={busyAction}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase"
              >
                {busyAction
                  ? isHi ? 'हटाया जा रहा है...' : 'Deleting...'
                  : isHi ? 'हटाएं' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Verification Proof Photo Lightbox */}
      {proofPreviewUrl && (
        <div
          className="fixed inset-0 z-[2100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProofPreviewUrl(null)}
        >
          <button
            type="button"
            onClick={() => setProofPreviewUrl(null)}
            aria-label="Close proof preview"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={proofPreviewUrl}
            alt="Verification Document Proof"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
