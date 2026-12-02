import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecordingJournal } from './RecordingJournal';

const mocks = vi.hoisted(() => ({ upload: vi.fn(), listCloud: vi.fn(), listLocal: vi.fn(), success: vi.fn() }));
vi.mock('@/lib/audio/cloud-recordings', () => ({ listCloudClips: mocks.listCloud, uploadClip: mocks.upload }));
vi.mock('@/lib/audio/recordings', () => ({ listRecordings: mocks.listLocal }));
vi.mock('./CloudClips', () => ({ CloudClips: () => null }));
vi.mock('sonner', () => ({ toast: { success: mocks.success } }));

let client: QueryClient;
const onRecordingChange = vi.fn();
beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('URL', class extends URL {
        static createObjectURL() { return 'blob:test'; }
        static revokeObjectURL() {}
    });
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mocks.listCloud.mockResolvedValue([]);
    mocks.listLocal.mockResolvedValue(['one', 'two'].map(id => ({ id, userId: 'A', sentence: id, createdAt: '2026-12-02T00:00:00Z', audio: new Blob(['wav']) })));
});
afterEach(() => { client.clear(); vi.unstubAllGlobals(); });

it('serializes simultaneous clicks across clips and releases the lock after failure', async () => {
    let rejectUpload!: (error: Error) => void;
    mocks.upload.mockImplementationOnce(() => new Promise<void>((_resolve, reject) => { rejectUpload = reject; }));
    render(<QueryClientProvider client={client}><RecordingJournal userId="A" sentence="Hello" disabled={false} onRecordingChange={onRecordingChange} /></QueryClientProvider>);
    const buttons = await screen.findAllByRole('button', { name: 'Đồng bộ lên tài khoản' });
    // Both events happen before React can commit a loading/disabled render.
    act(() => { fireEvent.click(buttons[0]); fireEvent.click(buttons[0]); fireEvent.click(buttons[1]); });
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.success).not.toHaveBeenCalled();
    await act(async () => { rejectUpload(new Error('network interrupted')); });
    expect(await screen.findByText('network interrupted')).toBeVisible();
    mocks.upload.mockResolvedValueOnce(undefined);
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(2));
    expect(mocks.upload.mock.calls[1][1].id).toBe('two');
    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
});
