// ============================================================================
// CorecesCake Bakery - Checkout Form Draft Context
// Auto-saves checkout form data to localStorage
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

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface CheckoutFormDraft {
  // Contact
  email: string;
  phone: string;

  // Pickup
  pickupScheduleId: string;
  paymentMethod: 'Cash on Pickup' | 'GCash' | 'Bank Transfer';

  // Billing/Delivery
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  province: string;
  zipCode: string;

  // Notes
  remarks: string;

  // Terms
  terms: boolean;

  // Metadata
  updatedAt: string;
  step: number;
}

export interface CheckoutDraftState {
  draft: CheckoutFormDraft | null;
  isLoading: boolean;
  error: string | null;
}

export type CheckoutDraftAction =
  | { type: 'SET_DRAFT'; payload: CheckoutFormDraft }
  | { type: 'UPDATE_FIELD'; payload: { field: keyof CheckoutFormDraft; value: CheckoutFormDraft[keyof CheckoutFormDraft] } }
  | { type: 'CLEAR' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'HYDRATE'; payload: CheckoutFormDraft | null };

const initialDraft: CheckoutFormDraft = {
  email: '',
  phone: '',
  pickupScheduleId: '',
  paymentMethod: 'Cash on Pickup',
  firstName: '',
  lastName: '',
  address: '',
  city: '',
  province: '',
  zipCode: '',
  remarks: '',
  terms: false,
  updatedAt: new Date().toISOString(),
  step: 1,
};

// -----------------------------------------------------------------------------
// Reducer
// -----------------------------------------------------------------------------

const checkoutDraftReducer: Reducer<CheckoutDraftState, CheckoutDraftAction> = (state, action) => {
  switch (action.type) {
    case 'SET_DRAFT':
      return {
        ...state,
        draft: { ...action.payload, updatedAt: new Date().toISOString() },
      };

    case 'UPDATE_FIELD': {
      const { field, value } = action.payload;
      return {
        ...state,
        draft: {
          ...(state.draft ?? initialDraft),
          [field]: value,
          updatedAt: new Date().toISOString(),
        },
      };
    }

    case 'CLEAR':
      return {
        ...state,
        draft: null,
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
        draft: action.payload,
        isLoading: false,
      };

    default:
      return state;
  }
};

// -----------------------------------------------------------------------------
// Initial State
// -----------------------------------------------------------------------------

const initialState: CheckoutDraftState = {
  draft: null,
  isLoading: true,
  error: null,
};

// -----------------------------------------------------------------------------
// Context
// -----------------------------------------------------------------------------

const CheckoutDraftContext = createContext<CheckoutDraftContextType | null>(null);

// -----------------------------------------------------------------------------
// Provider
// -----------------------------------------------------------------------------

export interface CheckoutDraftContextType {
  state: CheckoutDraftState;
  setDraft: (draft: CheckoutFormDraft) => void;
  updateField: <K extends keyof CheckoutFormDraft>(field: K, value: CheckoutFormDraft[K]) => void;
  clearDraft: () => void;
  getDraft: () => CheckoutFormDraft | null;
  hasDraft: () => boolean;
}

interface CheckoutDraftProviderProps {
  children: ReactNode;
}

export function CheckoutDraftProvider({ children }: CheckoutDraftProviderProps) {
  const [state, dispatch] = useReducer(checkoutDraftReducer, initialState);

  // Persist to localStorage
  const [, setStoredDraft] = useLocalStorage<CheckoutFormDraft | null>('corecescake_checkout_draft', {
    defaultValue: null,
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  });

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('corecescake_checkout_draft');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Only restore if draft is recent (within 7 days)
        const draftDate = new Date(parsed.updatedAt);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        if (draftDate > weekAgo) {
          dispatch({ type: 'HYDRATE', payload: parsed });
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch {
      dispatch({ type: 'SET_LOADING', payload: false });
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load checkout draft' });
    }
  }, []);

  // Sync with localStorage on changes (debounced)
  useEffect(() => {
    if (!state.isLoading && state.draft) {
      const timeoutId = setTimeout(() => {
        setStoredDraft(state.draft);
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [state.draft, state.isLoading, setStoredDraft]);

  // Actions
  const setDraft = useCallback((draft: CheckoutFormDraft) => {
    dispatch({ type: 'SET_DRAFT', payload: draft });
  }, []);

  const updateField = useCallback(<K extends keyof CheckoutFormDraft,>(field: K, value: CheckoutFormDraft[K]) => {
    dispatch({ type: 'UPDATE_FIELD', payload: { field, value } });
  }, []);

  const clearDraft = useCallback(() => {
    dispatch({ type: 'CLEAR' });
    // Also remove from localStorage
    localStorage.removeItem('corecescake_checkout_draft');
  }, []);

  const getDraft = useCallback(() => {
    return state.draft;
  }, [state.draft]);

  const hasDraft = useCallback(() => {
    return state.draft !== null;
  }, [state.draft]);

  const contextValue: CheckoutDraftContextType = {
    state,
    setDraft,
    updateField,
    clearDraft,
    getDraft,
    hasDraft,
  };

  return (
    <CheckoutDraftContext.Provider value={contextValue}>
      {children}
    </CheckoutDraftContext.Provider>
  );
}

// -----------------------------------------------------------------------------
// Hooks
// -----------------------------------------------------------------------------

export function useCheckoutDraft(): CheckoutDraftContextType {
  const context = useContext(CheckoutDraftContext);
  if (!context) {
    throw new Error('useCheckoutDraft must be used within a CheckoutDraftProvider');
  }
  return context;
}

export function useCheckoutDraftData(): CheckoutFormDraft | null {
  const { getDraft } = useCheckoutDraft();
  return getDraft();
}

export function useHasCheckoutDraft(): boolean {
  const { hasDraft } = useCheckoutDraft();
  return hasDraft();
}

// -----------------------------------------------------------------------------
// Default Export
// -----------------------------------------------------------------------------

export default CheckoutDraftContext;