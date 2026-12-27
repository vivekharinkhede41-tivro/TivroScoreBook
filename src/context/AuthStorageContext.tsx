import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { User } from 'firebase/auth';
import { StorageMode } from '../types/cricket';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../services/google/googleAuth';
import {
  getSavedStorageMode,
  setSavedStorageMode,
} from '../services/storage/localStorageRepository';

interface AuthStorageContextValue {
  storageMode: StorageMode;
  setStorageMode: (mode: StorageMode) => void;
  user: User | null;
  token: string | null;
  isCheckingAuth: boolean;
  needsAuth: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  signInWithGoogle: (switchToDrive?: boolean) => Promise<string | null>;
  signOutGoogle: () => Promise<void>;
  handleAuthExpired: (message?: string) => void;
  clearAuthNotice: () => void;
}

const AuthStorageContext = createContext<AuthStorageContextValue | null>(null);

export function AuthStorageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [storageMode, setStorageModeState] = useState<StorageMode>(() =>
    getSavedStorageMode()
  );
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      (existingUser) => {
        setUser(existingUser);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const setStorageMode = useCallback((mode: StorageMode) => {
    setSavedStorageMode(mode);
    setStorageModeState(mode);
    setAuthNotice(null);
  }, []);

  const signInWithGoogle = useCallback(
    async (switchToDrive = true): Promise<string | null> => {
      setIsSigningIn(true);
      setAuthNotice(null);
      try {
        const result = await googleSignIn();
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
        if (switchToDrive) {
          setSavedStorageMode('drive');
          setStorageModeState('drive');
        }
        return result.accessToken;
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
        setAuthNotice(msg);
        return null;
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const signOutGoogle = useCallback(async () => {
    await logout();
    setToken(null);
    setUser(null);
    setNeedsAuth(true);
    setAuthNotice(null);
  }, []);

  const handleAuthExpired = useCallback((message?: string) => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(
      message ||
        'Your Google Drive connection expired. Please sign in again to continue syncing.'
    );
  }, []);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const value = useMemo<AuthStorageContextValue>(
    () => ({
      storageMode,
      setStorageMode,
      user,
      token,
      isCheckingAuth,
      needsAuth,
      isSigningIn,
      authNotice,
      signInWithGoogle,
      signOutGoogle,
      handleAuthExpired,
      clearAuthNotice,
    }),
    [
      storageMode,
      setStorageMode,
      user,
      token,
      isCheckingAuth,
      needsAuth,
      isSigningIn,
      authNotice,
      signInWithGoogle,
      signOutGoogle,
      handleAuthExpired,
      clearAuthNotice,
    ]
  );

  return (
    <AuthStorageContext.Provider value={value}>
      {children}
    </AuthStorageContext.Provider>
  );
}

export function useAuthStorage(): AuthStorageContextValue {
  const ctx = useContext(AuthStorageContext);
  if (!ctx) {
    throw new Error('useAuthStorage must be used inside AuthStorageProvider');
  }
  return ctx;
}
