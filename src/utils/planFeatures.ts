import { Business, BusinessPlan } from '../types';

export interface PlanCapabilities {
  maxExtraPhotos: number; // In addition to 1 cover photo
  totalPhotos: number;
  whatsapp: boolean;
  map: boolean;
  categoryListing: boolean;
  featured: boolean;
  video: boolean;
  social: boolean;
  banner: boolean;
  rank: number;
}

export const PLAN_CAPABILITIES: Record<BusinessPlan, PlanCapabilities> = {
  free: {
    maxExtraPhotos: 0,
    totalPhotos: 1,
    whatsapp: false,
    map: false,
    categoryListing: false,
    featured: false,
    video: false,
    social: false,
    banner: false,
    rank: 0,
  },
  starter: {
    maxExtraPhotos: 4,
    totalPhotos: 5,
    whatsapp: true,
    map: true,
    categoryListing: false,
    featured: false,
    video: true,
    social: false,
    banner: false,
    rank: 1,
  },
  premium: {
    maxExtraPhotos: 14,
    totalPhotos: 15,
    whatsapp: true,
    map: true,
    categoryListing: true,
    featured: true,
    video: true,
    social: true,
    banner: false,
    rank: 2,
  },
  vip: {
    maxExtraPhotos: 14,
    totalPhotos: 15,
    whatsapp: true,
    map: true,
    categoryListing: true,
    featured: true,
    video: true,
    social: true,
    banner: true,
    rank: 3,
  },
};

export function getPlanCapabilities(plan: BusinessPlan | undefined): PlanCapabilities {
  if (plan === 'vip' || plan === 'premium' || plan === 'starter' || plan === 'free') {
    return PLAN_CAPABILITIES[plan];
  }
  return PLAN_CAPABILITIES.starter;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysRemaining(validUntil?: string): number | null {
  if (!validUntil || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil.trim())) {
    return null;
  }
  const today = new Date(`${getTodayIso()}T00:00:00`);
  const target = new Date(`${validUntil.trim()}T00:00:00`);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isBusinessExpired(validUntil?: string): boolean {
  const days = daysRemaining(validUntil);
  return days !== null && days < 0;
}

export function isBusinessExpiringSoon(validUntil?: string, thresholdDays = 7): boolean {
  const days = daysRemaining(validUntil);
  return days !== null && days >= 0 && days <= thresholdDays;
}

export function isBusinessPubliclyLive(biz: Business): boolean {
  if (biz.isActive === false) return false;
  if (biz.paymentStatus === 'expired') return false;
  if (isBusinessExpired(biz.validUntil)) return false;
  return true;
}

/**
 * Automatic ranking: VIP -> Premium -> Starter -> Free, then Featured, then Rating.
 */
export function sortBusinessesByPlan(list: Business[]): Business[] {
  return [...list].sort((a, b) => {
    const rankDiff = getPlanCapabilities(b.plan).rank - getPlanCapabilities(a.plan).rank;
    if (rankDiff !== 0) return rankDiff;
    if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) {
      return b.isFeatured ? 1 : -1;
    }
    return (b.rating || 0) - (a.rating || 0);
  });
}

export function safeExternalUrl(url?: string): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function extractYouTubeVideoId(url?: string): string | null {
  const safe = safeExternalUrl(url);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    let videoId = '';
    if (host.includes('youtu.be')) {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (host.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.split('/live/')[1]?.split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return videoId;
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeEmbedUrl(url?: string): string | null {
  const videoId = extractYouTubeVideoId(url);
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
}

export function parseGalleryTextarea(text: string, maxExtra: number): string[] {
  if (maxExtra <= 0) return [];
  return text
    .split(/[\n,]+/)
    .map((line) => line.trim())
    .filter((line) => /^https?:\/\//i.test(line))
    .slice(0, maxExtra);
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}

export function buildAdminWhatsAppMessage(
  biz: Business,
  profileUrl: string,
  mode: 'welcome' | 'renewal' | 'expired'
): string {
  const validText = biz.validUntil ? ` (Valid till ${biz.validUntil})` : '';
  if (mode === 'expired') {
    return `नमस्ते ${biz.name} जी! 🙏\nआपका Smart QR Business Network (${biz.plan.toUpperCase()}) प्लान समाप्त हो गया है। आपका परमानेंट QR लिंक (${profileUrl}) वही रहेगा।\n\nचालू रखने के लिए आज ही रिन्यू करें (3 माह 10% / 6 माह 15% / 1 साल 25% छूट): ScanBhilai टीम से संपर्क करें।`;
  }
  if (mode === 'renewal') {
    const left = daysRemaining(biz.validUntil);
    return `नमस्ते ${biz.name} जी! 🔔\nआपका Smart QR प्लान (${biz.plan.toUpperCase()})${validText} ${
      left !== null ? `केवल ${left} दिन में` : 'जल्द'
    } समाप्त होने वाला है।\nबिना रुके अपना QR चालू रखने के लिए रिन्यू करें (1 साल पर 25% की बचत!): ${profileUrl}`;
  }
  return `बधाई हो ${biz.name} जी! 🎉\nआपका Smart QR Business Profile (${biz.plan.toUpperCase()})${validText} अब LIVE है!\n\nआपका डायरेक्ट QR लिंक:\n${profileUrl}\n\nइसे अपने ग्राहकों के साथ WhatsApp पर शेयर करें! — ScanBhilai टीम`;
}
