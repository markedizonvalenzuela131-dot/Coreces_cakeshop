// ============================================================================
// CorecesCake Bakery - useLocalStorage Hook
// ============================================================================

import { useState, useEffect, useCallback, useRef } from 'react';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseLocalStorageOptions<T> {
  /** Default value if key doesn't exist in localStorage */
  defaultValue: T;
  /** Custom serializer (default: JSON.stringify) */
  serializer?: (value: T) => string;
  /** Custom deserializer (default: JSON.parse) */
  deserializer?: (value: string) => T;
  /** Called when value changes */
  onChange?: (value: T) => void;
  /** Called when error occurs */
  onError?: (error: Error) => void;
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

/**
 * Custom hook for managing state in localStorage
 * @param key - The localStorage key
 * @param options - Configuration options
 * @returns [value, setValue, removeValue]
 */
export function useLocalStorage<T>(
  key: string,
  options: UseLocalStorageOptions<T>
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const {
    defaultValue,
    serializer = JSON.stringify,
    deserializer = JSON.parse,
    onChange,
    onError,
  } = options;

  // Initialize state from localStorage
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? deserializer(item) : defaultValue;
    } catch (error) {
      if (onError) onError(error as Error);
      return defaultValue;
    }
  });
  const storedValueRef = useRef(storedValue);

  useEffect(() => {
    storedValueRef.current = storedValue;
  }, [storedValue]);

  // Update localStorage when state changes
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValueRef.current) : value;
        storedValueRef.current = valueToStore;
        setStoredValue(valueToStore);
        localStorage.setItem(key, serializer(valueToStore));
        if (onChange) onChange(valueToStore);
      } catch (error) {
        if (onError) onError(error as Error);
      }
    },
    [key, serializer, onChange, onError]
  );

  // Remove value from localStorage
  const removeValue = useCallback(() => {
    try {
      localStorage.removeItem(key);
      storedValueRef.current = defaultValue;
      setStoredValue(defaultValue);
      if (onChange) onChange(defaultValue);
    } catch (error) {
      if (onError) onError(error as Error);
    }
  }, [key, defaultValue, onChange, onError]);

  // Sync with other tabs/windows
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === key && event.newValue !== null) {
        try {
          const newValue = deserializer(event.newValue);
          storedValueRef.current = newValue;
          setStoredValue(newValue);
          if (onChange) onChange(newValue);
        } catch (error) {
          if (onError) onError(error as Error);
        }
      } else if (event.key === key && event.newValue === null) {
        storedValueRef.current = defaultValue;
        setStoredValue(defaultValue);
        if (onChange) onChange(defaultValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, defaultValue, deserializer, onChange, onError]);

  return [storedValue, setValue, removeValue];
}

// -----------------------------------------------------------------------------
// Specialized Hooks
// -----------------------------------------------------------------------------

/**
 * Hook for managing a boolean value in localStorage
 */
export function useLocalStorageBoolean(
  key: string,
  defaultValue = false
): [boolean, (value: boolean | ((prev: boolean) => boolean)) => void, () => void] {
  return useLocalStorage<boolean>(key, {
    defaultValue,
    serializer: (v) => String(v),
    deserializer: (v) => v === 'true',
  });
}

/**
 * Hook for managing a number value in localStorage
 */
export function useLocalStorageNumber(
  key: string,
  defaultValue = 0
): [number, (value: number | ((prev: number) => number)) => void, () => void] {
  return useLocalStorage<number>(key, {
    defaultValue,
    serializer: (v) => String(v),
    deserializer: (v) => Number(v),
  });
}

/**
 * Hook for managing a string value in localStorage
 */
export function useLocalStorageString(
  key: string,
  defaultValue = ''
): [string, (value: string | ((prev: string) => string)) => void, () => void] {
  return useLocalStorage<string>(key, {
    defaultValue,
    serializer: (v) => v,
    deserializer: (v) => v,
  });
}

/**
 * Hook for managing an array in localStorage
 */
export function useLocalStorageArray<T>(
  key: string,
  defaultValue: T[] = []
): [T[], (value: T[] | ((prev: T[]) => T[])) => void, () => void] {
  return useLocalStorage<T[]>(key, {
    defaultValue,
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  });
}

/**
 * Hook for managing an object in localStorage
 */
export function useLocalStorageObject<T extends Record<string, unknown>>(
  key: string,
  defaultValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  return useLocalStorage<T>(key, {
    defaultValue,
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  });
}

// -----------------------------------------------------------------------------
// Utility Hook for Multiple Keys
// -----------------------------------------------------------------------------

/**
 * Hook for managing multiple localStorage keys at once
 */
export function useLocalStorageMultiple<T extends Record<string, unknown>>(
  keys: Record<keyof T, string>,
  defaultValues: T
): {
  values: T;
  setValue: <K extends keyof T>(key: K, value: T[K] | ((prev: T[K]) => T[K])) => void;
  removeValue: <K extends keyof T>(key: K) => void;
  clearAll: () => void;
} {
  const [values, setValues] = useState<T>(() => {
    const initial: Partial<T> = {};
    for (const [key, storageKey] of Object.entries(keys)) {
      try {
        const item = localStorage.getItem(storageKey);
        if (item) {
          initial[key as keyof T] = JSON.parse(item);
        } else {
          initial[key as keyof T] = defaultValues[key as keyof T];
        }
      } catch {
        initial[key as keyof T] = defaultValues[key as keyof T];
      }
    }
    return initial as T;
  });

  const setValue = useCallback(
    <K extends keyof T>(key: K, value: T[K] | ((prev: T[K]) => T[K])) => {
      const storageKey = keys[key];
      const valueToStore = value instanceof Function ? value(values[key]) : value;

      setValues((prev) => ({ ...prev, [key]: valueToStore }));
      localStorage.setItem(storageKey, JSON.stringify(valueToStore));
    },
    [keys, values]
  );

  const removeValue = useCallback(
    <K extends keyof T>(key: K) => {
      const storageKey = keys[key];
      localStorage.removeItem(storageKey);
      setValues((prev) => ({ ...prev, [key]: defaultValues[key] }));
    },
    [keys, defaultValues]
  );

  const clearAll = useCallback(() => {
    for (const storageKey of Object.values(keys)) {
      localStorage.removeItem(storageKey);
    }
    setValues(defaultValues);
  }, [keys, defaultValues]);

  return { values, setValue, removeValue, clearAll };
}

// -----------------------------------------------------------------------------
// Persisted State Hook (for forms, etc.)
// -----------------------------------------------------------------------------

export interface PersistedStateOptions<T> {
  key: string;
  defaultValue: T;
  /** Debounce time in ms for saving to localStorage */
  debounceMs?: number;
  /** Called when value is loaded from localStorage */
  onLoad?: (value: T) => void;
  /** Called when value is saved to localStorage */
  onSave?: (value: T) => void;
}

/**
 * Hook for form state that persists to localStorage with debouncing
 */
export function usePersistedState<T>(
  options: PersistedStateOptions<T>
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const { key, defaultValue, debounceMs = 500, onLoad, onSave } = options;

  const [value, setValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      const parsed = item ? JSON.parse(item) : defaultValue;
      if (onLoad) onLoad(parsed);
      return parsed;
    } catch {
      return defaultValue;
    }
  });

  // Debounced save
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        if (onSave) onSave(value);
      } catch (error) {
        console.error('Failed to save to localStorage:', error);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [key, value, debounceMs, onSave]);

  const setPersistedValue = useCallback(
    (newValue: T | ((prev: T) => T)) => {
      setValue((prev) => (newValue instanceof Function ? newValue(prev) : newValue));
    },
    []
  );

  const clearPersistedValue = useCallback(() => {
    localStorage.removeItem(key);
    setValue(defaultValue);
  }, [key, defaultValue]);

  return [value, setPersistedValue, clearPersistedValue];
}