import { describe, expect, it } from 'vitest';
import { blankOut, checkTyping, hintFor, oneEditApart, typingRating } from './typing';

describe('checkTyping', () => {
    it('accepts case, spacing and a leading to/a/the', () => {
        expect(checkTyping('  Deadline ', 'deadline')).toBe('correct');
        expect(checkTyping('go', 'to go')).toBe('correct');
        expect(checkTyping('New Year\'s Eve', 'New Year’s Eve')).toBe('correct');
    });
    it('tells a slip from a wrong word, and never forgives short words', () => {
        expect(checkTyping('collegue', 'colleague')).toBe('close');
        expect(checkTyping('recieve', 'receive')).toBe('close');
        expect(checkTyping('cat', 'car')).toBe('wrong');
        expect(checkTyping('', 'deadline')).toBe('wrong');
        expect(checkTyping('to', 'to')).toBe('correct');
    });
    it('knows single edits', () => {
        for (const [a, b] of [['word', 'words'], ['wrod', 'word'], ['ward', 'word'], ['ord', 'word']]) expect(oneEditApart(a, b)).toBe(true);
        for (const [a, b] of [['word', 'word'], ['wd', 'word'], ['drow', 'word']]) expect(oneEditApart(a, b)).toBe(false);
    });
    it('maps to review ratings', () => {
        expect([typingRating('correct', false), typingRating('correct', true), typingRating('close', false), typingRating('wrong', true)]).toEqual([2, 1, 1, 0]);
    });
});

describe('blankOut', () => {
    it('hides the word and its common forms only', () => {
        expect(blankOut('The deadline is Friday.', 'deadline')).toBe('The ____ is Friday.');
        expect(blankOut('She was making tea and studies hard.', 'make')).toBe('She was ____ tea and studies hard.');
        expect(blankOut('She studies hard.', 'study')).toBe('She ____ hard.');
        expect(blankOut('The cartoon is fun.', 'car')).toBeNull();
        expect(blankOut('What? (really)', 'what?')).toBe('____ (really)');
        expect(blankOut(null, 'x')).toBeNull();
    });
});

it('hintFor keeps the first letter of each word', () => expect(hintFor('look after')).toBe('l••• a••••'));
