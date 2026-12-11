import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PlanTier, SubscriptionStatus } from '@prisma/client';
import { z } from 'zod';
import { timingSafeCompare } from '../../common/security/security.util';
import { isProBillingEnabled } from '../../common/utils/access';
import { PrismaService } from '../../prisma/prisma.service';

export const PRO_PLANS = [
  {
    code: 'PRO_MONTHLY' as const,
    name: 'ELlearn Pro 1 Tháng',
    priceVnd: 119_000,
    durationDays: 30,
    features: [
      'Mở khóa trọn bộ lộ trình IELTS Foundation → Band 8.0+',
      'Không giới hạn AI Listening Studio & Coach Oliver Voice Roleplay',
      'Full IELTS Mock Tests & Đề thi Thích ứng Adaptive không giới hạn',
      'Phân tích điểm yếu FSRS & lộ trình 120 phút/ngày cá nhân hóa',
    ],
  },
  {
    code: 'PRO_YEARLY' as const,
    name: 'ELlearn Pro 1 Năm',
    priceVnd: 899_000,
    durationDays: 365,
    badge: 'Tiết kiệm 37%',
    features: [
      'Toàn bộ quyền lợi ELlearn Pro trong 365 ngày',
      'Trọn bộ 44 âm IPA, 30 Gốc từ Latin–Hy Lạp & 40 Phrasal Verbs học thuật',
      'Ưu tiên hạn mức 300 lượt Coach Oliver AI mỗi ngày',
    ],
  },
  {
    code: 'PRO_LIFETIME' as const,
    name: 'ELlearn Pro Trọn Đời',
    priceVnd: 1_690_000,
    durationDays: null,
    badge: 'Giá trị nhất',
    features: [
      'Thanh toán 1 lần, sở hữu vĩnh viễn không cần gia hạn',
      'Cập nhật miễn phí toàn bộ bài đọc Reading & đề thi thử IELTS mới',
      'Huy hiệu Oxford Fellow trọn đời trên hồ sơ',
    ],
  },
];

export const checkoutSchema = z.object({
  planCode: z.enum(['PRO_MONTHLY', 'PRO_YEARLY', 'PRO_LIFETIME']),
  paymentMethod: z.enum(['VIETQR', 'MOMO', 'CARD']).default('VIETQR'),
  acceptedTerms: z.boolean().optional(),
  note: z.string().max(200).optional(),
});

export const sepayWebhookSchema = z.object({
  id: z.union([z.number(), z.string()]).transform((v) => String(v).trim()),
  content: z.string().max(2000).default(''),
  transferType: z.string().max(16).default('in'),
  transferAmount: z.coerce.number().nonnegative(),
  gateway: z.string().max(100).optional(),
  referenceCode: z.string().max(128).nullable().optional(),
});

export type CheckoutDto = z.infer<typeof checkoutSchema>;
export type SepayWebhookDto = z.infer<typeof sepayWebhookSchema>;

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  getConfig() {
    return {
      proPaymentsEnabled: isProBillingEnabled(),
      freeLaunchNoticeVi:
        'Hiện ELlearn IELTS đang mở học miễn phí toàn bộ lộ trình Foundation → Band 8.0+ cho tài khoản đã đăng ký.',
    };
  }

  getPlans() {
    return PRO_PLANS;
  }

  getDonateInfo() {
    const bankCode = (
      process.env.DONATE_BANK_CODE ||
      process.env.SEPAY_BANK_CODE ||
      'MB'
    ).trim();
    const accountNo = (
      process.env.DONATE_ACCOUNT_NUMBER ||
      process.env.SEPAY_ACCOUNT_NUMBER ||
      '0832102159'
    ).trim();
    const accountName = (
      process.env.DONATE_ACCOUNT_NAME ||
      process.env.SEPAY_ACCOUNT_NAME ||
      'CHU TAI KHOAN ELLEARN'
    ).trim();
    const defaultMessage = (
      process.env.DONATE_MESSAGE || 'Ung ho phat trien ELlearn IELTS'
    ).trim();

    return {
      donateEnabled: process.env.DONATE_ENABLED !== 'false',
      proPaymentsEnabled: isProBillingEnabled(),
      bankCode,
      accountNo,
      accountName,
      defaultMessage,
      presets: [
        {
          id: 'coffee',
          label: '1 ly cà phê sáng',
          amountVnd: 25_000,
          description: 'Tiếp thêm năng lượng viết bài học & sửa bug',
        },
        {
          id: 'tea',
          label: 'Ấm trà Oxford',
          amountVnd: 50_000,
          description: 'Hỗ trợ duy trì tên miền & server hàng tháng',
        },
        {
          id: 'ai_quota',
          label: 'Tài trợ AI & Audio',
          amountVnd: 100_000,
          description: 'Mở rộng quota Coach Oliver AI & giọng đọc UK/US',
        },
        {
          id: 'patron',
          label: 'Nhà bảo trợ ELlearn',
          amountVnd: 200_000,
          description: 'Đồng hành phát triển thêm đề thi & tính năng mới',
        },
      ],
    };
  }

  async getStatus(userId: string) {
    const [user, orders] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, plan: true, proExpiresAt: true },
      }),
      this.prisma.subscriptionOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);
    return {
      plan: user?.plan ?? PlanTier.FREE,
      proExpiresAt: user?.proExpiresAt ?? null,
      proPaymentsEnabled: isProBillingEnabled(),
      orders,
    };
  }

  async createCheckout(userId: string, dto: CheckoutDto) {
    if (!isProBillingEnabled()) {
      throw new ForbiddenException(
        'Cổng thanh toán Pro đang tạm khóa trong giai đoạn mở học miễn phí toàn bộ IELTS Foundation → Band 8.0+.',
      );
    }
    if (dto.acceptedTerms === false) {
      throw new BadRequestException(
        'Vui lòng đồng ý Điều khoản dịch vụ trước khi tạo mã thanh toán',
      );
    }
    const plan = PRO_PLANS.find((p) => p.code === dto.planCode);
    if (!plan) throw new BadRequestException('Gói Pro không hợp lệ');

    const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const transferCode = `ELLEARN-${randomCode}`;

    const order = await this.prisma.subscriptionOrder.create({
      data: {
        userId,
        planCode: plan.code,
        amountVnd: plan.priceVnd,
        paymentMethod: dto.paymentMethod,
        status: SubscriptionStatus.PENDING,
        transferCode,
        note: dto.note?.trim() || null,
      },
    });

    const bankCode = process.env.SEPAY_BANK_CODE || 'MB';
    const accountNo = process.env.SEPAY_ACCOUNT_NUMBER || '0832102159';
    const accountName =
      process.env.SEPAY_ACCOUNT_NAME || 'CHU TAI KHOAN ELLEARN PRO';

    return {
      order,
      paymentInfo: {
        bankCode,
        accountNo,
        accountName,
        amountVnd: plan.priceVnd,
        transferCode,
        qrUrl: `https://img.vietqr.io/image/${bankCode}-${accountNo}-compact2.png?amount=${plan.priceVnd}&addInfo=${encodeURIComponent(transferCode)}&accountName=${encodeURIComponent(accountName)}`,
      },
    };
  }

  async cancelOrder(userId: string, orderId: string) {
    const order = await this.prisma.subscriptionOrder.findUnique({
      where: { id: orderId },
    });
    if (!order || order.userId !== userId) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.status !== SubscriptionStatus.PENDING) {
      throw new BadRequestException('Chỉ có thể hủy đơn đang chờ thanh toán');
    }
    return this.prisma.subscriptionOrder.update({
      where: { id: orderId },
      data: { status: SubscriptionStatus.CANCELLED },
    });
  }

  async handleSepayWebhook(dto: SepayWebhookDto, secret?: string) {
    const expected = process.env.SEPAY_WEBHOOK_SECRET?.trim();
    if (!expected || !secret || !timingSafeCompare(secret, expected)) {
      throw new UnauthorizedException('Webhook secret không hợp lệ');
    }
    if (dto.transferType.toLowerCase() !== 'in') {
      return { ignored: true };
    }
    const match = dto.content.toUpperCase().match(/ELLEARN-?([A-Z0-9]{4,12})/);
    if (!match) return { ignored: true };

    const code = `ELLEARN-${match[1]}`;
    const order = await this.prisma.subscriptionOrder.findUnique({
      where: { transferCode: code },
    });
    if (!order || order.status === SubscriptionStatus.ACTIVE) {
      return { handled: false };
    }
    if (dto.transferAmount < order.amountVnd) {
      return { handled: false, reason: 'INSUFFICIENT_AMOUNT' };
    }

    const plan = PRO_PLANS.find((p) => p.code === order.planCode);
    const proExpiresAt = plan?.durationDays
      ? new Date(Date.now() + plan.durationDays * 86_400_000)
      : null;

    await this.prisma.$transaction([
      this.prisma.subscriptionOrder.update({
        where: { id: order.id },
        data: {
          status: SubscriptionStatus.ACTIVE,
          sepayTransactionId: dto.id,
          gateway: dto.gateway ?? null,
          referenceCode: dto.referenceCode ?? null,
          paidAt: new Date(),
        },
      }),
      this.prisma.user.update({
        where: { id: order.userId },
        data: { plan: PlanTier.PRO, proExpiresAt },
      }),
    ]);

    return { handled: true, orderId: order.id };
  }
}
