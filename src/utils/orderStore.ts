import type { OrderStatusName } from '@/types';
import { api } from '@/services/api';
import { getAuthToken } from '@/services/api';

export interface StoredOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceAtOrder: number;
  lineTotal: number;
  imageReference?: string;
}

export interface StoredOrder {
  orderId: string;
  customerId: string;
  orderDate: string;
  totalAmount: number;
  discountAmount?: number;
  promoCode?: string;
  statusName: OrderStatusName;
  paymentMethod?: 'Cash on Pickup' | 'GCash' | 'Bank Transfer';
  paymentStatus?: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  customerName: string;
  pickupDate: string;
  pickupTime: string;
  itemCount: number;
  remarks: string;
  items: StoredOrderItem[];
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    contactNumber: string;
    address: string;
  };
  pickupSchedule: {
    pickupScheduleId: string;
    preferredDate: string;
    preferredTime: string;
    availabilityFlag: boolean;
    notes: string;
  };
  statusHistory: Array<{ status: OrderStatusName; date: string; note: string }>;
}

const STORAGE_KEY = 'sweetcrumb-orders';
const STATUS_CHANGES_STORAGE_KEY = 'corecescake-order-status-changes';
const DELETED_ORDER_IDS_STORAGE_KEY = 'corecescake-deleted-order-ids';
const ORDERS_UPDATED_EVENT = 'corecescake:orders-updated';

function notifyOrdersUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT));
  }
}

export interface StoredOrderStatusChange {
  statusName: OrderStatusName;
  statusHistory: Array<{ status: OrderStatusName; date: string; note: string }>;
}

export function getStoredOrders(): StoredOrder[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as StoredOrder[] : [];
  } catch {
    return [];
  }
}

export function getStoredOrder(orderId: string): StoredOrder | undefined {
  return getStoredOrders().find(order => order.orderId === orderId);
}

export function getDeletedOrderIds(): string[] {
  try {
    const value = localStorage.getItem(DELETED_ORDER_IDS_STORAGE_KEY);
    return value ? JSON.parse(value) as string[] : [];
  } catch {
    return [];
  }
}

export async function saveStoredOrder(order: StoredOrder): Promise<void> {
  if (!order.customerId.trim()) {
    throw new Error('A signed-in customer is required to save an order.');
  }
  const response = await api.post<StoredOrder>('/orders', order);
  if (!response.success) throw new Error(response.message || 'The order could not be saved to MySQL.');
  const savedOrder = response.data || order;
  const orders = getStoredOrders();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([savedOrder, ...orders.filter(item => item.orderId !== savedOrder.orderId)]));
  localStorage.setItem(
    DELETED_ORDER_IDS_STORAGE_KEY,
    JSON.stringify(getDeletedOrderIds().filter(id => id !== savedOrder.orderId))
  );
  notifyOrdersUpdated();
}

export async function deleteStoredOrder(orderId: string): Promise<void> {
  const response = await api.delete(`/orders/${encodeURIComponent(orderId)}`);
  if (!response.success) throw new Error(response.message || 'The order could not be deleted.');
  const deletedIds = getDeletedOrderIds();
  localStorage.setItem(
    DELETED_ORDER_IDS_STORAGE_KEY,
    JSON.stringify(deletedIds.includes(orderId) ? deletedIds : [...deletedIds, orderId])
  );
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(getStoredOrders().filter(order => order.orderId !== orderId))
  );
  const changes = getStoredOrderStatusChanges();
  delete changes[orderId];
  localStorage.setItem(STATUS_CHANGES_STORAGE_KEY, JSON.stringify(changes));
  notifyOrdersUpdated();
}

export function getStoredOrderStatusChanges(): Record<string, StoredOrderStatusChange> {
  try {
    const value = localStorage.getItem(STATUS_CHANGES_STORAGE_KEY);
    return value ? JSON.parse(value) as Record<string, StoredOrderStatusChange> : {};
  } catch {
    return {};
  }
}

export function canTransitionOrderStatus(from: OrderStatusName, to: OrderStatusName): boolean {
  // Define the order of statuses for forward-only transitions
  const statusOrder: OrderStatusName[] = [
    'Pending',
    'Confirmed',
    'Preparing',
    'Ready for Pickup',
    'Completed',
    'Cancelled',
  ];

  const fromIndex = statusOrder.indexOf(from);
  const toIndex = statusOrder.indexOf(to);

  // Allow transition if:
  // 1. Moving forward in the workflow (toIndex > fromIndex)
  // 2. Moving to Cancelled from any status except Completed
  // 3. Staying on the same status (handled by caller)
  if (to === 'Cancelled') {
    return from !== 'Completed' && from !== 'Cancelled';
  }

  // Allow any forward transition (skip intermediate steps)
  return toIndex > fromIndex;
}

export async function updateStoredOrderStatus(
  orderId: string,
  statusName: OrderStatusName,
  currentStatus?: OrderStatusName,
  reason?: string
): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new Error('Sign in as an administrator to update order status.');
  const response = await api.patch(`/orders/${encodeURIComponent(orderId)}/status`, { statusName, reason });
  if (!response.success) throw new Error(response.message || 'The order status could not be updated.');

  const orders = getStoredOrders();
  const storedOrder = orders.find(order => order.orderId === orderId);
  const changes = getStoredOrderStatusChanges();
  const now = new Date().toISOString();
  const statusHistory = [
    ...(storedOrder?.statusHistory ?? changes[orderId]?.statusHistory ?? []),
    {
      status: statusName,
      date: now,
      note: reason?.trim() || `Status changed from ${storedOrder?.statusName ?? changes[orderId]?.statusName ?? currentStatus ?? 'Unknown'} to ${statusName}`,
    },
  ];

  localStorage.setItem(
    STATUS_CHANGES_STORAGE_KEY,
    JSON.stringify({
      ...changes,
      [orderId]: { statusName, statusHistory },
    })
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders.map(order =>
    order.orderId === orderId
      ? {
          ...order,
          statusName,
          statusHistory,
        }
      : order
  )));
  notifyOrdersUpdated();
}
