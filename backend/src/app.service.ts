import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'ELlearn IELTS API v1 — Foundation to Band 8.0+';
  }
}
