// Opt-in sync of voice-journal clips to the user's private Supabase Storage folder.
// A metadata row (capped per user in the database) must exist before the file
// can be uploaded; Storage policies only allow <user id>/<clip id>.wav.
import { db, unwrap } from '@/lib/supabase';
import type { SavedRecording } from './recordings';

export const VOICE_BUCKET = 'voice-journal';
export const MAX_CLOUD_BYTES = 600_000;

export type CloudClip = { id: string; sentence: string; recorded_at: string; size_bytes: number; storage_path: string };

function friendly(message: string) {
    const limit = /voice_clip_limit:(\d+)/.exec(message);
    if (limit) return new Error(`Tài khoản đã có ${limit[1]} bản ghi đồng bộ (tối đa). Hãy xóa bớt bản cũ.`);
    if (/bucket not found/i.test(message)) return new Error('Kho lưu trữ chưa được tạo trên máy chủ. Hãy báo quản trị viên chạy migration mới.');
    return new Error(message);
}

export async function listCloudClips(): Promise<CloudClip[]> {
    return (unwrap(await db().from('voice_clips').select('id, sentence, recorded_at, size_bytes, storage_path').order('recorded_at', { ascending: false }).limit(100)) ??
        []) as CloudClip[];
}

export async function uploadClip(userId: string, recording: SavedRecording): Promise<void> {
    if (recording.audio.size > MAX_CLOUD_BYTES) throw new Error('Bản ghi quá lớn để đồng bộ (tối đa khoảng 15 giây).');
    const path = `${userId}/${recording.id}.wav`;
    const row = await db()
        .from('voice_clips')
        .insert({
            id: recording.id,
            user_id: userId,
            sentence: recording.sentence.slice(0, 300) || '—',
            recorded_at: recording.createdAt,
            size_bytes: recording.audio.size,
            storage_path: path,
        });
    if (row.error) {
        // Metadata may exist after an interrupted upload. Retry the object upload
        // instead of reporting success for a missing file.
        if (row.error.code !== '23505') throw friendly(row.error.message);
    }
    const { error } = await db().storage.from(VOICE_BUCKET).upload(path, recording.audio, { contentType: 'audio/wav', upsert: false });
    if (error) {
        if (String(error.statusCode) === '409' ||
            (String(error.statusCode) === '400' && /^(the resource|asset) already exists\.?$/i.test(error.message))) return;
        // Keep the reservation: a lost response does not prove the upload failed.
        // Retrying is safe; deleting metadata here could orphan a successful file.
        throw friendly(error.message);
    }
}

export async function downloadClip(clip: CloudClip): Promise<Blob> {
    const { data, error } = await db().storage.from(VOICE_BUCKET).download(clip.storage_path);
    if (error || !data) throw friendly(error?.message ?? 'Không tải được bản ghi.');
    return data.type === 'audio/wav' ? data : new Blob([data], { type: 'audio/wav' });
}

export async function deleteCloudClip(clip: CloudClip): Promise<void> {
    const { error } = await db().storage.from(VOICE_BUCKET).remove([clip.storage_path]);
    if (error && !/not found/i.test(error.message)) throw friendly(error.message);
    unwrap(await db().from('voice_clips').delete().eq('id', clip.id));
}
