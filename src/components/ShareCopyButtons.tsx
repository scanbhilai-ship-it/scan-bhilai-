import React, { useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';

interface ShareCopyButtonsProps {
  title: string;
  text: string;
  url: string;
  /** Optional PNG data URL (e.g. Quiz Winner Status Card) to share directly as a file on mobile */
  fileDataUrl?: string;
  fileName?: string;
  compact?: boolean;
  onShare?: () => void;
  className?: string;
}

/**
 * Universal 100% free Social Media Share (Web Share API) + Copy Link button pair.
 * Opens the native mobile share sheet (WhatsApp, Facebook, Instagram, Telegram, etc.)
 * and falls back gracefully to copying the link on unsupported desktop browsers.
 */
const ShareCopyButtons: React.FC<ShareCopyButtonsProps> = ({
  title,
  text,
  url,
  fileDataUrl,
  fileName = 'scan-bhilai-share.png',
  compact = false,
  onShare,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const copyLink = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onShare?.();

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        // Try sharing image file + text if fileDataUrl is provided (e.g. Winner Status Card)
        if (fileDataUrl && typeof navigator.canShare === 'function') {
          try {
            const res = await fetch(fileDataUrl);
            const blob = await res.blob();
            const file = new File([blob], fileName, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title, text, files: [file] });
              return;
            }
          } catch {
            // Fall through to URL/text share
          }
        }
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // Fall through to copy link
      }
    }

    await copyLink(e);
  };

  return (
    <div
      className={`flex items-center gap-2 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => void handleShare(e)}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl font-black uppercase tracking-wider transition-all active:scale-95 border ${
          compact
            ? 'py-2 px-2.5 text-[10px] bg-slate-50 hover:bg-emerald-50 text-brand-navy border-slate-200 hover:border-brand-green'
            : 'py-2.5 px-4 text-[11px] bg-brand-navy hover:bg-brand-navy/90 text-white border-brand-navy shadow-sm'
        }`}
        aria-label="Share on social media"
      >
        <Share2 className={compact ? 'h-3 w-3 text-brand-green' : 'h-3.5 w-3.5 text-emerald-400'} />
        <span>Share</span>
      </button>

      <button
        type="button"
        onClick={(e) => void copyLink(e)}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl font-black uppercase tracking-wider transition-all active:scale-95 border ${
          copied
            ? 'bg-emerald-600 text-white border-emerald-600'
            : compact
              ? 'py-2 px-2.5 text-[10px] bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              : 'py-2.5 px-4 text-[11px] bg-white hover:bg-slate-50 text-brand-navy border-slate-300 shadow-sm'
        } ${compact ? 'py-2 px-2.5 text-[10px]' : 'py-2.5 px-4 text-[11px]'}`}
        aria-label="Copy link"
      >
        {copied ? (
          <>
            <Check className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            <span>Copied!</span>
          </>
        ) : (
          <>
            <Copy className={compact ? 'h-3 w-3 text-slate-500' : 'h-3.5 w-3.5 text-brand-green'} />
            <span>Copy Link</span>
          </>
        )}
      </button>
    </div>
  );
};

export default ShareCopyButtons;
