import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listCloudClips, uploadClip } from './cloud-recordings';
import type { SavedRecording } from './recordings';

const mock = vi.hoisted(() => ({ insert: vi.fn(), upload: vi.fn(), remove: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ db: () => ({
    from: () => ({ insert: mock.insert, delete: mock.remove }), rpc: mock.rpc,
    storage: { from: () => ({ upload: mock.upload }) },
}), unwrap: (result: { data: unknown; error?: { message: string } }) => { if (result.error) throw new Error(result.error.message); return result.data; } }));
const clip: SavedRecording = { id: 'clip', userId: 'A', sentence: 'Hello', createdAt: '2026-12-02T00:00:00Z', audio: new Blob(['wav'], { type: 'audio/wav' }) };
const metadata = { id: 'clip', sentence: 'Hello', recorded_at: clip.createdAt, size_bytes: 3, storage_path: 'A/clip.wav' };
beforeEach(() => { vi.clearAllMocks(); mock.rpc.mockResolvedValue({ data: [{ ...metadata, sync_status: 'ready' }], error: null }); });
describe('recoverable clip uploads', () => {
    it('preserves pending state after reload rather than inferring success from metadata', async () => {
        mock.rpc.mockResolvedValue({ data: [{ ...metadata, sync_status: 'pending' }] });
        expect((await listCloudClips())[0].sync_status).toBe('pending');
    });
    it('requires Storage verification even after an upload success', async () => {
        mock.insert.mockResolvedValue({ error: null });
        mock.upload.mockResolvedValue({ error: null });
        mock.rpc.mockResolvedValue({ data: [{ ...metadata, sync_status: 'pending' }] });
        await expect(uploadClip('A', clip)).rejects.toThrow('Chưa xác nhận');
    });
    it('does not treat an unverified conflict as a completed upload', async () => {
        mock.insert.mockResolvedValue({ error: { code: '23505' } });
        mock.upload.mockResolvedValue({ error: { statusCode: '409', message: 'Conflict' } });
        mock.rpc.mockResolvedValue({ data: [] });
        await expect(uploadClip('A', clip)).rejects.toThrow('Chưa xác nhận');
    });
    it('fails closed when the status RPC is unavailable', async () => {
        mock.rpc.mockResolvedValue({ error: { message: 'RPC unavailable' } });
        await expect(listCloudClips()).rejects.toThrow('RPC unavailable');
    });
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
