import type { ConsultCatalog, Job, Published, Product } from './types';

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

export async function fetchJobs(): Promise<Job[]> {
  const response = await fetch(`${apiBase()}/api/v1/jobs`, { cache: 'no-store' });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error('تعذر تحميل الوظائف.');
  return response.json();
}

export async function fetchJob(id: string): Promise<Job | null> {
  const response = await fetch(`${apiBase()}/api/v1/jobs/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('تعذر تحميل الوظيفة.');
  return response.json();
}

export async function fetchConsult(): Promise<ConsultCatalog | null> {
  const response = await fetch(`${apiBase()}/api/v1/consult`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('تعذر تحميل صفحة الاستشارة.');
  return response.json();
}

export function siteUrl() {
  const fallback = process.env.NODE_ENV === 'production' ? 'https://egyaus.com' : 'http://localhost:18080';
  const url = new URL(process.env.PUBLIC_SITE_URL || fallback);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PUBLIC_SITE_URL must be an HTTP(S) origin without credentials, path, query or fragment.');
  }
  return url.origin;
}
