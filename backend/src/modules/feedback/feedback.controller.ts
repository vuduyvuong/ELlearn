import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  createFeedbackSchema,
  FeedbackService,
  updateFeedbackSchema,
} from './feedback.service';
import type { CreateFeedbackDto, UpdateFeedbackDto } from './feedback.service';

@Controller()
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Post('feedback')
  submit(
    @Body(new ZodValidationPipe(createFeedbackSchema)) dto: CreateFeedbackDto,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.feedbackService.create(dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/feedback')
  listAdmin(
    @Query('status') status?: string,
    @Query('category') category?: string,
  ) {
    return this.feedbackService.listForAdmin(status, category);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/feedback/export')
  async exportAdmin(
    @Res() res: Response,
    @Query('format') format = 'csv',
    @Query('status') status?: string,
  ) {
    const safeFormat = format === 'json' ? 'json' : 'csv';
    const file = await this.feedbackService.exportForAdmin(safeFormat, status);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename}"`,
    );
    res.send(file.body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch('admin/feedback/:id')
  updateAdmin(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFeedbackSchema)) dto: UpdateFeedbackDto,
  ) {
    return this.feedbackService.updateForAdmin(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('admin/feedback/:id')
  deleteAdmin(@Param('id') id: string) {
    return this.feedbackService.removeForAdmin(id);
  }
}
