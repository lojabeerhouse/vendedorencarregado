import {
  useEffect, useState, type ReactNode, createContext,
} from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword,
  signOut, GoogleAuthProvider, signInWithRedirect, getRedirectResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { AppUser } from '../types';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function fetchAppUser(firebaseUser: FirebaseUser): Promise<AppUser | null> {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);

  if (!snap.exists() || snap.data().role !== 'encarregado') {
    return null;
  }
  const data = snap.data();

  return {
    uid:       firebaseUser.uid,
    displayName:      data.name ?? firebaseUser.displayName ?? firebaseUser.email ?? 'Usuário',
    email:     data.email ?? firebaseUser.email ?? '',
    role:      'encarregado',
  };
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [appUser,     setAppUser]     = useState<AppUser | null>(null);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      if (err?.code !== 'auth/no-auth-event') {
        console.warn('getRedirectResult error:', err?.code);
      }
    });

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setCurrentUser(firebaseUser);
      if (firebaseUser) {
        try {
          const au = await fetchAppUser(firebaseUser);
          setAppUser(au);
        } catch (error) {
          console.error("Error fetching app user:", error);
          setAppUser(null);
        }
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithRedirect(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ currentUser, appUser, loading, login, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
