import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ApprovalStatus,
  BusinessEnquiry,
  BusinessOpportunity,
  DEFAULT_DIGITAL_SERVICES,
  DigitalService,
  JobListing,
  ListingReport,
  LocalOffer,
  OpportunityContact,
  OpportunityStatus,
  OpportunityType,
  PropertyListing,
  SavedItem,
  ServiceOrder,
  ServiceQuote,
  ServiceRequest,
  ServiceRequestContact,
} from '../types';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

export function todayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}

export function isDateExpired(dateStr?: string): boolean {
  if (!dateStr) return false;
  return dateStr < todayIsoDate();
}

// ---------- LOCAL OFFERS ----------
export async function fetchPublicOffers(maxItems = 60): Promise<LocalOffer[]> {
  try {
    const q = query(
      collection(db, 'offers'),
      where('approvalStatus', '==', 'approved'),
      where('isActive', '==', true),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as LocalOffer), id: d.id }))
      .filter((o) => !isDateExpired(o.endDate));
  } catch {
    return [];
  }
}

export async function fetchOwnerOffers(ownerId: string): Promise<LocalOffer[]> {
  const q = query(collection(db, 'offers'), where('ownerId', '==', ownerId), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as LocalOffer), id: d.id }));
}

export async function fetchAllOffersAdmin(): Promise<LocalOffer[]> {
  const snap = await getDocs(query(collection(db, 'offers'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as LocalOffer), id: d.id }));
}

export async function createLocalOffer(input: {
  businessId: string;
  businessName: string;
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
  trusted?: boolean;
  asAdmin?: boolean;
}): Promise<LocalOffer> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('off');
  const payload: Record<string, unknown> = {
    id,
    businessId: input.businessId,
    businessName: input.businessName.trim().slice(0, 120),
    ownerId: uid,
    category: input.category.trim().slice(0, 40) || 'more',
    area: input.area.trim().slice(0, 120) || 'Bhilai',
    title: input.title.trim().slice(0, 120),
    description: input.description.trim().slice(0, 1000),
    itemName: input.itemName.trim().slice(0, 120),
    startDate: (input.startDate || todayIsoDate()).slice(0, 20),
    endDate: (input.endDate || todayIsoDate()).slice(0, 20),
    image: input.image.trim().slice(0, 1000),
    terms: input.terms.trim().slice(0, 500),
    contactPhone: input.contactPhone.trim().slice(0, 20),
    approvalStatus: input.asAdmin || input.trusted ? 'approved' : 'pending',
    isActive: true,
    views: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof input.originalPrice === 'number' && Number.isFinite(input.originalPrice) && input.originalPrice >= 0) {
    payload.originalPrice = input.originalPrice;
  }
  if (typeof input.offerPrice === 'number' && Number.isFinite(input.offerPrice) && input.offerPrice >= 0) {
    payload.offerPrice = input.offerPrice;
  }
  if (typeof input.discountPercent === 'number' && Number.isFinite(input.discountPercent) && input.discountPercent >= 0 && input.discountPercent <= 100) {
    payload.discountPercent = input.discountPercent;
  }
  try {
    await setDoc(doc(db, 'offers', id), payload);
    return payload as unknown as LocalOffer;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `offers/${id}`);
  }
}

export async function updateOfferApproval(
  id: string,
  approvalStatus: ApprovalStatus,
  isActive: boolean
): Promise<void> {
  await updateDoc(doc(db, 'offers', id), {
    approvalStatus,
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLocalOffer(id: string): Promise<void> {
  await deleteDoc(doc(db, 'offers', id));
}

// ---------- SERVICE REQUESTS & QUOTES (PII isolated) ----------
export async function fetchOpenServiceRequests(maxItems = 60): Promise<ServiceRequest[]> {
  try {
    const q = query(
      collection(db, 'serviceRequests'),
      where('status', '==', 'open'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchMyServiceRequests(ownerId: string): Promise<ServiceRequest[]> {
  const q = query(collection(db, 'serviceRequests'), where('ownerId', '==', ownerId), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id }));
}

export async function fetchAllServiceRequestsAdmin(): Promise<ServiceRequest[]> {
  const snap = await getDocs(query(collection(db, 'serviceRequests'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id }));
}

export async function createServiceRequest(input: {
  displayName: string;
  phone: string;
  email?: string;
  city: string;
  area: string;
  category: string;
  serviceTitle: string;
  budget: string;
  description: string;
  preferredContact: 'call' | 'whatsapp' | 'platform';
  preferredTime: string;
  shareContactWithMatches: boolean;
}): Promise<ServiceRequest> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('req');
  const publicDoc = {
    id,
    ownerId: uid,
    displayName: input.displayName.trim().slice(0, 80) || 'Customer',
    city: input.city.trim().slice(0, 60) || 'Bhilai',
    area: input.area.trim().slice(0, 120),
    category: input.category.trim().slice(0, 40) || 'more',
    serviceTitle: input.serviceTitle.trim().slice(0, 140),
    budget: input.budget.trim().slice(0, 80),
    description: input.description.trim().slice(0, 1200),
    preferredContact: input.preferredContact,
    preferredTime: input.preferredTime.trim().slice(0, 80),
    status: 'open' as const,
    shareContactWithMatches: Boolean(input.shareContactWithMatches),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'serviceRequests', id), publicDoc);
  const privateContact: Record<string, unknown> = {
    phone: input.phone.trim().slice(0, 20),
    ownerId: uid,
    updatedAt: serverTimestamp(),
  };
  if (input.email && input.email.trim()) {
    privateContact.email = input.email.trim().slice(0, 200);
  }
  await setDoc(doc(db, 'serviceRequests', id, 'private', 'contact'), privateContact);
  return publicDoc as unknown as ServiceRequest;
}

export async function fetchServiceRequestContact(requestId: string): Promise<ServiceRequestContact | null> {
  try {
    const snap = await getDoc(doc(db, 'serviceRequests', requestId, 'private', 'contact'));
    return snap.exists() ? (snap.data() as ServiceRequestContact) : null;
  } catch {
    return null;
  }
}

export async function closeServiceRequest(requestId: string): Promise<void> {
  await updateDoc(doc(db, 'serviceRequests', requestId), {
    status: 'closed',
    updatedAt: serverTimestamp(),
  });
}

export async function submitServiceQuote(input: {
  requestId: string;
  businessId: string;
  businessName: string;
  priceNote: string;
  message: string;
  contactPhone: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('qt');
  await setDoc(doc(db, 'serviceRequests', input.requestId, 'quotes', id), {
    id,
    requestId: input.requestId,
    merchantOwnerId: uid,
    businessId: input.businessId,
    businessName: input.businessName.trim().slice(0, 120),
    priceNote: input.priceNote.trim().slice(0, 80),
    message: input.message.trim().slice(0, 800),
    contactPhone: input.contactPhone.trim().slice(0, 20),
    createdAt: serverTimestamp(),
  });
}

export async function fetchQuotesForRequest(requestId: string): Promise<ServiceQuote[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'serviceRequests', requestId, 'quotes'), limit(30))
    );
    return snap.docs.map((d) => ({ ...(d.data() as ServiceQuote), id: d.id }));
  } catch {
    return [];
  }
}

// ---------- LOCAL JOBS ----------
export async function fetchPublicJobs(maxItems = 60): Promise<JobListing[]> {
  try {
    const q = query(
      collection(db, 'jobs'),
      where('approvalStatus', '==', 'approved'),
      where('isActive', '==', true),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as JobListing), id: d.id }))
      .filter((j) => !isDateExpired(j.deadline));
  } catch {
    return [];
  }
}

export async function fetchAllJobsAdmin(): Promise<JobListing[]> {
  const snap = await getDocs(query(collection(db, 'jobs'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as JobListing), id: d.id }));
}

export async function createJobListing(input: {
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
  asAdmin?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('job');
  await setDoc(doc(db, 'jobs', id), {
    id,
    ownerId: uid,
    companyName: input.companyName.trim().slice(0, 120),
    title: input.title.trim().slice(0, 120),
    category: input.category.trim().slice(0, 60) || 'General',
    location: input.location.trim().slice(0, 120) || 'Bhilai',
    salaryRange: input.salaryRange.trim().slice(0, 80),
    description: input.description.trim().slice(0, 1500),
    qualification: input.qualification.trim().slice(0, 160),
    experience: input.experience.trim().slice(0, 80),
    contactMethod: input.contactMethod.trim().slice(0, 160),
    deadline: (input.deadline || '').slice(0, 20),
    approvalStatus: input.asAdmin ? 'approved' : 'pending',
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateJobApproval(
  id: string,
  approvalStatus: ApprovalStatus,
  isActive: boolean
): Promise<void> {
  await updateDoc(doc(db, 'jobs', id), {
    approvalStatus,
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteJobListing(id: string): Promise<void> {
  await deleteDoc(doc(db, 'jobs', id));
}

// ---------- PROPERTY FINDER ----------
export async function fetchPublicProperties(maxItems = 60): Promise<PropertyListing[]> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('approvalStatus', '==', 'approved'),
      where('isActive', '==', true),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as PropertyListing), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchAllPropertiesAdmin(): Promise<PropertyListing[]> {
  const snap = await getDocs(query(collection(db, 'properties'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as PropertyListing), id: d.id }));
}

export async function createPropertyListing(input: {
  propertyType: PropertyListing['propertyType'];
  listingType: PropertyListing['listingType'];
  posterRole: PropertyListing['posterRole'];
  city: string;
  area: string;
  price: number;
  title: string;
  description: string;
  photos: string[];
  contactPreference: string;
  asAdmin?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('prop');
  const cleanPhotos = input.photos
    .map((u) => u.trim().slice(0, 1000))
    .filter((u) => /^https?:\/\//i.test(u))
    .slice(0, 10);
  await setDoc(doc(db, 'properties', id), {
    id,
    ownerId: uid,
    propertyType: input.propertyType,
    listingType: input.listingType,
    posterRole: input.posterRole,
    city: input.city.trim().slice(0, 60) || 'Bhilai',
    area: input.area.trim().slice(0, 120),
    price: Number.isFinite(input.price) && input.price >= 0 ? input.price : 0,
    title: input.title.trim().slice(0, 140),
    description: input.description.trim().slice(0, 1500),
    photos: cleanPhotos,
    contactPreference: input.contactPreference.trim().slice(0, 140),
    approvalStatus: input.asAdmin ? 'approved' : 'pending',
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updatePropertyApproval(
  id: string,
  approvalStatus: ApprovalStatus,
  isActive: boolean
): Promise<void> {
  await updateDoc(doc(db, 'properties', id), {
    approvalStatus,
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePropertyListing(id: string): Promise<void> {
  await deleteDoc(doc(db, 'properties', id));
}

// ---------- BUSINESS OPPORTUNITY NETWORK ----------
export async function fetchVerifiedOpportunities(maxItems = 40): Promise<BusinessOpportunity[]> {
  try {
    const q = query(
      collection(db, 'opportunities'),
      where('status', '==', 'verified'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as BusinessOpportunity), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchMyOpportunities(ownerId: string): Promise<BusinessOpportunity[]> {
  const q = query(collection(db, 'opportunities'), where('ownerId', '==', ownerId), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as BusinessOpportunity), id: d.id }));
}

export async function fetchAllOpportunitiesAdmin(): Promise<BusinessOpportunity[]> {
  const snap = await getDocs(query(collection(db, 'opportunities'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as BusinessOpportunity), id: d.id }));
}

export async function createOpportunity(input: {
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
  applicantName: string;
  phone: string;
  email: string;
}): Promise<{ id: string; applicationId: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('opp');
  const applicationId = `SBO-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const payload: Record<string, unknown> = {
    id,
    applicationId,
    ownerId: uid,
    type: input.type,
    title: input.title.trim().slice(0, 140),
    category: input.category.trim().slice(0, 60) || 'General',
    city: input.city.trim().slice(0, 80) || 'Bhilai',
    description: input.description.trim().slice(0, 2000),
    status: 'pending',
    isVerified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof input.estimatedCost === 'number' && input.estimatedCost >= 0) payload.estimatedCost = input.estimatedCost;
  if (typeof input.ownInvestment === 'number' && input.ownInvestment >= 0) payload.ownInvestment = input.ownInvestment;
  if (typeof input.requiredInvestment === 'number' && input.requiredInvestment >= 0) payload.requiredInvestment = input.requiredInvestment;
  if (input.budgetRange) payload.budgetRange = input.budgetRange.trim().slice(0, 80);
  if (input.partnerType) payload.partnerType = input.partnerType.trim().slice(0, 120);
  if (input.involvement) payload.involvement = input.involvement;
  if (input.listingSide) payload.listingSide = input.listingSide;
  if (input.experience) payload.experience = input.experience.trim().slice(0, 300);
  if (input.timeline) payload.timeline = input.timeline.trim().slice(0, 100);
  if (input.supportingUrl) payload.supportingUrl = input.supportingUrl.trim().slice(0, 500);

  await setDoc(doc(db, 'opportunities', id), payload);
  await setDoc(doc(db, 'opportunities', id, 'private', 'contact'), {
    applicantName: input.applicantName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 20),
    email: input.email.trim().slice(0, 200),
    ownerId: uid,
    updatedAt: serverTimestamp(),
  });
  return { id, applicationId };
}

export async function fetchOpportunityContact(oppId: string): Promise<OpportunityContact | null> {
  try {
    const snap = await getDoc(doc(db, 'opportunities', oppId, 'private', 'contact'));
    return snap.exists() ? (snap.data() as OpportunityContact) : null;
  } catch {
    return null;
  }
}

export async function updateOpportunityStatus(
  id: string,
  status: OpportunityStatus,
  isVerified: boolean
): Promise<void> {
  await updateDoc(doc(db, 'opportunities', id), {
    status,
    isVerified,
    updatedAt: serverTimestamp(),
  });
}

// ---------- DIGITAL SERVICES & ORDERS ----------
export async function fetchDigitalServices(): Promise<DigitalService[]> {
  try {
    const snap = await getDocs(query(collection(db, 'digitalServices'), limit(50)));
    if (snap.empty) return DEFAULT_DIGITAL_SERVICES;
    return snap.docs
      .map((d) => ({ ...(d.data() as DigitalService), id: d.id }))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  } catch {
    return DEFAULT_DIGITAL_SERVICES;
  }
}

export async function saveDigitalService(service: DigitalService): Promise<void> {
  const id = service.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  await setDoc(doc(db, 'digitalServices', id), {
    id,
    title: service.title.trim().slice(0, 120),
    titleHi: service.titleHi.trim().slice(0, 120),
    description: service.description.trim().slice(0, 600),
    descriptionHi: service.descriptionHi.trim().slice(0, 600),
    price: Number.isFinite(service.price) && service.price >= 0 ? service.price : 0,
    priceLabel: service.priceLabel.trim().slice(0, 60),
    priceLabelHi: service.priceLabelHi.trim().slice(0, 60),
    category: service.category.trim().slice(0, 40) || 'digital',
    isActive: Boolean(service.isActive),
    sortOrder: Number.isFinite(service.sortOrder) ? service.sortOrder : 0,
    updatedAt: serverTimestamp(),
  });
}

export async function createServiceOrder(input: {
  serviceId: string;
  serviceTitle: string;
  quotedPrice: number;
  customerName: string;
  phone: string;
  businessName: string;
  requirements: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('ord');
  await setDoc(doc(db, 'serviceOrders', id), {
    id,
    ownerId: uid,
    serviceId: input.serviceId.slice(0, 128),
    serviceTitle: input.serviceTitle.trim().slice(0, 120),
    quotedPrice: Number.isFinite(input.quotedPrice) && input.quotedPrice >= 0 ? input.quotedPrice : 0,
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 20),
    businessName: input.businessName.trim().slice(0, 120),
    requirements: input.requirements.trim().slice(0, 1500),
    status: 'new',
    paymentStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMyServiceOrders(ownerId: string): Promise<ServiceOrder[]> {
  const q = query(collection(db, 'serviceOrders'), where('ownerId', '==', ownerId), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as ServiceOrder), id: d.id }));
}

export async function fetchAllServiceOrdersAdmin(): Promise<ServiceOrder[]> {
  const snap = await getDocs(query(collection(db, 'serviceOrders'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as ServiceOrder), id: d.id }));
}

export async function updateServiceOrderStatus(
  id: string,
  status: ServiceOrder['status'],
  paymentStatus: ServiceOrder['paymentStatus']
): Promise<void> {
  await updateDoc(doc(db, 'serviceOrders', id), {
    status,
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
}

// ---------- ENQUIRIES ----------
export async function createBusinessEnquiry(input: {
  businessId: string;
  businessName: string;
  businessOwnerId: string;
  customerName: string;
  customerPhone: string;
  message: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('enq');
  await setDoc(doc(db, 'enquiries', id), {
    id,
    businessId: input.businessId,
    businessName: input.businessName.trim().slice(0, 120),
    businessOwnerId: input.businessOwnerId,
    senderId: uid,
    customerName: input.customerName.trim().slice(0, 120),
    customerPhone: input.customerPhone.trim().slice(0, 20),
    message: input.message.trim().slice(0, 1200),
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function fetchMerchantEnquiries(businessOwnerId: string): Promise<BusinessEnquiry[]> {
  const q = query(
    collection(db, 'enquiries'),
    where('businessOwnerId', '==', businessOwnerId),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as BusinessEnquiry), id: d.id }));
}

export async function fetchMyEnquiries(senderId: string): Promise<BusinessEnquiry[]> {
  const q = query(
    collection(db, 'enquiries'),
    where('senderId', '==', senderId),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as BusinessEnquiry), id: d.id }));
}

export async function updateEnquiryStatus(
  id: string,
  status: BusinessEnquiry['status']
): Promise<void> {
  await updateDoc(doc(db, 'enquiries', id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

// ---------- MODERATION REPORTS ----------
export async function createListingReport(input: {
  targetType: ListingReport['targetType'];
  targetId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  const id = makeId('rep');
  await setDoc(doc(db, 'reports', id), {
    id,
    reporterId: uid,
    targetType: input.targetType,
    targetId: input.targetId.slice(0, 128),
    reason: input.reason.trim().slice(0, 120),
    details: input.details.trim().slice(0, 1000),
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function fetchAllReportsAdmin(): Promise<ListingReport[]> {
  const snap = await getDocs(query(collection(db, 'reports'), limit(150)));
  return snap.docs.map((d) => ({ ...(d.data() as ListingReport), id: d.id }));
}

export async function updateReportStatus(
  id: string,
  status: ListingReport['status']
): Promise<void> {
  await updateDoc(doc(db, 'reports', id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

// ---------- SAVED ITEMS (Customer Bookmarks) ----------
export async function fetchSavedItems(userId: string): Promise<SavedItem[]> {
  const snap = await getDocs(query(collection(db, 'users', userId, 'savedItems'), limit(100)));
  return snap.docs.map((d) => ({ ...(d.data() as SavedItem), id: d.id }));
}

export async function toggleSavedItem(
  userId: string,
  item: { itemType: 'business' | 'offer'; itemId: string; title: string; subtitle: string; image: string }
): Promise<boolean> {
  const id = `${item.itemType}-${item.itemId}`.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const ref = doc(db, 'users', userId, 'savedItems', id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await deleteDoc(ref);
    return false;
  }
  await setDoc(ref, {
    id,
    itemType: item.itemType,
    itemId: item.itemId.slice(0, 128),
    title: item.title.trim().slice(0, 140),
    subtitle: item.subtitle.trim().slice(0, 200),
    image: (() => {
      const trimmed = item.image.trim();
      if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) {
        return trimmed.length <= 200000 ? trimmed : '';
      }
      return trimmed.slice(0, 1000);
    })(),
    createdAt: serverTimestamp(),
  });
  return true;
}
