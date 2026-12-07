// ============================================================================
// SweetCrumb Bakery - Auth Context
// Authentication state management using React Context + Zustand
// ============================================================================

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuthUser, UserRole, CustomerLoginData, AdminLoginData, CustomerRegistrationData } from '@/types';
import { api, API_ENDPOINTS, clearTokens, getAuthToken, setAuthToken, setRefreshToken } from '@/services/api';
import { hydrateAdminData, hydrateCustomerData } from '@/utils/adminStore';
import { useCartStore } from './CartContext';

interface AuthApiResult {
  user: AuthUser;
  tokens: { accessToken: string; refreshToken: string };
}

function requireAuthResult(data: AuthApiResult | undefined): AuthApiResult {
  if (!data?.user || !data.tokens?.accessToken || !data.tokens.refreshToken) {
    throw new Error('The server returned an invalid sign-in response.');
  }
  return data;
}

// -----------------------------------------------------------------------------
// Auth Store (Zustand)
// -----------------------------------------------------------------------------

interface AuthState {
  user: AuthUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (credentials: CustomerLoginData | AdminLoginData, role: UserRole) => Promise<void>;
  register: (data: CustomerRegistrationData) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<AuthUser>) => Promise<void>;
  clearError: () => void;
  setUser: (user: AuthUser | null, role: UserRole | null) => void;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      role: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (credentials, role) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<AuthApiResult>(API_ENDPOINTS.AUTH.LOGIN, { ...credentials, role });
          const result = requireAuthResult(response.data);
          setAuthToken(result.tokens.accessToken);
          setRefreshToken(result.tokens.refreshToken);
          set({ user: result.user, role: result.user.role, isAuthenticated: true, isLoading: false });

          // Authentication must not fail because optional dashboard data could not load.
          try {
            if (role === 'admin') await hydrateAdminData();
            else await hydrateCustomerData();
          } catch (hydrationError) {
            console.error('Signed in, but could not hydrate account data:', hydrationError);
          }

          window.dispatchEvent(new Event('corecescake:auth-updated'));
        } catch (error) {
          set({ error: error instanceof Error ? error.message : 'Sign in failed.', isLoading: false });
          throw error;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<AuthApiResult>(API_ENDPOINTS.AUTH.REGISTER, data);
          const result = requireAuthResult(response.data);
          setAuthToken(result.tokens.accessToken);
          setRefreshToken(result.tokens.refreshToken);
          await hydrateCustomerData();
          set({
            user: result.user,
            role: result.user.role,
            isAuthenticated: true,
            isLoading: false,
          });
          window.dispatchEvent(new Event('corecescake:auth-updated'));
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Registration failed',
            isLoading: false,
          });
          throw error;
        }
      },

      logout: () => {
        void api.post(API_ENDPOINTS.AUTH.LOGOUT, {}).catch(error => {
          console.error('Server logout request failed:', error);
        });
        useCartStore.setState({ cart: null, items: [], itemCount: 0, subtotal: 0, lastAdded: null });
        clearTokens();
        set({ user: null, role: null, isAuthenticated: false, error: null });
        window.dispatchEvent(new Event('corecescake:auth-updated'));
      },

      updateProfile: async (data) => {
        const { user } = get();
        if (!user) return;

        set({ isLoading: true });
        try {
          const response = await api.patch<AuthUser>(API_ENDPOINTS.AUTH.ME, data);
          if (!response.data) throw new Error('The server returned no updated profile.');
          set({ user: { ...user, ...response.data }, isLoading: false });
        } catch (error) {
          set({ error: 'Failed to update profile', isLoading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      setUser: (user, role) => {
        set({
          user,
          role,
          isAuthenticated: !!user,
          isLoading: false
        });
      },

      initializeAuth: async () => {
        // Concurrency guard: prevent multiple simultaneous calls
        if (get().isLoading) return;

        const token = getAuthToken();
        if (!token) {
          set({ user: null, role: null, isAuthenticated: false, isLoading: false });
          return;
        }
        set({ isLoading: true });
        let currentUser: AuthUser;
        try {
          const response = await api.get<AuthUser>(API_ENDPOINTS.AUTH.ME);
          if (!response.data) throw new Error('The server returned no current-user profile.');
          currentUser = response.data;
        } catch (error) {
          clearTokens();
          set({ user: null, role: null, isAuthenticated: false, isLoading: false });
          console.error('Could not restore the signed-in user:', error);
          return;
        }

        set({
          user: currentUser,
          role: currentUser.role,
          isAuthenticated: true,
          isLoading: false,
        });

        // A dashboard-data failure must not invalidate a valid authentication token.
        try {
          if (currentUser.role === 'admin') await hydrateAdminData();
          else await hydrateCustomerData();
        } catch (hydrationError) {
          console.error('Signed in, but could not hydrate account data:', hydrationError);
        }
        // Do NOT dispatch auth-updated here - it would create an infinite loop
        // The event is dispatched by login/register/logout actions
      },
    }),
    {
      name: 'sweetcrumb-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        role: state.role,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// -----------------------------------------------------------------------------
// React Context (for components that need context)
// -----------------------------------------------------------------------------

interface AuthContextValue {
  user: AuthUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: CustomerLoginData | AdminLoginData, role: UserRole) => Promise<void>;
  register: (data: CustomerRegistrationData) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<AuthUser>) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    user,
    role,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    updateProfile,
    clearError,
    initializeAuth,
  } = useAuthStore();

  useEffect(() => {
    initializeAuth();
    const handleAuthUpdated = () => {
      // Re-fetch user data when auth state changes (e.g., after token refresh)
      void initializeAuth();
    };
    window.addEventListener('corecescake:auth-updated', handleAuthUpdated);
    return () => window.removeEventListener('corecescake:auth-updated', handleAuthUpdated);
  }, [initializeAuth]);

  const value: AuthContextValue = {
    user,
    role,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    updateProfile,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// -----------------------------------------------------------------------------
// Hook for components that need store directly
// -----------------------------------------------------------------------------

export function useAuthStoreDirect() {
  return useAuthStore();
}