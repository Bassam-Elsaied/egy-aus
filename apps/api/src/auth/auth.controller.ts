import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiHeader, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ChangePasswordDto, LoginDto, CreateUserDto } from './auth.dto';
import { AuthGuard, Roles } from './auth.guard';
import { CSRF_COOKIE, SESSION_COOKIE, AuthUser } from './roles';

function cookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax' as const,
    path: '/',
    expires,
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('csrf')
  csrf(@Res({ passthrough: true }) res: Response) {
    const token = crypto.randomUUID();
    res.cookie(CSRF_COOKIE, token, { ...cookieOptions(), httpOnly: false });
    return { csrfToken: token };
  }

  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @Post('login')
  async login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (!origin || !host || ![ `http://${host}`, `https://${host}` ].includes(origin)) {
      res.status(403);
      return { error: 'مصدر الطلب غير مسموح.' };
    }
    const csrfCookie = req.cookies?.[CSRF_COOKIE];
    const csrfHeader = req.headers['x-csrf-token'];
    if (!csrfCookie || typeof csrfHeader !== 'string' || !this.auth.csrfMatches(csrfCookie, csrfHeader)) {
      res.status(403);
      return { error: 'رمز الحماية غير صالح.' };
    }
    const session = await this.auth.login(body.username, body.password);
    res.cookie(SESSION_COOKIE, session.token, cookieOptions(session.expiresAt));
    res.cookie(CSRF_COOKIE, session.csrfToken, { ...cookieOptions(session.expiresAt), httpOnly: false });
    return { user: session.user, csrfToken: session.csrfToken };
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  @ApiOkResponse({ description: 'Password changed. Other sessions revoked.', schema: { example: { ok: true } } })
  @Post('change-password')
  @HttpCode(200)
  changePassword(@Body() body: ChangePasswordDto, @Req() req: Request & { user: AuthUser }) {
    return this.auth.changePassword(req.user, body.currentPassword, body.newPassword);
  }

  @UseGuards(AuthGuard)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE]);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.clearCookie(CSRF_COOKIE, { path: '/' });
    return { ok: true };
  }

  @UseGuards(AuthGuard)
  @Get('me')
  me(@Req() req: Request & { user: AuthUser }) {
    return { user: { id: req.user.id, username: req.user.username, role: req.user.role }, csrfToken: req.user.csrfToken };
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN)
  @Post('users')
  createUser(@Body() body: CreateUserDto) {
    return this.auth.createUser(body.username, body.password, body.role);
  }
}
