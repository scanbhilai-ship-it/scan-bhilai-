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

export type CategoryType =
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
  paymentPhone: string;
  updatedAt?: unknown;
}
