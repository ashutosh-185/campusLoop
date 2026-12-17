import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { syncSignedInUserProfile } from '../services/api';
import type { UserProfile } from '../types/index';

interface CampusOnboardingDefaults {
  full_name?: string;
  college_name?: string;
  department?: string;
  study_year?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  authReady: boolean;
  loading: boolean;
  refreshUser: () => Promise<void>;
  signInWithGoogle: (campusDefaults?: CampusOnboardingDefaults) => Promise<UserProfile>;
  logout: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      setUser(null);
      setLoading(false);
      setAuthReady(true);
      return;
    }
    try {
      const profile = await syncSignedInUserProfile(fbUser);
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await syncSignedInUserProfile(fbUser);
        setUser(profile);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (campusDefaults?: CampusOnboardingDefaults) => {
    const credential = await signInWithPopup(auth, googleProvider);
    const profile = await syncSignedInUserProfile(credential.user, campusDefaults);
    setUser(profile);
    setAuthReady(true);
    setLoading(false);
    return profile;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        loading,
        refreshUser,
        signInWithGoogle,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
