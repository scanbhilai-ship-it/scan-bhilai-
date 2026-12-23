import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import {
  Languages,
  MapPin,
  Menu,
  X,
  ChevronRight,
  User,
  Store,
  Heart,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import RoleSelectionModal from './RoleSelectionModal';
import {
  ACCOUNT_ROLE_EVENT,
  AccountRole,
  readAccountRole,
  readLocalSavedShops,
  saveAccountRole,
} from '../utils/customerStorage';

const Header: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { user, isAdmin, signInWithGoogle } = useBusinesses();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [savedCount, setSavedCount] = useState<number>(() => readLocalSavedShops().length);
  const [accountRole, setAccountRole] = useState<AccountRole | null>(() =>
    readAccountRole(user?.uid)
  );
  const location = useLocation();
  const navigate = useNavigate();
  const isHi = language === 'hi';

  useEffect(() => {
    setAccountRole(readAccountRole(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    const syncState = () => {
      setAccountRole(readAccountRole(user?.uid));
      setSavedCount(readLocalSavedShops().length);
    };
    window.addEventListener(ACCOUNT_ROLE_EVENT, syncState);
    window.addEventListener('storage', syncState);
    const onFocus = () => setSavedCount(readLocalSavedShops().length);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener(ACCOUNT_ROLE_EVENT, syncState);
      window.removeEventListener('storage', syncState);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.uid]);

  // Keep saved badge fresh when navigating between pages
  useEffect(() => {
    setSavedCount(readLocalSavedShops().length);
  }, [location.pathname]);

  const primaryDesktopLinks = [
    { to: '/', label: t.nav.home },
    { to: '/directory', label: t.nav.directory },
    { to: '/offers', label: isHi ? 'ऑफर्स' : 'Offers' },
    { to: '/services', label: isHi ? 'सर्विसेज' : 'Services' },
    { to: '/pricing', label: t.nav.pricing },
  ];

  const roleNavLinks =
    user && accountRole === 'customer'
      ? [{ to: '/account', label: isHi ? 'ग्राहक पैनल' : 'Customer Panel' }]
      : user && accountRole === 'merchant'
        ? [{ to: '/merchant', label: isHi ? 'व्यापारी पैनल' : 'Merchant Panel' }]
        : [];

  const mobileNavLinks = [
    { to: '/', label: t.nav.home },
    { to: '/directory', label: t.nav.directory },
    { to: '/offers', label: isHi ? 'लोकल ऑफर्स' : 'Local Offers' },
    { to: '/requests', label: isHi ? 'सर्विस चाहिए?' : 'Need a Service?' },
    { to: '/services', label: isHi ? 'डिजिटल सर्विसेज' : 'Digital Services' },
    { to: '/jobs', label: isHi ? 'लोकल जॉब्स' : 'Local Jobs' },
    { to: '/properties', label: isHi ? 'प्रॉपर्टी फाइंडर' : 'Property Finder' },
    { to: '/opportunities', label: isHi ? 'बिजनेस अवसर नेटवर्क' : 'Business Opportunities' },
    { to: '/pricing', label: t.nav.pricing },
    ...roleNavLinks,
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
    { to: '/terms', label: isHi ? 'नियम व शर्तें' : 'Terms & Conditions' },
    { to: '/privacy', label: isHi ? 'प्राइवेसी नीति' : 'Privacy Policy' },
    ...(isAdmin
      ? [{ to: '/admin', label: isHi ? 'एडमिन पैनल' : 'Admin Panel' }]
      : []),
  ];

  const closeMenu = () => setIsMenuOpen(false);

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    closeMenu();
    if (q) {
      navigate(`/directory?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/directory');
    }
  };

  const handleQuickRoleLogin = async (role: AccountRole) => {
    closeMenu();
    try {
      let uid = user?.uid || null;
      if (!uid) {
        const signedIn = await signInWithGoogle();
        uid = signedIn?.uid || null;
      }
      if (uid) {
        saveAccountRole(role, uid);
        navigate(role === 'merchant' ? '/merchant' : '/account');
      } else {
        setIsRoleModalOpen(true);
      }
    } catch {
      setIsRoleModalOpen(true);
    }
  };

  const handleSavedClick = () => {
    closeMenu();
    if (user && accountRole === 'merchant') {
      saveAccountRole('customer', user.uid);
    }
    navigate('/account');
  };

  return (
    <>
      <header className="sticky top-0 z-[1000] w-full max-w-full overflow-x-clip bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200/80">
        {/* Subtle brand accent top hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-brand-navy via-brand-green to-brand-gold" />

        {/* Row 1: Brand + Right Controls */}
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8 gap-2 min-w-0">
          {/* Left: Scan Bhilai Logo + Tagline */}
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0 flex-shrink" onClick={closeMenu}>
            <div className="relative">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-brand-navy shadow-md shadow-slate-900/20 transition-all group-hover:scale-105 overflow-hidden border border-emerald-500/30">
                <MapPin className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-brand-green fill-brand-green/15" />
                <motion.div
                  animate={{ top: ['-10%', '110%', '-10%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-x-0 h-0.5 bg-brand-green shadow-[0_0_8px_rgba(16,185,129,1)] z-10 opacity-70"
                />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-brand-gold rounded-full flex items-center justify-center shadow-sm ring-2 ring-white">
                <div className="w-1 h-1 bg-brand-navy rounded-full" />
              </div>
            </div>
            <div className="flex flex-col leading-none min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-base sm:text-lg font-black text-brand-navy tracking-tight">
                  Scan
                </span>
                <span className="text-base sm:text-lg font-black text-brand-green tracking-tight">
                  Bhilai
                </span>
              </div>
              <span className="text-[7px] sm:text-[8px] font-black text-slate-500 uppercase tracking-[0.1em] sm:tracking-[0.14em] mt-0.5 truncate max-w-[140px] sm:max-w-none">
                LOCAL TRUST • DIGITAL GROWTH
              </span>
            </div>
          </Link>

          {/* Desktop Center Nav */}
          <nav className="hidden xl:flex items-center gap-4">
            {primaryDesktopLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap ${
                  location.pathname === link.to
                    ? 'text-brand-green'
                    : 'text-brand-navy/80 hover:text-brand-green'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Controls: EN/हिं, Saved (Heart), Compact Customer / Merchant Login */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden md:flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider hover:bg-amber-100 transition-all whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                {isHi ? 'एडमिन' : 'Admin'}
              </Link>
            )}

            {/* Language Toggle (EN/हिं) */}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 sm:px-2.5 py-1.5 shadow-sm transition-all hover:border-brand-green/40 hover:bg-emerald-50 active:scale-95"
              aria-label="Toggle language"
            >
              <Languages className="h-3.5 w-3.5 text-brand-green" />
              <span className="font-black text-[10px] uppercase tracking-wider text-brand-navy">
                {isHi ? 'EN' : 'हिं'}
              </span>
            </button>

            {/* Saved (Heart) Icon */}
            <button
              type="button"
              onClick={handleSavedClick}
              aria-label={isHi ? 'पसंदीदा दुकानें' : 'Saved Shops'}
              title={isHi ? 'पसंदीदा दुकानें' : 'Saved Shops'}
              className="relative flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 transition-all active:scale-95"
            >
              <Heart
                className={`h-4 w-4 ${savedCount > 0 ? 'fill-rose-500 text-rose-500' : ''}`}
              />
              {savedCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-green text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                  {savedCount > 9 ? '9+' : savedCount}
                </span>
              )}
            </button>

            {/* Desktop/Tablet Compact Role Login Buttons */}
            {user && accountRole === 'customer' ? (
              <Link
                to="/account"
                className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-600 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider hover:bg-emerald-700 transition-all whitespace-nowrap shadow-sm"
              >
                <User className="h-3.5 w-3.5 flex-shrink-0" />
                {isHi ? 'ग्राहक पैनल' : 'Customer Panel'}
              </Link>
            ) : user && accountRole === 'merchant' ? (
              <Link
                to="/merchant"
                className="hidden sm:inline-flex items-center gap-1.5 bg-brand-navy text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider hover:bg-slate-800 transition-all whitespace-nowrap shadow-sm"
              >
                <Store className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
                {isHi ? 'व्यापारी पैनल' : 'Merchant Panel'}
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleQuickRoleLogin('customer')}
                  className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 px-2.5 py-1.5 rounded-full text-[10px] font-black tracking-wide transition-all whitespace-nowrap"
                >
                  <User className="h-3 w-3 text-emerald-600" />
                  {isHi ? 'ग्राहक लॉगिन' : 'Customer Login'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickRoleLogin('merchant')}
                  className="inline-flex items-center gap-1 bg-brand-navy text-white hover:bg-slate-800 px-2.5 py-1.5 rounded-full text-[10px] font-black tracking-wide transition-all whitespace-nowrap shadow-sm"
                >
                  <Store className="h-3 w-3 text-brand-gold" />
                  {isHi ? 'व्यापारी लॉगिन' : 'Merchant Login'}
                </button>
              </div>
            )}

            <button
              className="xl:hidden p-1.5 text-brand-navy hover:bg-slate-100 rounded-lg transition-colors relative z-[2000]"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="h-5 w-5 text-brand-green" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Row 2: Sleek Rounded Search Bar right below Header (+ mobile compact role buttons) */}
        <div className="border-t border-slate-100 bg-white/95 w-full max-w-full overflow-hidden">
          <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
            <form onSubmit={handleHeaderSearch} className="relative flex-1 w-full max-w-full min-w-0">
              <div className="flex items-center w-full max-w-full overflow-hidden bg-slate-50 rounded-full border border-slate-200/90 focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100 pl-3.5 pr-1 py-1 transition-all shadow-inner shadow-slate-100">
                <Search className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder={
                    isHi
                      ? 'भिलाई-दुर्ग में दुकान, सर्विस, ऑफर या नाम खोजें...'
                      : 'Search shops, services, offers in Bhilai-Durg...'
                  }
                  className="w-full bg-transparent px-2.5 py-1 text-xs sm:text-sm font-medium text-brand-navy placeholder-slate-400 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="bg-brand-green hover:bg-emerald-600 text-white px-3.5 sm:px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 flex-shrink-0"
                >
                  {isHi ? 'खोजें' : 'Search'}
                </button>
              </div>
            </form>

            {/* Compact mobile-only role buttons right under the search bar */}
            <div className="flex sm:hidden items-center gap-2">
              {user && accountRole === 'customer' ? (
                <Link
                  to="/account"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-600 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm"
                >
                  <User className="h-3 w-3" />
                  {isHi ? 'ग्राहक पैनल' : 'Customer Panel'}
                </Link>
              ) : user && accountRole === 'merchant' ? (
                <Link
                  to="/merchant"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-brand-navy text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm"
                >
                  <Store className="h-3 w-3 text-brand-gold" />
                  {isHi ? 'व्यापारी पैनल' : 'Merchant Panel'}
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void handleQuickRoleLogin('customer')}
                    className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded-full text-[10px] font-black tracking-wide"
                  >
                    <User className="h-3 w-3 text-emerald-600" />
                    {isHi ? 'ग्राहक लॉगिन' : 'Customer Login'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickRoleLogin('merchant')}
                    className="flex-1 inline-flex items-center justify-center gap-1 bg-brand-navy text-white px-2.5 py-1.5 rounded-full text-[10px] font-black tracking-wide shadow-sm"
                  >
                    <Store className="h-3 w-3 text-brand-gold" />
                    {isHi ? 'व्यापारी लॉगिन' : 'Merchant Login'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-[1500] xl:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-brand-navy/40 backdrop-blur-md"
              onClick={closeMenu}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[275px] bg-white shadow-2xl border-l border-slate-100 overflow-y-auto flex flex-col z-[1501]"
            >
              <div className="p-5 pt-16 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-2 border-b border-slate-100 pb-2">
                  {isHi ? 'मेनू' : 'Navigation'}
                </p>
                <div className="space-y-0.5">
                  {mobileNavLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={closeMenu}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl font-black uppercase tracking-tight text-xs transition-all ${
                        location.pathname === link.to
                          ? 'bg-emerald-50 text-brand-green'
                          : 'text-brand-navy hover:bg-slate-50'
                      }`}
                    >
                      {link.label}
                      <ChevronRight
                        className={`h-3.5 w-3.5 ${
                          location.pathname === link.to ? 'opacity-100' : 'opacity-20'
                        }`}
                      />
                    </Link>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 bg-brand-navy text-white p-3.5 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg active:scale-95 transition-all"
                  >
                    <MapPin className="h-3.5 w-3.5 text-brand-gold" />
                    {t.nav.register}
                  </Link>
                </div>
              </div>

              <div className="p-5 text-center bg-slate-50 border-t border-slate-100">
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.25em] mb-0.5">
                  LOCAL TRUST • DIGITAL GROWTH
                </p>
                <p className="text-[10px] font-black text-brand-green uppercase tracking-widest">
                  Scan Bhilai • Smart QR
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <RoleSelectionModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </>
  );
};

export default Header;
