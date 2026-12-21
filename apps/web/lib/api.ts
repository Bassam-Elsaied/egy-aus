import type { Published, Product } from './types';

function apiBase() {
  if (typeof window === 'undefined') return process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';
  return '';
}

export async function fetchPublished(): Promise<Published> {
  const response = await fetch(`${apiBase()}/api/v1/content`, {
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('تعذر تحميل محتوى الموقع.');
  return response.json();
}

export async function fetchProduct(id: string): Promise<Product | null> {
  const response = await fetch(`${apiBase()}/api/v1/products/${id}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('تعذر تحميل المنتج.');
  return response.json();
}

export function siteUrl() {
  return process.env.PUBLIC_SITE_URL || 'http://localhost:18080';
}
