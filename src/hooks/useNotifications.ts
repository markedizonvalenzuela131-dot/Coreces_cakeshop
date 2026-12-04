// ============================================================================
// CorecesCake - useNotifications Hook
// Re-exports the notification context/store hooks for easier imports
// ============================================================================

import { useToastStore, useNotificationStore, toast } from '@/context/NotificationContext';
import type { NotificationSummary, Toast } from '@/types';

// Toast hook - for transient toast notifications
export function useToasts() {
  const { toasts, addToast, removeToast, dismissAll } = useToastStore();

  return {
    toasts,
    addToast,
    removeToast,
    dismissAll,
    // Convenience methods
    success: (title: string, description?: string) => toast.success(title, description),
    error: (title: string, description?: string) => toast.error(title, description),
    warning: (title: string, description?: string) => toast.warning(title, description),
    info: (title: string, description?: string) => toast.info(title, description),
    loading: (title: string, description?: string) => toast.loading(title, description),
    promise: toast.promise,
  };
}

// In-app notifications hook - for persistent notifications
export function useInAppNotifications(customerId?: string) {
  const {
    notifications,
    unreadCount,
    isLoading,
    setNotifications,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    setLoading,
    fetchNotifications,
  } = useNotificationStore();

  // Fetch notifications on customerId change
  // In a real app, this would use useEffect with customerId as dependency
  // For now, we'll leave it manual

  return {
    notifications,
    unreadCount,
    isLoading,
    setNotifications,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    setLoading,
    fetchNotifications,
  };
}

// Combined hook for convenience
export function useNotifications(customerId?: string) {
  const toasts = useToasts();
  const inApp = useInAppNotifications(customerId);

  return {
    ...toasts,
    ...inApp,
  };
}

// Type exports
export type { Toast, NotificationSummary } from '@/types';