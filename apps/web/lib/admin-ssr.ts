import { GetServerSideProps } from 'next';

type Role = 'ADMIN' | 'CONTENT_EDITOR' | 'ORDER_MANAGER';

function requireRole(roles: Role[]): GetServerSideProps {
  return async ({ req }) => {
    const base = process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';
    const response = await fetch(`${base}/api/v1/auth/me`, {
      headers: { cookie: req.headers.cookie || '' },
    });
    if (!response.ok) return { redirect: { destination: '/admin/login', permanent: false } };
    const data = await response.json();
    if (!roles.includes(data.user.role)) {
      return { redirect: { destination: '/admin', permanent: false } };
    }
    return { props: { user: data.user } };
  };
}

export const requireAdmin = requireRole(['ADMIN', 'CONTENT_EDITOR', 'ORDER_MANAGER']);
export const requireContent = requireRole(['ADMIN', 'CONTENT_EDITOR']);
export const requireOrders = requireRole(['ADMIN', 'ORDER_MANAGER']);
