import { z } from 'zod';
import { WRITING_TYPES } from '@shared/constants';

const draftSchema = z.object({
    text: z.string().max(6000),
    type: z.enum(WRITING_TYPES),
    prompt: z.string().max(500),
});
export type WritingDraft = z.infer<typeof draftSchema>;
const key = (userId: string) => `englishai.writing-draft:${userId}`;

export function readDraft(userId: string): WritingDraft | null {
    try {
        // The legacy shared draft has no owner; never assign it to a different account.
        const result = draftSchema.safeParse(JSON.parse(localStorage.getItem(key(userId)) ?? 'null'));
        return result.success ? result.data : null;
    } catch { return null; }
}

export function saveDraft(userId: string, draft: WritingDraft) {
    try { localStorage.setItem(key(userId), JSON.stringify(draft)); } catch { /* storage unavailable */ }
}

export function clearDraft(userId: string) {
    localStorage.removeItem(key(userId));
    localStorage.removeItem('englishai.writing-draft');
}
