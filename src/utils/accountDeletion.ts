import { deleteUser, reauthenticateWithPopup } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider } from '../firebase';
import { clearLocalBlockedEntries } from './moderationStorage';
import { clearActiveAccountRole } from './customerStorage';

async function deleteDocsByQuery(
  collectionName: string,
  field: string,
  value: string,
  alsoDeletePrivateContact = false
): Promise<void> {
  try {
    const snap = await getDocs(query(collection(db, collectionName), where(field, '==', value)));
    for (const d of snap.docs) {
      if (alsoDeletePrivateContact) {
        try {
          await deleteDoc(doc(db, collectionName, d.id, 'private', 'contact'));
        } catch {
          // Ignore missing private contact doc
        }
      }
      try {
        await deleteDoc(d.ref);
      } catch {
        // Continue deleting remaining owned records
      }
    }
  } catch {
    // Continue gracefully
  }
}

async function deleteSubcollectionDocs(pathSegments: [string, string, string]): Promise<void> {
  try {
    const snap = await getDocs(collection(db, pathSegments[0], pathSegments[1], pathSegments[2]));
    for (const d of snap.docs) {
      try {
        await deleteDoc(d.ref);
      } catch {
        // Continue deleting remaining docs
      }
    }
  } catch {
    // Continue gracefully
  }
}

function clearUserLocalStorage(uid: string): void {
  clearActiveAccountRole();
  clearLocalBlockedEntries();
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`sb_account_role_uid_${uid}`);
    window.localStorage.removeItem('sb_saved_shops_local');
    window.localStorage.removeItem('sb_my_quiz_history');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Permanently deletes the signed-in user's eligible Firestore records,
 * local saved/blocked preferences, and Firebase Authentication account.
 * Blocks accidental deletion of the locked Admin account.
 */
export async function deleteCurrentUserAccount(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first to delete your account.');
  }
  if (currentUser.email?.toLowerCase() === ADMIN_EMAIL) {
    throw new Error('Admin account cannot be deleted from this panel for platform safety.');
  }

  const uid = currentUser.uid;

  // 1. Delete user-owned Firestore data
  await deleteSubcollectionDocs(['users', uid, 'savedItems']);
  await deleteSubcollectionDocs(['users', uid, 'blockedItems']);
  await deleteDocsByQuery('enquiries', 'senderId', uid);
  await deleteDocsByQuery('serviceRequests', 'ownerId', uid, true);
  await deleteDocsByQuery('offers', 'ownerId', uid);
  await deleteDocsByQuery('jobs', 'ownerId', uid);
  await deleteDocsByQuery('properties', 'ownerId', uid);
  await deleteDocsByQuery('businesses', 'ownerId', uid);

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch {
    // Profile document may not exist
  }

  // 2. Delete Firebase Auth user (handle recent-login requirement seamlessly)
  try {
    await deleteUser(currentUser);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(currentUser, googleProvider);
      await deleteUser(currentUser);
    } else {
      throw err;
    }
  }

  // 3. Clear local browser data
  clearUserLocalStorage(uid);
}
