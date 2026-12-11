import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AudioService, type AudioLang, type TtsStyle } from './audio.service';

@Controller('audio')
export class AudioController {
  constructor(private readonly audioService: AudioService) {}

  @Get('tts')
  async tts(
    @Query('text') text = '',
    @Query('lang') rawLang = 'en-GB',
    @Query('gender') rawGender = 'female',
    @Query('style') rawStyle = 'neutral',
    @Res() res: Response,
  ) {
    const clean = text.trim();
    if (!clean) {
      throw new BadRequestException('Thiếu nội dung text cần đọc');
    }

    const lang: AudioLang =
      rawLang === 'vi'
        ? 'vi'
        : rawLang === 'en-US' || rawLang === 'us'
          ? 'en-US'
          : 'en-GB';
    const gender: 'female' | 'male' = rawGender === 'male' ? 'male' : 'female';
    const style: TtsStyle = rawStyle === 'coach' ? 'coach' : 'neutral';

    const synthesized = await this.audioService.synthesizeSpeech(
      clean,
      lang,
      gender,
      style,
    );

    if (!synthesized) {
      res.status(204).end();
      return;
    }

    res.setHeader('Content-Type', synthesized.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(synthesized.buffer);
  }
}
