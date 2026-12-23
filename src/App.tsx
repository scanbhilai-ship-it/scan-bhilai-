/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { BusinessProvider } from './context/BusinessContext';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import QrBackGuard from './components/QrBackGuard';
import Home from './pages/Home';
import BusinessProfile from './pages/BusinessProfile';
import RegisterBusiness from './pages/RegisterBusiness';
import CategoryView from './pages/CategoryView';
import Directory from './pages/Directory';
import About from './pages/About';
import PricingPage from './pages/Pricing';
import Contact from './pages/Contact';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import RefundPolicy from './pages/RefundPolicy';
import AdminDashboard from './pages/Admin';
import Offers from './pages/Offers';
import Services from './pages/Services';
import Requests from './pages/Requests';
import Jobs from './pages/Jobs';
import Properties from './pages/Properties';
import Opportunities from './pages/Opportunities';
import MerchantDashboard from './pages/MerchantDashboard';
import CustomerAccount from './pages/CustomerAccount';
import { RoleSelectionContent } from './components/RoleSelectionModal';
import Footer from './components/Footer';
import { AnimatePresence } from 'motion/react';
import { useEffect } from 'react';
import { trackSiteVisit } from './utils/siteAnalytics';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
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
            <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col overflow-x-hidden">
              <Header />
              <QrBackGuard />
              <ScrollToTop />
              <div className="flex-1">
                <AnimatePresence mode="wait">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/business/:id" element={<BusinessProfile />} />
                    <Route path="/register" element={<RegisterBusiness />} />
                    <Route path="/category/:id" element={<CategoryView />} />
                    <Route path="/directory" element={<Directory />} />
                    <Route path="/offers" element={<Offers />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/requests" element={<Requests />} />
                    <Route path="/jobs" element={<Jobs />} />
                    <Route path="/properties" element={<Properties />} />
                    <Route path="/opportunities" element={<Opportunities />} />
                    <Route path="/merchant" element={<MerchantDashboard />} />
                    <Route path="/account" element={<CustomerAccount />} />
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
                  </Routes>
                </AnimatePresence>
              </div>
            </div>
          </Router>
        </BusinessProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
