import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Languages, MapPin, Menu, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';

const Header: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: "/", label: t.nav.home },
    { to: "/directory", label: t.nav.directory },
    { to: "/pricing", label: t.nav.pricing },
    { to: "/about", label: t.nav.about },
    { to: "/contact", label: t.nav.contact },
    { to: "/terms", label: language === 'hi' ? 'नियम' : 'Terms' },
    { to: "/privacy", label: language === 'hi' ? 'प्राइवेसी' : 'Privacy' },
    { to: "/admin", label: language === 'hi' ? 'एडमिन पैनल' : 'Admin Panel' },
  ];

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-sm shadow-sm ring-1 ring-slate-100">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 relative z-[1001]">
          <Link to="/" className="flex items-center gap-3 group" onClick={closeMenu}>
            <div className="relative">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy shadow-lg shadow-blue-900/20 transition-all group-hover:scale-105 group-hover:rotate-3 overflow-hidden border border-slate-700/50">
                <MapPin className="h-6 w-6 text-brand-green fill-brand-green/10" />
                {/* Animated Scanner Line */}
                <motion.div 
                  animate={{ top: ['-10%', '110%', '-10%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-x-0 h-0.5 bg-brand-green shadow-[0_0_10px_rgba(16,185,129,1)] z-10 opacity-60"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-brand-gold rounded-md flex items-center justify-center shadow-sm ring-2 ring-white">
                <div className="w-1.5 h-1.5 bg-brand-navy rounded-full animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1 group-hover:gap-1.5 transition-all">
                <span className="text-xl font-black text-brand-navy tracking-tighter leading-none">SMART</span>
                <span className="text-xl font-black text-brand-green tracking-tighter leading-none">QR</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-hidden">
                <span className="text-[7px] font-black text-brand-navy/40 uppercase tracking-[0.3em] leading-none">NETWORK</span>
                <div className="h-[1px] w-0 group-hover:w-4 bg-brand-gold/50 transition-all duration-500" />
                <span className="text-[7px] font-black text-brand-green uppercase tracking-[0.2em] leading-none opacity-0 group-hover:opacity-100 transition-opacity duration-500">BHILAI</span>
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.slice(0, 5).map((link) => (
              <Link 
                key={link.to} 
                to={link.to} 
                className={`text-[10px] font-black uppercase tracking-widest transition-colors ${
                  location.pathname === link.to ? 'text-brand-green' : 'text-brand-navy hover:text-brand-green'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/register" className="hidden sm:flex items-center gap-2 bg-brand-navy text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-brand-navy/90 transition-all active:scale-95 shadow-md">
              {t.nav.register}
            </Link>
            <button
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="group relative flex items-center gap-2 overflow-hidden rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm transition-all hover:border-brand-green/30 hover:bg-emerald-50/50 hover:shadow-md active:scale-95"
              aria-label="Toggle language"
            >
              <Languages className="h-4 w-4 text-slate-400 transition-colors group-hover:text-brand-green" />
              <div className="flex items-center gap-2 font-black text-[10px] uppercase tracking-[0.1em]">
                <span className={`transition-all duration-300 ${language === 'hi' ? 'text-brand-green scale-110' : 'text-slate-300'}`}>हिंदी</span>
                <span className="text-slate-200 font-normal opacity-50">/</span>
                <span className={`transition-all duration-300 ${language === 'en' ? 'text-brand-green scale-110' : 'text-slate-300'}`}>English</span>
              </div>
              <div className="absolute inset-0 -z-10 translate-y-full bg-gradient-to-t from-brand-green/5 to-transparent transition-transform duration-300 group-hover:translate-y-0" />
            </button>

            {/* Mobile Menu Toggle */}
            <button 
              className="md:hidden p-2 text-brand-navy hover:bg-slate-50 rounded-lg transition-colors relative z-[2000]"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="h-6 w-6 text-brand-green" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Menu - Outside Header Stacking Context */}
      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-[1500] md:hidden">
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
              className="fixed right-0 top-0 bottom-0 w-[240px] bg-white shadow-2xl border-l border-slate-100 overflow-y-auto flex flex-col z-[1501]"
            >
              <div className="p-6 pt-20 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 px-2 border-b border-slate-100 pb-2">Navigation</p>
                <div className="space-y-1">
                  {navLinks.map((link) => (
                    <Link 
                      key={link.to} 
                      to={link.to} 
                      onClick={closeMenu}
                      className={`flex items-center justify-between p-3.5 rounded-xl font-black uppercase tracking-tighter text-xs transition-all ${
                        location.pathname === link.to 
                          ? 'bg-emerald-50 text-brand-green' 
                          : 'text-brand-navy hover:bg-slate-50'
                      }`}
                    >
                      {link.label}
                      <ChevronRight className={`h-3 w-3 ${location.pathname === link.to ? 'opacity-100' : 'opacity-20'}`} />
                    </Link>
                  ))}
                </div>
                
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <Link 
                    to="/register" 
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-3 bg-brand-navy text-white p-4 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-blue-900/10 active:scale-95 transition-all"
                  >
                    <MapPin className="h-3 w-3" />
                    {t.nav.register}
                  </Link>
                </div>
              </div>

              <div className="p-8 text-center bg-slate-50 border-t border-slate-100">
                <p className="text-[8px] font-bold text-slate-300 uppercase tracking-[0.4em] mb-1">Smart QR Network</p>
                <p className="text-[10px] font-black text-brand-green uppercase tracking-widest">Bhilai - Durg</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
