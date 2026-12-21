import { Role } from '@prisma/client';

export const SESSION_COOKIE = 'egyaus_session';
export const CSRF_COOKIE = 'egyaus_csrf';

export type AuthUser = {
  id: string;
  username: string;
  role: Role;
  csrfToken: string;
  sessionId: string;
};

export function canEditContent(role: Role) {
  return role === Role.ADMIN || role === Role.CONTENT_EDITOR;
}

export function canManageOrders(role: Role) {
  return role === Role.ADMIN || role === Role.ORDER_MANAGER;
}
