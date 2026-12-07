import { useCallback, useEffect, useRef, useState } from 'react';
import { getCollection } from '@/services/collectionService';
import type { CustomRequest } from '@/types';

export function useCustomerCustomRequests(customerId?: string) {
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchRequests = useCallback(async (silent = false) => {
    if (!customerId) {
      setRequests([]);
      setIsLoading(false);
      return;
    }
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<CustomRequest>('customRequests');
      setRequests(data);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load custom cake requests.';
      setError(message);
      if (!silent) console.error('Error fetching customer custom cake requests:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [customerId]);

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchRequests(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchRequests]);

  return { requests, isLoading, error, refresh: fetchRequests };
}
