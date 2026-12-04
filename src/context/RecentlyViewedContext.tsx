// ============================================================================
// CorecesCake Bakery - Recently Viewed Products Context
// ============================================================================

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  type ReactNode,
  type Reducer,
} from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { ProductCardData } from '@/types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface RecentlyViewedItem {
  productId: string;
  productName: string;
  price: number;
  imageReference: string;
  availabilityStatus: string;
  categoryName: string;
  viewedAt: string;
}

export interface RecentlyViewedState {
  items: RecentlyViewedItem[];
  isLoading: boolean;
  error: string | null;
}

export type RecentlyViewedAction =
  | { type: 'ADD'; payload: RecentlyViewedItem }
  | { type: 'REMOVE'; payload: string }
  | { type: 'CLEAR' }
  | { type: 'SET_ITEMS'; payload: RecentlyViewedItem[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'HYDRATE'; payload: RecentlyViewedItem[] };

export interface RecentlyViewedContextType {
  state: RecentlyViewedState;
  addToRecentlyViewed: (product: ProductCardData) => void;
  removeFromRecentlyViewed: (productId: string) => void;
  clearRecentlyViewed: () => void;
  isRecentlyViewed: (productId: string) => boolean;
  getRecentlyViewed: () => RecentlyViewedItem[];
  getRecentlyViewedCount: () => number;
}

// -----------------------------------------------------------------------------
// Reducer
// -----------------------------------------------------------------------------

const MAX_RECENTLY_VIEWED = 20;

const recentlyViewedReducer: Reducer<RecentlyViewedState, RecentlyViewedAction> = (state, action) => {
  switch (action.type) {
    case 'ADD': {
      // Remove if already exists
      const filtered = state.items.filter(item => item.productId !== action.payload.productId);
      // Add to front
      const newItems = [action.payload, ...filtered].slice(0, MAX_RECENTLY_VIEWED);
      return {
        ...state,
        items: newItems,
      };
    }

    case 'REMOVE':
      return {
        ...state,
        items: state.items.filter(item => item.productId !== action.payload),
      };

    case 'CLEAR':
      return {
        ...state,
        items: [],
      };

    case 'SET_ITEMS':
      return {
        ...state,
        items: action.payload,
      };

    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
      };

    case 'HYDRATE':
      return {
        ...state,
        items: action.payload,
        isLoading: false,
      };

    default:
      return state;
  }
};

// -----------------------------------------------------------------------------
// Initial State
// -----------------------------------------------------------------------------

const initialState: RecentlyViewedState = {
  items: [],
  isLoading: true,
  error: null,
};

// -----------------------------------------------------------------------------
// Context
// -----------------------------------------------------------------------------

const RecentlyViewedContext = createContext<RecentlyViewedContextType | null>(null);

// -----------------------------------------------------------------------------
// Provider
// -----------------------------------------------------------------------------

interface RecentlyViewedProviderProps {
  children: ReactNode;
}

export function RecentlyViewedProvider({ children }: RecentlyViewedProviderProps) {
  const [state, dispatch] = useReducer(recentlyViewedReducer, initialState);

  // Persist to localStorage
  const [, setStoredRecentlyViewed] = useLocalStorage<RecentlyViewedItem[]>('corecescake_recently_viewed', {
    defaultValue: [],
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  });

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('corecescake_recently_viewed');
      if (stored) {
        const parsed = JSON.parse(stored);
        dispatch({ type: 'HYDRATE', payload: parsed });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch {
      dispatch({ type: 'SET_LOADING', payload: false });
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load recently viewed products' });
    }
  }, []);

  // Sync with localStorage on changes
  useEffect(() => {
    if (!state.isLoading) {
      setStoredRecentlyViewed(state.items);
    }
  }, [state.items, state.isLoading, setStoredRecentlyViewed]);

  // Actions
  const addToRecentlyViewed = useCallback((product: ProductCardData) => {
    const item: RecentlyViewedItem = {
      productId: product.productId,
      productName: product.productName,
      price: product.price,
      imageReference: product.imageReference,
      availabilityStatus: product.availabilityStatus,
      categoryName: product.categoryName,
      viewedAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD', payload: item });
  }, []);

  const removeFromRecentlyViewed = useCallback((productId: string) => {
    dispatch({ type: 'REMOVE', payload: productId });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  const isRecentlyViewed = useCallback(
    (productId: string) => {
      return state.items.some(item => item.productId === productId);
    },
    [state.items]
  );

  const getRecentlyViewed = useCallback(() => {
    return [...state.items].sort((a, b) => new Date(b.viewedAt).getTime() - new Date(a.viewedAt).getTime());
  }, [state.items]);

  const getRecentlyViewedCount = useCallback(() => {
    return state.items.length;
  }, [state.items]);

  const contextValue: RecentlyViewedContextType = {
    state,
    addToRecentlyViewed,
    removeFromRecentlyViewed,
    clearRecentlyViewed,
    isRecentlyViewed,
    getRecentlyViewed,
    getRecentlyViewedCount,
  };

  return (
    <RecentlyViewedContext.Provider value={contextValue}>
      {children}
    </RecentlyViewedContext.Provider>
  );
}

// -----------------------------------------------------------------------------
// Hooks
// -----------------------------------------------------------------------------

export function useRecentlyViewed(): RecentlyViewedContextType {
  const context = useContext(RecentlyViewedContext);
  if (!context) {
    throw new Error('useRecentlyViewed must be used within a RecentlyViewedProvider');
  }
  return context;
}

export function useRecentlyViewedCount(): number {
  const { getRecentlyViewedCount } = useRecentlyViewed();
  return getRecentlyViewedCount();
}

export function useIsRecentlyViewed(productId: string): boolean {
  const { isRecentlyViewed } = useRecentlyViewed();
  return isRecentlyViewed(productId);
}

export function useRecentlyViewedList(): RecentlyViewedItem[] {
  const { getRecentlyViewed } = useRecentlyViewed();
  return getRecentlyViewed();
}

// -----------------------------------------------------------------------------
// Default Export
// -----------------------------------------------------------------------------

export default RecentlyViewedContext;