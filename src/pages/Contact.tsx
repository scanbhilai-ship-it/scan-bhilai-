import React from 'react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { Phone, Mail, MapPin, MessageSquare, Clock } from 'lucide-react';

const Contact: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <span className="text-brand-green font-black uppercase tracking-widest text-[10px] bg-emerald-50 px-4 py-1.5 rounded-full mb-4 inline-block">
              Support
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-brand-navy tracking-tighter uppercase italic">
              {t.contact}
            </h1>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-12 mb-20">
            {/* Contact Info */}
            <div className="space-y-8">
              <div className="bg-brand-navy rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 rounded-full blur-3xl -mr-32 -mt-32" />
                <h3 className="text-xl md:text-2xl font-black mb-8 md:mb-10 italic uppercase tracking-tighter">Get in Touch</h3>
                
                <div className="space-y-6 md:space-y-8">
                  <div className="flex items-start gap-4 md:gap-6 group">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-white/10 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:bg-brand-green transition-colors">
                      <Phone className="h-5 w-5 md:h-6 md:w-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Call Us</p>
                      <p className="text-lg md:text-xl font-black">+91 7047100343</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 md:gap-6 group">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-white/10 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:bg-brand-green transition-colors">
                      <MessageSquare className="h-5 w-5 md:h-6 md:w-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">WhatsApp</p>
                      <p className="text-lg md:text-xl font-black">+91 7047100343</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 md:gap-6 group">
                    <div className="w-12 h-12 md:w-14 md:h-14 bg-white/10 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:bg-brand-green transition-colors">
                      <MapPin className="h-5 w-5 md:h-6 md:w-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Location</p>
                      <p className="text-lg md:text-xl font-black text-white/90">Bhilai - Durg Region</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 border border-slate-100">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-brand-green">
                    <Clock className="h-5 w-5" />
                  </div>
                  <h4 className="text-lg font-black text-brand-navy uppercase italic">Working Hours</h4>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase mb-1">Monday - Saturday</p>
                    <p className="text-base font-bold text-slate-700">10:00 AM - 08:00 PM</p>
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase mb-1">Sunday</p>
                    <p className="text-base font-bold text-slate-700">Closed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-white rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 border-4 border-slate-50 shadow-2xl shadow-slate-100">
              <h3 className="text-xl md:text-2xl font-black text-brand-navy mb-6 md:mb-8 italic uppercase tracking-tighter">Send Message</h3>
              <form className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                    <input 
                      type="text" 
                      placeholder="John Doe"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-brand-green transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Phone Number</label>
                    <input 
                      type="tel" 
                      placeholder="+91 0000000000"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-brand-green transition-colors"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Message</label>
                  <textarea 
                    rows={4}
                    placeholder="How can we help you?"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-bold text-slate-700 focus:outline-none focus:border-brand-green transition-colors"
                  ></textarea>
                </div>
                <button className="w-full bg-brand-green text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-emerald-100 hover:scale-[1.02] active:scale-95 transition-all">
                  Send Inquiry Now
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
