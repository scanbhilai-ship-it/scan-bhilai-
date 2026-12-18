import React from 'react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { CheckCircle, Users, Target, Rocket } from 'lucide-react';

const About: React.FC = () => {
  const { t } = useLanguage();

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
              {t.learnMore}
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-brand-navy tracking-tighter uppercase italic">
              {t.aboutPage.title}
            </h1>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-center mb-16 md:mb-20">
            <div className="space-y-4 md:space-y-6">
              <p className="text-base md:text-lg text-slate-600 leading-relaxed font-medium">
                {t.aboutPage.description}
              </p>
              
              <div className="grid gap-3 pt-2">
                {t.aboutPage.points.map((point, i) => (
                  <div key={i} className="flex items-center gap-3 bg-slate-50 p-3 md:p-4 rounded-xl md:rounded-2xl border border-slate-100">
                    <CheckCircle className="h-5 w-5 text-brand-green" />
                    <span className="font-bold text-brand-navy text-sm md:text-base">{point}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative mt-8 lg:mt-0">
              <div className="aspect-[4/3] md:aspect-square bg-brand-navy rounded-[2rem] md:rounded-[3rem] overflow-hidden rotate-2 relative z-10 shadow-2xl">
                 <div className="absolute inset-0 flex items-center justify-center p-8 md:p-12">
                    <div className="text-white text-center">
                      <div className="w-16 h-16 md:w-20 md:h-20 bg-brand-green rounded-2xl md:rounded-3xl flex items-center justify-center mx-auto mb-4 md:mb-6 shadow-xl">
                        <Rocket className="h-8 w-8 md:h-10 md:w-10" />
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black italic uppercase tracking-tighter mb-1 md:mb-2">Smart QR</h3>
                      <p className="text-white/60 font-bold uppercase tracking-widest text-[10px] md:text-xs">{t.futureLocalBusiness}</p>
                    </div>
                 </div>
              </div>
              <div className="absolute inset-0 bg-brand-gold/20 rounded-[2rem] md:rounded-[3rem] -rotate-2 translate-x-4 translate-y-4" />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {[
              { icon: <Target className="h-8 w-8" />, title: t.aboutPage.mission, desc: t.missionDesc, color: "bg-blue-500" },
              { icon: <Users className="h-8 w-8" />, title: t.ourCommunity, desc: t.communityDesc, color: "bg-emerald-500" },
              { icon: <Rocket className="h-8 w-8" />, title: t.aboutPage.vision, desc: t.visionDesc, color: "bg-brand-navy" }
            ].map((item, i) => (
              <div key={i} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-100 text-center">
                <div className={`w-16 h-16 ${item.color} text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg`}>
                  {item.icon}
                </div>
                <h4 className="text-xl font-black text-brand-navy mb-3 uppercase italic">{item.title}</h4>
                <p className="text-sm text-slate-500 font-medium">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
