import type { AppConfigResponse } from '../../shared/schemas';
import { deleteAccountRequestSchema } from '../../shared/schemas';
import { limitsFor, parseJson, pickPlan, planFor, type AuthedApp } from '../http/context';

export function registerAccountRoutes(authed: AuthedApp) {
    authed.get('/config', async (c) => {
        const { config } = c.get('deps');
        const [usage, plan] = await Promise.all([c.get('repo').usageToday(), planFor(c)]);
        const limits = limitsFor(config, plan);
        const body: AppConfigResponse = {
            plan,
            planLimits: { free: pickPlan(config.limits), pro: config.proLimits },
            pushPublicKey: config.push?.publicKey ?? null,
            features: {
                pronunciationAssessment: Boolean(c.get('deps').providers.pronunciation),
                aiText: config.aiTextEnabled,
                aiVoice: config.aiVoiceEnabled,
                textModel: config.aiTextEnabled ? config.gemini?.textModel ?? null : null,
                liveModel: config.aiVoiceEnabled ? config.gemini?.liveModel ?? null : null,
            },
            limits: {
                chatPerDay: limits.chatPerDay,
                assistPerDay: limits.assistPerDay,
                evalPerDay: limits.evalPerDay,
                aiPerMinute: config.limits.aiPerMinute,
                voiceSecondsPerDay: limits.voiceSecondsPerDay,
                voiceSessionSeconds: config.limits.voiceSessionSeconds,
            },
            usage,
        };
        return c.json(body);
    });

    // ---- account deletion (requires typing DELETE in the UI)
    authed.delete('/account', async (c) => {
        await parseJson(c, deleteAccountRequestSchema, 200);
        await c.get('repo').deleteAuthUser(c.get('user').id);
        return c.body(null, 204);
    });
}
