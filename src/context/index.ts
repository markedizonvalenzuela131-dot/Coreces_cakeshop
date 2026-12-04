// ============================================================================
// CorecesCake Bakery - Context Exports
// ============================================================================

import React, { type ReactNode } from 'react';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { UIProvider } from './UIContext';
import { ModalProvider } from '@/components/ui';
import { FavoritesProvider, useFavorites } from './FavoritesContext';
import { RecentlyViewedProvider } from './RecentlyViewedContext';
import { CheckoutDraftProvider } from './CheckoutDraftContext';

export {
  AuthProvider,
  useAuth,
  useAuthStore,
  useAuthStoreDirect,
} from './AuthContext';

export {
  CartProvider,
  useCart,
  useCartStore,
  useCartStoreDirect,
} from './CartContext';

export {
  useToastStore,
  useNotificationStore,
  toast,
  notificationIcons,
  notificationColors,
} from './NotificationContext';

export {
  UIProvider,
  useUI,
  useUIStore,
  useUIStoreDirect,
  Modal,
  Drawer,
  type ModalConfig,
  type DrawerConfig,
  type ModalProps,
  type DrawerProps,
} from './UIContext';

export {
  FavoritesProvider,
  useFavorites,
  useFavoriteCount,
  useIsFavorite,
  useFavoritesList,
} from './FavoritesContext';

export {
  RecentlyViewedProvider,
  useRecentlyViewed,
  useRecentlyViewedCount,
  useIsRecentlyViewed,
  useRecentlyViewedList,
} from './RecentlyViewedContext';

export {
  CheckoutDraftProvider,
  useCheckoutDraft,
  useCheckoutDraftData,
  useHasCheckoutDraft,
} from './CheckoutDraftContext';

interface ProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: ProvidersProps) {
  return React.createElement(
    UIProvider,
    null,
    React.createElement(
      ModalProvider,
      null,
      React.createElement(
        AuthProvider,
        null,
        React.createElement(
          CartProvider,
          null,
          React.createElement(
            FavoritesProvider,
            null,
            React.createElement(
              RecentlyViewedProvider,
              null,
              React.createElement(CheckoutDraftProvider, null, children)
            )
          )
        )
      )
    )
  );
}