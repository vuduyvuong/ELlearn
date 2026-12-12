import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { extractClientIp } from '../../common/security/security.middleware';
import {
  aiChatSchema,
  aiListeningGenerateSchema,
  aiRemedialDrillSchema,
  AiService,
  aiTranslateImageSchema,
  aiVoiceRoleplaySchema,
  updateAiProfileSchema,
} from './ai.service';
import type {
  AiChatDto,
  AiListeningGenerateDto,
  AiRemedialDrillDto,
  AiTranslateImageDto,
  AiVoiceRoleplayDto,
  UpdateAiProfileDto,
} from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('roleplay-scenarios')
  roleplayScenarios() {
    return this.aiService.getRoleplayScenarios();
  }

  @UseGuards(JwtAuthGuard)
  @Get('weaknesses')
  weaknesses(@CurrentUser() user: AuthUser) {
    return this.aiService.getWeaknesses(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('remedial-drill')
  remedialDrill(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(aiRemedialDrillSchema))
    dto: AiRemedialDrillDto,
  ) {
    return this.aiService.buildRemedialDrill(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('listening-generate')
  listeningGenerate(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(aiListeningGenerateSchema))
    dto: AiListeningGenerateDto,
  ) {
    return this.aiService.generateListening(dto, user);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('quota')
  quota(@CurrentUser() user: AuthUser | undefined, @Req() req: Request) {
    return this.aiService.getQuotaStatus(user, extractClientIp(req));
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('chat')
  chat(
    @CurrentUser() user: AuthUser | undefined,
    @Body(new ZodValidationPipe(aiChatSchema)) dto: AiChatDto,
    @Req() req: Request,
  ) {
    return this.aiService.chat(dto, user, extractClientIp(req));
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('chat/stream')
  chatStream(
    @CurrentUser() user: AuthUser | undefined,
    @Body(new ZodValidationPipe(aiChatSchema)) dto: AiChatDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.aiService.chatStream(dto, res, user, extractClientIp(req));
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('translate-image')
  translateImage(
    @CurrentUser() user: AuthUser | undefined,
    @Body(new ZodValidationPipe(aiTranslateImageSchema))
    dto: AiTranslateImageDto,
    @Req() req: Request,
  ) {
    return this.aiService.translateImage(dto, user, extractClientIp(req));
  }

  @UseGuards(JwtAuthGuard)
  @Post('voice-roleplay')
  voiceRoleplay(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(aiVoiceRoleplaySchema)) dto: AiVoiceRoleplayDto,
  ) {
    return this.aiService.voiceRoleplay(dto, user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@CurrentUser() user: AuthUser) {
    return this.aiService.getAiProfile(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateAiProfileSchema))
    dto: UpdateAiProfileDto,
  ) {
    return this.aiService.updateAiProfile(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('profile')
  clearProfile(@CurrentUser() user: AuthUser) {
    return this.aiService.clearAiProfile(user.id);
  }
}
