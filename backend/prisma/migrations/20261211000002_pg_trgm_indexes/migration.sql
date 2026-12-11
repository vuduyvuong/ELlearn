-- Enable pg_trgm extension & GIN trigram indexes for fast bilingual EN/VI search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_vocabulary_word_trgm
  ON "Vocabulary" USING gin (word gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_vocabulary_meaning_trgm
  ON "Vocabulary" USING gin ("meaningVi" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_grammar_pattern_trgm
  ON "Grammar" USING gin (pattern gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_phrasal_verb_phrase_trgm
  ON "PhrasalVerb" USING gin (phrase gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_word_root_root_trgm
  ON "WordRoot" USING gin (root gin_trgm_ops);
