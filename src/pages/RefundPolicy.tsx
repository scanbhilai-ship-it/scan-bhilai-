import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  RotateCcw,
  Sparkles,
  Crown,
  BadgeCheck,
  Mail,
  Phone,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { VERIFIED_BADGE_ADDON_PRICE } from '../types';
import Footer from '../components/Footer';

const RefundPolicy: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 max-w-4xl w-full mx-auto py-12 md:py-16 px-4"
      >
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-500 hover:text-brand-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isHi ? 'होमपेज पर वापस जाएं' : 'Back to Home'}
          </Link>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-brand-green flex-shrink-0">
            <RotateCcw className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-brand-navy uppercase italic">
              {isHi ? 'रिफंड एवं रद्दीकरण नीति' : 'Refund & Cancellation Policy'}
            </h1>
            <p className="text-xs font-bold text-slate-500 mt-1">
              {isHi
                ? 'अंतिम अपडेट: दिसंबर 2026 • स्कैन भिलाई (स्मार्ट QR बिजनेस नेटवर्क)'
                : 'Last Updated: December 2026 • Scan Bhilai (Smart QR Business Network)'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 md:p-10 shadow-xl border border-slate-100 space-y-6 text-slate-700 font-medium leading-relaxed">
          <p className="text-sm md:text-base text-slate-600">
            {isHi
              ? 'स्कैन भिलाई पर भुगतान और सेवाओं में पारदर्शिता रखने के लिए फ्री ट्रायल, पेड सब्सक्रिप्शन और ₹499 वेरिफिकेशन ऐड-ऑन के लिए नीचे अलग-अलग व स्पष्ट रिफंड नियम दिए गए हैं।'
              : 'To ensure complete transparency, separate refund and cancellation rules apply to our Free Trial, Paid Subscription plans, and the ₹499 Verified & Trusted Badge add-on as outlined below.'}
          </p>

          {/* 1. Free Trial */}
          <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 md:p-6 space-y-2.5">
            <div className="flex items-center gap-2.5 text-brand-navy">
              <Sparkles className="h-5 w-5 text-sky-600 flex-shrink-0" />
              <h2 className="text-lg font-black uppercase tracking-tight">
                {isHi ? '1. 30-दिन फ्री ट्रायल (₹0)' : '1. 30-Day Free Trial (₹0)'}
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {isHi ? (
                <>
                  <li>30-दिन के फ्री ट्रायल के लिए कोई शुल्क (₹0) नहीं लिया जाता है, इसलिए इसमें कोई रिफंड लागू नहीं होता।</li>
                  <li>30 दिन पूरे होने पर आपकी लिस्टिंग अपने-आप <strong>Expired / Paused</strong> हो जाती है और कोई ऑटो-पेमेंट या छिपा शुल्क नहीं कटता।</li>
                  <li>30 दिन का फ्री ट्रायल प्रति अकाउंट / मोबाइल नंबर केवल <strong>1 विज्ञापन</strong> के लिए है; इसके बाद जारी रखने या दूसरा विज्ञापन लगाने के लिए Starter, Premium या VIP प्लान चुनना होगा।</li>
                </>
              ) : (
                <>
                  <li>No payment (₹0) is charged for the 30-Day Free Trial, so no refund applies.</li>
                  <li>There is no auto-debit or hidden charge. When the trial ends, your listing automatically changes to <strong>Expired / Paused</strong>.</li>
                  <li>The 30-day Free Trial is strictly limited to <strong>1 advertisement</strong> per account / mobile number; upgrade to a Starter, Premium, or VIP plan to continue or post additional ads.</li>
                </>
              )}
            </ul>
          </section>

          {/* 2. Paid Subscription */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 md:p-6 space-y-2.5">
            <div className="flex items-center gap-2.5 text-brand-navy">
              <Crown className="h-5 w-5 text-emerald-600 flex-shrink-0" />
              <h2 className="text-lg font-black uppercase tracking-tight">
                {isHi
                  ? '2. पेड सब्सक्रिप्शन प्लान (Starter / Premium / VIP)'
                  : '2. Paid Subscription Plans (Starter / Premium / VIP)'}
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {isHi ? (
                <>
                  <li><strong>सक्रिय (Activation) होने के बाद शुल्क नॉन-रिफंडेबल है:</strong> एक बार एडमिन द्वारा आपका UPI भुगतान सत्यापित कर आपका Starter, Premium या VIP प्लान (3 माह / 6 माह / 12 माह) चालू कर दिया जाए, तो प्लान की फीस <strong>वापस (Refund) नहीं की जाएगी</strong>।</li>
                  <li>समय से पहले प्लान रद्द करने या बचे हुए दिनों के लिए आंशिक (partial / pro-rata) रिफंड नहीं दिया जाता।</li>
                  <li>यदि कोई भुगतान गलती से दो बार हो गया है या भुगतान के बाद आपका प्लान चालू होने से पहले रद्द करना है, तो वैध UPI UTR / स्क्रीनशॉट के साथ <strong>7 दिनों</strong> के भीतर ईमेल करें। सत्यापन के बाद पात्र राशि 5–7 कार्यदिवसों में लौटाई जाएगी।</li>
                </>
              ) : (
                <>
                  <li><strong>Non-Refundable After Activation:</strong> Once your UPI payment is verified and your Starter, Premium, or VIP subscription (3 / 6 / 12 months) is activated by the Admin, the subscription fee is <strong>strictly non-refundable</strong>.</li>
                  <li>No partial or pro-rata refunds are issued for early cancellation, account deletion, or unused subscription duration.</li>
                  <li>For accidental duplicate payments or payments that have <strong>not yet been activated</strong>, please email us within <strong>7 days</strong> with your valid UPI UTR / receipt for manual verification. Approved refunds are processed within 5–7 business days.</li>
                </>
              )}
            </ul>
          </section>

          {/* 3. Verified Badge Add-on */}
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 md:p-6 space-y-2.5">
            <div className="flex items-center gap-2.5 text-brand-navy">
              <BadgeCheck className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <h2 className="text-lg font-black uppercase tracking-tight">
                {isHi
                  ? `3. ₹${VERIFIED_BADGE_ADDON_PRICE} वेरिफिकेशन ऐड-ऑन (Verified & Trusted Badge)`
                  : `3. ₹${VERIFIED_BADGE_ADDON_PRICE} Verification Add-on (Verified & Trusted Badge)`}
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {isHi ? (
                <>
                  <li><strong>वेरिफिकेशन / एक्टिवेशन के बाद नॉन-रिफंडेबल:</strong> ₹{VERIFIED_BADGE_ADDON_PRICE}/वर्ष का यह शुल्क दस्तावेज़ों (GST/Shop Proof) की मैनुअल व भौतिक जाँच प्रक्रिया के लिए लिया जाता है। एक बार वेरिफिकेशन प्रक्रिया या बैज एक्टिवेशन पूरा होने के बाद यह शुल्क <strong>पूरी तरह नॉन-रिफंडेबल</strong> होगा।</li>
                  <li>यदि सबमिट किए गए दस्तावेज़ अस्पष्ट या अधूरे होने के कारण अस्वीकृत होते हैं, तो आप <strong>15 दिनों</strong> के भीतर बिना किसी अतिरिक्त शुल्क के सही दस्तावेज़ दोबारा जमा कर सकते हैं।</li>
                  <li>जाँच में जानबूझकर फर्जी दस्तावेज़ देने पर आवेदन अस्वीकार कर दिया जाएगा और शुल्क वापस नहीं होगा।</li>
                </>
              ) : (
                <>
                  <li><strong>Non-Refundable After Verification / Activation:</strong> The ₹{VERIFIED_BADGE_ADDON_PRICE}/year fee covers manual physical and document verification effort. Once verification review or badge activation has been completed, the fee is <strong>strictly non-refundable</strong>.</li>
                  <li>If submitted proof is incomplete or unreadable, merchants may re-submit valid documents within <strong>15 days</strong> at no extra charge.</li>
                  <li>Applications found with forged or misleading documents will be rejected without a refund.</li>
                </>
              )}
            </ul>
          </section>

          {/* Important Note */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-brand-navy flex-shrink-0 mt-0.5" />
            <p className="text-xs md:text-sm text-slate-600">
              {isHi
                ? 'किसी भी विवाद या भुगतान जाँच (failed / duplicate UTR) के लिए कृपया हमें सीधे ईमेल या WhatsApp पर संपर्क करें। किसी भी स्थिति में चार्ज या डुप्लीकेट पेमेंट की जाँच के लिए 12-अंकों का UTR नंबर आवश्यक है।'
                : 'For any payment dispute or duplicate UTR review, please contact us directly with your 12-digit UPI UTR / Transaction ID and registered business name.'}
            </p>
          </div>

          {/* Contact Box */}
          <section className="rounded-2xl bg-brand-navy text-white p-6 space-y-3">
            <h3 className="text-base font-black uppercase tracking-wider text-emerald-300">
              {isHi ? 'भुगतान एवं रिफंड सहायता संपर्क' : 'Payment & Refund Support Contact'}
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm font-bold">
              <a
                href="mailto:scanbhilai@gmail.com"
                className="inline-flex items-center gap-2 hover:text-emerald-300"
              >
                <Mail className="h-4 w-4 text-emerald-400" />
                scanbhilai@gmail.com
              </a>
              <a
                href="tel:7047100343"
                className="inline-flex items-center gap-2 hover:text-emerald-300"
              >
                <Phone className="h-4 w-4 text-emerald-400" />
                +91 7047100343
              </a>
            </div>
            <p className="text-xs text-white/70">
              {isHi
                ? 'प्रतिक्रिया समय: सामान्यतः 2–3 कार्यदिवस। पात्र रिफंड स्वीकृति के 5–7 कार्यदिवस के भीतर प्रोसेस किए जाते हैं।'
                : 'Response Time: Usually within 2–3 business days. Eligible refunds are processed within 5–7 business days of approval.'}
            </p>
          </section>
        </div>
      </motion.main>
      <Footer />
    </div>
  );
};

export default RefundPolicy;
