-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('FREE', 'PRO');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('PENDING', 'ACTIVE', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ExerciseType" AS ENUM ('CHOICE', 'FILL_BLANK');

-- CreateEnum
CREATE TYPE "IeltsLevel" AS ENUM ('FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8');

-- CreateEnum
CREATE TYPE "ProgressStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "TestType" AS ENUM ('VOCAB', 'GRAMMAR', 'PHONICS', 'LISTENING', 'READING', 'MOCK_IELTS');

-- CreateEnum
CREATE TYPE "PhonicsCategory" AS ENUM ('MONOPHTHONG', 'DIPHTHONG', 'CONSONANT_VOICED', 'CONSONANT_UNVOICED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "name" TEXT,
    "age" INTEGER,
    "location" TEXT,
    "hometown" TEXT,
    "aiMemoryNote" TEXT,
    "avatarUrl" TEXT,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "plan" "PlanTier" NOT NULL DEFAULT 'FREE',
    "proExpiresAt" TIMESTAMP(3),
    "ieltsLevel" "IeltsLevel" NOT NULL DEFAULT 'FOUNDATION',
    "streakDays" INTEGER NOT NULL DEFAULT 0,
    "lastStudyDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planCode" TEXT NOT NULL,
    "amountVnd" INTEGER NOT NULL,
    "paymentMethod" TEXT NOT NULL DEFAULT 'VIETQR',
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "transferCode" TEXT NOT NULL,
    "sepayTransactionId" TEXT,
    "gateway" TEXT,
    "referenceCode" TEXT,
    "note" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "level" "IeltsLevel" NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "content" JSONB NOT NULL,
    "audioUrl" TEXT,
    "isPro" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vocabulary" (
    "id" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "phoneticUk" TEXT NOT NULL,
    "phoneticUs" TEXT,
    "partOfSpeech" TEXT NOT NULL DEFAULT 'noun',
    "cefrTag" TEXT,
    "stressPattern" TEXT,
    "wordFamily" TEXT,
    "collocations" TEXT,
    "meaningVi" TEXT NOT NULL,
    "exampleEn" TEXT,
    "exampleVi" TEXT,
    "audioUrl" TEXT,
    "level" "IeltsLevel" NOT NULL DEFAULT 'FOUNDATION',
    "lessonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vocabulary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhonicsSymbol" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" "PhonicsCategory" NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "articulationVi" TEXT NOT NULL,
    "mouthPositionVi" TEXT NOT NULL,
    "vietnameseTrapVi" TEXT NOT NULL,
    "spellings" JSONB NOT NULL,
    "examples" JSONB NOT NULL,
    "minimalPairs" JSONB NOT NULL,
    "mnemonicVi" TEXT,
    "level" "IeltsLevel" NOT NULL DEFAULT 'FOUNDATION',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PhonicsSymbol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WordRoot" (
    "id" TEXT NOT NULL,
    "root" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "meaningVi" TEXT NOT NULL,
    "meaningEn" TEXT NOT NULL,
    "derivatives" JSONB NOT NULL,
    "ieltsTipVi" TEXT NOT NULL,
    "mnemonicVi" TEXT,
    "level" "IeltsLevel" NOT NULL DEFAULT 'BAND_5',
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WordRoot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhrasalVerb" (
    "id" TEXT NOT NULL,
    "phrase" TEXT NOT NULL,
    "phonetic" TEXT,
    "meaningVi" TEXT NOT NULL,
    "academicSynonym" TEXT,
    "separable" BOOLEAN NOT NULL DEFAULT false,
    "registerNote" TEXT,
    "exampleEn" TEXT NOT NULL,
    "exampleVi" TEXT NOT NULL,
    "commonMistakeVi" TEXT,
    "topic" TEXT NOT NULL DEFAULT 'General',
    "level" "IeltsLevel" NOT NULL DEFAULT 'BAND_5',
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PhrasalVerb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Grammar" (
    "id" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "meaningVi" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "structure" TEXT,
    "examples" JSONB NOT NULL,
    "level" "IeltsLevel" NOT NULL DEFAULT 'FOUNDATION',
    "isPro" BOOLEAN NOT NULL DEFAULT false,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "lessonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Grammar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrammarExercise" (
    "id" TEXT NOT NULL,
    "grammarId" TEXT NOT NULL,
    "type" "ExerciseType" NOT NULL DEFAULT 'CHOICE',
    "prompt" TEXT NOT NULL,
    "hint" TEXT,
    "options" JSONB NOT NULL,
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrammarExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Test" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "level" "IeltsLevel" NOT NULL DEFAULT 'FOUNDATION',
    "type" "TestType" NOT NULL DEFAULT 'VOCAB',
    "timeLimit" INTEGER NOT NULL DEFAULT 600,
    "isPro" BOOLEAN NOT NULL DEFAULT false,
    "lessonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "promptContext" TEXT,
    "options" JSONB NOT NULL,
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT,
    "order" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "totalQuestions" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "status" "ProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SrsCard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "vocabId" TEXT NOT NULL,
    "ease" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "interval" INTEGER NOT NULL DEFAULT 1,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "stability" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "state" TEXT NOT NULL DEFAULT 'NEW',
    "reps" INTEGER NOT NULL DEFAULT 0,
    "dueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReviewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SrsCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReadingPassage" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "level" "IeltsLevel" NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "lengthType" TEXT NOT NULL DEFAULT 'MEDIUM',
    "title" TEXT NOT NULL,
    "titleVi" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL DEFAULT 6,
    "wordCount" INTEGER NOT NULL,
    "contentEn" TEXT NOT NULL,
    "paragraphsVi" JSONB NOT NULL,
    "vocabNotes" JSONB NOT NULL,
    "grammarNotes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReadingPassage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReadingQuestion" (
    "id" TEXT NOT NULL,
    "passageId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "questionEn" TEXT NOT NULL,
    "questionVi" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctIndex" INTEGER NOT NULL,
    "explanationVi" TEXT NOT NULL,
    "evidenceQuote" TEXT NOT NULL,

    CONSTRAINT "ReadingQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranslationSet" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "level" "IeltsLevel" NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "targetGrammar" JSONB NOT NULL,
    "coreVocab" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TranslationSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranslationItem" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "vietnamesePrompt" TEXT NOT NULL,
    "contextNote" TEXT NOT NULL,
    "focusGrammar" TEXT NOT NULL,
    "hintVocab" JSONB NOT NULL,
    "sampleAnswers" JSONB NOT NULL,
    "keyTokens" JSONB NOT NULL,
    "breakdown" JSONB NOT NULL,
    "explanationVi" TEXT NOT NULL,

    CONSTRAINT "TranslationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPracticeAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "userAnswer" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPracticeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionOrder_transferCode_key" ON "SubscriptionOrder"("transferCode");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionOrder_sepayTransactionId_key" ON "SubscriptionOrder"("sepayTransactionId");

-- CreateIndex
CREATE INDEX "SubscriptionOrder_userId_createdAt_idx" ON "SubscriptionOrder"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SubscriptionOrder_status_idx" ON "SubscriptionOrder"("status");

-- CreateIndex
CREATE INDEX "SubscriptionOrder_createdAt_idx" ON "SubscriptionOrder"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "Course"("slug");

-- CreateIndex
CREATE INDEX "Course_level_order_idx" ON "Course"("level", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Lesson_slug_key" ON "Lesson"("slug");

-- CreateIndex
CREATE INDEX "Lesson_courseId_order_idx" ON "Lesson"("courseId", "order");

-- CreateIndex
CREATE INDEX "Vocabulary_word_idx" ON "Vocabulary"("word");

-- CreateIndex
CREATE INDEX "Vocabulary_phoneticUk_idx" ON "Vocabulary"("phoneticUk");

-- CreateIndex
CREATE INDEX "Vocabulary_level_idx" ON "Vocabulary"("level");

-- CreateIndex
CREATE INDEX "Vocabulary_lessonId_idx" ON "Vocabulary"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "Vocabulary_lessonId_word_key" ON "Vocabulary"("lessonId", "word");

-- CreateIndex
CREATE UNIQUE INDEX "PhonicsSymbol_symbol_key" ON "PhonicsSymbol"("symbol");

-- CreateIndex
CREATE INDEX "PhonicsSymbol_category_orderIndex_idx" ON "PhonicsSymbol"("category", "orderIndex");

-- CreateIndex
CREATE INDEX "PhonicsSymbol_level_idx" ON "PhonicsSymbol"("level");

-- CreateIndex
CREATE UNIQUE INDEX "WordRoot_root_key" ON "WordRoot"("root");

-- CreateIndex
CREATE INDEX "WordRoot_level_orderIndex_idx" ON "WordRoot"("level", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "PhrasalVerb_phrase_key" ON "PhrasalVerb"("phrase");

-- CreateIndex
CREATE INDEX "PhrasalVerb_level_orderIndex_idx" ON "PhrasalVerb"("level", "orderIndex");

-- CreateIndex
CREATE INDEX "PhrasalVerb_topic_idx" ON "PhrasalVerb"("topic");

-- CreateIndex
CREATE INDEX "Grammar_level_idx" ON "Grammar"("level");

-- CreateIndex
CREATE INDEX "Grammar_pattern_idx" ON "Grammar"("pattern");

-- CreateIndex
CREATE INDEX "Grammar_lessonId_orderIndex_idx" ON "Grammar"("lessonId", "orderIndex");

-- CreateIndex
CREATE INDEX "Grammar_level_difficulty_orderIndex_idx" ON "Grammar"("level", "difficulty", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "Grammar_lessonId_pattern_key" ON "Grammar"("lessonId", "pattern");

-- CreateIndex
CREATE INDEX "GrammarExercise_grammarId_order_idx" ON "GrammarExercise"("grammarId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GrammarExercise_grammarId_order_key" ON "GrammarExercise"("grammarId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Test_slug_key" ON "Test"("slug");

-- CreateIndex
CREATE INDEX "Test_level_type_idx" ON "Test"("level", "type");

-- CreateIndex
CREATE INDEX "Test_lessonId_idx" ON "Test"("lessonId");

-- CreateIndex
CREATE INDEX "Question_testId_order_idx" ON "Question"("testId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Question_testId_order_key" ON "Question"("testId", "order");

-- CreateIndex
CREATE INDEX "TestAttempt_userId_finishedAt_idx" ON "TestAttempt"("userId", "finishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserProgress_userId_lessonId_key" ON "UserProgress"("userId", "lessonId");

-- CreateIndex
CREATE INDEX "SrsCard_userId_dueDate_idx" ON "SrsCard"("userId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "SrsCard_userId_vocabId_key" ON "SrsCard"("userId", "vocabId");

-- CreateIndex
CREATE INDEX "Comment_lessonId_createdAt_idx" ON "Comment"("lessonId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReadingPassage_slug_key" ON "ReadingPassage"("slug");

-- CreateIndex
CREATE INDEX "ReadingPassage_level_orderIndex_idx" ON "ReadingPassage"("level", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "ReadingQuestion_passageId_orderIndex_key" ON "ReadingQuestion"("passageId", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "TranslationSet_slug_key" ON "TranslationSet"("slug");

-- CreateIndex
CREATE INDEX "TranslationSet_level_difficulty_orderIndex_idx" ON "TranslationSet"("level", "difficulty", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "TranslationItem_setId_orderIndex_key" ON "TranslationItem"("setId", "orderIndex");

-- CreateIndex
CREATE INDEX "UserPracticeAttempt_userId_type_targetId_idx" ON "UserPracticeAttempt"("userId", "type", "targetId");

-- CreateIndex
CREATE INDEX "UserPracticeAttempt_userId_passed_idx" ON "UserPracticeAttempt"("userId", "passed");

-- AddForeignKey
ALTER TABLE "SubscriptionOrder" ADD CONSTRAINT "SubscriptionOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vocabulary" ADD CONSTRAINT "Vocabulary_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grammar" ADD CONSTRAINT "Grammar_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrammarExercise" ADD CONSTRAINT "GrammarExercise_grammarId_fkey" FOREIGN KEY ("grammarId") REFERENCES "Grammar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Test" ADD CONSTRAINT "Test_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAttempt" ADD CONSTRAINT "TestAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAttempt" ADD CONSTRAINT "TestAttempt_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProgress" ADD CONSTRAINT "UserProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProgress" ADD CONSTRAINT "UserProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SrsCard" ADD CONSTRAINT "SrsCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SrsCard" ADD CONSTRAINT "SrsCard_vocabId_fkey" FOREIGN KEY ("vocabId") REFERENCES "Vocabulary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingQuestion" ADD CONSTRAINT "ReadingQuestion_passageId_fkey" FOREIGN KEY ("passageId") REFERENCES "ReadingPassage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationItem" ADD CONSTRAINT "TranslationItem_setId_fkey" FOREIGN KEY ("setId") REFERENCES "TranslationSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPracticeAttempt" ADD CONSTRAINT "UserPracticeAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


