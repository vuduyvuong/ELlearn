import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((result: T): ApiResponse<T> => {
        if (
          typeof result === 'object' &&
          result !== null &&
          'data' in result &&
          Object.keys(result as object).every(
            (k) => k === 'data' || k === 'meta',
          )
        ) {
          return result as unknown as ApiResponse<T>;
        }
        return { data: result };
      }),
    );
  }
}
