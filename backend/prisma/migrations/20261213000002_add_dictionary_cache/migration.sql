-- CreateTable
CREATE TABLE "DictionaryCache" (
    "id" TEXT NOT NULL,
    "wordKey" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "phoneticUk" TEXT NOT NULL DEFAULT '',
    "partOfSpeech" TEXT NOT NULL DEFAULT '',
    "summaryVi" TEXT NOT NULL DEFAULT '',
    "cefrLevel" TEXT NOT NULL DEFAULT '',
    "entryJson" JSONB NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'hybrid-ai',
    "lookupCount" INTEGER NOT NULL DEFAULT 1,
    "lastLookupAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DictionaryCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DictionaryCache_wordKey_key" ON "DictionaryCache"("wordKey");

-- CreateIndex
CREATE INDEX "DictionaryCache_lookupCount_idx" ON "DictionaryCache"("lookupCount");

-- CreateIndex
CREATE INDEX "DictionaryCache_lastLookupAt_idx" ON "DictionaryCache"("lastLookupAt");

-- Trigram index for fast prefix & substring autocomplete suggestions
CREATE INDEX IF NOT EXISTS "DictionaryCache_word_trgm_idx" ON "DictionaryCache" USING gin ("word" gin_trgm_ops);
