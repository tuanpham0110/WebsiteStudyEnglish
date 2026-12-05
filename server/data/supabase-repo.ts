import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '../../shared/database.types';

type Db = SupabaseClient<Database>;
import type { AppConfig } from '../env';
import { ApiError } from '../errors';
import type { ConversationRow, PushSubscriptionRow, ReminderTarget, Repo, ServiceOps, SpeakingSessionRow } from './repo';

const VOICE_BUCKET = 'voice-journal';

export function createServiceOps(config: SupabaseConfig): ServiceOps {
    const admin = adminClient(config);
    return {
        async claimDueReminders(limitUsers) {
            return (check('claim_due_reminders', await admin.rpc('claim_due_reminders', { p_limit: limitUsers })) ?? []) as ReminderTarget[];
        },
        async recordPushResults(results) {
            if (results.length === 0) return;
            check('record_push_results', await admin.rpc('record_push_results', { p_results: results }));
        },
    };
}

type SupabaseConfig = NonNullable<AppConfig['supabase']>;

const NO_SESSION = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } as const;

// Admin clients carry no user session, so the secret key's service_role (BYPASSRLS)
// applies. They are cached per isolate; user clients are created per request.
const adminClients = new Map<string, Db>();

export function adminClient(config: SupabaseConfig): Db {
    let client = adminClients.get(config.url);
    if (!client) {
        client = createClient<Database>(config.url, config.secretKey, { auth: NO_SESSION });
        adminClients.set(config.url, client);
    }
    return client;
}

function userClient(config: SupabaseConfig, accessToken: string): Db {
    return createClient<Database>(config.url, config.publishableKey, {
        auth: NO_SESSION,
        accessToken: async () => accessToken,
    });
}

class DbError extends Error {
    constructor(scope: string, message: string) {
        super(`${scope}: ${message}`);
    }
}

function check<T>(scope: string, result: { data: T; error: { message: string } | null }): T {
    if (result.error) throw new DbError(scope, result.error.message);
    return result.data;
}

/** A jsonb result: its shape is defined by the SQL function, and typed by the Repo interface. */
function json<T>(scope: string, result: { data: Json; error: { message: string } | null }): T {
    return check(scope, result) as T;
}

/** Plain data (AI reports, corrections) stored in a jsonb column. */
function toJson(value: unknown): Json {
    return value as Json;
}

function one<T>(scope: string, result: { data: T | null; error: { message: string } | null }): T {
    const data = check(scope, result);
    if (data === null) throw new DbError(scope, 'no row returned');
    return data;
}

export function createSupabaseRepo(config: SupabaseConfig, accessToken: string): Repo {
    const admin = adminClient(config);
    const db = userClient(config, accessToken);

    return {
        async consumeQuota(i) {
            return json(
                'consume_ai_quota',
                await admin.rpc('consume_ai_quota', {
                    p_user: i.userId,
                    p_kind: i.kind,
                    p_units: i.units,
                    p_requests: i.requests,
                    p_user_daily_limit: i.dailyLimit,
                    p_user_minute_limit: i.minuteLimit,
                    p_global_daily_limit: i.globalLimit,
                    p_global_minute_limit: i.globalMinuteLimit,
                    p_provider: i.provider,
                    p_model: i.model,
                }),
            );
        },

        async markUsageError(logId, code) {
            check('mark_usage_error', await admin.rpc('mark_usage_error', { p_log_id: logId, p_code: code }));
        },

        async startVoiceSession(i) {
            return json(
                'start_voice_session',
                await admin.rpc('start_voice_session', {
                    p_user: i.userId,
                    p_provider: i.provider,
                    p_model: i.model,
                    p_level: i.level,
                    p_topic: i.topic,
                    p_scenario: i.scenarioId,
                    p_session_seconds: i.sessionSeconds,
                    p_user_daily_seconds: i.userDailySeconds,
                    p_user_minute_limit: i.minuteLimit,
                    p_global_daily_seconds: i.globalDailySeconds,
                    p_global_concurrent: i.globalConcurrent,
                }),
            );
        },

        async voiceLeaseUntil(userId) {
            // A lease never outlives the longest grant (540 s), so recent rows are enough.
            const rows = check(
                'voice_lease',
                await admin
                    .from('usage_logs')
                    .select('meta')
                    .eq('user_id', userId)
                    .eq('kind', 'voice_session')
                    .gte('created_at', new Date(Date.now() - 15 * 60_000).toISOString())
                    .limit(20),
            ) as { meta: { lease_until?: string } | null }[] | null;
            const now = Date.now();
            const ends = (rows ?? []).map((r) => Date.parse(r.meta?.lease_until ?? '')).filter((t) => Number.isFinite(t) && t > now);
            return ends.length ? new Date(Math.max(...ends)).toISOString() : null;
        },

        async createFallbackSession(i) {
            const result = await admin.rpc('create_fallback_session', {
                p_user: i.userId, p_provider: i.provider, p_model: i.model, p_level: i.level,
                p_topic: i.topic, p_scenario: i.scenarioId, p_max_seconds: i.maxSeconds, p_minute_limit: i.minuteLimit,
            });
            if (result.error?.message.includes('fallback_rate_limited')) {
                throw new ApiError('RATE_LIMITED', 'Bạn tạo phiên quá nhanh. Hãy đợi khoảng một phút rồi thử lại.');
            }
            return { id: one<string>('create_fallback_session', result) };
        },

        async finishSpeakingSession(userId, sessionId, status, errorCode) {
            return json(
                'finish_speaking_session',
                await admin.rpc('finish_speaking_session', {
                    p_user: userId,
                    p_session: sessionId,
                    p_status: status,
                    p_error_code: errorCode ?? null,
                }),
            );
        },

        async getSpeakingSession(userId, sessionId) {
            return check(
                'get_speaking_session',
                await admin
                    .from('speaking_sessions')
                    .select('id, user_id, transport, status, level, topic, scenario_id, max_seconds, started_at, report')
                    .eq('id', sessionId)
                    .eq('user_id', userId)
                    .maybeSingle(),
            ) as SpeakingSessionRow | null;
        },

        async appendTranscripts(userId, sessionId, lines) {
            if (lines.length === 0) return;
            check(
                'append_transcripts',
                await admin.rpc('append_speaking_transcripts', { p_user: userId, p_session: sessionId, p_lines: lines }),
            );
        },

        async listTranscripts(userId, sessionId) {
            const rows = check(
                'list_transcripts',
                await admin
                    .from('speaking_transcripts')
                    .select('role, text')
                    .eq('session_id', sessionId)
                    .eq('user_id', userId)
                    .order('seq', { ascending: true })
                    .limit(400),
            );
            return (rows ?? []) as { role: 'user' | 'assistant'; text: string }[];
        },

        async saveSessionReport(userId, sessionId, report) {
            check(
                'save_session_report',
                await admin.from('speaking_sessions').update({ report: toJson(report) }).eq('id', sessionId).eq('user_id', userId),
            );
        },

        async deleteAuthUser(userId) {
            // Storage files are not removed by the row cascade; delete them first.
            for (let round = 0; round < 10; round++) {
                const listed = await admin.storage.from(VOICE_BUCKET).list(userId, { limit: 100 });
                if (listed.error) {
                    // A missing bucket means nothing was ever uploaded.
                    if (/not found/i.test(listed.error.message)) break;
                    throw new DbError('list_voice_clips', listed.error.message);
                }
                if (!listed.data?.length) break;
                const removed = await admin.storage.from(VOICE_BUCKET).remove(listed.data.map((f) => `${userId}/${f.name}`));
                if (removed.error) throw new DbError('remove_voice_clips', removed.error.message);
            }
            const { error } = await admin.auth.admin.deleteUser(userId);
            if (error) throw new DbError('delete_user', error.message);
        },

        async getPlan(userId) {
            return json('user_plan', await admin.rpc('user_plan', { p_user: userId }));
        },

        async claimPushTest(userId) {
            return Boolean(check('claim_push_test', await admin.rpc('claim_push_test', { p_user: userId })));
        },

        async listPushSubscriptions() {
            return (check('list_push', await db.from('push_subscriptions').select('id, endpoint, p256dh, auth').limit(10)) ?? []) as PushSubscriptionRow[];
        },

        async getConversation(id) {
            return check(
                'get_conversation',
                await db
                    .from('conversations')
                    .select('id, user_id, title, kind, mode, level, topic, scenario_id, auto_correct')
                    .eq('id', id)
                    .maybeSingle(),
            ) as ConversationRow | null;
        },

        async createConversation(input) {
            return check(
                'create_conversation',
                await db
                    .from('conversations')
                    .insert(input)
                    .select('id, user_id, title, kind, mode, level, topic, scenario_id, auto_correct')
                    .single(),
            ) as ConversationRow;
        },

        async recentMessages(conversationId, limit) {
            const rows = check(
                'recent_messages',
                await db
                    .from('messages')
                    .select('id, role, content, created_at')
                    .eq('conversation_id', conversationId)
                    .order('created_at', { ascending: false })
                    .limit(limit),
            );
            return (rows ?? []).reverse() as Awaited<ReturnType<Repo['recentMessages']>>;
        },

        async insertMessage(input) {
            return one(
                'insert_message',
                await db
                    .from('messages')
                    .insert({
                        conversation_id: input.conversationId,
                        user_id: input.userId,
                        role: input.role,
                        content: input.content.slice(0, 8000),
                    })
                    .select('id')
                    .single(),
            );
        },

        async setMessageCorrection(messageId, correction) {
            check('set_correction', await db.from('messages').update({ correction: toJson(correction) }).eq('id', messageId));
        },

        async setMessageTranslation(messageId, translation) {
            const rows = check(
                'set_translation',
                await db.from('messages').update({ translation_vi: translation.slice(0, 8000) }).eq('id', messageId).select('id'),
            );
            return (rows ?? []).length > 0;
        },

        async saveConversationReport(conversationId, report) {
            check('save_conversation_report', await db.from('conversations').update({ report: toJson(report) }).eq('id', conversationId));
        },

        async usageToday() {
            return json('get_my_usage_today', await db.rpc('get_my_usage_today'));
        },

        async insertProgress(input) {
            check(
                'insert_progress',
                await db.from('learning_progress').insert({
                    user_id: input.userId,
                    activity: input.activity,
                    ref_id: input.refId ?? null,
                    items_count: Math.min(1000, Math.max(0, input.itemsCount ?? 0)),
                    completed: input.completed ?? false,
                }),
            );
        },
    };
}
