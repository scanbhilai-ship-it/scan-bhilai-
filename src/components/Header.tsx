import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { Languages, MapPin, Menu, X, ChevronRight, User, Store, LogIn } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import RoleSelectionModal from './RoleSelectionModal';
import {
  ACCOUNT_ROLE_EVENT,
  AccountRole,
  readAccountRole,
} from '../utils/customerStorage';

const Header: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { user, isAdmin } = useBusinesses();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [accountRole, setAccountRole] = useState<AccountRole | null>(() =>
    readAccountRole(user?.uid)
  );
  const location = useLocation();
  const isHi = language === 'hi';

  useEffect(() => {
    setAccountRole(readAccountRole(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    const syncRole = () => setAccountRole(readAccountRole(user?.uid));
    window.addEventListener(ACCOUNT_ROLE_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ACCOUNT_ROLE_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, [user?.uid]);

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
  const openRoleModal = () => {
    closeMenu();
    setIsRoleModalOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-sm shadow-sm ring-1 ring-slate-100">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8 relative z-[1001] gap-2">
          <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0" onClick={closeMenu}>
            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy shadow-lg shadow-blue-900/20 transition-all group-hover:scale-105 overflow-hidden border border-slate-700/50">
                <MapPin className="h-5 w-5 text-brand-green fill-brand-green/10" />
                <motion.div
                  animate={{ top: ['-10%', '110%', '-10%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-x-0 h-0.5 bg-brand-green shadow-[0_0_10px_rgba(16,185,129,1)] z-10 opacity-60"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-brand-gold rounded-md flex items-center justify-center shadow-sm ring-2 ring-white">
                <div className="w-1.5 h-1.5 bg-brand-navy rounded-full animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-0.5">
                <span className="text-lg sm:text-xl font-black text-brand-navy tracking-tighter leading-none">
                  SMART
                </span>
                <span className="text-lg sm:text-xl font-black text-brand-green tracking-tighter leading-none">
                  QR
                </span>
              </div>
              <span className="text-[7px] font-black text-brand-navy/40 uppercase tracking-[0.25em] leading-none mt-0.5">
                SCAN BHILAI
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5">
            {primaryDesktopLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap ${
                  location.pathname === link.to
                    ? 'text-brand-green'
                    : 'text-brand-navy hover:text-brand-green'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-100 transition-all whitespace-nowrap"
              >
                {isHi ? 'एडमिन पैनल' : 'Admin Panel'}
              </Link>
            )}

            {user && accountRole === 'customer' ? (
              <Link
                to="/account"
                className="hidden sm:flex items-center gap-1.5 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-emerald-700 transition-all whitespace-nowrap shadow-sm"
              >
                <User className="h-3.5 w-3.5 flex-shrink-0" />
                {isHi ? 'ग्राहक पैनल' : 'Customer Panel'}
              </Link>
            ) : user && accountRole === 'merchant' ? (
              <Link
                to="/merchant"
                className="hidden sm:flex items-center gap-1.5 bg-brand-navy text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-slate-800 transition-all whitespace-nowrap shadow-sm"
              >
                <Store className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
                {isHi ? 'व्यापारी पैनल' : 'Merchant Panel'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={openRoleModal}
                className="hidden sm:flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-emerald-100 transition-all whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5 flex-shrink-0" />
                {user
                  ? isHi
                    ? 'डैशबोर्ड चुनें'
                    : 'Dashboard'
                  : isHi
                    ? 'लॉगिन / अकाउंट'
                    : 'Login / Account'}
              </button>
            )}

            <Link
              to="/register"
              className="hidden lg:flex items-center gap-1.5 bg-brand-navy text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-brand-navy/90 transition-all active:scale-95 shadow-md whitespace-nowrap"
            >
              {t.nav.register}
            </Link>

            <button
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 shadow-sm transition-all hover:border-brand-green/30 hover:bg-emerald-50/50 active:scale-95"
              aria-label="Toggle language"
            >
              <Languages className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-black text-[10px] uppercase tracking-wider text-brand-green">
                {isHi ? 'EN' : 'हिंदी'}
              </span>
            </button>

            <button
              className="lg:hidden p-2 text-brand-navy hover:bg-slate-50 rounded-lg transition-colors relative z-[2000]"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="h-6 w-6 text-brand-green" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-[1500] lg:hidden">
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
              className="fixed right-0 top-0 bottom-0 w-[270px] bg-white shadow-2xl border-l border-slate-100 overflow-y-auto flex flex-col z-[1501]"
            >
              <div className="p-5 pt-16 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-2 border-b border-slate-100 pb-2">
                  {language === 'hi' ? 'मेनू' : 'Navigation'}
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
                  {(!user || !accountRole) && (
                    <button
                      type="button"
                      onClick={openRoleModal}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white p-3 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-md active:scale-95 transition-all"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      {user
                        ? isHi
                          ? 'डैशबोर्ड चुनें'
                          : 'Choose Dashboard'
                        : isHi
                          ? 'लॉगिन / अकाउंट'
                          : 'Login / Account'}
                    </button>
                  )}
                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 bg-brand-navy text-white p-3.5 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg active:scale-95 transition-all"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {t.nav.register}
                  </Link>
                </div>
              </div>

              <div className="p-5 text-center bg-slate-50 border-t border-slate-100">
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.35em] mb-0.5">
                  Scan Bhilai • Smart QR
                </p>
                <p className="text-[10px] font-black text-brand-green uppercase tracking-widest">
                  Bhilai • Durg • Rajnandgaon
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
