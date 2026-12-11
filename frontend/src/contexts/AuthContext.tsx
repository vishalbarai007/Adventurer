import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  exchangeOAuthCode,
  fetchCurrentUser,
  logoutUser as apiLogout,
} from '@/services/authService';

export type AuthState = 'checking' | 'unauthenticated' | 'authenticated';

export interface User {
  id: string;
  uid?: string;
  email: string;
  role?: string;
  name?: string;
  bio?: string;
  profile_picture?: string | null;
  profileCompleted?: boolean;
  onboardingCompleted?: boolean;
  onboardingDismissed?: boolean;
  onboardingProgress?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activity?: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  travelerProfile?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  organizationProfile?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  guideProfile?: any;
  socialLinks?: {
    instagramUsername?: string | null;
    instagramProfileUrl?: string | null;
    isInstagramLinked?: boolean;
  };
  gender?: string | null;
  dateOfBirth?: string | null;
  residentialAddress?: string | null;
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
}

interface AuthContextType {
  authState: AuthState;
  user: User | null;
  checkAuth: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [user, setUser] = useState<User | null>(null);

  const checkAuth = useCallback(async (): Promise<User | null> => {
    try {
      const userData = await fetchCurrentUser();
      setUser(userData);
      setAuthState('authenticated');
      return userData;
    } catch {
      setUser(null);
      setAuthState('unauthenticated');
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      // Handle OAuth one-time exchange code (or legacy ?token=) BEFORE calling /me
      const params = new URLSearchParams(window.location.search);
      const oauthCode = params.get('oauth_code');
      const legacyToken = params.get('token');

      if (oauthCode) {
        params.delete('oauth_code');
        const nextQuery = params.toString();
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + (nextQuery ? `?${nextQuery}` : '') + window.location.hash
        );
        await exchangeOAuthCode(oauthCode);
      } else if (legacyToken) {
        localStorage.setItem('jwt_token', legacyToken);
        params.delete('token');
        const nextQuery = params.toString();
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + (nextQuery ? `?${nextQuery}` : '') + window.location.hash
        );
      }

      if (active) {
        await checkAuth();
      }
    };

    initAuth();
    return () => {
      active = false;
    };
  }, [checkAuth]);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    setAuthState('unauthenticated');
  }, []);

  return (
    <AuthContext.Provider value={{ authState, user, checkAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
