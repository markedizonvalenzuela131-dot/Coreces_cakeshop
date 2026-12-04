import { toast } from 'sonner';
import { getCollection, saveCollection } from '@/services/collectionService';
import { getAuthToken } from '@/services/api';

const SETTINGS_KEY = 'corecescake-admin-settings';
const REMOTE_COLLECTIONS = [
  'inventory',
  'inventory-history',
  'payments',
  'promotions',
  'pickupSchedules',
];

export interface AdminSettings {
  storeName: string;
  supportEmail: string;
  phone: string;
  address: string;
  currency: 'PHP';
  timezone: 'Asia/Manila';
  theme: 'light' | 'soft-pink';
  compactSidebar: boolean;
  emailNotifications: boolean;
  orderAlerts: boolean;
  lowStockAlerts: boolean;
  promotionAlerts: boolean;
  twoFactorEnabled: boolean;
  sessionTimeout: number;
}

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  storeName: 'CorecesCake',
  supportEmail: 'support@corecescake.com',
  phone: '+63 912 345 6789',
  address: 'Quezon City, Metro Manila',
  currency: 'PHP',
  timezone: 'Asia/Manila',
  theme: 'light',
  compactSidebar: false,
  emailNotifications: true,
  orderAlerts: true,
  lowStockAlerts: true,
  promotionAlerts: false,
  twoFactorEnabled: false,
  sessionTimeout: 60,
};

export function getAdminSettings(): AdminSettings {
  try {
    const value = localStorage.getItem(SETTINGS_KEY);
    return value
      ? { ...DEFAULT_ADMIN_SETTINGS, ...(JSON.parse(value) as Partial<AdminSettings>) }
      : { ...DEFAULT_ADMIN_SETTINGS };
  } catch {
    return { ...DEFAULT_ADMIN_SETTINGS };
  }
}

export function saveAdminSettings(settings: AdminSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  if (getAuthToken()) {
    void saveCollection('settings', [{ id: 'admin', ...settings }]).catch(error => {
      console.error('Failed to save admin settings to the database:', error);
      toast.error('Settings were saved locally but could not be synced to MySQL.');
    });
  }
}

export async function hydrateAdminData(): Promise<void> {
  if (!getAuthToken()) return;
  const collections = await Promise.all(
    REMOTE_COLLECTIONS.map(async key => [key, await getCollection<unknown>(key)] as const)
  );
  for (const [key, items] of collections) {
    localStorage.setItem(`corecescake-${key}`, JSON.stringify(items));
  }

  const [settings] = await getCollection<Partial<AdminSettings> & { id: string }>('settings');
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...DEFAULT_ADMIN_SETTINGS, ...settings }));

  const [requests, orders] = await Promise.all([
    getCollection<unknown>('customRequests'),
    getCollection<unknown>('orders'),
  ]);
  localStorage.setItem('corecescake-custom-requests', JSON.stringify(requests));
  localStorage.setItem('sweetcrumb-orders', JSON.stringify(orders));
}

export async function hydrateCustomerData(): Promise<void> {
  if (!getAuthToken()) return;
  const [schedules, customRequests, orders] = await Promise.all([
    getCollection<unknown>('pickupSchedules'),
    getCollection<unknown>('customRequests'),
    getCollection<unknown>('orders'),
  ]);
  localStorage.setItem('corecescake-pickupSchedules', JSON.stringify(schedules));
  localStorage.setItem('corecescake-custom-requests', JSON.stringify(customRequests));
  localStorage.setItem('sweetcrumb-orders', JSON.stringify(orders));
}

export function getPersistedCollection<T>(key: string, fallback: T[]): T[] {
  try {
    const value = localStorage.getItem(`corecescake-${key}`);
    return value ? JSON.parse(value) as T[] : fallback;
  } catch {
    return fallback;
  }
}

export function savePersistedCollection<T>(key: string, items: T[]): void {
  localStorage.setItem(`corecescake-${key}`, JSON.stringify(items));
  if (getAuthToken() && REMOTE_COLLECTIONS.includes(key)) {
    void saveCollection(key, items).catch(error => {
      console.error(`Failed to save ${key} to the database:`, error);
      toast.error(`${key} were saved locally but could not be synced to MySQL.`);
    });
  }
}
