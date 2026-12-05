import { getScenario } from '../../shared/roleplay';
import {
    conversationReportRequestSchema,
    speakingEndRequestSchema,
    speakingStartRequestSchema,
    speakingTurnRequestSchema,
    type SpeakingStartResponse,
} from '../../shared/schemas';
import { roleplaySystemPrompt, speakingSystemPrompt } from '../ai/prompts';
import type { VoiceStartResult } from '../data/repo';
import { ApiError } from '../errors';
import { HISTORY_LIMIT, limitsFor, parseJson, planFor, requireText, safe, uuidParam, withQuota, type AuthedApp } from '../http/context';
import { EnglishEvaluationService } from '../services/evaluation';

const FALLBACK_SESSION_SECONDS = 1800;

export function registerSpeakingRoutes(authed: AuthedApp) {
    // ---- speaking sessions
    authed.post('/speaking/sessions', async (c) => {
        const { config, providers } = c.get('deps');
        const body = await parseJson(c, speakingStartRequestSchema, 2_000);
        const user = c.get('user');
        const repo = c.get('repo');
        const scenario = getScenario(body.scenarioId);
        if (body.scenarioId && !scenario) throw new ApiError('VALIDATION_ERROR', 'Tình huống nhập vai không tồn tại.');

        if (body.transport === 'fallback') {
            const text = requireText(c);
            const session = await repo.createFallbackSession({
                minuteLimit: config.limits.aiPerMinute,
                userId: user.id,
                provider: `${text.name}+browser-speech`,
                model: text.model,
                level: body.level,
                topic: body.topic ?? null,
                scenarioId: scenario?.id ?? null,
                maxSeconds: FALLBACK_SESSION_SECONDS,
            });
            const opening = scenario?.opening ?? openingLine(body.topic);
            await repo.appendTranscripts(user.id, session.id, [{ role: 'assistant', text: opening }]);
            const response: SpeakingStartResponse = {
                transport: 'fallback',
                sessionId: session.id,
                maxSeconds: FALLBACK_SESSION_SECONDS,
                opening,
            };
            return c.json(response);
        }

        const live = providers.live;
        if (!config.aiVoiceEnabled || !live) {
            throw new ApiError('FEATURE_DISABLED', 'Luyện nói realtime chưa được bật trên máy chủ. Bạn có thể dùng chế độ dự phòng.');
        }
        const voice = body.voice ?? 'Kore';
        const start = await repo.startVoiceSession({
            userId: user.id,
            provider: live.name,
            model: live.model,
            level: body.level,
            topic: body.topic ?? null,
            scenarioId: scenario?.id ?? null,
            sessionSeconds: config.limits.voiceSessionSeconds,
            userDailySeconds: limitsFor(config, await planFor(c)).voiceSecondsPerDay,
            minuteLimit: config.limits.aiPerMinute,
            globalDailySeconds: config.limits.globalVoiceSecondsPerDay,
            globalConcurrent: config.limits.voiceConcurrentGlobal,
        });
        if (!start.allowed || !start.session_id || !start.max_seconds) {
            if (start.reason === 'session_active') {
                let leaseUntil: string | null = null;
                await safe(async () => {
                    leaseUntil = await repo.voiceLeaseUntil(user.id);
                });
                throw sessionActiveError(leaseUntil);
            }
            throw voiceQuotaError(start);
        }

        const systemInstruction = scenario
            ? roleplaySystemPrompt({ scenario, level: body.level, forVoice: true })
            : speakingSystemPrompt({ level: body.level, topic: body.topic, forVoice: true });
        try {
            const grant = await live.createSession({ systemInstruction, voice, maxSeconds: start.max_seconds, expiresAt: start.expires_at });
            const response: SpeakingStartResponse = {
                transport: 'realtime',
                sessionId: start.session_id,
                provider: 'gemini',
                model: live.model,
                token: grant.token,
                wsUrl: grant.wsUrl,
                setup: grant.setup,
                maxSeconds: start.max_seconds,
                expiresAt: grant.expiresAt,
                voice,
                inputSampleRate: grant.inputSampleRate,
                outputSampleRate: grant.outputSampleRate,
            };
            return c.json(response);
        } catch (error) {
            await safe(() => repo.finishSpeakingSession(user.id, start.session_id!, 'failed', 'token_error'));
            throw error;
        }
    });

    // Fallback mode only: one text turn (browser STT → AI text → browser TTS).
    authed.post('/speaking/sessions/:id/turn', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, speakingTurnRequestSchema, 4_000);
        const user = c.get('user');
        const repo = c.get('repo');
        const session = await repo.getSpeakingSession(user.id, uuidParam(c));
        if (!session) throw new ApiError('NOT_FOUND', 'Không tìm thấy phiên luyện nói.');
        if (session.transport !== 'fallback' || session.status !== 'active') {
            throw new ApiError('VALIDATION_ERROR', 'Phiên này không nhận lượt nói văn bản.');
        }
        if (Date.now() - Date.parse(session.started_at) > session.max_seconds * 1000) {
            throw new ApiError('QUOTA_EXCEEDED', 'Phiên luyện nói đã hết thời lượng cho phép.');
        }
        const history = (await repo.listTranscripts(user.id, session.id)).slice(-HISTORY_LIMIT);
        const scenario = getScenario(session.scenario_id);
        const system = scenario
            ? roleplaySystemPrompt({ scenario, level: session.level, forVoice: true })
            : speakingSystemPrompt({ level: session.level, topic: session.topic, forVoice: false });
        const reply = await withQuota(c, 'chat', 1, text, () =>
            text.complete({ system, history: [...history, { role: 'user', text: body.text }], maxOutputTokens: 400 }),
        );
        const clean = stripForSpeech(reply);
        await repo.appendTranscripts(user.id, session.id, [
            { role: 'user', text: body.text },
            { role: 'assistant', text: clean },
        ]);
        return c.json({ reply: clean });
    });

    authed.post('/speaking/sessions/:id/end', async (c) => {
        const body = await parseJson(c, speakingEndRequestSchema, 400_000);
        const user = c.get('user');
        const repo = c.get('repo');
        const session = await repo.getSpeakingSession(user.id, uuidParam(c));
        if (!session) throw new ApiError('NOT_FOUND', 'Không tìm thấy phiên luyện nói.');
        if (session.transport === 'realtime' && body.transcript?.length) {
            const existing = await repo.listTranscripts(user.id, session.id);
            if (existing.length === 0) await repo.appendTranscripts(user.id, session.id, body.transcript);
        }
        const result = await repo.finishSpeakingSession(user.id, session.id, body.status, body.errorCode);
        if (!result.ok) throw new ApiError('NOT_FOUND', 'Không tìm thấy phiên luyện nói.');
        return c.json({ durationSeconds: result.duration_seconds ?? 0, status: result.status });
    });

    authed.post('/speaking/sessions/:id/report', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, conversationReportRequestSchema, 1_000);
        const user = c.get('user');
        const repo = c.get('repo');
        const session = await repo.getSpeakingSession(user.id, uuidParam(c));
        if (!session) throw new ApiError('NOT_FOUND', 'Không tìm thấy phiên luyện nói.');
        if (session.status === 'active') throw new ApiError('VALIDATION_ERROR', 'Hãy kết thúc phiên trước khi tạo báo cáo.');
        if (session.report) return c.json(session.report);
        const lines = await repo.listTranscripts(user.id, session.id);
        if (!lines.some((l) => l.role === 'user')) {
            throw new ApiError('VALIDATION_ERROR', 'Không có lời nói nào của bạn được ghi nhận trong phiên này.');
        }
        const report = await withQuota(c, 'evaluation', 1, text, () =>
            new EnglishEvaluationService(text).sessionReport({
                lines,
                level: session.level,
                language: body.explanationLanguage,
                source: 'speech',
            }),
        );
        await repo.saveSessionReport(user.id, session.id, report);
        return c.json(report);
    });
}

/**
 * A realtime lease lasts as long as the provider token it was issued with, because
 * that token cannot be revoked: ending or closing the previous session does not free it.
 */
export function sessionActiveError(leaseUntil: string | null, now = Date.now()) {
    const seconds = leaseUntil ? Math.ceil((Date.parse(leaseUntil) - now) / 1000) : NaN;
    if (!Number.isFinite(seconds) || seconds <= 0) {
        return new ApiError('SESSION_ACTIVE', 'Phiên luyện nói trước vẫn đang giữ chỗ. Hãy đợi ít phút rồi thử lại, hoặc dùng chế độ dự phòng ngay.');
    }
    const minutes = Math.floor(seconds / 60);
    const wait = minutes > 0 ? `${minutes} phút ${seconds % 60} giây` : `${seconds} giây`;
    return new ApiError(
        'SESSION_ACTIVE',
        `Phiên luyện nói trước vẫn giữ chỗ cho tới khi mã kết nối của nó hết hạn (kể cả khi bạn đã kết thúc hoặc đóng trang). Bạn có thể bắt đầu phiên realtime mới sau khoảng ${wait}, hoặc dùng chế độ dự phòng ngay.`,
        { retryAfterSeconds: seconds },
    );
}

function voiceQuotaError(result: VoiceStartResult) {
    switch (result.reason) {
        case 'rate_limited':
            return new ApiError('RATE_LIMITED', 'Bạn thao tác quá nhanh. Hãy đợi khoảng một phút rồi thử lại.');
        case 'global_concurrent':
            return new ApiError('GLOBAL_LIMIT', 'Đang có quá nhiều người luyện nói cùng lúc. Vui lòng thử lại sau ít phút hoặc dùng chế độ dự phòng.');
        case 'global_daily_voice':
            return new ApiError('GLOBAL_LIMIT', 'Hệ thống đã dùng hết thời lượng luyện nói miễn phí hôm nay. Bạn vẫn có thể dùng chế độ dự phòng.');
        default:
            return new ApiError('QUOTA_EXCEEDED', 'Bạn đã dùng hết thời lượng luyện nói realtime hôm nay.', {
                usedSeconds: result.used_seconds,
                limitSeconds: result.limit_seconds,
            });
    }
}

function openingLine(topic: string | undefined) {
    if (!topic || topic === 'Free talk') return "Hi! It's nice to talk with you. How has your day been so far?";
    return `Hi! Today let's talk about ${topic.toLowerCase()}. To start, can you tell me a little about your experience with it?`;
}

/** Text that will be read by a speech synthesizer should not contain markdown. */
export function stripForSpeech(text: string) {
    return text
        .replace(/\*\*|__|`|#+\s/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
