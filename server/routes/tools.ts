import { assistRequestSchema, pronunciationRequestSchema, sttRequestSchema, writingEvaluateRequestSchema } from '../../shared/schemas';
import { decodePronunciationAudio } from '../ai/azure-pronunciation';
import { ApiError } from '../errors';
import { parseJson, requireText, safe, withQuota, type AuthedApp } from '../http/context';
import { EnglishEvaluationService } from '../services/evaluation';

/** One-shot AI helpers: assist, writing feedback, speech-to-text, pronunciation. */
export function registerToolRoutes(authed: AuthedApp) {
    // ---- one-shot helpers: translate / explain vocabulary / rewrite / grammar check
    authed.post('/ai/assist', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, assistRequestSchema, 8_000);
        const result = await withQuota(c, 'assist', 1, text, () =>
            new EnglishEvaluationService(text).assist(body.task, body.text, body.level, body.explanationLanguage),
        );
        if (result.task === 'translate' && body.messageId) {
            await safe(() => c.get('repo').setMessageTranslation(body.messageId!, result.result.translation));
        }
        return c.json(result);
    });

    // ---- writing feedback
    authed.post('/writing/evaluate', async (c) => {
        const text = requireText(c);
        const body = await parseJson(c, writingEvaluateRequestSchema, 32_000);
        const feedback = await withQuota(c, 'evaluation', 1, text, () =>
            new EnglishEvaluationService(text).evaluateWriting({
                text: body.text,
                type: body.type,
                prompt: body.prompt,
                level: body.level,
                language: body.explanationLanguage,
            }),
        );
        await safe(() =>
            c.get('repo').insertProgress({
                userId: c.get('user').id,
                activity: 'writing',
                refId: body.type,
                itemsCount: body.text.split(/\s+/).filter(Boolean).length,
                completed: true,
            }),
        );
        return c.json(feedback);
    });

    // ---- server-side speech-to-text (pronunciation practice on browsers without Web Speech)
    authed.post('/stt', async (c) => {
        const { providers } = c.get('deps');
        const text = requireText(c);
        if (!providers.stt) throw new ApiError('FEATURE_DISABLED', 'Nhận dạng giọng nói phía máy chủ chưa được bật.');
        const body = await parseJson(c, sttRequestSchema, 1_500_000);
        const transcript = await withQuota(c, 'stt', 1, text, () =>
            providers.stt!.transcribe({ audioBase64: body.audio, mimeType: body.mimeType }),
        );
        return c.json({ transcript });
    });

    authed.post('/pronunciation/assess', async (c) => {
        const provider = c.get('deps').providers.pronunciation;
        if (!provider) throw new ApiError('FEATURE_DISABLED', 'Chấm phát âm âm học chưa được cấu hình.');
        const body = await parseJson(c, pronunciationRequestSchema, 660_000);
        const audio = decodePronunciationAudio(body.audio);
        return c.json(await withQuota(c, 'stt', 1, provider, () => provider.assess(audio, body.referenceText)));
    });
}
