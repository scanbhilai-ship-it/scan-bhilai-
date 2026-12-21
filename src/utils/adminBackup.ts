import { collection, doc, getDoc, getDocs, Timestamp } from 'firebase/firestore';
import { auth, db, isAdminEmail } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';

export const BACKUP_LISTABLE_ROOT_COLLECTIONS = [
  'businesses',
  'businessStats',
  'offers',
  'serviceRequests',
  'jobs',
  'properties',
  'opportunities',
  'digitalServices',
  'serviceOrders',
  'enquiries',
  'reports',
  'siteAnalytics',
  'users',
  'admins',
] as const;

export const BACKUP_KNOWN_ROOT_DOCS = ['networkSettings/master'] as const;

export const BACKUP_KNOWN_ROOT_COLLECTIONS = [
  ...BACKUP_LISTABLE_ROOT_COLLECTIONS,
  'networkSettings (doc: master only)',
] as const;

export const BACKUP_KNOWN_SUBCOLLECTIONS = [
  'serviceRequests/{id}/private/contact (known doc only)',
  'serviceRequests/{id}/quotes',
  'opportunities/{id}/private/contact (known doc only)',
  'users/{uid}/savedItems',
] as const;

export const BACKUP_LIMITATIONS = [
  'Browser SDK cannot dynamically discover unknown collections or unknown subcollections (no listCollections API).',
  'Paths with "allow list: if false" (networkSettings, serviceRequests/*/private, opportunities/*/private) only check known doc IDs ("master" / "contact"). Any other doc IDs are inaccessible from the browser.',
  'Orphaned subcollections whose parent documents were deleted cannot be discovered.',
  'Does not export Firebase Authentication accounts or Firestore Security Rules (save rules separately in Firebase Console → Rules).',
  'This is a Known Data Backup of explicitly configured paths only, NOT a guaranteed complete database export.',
] as const;

export interface BackupCollectionStatus {
  readMethod: 'getDocs' | 'getDoc';
  count: number;
  status: 'ok' | 'missing' | 'error';
  error?: string;
}

export interface BackupSubcollectionStatus {
  readMethod: 'getDocs' | 'getDoc';
  checkedParents: number;
  count: number;
  missing: number;
  errors: number;
}

export interface BackupManifest {
  backupType: 'KNOWN_DATA_BACKUP';
  warning: string;
  exportedAt: string;
  projectId: string;
  firestoreDatabaseId: string;
  actorEmail: string;
  actorUid: string;
  jsonVerified: boolean;
  totalDocuments: number;
  hasErrors: boolean;
  skippedCount: number;
  collections: Record<string, BackupCollectionStatus>;
  subcollections: Record<string, BackupSubcollectionStatus>;
  skipped: Array<{ path: string; reason: string }>;
  errors: Array<{ path: string; message: string; code?: string }>;
  limitations: string[];
}

export interface BackupPayload {
  manifest: BackupManifest;
  data: Record<string, unknown>;
}

export interface BackupResult {
  fileName: string;
  fileSizeBytes: number;
  jsonVerified: boolean;
  manifest: BackupManifest;
}

function serializeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;

  if (value instanceof Timestamp) {
    return {
      __type: 'firestore_timestamp',
      iso: value.toDate().toISOString(),
      seconds: value.seconds,
      nanoseconds: value.nanoseconds,
    };
  }

  if (value instanceof Date) {
    return {
      __type: 'date',
      iso: value.toISOString(),
    };
  }

  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;

    // Handle Timestamp-like plain objects with seconds/nanoseconds
    if (
      typeof obj.seconds === 'number' &&
      typeof obj.nanoseconds === 'number' &&
      typeof obj.toDate === 'function'
    ) {
      try {
        const iso = (obj.toDate as () => Date)().toISOString();
        return {
          __type: 'firestore_timestamp',
          iso,
          seconds: obj.seconds,
          nanoseconds: obj.nanoseconds,
        };
      } catch {
        return {
          __type: 'firestore_timestamp',
          iso: null,
          seconds: obj.seconds,
          nanoseconds: obj.nanoseconds,
        };
      }
    }

    // Handle GeoPoint-like objects
    if (
      typeof obj.latitude === 'number' &&
      typeof obj.longitude === 'number' &&
      Object.keys(obj).length <= 3
    ) {
      return {
        __type: 'firestore_geopoint',
        latitude: obj.latitude,
        longitude: obj.longitude,
      };
    }

    // Handle DocumentReference-like objects
    if (typeof obj.path === 'string' && 'firestore' in obj) {
      return {
        __type: 'firestore_reference',
        path: obj.path,
      };
    }

    // Handle Bytes-like objects
    if (typeof obj.toBase64 === 'function') {
      try {
        return {
          __type: 'firestore_bytes',
          base64: (obj.toBase64 as () => string)(),
        };
      } catch {
        return { __type: 'firestore_bytes', base64: null };
      }
    }

    const serialized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      serialized[k] = serializeValue(v);
    }
    return serialized;
  }

  return value;
}

function formatError(err: unknown): { message: string; code?: string } {
  const code = (err as { code?: string })?.code;
  const message = err instanceof Error ? err.message : String(err);
  return code ? { message, code } : { message };
}

async function verifyAuthenticatedAdmin(): Promise<{ uid: string; email: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Admin sign-in is required before downloading a backup.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('A verified Google Admin email is required.');
  }
  if (isAdminEmail(currentUser)) {
    return {
      uid: currentUser.uid,
      email: currentUser.email || 'scanbhilai@gmail.com',
    };
  }
  const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
  if (!adminDoc.exists()) {
    throw new Error('Only authorized Admin accounts can download backups.');
  }
  return {
    uid: currentUser.uid,
    email: currentUser.email || currentUser.uid,
  };
}

export async function downloadKnownFirestoreBackup(): Promise<BackupResult> {
  const adminActor = await verifyAuthenticatedAdmin();

  const errors: Array<{ path: string; message: string; code?: string }> = [];
  const skipped: Array<{ path: string; reason: string }> = [
    {
      path: 'networkSettings/*',
      reason: 'Rules set "allow list: if false"; only doc "master" can be checked from browser.',
    },
    {
      path: 'serviceRequests/*/private/*',
      reason: 'Rules set "allow list: if false"; only doc "contact" can be checked per parent.',
    },
    {
      path: 'opportunities/*/private/*',
      reason: 'Rules set "allow list: if false"; only doc "contact" can be checked per parent.',
    },
  ];
  const collectionsStatus: Record<string, BackupCollectionStatus> = {};
  const subcollectionsStatus: Record<string, BackupSubcollectionStatus> = {
    'serviceRequests/{id}/private/contact': {
      readMethod: 'getDoc',
      checkedParents: 0,
      count: 0,
      missing: 0,
      errors: 0,
    },
    'serviceRequests/{id}/quotes': {
      readMethod: 'getDocs',
      checkedParents: 0,
      count: 0,
      missing: 0,
      errors: 0,
    },
    'opportunities/{id}/private/contact': {
      readMethod: 'getDoc',
      checkedParents: 0,
      count: 0,
      missing: 0,
      errors: 0,
    },
    'users/{uid}/savedItems': {
      readMethod: 'getDocs',
      checkedParents: 0,
      count: 0,
      missing: 0,
      errors: 0,
    },
  };

  const data: Record<string, unknown> = {};
  let totalDocuments = 0;

  // 1. Export all listable known root collections (read-only getDocs)
  const exportedIds: Record<string, string[]> = {};
  for (const colName of BACKUP_LISTABLE_ROOT_COLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, colName));
      const docsMap: Record<string, unknown> = {};
      const ids: string[] = [];
      snap.docs.forEach((d) => {
        ids.push(d.id);
        docsMap[d.id] = { data: serializeValue(d.data()) };
      });
      data[colName] = docsMap;
      exportedIds[colName] = ids;
      totalDocuments += ids.length;
      collectionsStatus[colName] = {
        readMethod: 'getDocs',
        count: ids.length,
        status: 'ok',
      };
    } catch (err) {
      const formatted = formatError(err);
      data[colName] = {};
      exportedIds[colName] = [];
      errors.push({ path: colName, ...formatted });
      collectionsStatus[colName] = {
        readMethod: 'getDocs',
        count: 0,
        status: 'error',
        error: formatted.message,
      };
    }
  }

  // 2. Export known non-listable root document: networkSettings/master (read-only getDoc)
  try {
    const masterSnap = await getDoc(doc(db, 'networkSettings', 'master'));
    if (masterSnap.exists()) {
      data.networkSettings = {
        master: { data: serializeValue(masterSnap.data()) },
      };
      totalDocuments += 1;
      collectionsStatus['networkSettings/master'] = {
        readMethod: 'getDoc',
        count: 1,
        status: 'ok',
      };
    } else {
      data.networkSettings = {};
      skipped.push({
        path: 'networkSettings/master',
        reason: 'Document does not exist in Firestore.',
      });
      collectionsStatus['networkSettings/master'] = {
        readMethod: 'getDoc',
        count: 0,
        status: 'missing',
      };
    }
  } catch (err) {
    const formatted = formatError(err);
    data.networkSettings = {};
    errors.push({ path: 'networkSettings/master', ...formatted });
    collectionsStatus['networkSettings/master'] = {
      readMethod: 'getDoc',
      count: 0,
      status: 'error',
      error: formatted.message,
    };
  }

  // 3. Export nested subcollections for serviceRequests
  const serviceRequestMap = (data.serviceRequests || {}) as Record<
    string,
    { data: unknown; subcollections?: Record<string, unknown> }
  >;
  for (const requestId of exportedIds.serviceRequests || []) {
    const sub: Record<string, unknown> = {};

    // private/contact
    const privStatus = subcollectionsStatus['serviceRequests/{id}/private/contact'];
    privStatus.checkedParents += 1;
    const privPath = `serviceRequests/${requestId}/private/contact`;
    try {
      const contactSnap = await getDoc(
        doc(db, 'serviceRequests', requestId, 'private', 'contact')
      );
      if (contactSnap.exists()) {
        sub.private = { contact: { data: serializeValue(contactSnap.data()) } };
        privStatus.count += 1;
        totalDocuments += 1;
      } else {
        privStatus.missing += 1;
        skipped.push({ path: privPath, reason: 'Document does not exist.' });
      }
    } catch (err) {
      privStatus.errors += 1;
      errors.push({ path: privPath, ...formatError(err) });
    }

    // quotes
    const quoteStatus = subcollectionsStatus['serviceRequests/{id}/quotes'];
    quoteStatus.checkedParents += 1;
    const quotesPath = `serviceRequests/${requestId}/quotes`;
    try {
      const quotesSnap = await getDocs(
        collection(db, 'serviceRequests', requestId, 'quotes')
      );
      const quotesMap: Record<string, unknown> = {};
      quotesSnap.docs.forEach((d) => {
        quotesMap[d.id] = { data: serializeValue(d.data()) };
      });
      sub.quotes = quotesMap;
      quoteStatus.count += quotesSnap.docs.length;
      totalDocuments += quotesSnap.docs.length;
    } catch (err) {
      quoteStatus.errors += 1;
      errors.push({ path: quotesPath, ...formatError(err) });
    }

    if (serviceRequestMap[requestId]) {
      serviceRequestMap[requestId].subcollections = sub;
    }
  }

  // 4. Export nested private/contact for opportunities
  const oppMap = (data.opportunities || {}) as Record<
    string,
    { data: unknown; subcollections?: Record<string, unknown> }
  >;
  for (const oppId of exportedIds.opportunities || []) {
    const privStatus = subcollectionsStatus['opportunities/{id}/private/contact'];
    privStatus.checkedParents += 1;
    const privPath = `opportunities/${oppId}/private/contact`;
    try {
      const contactSnap = await getDoc(
        doc(db, 'opportunities', oppId, 'private', 'contact')
      );
      if (contactSnap.exists()) {
        if (oppMap[oppId]) {
          oppMap[oppId].subcollections = {
            private: { contact: { data: serializeValue(contactSnap.data()) } },
          };
        }
        privStatus.count += 1;
        totalDocuments += 1;
      } else {
        privStatus.missing += 1;
        skipped.push({ path: privPath, reason: 'Document does not exist.' });
      }
    } catch (err) {
      privStatus.errors += 1;
      errors.push({ path: privPath, ...formatError(err) });
    }
  }

  // 5. Export nested savedItems for users
  const userMap = (data.users || {}) as Record<
    string,
    { data: unknown; subcollections?: Record<string, unknown> }
  >;
  for (const uid of exportedIds.users || []) {
    const savedStatus = subcollectionsStatus['users/{uid}/savedItems'];
    savedStatus.checkedParents += 1;
    const savedPath = `users/${uid}/savedItems`;
    try {
      const savedSnap = await getDocs(collection(db, 'users', uid, 'savedItems'));
      const savedMap: Record<string, unknown> = {};
      savedSnap.docs.forEach((d) => {
        savedMap[d.id] = { data: serializeValue(d.data()) };
      });
      if (userMap[uid]) {
        userMap[uid].subcollections = { savedItems: savedMap };
      }
      savedStatus.count += savedSnap.docs.length;
      totalDocuments += savedSnap.docs.length;
    } catch (err) {
      savedStatus.errors += 1;
      errors.push({ path: savedPath, ...formatError(err) });
    }
  }

  const now = new Date();
  const manifest: BackupManifest = {
    backupType: 'KNOWN_DATA_BACKUP',
    warning:
      'This is a Known Data Backup of explicitly configured paths only, NOT a guaranteed complete database export.',
    exportedAt: now.toISOString(),
    projectId: firebaseConfig.projectId,
    firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
    actorEmail: adminActor.email,
    actorUid: adminActor.uid,
    jsonVerified: true,
    totalDocuments,
    hasErrors: errors.length > 0,
    skippedCount: skipped.length,
    collections: collectionsStatus,
    subcollections: subcollectionsStatus,
    skipped,
    errors,
    limitations: [...BACKUP_LIMITATIONS],
  };

  const payload: BackupPayload = { manifest, data };
  const jsonText = JSON.stringify(payload, null, 2);

  // Verify the exported JSON can be parsed cleanly before triggering download
  const parsedCheck = JSON.parse(jsonText) as BackupPayload;
  if (
    !parsedCheck ||
    !parsedCheck.manifest ||
    parsedCheck.manifest.totalDocuments !== totalDocuments ||
    typeof parsedCheck.data !== 'object'
  ) {
    throw new Error('Generated backup JSON failed integrity verification.');
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const fileName = `scanbhilai-known-backup-${now.getFullYear()}-${pad(
    now.getMonth() + 1
  )}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;

  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    fileName,
    fileSizeBytes: blob.size,
    jsonVerified: true,
    manifest,
  };
}
