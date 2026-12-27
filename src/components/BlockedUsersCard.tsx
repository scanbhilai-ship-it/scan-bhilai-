import React from 'react';
import { Ban, RotateCcw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { unblockUgcEntry, useBlockedUgc } from '../utils/moderationStorage';

const BlockedUsersCard: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { user } = useBusinesses();
  const { blocked } = useBlockedUgc(user?.uid);

  if (blocked.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-black uppercase tracking-wider text-brand-navy flex items-center gap-1.5">
          <Ban className="h-4 w-4 text-rose-600" />
          {isHi
            ? `ब्लॉक किए गए यूज़र्स / लिस्टिंग्स (${blocked.length})`
            : `Blocked Users & Listings (${blocked.length})`}
        </h3>
      </div>
      <p className="text-xs text-slate-500">
        {isHi
          ? 'इनकी लिस्टिंग्स और चैट आपसे छुपी हुई हैं। आप कभी भी इन्हें अनब्लॉक कर सकते हैं।'
          : 'Listings and chats from these blocked entries are hidden from your feed. Unblock anytime.'}
      </p>
      <div className="space-y-2">
        {blocked.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <p className="text-xs font-black text-brand-navy truncate">{entry.title}</p>
              <p className="text-[10px] font-bold uppercase text-slate-400">
                {entry.targetType}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void unblockUgcEntry(entry.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[10px] font-black uppercase tracking-wider text-brand-navy hover:text-emerald-800 flex-shrink-0 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              {isHi ? 'अनब्लॉक' : 'Unblock'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BlockedUsersCard;
