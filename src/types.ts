export type BusinessPlan = 'free' | 'starter' | 'premium' | 'vip';
export type PaymentStatus = 'pending' | 'paid' | 'expired';

export const PLAN_PRICES: Record<BusinessPlan, number> = {
  free: 0,
  starter: 1299,
  premium: 3249,
  vip: 6499,
};

export const PLAN_MRP_PRICES: Record<BusinessPlan, number> = {
  free: 0,
  starter: 1443,
  premium: 3610,
  vip: 7221,
};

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
  planAmount: number;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  validUntil: string;
  ownerId: string;
  createdAt?: unknown;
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
