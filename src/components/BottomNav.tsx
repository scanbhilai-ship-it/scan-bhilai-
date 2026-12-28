import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, MessageCircle, Plus, LayoutGrid, User, Store, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import RoleSelectionModal from './RoleSelectionModal';
import { countTotalUnread, subscribeMyChats } from '../utils/chatApi';
import { fetchOwnerLikesSummaryMap } from '../utils/likesApi';
import {
  ACCOUNT_ROLE_EVENT,
  AccountRole,
  readAccountRole,
} from '../utils/customerStorage';

const BottomNav: React.FC = () => {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { user, isAdmin, businesses } = useBusinesses();
  const location = useLocation();
  const navigate = useNavigate();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [accountRole, setAccountRole] = useState<AccountRole | null>(() =>
    readAccountRole(user?.uid)
  );
  const [unreadChats, setUnreadChats] = useState(0);
  const [unseenLikesTotal, setUnseenLikesTotal] = useState(0);

  useEffect(() => {
    setAccountRole(readAccountRole(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setUnreadChats(0);
      setUnseenLikesTotal(0);
      return;
    }
    const unsub = subscribeMyChats(
      user.uid,
      (list) => setUnreadChats(countTotalUnread(list, user.uid)),
      () => setUnreadChats(0)
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setUnseenLikesTotal(0);
      return;
    }
    const owned = businesses.filter((b) => isAdmin || b.ownerId === user.uid);
    if (owned.length === 0) {
      setUnseenLikesTotal(0);
      return;
    }
    let active = true;
    void fetchOwnerLikesSummaryMap(owned.slice(0, 20).map((b) => b.id)).then((map) => {
      if (!active) return;
      const sum = Object.values(map).reduce((acc, x) => acc + x.unseen, 0);
      setUnseenLikesTotal(sum);
    });
    return () => {
      active = false;
    };
  }, [user?.uid, isAdmin, businesses.length, location.pathname]);

  useEffect(() => {
    const syncRole = () => setAccountRole(readAccountRole(user?.uid));
    window.addEventListener(ACCOUNT_ROLE_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ACCOUNT_ROLE_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, [user?.uid]);

  const handleAccountClick = () => {
    if (isAdmin) {
      // Admin sees Role Selection modal which includes the locked Admin Panel shortcut
      setIsRoleModalOpen(true);
      return;
    }
    if (user && accountRole === 'customer') {
      navigate('/account');
      return;
    }
    if (user && accountRole === 'merchant') {
      navigate('/merchant');
      return;
    }
    setIsRoleModalOpen(true);
  };

  const isHome = location.pathname === '/';
  const isChat = location.pathname.startsWith('/chat');
  const isChatThread = /^\/chat\/[^/]+/.test(location.pathname);
  const isMyAds = location.pathname === '/merchant';
  const isAccount =
    location.pathname === '/account' || location.pathname === '/admin';

  if (isChatThread) {
    return null;
  }

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-[1200] lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-brand-navy via-emerald-500 to-amber-400" />
        <div className="mx-auto max-w-lg grid grid-cols-5 items-end px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))]">
          {/* a. Home */}
          <Link
            to="/"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
              isHome ? 'text-emerald-600' : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            <Home className={`h-5 w-5 ${isHome ? 'stroke-[2.5]' : ''}`} />
            <span className="text-[10px] font-black leading-tight">
              {isHi ? 'होम' : 'Home'}
            </span>
          </Link>

          {/* b. Chats (Private Buyer/Seller Messaging) */}
          <Link
            to="/chat"
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
              isChat ? 'text-emerald-600' : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            <span className="relative inline-flex">
              <MessageCircle className={`h-5 w-5 ${isChat ? 'stroke-[2.5]' : ''}`} />
              {unreadChats > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-sm leading-none">
                  {unreadChats > 9 ? '9+' : unreadChats}
                </span>
              )}
            </span>
            <span className="text-[10px] font-black leading-tight">
              {isHi ? 'चैट' : 'Chats'}
            </span>
          </Link>

          {/* c. Center Elevated Emerald Green + Post Ad Button */}
          <div className="flex flex-col items-center justify-end -mt-5">
            <Link
              to="/register"
              aria-label={isHi ? 'बिजनेस जोड़ें' : 'Post Ad / Add Business'}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-brand-green text-white shadow-lg shadow-emerald-600/35 ring-4 ring-white border border-amber-300/70 flex items-center justify-center active:scale-95 transition-transform"
            >
              <Plus className="h-6 w-6 stroke-[2.75]" />
            </Link>
            <span className="text-[10px] font-black text-brand-navy leading-tight mt-0.5 whitespace-nowrap">
              {isHi ? '+ पोस्ट' : '+ Post Ad'}
            </span>
          </div>

          {/* d. My Ads (Merchant Panel: registered listings, QR code, likes & leads) */}
          <Link
            to="/merchant"
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
              isMyAds ? 'text-emerald-600' : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            <span className="relative inline-flex">
              <LayoutGrid className={`h-5 w-5 ${isMyAds ? 'stroke-[2.5]' : ''}`} />
              {unseenLikesTotal > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center shadow-sm leading-none animate-pulse">
                  {unseenLikesTotal > 9 ? '9+' : unseenLikesTotal}
                </span>
              )}
            </span>
            <span className="text-[10px] font-black leading-tight whitespace-nowrap">
              {isHi ? 'मेरे विज्ञापन' : 'My Ads'}
            </span>
          </Link>

          {/* e. Account (Customer/Merchant role login, Saved Shops, Admin Panel for Admin only) */}
          <button
            type="button"
            onClick={handleAccountClick}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors ${
              isAccount ? 'text-brand-navy' : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            {isAdmin ? (
              <ShieldCheck className="h-5 w-5 text-amber-500" />
            ) : user && accountRole === 'merchant' ? (
              <Store className="h-5 w-5 text-brand-navy" />
            ) : (
              <User
                className={`h-5 w-5 ${
                  isAccount ? 'stroke-[2.5] text-emerald-600' : ''
                }`}
              />
            )}
            <span className="text-[10px] font-black leading-tight">
              {isAdmin
                ? isHi
                  ? 'एडमिन'
                  : 'Admin'
                : isHi
                  ? 'अकाउंट'
                  : 'Account'}
            </span>
          </button>
        </div>
      </nav>

      <RoleSelectionModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </>
  );
};

export default BottomNav;
