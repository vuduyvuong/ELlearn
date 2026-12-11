import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  BillingService,
  checkoutSchema,
  sepayWebhookSchema,
} from './billing.service';
import type { CheckoutDto, SepayWebhookDto } from './billing.service';

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('config')
  config() {
    return this.billingService.getConfig();
  }

  @Get('plans')
  plans() {
    return this.billingService.getPlans();
  }

  @Get('donate')
  donate() {
    return this.billingService.getDonateInfo();
  }

  @UseGuards(JwtAuthGuard)
  @Get('status')
  status(@CurrentUser() user: AuthUser) {
    return this.billingService.getStatus(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  checkout(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(checkoutSchema)) dto: CheckoutDto,
  ) {
    return this.billingService.createCheckout(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('orders/:id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.billingService.cancelOrder(user.id, id);
  }

  @Post('webhook/sepay')
  sepayWebhook(
    @Body(new ZodValidationPipe(sepayWebhookSchema)) dto: SepayWebhookDto,
    @Headers('x-webhook-secret') secret?: string,
  ) {
    return this.billingService.handleSepayWebhook(dto, secret);
  }
}
