export type Role = 'STUDENT' | 'ADMIN';
export type PlanTier = 'FREE' | 'PRO';
export type IeltsLevel = 'FOUNDATION' | 'BAND_5' | 'BAND_6' | 'BAND_7' | 'BAND_8';
export type ProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
export type PhonicsCategory =
  | 'MONOPHTHONG'
  | 'DIPHTHONG'
  | 'CONSONANT_VOICED'
  | 'CONSONANT_UNVOICED';

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: ApiMeta;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  age?: number | null;
  location?: string | null;
  hometown?: string | null;
  aiMemoryNote?: string | null;
  avatarUrl?: string | null;
  role: Role;
  plan: PlanTier;
  proExpiresAt?: string | null;
  ieltsLevel: IeltsLevel;
  streakDays: number;
  createdAt?: string;
}

export interface DialogueLine {
  speaker: string;
  gender?: 'female' | 'male';
  textEn: string;
  ipa?: string;
  meaningVi: string;
}

export interface DialogueScene {
  id: string;
  title: string;
  context: string;
  lines: DialogueLine[];
}

export interface LessonPassage {
  titleEn: string;
  titleVi: string;
  topicTag: string;
  paragraphs: { en: string; vi: string }[];
}

export interface LessonContent {
  objectives?: string[];
  examinerTip?: string;
  dialogues?: DialogueScene[];
  passage?: LessonPassage;
}

export interface Course {
  id: string;
  level: IeltsLevel;
  title: string;
  slug: string;
  description: string | null;
  order: number;
  lessons: {
    id: string;
    slug: string;
    title: string;
    summary: string | null;
    isPro: boolean;
    order: number;
    _count?: { vocabulary: number; grammar: number };
  }[];
}

export interface Vocabulary {
  id: string;
  word: string;
  phoneticUk: string;
  phoneticUs: string | null;
  partOfSpeech: string;
  cefrTag?: string | null;
  stressPattern?: string | null;
  wordFamily?: string | null;
  collocations?: string | null;
  meaningVi: string;
  exampleEn: string | null;
  exampleVi: string | null;
  audioUrl: string | null;
  level: IeltsLevel;
  lessonId: string | null;
  lesson?: {
    id: string;
    title: string;
    slug: string;
    order?: number;
    isPro?: boolean;
  } | null;
  locked?: boolean;
}

export interface PhonicsSymbol {
  id: string;
  symbol: string;
  label: string;
  category: PhonicsCategory;
  orderIndex: number;
  articulationVi: string;
  mouthPositionVi: string;
  vietnameseTrapVi: string;
  spellings: string[];
  examples: { word: string; ipa: string; meaningVi: string }[];
  minimalPairs: { a: string; ipaA: string; b: string; ipaB: string }[];
  mnemonicVi?: string | null;
  level: IeltsLevel;
}

export interface WordRoot {
  id: string;
  root: string;
  origin: string;
  meaningVi: string;
  meaningEn: string;
  derivatives: { word: string; ipa: string; pos: string; meaningVi: string }[];
  ieltsTipVi: string;
  mnemonicVi?: string | null;
  level: IeltsLevel;
  orderIndex: number;
}

export interface PhrasalVerb {
  id: string;
  phrase: string;
  phonetic?: string | null;
  meaningVi: string;
  academicSynonym?: string | null;
  separable: boolean;
  registerNote?: string | null;
  exampleEn: string;
  exampleVi: string;
  commonMistakeVi?: string | null;
  topic: string;
  level: IeltsLevel;
  orderIndex: number;
}

export interface GrammarExercise {
  id: string;
  type: 'CHOICE' | 'FILL_BLANK';
  prompt: string;
  hint?: string | null;
  options: string[];
  order: number;
  grammar?: {
    id: string;
    pattern: string;
    meaningVi: string;
    level: IeltsLevel;
    isPro: boolean;
  };
}

export interface Grammar {
  id: string;
  pattern: string;
  meaningVi: string;
  explanation: string;
  structure: string | null;
  examples: { en: string; note?: string; vi: string }[];
  level: IeltsLevel;
  isPro: boolean;
  orderIndex?: number;
  difficulty?: number;
  lessonId: string | null;
  lesson?: {
    id: string;
    title: string;
    slug: string;
    order?: number;
    isPro?: boolean;
  } | null;
  _count?: { exercises: number };
  locked?: boolean;
  exercises?: GrammarExercise[];
}

export interface LessonComment {
  id: string;
  body: string;
  createdAt: string;
  user: { id: string; name: string | null; avatarUrl?: string | null };
  replies?: LessonComment[];
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  content: LessonContent;
  audioUrl: string | null;
  isPro: boolean;
  locked?: boolean;
  order: number;
  totalVocabularyCount?: number;
  totalGrammarCount?: number;
  totalExerciseCount?: number;
  lessonTest?: {
    id: string;
    title: string;
    timeLimit: number;
    isPro: boolean;
    _count: { questions: number };
  } | null;
  nextLessons?: {
    id: string;
    slug: string;
    title: string;
    isPro: boolean;
    order: number;
  }[];
  course: { id: string; title: string; level: IeltsLevel; slug: string };
  vocabulary: Vocabulary[];
  grammar: Grammar[];
  comments: LessonComment[];
  userProgress?: { status: ProgressStatus; completedAt: string | null } | null;
}

export interface SrsCard {
  id: string;
  userId: string;
  vocabId: string;
  ease: number;
  interval: number;
  repetitions: number;
  lapses: number;
  stability?: number;
  difficulty?: number;
  state?: string;
  reps?: number;
  dueDate: string;
  vocabulary: Vocabulary;
}

export interface TestSummary {
  id: string;
  title: string;
  description: string | null;
  level: IeltsLevel;
  type: string;
  timeLimit: number;
  isPro: boolean;
  lesson?: { id: string; slug: string; title: string; order: number } | null;
  _count: { questions: number };
}

export interface TestQuestion {
  id: string;
  prompt: string;
  promptContext: string | null;
  options: string[];
  order: number;
}

export interface TestDetail {
  id: string;
  title: string;
  description: string | null;
  level: IeltsLevel;
  type: string;
  timeLimit: number;
  isPro: boolean;
  questions: TestQuestion[];
}

export interface TestGradeResult {
  attemptId: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  estimatedBand?: number;
  results: {
    questionId: string;
    selected: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string | null;
  }[];
}

export interface RewardBadge {
  id: string;
  stickerId: string;
  title: string;
  desc: string;
  rewardXp: number;
  rewardPoints: number;
  progress: number;
  target: number;
  unlocked: boolean;
}

export interface ProgressSummary {
  streakDays: number;
  ieltsLevel: IeltsLevel;
  completedLessons: number;
  totalLessons: number;
  learnedVocab: number;
  dueVocab: number;
  avgQuizScore: number;
  recentAttempts: {
    id: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    finishedAt: string;
    test: { title: string; level: IeltsLevel };
  }[];
  weeklyChart: {
    date: string;
    reviewed: number;
    accuracy: number;
    quizAvg: number;
  }[];
  dailyGoal?: {
    todayMinutes: number;
    targetMinutes: number;
    pct: number;
    streakDays: number;
    weekDays: {
      label: string;
      dayOfMonth: number;
      dateKey: string;
      done: boolean;
      isToday: boolean;
    }[];
  };
  rewards?: {
    xp: number;
    oxfordPoints: number;
    rankLevel: number;
    rankTitle: string;
    nextRankXp: number;
    unlockedCount: number;
    totalBadges: number;
    badges: RewardBadge[];
  };
}

export interface DailyPlanTask {
  id: string;
  kind: 'srs' | 'lesson' | 'phonics' | 'reading' | 'listening' | 'quiz';
  tag: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  doneToday: boolean;
  href: string;
  ctaLabel: string;
}

export interface PersonalizedDailyPlan {
  todayKey: string;
  userName: string;
  ieltsLevel: IeltsLevel;
  streakDays: number;
  completedTotal: number;
  totalLessons: number;
  dailyTargetMinutes: number;
  plannedTotalMinutes: number;
  completedMinutes: number;
  totalEstimatedMinutes: number;
  completedTasksCount: number;
  learnerHeadlineVi: string;
  senseiAdviceVi: string;
  yesterdayRecap: {
    dateKey: string;
    hadActivity: boolean;
    summaryVi: string;
    stats: {
      lessonsCompleted: number;
      srsReviewed: number;
      quizzesTaken: number;
      avgScore: number | null;
    };
    highlights: { label: string; detail: string; href: string }[];
  };
  todayTasks: DailyPlanTask[];
}

export interface RoleplayScenarioOption {
  id: string;
  category: 'free' | 'ielts' | 'academic' | 'workplace';
  categoryLabel: string;
  level: IeltsLevel;
  title: string;
  setting: string;
  roleAi: string;
  roleUser: string;
  missionVi: string;
  keyVocab: string[];
  opener: {
    enReply: string;
    viMeaning: string;
    coachingTip?: string;
    suggestedReplies: { en: string; vi: string }[];
  };
}

export interface PronunciationFeedback {
  overallScore: number;
  summaryVi: string;
  checks: { aspect: string; ok: boolean; tip: string }[];
}

export interface LearnerWeaknessSummary {
  targetLevel: IeltsLevel;
  weakVocabCount: number;
  weakTestQuestionsCount: number;
  topWeaknesses: {
    kind: 'vocab' | 'grammar';
    title: string;
    subtitle: string;
    detail: string;
    reason: string;
    score: number;
    level: string;
    lessonSlug?: string | null;
  }[];
  weakPatterns: string[];
  focusAdviceVi: string;
}

export interface RemedialDrillResponse {
  title: string;
  targetLevel: IeltsLevel;
  focusSummaryVi: string;
  items: {
    id: string;
    source: 'srs' | 'quiz' | 'grammar';
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    hint?: string;
  }[];
}

export interface AiListeningExercise {
  id: string;
  title: string;
  level: IeltsLevel;
  topic: string;
  speakers: string[];
  dialogue: {
    speaker: string;
    gender: 'female' | 'male';
    en: string;
    vi: string;
  }[];
  usedVocab: { word: string; phonetic: string; meaningVi: string }[];
  questions: {
    id: string;
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }[];
  provider: string;
}

export interface IeltsReadinessSummary {
  level: IeltsLevel;
  readinessScore: number;
  estimatedPassProbability: number;
  estimatedBand: number;
  authenticated: boolean;
  totalTests?: number;
  breakdown: {
    completedLessons: number;
    totalLessons: number;
    lessonsPct: number;
    masteredVocab: number;
    totalVocab: number;
    vocabPct: number;
    quizAvg: number;
    attemptCount: number;
  };
  adviceVi: string;
}

export interface ReadingPassageSummary {
  id: string;
  slug: string;
  level: IeltsLevel;
  orderIndex: number;
  lengthType: string;
  title: string;
  titleVi: string;
  topic: string;
  estimatedMinutes: number;
  wordCount: number;
  questionCount: number;
  userProgress: {
    completed: boolean;
    bestScore: number;
    lastAttemptAt: string;
  } | null;
}

export interface ReadingPassageDetail extends Omit<ReadingPassageSummary, 'questionCount'> {
  contentEn: string;
  paragraphsEn: string[];
  paragraphsVi: string[];
  vocabNotes: { word: string; phonetic: string; meaning: string; band?: string }[];
  grammarNotes: { pattern: string; meaning: string; nuance: string }[];
  questions: {
    id: string;
    orderIndex: number;
    questionEn: string;
    questionVi: string;
    options: string[];
  }[];
}

export interface TranslationSetSummary {
  id: string;
  slug: string;
  level: IeltsLevel;
  orderIndex: number;
  difficulty: number;
  title: string;
  topic: string;
  description: string;
  targetGrammar: { pattern: string; meaning: string; usageNote: string }[];
  totalItems: number;
  completedItems: number;
  setCompleted: boolean;
}

export interface TranslationSetDetail extends TranslationSetSummary {
  coreVocab: { word: string; phonetic: string; meaning: string }[];
  passedItemsCount: number;
  items: {
    id: string;
    orderIndex: number;
    difficulty: number;
    vietnamesePrompt: string;
    contextNote: string;
    focusGrammar: string;
    hintVocab: { vi: string; en: string; phonetic: string }[];
    userProgress: {
      score: number;
      passed: boolean;
      userAnswer: string | null;
    } | null;
  }[];
}

export interface ProPlanOption {
  code: 'PRO_MONTHLY' | 'PRO_YEARLY' | 'PRO_LIFETIME';
  name: string;
  priceVnd: number;
  durationDays: number | null;
  badge?: string;
  features: string[];
}
