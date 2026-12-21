import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { SESSION_COOKIE } from './roles';

const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const user = await this.auth.resolve(request.cookies?.[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('يلزم تسجيل الدخول.');
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (roles?.length && !roles.includes(user.role)) {
      throw new ForbiddenException('ليست لديك صلاحية لهذا الإجراء.');
    }
    const method = request.method.toUpperCase();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const origin = request.headers.origin;
      const host = request.headers['x-forwarded-host'] || request.headers.host;
      const proto = (request.headers['x-forwarded-proto'] as string) || request.protocol;
      if (!origin || !host || ![`${proto}://${host}`, `http://${host}`, `https://${host}`].includes(origin)) {
        throw new ForbiddenException('مصدر الطلب غير مسموح.');
      }
      const headerToken = request.headers['x-csrf-token'];
      const provided = typeof headerToken === 'string' ? headerToken : undefined;
      if (!this.auth.csrfMatches(user.csrfToken, provided)) {
        throw new ForbiddenException('رمز الحماية غير صالح.');
      }
    }
    request.user = user;
    return true;
  }
}
