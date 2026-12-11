import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IeltsLevel, PlanTier, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { timingSafeCompare } from '../../common/security/security.util';
import { PrismaService } from '../../prisma/prisma.service';
import type { LoginDto, OAuthBridgeDto, RegisterDto } from './auth.schemas';
import { resolveJwtSecret } from './jwt.strategy';

interface FailedLoginBucket {
  attempts: number;
  lockedUntil: number;
}

@Injectable()
export class AuthService {
  private readonly failedLogins = new Map<string, FailedLoginBucket>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private sanitizeUser(user: {
    id: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
    role: Role;
    plan: PlanTier;
    proExpiresAt: Date | null;
    ieltsLevel: IeltsLevel;
    streakDays: number;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      plan: user.plan,
      proExpiresAt: user.proExpiresAt,
      ieltsLevel: user.ieltsLevel,
      streakDays: user.streakDays,
      createdAt: user.createdAt,
    };
  }

  private signToken(user: { id: string; email: string; role: Role }) {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email này đã được đăng ký');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name: dto.name?.trim() || email.split('@')[0],
        ieltsLevel: dto.ieltsLevel ?? IeltsLevel.FOUNDATION,
      },
    });

    const accessToken = this.signToken(user);
    return { accessToken, user: this.sanitizeUser(user) };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase();
    const now = Date.now();
    const bucket = this.failedLogins.get(email);
    if (bucket && bucket.lockedUntil > now) {
      const waitMin = Math.ceil((bucket.lockedUntil - now) / 60_000);
      throw new UnauthorizedException(
        `Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau ${waitMin} phút.`,
      );
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash) {
      this.recordFailure(email);
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      this.recordFailure(email);
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    this.failedLogins.delete(email);
    const accessToken = this.signToken(user);
    return { accessToken, user: this.sanitizeUser(user) };
  }

  private recordFailure(email: string) {
    const prev = this.failedLogins.get(email) ?? {
      attempts: 0,
      lockedUntil: 0,
    };
    const attempts = prev.attempts + 1;
    const lockedUntil = attempts >= 5 ? Date.now() + 5 * 60_000 : 0;
    this.failedLogins.set(email, {
      attempts: attempts >= 5 ? 0 : attempts,
      lockedUntil,
    });
  }

  async oauthBridge(dto: OAuthBridgeDto, headerSecret?: string) {
    const expected = resolveJwtSecret();
    if (!headerSecret || !timingSafeCompare(headerSecret, expected)) {
      throw new UnauthorizedException('OAuth bridge secret không hợp lệ');
    }

    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.upsert({
      where: { email },
      update: {
        name: dto.name ?? undefined,
        avatarUrl: dto.avatarUrl ?? undefined,
      },
      create: {
        email,
        name: dto.name || email.split('@')[0],
        avatarUrl: dto.avatarUrl ?? null,
        ieltsLevel: IeltsLevel.FOUNDATION,
      },
    });

    const accessToken = this.signToken(user);
    return { accessToken, user: this.sanitizeUser(user) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản');
    }
    return this.sanitizeUser(user);
  }
}
