import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Phone, Globe, MessageSquare, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { getPublicSiteOrigin, getPublicDisplayHost } from '../utils/siteUrl';

const Footer: React.FC = () => {
  const { t, language } = useLanguage();
  const publicOrigin = getPublicSiteOrigin();
  const displayHost = getPublicDisplayHost();

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="bg-brand-navy rounded-[2.5rem] p-6 md:p-10 text-white flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 rounded-full blur-3xl -mr-32 -mt-32" />
          
          <div className="md:w-2/3 space-y-4">
            <h3 className="text-2xl font-black italic uppercase tracking-tighter">
              {language === 'hi' ? 'आज ही जुड़ें!' : 'Join Today!'}
            </h3>
            <p className="text-white/70 text-base font-medium leading-tight max-w-md">
              {language === 'hi' 
                ? 'अपने बिजनेस को डिजिटल बनायें और हर कस्टमर तक पहुंचायें।' 
                : 'Make your business digital and reach every customer.'}
            </p>
            
            <div className="flex flex-wrap gap-4 pt-2">
              <a href="tel:7047100343" className="flex items-center gap-2 bg-brand-green text-white px-5 py-3 rounded-xl font-black shadow-lg shadow-emerald-900/20 hover:scale-105 transition-transform text-xs uppercase tracking-widest">
                <Phone className="h-4 w-4" />
                +91 7047100343
              </a>
              <Link to="/" className="flex items-center gap-2 bg-white/10 backdrop-blur-md text-white px-5 py-3 rounded-xl font-black border border-white/20 hover:bg-white/20 transition-all text-xs uppercase tracking-widest">
                <Globe className="h-4 w-4" />
                {displayHost}
              </Link>
            </div>
          </div>
          
          <div className="md:w-1/3 bg-white rounded-[1.5rem] p-4 text-brand-navy text-center border-b-6 border-brand-gold shadow-xl">
            <QRCodeSVG value={`${publicOrigin}/`} size={120} className="mx-auto mb-3" />
            <p className="text-[8px] font-black uppercase tracking-widest leading-none opacity-60">Smart QR Business Network</p>
            <p className="text-[10px] font-black text-brand-green uppercase tracking-[0.2em] mt-1">{t.bannerHighlight}</p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8 border-b border-slate-100 pb-12">
          <div className="flex flex-col gap-3">
             <h4 className="text-[10px] font-black uppercase tracking-widest text-brand-navy/40">Quick Links</h4>
             <Link to="/" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.home}</Link>
             <Link to="/directory" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.directory}</Link>
             <Link to="/pricing" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.pricing}</Link>
          </div>
          <div className="flex flex-col gap-3">
             <h4 className="text-[10px] font-black uppercase tracking-widest text-brand-navy/40">Company</h4>
             <Link to="/about" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.about}</Link>
             <Link to="/contact" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.contact}</Link>
             <Link to="/register" className="text-xs font-bold text-slate-600 hover:text-brand-green">{t.nav.register}</Link>
             <Link to="/admin" className="text-xs font-bold text-slate-600 hover:text-brand-green">{language === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}</Link>
          </div>
          <div className="flex flex-col gap-3">
             <h4 className="text-[10px] font-black uppercase tracking-widest text-brand-navy/40">Social</h4>
             <a href="#" className="text-xs font-bold text-slate-600 hover:text-brand-green">Instagram</a>
             <a href="#" className="text-xs font-bold text-slate-600 hover:text-brand-green">Facebook</a>
             <a href="#" className="text-xs font-bold text-slate-600 hover:text-brand-green">WhatsApp</a>
          </div>
          <div className="flex flex-col gap-3">
             <h4 className="text-[10px] font-black uppercase tracking-widest text-brand-navy/40">Help</h4>
             <Link to="/contact" className="text-xs font-bold text-slate-600 hover:text-brand-green">FAQs</Link>
             <Link to="/privacy" className="text-xs font-bold text-slate-600 hover:text-brand-green">{language === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</Link>
             <Link to="/terms" className="text-xs font-bold text-slate-600 hover:text-brand-green">{language === 'hi' ? 'नियम और शर्तें' : 'Terms & Conditions'}</Link>
          </div>
        </div>
        
        <div className="mt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-brand-green rounded-full flex items-center justify-center text-white">
               <MapPin className="h-3 w-3 fill-white" />
            </div>
            <span className="font-black text-brand-navy tracking-tight text-[10px] uppercase">SMART QR BUSINESS NETWORK</span>
            <div className="ml-2 h-3 w-[1px] bg-slate-200 hidden md:block" />
            <Link to="/" className="text-[10px] font-bold text-brand-green hover:underline hidden md:block">
              {displayHost}
            </Link>
          </div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            © 2026 BHILAI - DURG • DIGITAL LISTING
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
