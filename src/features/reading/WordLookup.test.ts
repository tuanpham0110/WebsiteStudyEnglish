import { describe, expect, it } from 'vitest';
import { lemmaCandidates, pickEntry } from './WordLookup';

const lookup = (clicked: string, dictionary: string[]) => pickEntry(dictionary.map((word) => ({ word })), lemmaCandidates(clicked))?.word ?? null;

describe('looking up a clicked word', () => {
    it('prefers the likely base form over a shorter look-alike', () => {
        expect(lookup('used', ['us', 'use'])).toBe('use');
        expect(lookup('hoping', ['hop', 'hope'])).toBe('hope');
        expect(lookup('being', ['bee', 'be'])).toBe('be');
    });
    it('prefers the word itself, whatever order the database returns', () => {
        expect(lookup('Interested', ['interest', 'interested'])).toBe('interested');
        expect(lookup('monday', ['Monday'])).toBe('Monday');
    });
    it('handles doubled consonants, plurals and possessives', () => {
        expect(lookup('running', ['run'])).toBe('run');
        expect(lookup('stopped', ['stop'])).toBe('stop');
        expect(lookup('called', ['call'])).toBe('call');
        expect(lookup('stories', ['story'])).toBe('story');
        expect(lookup('teacher’s', ['teacher'])).toBe('teacher');
    });
    it('returns nothing without a match', () => {
        expect(lookup('zebra', [])).toBeNull();
    });
});
