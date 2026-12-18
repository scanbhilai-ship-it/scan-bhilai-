/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { BusinessProvider } from './context/BusinessContext';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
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
import AdminDashboard from './pages/Admin';
import { AnimatePresence } from 'motion/react';
import { useEffect } from 'react';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <BusinessProvider>
          <Router>
            <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
              <Header />
              <ScrollToTop />
              <div className="flex-1">
                <AnimatePresence mode="wait">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/business/:id" element={<BusinessProfile />} />
                    <Route path="/register" element={<RegisterBusiness />} />
                    <Route path="/category/:id" element={<CategoryView />} />
                    <Route path="/directory" element={<Directory />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<Privacy />} />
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
