import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tag,
  Trophy,
  ArrowRight,
  Volume2,
  VolumeX,
  Play,
  Film,
  ExternalLink,
} from 'lucide-react';
import { extractYouTubeVideoId, safeExternalUrl } from '../utils/planFeatures';

export interface OfferReelItem {
  id: string;
  kind: 'offer' | 'quiz';
  badge: string;
  label: string;
  businessName?: string;
  image?: string;
  videoUrl?: string;
  to?: string;
}

interface OffersVideoReelStripProps {
  items: OfferReelItem[];
  language: 'en' | 'hi';
  onQuizClick: () => void;
}

function isDirectVideoUrl(url?: string): boolean {
  const clean = (url || '').trim();
  if (!clean) return false;
  if (/^data:video\//i.test(clean)) return true;
  if (/^https?:\/\//i.test(clean)) {
    return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(clean);
  }
  return false;
}

function buildYouTubeReelEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    loop: '1',
    playlist: videoId,
    controls: '0',
    modestbranding: '1',
    rel: '0',
    playsinline: '1',
    enablejsapi: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

interface ReelCardProps {
  item: OfferReelItem;
  cardKey: string;
  index: number;
  isActiveSound: boolean;
  language: 'en' | 'hi';
  onToggleSound: (item: OfferReelItem, cardKey: string) => void;
  onQuizClick: () => void;
}

const ReelCard: React.FC<ReelCardProps> = ({
  item,
  cardKey,
  index,
  isActiveSound,
  language,
  onToggleSound,
  onQuizClick,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const safeVideo = safeExternalUrl(item.videoUrl);
  const directVideo = isDirectVideoUrl(safeVideo || item.videoUrl);
  const ytVideoId = !directVideo ? extractYouTubeVideoId(item.videoUrl) : null;
  const hasRealVideo = Boolean(directVideo || ytVideoId);
  const isHi = language === 'hi';

  useEffect(() => {
    if (!directVideo || !videoRef.current) return;
    const vid = videoRef.current;
    vid.muted = !isActiveSound;
    if (isActiveSound) {
      vid.volume = 1;
      void vid.play().catch(() => {});
    }
  }, [directVideo, isActiveSound]);

  useEffect(() => {
    if (!ytVideoId || !iframeRef.current?.contentWindow) return;
    const win = iframeRef.current.contentWindow;
    const sendCmd = (func: string, args: unknown[] = []) => {
      win.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    };
    if (isActiveSound) {
      sendCmd('unMute');
      sendCmd('setVolume', [100]);
      sendCmd('playVideo');
    } else {
      sendCmd('mute');
    }
  }, [ytVideoId, isActiveSound]);

  const fallbackBg =
    item.kind === 'quiz'
      ? 'from-emerald-900 via-brand-navy to-slate-950'
      : 'from-[#062b4d] via-brand-navy to-emerald-950';

  const zoomClass = index % 2 === 0 ? 'sb-reel-zoom-a' : 'sb-reel-zoom-b';
  const safeLabel = typeof item.label === 'string' ? item.label : '';
  const safeBusinessName = typeof item.businessName === 'string' ? item.businessName.trim() : '';
  let displayHeadline = safeLabel;
  if (safeBusinessName && safeLabel) {
    try {
      const escaped = safeBusinessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      displayHeadline = safeLabel.replace(new RegExp(`^${escaped}:\\s*`), '') || safeLabel;
    } catch {
      displayHeadline = safeLabel;
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggleSound(item, cardKey)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleSound(item, cardKey);
        }
      }}
      className={`group relative flex-shrink-0 w-[256px] sm:w-[310px] h-full rounded-xl overflow-hidden cursor-pointer select-none border transition-all ${
        isActiveSound
          ? 'border-amber-400 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/20'
          : 'border-white/20 hover:border-emerald-300/70'
      }`}
    >
      {/* Background: Short Video Clip (Direct MP4 / YouTube) OR Smooth Motion Reel */}
      <div className={`absolute inset-0 bg-gradient-to-br ${fallbackBg} overflow-hidden`}>
        {directVideo ? (
          <video
            ref={videoRef}
            src={safeVideo || item.videoUrl}
            poster={item.image || undefined}
            autoPlay
            loop
            muted={!isActiveSound}
            playsInline
            preload="metadata"
            className="w-full h-full object-cover block"
          />
        ) : ytVideoId ? (
          <iframe
            ref={iframeRef}
            src={buildYouTubeReelEmbedUrl(ytVideoId)}
            title={item.label}
            allow="autoplay; encrypted-media; picture-in-picture"
            className="w-full h-full border-0 pointer-events-none scale-[1.22]"
          />
        ) : item.image ? (
          <img
            src={item.image}
            alt={item.label}
            className={`w-full h-full object-cover block ${zoomClass}`}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className={`w-full h-full flex items-center justify-center ${zoomClass}`}>
            {item.kind === 'quiz' ? (
              <Trophy className="h-14 w-14 text-amber-300/25" />
            ) : (
              <Film className="h-14 w-14 text-emerald-300/25" />
            )}
          </div>
        )}
      </div>

      {/* Cinematic readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30 pointer-events-none" />

      {/* Top Row: Offer Badge + Sound / Mute Pill */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 px-2.5 pt-2">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow ${
            item.kind === 'quiz'
              ? 'bg-emerald-500 text-white'
              : 'bg-amber-400 text-brand-navy'
          }`}
        >
          {item.kind === 'quiz' ? (
            <Trophy className="h-2.5 w-2.5" />
          ) : (
            <Tag className="h-2.5 w-2.5" />
          )}
          <span className="truncate max-w-[115px]">{item.badge}</span>
        </span>

        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide border backdrop-blur-sm transition-colors ${
            isActiveSound
              ? 'bg-emerald-500/95 text-white border-emerald-200 animate-pulse'
              : 'bg-black/60 text-white/95 border-white/25 group-hover:bg-black/80'
          }`}
        >
          {hasRealVideo ? (
            isActiveSound ? (
              <>
                <Volume2 className="h-3 w-3 text-amber-200" />
                <span>{isHi ? 'आवाज़ चालू' : 'Sound ON'}</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3 w-3 text-amber-300" />
                <span>{isHi ? 'आवाज़ के लिए टैप' : 'Tap Sound'}</span>
              </>
            )
          ) : (
            <>
              <Play className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
              <span>{isHi ? 'रील क्लिप' : 'CLIP'}</span>
            </>
          )}
        </span>
      </div>

      {/* Bottom Row: Written Offer Text + Quick Open Link */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-2.5 pb-2 pt-3 flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          {item.businessName && (
            <p className="text-[9.5px] font-black text-amber-300 uppercase tracking-wide truncate leading-tight">
              {item.businessName}
            </p>
          )}
          <p className="text-[11px] sm:text-xs font-extrabold text-white leading-snug line-clamp-2 drop-shadow">
            {displayHeadline}
          </p>
        </div>

        {item.kind === 'quiz' ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuizClick();
            }}
            className="flex-shrink-0 inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-[9px] font-black uppercase tracking-wider shadow transition-colors"
          >
            {isHi ? 'खेलें' : 'Play'}
            <ExternalLink className="h-2.5 w-2.5" />
          </button>
        ) : (
          <Link
            to={item.to || '/offers'}
            onClick={(e) => e.stopPropagation()}
            className="flex-shrink-0 inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white/95 hover:bg-amber-300 text-brand-navy text-[9px] font-black uppercase tracking-wider shadow transition-colors"
          >
            {isHi ? 'देखें' : 'Open'}
            <ArrowRight className="h-2.5 w-2.5" />
          </Link>
        )}
      </div>

      {/* Subtle animated reel progress bar along bottom edge */}
      <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-white/15 z-20 overflow-hidden pointer-events-none">
        <div
          className={`h-full ${
            isActiveSound ? 'bg-amber-400' : 'bg-emerald-400'
          } sb-reel-progress`}
        />
      </div>
    </div>
  );
};

const OffersVideoReelStrip: React.FC<OffersVideoReelStripProps> = ({
  items,
  language,
  onQuizClick,
}) => {
  const isHi = language === 'hi';
  const [activeSoundKey, setActiveSoundKey] = useState<string | null>(null);
  const [pausedByUser, setPausedByUser] = useState(false);

  const hasAnySoundVideo = items.some(
    (it) =>
      isDirectVideoUrl(safeExternalUrl(it.videoUrl) || it.videoUrl) ||
      Boolean(extractYouTubeVideoId(it.videoUrl))
  );

  const isPaused = pausedByUser || activeSoundKey !== null;

  const handleToggleSound = (item: OfferReelItem, cardKey: string) => {
    const safeVideo = safeExternalUrl(item.videoUrl);
    const hasVideo =
      isDirectVideoUrl(safeVideo || item.videoUrl) ||
      Boolean(extractYouTubeVideoId(item.videoUrl));

    if (!hasVideo) {
      // For animated image reel clips (no audio track yet), toggle pause/play so
      // users can read the offer comfortably.
      setPausedByUser((prev) => !prev);
      return;
    }

    setActiveSoundKey((prev) => (prev === cardKey ? null : cardKey));
  };

  const handleGlobalSoundButton = () => {
    if (activeSoundKey) {
      setActiveSoundKey(null);
      return;
    }
    const firstVideoIdx = items.findIndex(
      (it) =>
        isDirectVideoUrl(safeExternalUrl(it.videoUrl) || it.videoUrl) ||
        Boolean(extractYouTubeVideoId(it.videoUrl))
    );
    if (firstVideoIdx >= 0) {
      setActiveSoundKey(`${items[firstVideoIdx].id}-0`);
    } else {
      setPausedByUser((prev) => !prev);
    }
  };

  const loopItems = items.length > 0 ? [...items, ...items] : [];

  return (
    <section
      aria-label={
        isHi ? 'शॉर्ट वीडियो ऑफर्स और सवाल' : 'Short Video Offers & Weekly Quiz'
      }
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-3 w-full overflow-hidden"
    >
      <div className="flex items-stretch h-[124px] sm:h-[144px] rounded-2xl overflow-hidden border-2 border-emerald-600/40 bg-gradient-to-r from-brand-navy via-[#062b4d] to-emerald-950 shadow-xl">
        {/* Left Pinned Control Strip (Offers CTA + Sound Toggle) */}
        <div className="flex-shrink-0 w-[92px] sm:w-[126px] flex flex-col border-r border-amber-300/60 bg-gradient-to-b from-emerald-600 via-brand-green to-emerald-900">
          <Link
            to="/offers"
            className="flex-1 flex flex-col items-center justify-center gap-1 px-2 text-white hover:bg-white/10 transition-colors active:scale-[0.98] text-center"
          >
            <Tag className="h-5 w-5 text-amber-300 flex-shrink-0" />
            <span className="font-black text-[10px] sm:text-xs uppercase tracking-wider leading-tight">
              {isHi ? 'ऑफर्स देखें' : 'All Offers'}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[8.5px] font-bold text-amber-200 uppercase">
              {isHi ? 'वीडियो रील' : 'Video Reels'}
              <ArrowRight className="h-2.5 w-2.5" />
            </span>
          </Link>

          <button
            type="button"
            onClick={handleGlobalSoundButton}
            className={`py-2 px-1.5 border-t border-white/20 flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider transition-colors ${
              activeSoundKey
                ? 'bg-amber-400 text-brand-navy'
                : 'bg-brand-navy/85 text-emerald-100 hover:bg-brand-navy'
            }`}
          >
            {activeSoundKey ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isHi ? 'म्यूट करें' : 'Mute'}</span>
              </>
            ) : hasAnySoundVideo ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-amber-300" />
                <span>{isHi ? 'आवाज़ ऑन' : 'Sound'}</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-amber-300 fill-amber-300" />
                <span>{pausedByUser ? (isHi ? 'चलाएं' : 'Play') : (isHi ? 'रोकें' : 'Pause')}</span>
              </>
            )}
          </button>
        </div>

        {/* 2.5x Tall Smooth Sliding Short-Video Offers Track */}
        <div className="sb-marquee-viewport flex-1 min-w-0 overflow-hidden flex items-center py-2">
          <div
            className={`sb-marquee-track items-stretch h-full gap-3 px-3 ${
              isPaused ? 'sb-marquee-paused' : ''
            }`}
          >
            {loopItems.map((item, idx) => {
              const copyIndex = idx >= items.length ? 1 : 0;
              const cardKey = `${item.id}-${copyIndex}`;
              return (
                <ReelCard
                  key={`${item.id}-${idx}`}
                  item={item}
                  cardKey={cardKey}
                  index={idx}
                  isActiveSound={activeSoundKey === cardKey}
                  language={language}
                  onToggleSound={handleToggleSound}
                  onQuizClick={onQuizClick}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default OffersVideoReelStrip;
