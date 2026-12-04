import type { ProductRecord } from '@/data/mockData.types';

const STORAGE_KEY = 'corecescake-product-changes';

export interface StoredProductChanges {
  deletedIds: string[];
  products: ProductRecord[];
}

export function getStoredProductChanges(): StoredProductChanges {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as StoredProductChanges : { deletedIds: [], products: [] };
  } catch {
    return { deletedIds: [], products: [] };
  }
}

export function saveStoredProductChanges(changes: StoredProductChanges): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(changes));
}
