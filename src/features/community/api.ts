import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Level } from '@shared/constants';
import { db, unwrap } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export type LeaderboardEntry = { rank: number; display_name: string; level: Level; xp: number; is_me: boolean };
export type Leaderboard = {
    scope: 'global' | 'friends';
    week_start: string;
    week_end: string;
    entries: LeaderboardEntry[];
    me: { xp: number; rank: number | null; opted_in: boolean };
};
export type FriendPerson = { user_id: string; display_name: string; level: Level; since?: string; created_at?: string };
export type FriendsData = { friend_code: string; friends: FriendPerson[]; incoming: FriendPerson[]; outgoing: FriendPerson[] };

const SEND_ERRORS: Record<string, string> = {
    not_found: 'Không tìm thấy mã bạn bè này. Hãy kiểm tra lại 8 ký tự.',
    self: 'Đây là mã của chính bạn.',
    already_friends: 'Hai bạn đã là bạn bè.',
    already_pending: 'Bạn đã gửi lời mời cho người này.',
    rate_limited: 'Bạn gửi quá nhiều lời mời. Hãy thử lại sau một giờ.',
    too_many_pending: 'Bạn có quá nhiều lời mời đang chờ. Hãy hủy bớt.',
    too_many_friends: 'Danh sách bạn bè đã đạt giới hạn 200 người.',
    their_friends_full: 'Danh sách bạn bè của người này đã đủ 200 người.',
    recently_sent: 'Bạn đã gửi lời mời cho người này 3 lần hôm nay. Hãy thử lại vào ngày mai.',
};

export function useLeaderboard(scope: 'global' | 'friends', weekOffset: number) {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['leaderboard', user?.id, scope, weekOffset],
        enabled: Boolean(user),
        staleTime: 60_000,
        queryFn: async () => unwrap(await db().rpc('get_leaderboard', { p_scope: scope, p_week_offset: weekOffset })) as Leaderboard,
    });
}

export function useFriends() {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['friends', user?.id],
        enabled: Boolean(user),
        staleTime: 30_000,
        queryFn: async () => unwrap(await db().rpc('list_friends')) as FriendsData,
    });
}

export function useFriendMutations() {
    const { user } = useAuth();
    const qc = useQueryClient();
    const invalidate = () => {
        void qc.invalidateQueries({ queryKey: ['friends'] });
        void qc.invalidateQueries({ queryKey: ['leaderboard'] });
    };
    const send = useMutation({
        mutationFn: async (code: string) => {
            const result = unwrap(await db().rpc('send_friend_request', { p_code: code.trim().toUpperCase() })) as {
                ok: boolean;
                reason?: string;
                status?: 'pending' | 'accepted';
                display_name?: string | null;
            };
            if (!result.ok) throw new Error(SEND_ERRORS[result.reason ?? ''] ?? 'Không gửi được lời mời.');
            return result;
        },
        onSuccess: invalidate,
    });
    const respond = useMutation({
        mutationFn: async ({ userId, accept }: { userId: string; accept: boolean }) => {
            const { error } = await db().rpc('respond_friend_request', { p_requester: userId, p_accept: accept });
            if (error) throw new Error(SEND_ERRORS[error.message] ?? error.message);
        },
        onSuccess: invalidate,
    });
    const remove = useMutation({
        mutationFn: async (otherId: string) => {
            unwrap(
                await db()
                    .from('friendships')
                    .delete()
                    .or(`and(requester_id.eq.${user!.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${user!.id})`),
            );
        },
        onSuccess: invalidate,
    });
    const regenerate = useMutation({
        mutationFn: async () => unwrap(await db().rpc('regenerate_friend_code')) as string,
        onSuccess: () => {
            invalidate();
            void qc.invalidateQueries({ queryKey: ['profile'] });
        },
    });
    return { send, respond, remove, regenerate };
}
