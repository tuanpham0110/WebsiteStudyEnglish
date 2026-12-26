// Turns content/*.mjs into database rows. Used by generate-seed.mjs (SQL) and load-content.mjs (REST).
import { vocabulary } from '../content/vocabulary.mjs';
import { coreVocabulary } from '../content/vocabulary-core.mjs';
import { grammarLessons } from '../content/grammar.mjs';
import { coreGrammar } from '../content/grammar-core.mjs';
import { readingLessons } from '../content/reading.mjs';
import { listeningLessons } from '../content/listening.mjs';
import { pronunciationLessons, placementQuestions } from '../content/pronunciation-placement.mjs';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const slugify = (text) =>
    text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 100);

function check(condition, message) {
    if (!condition) throw new Error(`Content error: ${message}`);
}

// ------------------------------------------------------------------ vocabulary
const slugs = new Set();
const vocabRows = [...vocabulary, ...coreVocabulary].map(([word, pos, ipa, vi, def, exEn, exVi, level, topic]) => {
    check(LEVELS.includes(level), `bad level for ${word}`);
    const slug = slugify(`${word}-${pos}`);
    check(!slugs.has(slug), `duplicate vocabulary ${slug}`);
    slugs.add(slug);
    return { slug, word, part_of_speech: pos, ipa, meaning_vi: vi, definition_en: def, example_en: exEn, example_vi: exVi, level, topic };
});

// ------------------------------------------------------------------ lessons & exercises
const lessonRows = [];
const exerciseRows = [];

const TYPE = { mc: 'multiple_choice', fill: 'fill_blank', reorder: 'reorder', fix: 'error_correction' };

// The core ladder starts from zero, so it sorts before the older lessons of the same level.
[...coreGrammar.map((lesson, i) => [lesson, i - 100]), ...grammarLessons.map((lesson, i) => [lesson, i])].forEach(([lesson, index]) => {
    check(LEVELS.includes(lesson.level), `bad level ${lesson.id}`);
    lessonRows.push([
        lesson.id,
        'grammar',
        lesson.level,
        lesson.topic,
        lesson.title,
        lesson.titleVi,
        lesson.summary,
        {
            explanationVi: lesson.explanationVi,
            explanationEn: lesson.explanationEn,
            structure: lesson.structure,
            examples: lesson.examples,
            tips: lesson.tips ?? [],
        },
        index,
    ]);
    lesson.exercises.forEach((ex, i) => {
        const type = TYPE[ex.type];
        check(type, `bad exercise type in ${lesson.id}`);
        let data = {};
        let answer;
        let prompt = ex.prompt ?? '';
        if (ex.type === 'mc') {
            check(ex.answer >= 0 && ex.answer < ex.options.length, `answer index ${lesson.id}#${i}`);
            data = { options: ex.options };
            answer = { index: ex.answer };
        } else if (ex.type === 'reorder') {
            prompt = 'Sắp xếp các từ thành câu đúng.';
            data = { tokens: ex.tokens };
            answer = { sentence: ex.answer };
            const words = (s) => s.toLowerCase().split(/\s+/).filter(Boolean).sort().join(' ');
            check(words(ex.tokens.join(' ')) === words(ex.answer), `reorder tokens do not match answer in ${lesson.id}#${i}`);
        } else {
            answer = { accepted: ex.accepted };
        }
        exerciseRows.push([`${lesson.id}-${i + 1}`, lesson.id, type, lesson.level, prompt, data, answer, ex.vi ?? null, i]);
    });
});

readingLessons.forEach((lesson, index) => {
    lessonRows.push([
        lesson.id,
        'reading',
        lesson.level,
        lesson.topic,
        lesson.title,
        lesson.titleVi,
        lesson.summary,
        { passage: lesson.passage, summaryVi: lesson.summaryVi, wordCount: lesson.passage.split(/\s+/).length },
        index,
    ]);
    lesson.questions.forEach((qq, i) => {
        check(qq.answer >= 0 && qq.answer < qq.options.length, `answer index ${lesson.id}#${i}`);
        exerciseRows.push([`${lesson.id}-${i + 1}`, lesson.id, 'comprehension', lesson.level, qq.prompt, { options: qq.options }, { index: qq.answer }, null, i]);
    });
});

listeningLessons.forEach((lesson, index) => {
    lessonRows.push([
        lesson.id,
        'listening',
        lesson.level,
        lesson.topic,
        lesson.title,
        lesson.titleVi,
        lesson.summary,
        { script: lesson.script, summaryVi: lesson.summaryVi, dictation: lesson.dictation },
        index,
    ]);
    lesson.questions.forEach((qq, i) => {
        check(qq.answer >= 0 && qq.answer < qq.options.length, `answer index ${lesson.id}#${i}`);
        exerciseRows.push([`${lesson.id}-${i + 1}`, lesson.id, 'comprehension', lesson.level, qq.prompt, { options: qq.options }, { index: qq.answer }, null, i]);
    });
});

pronunciationLessons.forEach((lesson, index) => {
    lessonRows.push([
        lesson.id,
        'pronunciation',
        lesson.level,
        lesson.topic,
        lesson.title,
        lesson.titleVi,
        lesson.summary,
        { tipsVi: lesson.tipsVi, sentences: lesson.sentences },
        index,
    ]);
});

placementQuestions.forEach((qq, i) => {
    check(LEVELS.includes(qq.level), 'placement level');
    check(qq.answer >= 0 && qq.answer < qq.options.length, `placement answer #${i}`);
    exerciseRows.push([`placement-${i + 1}`, null, 'placement', qq.level, qq.prompt, { options: qq.options }, { index: qq.answer }, null, i]);
});

const ids = new Set();
for (const row of lessonRows) {
    check(/^[a-z0-9][a-z0-9-]{1,79}$/.test(row[0]), `lesson id ${row[0]}`);
    check(!ids.has(row[0]), `duplicate lesson ${row[0]}`);
    ids.add(row[0]);
}

const named = (keys) => (row) => Object.fromEntries(keys.map((key, i) => [key, row[i]]));
export const content = {
    vocabulary: vocabRows,
    lessons: lessonRows.map(named(['id', 'kind', 'level', 'topic', 'title', 'title_vi', 'summary', 'content', 'sort_order'])),
    exercises: exerciseRows.map(named(['id', 'lesson_id', 'type', 'level', 'prompt', 'data', 'answer', 'explanation_vi', 'sort_order'])),
};
