// Practice for a course unit, built from its words and sentences. The order follows how people
// learn: recognise, then hear, then recall and produce, with a few words of earlier units mixed in.
import type { ExerciseRow } from '@/lib/answers';
import { units, words, type Unit } from './data';

export type PracticeItem = { exercise: ExerciseRow; /** Read aloud with the question. */ audio?: string; /** The question is the sound itself. */ listen?: boolean };
type Random = () => number;

function shuffle<T>(list: readonly T[], random: Random): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

const base = { lesson_id: null, level: 'A1', explanation_en: null, sort_order: 0 } as const;

/** Four different options around the right one. */
function choices(right: string, pool: string[], random: Random) {
    const wrong = shuffle([...new Set(pool)].filter((x) => x.toLowerCase() !== right.toLowerCase()), random).slice(0, 3);
    const options = shuffle([right, ...wrong], random);
    return { data: { options }, answer: { index: options.indexOf(right) } };
}

/** "sorry" → "s _ _ _ _": enough to choose between words with the same Vietnamese meaning. */
export function letterHint(word: string) {
    return word
        .split(' ')
        .map((part) => [part[0], ...Array.from(part.slice(1), (ch) => (/[a-z]/i.test(ch) ? '_' : ch))].join(' '))
        .join('   ');
}

const EXPAND: [RegExp, string][] = [
    [/\bI['’]m\b/g, 'I am'],
    [/\bdidn['’]t\b/g, 'did not'],
    [/\bdon['’]t\b/g, 'do not'],
    [/\bdoesn['’]t\b/g, 'does not'],
];

function mix(sentence: string, random: Random) {
    const tokens = sentence.split(' ');
    for (let i = 0; i < 5; i++) {
        const mixed = shuffle(tokens, random);
        if (mixed.join(' ') !== sentence) return mixed;
    }
    return [...tokens].reverse();
}

export function buildPractice(unit: Unit, options: { audio?: boolean; random?: Random } = {}): PracticeItem[] {
    const random = options.random ?? Math.random;
    const audio = options.audio ?? true;
    const id = (kind: string, i: number) => `${unit.id}-${kind}-${i}`;
    const own = shuffle(unit.words, random);
    const position = units.findIndex((u) => u.id === unit.id);
    const learned = [...new Set(units.slice(0, position).flatMap((u) => u.words))].filter((w) => !unit.words.includes(w));
    const pool = [...unit.words, ...learned, ...units[position + 1 < units.length ? position + 1 : 0].words];
    const meanings = pool.map((w) => words[w].vi);

    const recognise = own.slice(0, 4).map((w, i): PracticeItem => ({
        audio: w,
        exercise: { ...base, id: id('mean', i), type: 'multiple_choice', prompt: `“${w}” nghĩa là gì?`, ...choices(words[w].vi, meanings, random), explanation_vi: `${w} ${words[w].ipa}: ${words[w].vi}. ${words[w].en}` },
    }));
    const hear = own.slice(3, 6).map((w, i): PracticeItem =>
        audio
            ? { audio: w, listen: true, exercise: { ...base, id: id('hear', i), type: 'multiple_choice', prompt: 'Nghe và chọn từ bạn nghe được.', ...choices(w, pool, random), explanation_vi: `${w}: ${words[w].vi}` } }
            : { exercise: { ...base, id: id('hear', i), type: 'multiple_choice', prompt: `Từ nào nghĩa là “${words[w].vi}”?`, ...choices(w, pool.filter((p) => words[p].vi !== words[w].vi), random), explanation_vi: words[w].en } },
    );
    const recall = own.slice(-3).map((w, i): PracticeItem => ({
        exercise: { ...base, id: id('type', i), type: 'fill_blank', prompt: `Viết từ tiếng Anh nghĩa là “${words[w].vi}”:  ${letterHint(w)}`, data: {}, answer: { accepted: [w] }, explanation_vi: `${words[w].en} (${words[w].exVi})` },
    }));
    const lines = shuffle(unit.sentences, random);
    const build = lines.slice(0, 3).map(([en, vi], i): PracticeItem => ({
        exercise: { ...base, id: id('order', i), type: 'reorder', prompt: `Ghép thành câu: “${vi}”`, data: { tokens: mix(en, random) }, answer: { sentence: en }, explanation_vi: null },
    }));
    const [dictated, dictatedVi] = lines[3];
    const dictation: PracticeItem[] = audio
        ? [{ audio: dictated, listen: true, exercise: { ...base, id: id('dictation', 0), type: 'dictation', prompt: `Nghe rồi viết lại cả câu (${dictated.split(' ').length} từ).`, data: {}, answer: { accepted: [dictated] }, explanation_vi: dictatedVi } }]
        : [];
    const [wrong, right, why] = unit.mistake;
    const fix: PracticeItem = {
        exercise: { ...base, id: id('fix', 0), type: 'error_correction', prompt: wrong, data: {}, answer: { accepted: [right, EXPAND.reduce((s, [from, to]) => s.replace(from, to), right)] }, explanation_vi: why },
    };
    const review = shuffle(learned, random).slice(0, 3).map((w, i): PracticeItem => ({
        exercise: { ...base, id: id('review', i), type: 'multiple_choice', prompt: `Ôn lại: từ nào nghĩa là “${words[w].vi}”?`, ...choices(w, learned.filter((p) => words[p].vi !== words[w].vi), random), explanation_vi: `${words[w].en} (${words[w].exVi})` },
    }));

    // Old words sit between new ones, not in a block: mixing makes them last longer.
    return [...recognise, ...review.slice(0, 1), ...hear, ...build.slice(0, 2), ...review.slice(1, 2), ...recall, ...build.slice(2), ...review.slice(2), ...dictation, fix];
}
