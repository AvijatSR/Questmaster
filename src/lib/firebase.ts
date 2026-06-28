import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged, 
  User, 
  Auth 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  Firestore 
} from 'firebase/firestore';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export async function initFirebase(): Promise<{ auth: Auth; db: Firestore } | null> {
  if (app && auth && db) {
    return { auth, db };
  }

  try {
    const res = await fetch('/api/firebase-config');
    if (!res.ok) {
      throw new Error('Failed to load Firebase configuration from server.');
    }
    const config = await res.json();
    
    // Check if configuration is just placeholder or valid
    if (!config.projectId || config.projectId === 'placeholder-project-id') {
      console.warn('Firebase configuration is a placeholder. Persistent database features will run in offline mode.');
      return null;
    }

    if (!getApps().length) {
      app = initializeApp(config);
    } else {
      app = getApp();
    }

    auth = getAuth(app);
    db = getFirestore(app);

    return { auth, db };
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    return null;
  }
}

export const provider = new GoogleAuthProvider();

export async function loginWithGoogle(): Promise<User | null> {
  const providers = await initFirebase();
  if (!providers) return null;
  
  try {
    const result = await signInWithPopup(providers.auth, provider);
    return result.user;
  } catch (error) {
    console.error('Google sign-in failed:', error);
    throw error;
  }
}

export async function logoutUser(): Promise<void> {
  const providers = await initFirebase();
  if (!providers) return;
  await signOut(providers.auth);
}

export async function saveUserData(uid: string, data: any): Promise<void> {
  const providers = await initFirebase();
  if (!providers) return;
  try {
    const userDocRef = doc(providers.db, 'users', uid);
    await setDoc(userDocRef, {
      ...data,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.error('Failed to save user data to Firestore:', err);
  }
}

export async function loadUserData(uid: string): Promise<any | null> {
  const providers = await initFirebase();
  if (!providers) return null;
  try {
    const userDocRef = doc(providers.db, 'users', uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      return userDocSnap.data();
    }
  } catch (err) {
    console.error('Failed to load user data from Firestore:', err);
  }
  return null;
}
