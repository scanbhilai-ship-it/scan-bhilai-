/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { Home as HomeIcon, Search, LayoutGrid } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { BusinessProvider } from './context/BusinessContext';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import OfflineIndicator from './components/OfflineIndicator';
import QrBackGuard from './components/QrBackGuard';
import Home from './pages/Home';
import Footer from './components/Footer';
import { RoleSelectionContent } from './components/RoleSelectionModal';
import { trackSiteVisit } from './utils/siteAnalytics';

// Lazy-load secondary routes so initial mobile load stays fast while keeping every feature intact
const BusinessProfile = lazy(() => import('./pages/BusinessProfile'));
const RegisterBusiness = lazy(() => import('./pages/RegisterBusiness'));
const CategoryView = lazy(() => import('./pages/CategoryView'));
const Categories = lazy(() => import('./pages/Categories'));
const Directory = lazy(() => import('./pages/Directory'));
const About = lazy(() => import('./pages/About'));
const PricingPage = lazy(() => import('./pages/Pricing'));
const Contact = lazy(() => import('./pages/Contact'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const AdminDashboard = lazy(() => import('./pages/Admin'));
const Offers = lazy(() => import('./pages/Offers'));
const Services = lazy(() => import('./pages/Services'));
const Requests = lazy(() => import('./pages/Requests'));
const Jobs = lazy(() => import('./pages/Jobs'));
const Properties = lazy(() => import('./pages/Properties'));
const Opportunities = lazy(() => import('./pages/Opportunities'));
const MerchantDashboard = lazy(() => import('./pages/MerchantDashboard'));
const CustomerAccount = lazy(() => import('./pages/CustomerAccount'));
const Chat = lazy(() => import('./pages/Chat'));

const RouteLoader = () => (
  <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] bg-slate-50 gap-3 px-4">
    <div className="w-10 h-10 rounded-full border-4 border-emerald-200 border-t-brand-green animate-spin" />
    <p className="text-xs font-black uppercase tracking-widest text-brand-navy/60">
      Loading...
    </p>
  </div>
);

const NotFoundPage = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-navy text-brand-gold flex items-center justify-center font-black text-2xl shadow-md">
            404
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-black text-brand-navy tracking-tight">
              {isHi ? 'यह पेज उपलब्ध नहीं है' : 'Page Not Found'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
              {isHi
                ? 'लिंक पुराना या गलत हो सकता है। नीचे से होम पेज, डायरेक्टरी या सभी कैटेगरी खोलें।'
                : 'This link may be outdated or incorrect. Use the buttons below to explore Scan Bhilai.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-brand-green hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-colors"
            >
              <HomeIcon className="h-3.5 w-3.5" />
              {isHi ? 'होम' : 'Home'}
            </Link>
            <Link
              to="/directory"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-brand-navy hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              {isHi ? 'डायरेक्टरी' : 'Directory'}
            </Link>
            <Link
              to="/categories"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-navy text-xs font-black uppercase tracking-wider transition-colors"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {isHi ? 'कैटेगरी' : 'Categories'}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

// Scroll to top (or hash target) on route change
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const AppShell = () => {
  const { pathname } = useLocation();
  const isChatThread = /^\/chat\/[^/]+/.test(pathname);

  return (
    <div
      className={`w-full max-w-full bg-slate-50 font-sans text-slate-900 flex flex-col overflow-x-hidden ${
        isChatThread
          ? 'min-h-screen max-md:h-dvh max-md:min-h-0 max-md:overflow-hidden pb-0'
          : 'min-h-screen pb-24 lg:pb-0'
      }`}
    >
      <Header />
      <QrBackGuard />
      <ScrollToTop />
      <div className="flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<RouteLoader />}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/business/:id" element={<BusinessProfile />} />
                <Route path="/business/:id/*" element={<BusinessProfile />} />
                <Route path="/register" element={<RegisterBusiness />} />
                <Route path="/category/:id" element={<CategoryView />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/directory" element={<Directory />} />
                <Route path="/offers" element={<Offers />} />
                <Route path="/services" element={<Services />} />
                <Route path="/requests" element={<Requests />} />
                <Route path="/jobs" element={<Jobs />} />
                <Route path="/properties" element={<Properties />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/merchant" element={<MerchantDashboard />} />
                <Route path="/account" element={<CustomerAccount />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/chat/:chatId" element={<Chat />} />
                <Route
                  path="/login"
                  element={
                    <div className="flex flex-col min-h-screen bg-slate-50">
                      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
                        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-10 max-w-2xl w-full">
                          <RoleSelectionContent />
                        </div>
                      </main>
                      <Footer />
                    </div>
                  }
                />
                <Route path="/about" element={<About />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </div>
      <OfflineIndicator />
      <BottomNav />
    </div>
  );
};

export default function App() {
  useEffect(() => {
    void trackSiteVisit();
  }, []);

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <BusinessProvider>
          <Router>
            <AppShell />
          </Router>
        </BusinessProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
