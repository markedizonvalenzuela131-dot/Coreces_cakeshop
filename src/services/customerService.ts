// ============================================================================
// CorecesCake Bakery - Customer Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { Customer, CustomerProfile, CustomerRegistrationData, PaginatedResponse, PaginationParams, FilterParams } from '@/types';

// -----------------------------------------------------------------------------
// Customer Service
// -----------------------------------------------------------------------------

export const customerService = {
  // Get customer profile
  async getProfile(): Promise<CustomerProfile> {
    const response = await api.get<CustomerProfile>(API_ENDPOINTS.CUSTOMERS.PROFILE);
    return response.data!;
  },

  // Update customer profile
  async updateProfile(data: Partial<CustomerProfile>): Promise<CustomerProfile> {
    const response = await api.patch<CustomerProfile>(API_ENDPOINTS.CUSTOMERS.PROFILE, data);
    return response.data!;
  },

  // Change password
  async changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<void> {
    await api.post(API_ENDPOINTS.CUSTOMERS.PROFILE + '/password', data);
  },

  // Get customer addresses
  async getAddresses(): Promise<Array<{
    addressId: string;
    label: string;
    street: string;
    city: string;
    province: string;
    zipCode: string;
    isDefault: boolean;
  }>> {
    const response = await api.get<Array<{ addressId: string; label: string; street: string; city: string; province: string; zipCode: string; isDefault: boolean }>>(API_ENDPOINTS.CUSTOMERS.ADDRESSES);
    return response.data!;
  },

  // Add address
  async addAddress(data: {
    label: string;
    street: string;
    city: string;
    province: string;
    zipCode: string;
    isDefault?: boolean;
  }): Promise<{ addressId: string }> {
    const response = await api.post<{ addressId: string }>(API_ENDPOINTS.CUSTOMERS.ADDRESSES, data);
    return response.data!;
  },

  // Update address
  async updateAddress(
    addressId: string,
    data: {
      label: string;
      street: string;
      city: string;
      province: string;
      zipCode: string;
      isDefault?: boolean;
    }
  ): Promise<void> {
    await api.patch(API_ENDPOINTS.CUSTOMERS.ADDRESS(addressId), data);
  },

  // Delete address
  async deleteAddress(addressId: string): Promise<void> {
    await api.delete(API_ENDPOINTS.CUSTOMERS.ADDRESS(addressId));
  },

  // Set default address
  async setDefaultAddress(addressId: string): Promise<void> {
    await api.post(`${API_ENDPOINTS.CUSTOMERS.ADDRESS(addressId)}/default`, {});
  },

  // Get customer order history
  async getOrderHistory(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<{
    orderId: string;
    orderDate: string;
    totalAmount: number;
    statusName: string;
    itemCount: number;
    pickupDate: string;
    pickupTime: string;
  }>> {
    const response = await api.getPaginated<{
      orderId: string;
      orderDate: string;
      totalAmount: number;
      statusName: string;
      itemCount: number;
      pickupDate: string;
      pickupTime: string;
    }>(API_ENDPOINTS.CUSTOMERS.ORDERS, params);
    return response.data!;
  },

  // Upload avatar
  async uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
    const response = await api.upload<{ avatarUrl: string }>(API_ENDPOINTS.CUSTOMERS.PROFILE + '/avatar', file);
    return response.data!;
  },

  // Delete account
  async deleteAccount(password: string): Promise<void> {
    await api.post(API_ENDPOINTS.CUSTOMERS.PROFILE + '/delete', { password });
  },

  // Admin: Get all customers
  async getAllCustomers(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<CustomerProfile>> {
    const response = await api.getPaginated<CustomerProfile>(API_ENDPOINTS.ADMIN.USERS, params);
    return response.data!;
  },

  // Admin: Get customer by ID
  async getCustomerById(customerId: string): Promise<Customer> {
    const response = await api.get<Customer>(API_ENDPOINTS.ADMIN.USER(customerId));
    return response.data!;
  },

  // Admin: Update customer status
  async updateCustomerStatus(customerId: string, status: 'Active' | 'Inactive' | 'Suspended'): Promise<CustomerProfile> {
    const response = await api.patch<CustomerProfile>(API_ENDPOINTS.ADMIN.USER(customerId), { accountStatus: status });
    return response.data!;
  },

  async updateCustomer(customerId: string, data: Partial<CustomerProfile>): Promise<CustomerProfile> {
    const response = await api.patch<CustomerProfile>(API_ENDPOINTS.ADMIN.USER(customerId), data);
    return response.data!;
  },

  async createCustomer(data: Pick<CustomerProfile, 'firstName' | 'lastName' | 'email' | 'contactNumber' | 'address' | 'accountStatus'>): Promise<{
    customer: CustomerProfile;
    temporaryPassword: string;
  }> {
    const response = await api.post<{
      customer: CustomerProfile;
      temporaryPassword: string;
    }>(API_ENDPOINTS.ADMIN.USERS, data);
    return response.data!;
  },

  async deleteCustomer(customerId: string): Promise<void> {
    await api.delete(API_ENDPOINTS.ADMIN.USER(customerId));
  },

  // Admin: Get customer statistics
  async getCustomerStats(): Promise<{
    totalCustomers: number;
    activeCustomers: number;
    newCustomersThisMonth: number;
    totalRevenue: number;
  }> {
    const response = await api.get<{
      totalCustomers: number;
      activeCustomers: number;
      newCustomersThisMonth: number;
      totalRevenue: number;
    }>(`${API_ENDPOINTS.ADMIN.STATS}/customers`);
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

import { MOCK_CUSTOMERS } from '@/data/mockData';
import type { CustomerRecord } from '@/data/mockData.types';

export const mockCustomerService = {
  async getProfile(): Promise<CustomerProfile> {
    return MOCK_CUSTOMERS[0];
  },

  async updateProfile(data: Partial<CustomerProfile>): Promise<CustomerProfile> {
    return { ...MOCK_CUSTOMERS[0], ...data };
  },

  async getAddresses(): Promise<Array<{
    addressId: string;
    label: string;
    street: string;
    city: string;
    province: string;
    zipCode: string;
    isDefault: boolean;
  }>> {
    return [
      {
        addressId: '1',
        label: 'Home',
        street: '123 Baker Street',
        city: 'Manila',
        province: 'Metro Manila',
        zipCode: '1000',
        isDefault: true,
      },
    ];
  },

  async getOrderHistory(): Promise<PaginatedResponse<{
    orderId: string;
    orderDate: string;
    totalAmount: number;
    statusName: string;
    itemCount: number;
    pickupDate: string;
    pickupTime: string;
  }>> {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    };
  },

  // Admin methods
  async getAllCustomers(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<CustomerProfile>> {
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;
    let filtered = [...MOCK_CUSTOMERS];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filtered = filtered.filter((c: CustomerRecord) =>
        c.firstName.toLowerCase().includes(search) ||
        c.lastName.toLowerCase().includes(search) ||
        c.email.toLowerCase().includes(search) ||
        c.username.toLowerCase().includes(search) ||
        c.contactNumber.includes(search)
      );
    }

    if (params && 'accountStatus' in params && params.accountStatus) {
      filtered = filtered.filter((c: CustomerRecord) => c.accountStatus === params.accountStatus);
    }

    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.ceil(filtered.length / pageSize),
    };
  },

  async getCustomerById(customerId: string): Promise<CustomerRecord & { passwordHash: string }> {
    const customer = MOCK_CUSTOMERS.find((c: CustomerRecord) => c.customerId === customerId);
    if (!customer) throw new Error('Customer not found');
    // Return full customer including passwordHash for admin
    return {
      ...customer,
      passwordHash: 'mock-hash',
    };
  },

  async updateCustomerStatus(customerId: string, status: 'Active' | 'Inactive' | 'Suspended'): Promise<CustomerProfile> {
    const index = MOCK_CUSTOMERS.findIndex((c: CustomerRecord) => c.customerId === customerId);
    if (index === -1) throw new Error('Customer not found');
    MOCK_CUSTOMERS[index] = { ...MOCK_CUSTOMERS[index], accountStatus: status };
    return MOCK_CUSTOMERS[index];
  },

  async getCustomerStats() {
    const total = MOCK_CUSTOMERS.length;
    const active = MOCK_CUSTOMERS.filter((c: CustomerRecord) => c.accountStatus === 'Active').length;
    const inactive = MOCK_CUSTOMERS.filter((c: CustomerRecord) => c.accountStatus === 'Inactive').length;
    const suspended = MOCK_CUSTOMERS.filter((c: CustomerRecord) => c.accountStatus === 'Suspended').length;
    const thisMonth = MOCK_CUSTOMERS.filter((c: CustomerRecord) => {
      const regDate = new Date(c.registrationDate);
      const now = new Date();
      return regDate.getMonth() === now.getMonth() && regDate.getFullYear() === now.getFullYear();
    }).length;

    return { totalCustomers: total, activeCustomers: active, newCustomersThisMonth: thisMonth, totalRevenue: 0 };
  },
};

export default customerService;