/**
 * Security Rules Specification Verification Suite for Smart QR Business Network.
 * Validates the Dirty Dozen adversarial payloads against firestore.rules expectations.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  payload: Record<string, unknown>;
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on businesses',
    collection: 'businesses/test-biz',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'test-biz', name: 'Fake Biz', auth: null },
  },
  {
    id: 2,
    name: 'Shadow field injection on businesses create',
    collection: 'businesses/test-biz',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'test-biz', name: 'Shop', ghostField: true },
  },
  {
    id: 3,
    name: 'ID poisoning (>128 chars or invalid chars)',
    collection: `businesses/${'a'.repeat(130)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'a'.repeat(130) },
  },
  {
    id: 4,
    name: 'Non-admin self-verification and VIP escalation',
    collection: 'businesses/self-vip',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'self-vip', isVerified: true, isActive: true, plan: 'vip' },
  },
  {
    id: 5,
    name: 'Owner UID spoofing on create',
    collection: 'businesses/spoof-owner',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'spoof-owner', ownerId: 'someone-else-uid' },
  },
  {
    id: 6,
    name: 'Cross-user update on another owner business',
    collection: 'businesses/hotel-landmark',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { phone: '9999999999' },
  },
  {
    id: 7,
    name: 'Owner tampering with locked plan/isVerified fields',
    collection: 'businesses/my-shop',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { isVerified: true, plan: 'vip' },
  },
  {
    id: 8,
    name: 'Mutation of immutable permanent QR id or createdAt',
    collection: 'businesses/my-shop',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'new-id', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 9,
    name: 'Client-spoofed updatedAt timestamp',
    collection: 'businesses/my-shop',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { updatedAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Unverified email spoofing admin email',
    collection: 'businesses/admin-hack',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'scanbhilai@gmail.com', email_verified: false },
  },
  {
    id: 11,
    name: 'PII blanket read on other user profile',
    collection: 'users/other-user-uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'attacker-uid' },
  },
  {
    id: 12,
    name: 'Resource exhaustion oversized description string',
    collection: 'businesses/big-payload',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { description: 'x'.repeat(2500) },
  },
];
