export async function adminFetch(path: string, init: RequestInit = {}) {
  const csrf = document.cookie
    .split('; ')
    .find((part) => part.startsWith('egyaus_csrf='))
    ?.split('=')[1];
  const headers = new Headers(init.headers);
  if (csrf && init.method && init.method !== 'GET') headers.set('x-csrf-token', decodeURIComponent(csrf));
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(path, { ...init, headers, credentials: 'include' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'تعذر إكمال الطلب.');
  return data;
}
