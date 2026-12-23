import React, { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, Share2, Download, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface QrShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badgeLabel: string;
  url: string;
  fileName: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

const QrShareModal: React.FC<QrShareModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badgeLabel,
  url,
  fileName,
  primaryActionLabel,
  onPrimaryAction,
}) => {
  const { language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text:
            language === 'hi'
              ? `${title} — डायरेक्ट QR प्रोफाइल लिंक:`
              : `${title} — Direct QR link:`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    handleCopy();
  };

  const handleDownload = () => {
    const svg = svgWrapperRef.current?.querySelector('svg') as SVGElement | null;
    if (!svg) return;

    try {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = 1200;
        canvas.height = 1320;
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 140, 100, 920, 920);

          ctx.fillStyle = '#001b3b';
          ctx.font = 'bold 46px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(title.toUpperCase().slice(0, 34), 600, 1110);

          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 28px Inter, sans-serif';
          ctx.fillText(badgeLabel.toUpperCase(), 600, 1175);

          ctx.fillStyle = '#64748b';
          ctx.font = 'bold 22px Inter, sans-serif';
          ctx.fillText(url.slice(0, 68), 600, 1230);

          const pngFile = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.download = fileName;
          downloadLink.href = pngFile;
          downloadLink.click();
        }
      };
      img.src =
        'data:image/svg+xml;base64,' +
        btoa(unescape(encodeURIComponent(svgData)));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[2000] bg-brand-navy/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-7 text-center shadow-2xl relative overflow-hidden break-words"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="inline-block bg-emerald-50 text-brand-green px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 border border-emerald-100">
          {badgeLabel}
        </span>

        <h4 className="font-black text-xl text-brand-navy uppercase tracking-tighter mb-4 leading-tight">
          {title}
        </h4>

        <div
          ref={svgWrapperRef}
          className="inline-block p-5 bg-slate-50 rounded-3xl ring-4 ring-slate-100 mb-4"
        >
          <QRCodeSVG value={url} size={180} level="H" includeMargin={false} />
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full py-2.5 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-600 flex items-center justify-center gap-2 transition-colors mb-3"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-brand-green flex-shrink-0" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-brand-navy flex-shrink-0" />
          )}
          <span className="truncate">
            {copied
              ? language === 'hi'
                ? 'लिंक कॉपी हो गया!'
                : 'Link Copied!'
              : url}
          </span>
        </button>

        {subtitle && (
          <p className="text-xs text-slate-500 font-bold mb-5 leading-relaxed">
            {subtitle}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center justify-center gap-1.5 py-3 bg-brand-navy text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-brand-navy/90 transition-all"
          >
            <Share2 className="h-3.5 w-3.5" />
            {language === 'hi' ? 'शेयर करें' : 'Share'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center justify-center gap-1.5 py-3 bg-slate-100 text-brand-navy rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            {language === 'hi' ? 'सेव PNG' : 'Save PNG'}
          </button>
        </div>

        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="w-full py-3.5 pamphlet-green text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {primaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export default QrShareModal;
