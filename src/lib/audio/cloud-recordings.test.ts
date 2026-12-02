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
beforeEach(() => { vi.resetAllMocks(); mock.rpc.mockResolvedValue({ data: [{ ...metadata, sync_status: 'ready' }], error: null }); });

describe('RPC validation', () => {
    it.each([
        ['null response', null], ['object instead of array', metadata],
        ['missing status', [metadata]], ['unknown status', [{ ...metadata, sync_status: 'uploaded' }]],
        ['string size', [{ ...metadata, size_bytes: '3', sync_status: 'ready' }]],
        ['zero size', [{ ...metadata, size_bytes: 0, sync_status: 'ready' }]],
        ['fractional size', [{ ...metadata, size_bytes: 1.5, sync_status: 'ready' }]],
        ['missing path', [{ ...metadata, storage_path: undefined, sync_status: 'ready' }]],
    ])('rejects %s', async (_label, data) => {
        mock.rpc.mockResolvedValue({ data });
        await expect(listCloudClips()).rejects.toMatchObject({ name: 'ZodError' });
    });
    it('accepts an empty account', async () => {
        mock.rpc.mockResolvedValue({ data: [] });
        await expect(listCloudClips()).resolves.toEqual([]);
    });
});
describe('recoverable clip uploads', () => {
    it('rejects oversized audio before reserving or uploading', async () => {
        await expect(uploadClip('A', { ...clip, audio: new Blob([new Uint8Array(600001)]) })).rejects.toThrow('quá lớn');
        expect(mock.insert).not.toHaveBeenCalled();
        expect(mock.upload).not.toHaveBeenCalled();
    });
    it('does not upload after a reservation permission failure', async () => {
        mock.insert.mockResolvedValue({ error: { code: '42501', message: 'permission denied' } });
        await expect(uploadClip('A', clip)).rejects.toThrow('permission denied');
        expect(mock.upload).not.toHaveBeenCalled();
    });
    it('rejects a ready row whose path does not match the uploaded object', async () => {
        mock.insert.mockResolvedValue({ error: null });
        mock.upload.mockResolvedValue({ error: null });
        mock.rpc.mockResolvedValue({ data: [{ ...metadata, storage_path: 'B/clip.wav', sync_status: 'ready' }] });
        await expect(uploadClip('A', clip)).rejects.toThrow('Chưa xác nhận');
    });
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
