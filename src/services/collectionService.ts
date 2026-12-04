import { api } from './api';

export async function getCollection<T>(name: string): Promise<T[]> {
  const response = await api.get<T[]>(`/collections/${encodeURIComponent(name)}`);
  if (!response.success || !Array.isArray(response.data)) {
    throw new Error(response.message || `Could not load ${name}.`);
  }
  return response.data;
}

export async function saveCollection<T>(name: string, items: T[]): Promise<void> {
  const response = await api.put<{ saved: number }>(
    `/collections/${encodeURIComponent(name)}`,
    { items }
  );
  if (!response.success) throw new Error(response.message || `Could not save ${name}.`);
}
