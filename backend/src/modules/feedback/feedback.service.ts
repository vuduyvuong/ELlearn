import { Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export const createFeedbackSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Email không hợp lệ',
    })
    .optional(),
  category: z
    .enum(['BUG', 'FEATURE', 'CONTENT', 'UI', 'OTHER'])
    .default('FEATURE'),
  rating: z.number().int().min(1).max(5).optional(),
  pageUrl: z.string().trim().max(300).optional(),
  message: z
    .string()
    .trim()
    .min(5, 'Vui lòng nhập nội dung góp ý ít nhất 5 ký tự')
    .max(3000),
});

export const updateFeedbackSchema = z.object({
  status: z.enum(['NEW', 'REVIEWED', 'RESOLVED']).optional(),
  adminNote: z.string().trim().max(1000).nullable().optional(),
});

export type CreateFeedbackDto = z.infer<typeof createFeedbackSchema>;
export type UpdateFeedbackDto = z.infer<typeof updateFeedbackSchema>;

function csvEscape(raw: string | number | null | undefined): string {
  const str = String(raw ?? '').replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateFeedbackDto, user?: AuthUser) {
    const record = await this.prisma.userFeedback.create({
      data: {
        userId: user?.id ?? null,
        name: dto.name?.trim() || user?.name || null,
        email: dto.email?.trim().toLowerCase() || user?.email || null,
        category: dto.category,
        rating: dto.rating ?? null,
        pageUrl: dto.pageUrl?.trim() || null,
        message: dto.message.trim(),
      },
    });
    return {
      id: record.id,
      status: record.status,
      createdAt: record.createdAt,
      messageVi:
        'Cảm ơn bạn đã gửi góp ý! Đội ngũ ELlearn đã ghi nhận và sẽ xem xét sớm nhất.',
    };
  }

  async listForAdmin(status?: string, category?: string) {
    const where: Record<string, string> = {};
    if (status && ['NEW', 'REVIEWED', 'RESOLVED'].includes(status)) {
      where.status = status;
    }
    if (
      category &&
      ['BUG', 'FEATURE', 'CONTENT', 'UI', 'OTHER'].includes(category)
    ) {
      where.category = category;
    }

    const [items, total, newCount, ratingAgg] = await Promise.all([
      this.prisma.userFeedback.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 500,
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      }),
      this.prisma.userFeedback.count(),
      this.prisma.userFeedback.count({ where: { status: 'NEW' } }),
      this.prisma.userFeedback.aggregate({
        _avg: { rating: true },
        where: { rating: { not: null } },
      }),
    ]);

    return {
      summary: {
        total,
        newCount,
        avgRating: ratingAgg._avg.rating
          ? Number(ratingAgg._avg.rating.toFixed(1))
          : null,
      },
      items,
    };
  }

  async updateForAdmin(id: string, dto: UpdateFeedbackDto) {
    const existing = await this.prisma.userFeedback.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy feedback');
    }
    return this.prisma.userFeedback.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.adminNote !== undefined ? { adminNote: dto.adminNote } : {}),
      },
    });
  }

  async removeForAdmin(id: string) {
    const existing = await this.prisma.userFeedback.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy feedback');
    }
    await this.prisma.userFeedback.delete({ where: { id } });
    return { deleted: true, id };
  }

  async exportForAdmin(format: 'csv' | 'json', status?: string) {
    const where: Record<string, string> = {};
    if (status && ['NEW', 'REVIEWED', 'RESOLVED'].includes(status)) {
      where.status = status;
    }

    const items = await this.prisma.userFeedback.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 2000,
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
    });

    const dateTag = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      return {
        filename: `ellearn-feedback-${dateTag}.json`,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            total: items.length,
            items,
          },
          null,
          2,
        ),
      };
    }

    const header = [
      'ID',
      'Thoi_Gian',
      'Trang_Thai',
      'Phan_Loai',
      'Danh_Gia_Sao',
      'Nguoi_Gui',
      'Email',
      'Trang_Nguon',
      'Noi_Dung_Gop_Y',
      'Ghi_Chu_Admin',
    ];

    const rows = items.map((item) => [
      csvEscape(item.id),
      csvEscape(item.createdAt.toISOString()),
      csvEscape(item.status),
      csvEscape(item.category),
      csvEscape(item.rating ?? ''),
      csvEscape(item.name || item.user?.name || 'Khach'),
      csvEscape(item.email || item.user?.email || ''),
      csvEscape(item.pageUrl || ''),
      csvEscape(item.message),
      csvEscape(item.adminNote || ''),
    ]);

    // UTF-8 BOM ensures Excel opens Vietnamese characters cleanly
    const csv = `\uFEFF${[header.join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
    return {
      filename: `ellearn-feedback-${dateTag}.csv`,
      contentType: 'text/csv; charset=utf-8',
      body: csv,
    };
  }
}
