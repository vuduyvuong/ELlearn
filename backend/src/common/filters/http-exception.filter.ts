import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

const apiErrorMetrics = {
  total4xx: 0,
  total5xx: 0,
  lastErrorAt: null as string | null,
};

export function getApiErrorMetrics() {
  return { ...apiErrorMetrics };
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau';
    let code = 'INTERNAL_ERROR';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const resObj = body as Record<string, unknown>;
        message = Array.isArray(resObj.message)
          ? resObj.message.join('; ')
          : typeof resObj.message === 'string'
            ? resObj.message
            : message;
        code =
          typeof resObj.code === 'string'
            ? resObj.code
            : this.mapStatusToCode(statusCode);
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          statusCode = HttpStatus.CONFLICT;
          message = 'Dữ liệu đã tồn tại';
          code = 'DUPLICATE_ENTRY';
          break;
        case 'P2025':
          statusCode = HttpStatus.NOT_FOUND;
          message = 'Không tìm thấy dữ liệu yêu cầu';
          code = 'NOT_FOUND';
          break;
        case 'P2003':
          statusCode = HttpStatus.BAD_REQUEST;
          message = 'Dữ liệu tham chiếu không hợp lệ';
          code = 'INVALID_REFERENCE';
          break;
        default:
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'DATABASE_ERROR';
      }
      this.logger.warn(`Prisma error ${exception.code}: ${exception.message}`);
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    const numericStatus = Number(statusCode);
    if (numericStatus >= 500) {
      apiErrorMetrics.total5xx += 1;
      apiErrorMetrics.lastErrorAt = new Date().toISOString();
    } else if (numericStatus >= 400) {
      apiErrorMetrics.total4xx += 1;
      apiErrorMetrics.lastErrorAt = new Date().toISOString();
    }

    response.status(statusCode).json({
      statusCode,
      message,
      code,
    });
  }

  private mapStatusToCode(status: number): string {
    switch (status) {
      case Number(HttpStatus.BAD_REQUEST):
        return 'BAD_REQUEST';
      case Number(HttpStatus.UNAUTHORIZED):
        return 'UNAUTHORIZED';
      case Number(HttpStatus.FORBIDDEN):
        return 'FORBIDDEN';
      case Number(HttpStatus.NOT_FOUND):
        return 'NOT_FOUND';
      case Number(HttpStatus.CONFLICT):
        return 'CONFLICT';
      default:
        return 'HTTP_ERROR';
    }
  }
}
