import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { auth } from '../firebase';
import { useBusinesses } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { ChatListingType } from '../types';
import { createOrOpenChat, formatChatError } from '../utils/chatApi';

interface StartChatButtonProps {
  listingType: ChatListingType;
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  sellerId: string;
  sellerName: string;
  isDemo?: boolean;
  label?: string;
  className?: string;
  iconClassName?: string;
  onError?: (msg: string) => void;
}

const StartChatButton: React.FC<StartChatButtonProps> = ({
  listingType,
  listingId,
  listingTitle,
  listingImage,
  sellerId,
  sellerName,
  isDemo = false,
  label,
  className = '',
  iconClassName = 'h-3.5 w-3.5',
  onError,
}) => {
  const navigate = useNavigate();
  const { user, signInWithGoogle } = useBusinesses();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(''), 4500);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const showError = (msg: string) => {
    if (onError) {
      onError(msg);
    } else {
      setToastMsg(msg);
    }
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (busy) return;

    if (isDemo || !sellerId || sellerId === 'system') {
      const msg = isHi
        ? 'यह सैंपल डेमो प्रोफाइल है — असली रजिस्टर्ड बिजनेस पर लाइव चैट चालू रहती है।'
        : 'Sample demo profile — live in-app chat is active on real registered listings.';
      showError(msg);
      return;
    }

    setBusy(true);
    try {
      let currentUser = auth.currentUser || user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          showError(
            isHi
              ? 'चैट शुरू करने के लिए कृपया Google से लॉगिन करें।'
              : 'Please sign in with Google to start chatting.'
          );
          return;
        }
      }

      if (currentUser.uid === sellerId) {
        navigate('/chat');
        return;
      }

      const chatId = await createOrOpenChat({
        listingType,
        listingId,
        listingTitle,
        listingImage,
        sellerId,
        sellerName,
      });
      navigate(`/chat/${chatId}`);
    } catch (err) {
      showError(formatChatError(err, isHi));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => void handleClick(e)}
        disabled={busy}
        aria-label={label || (isHi ? 'चैट करें' : 'Chat')}
        className={className}
      >
        <MessageCircle className={iconClassName} />
        <span>{busy ? '...' : label || (isHi ? 'चैट' : 'Chat')}</span>
      </button>

      {toastMsg && (
        <div
          role="status"
          onClick={(e) => {
            e.stopPropagation();
            setToastMsg('');
          }}
          className="fixed bottom-24 lg:bottom-6 inset-x-4 sm:left-auto sm:right-6 sm:max-w-sm z-[1600] bg-brand-navy text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-amber-400/50 cursor-pointer"
        >
          {toastMsg}
        </div>
      )}
    </>
  );
};

export default StartChatButton;
