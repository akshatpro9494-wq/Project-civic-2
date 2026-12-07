import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query as fsQuery,
  serverTimestamp,
  setDoc,
  updateDoc,
  type CollectionReference,
} from 'firebase/firestore';
import {
  auth,
  db,
  firebaseProjectInfo,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '@/lib/firebase';

const BOOTSTRAP_ADMIN_EMAIL = 'akshatpro9494@gmail.com';

export interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isGuest: boolean;
  isAdmin: boolean;
  isConfigured: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  deleteAccountAndData: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'current domain';

  if (code === 'auth/unauthorized-domain') {
    return `Domain "${hostname}" is not authorized for Firebase Google Sign-In. Add "${hostname}" to Firebase Console -> Authentication -> Settings -> Authorized domains (project: ${firebaseProjectInfo.projectId}).`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing sign-in.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the sign-in popup. Please allow popups for this site and retry.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In provider is not enabled in Firebase Authentication for this project.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during authentication. Check your internet connection and retry.';
  }
  return err instanceof Error ? err.message : 'Authentication failed.';
}

async function syncUserProfileDocument(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const existing = await getDoc(userRef);
    const displayName = (user.displayName || user.email || 'Citizen').slice(0, 120);
    const email = user.email ? user.email.slice(0, 200) : undefined;

    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = existing.data();
      if (data.displayName !== displayName || data.email !== email) {
        await updateDoc(userRef, {
          displayName,
          ...(email ? { email } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function checkAdminStatus(user: User): Promise<boolean> {
  if (user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(import.meta.env.MODE === 'test');
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (import.meta.env.MODE === 'test' || !firebaseProjectInfo.configured) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await syncUserProfileDocument(nextUser);
        } catch {
          // Error logged by handleFirestoreError; keep auth session usable
        }
        const admin = await checkAdminStatus(nextUser);
        setIsAdmin(admin);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!firebaseProjectInfo.configured) {
      setAuthError('Firebase is not configured for this project.');
      return null;
    }
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return credential.user;
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      setAuthError(message);
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await firebaseSignOut(auth);
      setIsAdmin(false);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  }, []);

  const deleteAccountAndData = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    setAuthError(null);
    const uid = current.uid;

    // 1. Delete user's private reports
    const reportsPath = `users/${uid}/reports`;
    try {
      const reportSnaps = await getDocs(queryLimit(collection(db, reportsPath)));
      for (const snap of reportSnaps.docs) {
        await deleteDoc(snap.ref);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, reportsPath);
    }

    // 2. Delete user's saved conversations
    const convsPath = `users/${uid}/conversations`;
    try {
      const convSnaps = await getDocs(queryLimit(collection(db, convsPath)));
      for (const snap of convSnaps.docs) {
        await deleteDoc(snap.ref);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, convsPath);
    }

    // 3. Delete user profile doc
    const userPath = `users/${uid}`;
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, userPath);
    }

    // 4. Delete Firebase Auth user (re-auth if required)
    try {
      await deleteUser(current);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/requires-recent-login') {
        await reauthenticateWithPopup(current, googleProvider);
        await deleteUser(current);
      } else {
        throw err;
      }
    }
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isGuest: !user,
      isAdmin,
      isConfigured: firebaseProjectInfo.configured,
      authError,
      clearAuthError: () => setAuthError(null),
      signInWithGoogle,
      signOut,
      deleteAccountAndData,
      getIdToken,
    }),
    [
      user,
      authReady,
      isAdmin,
      authError,
      signInWithGoogle,
      signOut,
      deleteAccountAndData,
      getIdToken,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function queryLimit(colRef: CollectionReference) {
  return fsQuery(colRef, limit(100));
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
