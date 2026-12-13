import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IeltsLevel, PlanTier, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { timingSafeCompare } from '../../common/security/security.util';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ForgotPasswordDto,
  LoginDto,
  OAuthBridgeDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.schemas';
import { resolveJwtSecret } from './jwt.strategy';

interface FailedLoginBucket {
  attempts: number;
  lockedUntil: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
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

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const genericMessage =
      'Nếu email này đã đăng ký tài khoản ELlearn, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư của bạn (có hiệu lực trong 30 phút).';

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { sent: true, messageVi: genericMessage };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60_000);

    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, usedAt: null },
    });
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const primaryOrigin =
      (process.env.FRONTEND_URL || 'http://localhost:3000')
        .split(',')
        .map((s) => s.trim().replace(/\/+$/, ''))
        .find((s) => s && !s.includes('*')) || 'http://localhost:3000';
    const frontendBase = /^https?:\/\//i.test(primaryOrigin)
      ? primaryOrigin
      : `https://${primaryOrigin}`;
    const resetUrl = `${frontendBase}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const emailSent = await this.sendResetEmail(
      user.email,
      user.name || 'Học viên ELlearn',
      resetUrl,
    );

    if (!emailSent) {
      if (process.env.NODE_ENV !== 'production') {
        this.logger.log(`[DEV Password Reset] ${user.email} -> ${resetUrl}`);
        return {
          sent: true,
          messageVi: genericMessage,
          devResetUrl: resetUrl,
        };
      }
      this.logger.warn(
        `RESEND_API_KEY chưa được cấu hình — chưa gửi được email đặt lại mật khẩu cho ${user.email}`,
      );
    }

    return { sent: true, messageVi: genericMessage };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = createHash('sha256')
      .update(dto.token.trim())
      .digest('hex');

    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true } } },
    });

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException(
        'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    this.failedLogins.delete(record.user.email.toLowerCase());
    return {
      reset: true,
      messageVi:
        'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.',
    };
  }

  private async sendResetEmail(
    toEmail: string,
    userName: string,
    resetUrl: string,
  ): Promise<boolean> {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) return false;

    const from =
      process.env.MAIL_FROM?.trim() || 'ELlearn IELTS <onboarding@resend.dev>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [toEmail],
          subject: 'Đặt lại mật khẩu tài khoản ELlearn IELTS',
          html: `
            <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#f7f4ec;border:1px solid #d5c7ad;border-radius:16px;color:#162032;">
              <h2 style="margin:0 0 12px;color:#1b365d;">Đặt lại mật khẩu ELlearn IELTS</h2>
              <p>Xin chào <strong>${userName}</strong>,</p>
              <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Bấm nút bên dưới để tạo mật khẩu mới (liên kết có hiệu lực trong <strong>30 phút</strong>):</p>
              <p style="margin:24px 0;text-align:center;">
                <a href="${resetUrl}" style="display:inline-block;background:#1b365d;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:bold;">
                  Đặt lại mật khẩu ngay
                </a>
              </p>
              <p style="font-size:12px;color:#556070;">Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này — mật khẩu của bạn vẫn an toàn.</p>
            </div>
          `,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        this.logger.warn(`Resend API HTTP ${res.status}`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.warn(`Resend API error: ${String(err)}`);
      return false;
    }
  }
}
