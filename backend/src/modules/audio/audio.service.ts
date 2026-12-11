import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface SynthesizedAudio {
  buffer: Buffer;
  contentType: 'audio/wav' | 'audio/mpeg';
}

export type AudioLang = 'en-GB' | 'en-US' | 'vi';
export type TtsStyle = 'neutral' | 'coach';

function wrapPcm16AsWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function sanitizeTtsText(rawText: string): string {
  return rawText
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[*_`~#|]/g, ' ')
    .replace(/[→↔⇒]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420);
}

@Injectable()
export class AudioService implements OnModuleDestroy {
  private readonly logger = new Logger(AudioService.name);
  private readonly cache = new Map<string, SynthesizedAudio>();
  private readonly inflight = new Map<
    string,
    Promise<SynthesizedAudio | null>
  >();
  private readonly maxCacheEntries: number;
  private edgeCooldownByLang: Record<AudioLang, number> = {
    'en-GB': 0,
    'en-US': 0,
    vi: 0,
  };
  private readonly geminiCooldownByModel = new Map<string, number>();
  private readonly edgeClients = new Map<string, MsEdgeTTS>();
  private readonly edgeQueues = new Map<string, Promise<unknown>>();

  constructor() {
    const rawMax = Number(process.env.AUDIO_CACHE_MAX_ENTRIES);
    const defaultMax = process.env.NODE_ENV === 'production' ? 80 : 800;
    this.maxCacheEntries =
      Number.isFinite(rawMax) && rawMax >= 0 ? Math.floor(rawMax) : defaultMax;
  }

  onModuleDestroy(): void {
    for (const client of this.edgeClients.values()) {
      try {
        client.close();
      } catch {
        // ignore
      }
    }
    this.edgeClients.clear();
  }

  async synthesizeSpeech(
    rawText: string,
    lang: AudioLang = 'en-GB',
    gender: 'female' | 'male' = 'female',
    style: TtsStyle = 'neutral',
  ): Promise<SynthesizedAudio | null> {
    const clean = sanitizeTtsText(rawText);
    if (!clean) return null;

    const cacheKey = `${lang}:${gender}:${style}:${clean}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cached);
      return cached;
    }

    const existing = this.inflight.get(cacheKey);
    if (existing) return existing;

    const promise = this.performSynthesis(
      clean,
      lang,
      gender,
      style,
      cacheKey,
    ).finally(() => {
      this.inflight.delete(cacheKey);
    });
    this.inflight.set(cacheKey, promise);
    return promise;
  }

  private async performSynthesis(
    clean: string,
    lang: AudioLang,
    gender: 'female' | 'male',
    style: TtsStyle,
    cacheKey: string,
  ): Promise<SynthesizedAudio | null> {
    if (style === 'coach' && lang === 'vi') {
      const gemini = await this.tryGeminiTts(clean, gender, style);
      if (gemini) {
        this.storeCache(cacheKey, gemini);
        return gemini;
      }
    }

    const edge = await this.tryEdgeNeuralTts(clean, lang, gender, style);
    if (edge) {
      this.storeCache(cacheKey, edge);
      return edge;
    }

    if (!(style === 'coach' && lang === 'vi')) {
      const geminiBackup = await this.tryGeminiTts(clean, gender, style);
      if (geminiBackup) {
        this.storeCache(cacheKey, geminiBackup);
        return geminiBackup;
      }
    }

    const google = await this.tryGoogleTranslateTts(clean, lang);
    if (google) {
      this.storeCache(cacheKey, google);
      return google;
    }

    return null;
  }

  private enqueueEdgeTask<T>(
    voice: string,
    task: () => Promise<T>,
  ): Promise<T> {
    const prev = this.edgeQueues.get(voice) ?? Promise.resolve();
    const run = prev.catch(() => undefined).then(task);
    const tail = run.finally(() => {
      if (this.edgeQueues.get(voice) === tail) {
        this.edgeQueues.delete(voice);
      }
    });
    this.edgeQueues.set(voice, tail);
    return run;
  }

  private resetEdgeClient(voice: string): void {
    const old = this.edgeClients.get(voice);
    if (old) {
      try {
        old.close();
      } catch {
        // ignore
      }
      this.edgeClients.delete(voice);
    }
  }

  private resolveEdgeVoice(lang: AudioLang, gender: 'female' | 'male'): string {
    if (lang === 'vi') {
      return gender === 'male' ? 'vi-VN-NamMinhNeural' : 'vi-VN-HoaiMyNeural';
    }
    if (lang === 'en-US') {
      return gender === 'male' ? 'en-US-GuyNeural' : 'en-US-JennyNeural';
    }
    return gender === 'male' ? 'en-GB-RyanNeural' : 'en-GB-SoniaNeural';
  }

  private async tryEdgeNeuralTts(
    clean: string,
    lang: AudioLang,
    gender: 'female' | 'male',
    style: TtsStyle,
  ): Promise<SynthesizedAudio | null> {
    if (Date.now() < this.edgeCooldownByLang[lang]) return null;

    const voice = this.resolveEdgeVoice(lang, gender);
    const prosody =
      style === 'coach'
        ? { pitch: '+4%', rate: '+2%' }
        : { pitch: '0%', rate: '0%' };

    return this.enqueueEdgeTask(voice, async () => {
      for (let attempt = 1; attempt <= 2; attempt++) {
        let client = this.edgeClients.get(voice);
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          if (!client) {
            client = new MsEdgeTTS({
              enableLogger: false,
              connectionTimeoutMs: 3_500,
              synthesisTimeoutMs: 4_000,
            });
            this.edgeClients.set(voice, client);
          }

          const activeClient = client;
          const streamBuf = await Promise.race([
            (async () => {
              await activeClient.setMetadata(
                voice,
                OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
              );
              const safeText = clean.replace(/[<>&]/g, ' ');
              const { audioStream } = activeClient.toStream(safeText, prosody);
              const chunks: Buffer[] = [];
              for await (const rawChunk of audioStream as AsyncIterable<Uint8Array>) {
                chunks.push(Buffer.from(rawChunk));
              }
              return Buffer.concat(chunks);
            })(),
            new Promise<null>((resolve) => {
              timer = setTimeout(() => resolve(null), 4_200);
            }),
          ]);

          if (streamBuf && streamBuf.byteLength >= 256) {
            return { buffer: streamBuf, contentType: 'audio/mpeg' };
          }
          this.resetEdgeClient(voice);
        } catch (err) {
          this.resetEdgeClient(voice);
          if (attempt === 2) {
            this.edgeCooldownByLang[lang] = Date.now() + 12_000;
            this.logger.warn(
              `Edge Neural TTS (${voice}) fallback: ${String(err)}`,
            );
          }
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
      this.edgeCooldownByLang[lang] = Date.now() + 12_000;
      return null;
    });
  }

  private async tryGoogleTranslateTts(
    clean: string,
    lang: AudioLang,
  ): Promise<SynthesizedAudio | null> {
    const tl = lang === 'vi' ? 'vi' : lang === 'en-US' ? 'en-US' : 'en-GB';
    try {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodeURIComponent(clean.slice(0, 200))}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: 'https://translate.google.com/',
        },
        signal: AbortSignal.timeout(4_000),
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.byteLength >= 256) {
          return { buffer: buf, contentType: 'audio/mpeg' };
        }
      }
    } catch {
      // ignore fallback error
    }
    return null;
  }

  private async tryGeminiTts(
    clean: string,
    gender: 'female' | 'male',
    style: TtsStyle,
  ): Promise<SynthesizedAudio | null> {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) return null;

    const candidateModels = Array.from(
      new Set([
        ...(process.env.GEMINI_TTS_MODEL?.trim()
          ? [process.env.GEMINI_TTS_MODEL.trim()]
          : []),
        'gemini-2.5-flash-preview-tts',
      ]),
    );
    const voiceName =
      gender === 'male' ? 'Puck' : style === 'coach' ? 'Aoede' : 'Kore';

    for (const model of candidateModels) {
      if (Date.now() < (this.geminiCooldownByModel.get(model) ?? 0)) continue;
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: clean }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName } },
                },
              },
            }),
            signal: AbortSignal.timeout(8_500),
          },
        );
        if (res.status === 429 || res.status === 403) {
          this.geminiCooldownByModel.set(model, Date.now() + 45_000);
          continue;
        }
        if (!res.ok) continue;

        const json = (await res.json()) as {
          candidates?: {
            content?: { parts?: { inlineData?: { data?: string } }[] };
          }[];
        };
        const data =
          json.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!data) continue;
        const rawBuf = Buffer.from(data, 'base64');
        if (rawBuf.byteLength < 256) continue;
        const isRiff =
          rawBuf.byteLength >= 12 &&
          rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
        return {
          buffer: isRiff ? rawBuf : wrapPcm16AsWav(rawBuf, 24000),
          contentType: 'audio/wav',
        };
      } catch {
        // fallback
      }
    }
    return null;
  }

  private storeCache(key: string, audio: SynthesizedAudio): void {
    if (this.maxCacheEntries <= 0) return;
    while (this.cache.size >= this.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value as string | undefined;
      if (!oldestKey) break;
      this.cache.delete(oldestKey);
    }
    this.cache.set(key, audio);
  }
}
