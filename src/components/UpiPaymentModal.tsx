import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  Copy,
  Check,
  MessageCircle,
  ShieldCheck,
  IndianRupee,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DEFAULT_UPI_ID, DEFAULT_UPI_PAYEE_NAME } from '../types';

export interface UpiPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  amount: number;
  note: string;
  upiId?: string;
  payeeName?: string;
  adminPhone?: string;
  businessName?: string;
  initialUtr?: string;
  onUtrConfirm?: (utr: string) => void;
}

/**
 * 100% Free Direct UPI Payment Modal with dynamic QR code,
 * mobile deep-link button (GPay / PhonePe / Paytm), 12-digit UTR input,
 * and WhatsApp receipt confirmation to Admin.
 */
const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  isOpen,
  onClose,
  title,
  amount,
  note,
  upiId,
  payeeName,
  adminPhone = '7047100343',
  businessName,
  initialUtr = '',
  onUtrConfirm,
}) => {
  const [utr, setUtr] = useState(initialUtr);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrError, setUtrError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUtr(initialUtr);
      setUtrError('');
    }
  }, [isOpen, initialUtr]);

  if (!isOpen) return null;

  const cleanUpiId = (upiId || '').trim() || DEFAULT_UPI_ID;
  const cleanPayeeName = (payeeName || '').trim() || DEFAULT_UPI_PAYEE_NAME;
  const cleanAdminPhone = adminPhone.replace(/\D/g, '') || '7047100343';
  const safeAmount = Math.max(0, Math.round(amount));

  const upiUri = `upi://pay?pa=${encodeURIComponent(cleanUpiId)}&pn=${encodeURIComponent(
    cleanPayeeName
  )}&am=${safeAmount}&cu=INR&tn=${encodeURIComponent(note.slice(0, 80))}`;

  const cleanUtr = utr.trim();
  const receiptMessage =
    `Hello ${cleanPayeeName} / Scan Bhilai Team!\n` +
    `I have completed my UPI payment.\n` +
    `Plan / Item: ${title}\n` +
    (businessName ? `Business / Sponsor: ${businessName}\n` : '') +
    `Amount Paid: ₹${safeAmount.toLocaleString('en-IN')}\n` +
    `Paid To: ${cleanPayeeName} (${cleanUpiId})\n` +
    `UTR / Transaction ID: ${cleanUtr || '(Attaching screenshot)'}\n` +
    `Please verify & activate my listing!`;

  const whatsappReceiptHref = `https://wa.me/91${cleanAdminPhone}?text=${encodeURIComponent(
    receiptMessage
  )}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(cleanUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleConfirmClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const digitsOnly = cleanUtr.replace(/\D/g, '');
    if (!cleanUtr) {
      e.preventDefault();
      setUtrError('Please enter your 12-digit UTR / Transaction ID first.');
      return;
    }
    if (digitsOnly.length < 6) {
      e.preventDefault();
      setUtrError('Please enter a valid UTR / Transaction ID (e.g. 12-digit UPI ref number).');
      return;
    }
    setUtrError('');
    onUtrConfirm?.(cleanUtr);
  };

  return (
    <div
      className="fixed inset-0 z-[2200] bg-brand-navy/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[2rem] max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 relative my-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close UPI payment modal"
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center space-y-1 pr-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-widest">
            <ShieldCheck className="h-3.5 w-3.5" /> 100% Free Direct UPI
          </span>
          <h3 className="text-xl font-black text-brand-navy uppercase italic tracking-tight pt-1">
            Pay via UPI
          </h3>
          <p className="text-xs font-bold text-slate-500">{title}</p>
        </div>

        {/* Exact Amount + Dynamic QR */}
        <div className="mt-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center space-y-3">
          <div className="inline-flex items-center gap-1 bg-brand-navy text-white px-4 py-1.5 rounded-full text-lg font-black">
            <IndianRupee className="h-4 w-4 text-emerald-400" />
            {safeAmount.toLocaleString('en-IN')}
          </div>

          <div className="bg-white p-3.5 rounded-2xl inline-block shadow-sm border border-slate-200">
            <QRCodeSVG value={upiUri} size={184} level="M" />
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-black text-brand-navy">{cleanPayeeName}</p>
            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="font-mono font-bold text-slate-700 text-[11px]">
                {cleanUpiId}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyUpi()}
                className="text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 text-[10px] font-black uppercase"
                aria-label="Copy UPI ID"
              >
                {copiedUpi ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Direct Mobile UPI App Button */}
        <a
          href={upiUri}
          className="mt-4 w-full py-3.5 px-4 bg-brand-navy hover:bg-brand-navy/90 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
        >
          <Smartphone className="h-4 w-4 text-emerald-400" />
          Pay via UPI App (GPay / PhonePe / Paytm)
        </a>

        {/* 12-Digit UTR Input + WhatsApp Receipt Confirmation */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
          <div>
            <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
              After Payment: Enter 12-Digit UTR / Transaction ID *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={utr}
              onChange={(e) => {
                setUtr(e.target.value);
                setUtrError('');
              }}
              placeholder="e.g. 432198765432"
              maxLength={32}
              className="w-full mt-1.5 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-brand-navy focus:outline-none focus:border-brand-green focus:bg-white"
            />
            {utrError && (
              <p className="text-[11px] font-bold text-rose-600 mt-1">{utrError}</p>
            )}
          </div>

          <a
            href={whatsappReceiptHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleConfirmClick}
            className="w-full py-3.5 px-4 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <MessageCircle className="h-4 w-4" />
            Confirm &amp; Send Receipt on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

export default UpiPaymentModal;
