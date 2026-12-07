// ============================================================================
// SweetCrumb Bakery - Cart Context
// Shopping cart state management using Zustand
// ============================================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Cart, CartItemWithProduct, CakeProduct } from '@/types';
import { getAuthToken } from '@/services/api';
import { getCollection, saveCollection } from '@/services/collectionService';
import { realProductService } from '@/services/productService';
import { toast } from 'sonner';

// Polyfill for crypto.randomUUID() for older browsers
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers / non-secure contexts
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// -----------------------------------------------------------------------------
// Cart Store
// -----------------------------------------------------------------------------

interface CartState {
  cart: Cart | null;
  items: CartItemWithProduct[];
  lastAdded: { product: CakeProduct; quantity: number } | null;
  isLoading: boolean;
  error: string | null;

  // Computed
  itemCount: number;
  subtotal: number;

  // Actions
  setCart: (cart: Cart | null) => void;
  setItems: (items: CartItemWithProduct[]) => void;
  addItem: (product: CakeProduct, quantity?: number) => void;
  dismissAddedItem: () => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  syncWithServer: () => Promise<void>;
}

function getCartTotals(items: CartItemWithProduct[]) {
  return {
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce(
      (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
      0
    ),
  };
}

function isNotFoundApiError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
}

function normalizeProductName(name: string): string {
  return name.trim().toLowerCase();
}

async function refreshCartProducts(items: CartItemWithProduct[]): Promise<CartItemWithProduct[]> {
  return Promise.all(items.map(async item => {
    let product: CakeProduct;
    try {
      product = await realProductService.getProduct(item.productId);
    } catch (error) {
      if (!isNotFoundApiError(error)) throw error;

      const { items: matches } = await realProductService.searchProducts(item.product.productName, {
        page: 1,
        pageSize: 100,
      });
      const legacyMatches = matches.filter(candidate =>
        normalizeProductName(candidate.productName) === normalizeProductName(item.product.productName) &&
        Math.round(Number(candidate.price) * 100) === Math.round(Number(item.product.price) * 100)
      );

      if (legacyMatches.length !== 1) {
        return {
          ...item,
          product: { ...item.product, availabilityStatus: 'Discontinued' },
        };
      }
      product = legacyMatches[0];
    }

    return {
      ...item,
      productId: product.productId,
      product,
      subtotalCalculation: product.price * item.quantity,
    };
  }));
}

function persistCartItems(items: CartItemWithProduct[]): void {
  if (!getAuthToken()) return;
  void saveCollection('cart', items).catch(error => {
    console.error('Failed to sync cart with MySQL:', error);
    // Check if error is due to token expiry (401) - check response status instead of message
    const is401 = error?.response?.status === 401 || error?.status === 401;
    if (is401) {
      // Token expired during save - clear auth and let auth context handle refresh
      toast.error('Your session expired. Please sign in again to sync your cart.');
      // The auth context will handle token refresh and re-sync
    } else {
      toast.error('Cart is saved on this device but could not be synced to MySQL.');
    }
  });
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cart: null,
      items: [],
      lastAdded: null,
      isLoading: false,
      error: null,
      itemCount: 0,
      subtotal: 0,

      setCart: (cart) => set({ cart }),

      setItems: (items) => set({ items, ...getCartTotals(items) }),

      addItem: (product, quantity = 1) => {
        if (product.availabilityStatus !== 'Available' || !Number.isFinite(quantity) || quantity < 1) {
          return;
        }
        const requestedQuantity = Math.min(Math.floor(quantity), 20);
        const { items } = get();
        const existingItem = items.find(item => item.productId === product.productId);
        const quantityToAdd = existingItem
          ? Math.min(requestedQuantity, 20 - existingItem.quantity)
          : requestedQuantity;

        if (quantityToAdd <= 0) {
          return;
        }

        if (existingItem) {
          const newQuantity = existingItem.quantity + quantityToAdd;
          get().updateQuantity(existingItem.cartItemId, newQuantity);
        } else {
          const newItem: CartItemWithProduct = {
            cartItemId: `temp-${generateId()}`,
            cartId: get().cart?.cartId || 'temp-cart',
            productId: product.productId,
            quantity: quantityToAdd,
            subtotalCalculation: product.price * quantityToAdd,
            product,
          };
          const updatedItems = [...items, newItem];
          set({ items: updatedItems, ...getCartTotals(updatedItems) });
          persistCartItems(updatedItems);
        }
        set({ lastAdded: { product, quantity: quantityToAdd } });
      },

      dismissAddedItem: () => set({ lastAdded: null }),

      updateQuantity: (cartItemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(cartItemId);
          return;
        }

        const { items } = get();
        const updatedItems = items.map(item => {
          if (item.cartItemId === cartItemId) {
            const product = item.product;
            return {
              ...item,
              quantity,
              subtotalCalculation: product ? product.price * quantity : 0,
            };
          }
          return item;
        });
        set({ items: updatedItems, ...getCartTotals(updatedItems) });
        persistCartItems(updatedItems);
      },

      removeItem: (cartItemId) => {
        const { items } = get();
        const updatedItems = items.filter(item => item.cartItemId !== cartItemId);
        set({ items: updatedItems, ...getCartTotals(updatedItems) });
        persistCartItems(updatedItems);
      },

      clearCart: () => {
        set({ items: [], itemCount: 0, subtotal: 0, cart: null, lastAdded: null });
        persistCartItems([]);
      },

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      syncWithServer: async () => {
        if (!getAuthToken()) return;
        const remoteItems = await getCollection<CartItemWithProduct>('cart');
        const localItems = get().items;
        // Merge remote and local items: prefer remote for conflicts, but keep local additions.
        const mergedItems = [...remoteItems];
        for (const localItem of localItems) {
          const existingIndex = mergedItems.findIndex(item => item.productId === localItem.productId);
          if (existingIndex < 0) {
            mergedItems.push(localItem);
          }
        }
        const refreshedItems = await refreshCartProducts(mergedItems);
        get().setItems(refreshedItems);
        await saveCollection('cart', refreshedItems);
      },
    }),
    {
      name: 'sweetcrumb-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        cart: state.cart,
        itemCount: state.itemCount,
        subtotal: state.subtotal,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Failed to rehydrate cart from localStorage:', error);
          return;
        }
        if (state) {
          // Rehydration: items may lack full product objects, so recalculate totals safely
          // Only recalculate if items have product data; otherwise use persisted totals
          const hasProductData = state.items.every(item => item.product?.price != null);
          if (hasProductData) {
            state.setItems(state.items);
          }
          // If no product data, keep persisted itemCount and subtotal (already restored by persist)
        }
      },
    }
  )
);

// -----------------------------------------------------------------------------
// Cart Context (for React components)
// -----------------------------------------------------------------------------

import { createContext, useContext, type ReactNode } from 'react';
import { useEffect } from 'react';

interface CartContextValue {
  cart: Cart | null;
  items: CartItemWithProduct[];
  itemCount: number;
  subtotal: number;
  isLoading: boolean;
  error: string | null;
  addItem: (product: CakeProduct, quantity?: number) => void;
  lastAdded: { product: CakeProduct; quantity: number } | null;
  dismissAddedItem: () => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const {
    cart,
    items,
    itemCount,
    subtotal,
    isLoading,
    error,
    addItem,
    lastAdded,
    dismissAddedItem,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCartStore();

  useEffect(() => {
    const sync = () => {
      void useCartStore.getState().syncWithServer().catch(error => {
        console.error('Failed to load the signed-in customer cart:', error);
        toast.error('Could not sync your cart with MySQL.');
      });
    };
    if (getAuthToken()) sync();
    window.addEventListener('corecescake:auth-updated', sync);
    return () => window.removeEventListener('corecescake:auth-updated', sync);
  }, []);

  const value: CartContextValue = {
    cart,
    items,
    itemCount,
    subtotal,
    isLoading,
    error,
    addItem,
    lastAdded,
    dismissAddedItem,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

// -----------------------------------------------------------------------------
// Hook for direct store access
// -----------------------------------------------------------------------------

export function useCartStoreDirect() {
  return useCartStore();
}