import React, { useEffect, useState } from 'react';
import { Heart, Loader2, Sparkles, X } from 'lucide-react';
import {
  BusinessLikeEntry,
  fetchBusinessLikesForOwner,
  formatLikeTime,
  markBusinessLikesSeen,
} from '../utils/likesApi';
import { useLanguage } from '../context/LanguageContext';

interface BusinessLikesModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessId: string;
  businessName: string;
  onSeenCleared?: (businessId: string, totalCount: number) => void;
}

const BusinessLikesModal: React.FC<BusinessLikesModalProps> = ({
  isOpen,
  onClose,
  businessId,
  businessName,
  onSeenCleared,
}) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [loading, setLoading] = useState(false);
  const [likes, setLikes] = useState<BusinessLikeEntry[]>([]);
  const [unseenIds, setUnseenIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isOpen || !businessId) return;
    let active = true;
    setLoading(true);
    void fetchBusinessLikesForOwner(businessId)
      .then(async (rows) => {
        if (!active) return;
        const freshUnseen = new Set(
          rows.filter((r) => !r.seenByOwner).map((r) => r.userId)
        );
        setUnseenIds(freshUnseen);
        setLikes(rows);
        setLoading(false);
        if (freshUnseen.size > 0) {
          try {
            await markBusinessLikesSeen(businessId, rows);
            onSeenCleared?.(businessId, rows.length);
          } catch {
            // Keep UI responsive even if mark-seen write is retried next open
          }
        } else {
          onSeenCleared?.(businessId, rows.length);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, businessId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[2200] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-rose-600 to-pink-600 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <Heart className="h-5 w-5 fill-white text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-base leading-tight truncate">
                {isHi ? `कुल लाइक (${likes.length})` : `Total Likes (${likes.length})`}
              </h3>
              <p className="text-[11px] font-bold text-rose-100 truncate">
                {businessName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isHi ? 'बंद करें' : 'Close'}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition-colors flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-rose-500" />
              <span className="text-xs font-bold">
                {isHi ? 'लाइक की सूची लोड हो रही है...' : 'Loading likes...'}
              </span>
            </div>
          ) : likes.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Heart className="h-10 w-10 text-rose-200 mx-auto" />
              <p className="text-sm font-black text-brand-navy">
                {isHi ? 'अभी तक कोई लाइक नहीं है' : 'No Likes Yet'}
              </p>
              <p className="text-xs text-slate-500 font-medium">
                {isHi
                  ? 'जैसे ही कोई आपका विज्ञापन लाइक करेगा, उसका नाम यहाँ तुरंत दिखेगा।'
                  : 'Whenever someone likes your ad, their name will appear here.'}
              </p>
            </div>
          ) : (
            likes.map((entry) => {
              const isNew = unseenIds.has(entry.userId);
              const initial = (entry.userName || 'U').trim().charAt(0).toUpperCase();
              return (
                <div
                  key={entry.userId}
                  className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                    isNew
                      ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-200/70 shadow-sm'
                      : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  {entry.userPhoto ? (
                    <img
                      src={entry.userPhoto}
                      alt={entry.userName}
                      className="w-10 h-10 rounded-full object-cover border border-rose-200 flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-rose-500 text-white font-black text-sm flex items-center justify-center flex-shrink-0">
                      {initial}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-black text-sm text-brand-navy truncate">
                        {entry.userName}
                      </p>
                      {isNew && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider flex-shrink-0">
                          <Sparkles className="h-2.5 w-2.5" />
                          {isHi ? 'नया' : 'NEW'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {formatLikeTime(entry.createdAt, isHi)}
                    </p>
                  </div>
                  <Heart className="h-4 w-4 text-rose-500 fill-rose-500 flex-shrink-0" />
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-right">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
          >
            {isHi ? 'ठीक है' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BusinessLikesModal;
