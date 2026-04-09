import {
  createContext, useContext, useEffect, useState, type ReactNode,
} from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword,
  signOut, GoogleAuthProvider, signInWithPopup, getRedirectResult,
  createUserWithEmailAndPassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { AppUser } from '../types';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function toFirebaseEmail(emailOrUsername: string): string {
  // Se já é email, usa direto; senão tenta como username@dominio
  if (emailOrUsername.includes('@')) return emailOrUsername;
  return emailOrUsername;
}

async function fetchAppUser(firebaseUser: FirebaseUser): Promise<AppUser> {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid:       firebaseUser.uid,
      name:      data.name ?? firebaseUser.displayName ?? firebaseUser.email ?? 'Usuário',
      email:     data.email ?? firebaseUser.email ?? '',
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
    };
  }

  // Novo usuário (p. ex. autenticado pelo Google) — cria o doc
  const newUser: AppUser = {
    uid:       firebaseUser.uid,
    name:      firebaseUser.displayName ?? firebaseUser.email ?? 'Usuário',
    email:     firebaseUser.email ?? '',
    createdAt: new Date(),
  };
  await setDoc(ref, newUser);
  return newUser;
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [appUser,     setAppUser]     = useState<AppUser | null>(null);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    // Limpa qualquer estado de redirect pendente de tentativas anteriores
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
        } catch {
          setAppUser(null);
        }
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  // Login com email/senha — NÃO cria usuário automaticamente
  const login = async (emailOrUsername: string, password: string) => {
    const email = toFirebaseEmail(emailOrUsername);
    await signInWithEmailAndPassword(auth, email, password);
  };

  // Cadastro com email/senha
  const signUp = async (name: string, email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Cria o doc do usuário no Firestore
    const newUser: AppUser = {
      uid:       firebaseUser.uid,
      name:      name,
      email:     firebaseUser.email ?? '',
      createdAt: new Date(),
    };
    await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
  };


  // Login com Google
  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ currentUser, appUser, loading, login, signUp, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
