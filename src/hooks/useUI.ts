// ============================================================================
// CorecesCake - useUI Hook
// Global UI state management (modals, drawers, sidebars, etc.)
// ============================================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// -----------------------------------------------------------------------------
// UI Store
// -----------------------------------------------------------------------------

interface ModalState {
  isOpen: boolean;
  data?: unknown;
  title?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

interface DrawerState {
  isOpen: boolean;
  position: 'left' | 'right' | 'top' | 'bottom';
  data?: unknown;
}

interface SidebarState {
  isOpen: boolean;
  collapsed: boolean;
}

interface UIState {
  // Modals
  modals: Record<string, ModalState>;
  openModal: (key: string, config?: Partial<ModalState>) => void;
  closeModal: (key: string) => void;
  closeAllModals: () => void;

  // Drawers
  drawers: Record<string, DrawerState>;
  openDrawer: (key: string, config?: Partial<DrawerState>) => void;
  closeDrawer: (key: string) => void;
  closeAllDrawers: () => void;

  // Sidebar
  sidebar: SidebarState;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Global loading
  globalLoading: boolean;
  setGlobalLoading: (loading: boolean) => void;

  // Toasts (handled by useNotifications, but kept here for compatibility)
  // toast: (options: ToastOptions) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      // Modals
      modals: {},
      openModal: (key, config = {}) =>
        set({
          modals: {
            ...get().modals,
            [key]: { isOpen: true, ...config },
          },
        }),
      closeModal: (key) =>
        set({
          modals: {
            ...get().modals,
            [key]: { ...get().modals[key], isOpen: false },
          },
        }),
      closeAllModals: () => set({ modals: {} }),

      // Drawers
      drawers: {},
      openDrawer: (key, config = {}) =>
        set({
          drawers: {
            ...get().drawers,
            [key]: { isOpen: true, position: 'right', ...config },
          },
        }),
      closeDrawer: (key) =>
        set({
          drawers: {
            ...get().drawers,
            [key]: { ...get().drawers[key], isOpen: false },
          },
        }),
      closeAllDrawers: () => set({ drawers: {} }),

      // Sidebar
      sidebar: { isOpen: false, collapsed: false },
      toggleSidebar: () =>
        set({
          sidebar: { ...get().sidebar, isOpen: !get().sidebar.isOpen },
        }),
      setSidebarOpen: (open: boolean) =>
        set({ sidebar: { ...get().sidebar, isOpen: open } }),
      setSidebarCollapsed: (collapsed: boolean) =>
        set({ sidebar: { ...get().sidebar, collapsed } }),

      // Global loading
      globalLoading: false,
      setGlobalLoading: (loading: boolean) => set({ globalLoading: loading }),
    }),
    {
      name: 'corecescake-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebar: state.sidebar,
      }),
    }
  )
);

// -----------------------------------------------------------------------------
// React Hooks
// -----------------------------------------------------------------------------

export function useUI() {
  const {
    modals,
    openModal,
    closeModal,
    closeAllModals,
    drawers,
    openDrawer,
    closeDrawer,
    closeAllDrawers,
    sidebar,
    toggleSidebar,
    setSidebarOpen,
    setSidebarCollapsed,
    globalLoading,
    setGlobalLoading,
  } = useUIStore();

  return {
    // Modals
    modals,
    openModal,
    closeModal,
    closeAllModals,
    isModalOpen: (key: string) => !!modals[key]?.isOpen,
    getModalData: (key: string) => modals[key]?.data,

    // Drawers
    drawers,
    openDrawer,
    closeDrawer,
    closeAllDrawers,
    isDrawerOpen: (key: string) => !!drawers[key]?.isOpen,
    getDrawerData: (key: string) => drawers[key]?.data,

    // Sidebar
    sidebar,
    toggleSidebar,
    setSidebarOpen,
    setSidebarCollapsed,

    // Global loading
    globalLoading,
    setGlobalLoading,
  };
}

// Specific modal hooks for common use cases
export function useConfirmModal() {
  const { openModal, closeModal, isModalOpen } = useUI();

  const confirm = (
    title: string,
    onConfirm: () => void | Promise<void>,
    options?: { description?: string; onCancel?: () => void; cancelLabel?: string; confirmLabel?: string; variant?: 'danger' | 'primary' }
  ) => {
    openModal('confirm', {
      title,
      data: options,
      onConfirm,
      onCancel: options?.onCancel,
    });
  };

  return {
    isOpen: isModalOpen('confirm'),
    confirm,
    close: () => closeModal('confirm'),
  };
}

export function useFormModal() {
  const { openModal, closeModal, isModalOpen, getModalData } = useUI();

  const openForm = <T,>(
    key: string,
    title: string,
    onSubmit: (data: T) => void | Promise<void>,
    options?: { initialData?: T; onCancel?: () => void; width?: 'sm' | 'md' | 'lg' | 'xl' | 'full' }
  ) => {
    openModal(key, {
      title,
      data: { onSubmit, ...options },
    });
  };

  return {
    isOpen: (key: string) => isModalOpen(key),
    openForm,
    close: (key: string) => closeModal(key),
    getData: (key: string) => getModalData(key),
  };
}

export function useDeleteModal() {
  const { openModal, closeModal, isModalOpen } = useUI();

  const confirmDelete = (
    title: string,
    onConfirm: () => void | Promise<void>,
    options?: { description?: string; itemName?: string; onCancel?: () => void }
  ) => {
    openModal('delete', {
      title,
      data: options,
      onConfirm,
      onCancel: options?.onCancel,
    });
  };

  return {
    isOpen: isModalOpen('delete'),
    confirmDelete,
    close: () => closeModal('delete'),
  };
}

// Mobile menu hook
export function useMobileMenu() {
  const { sidebar, toggleSidebar, setSidebarOpen } = useUI();

  return {
    isOpen: sidebar.isOpen,
    open: () => setSidebarOpen(true),
    close: () => setSidebarOpen(false),
    toggle: toggleSidebar,
  };
}

// Loading hook
export function useGlobalLoading() {
  const { globalLoading, setGlobalLoading } = useUI();

  return {
    isLoading: globalLoading,
    startLoading: () => setGlobalLoading(true),
    stopLoading: () => setGlobalLoading(false),
  };
}