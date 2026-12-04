// ============================================================================
// CorecesCake Bakery - Authentication Service
// ============================================================================

import { api, API_ENDPOINTS, setAuthToken, setRefreshToken, clearTokens, getAuthToken } from './api';
import type { CustomerRegistrationData, CustomerLoginData, AdminLoginData, CustomerProfile } from '@/types';
import type { CustomerRecord } from '@/data/mockData.types';
import { UserRole } from '@/constants/enums';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface AuthResponse {
  user: CustomerProfile;
  tokens: AuthTokens;
}

export interface RegisterResponse {
  user: CustomerProfile;
  message: string;
}

// -----------------------------------------------------------------------------
// Auth Service
// -----------------------------------------------------------------------------

export const authService = {
  // Customer login
  async login(credentials: CustomerLoginData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, {
      ...credentials,
      role: UserRole.CUSTOMER,
    });

    if (response.data?.tokens) {
      setAuthToken(response.data.tokens.accessToken);
      setRefreshToken(response.data.tokens.refreshToken);
    }

    return response.data!;
  },

  // Admin login
  async adminLogin(credentials: AdminLoginData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, {
      ...credentials,
      role: UserRole.ADMIN,
    });

    if (response.data?.tokens) {
      setAuthToken(response.data.tokens.accessToken);
      setRefreshToken(response.data.tokens.refreshToken);
    }

    return response.data!;
  },

  // Customer registration
  async register(data: CustomerRegistrationData): Promise<RegisterResponse> {
    const response = await api.post<RegisterResponse>(API_ENDPOINTS.AUTH.REGISTER, data);
    return response.data!;
  },

  // Logout
  async logout(): Promise<void> {
    try {
      await api.post(API_ENDPOINTS.AUTH.LOGOUT, {});
    } catch {
      // Ignore logout errors
    } finally {
      clearTokens();
    }
  },

  // Get current user profile
  async getCurrentUser(): Promise<CustomerProfile> {
    const response = await api.get<CustomerProfile>(API_ENDPOINTS.AUTH.ME);
    return response.data!;
  },

  // Refresh access token
  async refreshAccessToken(): Promise<string | null> {
    const refreshToken = localStorage.getItem('corecescake_refresh_token');
    if (!refreshToken) return null;

    try {
      const response = await api.post<{ accessToken: string; refreshToken?: string }>(
        API_ENDPOINTS.AUTH.REFRESH,
        { refreshToken }
      );

      if (response.data?.accessToken) {
        setAuthToken(response.data.accessToken);
        if (response.data.refreshToken) {
          setRefreshToken(response.data.refreshToken);
        }
        return response.data.accessToken;
      }
      return null;
    } catch {
      clearTokens();
      return null;
    }
  },

  // Forgot password
  async forgotPassword(email: string): Promise<void> {
    await api.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  },

  // Reset password
  async resetPassword(token: string, password: string, confirmPassword: string): Promise<void> {
    await api.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      token,
      password,
      confirmPassword,
    });
  },

  // Verify email
  async verifyEmail(token: string): Promise<void> {
    await api.post(`${API_ENDPOINTS.AUTH.ME}/verify-email`, { token });
  },

  // Resend verification email
  async resendVerificationEmail(): Promise<void> {
    await api.post(`${API_ENDPOINTS.AUTH.ME}/resend-verification`, {});
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!getAuthToken();
  },

  // Get stored user data
  getStoredUser(): CustomerProfile | null {
    const userData = localStorage.getItem('corecescake_user_data');
    if (userData) {
      try {
        return JSON.parse(userData);
      } catch {
        return null;
      }
    }
    return null;
  },

  // Store user data
  setStoredUser(user: CustomerProfile): void {
    localStorage.setItem('corecescake_user_data', JSON.stringify(user));
  },

  // Clear stored user data
  clearStoredUser(): void {
    localStorage.removeItem('corecescake_user_data');
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

import { MOCK_CUSTOMERS } from '@/data/mockData';

export const mockAuthService = {
  async login(credentials: CustomerLoginData): Promise<AuthResponse> {
    // Mock: find customer by username
    const customer = MOCK_CUSTOMERS.find(
      (c: CustomerRecord) => c.username === credentials.username
    );

    if (!customer) {
      throw new Error('Invalid username or password');
    }

    // Mock password check (in real app, this would be hashed)
    if (credentials.password !== 'password123') {
      throw new Error('Invalid username or password');
    }

    const tokens = {
      accessToken: `mock-access-token-${Date.now()}`,
      refreshToken: `mock-refresh-token-${Date.now()}`,
      expiresIn: 3600,
      tokenType: 'Bearer',
    };

    const userProfile: CustomerProfile = {
      customerId: customer.customerId,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      contactNumber: customer.contactNumber,
      address: customer.address,
      username: customer.username,
      registrationDate: customer.registrationDate,
      accountStatus: customer.accountStatus,
    };

    setAuthToken(tokens.accessToken);
    setRefreshToken(tokens.refreshToken);

    return { user: userProfile, tokens };
  },

  async adminLogin(credentials: AdminLoginData): Promise<AuthResponse> {
    // Mock admin credentials
    if (credentials.username === 'admin' && credentials.password === 'admin123') {
      const tokens = {
        accessToken: `mock-admin-access-token-${Date.now()}`,
        refreshToken: `mock-admin-refresh-token-${Date.now()}`,
        expiresIn: 3600,
        tokenType: 'Bearer',
      };

      const userProfile: CustomerProfile = {
        customerId: 'admin-1',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@corecescake.com',
        contactNumber: '+63 2 8123 4567',
        address: '123 Baker Street, Manila',
        username: 'admin',
        registrationDate: '2024-01-01T00:00:00Z',
        accountStatus: 'Active',
      };

      setAuthToken(tokens.accessToken);
      setRefreshToken(tokens.refreshToken);

      return { user: userProfile, tokens };
    }

    throw new Error('Invalid admin credentials');
  },

  async register(data: CustomerRegistrationData): Promise<RegisterResponse> {
    // Check if username/email already exists
    const existing = MOCK_CUSTOMERS.find(
      (c: CustomerRecord) => c.username === data.username || c.email === data.email
    );

    if (existing) {
      throw new Error('Username or email already exists');
    }

    const newCustomer: CustomerProfile = {
      customerId: `cust-${Date.now()}`,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      contactNumber: data.contactNumber,
      address: data.address,
      username: data.username,
      registrationDate: new Date().toISOString(),
      accountStatus: 'Active',
    };

    return { user: newCustomer, message: 'Registration successful' };
  },

  async logout(): Promise<void> {
    clearTokens();
  },

  async getCurrentUser(): Promise<CustomerProfile> {
    return MOCK_CUSTOMERS[0];
  },

  isAuthenticated(): boolean {
    return !!getAuthToken();
  },
};

export default authService;