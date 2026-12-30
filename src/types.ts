export type BusinessPlan = 'free' | 'starter' | 'premium' | 'vip';
export type BillingCycle = '3m' | '6m' | '12m';
export type StoredBillingCycle = '30d' | BillingCycle;
export type PaymentStatus = 'pending' | 'paid' | 'expired';

export const BILLING_CYCLES: BillingCycle[] = ['3m', '6m', '12m'];

export const BILLING_CYCLE_DAYS: Record<BillingCycle, number> = {
  '3m': 90,
  '6m': 180,
  '12m': 365,
};

export const BILLING_CYCLE_DISCOUNT: Record<BillingCycle, string> = {
  '3m': '10% off',
  '6m': '15% off',
  '12m': '25% off',
};

// Base 3-month prices = ₹1,299 / ₹3,249 / ₹6,499; longer duration = bigger savings!
export const PLAN_CYCLE_PRICES: Record<BusinessPlan, Record<BillingCycle, number>> = {
  free: { '3m': 0, '6m': 0, '12m': 0 },
  starter: { '3m': 1299, '6m': 2199, '12m': 3899 },
  premium: { '3m': 3249, '6m': 5499, '12m': 9749 },
  vip: { '3m': 6499, '6m': 10999, '12m': 19499 },
};

// 3m MRP gives 10% off; 6m MRP = 2x 3m (~15% off); 12m MRP = 4x 3m (~25% off)
export const PLAN_CYCLE_MRP: Record<BusinessPlan, Record<BillingCycle, number>> = {
  free: { '3m': 0, '6m': 0, '12m': 0 },
  starter: { '3m': 1443, '6m': 2598, '12m': 5196 },
  premium: { '3m': 3610, '6m': 6498, '12m': 12996 },
  vip: { '3m': 7221, '6m': 12998, '12m': 25996 },
};

export const PLAN_CYCLE_MONTHLY: Record<BusinessPlan, Record<BillingCycle, number>> = {
  free: { '3m': 0, '6m': 0, '12m': 0 },
  starter: { '3m': 433, '6m': 367, '12m': 325 },
  premium: { '3m': 1083, '6m': 917, '12m': 812 },
  vip: { '3m': 2166, '6m': 1833, '12m': 1625 },
};

export const PLAN_PRICES: Record<BusinessPlan, number> = {
  free: 0,
  starter: PLAN_CYCLE_PRICES.starter['3m'],
  premium: PLAN_CYCLE_PRICES.premium['3m'],
  vip: PLAN_CYCLE_PRICES.vip['3m'],
};

export const PLAN_MRP_PRICES: Record<BusinessPlan, number> = {
  free: 0,
  starter: PLAN_CYCLE_MRP.starter['3m'],
  premium: PLAN_CYCLE_MRP.premium['3m'],
  vip: PLAN_CYCLE_MRP.vip['3m'],
};

export function getCycleFromAmount(plan: BusinessPlan, amount?: number): BillingCycle {
  if (plan === 'free') return '3m';
  if (amount === PLAN_CYCLE_PRICES[plan]['12m']) return '12m';
  if (amount === PLAN_CYCLE_PRICES[plan]['6m']) return '6m';
  return '3m';
}

export function getCycleLabel(cycle: StoredBillingCycle | undefined, language: 'en' | 'hi'): string {
  if (cycle === '30d') return language === 'hi' ? '/ 30 दिन' : '/ 30 Days';
  if (cycle === '6m') return language === 'hi' ? '/ 6 महीने (180 दिन)' : '/ 6 Months (180 Days)';
  if (cycle === '12m') return language === 'hi' ? '/ 1 साल (365 दिन)' : '/ 1 Year (365 Days)';
  return language === 'hi' ? '/ 3 महीने (90 दिन)' : '/ 3 Months (90 Days)';
}

export function getCycleShortLabel(cycle: BillingCycle, language: 'en' | 'hi'): string {
  if (cycle === '6m') return language === 'hi' ? '6 महीने • 180 दिन' : '6 Months • 180 Days';
  if (cycle === '12m') return language === 'hi' ? '1 साल • 365 दिन' : '1 Year • 365 Days';
  return language === 'hi' ? '3 महीने • 90 दिन' : '3 Months • 90 Days';
}

export const CITIES = ['Bhilai', 'Durg', 'Rajnandgaon'] as const;

export type CategoryType =
  | 'hotels_dining'
  | 'hospitals_medical'
  | 'optical_eyecare'
  | 'jewellery_luxury'
  | 'properties'
  | 'jobs_career'
  | 'automobiles_transport'
  | 'electronics_appliances'
  | 'home_services'
  | 'grocery_kirana'
  | 'hardware_construction'
  | 'education_coaching'
  | 'salon_beauty_fashion'
  | 'professional_digital'
  | 'property'
  | 'hotels'
  | 'industrial'
  | 'shops'
  | 'repair'
  | 'education'
  | 'health'
  | 'electronics'
  | 'transport'
  | 'food'
  | 'wedding'
  | 'gym'
  | 'auto'
  | 'beauty'
  | 'more';

export interface Business {
  id: string;
  name: string;
  category: CategoryType | string;
  subcategory?: string;
  phone: string;
  whatsapp: string;
  location: string;
  address: string;
  timings: string;
  description: string;
  descriptionHi: string;
  offerTitle: string;
  offerBadge: string;
  image: string;
  rating: number;
  reviews: number;
  isVerified: boolean;
  isFeatured: boolean;
  isActive: boolean;
  plan: BusinessPlan;
  billingCycle?: StoredBillingCycle;
  planAmount: number;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  validUntil: string;
  ownerId: string;
  gallery?: string[];
  videoUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  bannerUrl?: string;
  services?: string[];
  isDemo?: boolean;
  isSuspended?: boolean;
  trustedOffers?: boolean;
  verifiedBadgeRequested?: boolean;
  verificationDocNumber?: string;
  verificationDocImage?: string;
  hidePhone?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const VERIFIED_BADGE_ADDON_PRICE = 499;
export const QUIZ_SPONSOR_PRICE_AMOUNT = 1500;
export const QUIZ_SPONSOR_PRICE_LABEL = '₹1,500 + 1 Gift Voucher';
export const DEFAULT_UPI_ID = 'tiwari08anurag-2@okaxis';
export const DEFAULT_UPI_PAYEE_NAME = 'Anurag Nath Tiwari';

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

export type QuizMode = 'coming_soon' | 'live' | 'off';

export interface QuizSettings {
  mode?: QuizMode;
  weekTitle: string;
  sponsorName: string;
  sponsorBannerText: string;
  sponsorBannerUrl?: string;
  sponsorLink?: string;
  prizeText: string;
  questions: QuizQuestion[];
  updatedAt?: unknown;
}

export interface QuizWaitlistEntry {
  id: string;
  name: string;
  whatsapp: string;
  createdAt?: unknown;
}

export const QUIZ_MAX_TIME_SECONDS = 45;
export const QUIZ_MAX_TIME_MS = QUIZ_MAX_TIME_SECONDS * 1000;

export interface QuizEntry {
  id: string;
  participantName: string;
  score: number;
  totalQuestions: number;
  completionTimeMs?: number;
  weekTitle: string;
  weekKey?: string;
  winnerPhoto?: string;
  winnerPhotoApproved: boolean;
  createdAt?: unknown;
}

export interface QuizEntryContact {
  entryId: string;
  phone: string;
  participantName: string;
  createdAt?: unknown;
}

export interface BusinessLead {
  id: string;
  businessId: string;
  businessName: string;
  businessWhatsapp?: string;
  businessOwnerId: string;
  customerName: string;
  customerPhone: string;
  requirement: string;
  status: 'new' | 'contacted' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessStats {
  views: number;
  calls: number;
  whatsapp: number;
  maps: number;
  shares: number;
  updatedAt?: unknown;
}

export interface NetworkSettings {
  initialized: boolean;
  masterTitle: string;
  masterTitleHi: string;
  masterSubtitle: string;
  masterSubtitleHi: string;
  upiId: string;
  upiPayeeName?: string;
  paymentPhone: string;
  announcement?: string;
  announcementHi?: string;
  showDemoInPublic?: boolean;
  updatedAt?: unknown;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface LocalOffer {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  category: string;
  area: string;
  title: string;
  description: string;
  itemName: string;
  originalPrice?: number;
  offerPrice?: number;
  discountPercent?: number;
  startDate: string;
  endDate: string;
  image: string;
  terms: string;
  contactPhone: string;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
  views: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceRequest {
  id: string;
  ownerId: string;
  displayName: string;
  city: string;
  area: string;
  category: string;
  serviceTitle: string;
  budget: string;
  description: string;
  preferredContact: 'call' | 'whatsapp' | 'platform';
  preferredTime: string;
  status: 'open' | 'closed';
  shareContactWithMatches: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceRequestContact {
  phone: string;
  email?: string;
  ownerId: string;
  updatedAt?: unknown;
}

export interface ServiceQuote {
  id: string;
  requestId: string;
  merchantOwnerId: string;
  businessId: string;
  businessName: string;
  priceNote: string;
  message: string;
  contactPhone: string;
  createdAt?: unknown;
}

export interface JobListing {
  id: string;
  ownerId: string;
  companyName: string;
  title: string;
  category: string;
  location: string;
  salaryRange: string;
  description: string;
  qualification: string;
  experience: string;
  contactMethod: string;
  deadline: string;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PropertyListing {
  id: string;
  ownerId: string;
  propertyType: 'flat' | 'house' | 'plot' | 'shop' | 'office' | 'other';
  listingType: 'sale' | 'rent';
  posterRole: 'owner' | 'agent';
  city: string;
  area: string;
  price: number;
  title: string;
  description: string;
  photos: string[];
  contactPreference: string;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OpportunityType = 'idea' | 'investor' | 'buy_sell';
export type OpportunityStatus = 'pending' | 'reviewing' | 'matched' | 'verified' | 'closed';

export interface BusinessOpportunity {
  id: string;
  applicationId: string;
  ownerId: string;
  type: OpportunityType;
  title: string;
  category: string;
  city: string;
  description: string;
  estimatedCost?: number;
  ownInvestment?: number;
  requiredInvestment?: number;
  budgetRange?: string;
  partnerType?: string;
  involvement?: 'active' | 'passive' | 'either';
  listingSide?: 'selling' | 'buying';
  experience?: string;
  timeline?: string;
  supportingUrl?: string;
  status: OpportunityStatus;
  isVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OpportunityContact {
  applicantName: string;
  phone: string;
  email: string;
  ownerId: string;
  updatedAt?: unknown;
}

export interface DigitalService {
  id: string;
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  price: number;
  priceLabel: string;
  priceLabelHi: string;
  category: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export const DEFAULT_DIGITAL_SERVICES: DigitalService[] = [
  {
    id: 'social-setup',
    title: 'Facebook & Instagram Setup',
    titleHi: 'Facebook और Instagram सेटअप',
    description: 'Professional business page setup, bio optimization, profile branding and contact buttons.',
    descriptionHi: 'प्रोफेशनल बिजनेस पेज सेटअप, बायो, ब्रांडिंग और कॉन्टैक्ट बटन तैयार।',
    price: 1000,
    priceLabel: '₹1,000',
    priceLabelHi: '₹1,000',
    category: 'social',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'digital-card',
    title: 'Digital Business Card',
    titleHi: 'डिजिटल बिजनेस कार्ड',
    description: 'Shareable mobile-first digital card design with call, WhatsApp, map and QR layout.',
    descriptionHi: 'कॉल, WhatsApp, मैप और QR के साथ शेयर करने लायक डिजिटल कार्ड।',
    price: 1500,
    priceLabel: '₹1,500',
    priceLabelHi: '₹1,500',
    category: 'design',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'advanced-profile',
    title: 'Advanced Profile Design',
    titleHi: 'एडवांस्ड प्रोफाइल डिज़ाइन',
    description: 'Custom cover banners, photo curation, offer graphics and Hindi/English copy polish.',
    descriptionHi: 'कस्टम बैनर, फोटो अरेंजमेंट, ऑफर ग्राफिक्स और हिंदी/इंग्लिश कंटेंट।',
    price: 2500,
    priceLabel: '₹2,500',
    priceLabelHi: '₹2,500',
    category: 'design',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'mini-website',
    title: 'Mini Business Website',
    titleHi: 'मिनी बिजनेस वेबसाइट',
    description: 'Dedicated multi-section business website with domain setup, gallery and enquiry form.',
    descriptionHi: 'डोमेन सेटअप, गैलरी और इन्क्वायरी फॉर्म के साथ समर्पित बिजनेस वेबसाइट।',
    price: 20000,
    priceLabel: 'Starting ₹20,000',
    priceLabelHi: '₹20,000 से शुरू',
    category: 'website',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'custom-features',
    title: 'Custom Website Features',
    titleHi: 'कस्टम वेबसाइट फीचर्स',
    description: 'Custom booking, catalog, automation or web integrations quoted per requirement.',
    descriptionHi: 'बुकिंग, कैटलॉग या कस्टम वेब फीचर्स — ज़रूरत के अनुसार कोटेशन।',
    price: 0,
    priceLabel: 'Custom Quote',
    priceLabelHi: 'कोटेशन आधारित',
    category: 'website',
    isActive: true,
    sortOrder: 5,
  },
];

export interface ServiceOrder {
  id: string;
  ownerId: string;
  serviceId: string;
  serviceTitle: string;
  quotedPrice: number;
  customerName: string;
  phone: string;
  businessName: string;
  requirements: string;
  status: 'new' | 'assigned' | 'in_progress' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListingReport {
  id: string;
  reporterId: string;
  targetType: 'business' | 'offer' | 'request' | 'job' | 'property' | 'opportunity' | 'chat';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedItem {
  id: string;
  itemType: 'business' | 'offer';
  itemId: string;
  title: string;
  subtitle: string;
  image: string;
  createdAt?: unknown;
}

export interface BusinessEnquiry {
  id: string;
  businessId: string;
  businessName: string;
  businessOwnerId: string;
  senderId: string;
  customerName: string;
  customerPhone: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteAnalyticsDay {
  dateKey: string;
  visits: number;
  uniqueVisits: number;
  masterQrScans: number;
  offerViews: number;
  requests: number;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  createdAt?: unknown;
}

export type ChatListingType = 'business' | 'property' | 'offer' | 'job' | 'request';

export interface ChatThread {
  id: string;
  listingType: ChatListingType;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  participantIds: [string, string];
  lastMessage: string;
  lastMessageAt?: unknown;
  lastSenderId: string;
  unreadByBuyer: number;
  unreadBySeller: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

