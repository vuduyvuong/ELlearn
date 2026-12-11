import { PrismaClient, TestType } from '@prisma/client';
import { IELTS_CURRICULUM } from './seed-data/curriculum.data';
import { PHONICS_IPA_44 } from './seed-data/phonics-ipa.data';
import {
  IELTS_READING_PASSAGES,
  IELTS_TRANSLATION_SETS,
} from './seed-data/reading-translation.data';
import { PHRASAL_VERBS_40, WORD_ROOTS_30 } from './seed-data/roots-phrasals.data';

function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Production-safe, 100% idempotent curriculum seeder.
 * NEVER uses deleteMany on learner-referenced tables (Vocabulary, Grammar, Test, Question,
 * ReadingPassage, ReadingQuestion, TranslationSet, TranslationItem) so existing
 * SrsCard, TestAttempt, UserProgress, and UserPracticeAttempt rows remain intact.
 */
export async function seedCurriculum(prisma: PrismaClient) {
  console.log('=== Seeding ELlearn IELTS Curriculum (100% non-destructive upsert) ===');

  // 1. 44 IPA Phonics Symbols
  for (const item of PHONICS_IPA_44) {
    await prisma.phonicsSymbol.upsert({
      where: { symbol: item.symbol },
      update: {
        label: item.label,
        category: item.category,
        orderIndex: item.orderIndex,
        articulationVi: item.articulationVi,
        mouthPositionVi: item.mouthPositionVi,
        vietnameseTrapVi: item.vietnameseTrapVi,
        spellings: item.spellings,
        examples: item.examples,
        minimalPairs: item.minimalPairs,
        mnemonicVi: item.mnemonicVi,
        level: item.level,
      },
      create: {
        symbol: item.symbol,
        label: item.label,
        category: item.category,
        orderIndex: item.orderIndex,
        articulationVi: item.articulationVi,
        mouthPositionVi: item.mouthPositionVi,
        vietnameseTrapVi: item.vietnameseTrapVi,
        spellings: item.spellings,
        examples: item.examples,
        minimalPairs: item.minimalPairs,
        mnemonicVi: item.mnemonicVi,
        level: item.level,
      },
    });
  }

  // 2. 30 Latin/Greek Word Roots
  for (const r of WORD_ROOTS_30) {
    await prisma.wordRoot.upsert({
      where: { root: r.root },
      update: {
        origin: r.origin,
        meaningVi: r.meaningVi,
        meaningEn: r.meaningEn,
        derivatives: r.derivatives,
        ieltsTipVi: r.ieltsTipVi,
        mnemonicVi: r.mnemonicVi,
        level: r.level,
        orderIndex: r.orderIndex,
      },
      create: {
        root: r.root,
        origin: r.origin,
        meaningVi: r.meaningVi,
        meaningEn: r.meaningEn,
        derivatives: r.derivatives,
        ieltsTipVi: r.ieltsTipVi,
        mnemonicVi: r.mnemonicVi,
        level: r.level,
        orderIndex: r.orderIndex,
      },
    });
  }

  // 3. 40 Phrasal Verbs & Academic Collocations
  for (const pv of PHRASAL_VERBS_40) {
    await prisma.phrasalVerb.upsert({
      where: { phrase: pv.phrase },
      update: {
        phonetic: pv.phonetic,
        meaningVi: pv.meaningVi,
        academicSynonym: pv.academicSynonym,
        separable: pv.separable,
        registerNote: pv.registerNote,
        exampleEn: pv.exampleEn,
        exampleVi: pv.exampleVi,
        commonMistakeVi: pv.commonMistakeVi,
        topic: pv.topic,
        level: pv.level,
        orderIndex: pv.orderIndex,
      },
      create: {
        phrase: pv.phrase,
        phonetic: pv.phonetic,
        meaningVi: pv.meaningVi,
        academicSynonym: pv.academicSynonym,
        separable: pv.separable,
        registerNote: pv.registerNote,
        exampleEn: pv.exampleEn,
        exampleVi: pv.exampleVi,
        commonMistakeVi: pv.commonMistakeVi,
        topic: pv.topic,
        level: pv.level,
        orderIndex: pv.orderIndex,
      },
    });
  }

  // 4. Courses, Lessons, Vocabulary, Grammar, Exercises & Tests (all natural-key upserts)
  const seededLessonIds: string[] = [];
  const seededVocabIds: string[] = [];
  let totalVocab = 0;
  let totalGrammar = 0;
  let totalExercises = 0;
  let totalTests = 0;
  let totalQuestions = 0;

  for (const courseData of IELTS_CURRICULUM) {
    const course = await prisma.course.upsert({
      where: { slug: courseData.slug },
      update: {
        level: courseData.level,
        title: courseData.title,
        description: courseData.description,
        order: courseData.order,
      },
      create: {
        level: courseData.level,
        slug: courseData.slug,
        title: courseData.title,
        description: courseData.description,
        order: courseData.order,
      },
    });

    const levelPoolQuestions: {
      prompt: string;
      promptContext?: string;
      options: string[];
      correctAnswer: string;
      explanation: string;
    }[] = [];

    for (const lessonData of courseData.lessons) {
      const lesson = await prisma.lesson.upsert({
        where: { slug: lessonData.slug },
        update: {
          courseId: course.id,
          title: lessonData.title,
          summary: lessonData.summary,
          isPro: lessonData.isPro,
          order: lessonData.order,
          content: {
            objectives: lessonData.objectives,
            examinerTip: lessonData.examinerTip,
            dialogues: lessonData.dialogues,
            passage: lessonData.passage,
          },
        },
        create: {
          courseId: course.id,
          slug: lessonData.slug,
          title: lessonData.title,
          summary: lessonData.summary,
          isPro: lessonData.isPro,
          order: lessonData.order,
          content: {
            objectives: lessonData.objectives,
            examinerTip: lessonData.examinerTip,
            dialogues: lessonData.dialogues,
            passage: lessonData.passage,
          },
        },
      });
      seededLessonIds.push(lesson.id);

      const lessonVocabs: {
        word: string;
        meaningVi: string;
        phoneticUk: string;
        exampleEn: string;
      }[] = [];

      for (const v of lessonData.vocabulary) {
        const upsertedVocab = await prisma.vocabulary.upsert({
          where: { lessonId_word: { lessonId: lesson.id, word: v.word } },
          update: {
            phoneticUk: v.phoneticUk,
            phoneticUs: v.phoneticUs,
            partOfSpeech: v.partOfSpeech,
            cefrTag: v.cefrTag,
            stressPattern: v.stressPattern,
            wordFamily: v.wordFamily,
            collocations: v.collocations,
            meaningVi: v.meaningVi,
            exampleEn: v.exampleEn,
            exampleVi: v.exampleVi,
            level: courseData.level,
          },
          create: {
            word: v.word,
            phoneticUk: v.phoneticUk,
            phoneticUs: v.phoneticUs,
            partOfSpeech: v.partOfSpeech,
            cefrTag: v.cefrTag,
            stressPattern: v.stressPattern,
            wordFamily: v.wordFamily,
            collocations: v.collocations,
            meaningVi: v.meaningVi,
            exampleEn: v.exampleEn,
            exampleVi: v.exampleVi,
            level: courseData.level,
            lessonId: lesson.id,
          },
        });
        seededVocabIds.push(upsertedVocab.id);
        lessonVocabs.push({
          word: v.word,
          meaningVi: v.meaningVi,
          phoneticUk: v.phoneticUk,
          exampleEn: v.exampleEn,
        });
        totalVocab += 1;
      }

      const lessonQuizQuestions: {
        prompt: string;
        promptContext?: string;
        options: string[];
        correctAnswer: string;
        explanation: string;
      }[] = [];

      for (let i = 0; i < Math.min(4, lessonVocabs.length); i++) {
        const target = lessonVocabs[i];
        const distractors = lessonVocabs
          .filter((_, idx) => idx !== i)
          .slice(0, 3)
          .map((d) => d.meaningVi);
        const options = [target.meaningVi, ...distractors].sort((a, b) =>
          a.localeCompare(b),
        );
        const q = {
          prompt: `Nghĩa tiếng Việt chuẩn xác nhất của từ "${target.word}" (${target.phoneticUk}) là gì?`,
          promptContext: target.exampleEn,
          options,
          correctAnswer: target.meaningVi,
          explanation: `"${target.word}" (${target.phoneticUk}) có nghĩa là "${target.meaningVi}". Ví dụ: ${target.exampleEn}`,
        };
        lessonQuizQuestions.push(q);
        levelPoolQuestions.push(q);
      }

      let gOrder = 1;
      for (const g of lessonData.grammar) {
        const upsertedGrammar = await prisma.grammar.upsert({
          where: {
            lessonId_pattern: { lessonId: lesson.id, pattern: g.pattern },
          },
          update: {
            meaningVi: g.meaningVi,
            structure: g.structure,
            explanation: g.explanation,
            examples: g.examples,
            level: courseData.level,
            isPro: lessonData.isPro,
            orderIndex: gOrder,
            difficulty: g.difficulty,
          },
          create: {
            pattern: g.pattern,
            meaningVi: g.meaningVi,
            structure: g.structure,
            explanation: g.explanation,
            examples: g.examples,
            level: courseData.level,
            isPro: lessonData.isPro,
            orderIndex: gOrder,
            difficulty: g.difficulty,
            lessonId: lesson.id,
          },
        });
        totalGrammar += 1;
        gOrder += 1;

        let eOrder = 1;
        for (const ex of g.exercises) {
          await prisma.grammarExercise.upsert({
            where: {
              grammarId_order: { grammarId: upsertedGrammar.id, order: eOrder },
            },
            update: {
              type: ex.type,
              prompt: ex.prompt,
              hint: ex.hint,
              options: ex.options,
              correctAnswer: ex.correctAnswer,
              explanation: ex.explanation,
            },
            create: {
              grammarId: upsertedGrammar.id,
              type: ex.type,
              prompt: ex.prompt,
              hint: ex.hint,
              options: ex.options,
              correctAnswer: ex.correctAnswer,
              explanation: ex.explanation,
              order: eOrder,
            },
          });
          totalExercises += 1;
          eOrder += 1;

          const q = {
            prompt: ex.prompt,
            promptContext: `Ngữ pháp trọng tâm: ${g.pattern}`,
            options: ex.options,
            correctAnswer: ex.correctAnswer,
            explanation: ex.explanation,
          };
          lessonQuizQuestions.push(q);
          levelPoolQuestions.push(q);
        }
      }

      const lessonTestSlug = `quiz-${lessonData.slug}`;
      const lessonTest = await prisma.test.upsert({
        where: { slug: lessonTestSlug },
        update: {
          title: `Kiểm tra cuối bài — ${lessonData.title}`,
          description: `Đánh giá nhanh Từ vựng & Ngữ pháp trọng tâm của ${lessonData.title}.`,
          level: courseData.level,
          type: TestType.GRAMMAR,
          timeLimit: 600,
          isPro: lessonData.isPro,
          lessonId: lesson.id,
        },
        create: {
          slug: lessonTestSlug,
          title: `Kiểm tra cuối bài — ${lessonData.title}`,
          description: `Đánh giá nhanh Từ vựng & Ngữ pháp trọng tâm của ${lessonData.title}.`,
          level: courseData.level,
          type: TestType.GRAMMAR,
          timeLimit: 600,
          isPro: lessonData.isPro,
          lessonId: lesson.id,
        },
      });
      totalTests += 1;

      for (let qi = 0; qi < lessonQuizQuestions.length; qi++) {
        const lq = lessonQuizQuestions[qi];
        const qOrder = qi + 1;
        await prisma.question.upsert({
          where: { testId_order: { testId: lessonTest.id, order: qOrder } },
          update: {
            prompt: lq.prompt,
            promptContext: lq.promptContext ?? null,
            options: lq.options,
            correctAnswer: lq.correctAnswer,
            explanation: lq.explanation,
          },
          create: {
            testId: lessonTest.id,
            prompt: lq.prompt,
            promptContext: lq.promptContext ?? null,
            options: lq.options,
            correctAnswer: lq.correctAnswer,
            explanation: lq.explanation,
            order: qOrder,
          },
        });
        totalQuestions += 1;
      }
    }

    const mockSlug = `mock-${courseData.slug}`;
    const mockTest = await prisma.test.upsert({
      where: { slug: mockSlug },
      update: {
        title: `IELTS Mock Test — ${courseData.title}`,
        description: `Đề thi tổng hợp Lexical Resource & Grammatical Range chuẩn ${courseData.title} có chấm điểm tự động và giải thích chi tiết.`,
        level: courseData.level,
        type: TestType.MOCK_IELTS,
        timeLimit: 1200,
        isPro:
          courseData.level === 'BAND_7' || courseData.level === 'BAND_8',
      },
      create: {
        slug: mockSlug,
        title: `IELTS Mock Test — ${courseData.title}`,
        description: `Đề thi tổng hợp Lexical Resource & Grammatical Range chuẩn ${courseData.title} có chấm điểm tự động và giải thích chi tiết.`,
        level: courseData.level,
        type: TestType.MOCK_IELTS,
        timeLimit: 1200,
        isPro:
          courseData.level === 'BAND_7' || courseData.level === 'BAND_8',
      },
    });
    totalTests += 1;

    const selectedMockQuestions = levelPoolQuestions.slice(0, 15);
    for (let mi = 0; mi < selectedMockQuestions.length; mi++) {
      const mq = selectedMockQuestions[mi];
      const qOrder = mi + 1;
      await prisma.question.upsert({
        where: { testId_order: { testId: mockTest.id, order: qOrder } },
        update: {
          prompt: mq.prompt,
          promptContext: mq.promptContext ?? null,
          options: mq.options,
          correctAnswer: mq.correctAnswer,
          explanation: mq.explanation,
        },
        create: {
          testId: mockTest.id,
          prompt: mq.prompt,
          promptContext: mq.promptContext ?? null,
          options: mq.options,
          correctAnswer: mq.correctAnswer,
          explanation: mq.explanation,
          order: qOrder,
        },
      });
      totalQuestions += 1;
    }
  }

  // 5. Academic Reading Passages & Questions
  for (const p of IELTS_READING_PASSAGES) {
    const passage = await prisma.readingPassage.upsert({
      where: { slug: p.slug },
      update: {
        level: p.level,
        orderIndex: p.orderIndex,
        lengthType: p.lengthType,
        title: p.title,
        titleVi: p.titleVi,
        topic: p.topic,
        estimatedMinutes: p.estimatedMinutes,
        wordCount: wordCount(p.contentEn),
        contentEn: p.contentEn,
        paragraphsVi: p.paragraphsVi,
        vocabNotes: p.vocabNotes,
        grammarNotes: p.grammarNotes,
      },
      create: {
        slug: p.slug,
        level: p.level,
        orderIndex: p.orderIndex,
        lengthType: p.lengthType,
        title: p.title,
        titleVi: p.titleVi,
        topic: p.topic,
        estimatedMinutes: p.estimatedMinutes,
        wordCount: wordCount(p.contentEn),
        contentEn: p.contentEn,
        paragraphsVi: p.paragraphsVi,
        vocabNotes: p.vocabNotes,
        grammarNotes: p.grammarNotes,
      },
    });

    for (const q of p.questions) {
      await prisma.readingQuestion.upsert({
        where: {
          passageId_orderIndex: {
            passageId: passage.id,
            orderIndex: q.orderIndex,
          },
        },
        update: {
          questionEn: q.questionEn,
          questionVi: q.questionVi,
          options: q.options,
          correctIndex: q.correctIndex,
          explanationVi: q.explanationVi,
          evidenceQuote: q.evidenceQuote,
        },
        create: {
          passageId: passage.id,
          orderIndex: q.orderIndex,
          questionEn: q.questionEn,
          questionVi: q.questionVi,
          options: q.options,
          correctIndex: q.correctIndex,
          explanationVi: q.explanationVi,
          evidenceQuote: q.evidenceQuote,
        },
      });
    }
  }

  // 6. Vi->En IELTS Translation Sets & Items
  for (const s of IELTS_TRANSLATION_SETS) {
    const tset = await prisma.translationSet.upsert({
      where: { slug: s.slug },
      update: {
        level: s.level,
        orderIndex: s.orderIndex,
        difficulty: s.difficulty,
        title: s.title,
        topic: s.topic,
        description: s.description,
        targetGrammar: s.targetGrammar,
        coreVocab: s.coreVocab,
      },
      create: {
        slug: s.slug,
        level: s.level,
        orderIndex: s.orderIndex,
        difficulty: s.difficulty,
        title: s.title,
        topic: s.topic,
        description: s.description,
        targetGrammar: s.targetGrammar,
        coreVocab: s.coreVocab,
      },
    });

    for (const item of s.items) {
      await prisma.translationItem.upsert({
        where: {
          setId_orderIndex: { setId: tset.id, orderIndex: item.orderIndex },
        },
        update: {
          difficulty: item.difficulty,
          vietnamesePrompt: item.vietnamesePrompt,
          contextNote: item.contextNote,
          focusGrammar: item.focusGrammar,
          hintVocab: item.hintVocab,
          sampleAnswers: item.sampleAnswers,
          keyTokens: item.keyTokens,
          breakdown: item.breakdown,
          explanationVi: item.explanationVi,
        },
        create: {
          setId: tset.id,
          orderIndex: item.orderIndex,
          difficulty: item.difficulty,
          vietnamesePrompt: item.vietnamesePrompt,
          contextNote: item.contextNote,
          focusGrammar: item.focusGrammar,
          hintVocab: item.hintVocab,
          sampleAnswers: item.sampleAnswers,
          keyTokens: item.keyTokens,
          breakdown: item.breakdown,
          explanationVi: item.explanationVi,
        },
      });
    }
  }

  console.log(
    `Curriculum upserted safely: 5 courses, ${seededLessonIds.length} lessons, ${totalVocab} vocab, ${totalGrammar} grammar, ${totalExercises} exercises, ${PHONICS_IPA_44.length} IPA, ${WORD_ROOTS_30.length} roots, ${PHRASAL_VERBS_40.length} phrasals, ${IELTS_READING_PASSAGES.length} readings, ${IELTS_TRANSLATION_SETS.length} translation sets, ${totalTests} tests (${totalQuestions} questions).`,
  );

  return { seededLessonIds, seededVocabIds };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedCurriculum(prisma)
    .catch((e) => {
      console.error('seed:curriculum failed:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
