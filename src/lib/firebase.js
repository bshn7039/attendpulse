import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  linkWithPopup,
  linkWithCredential,
  unlink,
  updatePassword,
  updateProfile,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

function sanitizeEnv(value) {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const firebaseConfig = {
  apiKey: sanitizeEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: sanitizeEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: sanitizeEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: sanitizeEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: sanitizeEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: sanitizeEnv(import.meta.env.VITE_FIREBASE_APP_ID),
};

export let isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
        ignoreUndefinedProperties: true,
      });
    } catch {
      db = getFirestore(app);
    }
  } catch (err) {
    console.error('Firebase initialization failed:', err);
    app = null;
    auth = null;
    db = null;
    googleProvider = null;
    isFirebaseConfigured = false;
  }
}

const RECOVERY_EMAIL_KEY = 'attendpulse_recovery_email';

export function formatAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Try resetting your password or signing in with Google.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or using Forgot Password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Popup blocked by browser. Redirecting to Google sign-in...';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already registered with another sign-in method. Sign in with that method first, then link both accounts in Security.';
    case 'auth/credential-already-in-use':
      return 'This Google account is already linked to another user.';
    case 'auth/provider-already-linked':
      return 'This sign-in method is already connected to your account.';
    case 'auth/requires-recent-login':
      return 'For security, please re-verify your login before changing security settings.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a minute and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

function assertConfigured() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured yet. Add your VITE_FIREBASE_* keys or use Local Mode.');
  }
}

export async function signInWithGoogle() {
  assertConfigured();
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function checkGoogleRedirectResult() {
  if (!isFirebaseConfigured || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    return result?.user || null;
  } catch (err) {
    throw err;
  }
}

export async function signUpWithEmail(email, password, displayName) {
  assertConfigured();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-fatal if verification email rate-limited
  }
  return cred.user;
}

export async function signInWithEmail(email, password) {
  assertConfigured();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function sendPasswordReset(email) {
  assertConfigured();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail() {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  await sendEmailVerification(auth.currentUser);
}

export async function sendMagicRecoveryLink(email) {
  assertConfigured();
  const cleanEmail = email.trim();
  const actionCodeSettings = {
    url: `${window.location.origin}/?recovery=1`,
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
  window.localStorage.setItem(RECOVERY_EMAIL_KEY, cleanEmail);
}

export function isMagicRecoveryUrl() {
  if (!isFirebaseConfigured || !auth) return false;
  return isSignInWithEmailLink(auth, window.location.href);
}

export async function completeMagicRecoverySignIn(fallbackEmail) {
  assertConfigured();
  let email = window.localStorage.getItem(RECOVERY_EMAIL_KEY) || fallbackEmail;
  if (!email) return { needsEmail: true };
  const result = await signInWithEmailLink(auth, email.trim(), window.location.href);
  window.localStorage.removeItem(RECOVERY_EMAIL_KEY);
  window.history.replaceState({}, document.title, window.location.pathname);
  return { user: result.user };
}

export async function linkGoogleProvider() {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  const result = await linkWithPopup(auth.currentUser, googleProvider);
  return result.user;
}

export async function linkEmailPasswordProvider(email, password) {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  const credential = EmailAuthProvider.credential(email.trim(), password);
  const result = await linkWithCredential(auth.currentUser, credential);
  return result.user;
}

export async function unlinkProvider(providerId) {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  if (auth.currentUser.providerData.length <= 1) {
    throw new Error('Keep at least one sign-in method linked so you never lose access.');
  }
  const user = await unlink(auth.currentUser, providerId);
  return user;
}

export async function changeUserPassword(newPassword, currentPassword) {
  assertConfigured();
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in.');
  if (currentPassword && user.email) {
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
  }
  await updatePassword(user, newPassword);
}

export async function reauthWithGoogle() {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  await reauthenticateWithPopup(auth.currentUser, googleProvider);
}

export async function updateUserProfileName(displayName) {
  assertConfigured();
  if (!auth.currentUser) throw new Error('Not signed in.');
  await updateProfile(auth.currentUser, { displayName: displayName.trim() });
  return auth.currentUser;
}

export async function signOutUser() {
  if (!isFirebaseConfigured || !auth) return;
  await signOut(auth);
}

export function subscribeToAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }

  let resolved = false;
  const fallbackTimer = setTimeout(() => {
    if (!resolved) {
      resolved = true;
      callback(auth.currentUser || null);
    }
  }, 2500);

  const unsubscribe = onAuthStateChanged(
    auth,
    (user) => {
      resolved = true;
      clearTimeout(fallbackTimer);
      callback(user);
    },
    (err) => {
      console.error('Auth state listener error:', err);
      resolved = true;
      clearTimeout(fallbackTimer);
      callback(auth.currentUser || null);
    }
  );

  return () => {
    clearTimeout(fallbackTimer);
    unsubscribe();
  };
}

export async function loadCloudUserData(uid) {
  if (!isFirebaseConfigured || !db || !uid) return null;
  const ref = doc(db, 'users', uid, 'app', 'state');
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Cloud fetch timed out')), 4500)
  );
  const snap = await Promise.race([getDoc(ref), timeoutPromise]);
  return snap.exists() ? snap.data() : null;
}

export async function saveCloudUserData(uid, payload) {
  if (!isFirebaseConfigured || !db || !uid) return;
  const ref = doc(db, 'users', uid, 'app', 'state');
  const cleanPayload = JSON.parse(JSON.stringify(payload));
  await setDoc(
    ref,
    {
      ...cleanPayload,
      updatedAtMs: Date.now(),
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: false }
  );
}

export async function logCloudAttendanceEvent(uid, event) {
  if (!isFirebaseConfigured || !db || !uid || !event?.id) return;
  const ref = doc(db, 'users', uid, 'events', event.id);
  const cleanEvent = JSON.parse(JSON.stringify(event));
  await setDoc(ref, {
    ...cleanEvent,
    serverTimestamp: serverTimestamp(),
  });
}

export { auth, db };
