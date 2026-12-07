// ============================================================================
// CorecesCake Bakery - Favorites Context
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
import { getAuthToken } from '@/services/api';
import { getCollection, saveCollection } from '@/services/collectionService';
import { toast } from 'sonner';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface FavoriteItem {
  productId: string;
  productName: string;
  price: number;
  imageReference: string;
  availabilityStatus: string;
  categoryName: string;
  addedAt: string;
}

export interface FavoritesState {
  items: FavoriteItem[];
  isLoading: boolean;
  error: string | null;
}

export type FavoritesAction =
  | { type: 'ADD'; payload: FavoriteItem }
  | { type: 'REMOVE'; payload: string }
  | { type: 'CLEAR' }
  | { type: 'SET_ITEMS'; payload: FavoriteItem[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'HYDRATE'; payload: FavoriteItem[] };

export interface FavoritesContextType {
  state: FavoritesState;
  addToFavorites: (product: ProductCardData) => void;
  removeFromFavorites: (productId: string) => void;
  clearFavorites: () => void;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (product: ProductCardData) => void;
  getFavoriteCount: () => number;
  getFavorites: () => FavoriteItem[];
}

// -----------------------------------------------------------------------------
// Reducer
// -----------------------------------------------------------------------------

const favoritesReducer: Reducer<FavoritesState, FavoritesAction> = (state, action) => {
  switch (action.type) {
    case 'ADD': {
      const exists = state.items.some((item) => item.productId === action.payload.productId);
      if (exists) return state;

      return {
        ...state,
        items: [...state.items, action.payload],
      };
    }

    case 'REMOVE':
      return {
        ...state,
        items: state.items.filter((item) => item.productId !== action.payload),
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

const initialState: FavoritesState = {
  items: [],
  isLoading: true,
  error: null,
};

// -----------------------------------------------------------------------------
// Context
// -----------------------------------------------------------------------------

const FavoritesContext = createContext<FavoritesContextType | null>(null);

// -----------------------------------------------------------------------------
// Provider
// -----------------------------------------------------------------------------

interface FavoritesProviderProps {
  children: ReactNode;
}

export function FavoritesProvider({ children }: FavoritesProviderProps) {
  const [state, dispatch] = useReducer(favoritesReducer, initialState);

  // Persist to localStorage
  const [, setStoredFavorites] = useLocalStorage<FavoriteItem[]>('corecescake_favorites', {
    defaultValue: [],
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  });

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('corecescake_favorites');
      if (stored) {
        const parsed = JSON.parse(stored);
        dispatch({ type: 'HYDRATE', payload: parsed });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch {
      dispatch({ type: 'SET_LOADING', payload: false });
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load favorites' });
    }
  }, []);

  useEffect(() => {
    const syncFromServer = async () => {
      if (!getAuthToken()) return;
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const favorites = await getCollection<FavoriteItem>('favorites');
        if (favorites.length) dispatch({ type: 'HYDRATE', payload: favorites });
        else dispatch({ type: 'HYDRATE', payload: [] });
      } catch (error) {
        console.error('Failed to load favorites from MySQL:', error);
        dispatch({ type: 'SET_ERROR', payload: 'Could not sync favorites with MySQL.' });
        dispatch({ type: 'SET_LOADING', payload: false });
        toast.error('Could not sync favorites with MySQL.');
      }
    };

    if (getAuthToken()) void syncFromServer();
    window.addEventListener('corecescake:auth-updated', syncFromServer);
    return () => window.removeEventListener('corecescake:auth-updated', syncFromServer);
  }, []);

  useEffect(() => {
    if (!state.isLoading) setStoredFavorites(state.items);
  }, [state.items, state.isLoading, setStoredFavorites]);

  useEffect(() => {
    if (state.isLoading || !getAuthToken()) return;
    void saveCollection('favorites', state.items).catch(error => {
      console.error('Failed to save favorites to MySQL:', error);
      toast.error('Favorites are saved on this device but could not be synced to MySQL.');
    });
  }, [state.items, state.isLoading]);

  // Actions
  const addToFavorites = useCallback((product: ProductCardData) => {
    const favoriteItem: FavoriteItem = {
      productId: product.productId,
      productName: product.productName,
      price: product.price,
      imageReference: product.imageReference,
      availabilityStatus: product.availabilityStatus,
      categoryName: product.categoryName,
      addedAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD', payload: favoriteItem });
  }, []);

  const removeFromFavorites = useCallback((productId: string) => {
    dispatch({ type: 'REMOVE', payload: productId });
  }, []);

  const clearFavorites = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  const isFavorite = useCallback(
    (productId: string) => {
      return state.items.some((item) => item.productId === productId);
    },
    [state.items]
  );

  const toggleFavorite = useCallback(
    (product: ProductCardData) => {
      if (isFavorite(product.productId)) {
        removeFromFavorites(product.productId);
      } else {
        addToFavorites(product);
      }
    },
    [isFavorite, addToFavorites, removeFromFavorites]
  );

  const getFavoriteCount = useCallback(() => {
    return state.items.length;
  }, [state.items]);

  const getFavorites = useCallback(() => {
    return [...state.items].sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  }, [state.items]);

  const contextValue: FavoritesContextType = {
    state,
    addToFavorites,
    removeFromFavorites,
    clearFavorites,
    isFavorite,
    toggleFavorite,
    getFavoriteCount,
    getFavorites,
  };

  return (
    <FavoritesContext.Provider value={contextValue}>
      {children}
    </FavoritesContext.Provider>
  );
}

// -----------------------------------------------------------------------------
// Hooks
// -----------------------------------------------------------------------------

export function useFavorites(): FavoritesContextType {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}

export function useFavoriteCount(): number {
  const { getFavoriteCount } = useFavorites();
  return getFavoriteCount();
}

export function useIsFavorite(productId: string): boolean {
  const { isFavorite } = useFavorites();
  return isFavorite(productId);
}

export function useFavoritesList(): FavoriteItem[] {
  const { getFavorites } = useFavorites();
  return getFavorites();
}

// -----------------------------------------------------------------------------
// Default Export
// -----------------------------------------------------------------------------

export default FavoritesContext;