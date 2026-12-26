// "Luyện gõ từ": recall the English word from its meaning and type it.
import { normalizeAnswer } from '@/lib/answers';
import type { SrsRating } from '@/lib/fsrs';

export type TypingResult = 'correct' | 'close' | 'wrong';

/** True when one edit (add, drop, change or swap neighbours) turns `a` into `b`. */
export function oneEditApart(a: string, b: string): boolean {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const tail = (x: string, from: number) => x.slice(from);
    if (a.length === b.length) return tail(a, i + 1) === tail(b, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && tail(a, i + 2) === tail(b, i + 2));
    return a.length > b.length ? tail(a, i + 1) === tail(b, i) : tail(a, i) === tail(b, i + 1);
}

/** "to go", "a dog" and "go", "dog" are the same answer. */
const bare = (text: string) => normalizeAnswer(text).replace(/^(to|an?|the) (?=\S)/, '');

export function checkTyping(input: string, word: string): TypingResult {
    const [a, b] = [bare(input), bare(word)];
    if (a && a === b) return 'correct';
    return b.length >= 4 && oneEditApart(a, b) ? 'close' : 'wrong';
}

/** Rating for the review schedule: a hint or a spelling slip counts as "Khó". */
export const typingRating = (result: TypingResult, hinted: boolean): SrsRating => (result === 'wrong' ? 0 : result === 'close' || hinted ? 1 : 2);

/** The sentence with the word (and its -s/-ed/-ing forms) blanked; null when the word is not in it. */
export function blankOut(sentence: string | null, word: string): string | null {
    if (!sentence) return null;
    const escaped = word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");
    if (!escaped) return null;
    const stem = escaped.replace(/e$/i, 'e?').replace(/([^aeiou\W])y$/i, '$1(?:y|i)');
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${escaped}|${stem}(?:s|es|d|ed|ing|er|ers))(?![\\p{L}\\p{N}])`, 'giu');
    const blanked = sentence.replace(pattern, '____');
    return blanked === sentence ? null : blanked;
}

/** First letter of each word, the rest as dots: "look after" → "l••• a••••". */
export const hintFor = (word: string) => word.replace(/\p{L}+/gu, (w) => w[0] + '•'.repeat(w.length - 1));
