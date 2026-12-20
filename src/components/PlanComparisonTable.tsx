import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  BILLING_CYCLE_DISCOUNT,
  PLAN_CYCLE_PRICES,
  PLAN_CYCLE_MRP,
  PLAN_CYCLE_MONTHLY,
} from '../types';
import { useLanguage } from '../context/LanguageContext';

const PlanComparisonTable: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <div className="max-w-6xl mx-auto mt-10 mb-12 bg-slate-50 rounded-[2rem] p-5 md:p-8 border border-slate-200 overflow-x-auto">
      <h3 className="text-lg md:text-xl font-black text-brand-navy uppercase italic mb-2 text-center">
        {language === 'hi'
          ? 'सभी प्लान की वैलिडिटी (दिनों में) और कुल बचत'
          : 'Exact Validity Days & Savings Comparison'}
      </h3>
      <p className="text-xs text-slate-500 font-bold text-center mb-5">
        {language === 'hi'
          ? 'आप किसी भी तारीख से शुरू करें — वैलिडिटी पूरे 30 / 90 / 180 / 365 दिन मिलेगी।'
          : 'Start on any date — you always get the full 30 / 90 / 180 / 365 days validity.'}
      </p>
      <table className="w-full text-left text-xs md:text-sm min-w-[600px]">
        <thead>
          <tr className="border-b-2 border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
            <th className="py-3 pr-3 font-black">
              {language === 'hi' ? 'प्लान' : 'Plan'}
            </th>
            <th className="py-3 px-3 font-black">
              {language === 'hi' ? '3 महीने (90 दिन)' : '3 Months (90 Days)'}
              <span className="block text-[9px] text-emerald-700 font-bold">
                10% off
              </span>
            </th>
            <th className="py-3 px-3 font-black text-emerald-700">
              {language === 'hi' ? '6 महीने (180 दिन)' : '6 Months (180 Days)'}
              <span className="block text-[9px] text-emerald-700 font-bold">
                15% off
              </span>
            </th>
            <th className="py-3 pl-3 font-black text-brand-navy">
              {language === 'hi' ? '1 साल ★ (365 दिन)' : '1 Year ★ (365 Days)'}
              <span className="block text-[9px] text-amber-600 font-bold">
                25% off
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 font-bold text-slate-700">
          <tr className="bg-sky-50/70">
            <td className="py-3.5 pr-3 uppercase font-black text-sky-700">
              {t.plans.free}
            </td>
            <td colSpan={3} className="py-3.5 px-3 text-sky-700 font-black">
              ₹0 •{' '}
              {language === 'hi'
                ? 'पूरे 30 दिन बिल्कुल फ्री ट्रायल (फिर अपनी पसंद का प्लान चुनें)'
                : 'Full 30 Days Free Trial (upgrade anytime after)'}
            </td>
          </tr>
          {(['starter', 'premium', 'vip'] as const).map((plan) => (
            <tr key={plan}>
              <td className="py-4 pr-3 uppercase font-black text-brand-navy align-top">
                {t.plans[plan]}
              </td>
              {(['3m', '6m', '12m'] as const).map((c) => {
                const price = PLAN_CYCLE_PRICES[plan][c];
                const mrp = PLAN_CYCLE_MRP[plan][c];
                const saved = mrp - price;
                const monthly = PLAN_CYCLE_MONTHLY[plan][c];
                return (
                  <td
                    key={c}
                    className={`py-4 px-3 align-top ${
                      c === '12m' ? 'bg-emerald-50/50 rounded-r-xl' : ''
                    }`}
                  >
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-base font-black text-slate-900">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-bold text-slate-400 line-through">
                        {mrp.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] font-bold text-slate-700">
                        {BILLING_CYCLE_DISCOUNT[c]}
                      </span>
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
                      {language === 'hi'
                        ? `₹${saved.toLocaleString('en-IN')} की बचत`
                        : `Save ₹${saved.toLocaleString('en-IN')}`}
                      <CheckCircle2 className="h-3 w-3 fill-emerald-600 text-white" />
                    </div>
                    <span className="block text-[10px] text-slate-500 mt-1">
                      {c === '3m'
                        ? language === 'hi'
                          ? '90 दिन'
                          : '90 Days'
                        : c === '6m'
                          ? language === 'hi'
                            ? '180 दिन'
                            : '180 Days'
                          : language === 'hi'
                            ? '365 दिन'
                            : '365 Days'}{' '}
                      • ₹{monthly}/{language === 'hi' ? 'महीना' : 'mo'}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PlanComparisonTable;
