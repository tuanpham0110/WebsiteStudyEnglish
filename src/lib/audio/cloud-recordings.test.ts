import { beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadClip } from './cloud-recordings';
import type { SavedRecording } from './recordings';

const mock = vi.hoisted(() => ({ insert: vi.fn(), upload: vi.fn(), remove: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ db: () => ({
    from: () => ({ insert: mock.insert, delete: mock.remove }),
    storage: { from: () => ({ upload: mock.upload }) },
}) }));
const clip: SavedRecording = { id: 'clip', userId: 'A', sentence: 'Hello', createdAt: '2026-12-02T00:00:00Z', audio: new Blob(['wav'], { type: 'audio/wav' }) };
beforeEach(() => { vi.clearAllMocks(); });
describe('recoverable clip uploads', () => {
    it('retries the file upload when metadata already exists', async () => {
        mock.insert.mockResolvedValue({ error: { code: '23505', message: 'duplicate key' } });
        mock.upload.mockResolvedValue({ error: null });
        await uploadClip('A', clip);
        expect(mock.upload).toHaveBeenCalledOnce();
    });
    it.each(['409', '400'])('treats an already stored file (%s) as an idempotent success', async (statusCode) => {
        mock.insert.mockResolvedValue({ error: { code: '23505', message: 'duplicate key' } });
        mock.upload.mockResolvedValue({ error: { statusCode, message: 'The resource already exists' } });
        await expect(uploadClip('A', clip)).resolves.toBeUndefined();
    });
    it('does not delete the reservation after an ambiguous upload failure', async () => {
        mock.insert.mockResolvedValue({ error: null });
        mock.upload.mockResolvedValue({ error: { statusCode: '500', message: 'Lost response' } });
        await expect(uploadClip('A', clip)).rejects.toThrow('Lost response');
        expect(mock.remove).not.toHaveBeenCalled();
    });
});
