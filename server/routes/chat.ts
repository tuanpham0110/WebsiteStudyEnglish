import { streamSSE } from 'hono/streaming';
import { getScenario } from '../../shared/roleplay';
import { chatStreamRequestSchema, conversationReportRequestSchema } from '../../shared/schemas';
import { chatSystemPrompt, roleplaySystemPrompt } from '../ai/prompts';
import type { ChatTurn } from '../ai/types';
import { ApiError, logError, ProviderError, toApiError } from '../errors';
import { consumeQuota, HISTORY_LIMIT, parseJson, requireText, safe, uuidParam, withQuota, type AuthedApp } from '../http/context';
import { EnglishEvaluationService } from '../services/evaluation';

export function registerChatRoutes(authed: AuthedApp) {
    // ---- AI chat (streaming)
    authed.post('/chat/stream', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, chatStreamRequestSchema, 16_000);
        const user = c.get('user');
        const repo = c.get('repo');
        const evaluation = new EnglishEvaluationService(text);

        let conversation = body.conversationId ? await repo.getConversation(body.conversationId) : null;
        if (body.conversationId && !conversation) throw new ApiError('NOT_FOUND', 'Không tìm thấy hội thoại.');
        const scenario = getScenario(conversation?.scenario_id ?? body.scenarioId);
        if (body.scenarioId && !scenario) throw new ApiError('VALIDATION_ERROR', 'Tình huống nhập vai không tồn tại.');

        const quota = await consumeQuota(c, 'chat', body.autoCorrect ? 2 : 1, text);

        if (!conversation) {
            conversation = await repo.createConversation({
                user_id: user.id,
                title: scenario ? scenario.title : titleFrom(body.message),
                kind: scenario ? 'roleplay' : 'chat',
                mode: scenario ? 'roleplay' : body.mode,
                level: body.level,
                topic: body.topic || null,
                scenario_id: scenario?.id ?? null,
                auto_correct: body.autoCorrect,
            });
        }
        const conversationId = conversation.id;
        const history: ChatTurn[] = (await repo.recentMessages(conversationId, HISTORY_LIMIT)).map((m) => ({
            role: m.role,
            text: m.content,
        }));
        if (scenario && history.length === 0) history.push({ role: 'assistant', text: scenario.opening });
        const userMessage = await repo.insertMessage({ conversationId, userId: user.id, role: 'user', content: body.message });
        history.push({ role: 'user', text: body.message });

        const system = scenario
            ? roleplaySystemPrompt({ scenario, level: body.level, forVoice: false })
            : chatSystemPrompt({
                    mode: conversation.mode === 'roleplay' ? body.mode : conversation.mode,
                    level: body.level,
                    topic: body.topic ?? conversation.topic,
                    explanationLanguage: body.explanationLanguage,
                    autoCorrect: body.autoCorrect,
                });

        // The correction runs in parallel with the streamed reply and never blocks it.
        const correctionPromise = body.autoCorrect
            ? evaluation.correctMessage(body.message, body.level, body.explanationLanguage).catch((error) => {
                    logError('correction', error);
                    return null;
                })
            : Promise.resolve(null);

        const abort = new AbortController();
        return streamSSE(c, async (stream) => {
            stream.onAbort(() => abort.abort());
            await stream.writeSSE({ event: 'meta', data: JSON.stringify({ conversationId, userMessageId: userMessage.id }) });
            let reply = '';
            try {
                for await (const delta of text.streamChat({ system, history, maxOutputTokens: 1024, signal: abort.signal })) {
                    reply += delta;
                    await stream.writeSSE({ event: 'delta', data: JSON.stringify({ text: delta }) });
                }
            } catch (error) {
                if (!abort.signal.aborted) {
                    if (error instanceof ProviderError && quota.log_id) await safe(() => repo.markUsageError(quota.log_id!, error.kind));
                    const apiError = toApiError(error);
                    if (apiError.code !== 'PROVIDER_QUOTA') logError('chat_stream', error);
                    await stream.writeSSE({ event: 'error', data: JSON.stringify(apiError.toBody().error) });
                }
            }
            let assistantMessageId: string | null = null;
            if (reply.trim()) {
                assistantMessageId = (
                    await repo.insertMessage({ conversationId, userId: user.id, role: 'assistant', content: reply.trim() })
                ).id;
            }
            const correction = await correctionPromise;
            if (correction) {
                await safe(() => repo.setMessageCorrection(userMessage.id, correction));
                if (!abort.signal.aborted) {
                    await stream.writeSSE({ event: 'correction', data: JSON.stringify({ messageId: userMessage.id, correction }) });
                }
            }
            if (!abort.signal.aborted) {
                await stream.writeSSE({ event: 'done', data: JSON.stringify({ assistantMessageId }) });
            }
        });
    });

    // ---- end-of-conversation report (chat & roleplay)
    authed.post('/conversations/:id/report', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, conversationReportRequestSchema, 1_000);
        const repo = c.get('repo');
        const id = uuidParam(c);
        const conversation = await repo.getConversation(id);
        if (!conversation) throw new ApiError('NOT_FOUND', 'Không tìm thấy hội thoại.');
        const messages = await repo.recentMessages(id, 80);
        if (messages.filter((m) => m.role === 'user').length < 2) {
            throw new ApiError('VALIDATION_ERROR', 'Cần ít nhất 2 tin nhắn của bạn để tạo báo cáo.');
        }
        const report = await withQuota(c, 'evaluation', 1, text, () =>
            new EnglishEvaluationService(text).sessionReport({
                lines: messages.map((m) => ({ role: m.role, text: m.content })),
                level: conversation.level,
                language: body.explanationLanguage,
                source: 'chat',
            }),
        );
        await repo.saveConversationReport(id, report);
        if (conversation.kind === 'roleplay') {
            await safe(() => repo.insertProgress({ userId: c.get('user').id, activity: 'roleplay', refId: conversation.scenario_id ?? undefined, completed: true }));
        }
        return c.json(report);
    });
}

function titleFrom(message: string) {
    const firstLine = message.split('\n')[0].trim();
    return firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine || 'New conversation';
}
