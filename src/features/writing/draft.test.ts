import { beforeEach, describe, expect, it } from 'vitest';
import { clearDraft, readDraft, saveDraft } from './draft';

beforeEach(() => localStorage.clear());
describe('private writing drafts', () => {
    it('isolates drafts by account and never claims the shared legacy draft', () => {
        const draft = { text: 'Private essay', type: 'essay' as const, prompt: '' };
        localStorage.setItem('englishai.writing-draft', JSON.stringify(draft));
        expect(readDraft('B')).toBeNull();
        saveDraft('A', draft);
        expect(readDraft('A')).toEqual(draft);
        expect(readDraft('B')).toBeNull();
        clearDraft('A');
        expect(readDraft('A')).toBeNull();
        expect(localStorage.getItem('englishai.writing-draft')).toBeNull();
    });
    it.each(['null', '{', '{"type":"bad","text":4}', '{"text":"hi","type":"essay","prompt":[]}'])('rejects corrupt stored data: %s', (value) => {
        localStorage.setItem('englishai.writing-draft:A', value);
        expect(readDraft('A')).toBeNull();
    });
});
