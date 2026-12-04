import type { CustomRequest, CustomRequestStatus } from '@/types';
import { api } from '@/services/api';

const STORAGE_KEY = 'corecescake-custom-requests';
const CHANGES_STORAGE_KEY = 'corecescake-custom-request-changes';

export function getStoredCustomRequestChanges(): Record<string, Partial<CustomRequest>> {
  try {
    const value = localStorage.getItem(CHANGES_STORAGE_KEY);
    return value ? JSON.parse(value) as Record<string, Partial<CustomRequest>> : {};
  } catch {
    return {};
  }
}

export function getStoredCustomRequests(): CustomRequest[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as CustomRequest[] : [];
  } catch {
    return [];
  }
}

export async function saveStoredCustomRequest(request: CustomRequest): Promise<void> {
  const response = await api.post<CustomRequest>('/custom-requests', request);
  if (!response.success) throw new Error(response.message || 'The custom cake request could not be saved to MySQL.');
  const savedRequest = response.data || request;
  const requests = getStoredCustomRequests();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([savedRequest, ...requests.filter(item => item.requestId !== savedRequest.requestId)]));
}

export async function updateStoredCustomRequest(
  requestId: string,
  updates: Partial<CustomRequest>
): Promise<void> {
  const response = await api.patch<CustomRequest>(`/custom-requests/${encodeURIComponent(requestId)}`, updates);
  if (!response.success) throw new Error(response.message || 'The custom cake request could not be updated.');
  const updatedAt = new Date().toISOString();
  const changes = getStoredCustomRequestChanges();
  localStorage.setItem(
    CHANGES_STORAGE_KEY,
    JSON.stringify({
      ...changes,
      [requestId]: { ...changes[requestId], ...updates, updatedAt },
    })
  );
  const requests = getStoredCustomRequests();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(requests.map(request =>
      request.requestId === requestId
        ? { ...request, ...updates, updatedAt }
        : request
    ))
  );
}
