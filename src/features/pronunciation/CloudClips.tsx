import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudDownload, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Alert, Skeleton } from '@/components/ui/feedback';
import { errorMessage } from '@/lib/api';
import { deleteCloudClip, downloadClip, listCloudClips, type CloudClip } from '@/lib/audio/cloud-recordings';
import { saveRecording } from '@/lib/audio/recordings';

function CloudRow({ clip, userId, onLocalSaved, isLocal }: { clip: CloudClip; userId: string; onLocalSaved: () => void; isLocal: boolean }) {
    const qc = useQueryClient();
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    useEffect(() => () => {
        if (url) URL.revokeObjectURL(url);
    }, [url]);
    const remove = useMutation({
        mutationFn: () => deleteCloudClip(clip),
        onSuccess: () => { setDeleteOpen(false); void qc.invalidateQueries({ queryKey: ['cloud-clips'] }); },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const loadBlob = async () => {
        setLoading(true);
        try {
            return await downloadClip(clip);
        } catch (error) {
            toast.error(errorMessage(error));
            return null;
        } finally {
            setLoading(false);
        }
    };
    const play = async () => {
        const blob = await loadBlob();
        if (blob) setUrl(URL.createObjectURL(blob));
    };
    const keepOnDevice = async () => {
        const blob = await loadBlob();
        if (!blob) return;
        try {
            await saveRecording({ id: clip.id, userId, sentence: clip.sentence, createdAt: clip.recorded_at, audio: blob });
            toast.success('Đã lưu bản ghi vào thiết bị này.');
            onLocalSaved();
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };
    return (
        <li className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-sm font-medium">{clip.sentence}</p>
            <p className="text-xs text-muted">
                {new Date(clip.recorded_at).toLocaleString('vi-VN')} · {Math.round(clip.size_bytes / 1024)} KB
            </p>
            {clip.sync_status !== 'ready' ? (
                <Alert tone="warning">Chưa hoàn tất đồng bộ. {isLocal ? 'Hãy giữ bản trên thiết bị và nhấn “Đồng bộ lên tài khoản” ở bản ghi đó để thử lại.' : 'Hãy mở thiết bị có bản ghi gốc để thử đồng bộ lại.'}</Alert>
            ) : url ? (
                <audio src={url} controls autoPlay className="w-full" />
            ) : (
                <Button size="sm" variant="outline" loading={loading} onClick={() => void play()}>
                    Nghe
                </Button>
            )}
            <div className="flex flex-wrap gap-2">
                {!isLocal && clip.sync_status === 'ready' && (
                    <Button size="sm" variant="ghost" onClick={() => void keepOnDevice()}>
                        <CloudDownload className="h-4 w-4" aria-hidden /> Lưu vào thiết bị này
                    </Button>
                )}
                <Button size="sm" variant="ghost" loading={remove.isPending} onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4" aria-hidden /> Xóa khỏi tài khoản
                </Button>
            </div>
            <ConfirmDialog open={deleteOpen} onClose={() => { if (!remove.isPending) setDeleteOpen(false); }} onConfirm={() => remove.mutate()} title="Xóa bản ghi khỏi tài khoản?" description="Bản ghi đồng bộ sẽ bị xóa trên mọi thiết bị. Bản đã lưu riêng trên thiết bị vẫn còn." danger loading={remove.isPending} />
        </li>
    );
}

/** Clips synced to the account, available on every device the user signs in on. */
export function CloudClips({ userId, localIds, onLocalSaved }: { userId: string; localIds: Set<string>; onLocalSaved: () => void }) {
    const clips = useQuery({ queryKey: ['cloud-clips', userId], queryFn: listCloudClips, staleTime: 30_000 });
    return (
        <div className="space-y-3">
            <h3 className="text-sm font-semibold">Trên tài khoản (mọi thiết bị)</h3>
            {clips.isError ? (
                <Alert tone="warning">{errorMessage(clips.error)}</Alert>
            ) : !clips.data ? (
                <Skeleton className="h-16 w-full" />
            ) : clips.data.length === 0 ? (
                <p className="text-sm text-muted">Chưa có bản ghi nào được đồng bộ. Nhấn “Đồng bộ lên tài khoản” ở bản ghi bạn muốn giữ.</p>
            ) : (
                <ul className="max-h-[28rem] space-y-3 overflow-y-auto">
                    {clips.data.map((clip) => (
                        <CloudRow key={clip.id} clip={clip} userId={userId} isLocal={localIds.has(clip.id)} onLocalSaved={onLocalSaved} />
                    ))}
                </ul>
            )}
        </div>
    );
}
