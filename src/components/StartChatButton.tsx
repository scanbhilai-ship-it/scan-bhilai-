import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useBusinesses } from '../context/BusinessContext';
import { useLanguage } from '../context/LanguageContext';
import { ChatListingType } from '../types';
import { createOrOpenChat } from '../utils/chatApi';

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

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (busy) return;

    if (isDemo || !sellerId || sellerId === 'system') {
      const msg = isHi
        ? 'यह सैंपल डेमो प्रोफाइल है — असली रजिस्टर्ड बिजनेस पर लाइव चैट चालू रहती है।'
        : 'Sample demo profile — live in-app chat is active on real registered listings.';
      if (onError) {
        onError(msg);
      } else {
        navigate('/chat');
      }
      return;
    }

    setBusy(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setBusy(false);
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
      const msg =
        err instanceof Error
          ? err.message
          : isHi
            ? 'चैट शुरू करने में समस्या आई।'
            : 'Could not start chat right now.';
      if (onError) {
        onError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => void handleClick(e)}
      disabled={busy}
      aria-label={label || (isHi ? 'चैट करें' : 'Chat')}
      className={className}
    >
      <MessageCircle className={iconClassName} />
      <span>{busy ? (isHi ? '...' : '...') : label || (isHi ? 'चैट' : 'Chat')}</span>
    </button>
  );
};

export default StartChatButton;
