import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppCacheModule } from './common/cache/cache.module';
import { RedisModule } from './common/redis/redis.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AudioModule } from './modules/audio/audio.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { GrammarModule } from './modules/grammar/grammar.module';
import { LessonsModule } from './modules/lessons/lessons.module';
import { PhonicsModule } from './modules/phonics/phonics.module';
import { ProgressModule } from './modules/progress/progress.module';
import { ReadingModule } from './modules/reading/reading.module';
import { SearchModule } from './modules/search/search.module';
import { SrsModule } from './modules/srs/srs.module';
import { TestsModule } from './modules/tests/tests.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { VocabularyModule } from './modules/vocabulary/vocabulary.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    RedisModule,
    AppCacheModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    LessonsModule,
    VocabularyModule,
    PhonicsModule,
    GrammarModule,
    ReadingModule,
    SearchModule,
    SrsModule,
    TestsModule,
    ProgressModule,
    UploadsModule,
    AdminModule,
    AiModule,
    AudioModule,
    BillingModule,
    FeedbackModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
