import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  Send,
  ShieldAlert,
  Store,
  Building2,
  Tag,
  LogIn,
  ExternalLink,
  CheckCheck,
  Inbox,
  Lock,
  RefreshCw,
  Flag,
  Ban,
  RotateCcw,
} from 'lucide-react';
import ReportModal from '../components/ReportModal';
import {
  blockUgcTarget,
  buildBlockId,
  unblockUgcEntry,
  useBlockedUgc,
} from '../utils/moderationStorage';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { ChatListingType, ChatMessage, ChatThread } from '../types';
import {
  formatChatError,
  getTimestampMs,
  getUnreadCountForUser,
  markChatRead,
  sendChatMessage,
  subscribeChatById,
  subscribeChatMessages,
  subscribeMyChats,
} from '../utils/chatApi';

function formatShortTime(ts: unknown, isHi: boolean): string {
  const ms = getTimestampMs(ts);
  if (!ms) return isHi ? 'अभी' : 'Now';
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return isHi ? 'अभी' : 'Now';
  if (diffMin < 60) return `${diffMin}m`;
  const d = new Date(ms);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function getListingHref(chat: ChatThread): string {
  if (chat.listingType === 'business') return `/business/${chat.listingId}`;
  if (chat.listingType === 'property') return '/properties';
  if (chat.listingType === 'offer') return '/offers';
  if (chat.listingType === 'job') return '/jobs';
  return '/requests';
}

function getListingTypeBadge(type: ChatListingType, isHi: boolean) {
  if (type === 'property') {
    return {
      label: isHi ? 'प्रॉपर्टी' : 'Property',
      icon: <Building2 className="h-3 w-3" />,
    };
  }
  if (type === 'offer') {
    return {
      label: isHi ? 'ऑफर' : 'Offer',
      icon: <Tag className="h-3 w-3" />,
    };
  }
  return {
    label: isHi ? 'बिजनेस' : 'Business',
    icon: <Store className="h-3 w-3" />,
  };
}

const Chat: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { user, authReady, signInWithGoogle } = useBusinesses();
  const { blocked, isBlocked } = useBlockedUgc(user?.uid);

  const [chats, setChats] = useState<ChatThread[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [chatsError, setChatsError] = useState('');
  const [directChat, setDirectChat] = useState<ChatThread | null>(null);
  const [directChatLoading, setDirectChatLoading] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'buying' | 'selling'>('all');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [authError, setAuthError] = useState('');
  const [showReportChat, setShowReportChat] = useState(false);
  const [blockNotice, setBlockNotice] = useState('');
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!user?.uid) {
      setChats([]);
      setChatsLoading(false);
      setChatsError('');
      return;
    }
    setChatsLoading(true);
    setChatsError('');
    const unsub = subscribeMyChats(
      user.uid,
      (list) => {
        setChats(list);
        setChatsLoading(false);
        setChatsError('');
      },
      (err) => {
        setChatsLoading(false);
        setChatsError(formatChatError(err, isHi));
      }
    );
    return unsub;
  }, [authReady, user?.uid, retryTick, isHi]);

  // Direct single-thread fallback so /chat/:chatId always resolves immediately
  useEffect(() => {
    if (!authReady || !user?.uid || !chatId) {
      setDirectChat(null);
      setDirectChatLoading(false);
      return;
    }
    setDirectChatLoading(true);
    const unsub = subscribeChatById(
      chatId,
      (thread) => {
        setDirectChat(thread);
        setDirectChatLoading(false);
      },
      (err) => {
        setDirectChatLoading(false);
        setErrorMsg((prev) => prev || formatChatError(err, isHi));
      }
    );
    return unsub;
  }, [authReady, user?.uid, chatId, retryTick, isHi]);

  const activeChat = useMemo(() => {
    if (!chatId) return null;
    if (directChat && directChat.id === chatId) return directChat;
    return chats.find((c) => c.id === chatId) || null;
  }, [chats, directChat, chatId]);

  useEffect(() => {
    if (!user?.uid || !chatId) {
      setMessages([]);
      setMessagesLoading(false);
      setMessagesError('');
      return;
    }
    setMessagesLoading(true);
    setMessagesError('');
    setErrorMsg('');
    const unsub = subscribeChatMessages(
      chatId,
      (list) => {
        setMessages(list);
        setMessagesLoading(false);
        setMessagesError('');
      },
      (err) => {
        setMessagesLoading(false);
        setMessagesError(formatChatError(err, isHi));
      }
    );
    return unsub;
  }, [user?.uid, chatId, retryTick, isHi]);

  // Clear unread counter when viewing an active conversation
  useEffect(() => {
    if (!user?.uid || !activeChat) return;
    const unread = getUnreadCountForUser(activeChat, user.uid);
    if (unread > 0) {
      void markChatRead(activeChat, user.uid);
    }
  }, [user?.uid, activeChat?.id, activeChat?.unreadByBuyer, activeChat?.unreadBySeller]);

  // Scroll only the messages list container (keeps header pinned on mobile)
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, activeChat?.id]);

  const filteredChats = useMemo(() => {
    if (!user?.uid) return [];
    return chats.filter((c) => {
      const otherUid = c.buyerId === user.uid ? c.sellerId : c.buyerId;
      if (isBlocked('chat', c.id, otherUid)) return false;
      if (filterMode === 'buying') return c.buyerId === user.uid;
      if (filterMode === 'selling') return c.sellerId === user.uid;
      return true;
    });
  }, [chats, filterMode, user?.uid, blocked]);

  const activeOtherUid =
    activeChat && user?.uid
      ? activeChat.buyerId === user.uid
        ? activeChat.sellerId
        : activeChat.buyerId
      : '';
  const activeOtherName =
    activeChat && user?.uid
      ? activeChat.buyerId === user.uid
        ? activeChat.sellerName
        : activeChat.buyerName
      : '';
  const isActiveChatBlocked = Boolean(
    activeChat && isBlocked('chat', activeChat.id, activeOtherUid)
  );

  const quickChips = isHi
    ? [
        'क्या यह उपलब्ध है?',
        'कृपया सही रेट / फीस बताएं',
        'लोकेशन और टाइमिंग क्या है?',
      ]
    : [
        'Is this still available?',
        'Please share best price / details',
        'Exact location & timings?',
      ];

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatChatError(err, isHi));
    }
  };

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    if (!content || !user?.uid || !activeChat || sending) return;
    setSending(true);
    setErrorMsg('');
    if (!textToSend) setDraft('');
    try {
      await sendChatMessage(
        activeChat,
        user.displayName || user.email?.split('@')[0] || 'User',
        content
      );
    } catch (err) {
      setErrorMsg(formatChatError(err, isHi));
      if (!textToSend) setDraft(content);
    } finally {
      setSending(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="w-10 h-10 border-4 border-brand-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <main className="flex-1 bg-slate-50 py-12 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-green flex items-center justify-center mx-auto">
            <MessageCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-brand-navy">
              {isHi ? 'सुरक्षित इन-ऐप चैट' : 'Private In-App Chat'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isHi
                ? 'OLX की तरह बिना अपना मोबाइल नंबर पब्लिक किए दुकानदारों और ग्राहकों से सीधे वेबसाइट पर चैट करें।'
                : 'Message local sellers, shops, and customers directly on Scan Bhilai — without publicly sharing your phone number.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            <Lock className="h-3.5 w-3.5 flex-shrink-0" />
            <span>
              {isHi
                ? 'आपका फोन नंबर सुरक्षित व प्राइवेट रहता है'
                : 'Your phone number stays 100% private'}
            </span>
          </div>
          {authError && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void handleSignIn()}
            className="w-full inline-flex items-center justify-center gap-2 bg-brand-navy hover:bg-slate-800 text-white py-3.5 px-5 rounded-2xl text-xs font-black uppercase tracking-widest shadow-md active:scale-95 transition-all"
          >
            <LogIn className="h-4 w-4 text-emerald-400" />
            {isHi ? 'Google से लॉगिन करें' : 'Sign in with Google'}
          </button>
        </div>
      </main>
    );
  }

  const isThreadResolving = Boolean(chatId && !activeChat && (chatsLoading || directChatLoading));

  return (
    <main
      className={`flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full overflow-x-hidden bg-slate-100/80 ${
        chatId ? 'p-0 sm:py-4 sm:px-4 lg:px-8' : 'py-3 sm:py-5 px-2 sm:px-4 lg:px-8'
      }`}
    >
      <div className="max-w-6xl mx-auto w-full min-w-0 flex-1 flex flex-col min-h-0 overflow-hidden">
        <div
          className={`w-full max-w-full min-w-0 bg-white border border-slate-200 shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-0 ${
            chatId
              ? 'flex-1 h-full md:flex-none md:h-[78vh] rounded-none sm:rounded-3xl'
              : 'min-h-[72vh] md:h-[78vh] rounded-2xl sm:rounded-3xl'
          }`}
        >
          {/* Left Sidebar: Chat Inbox */}
          <aside
            className={`w-full min-w-0 max-w-full overflow-hidden md:col-span-4 border-r border-slate-200 flex flex-col min-h-0 ${
              chatId ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-brand-navy to-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="h-5 w-5 text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <h1 className="font-black text-base leading-tight truncate">
                    {isHi ? 'चैट इनबॉक्स' : 'Chat Inbox'}
                  </h1>
                  <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider truncate">
                    {isHi ? 'नंबर सुरक्षित • डायरेक्ट चैट' : 'Private • No Phone Needed'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-black bg-white/15 px-2.5 py-1 rounded-full">
                {chats.length}
              </span>
            </div>

            {/* Filter tabs */}
            <div className="grid grid-cols-3 gap-1 p-2 border-b border-slate-100 bg-slate-50">
              {(
                [
                  { id: 'all', en: 'All', hi: 'सभी' },
                  { id: 'buying', en: 'Buying', hi: 'पूछताछ' },
                  { id: 'selling', en: 'Selling', hi: 'ग्राहक' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                    filterMode === tab.id
                      ? 'bg-brand-green text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {isHi ? tab.hi : tab.en}
                </button>
              ))}
            </div>

            {/* Threads list */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {chatsError ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                    {chatsError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRetryTick((t) => t + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy text-white text-[11px] font-black uppercase tracking-wider"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {isHi ? 'फिर प्रयास करें' : 'Retry'}
                  </button>
                </div>
              ) : chatsLoading ? (
                <div className="p-8 text-center text-xs font-bold text-slate-400">
                  {isHi ? 'चैट लोड हो रही है...' : 'Loading conversations...'}
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <Inbox className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-black text-brand-navy">
                    {isHi ? 'अभी कोई चैट नहीं है' : 'No Conversations Yet'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isHi
                      ? 'किसी भी दुकान या प्रॉपर्टी के "चैट करें" बटन पर क्लिक करके बातचीत शुरू करें।'
                      : 'Open any business or property listing and tap Chat to start messaging privately.'}
                  </p>
                  <Link
                    to="/directory"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-green text-white text-[11px] font-black uppercase tracking-wider"
                  >
                    {isHi ? 'दुकानें देखें' : 'Browse Listings'}
                  </Link>
                </div>
              ) : (
                filteredChats.map((c) => {
                  const isBuyer = c.buyerId === user.uid;
                  const otherName = isBuyer ? c.sellerName : c.buyerName;
                  const unread = getUnreadCountForUser(c, user.uid);
                  const isActive = c.id === chatId;
                  const badge = getListingTypeBadge(c.listingType, isHi);

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigate(`/chat/${c.id}`)}
                      className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors cursor-pointer active:bg-emerald-50 ${
                        isActive
                          ? 'bg-emerald-50 border-l-4 border-brand-green'
                          : 'hover:bg-slate-50 border-l-4 border-transparent'
                      }`}
                    >
                      {c.listingImage ? (
                        <img
                          src={c.listingImage}
                          alt={c.listingTitle}
                          className="w-12 h-12 rounded-xl object-cover flex-shrink-0 border border-slate-200"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-brand-green flex items-center justify-center flex-shrink-0">
                          {badge.icon}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-black text-xs text-brand-navy truncate">
                            {otherName}
                          </p>
                          <span className="text-[10px] font-bold text-slate-400 flex-shrink-0">
                            {formatShortTime(c.lastMessageAt || c.updatedAt, isHi)}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-emerald-700 truncate">
                          {c.listingTitle}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-[11px] text-slate-500 truncate">
                            {c.lastMessage ||
                              (isHi ? 'मैसेज भेजने के लिए टैप करें...' : 'Tap to send a message...')}
                          </p>
                          {unread > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-green text-white text-[9px] font-black flex items-center justify-center flex-shrink-0">
                              {unread > 99 ? '99+' : unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Active Conversation */}
          <section
            className={`w-full min-w-0 max-w-full overflow-hidden md:col-span-8 flex flex-col min-h-0 h-full bg-slate-50 ${
              chatId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!chatId || (!activeChat && !isThreadResolving) ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-brand-green flex items-center justify-center">
                  <MessageCircle className="h-8 w-8" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h2 className="text-lg font-black text-brand-navy">
                    {chatId
                      ? isHi
                        ? 'यह चैट उपलब्ध नहीं है'
                        : 'Conversation Not Found'
                      : isHi
                        ? 'चैट चुनें और बात शुरू करें'
                        : 'Select a Chat to Message'}
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {errorMsg ||
                      (isHi
                        ? 'अपने फोन नंबर की गोपनीयता बनाए रखते हुए सीधे वेबसाइट पर ग्राहकों व व्यापारियों से जुड़ें।'
                        : 'Keep your phone number private and chat safely with Bhilai-Durg buyers and merchants.')}
                  </p>
                </div>
                {chatId && (
                  <button
                    type="button"
                    onClick={() => navigate('/chat')}
                    className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
                  >
                    {isHi ? 'इनबॉक्स पर लौटें' : 'Back to Inbox'}
                  </button>
                )}
              </div>
            ) : !activeChat ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-8 h-8 border-4 border-brand-green border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* Conversation Top Header */}
                <div className="w-full max-w-full min-w-0 px-3 py-3 sm:p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-2 flex-shrink-0">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => navigate('/chat')}
                      className="md:hidden p-2 -ml-1 rounded-xl text-brand-navy hover:bg-slate-100 active:bg-slate-200 flex-shrink-0"
                      aria-label={isHi ? 'इनबॉक्स पर लौटें' : 'Back to inbox'}
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    {activeChat.listingImage ? (
                      <img
                        src={activeChat.listingImage}
                        alt={activeChat.listingTitle}
                        className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-brand-green flex items-center justify-center flex-shrink-0">
                        {getListingTypeBadge(activeChat.listingType, isHi).icon}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-black text-sm text-brand-navy truncate">
                        {activeChat.buyerId === user.uid
                          ? activeChat.sellerName
                          : activeChat.buyerName}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 truncate">
                        <span className="truncate">{activeChat.listingTitle}</span>
                        <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 flex-shrink-0">
                          {activeChat.buyerId === user.uid
                            ? isHi
                              ? 'विक्रेता'
                              : 'Seller'
                            : isHi
                              ? 'ग्राहक'
                              : 'Buyer'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Link
                      to={getListingHref(activeChat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-brand-navy hover:text-emerald-700 text-[10px] font-black uppercase tracking-wider transition-colors"
                    >
                      <span className="hidden sm:inline">
                        {isHi ? 'विज्ञापन देखें' : 'View Ad'}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowReportChat(true)}
                      title={isHi ? 'रिपोर्ट करें' : 'Report'}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                    {isActiveChatBlocked ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await unblockUgcEntry(
                            buildBlockId('chat', activeChat.id, activeOtherUid)
                          );
                          setBlockNotice(
                            isHi
                              ? 'इस यूज़र को अनब्लॉक कर दिया गया है।'
                              : 'Unblocked. You can message again.'
                          );
                          window.setTimeout(() => setBlockNotice(''), 3000);
                        }}
                        title={isHi ? 'अनब्लॉक करें' : 'Unblock'}
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await blockUgcTarget({
                            targetType: 'chat',
                            targetId: activeChat.id,
                            sellerId: activeOtherUid,
                            title: `${activeOtherName} • ${activeChat.listingTitle}`,
                          });
                          setBlockNotice(
                            isHi
                              ? 'यूज़र को ब्लॉक कर दिया गया है। उनकी लिस्टिंग और चैट छुप गए हैं।'
                              : 'User blocked. Their listings and chats are now hidden.'
                          );
                          window.setTimeout(() => setBlockNotice(''), 4000);
                        }}
                        title={isHi ? 'ब्लॉक करें' : 'Block'}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 transition-colors"
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {blockNotice && (
                  <div className="px-3 sm:px-4 py-1.5 bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-[11px] font-bold flex-shrink-0">
                    {blockNotice}
                  </div>
                )}

                {/* Safety Notice */}
                <div className="w-full max-w-full min-w-0 px-3 sm:px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-900 flex items-start sm:items-center gap-2 text-[10px] sm:text-[11px] font-bold flex-shrink-0">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600 flex-shrink-0 mt-0.5 sm:mt-0" />
                  <span className="leading-snug min-w-0 break-words">
                    {isHi
                      ? 'सुरक्षा सूचना: OTP/PIN शेयर न करें और बिना जांच एडवांस पेमेंट न भेजें।'
                      : 'Safety tip: Never share OTP/PIN or send advance payments without verifying.'}
                  </span>
                </div>

                {/* Messages Area */}
                <div
                  ref={messagesContainerRef}
                  className="w-full max-w-full min-w-0 flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 space-y-3"
                >
                  {messagesError ? (
                    <div className="text-center py-6 space-y-3">
                      <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 max-w-md mx-auto">
                        {messagesError}
                      </p>
                      <button
                        type="button"
                        onClick={() => setRetryTick((t) => t + 1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-black uppercase tracking-wider"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {isHi ? 'दोबारा लोड करें' : 'Reload Messages'}
                      </button>
                    </div>
                  ) : messagesLoading ? (
                    <div className="text-center py-8 text-xs font-bold text-slate-400">
                      {isHi ? 'मैसेज लोड हो रहे हैं...' : 'Loading messages...'}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-8 space-y-3">
                      <p className="text-xs font-bold text-slate-500">
                        {isHi
                          ? 'पहला मैसेज भेजकर सुरक्षित बातचीत शुरू करें!'
                          : 'Send the first message to start chatting privately!'}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {quickChips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={sending}
                            onClick={() => void handleSend(chip)}
                            className="px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === user.uid;
                      return (
                        <div
                          key={msg.id}
                          className={`flex w-full min-w-0 ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[70%] min-w-0 rounded-2xl px-3.5 py-2.5 shadow-sm ${
                              isMine
                                ? 'bg-brand-green text-white rounded-br-sm'
                                : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                            }`}
                          >
                            {!isMine && (
                              <p className="text-[10px] font-black text-emerald-700 mb-0.5 break-words">
                                {msg.senderName}
                              </p>
                            )}
                            <p className="text-xs sm:text-sm font-medium whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
                              {msg.text}
                            </p>
                            <div
                              className={`flex items-center justify-end gap-1 mt-1 text-[9px] font-bold ${
                                isMine ? 'text-emerald-100' : 'text-slate-400'
                              }`}
                            >
                              <span>{formatShortTime(msg.createdAt, isHi)}</span>
                              {isMine && <CheckCheck className="h-3 w-3" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick chips when composer empty */}
                {messages.length > 0 && !draft && (
                  <div className="w-full max-w-full min-w-0 px-3 sm:px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-hide flex-shrink-0">
                    {quickChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={sending}
                        onClick={() => void handleSend(chip)}
                        className="flex-shrink-0 px-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-bold whitespace-nowrap transition-colors disabled:opacity-50"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="px-4 py-2 bg-rose-50 text-rose-700 text-[11px] font-bold border-t border-rose-200 flex-shrink-0"
                  >
                    {errorMsg}
                  </div>
                )}

                {/* Composer (or Blocked Notice) */}
                {isActiveChatBlocked ? (
                  <div className="p-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Ban className="h-4 w-4 text-rose-600 flex-shrink-0" />
                      <p className="text-xs font-bold text-rose-800 truncate">
                        {isHi
                          ? 'आपने इस यूज़र को ब्लॉक किया है।'
                          : 'You blocked this user.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void unblockUgcEntry(
                          buildBlockId('chat', activeChat.id, activeOtherUid)
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-rose-200 hover:border-emerald-300 text-[10px] font-black uppercase tracking-wider text-brand-navy flex-shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {isHi ? 'अनब्लॉक' : 'Unblock'}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSend();
                    }}
                    className="w-full max-w-full min-w-0 p-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:p-3.5 bg-white border-t border-slate-200 flex items-end gap-2 flex-shrink-0"
                  >
                    <textarea
                      rows={1}
                      maxLength={1000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSend();
                        }
                      }}
                      placeholder={
                        isHi
                          ? 'मैसेज लिखें... (फोन नंबर जरूरी नहीं)'
                          : 'Type a message... (no phone needed)'
                      }
                      className="flex-1 min-w-0 resize-none rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-brand-green focus:ring-2 focus:ring-emerald-100 px-3.5 py-2.5 text-sm font-medium text-brand-navy placeholder:text-slate-400 focus:outline-none max-h-28"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || sending}
                      aria-label={isHi ? 'मैसेज भेजें' : 'Send message'}
                      className="h-11 w-11 rounded-2xl bg-brand-green hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center flex-shrink-0 shadow-md transition-all active:scale-95"
                    >
                      {sending ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Send className="h-5 w-5" />
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      <ReportModal
        isOpen={Boolean(showReportChat && activeChat)}
        onClose={() => setShowReportChat(false)}
        targetType="chat"
        targetId={activeChat?.id || ''}
        sellerId={activeOtherUid}
        targetTitle={
          activeChat ? `${activeOtherName} • ${activeChat.listingTitle}` : ''
        }
      />
    </main>
  );
};

export default Chat;
