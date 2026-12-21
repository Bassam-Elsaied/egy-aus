import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from './roles';

const SESSION_DAYS = 7;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('بيانات الدخول غير صحيحة.');
    }
    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(token),
        csrfToken,
        expiresAt,
      },
    });
    return { token, csrfToken, expiresAt, user: { id: user.id, username: user.username, role: user.role } };
  }

  async changePassword(actor: AuthUser, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { passwordHash: true },
    });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException('كلمة المرور الحالية غير صحيحة.');
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      throw new BadRequestException('اختار كلمة مرور مختلفة عن كلمة المرور الحالية.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: actor.id, passwordHash: user.passwordHash },
        data: { passwordHash },
      });
      if (!updated.count) throw new ConflictException('اتغيرت كلمة المرور بالفعل. سجّل الدخول مرة تانية.');
      await tx.session.deleteMany({ where: { userId: actor.id, id: { not: actor.sessionId } } });
    });
    return { ok: true };
  }

  async logout(token?: string) {
    if (!token) return;
    await this.prisma.session.deleteMany({ where: { tokenHash: this.hashToken(token) } });
  }

  async resolve(token?: string): Promise<AuthUser | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) await this.prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      return null;
    }
    return {
      id: session.user.id,
      username: session.user.username,
      role: session.user.role,
      csrfToken: session.csrfToken,
      sessionId: session.id,
    };
  }

  csrfMatches(expected: string, actual?: string) {
    if (!actual) return false;
    const left = Buffer.from(expected);
    const right = Buffer.from(actual);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  async createUser(username: string, password: string, role: Role) {
    const passwordHash = await bcrypt.hash(password, 12);
    return this.prisma.user.create({
      data: { username, passwordHash, role },
      select: { id: true, username: true, role: true, createdAt: true },
    });
  }
}
