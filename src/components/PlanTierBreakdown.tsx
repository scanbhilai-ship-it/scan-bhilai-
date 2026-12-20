import React from 'react';
import {
  BillingCycle,
  BILLING_CYCLES,
  BILLING_CYCLE_DISCOUNT,
  PLAN_CYCLE_PRICES,
  PLAN_CYCLE_MRP,
} from '../types';
import { useLanguage } from '../context/LanguageContext';

interface PlanTierBreakdownProps {
  plan: 'starter' | 'premium' | 'vip';
  selectedCycle: BillingCycle;
  onSelectCycle: (cycle: BillingCycle) => void;
}

const PlanTierBreakdown: React.FC<PlanTierBreakdownProps> = ({
  plan,
  selectedCycle,
  onSelectCycle,
}) => {
  const { language } = useLanguage();

  return (
    <div className="mb-5 space-y-1.5 border-t border-b border-slate-100 py-3">
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center mb-1.5">
        {language === 'hi'
          ? 'सभी वैलिडिटी ऑप्शन (टैप करें):'
          : 'All Validity Options (Tap to select):'}
      </p>
      {BILLING_CYCLES.map((c) => {
        const active = selectedCycle === c;
        const price = PLAN_CYCLE_PRICES[plan][c];
        const mrp = PLAN_CYCLE_MRP[plan][c];
        const saved = mrp - price;
        const label =
          c === '3m'
            ? language === 'hi'
              ? '90 दिन (3 माह)'
              : '90 Days (3 Mo)'
            : c === '6m'
              ? language === 'hi'
                ? '180 दिन (6 माह)'
                : '180 Days (6 Mo)'
              : language === 'hi'
                ? '365 दिन (1 साल) ★'
                : '365 Days (1 Yr) ★';

        return (
          <button
            key={c}
            type="button"
            onClick={() => onSelectCycle(c)}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition-all ${
              active
                ? 'bg-emerald-50 border-brand-green shadow-sm'
                : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
            }`}
          >
            <div className="min-w-0">
              <span
                className={`block text-[10px] font-black leading-tight ${
                  active ? 'text-brand-navy' : 'text-slate-600'
                }`}
              >
                {label}
              </span>
              <span className="inline-block text-[9px] font-bold text-emerald-700 leading-tight">
                {BILLING_CYCLE_DISCOUNT[c]} •{' '}
                {language === 'hi'
                  ? `₹${saved.toLocaleString('en-IN')} बचत`
                  : `Save ₹${saved.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="block text-xs font-black text-slate-900 leading-tight">
                ₹{price.toLocaleString('en-IN')}
              </span>
              <span className="block text-[9px] font-bold text-slate-400 line-through leading-tight">
                ₹{mrp.toLocaleString('en-IN')}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default PlanTierBreakdown;
