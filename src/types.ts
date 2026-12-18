export type BusinessPlan = 'starter' | 'premium' | 'vip';
export type PaymentStatus = 'pending' | 'paid' | 'expired';

export const PLAN_PRICES: Record<BusinessPlan, number> = {
  starter: 999,
  premium: 2499,
  vip: 4999,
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
