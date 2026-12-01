// Runtime configuration for the API (Cloudflare Pages Functions bindings).
// Secrets come from `wrangler pages secret put` / the dashboard; plain vars from wrangler.toml.

export type Env = {
    SUPABASE_URL?: string;
    SUPABASE_PUBLISHABLE_KEY?: string;
    SUPABASE_SECRET_KEY?: string;
    GEMINI_API_KEY?: string;
    AZURE_SPEECH_KEY?: string;
    AZURE_SPEECH_ENDPOINT?: string;
    AZURE_PRONUNCIATION_ENABLED?: string;

    ALLOWED_ORIGINS?: string;
    AI_TEXT_ENABLED?: string;
    AI_VOICE_ENABLED?: string;
    GEMINI_TEXT_MODEL?: string;
    GEMINI_LIVE_MODEL?: string;
    GEMINI_LIVE_API_VERSION?: string;
    GEMINI_THINKING_LEVEL?: string;

    LIMIT_CHAT_PER_DAY?: string;
    LIMIT_ASSIST_PER_DAY?: string;
    LIMIT_EVAL_PER_DAY?: string;
    LIMIT_AI_PER_MINUTE?: string;
    LIMIT_VOICE_SECONDS_PER_DAY?: string;
    LIMIT_VOICE_SESSION_SECONDS?: string;
    LIMIT_GLOBAL_AI_PER_DAY?: string;
    LIMIT_GLOBAL_AI_PER_MINUTE?: string;
    LIMIT_GLOBAL_VOICE_SECONDS_PER_DAY?: string;
    LIMIT_VOICE_CONCURRENT_GLOBAL?: string;

    // Pro plan (bank transfer confirmed by an admin). Global caps still apply to everyone.
    LIMIT_PRO_CHAT_PER_DAY?: string;
    LIMIT_PRO_ASSIST_PER_DAY?: string;
    LIMIT_PRO_EVAL_PER_DAY?: string;
    LIMIT_PRO_VOICE_SECONDS_PER_DAY?: string;

    // Web Push (VAPID). Generate with `npm run gen:vapid`.
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_KEY?: string;
    VAPID_SUBJECT?: string;
    // Shared secret for the scheduled reminder dispatcher (POST /api/push/dispatch).
    CRON_SECRET?: string;
    PUSH_BATCH_USERS?: string;

    /** Service binding to workers/gemini-proxy (Gemini egress pinned to a US region). */
    GEMINI_PROXY?: { fetch(input: string, init?: RequestInit): Promise<Response> };
};

export type Limits = {
    chatPerDay: number;
    assistPerDay: number;
    evalPerDay: number;
    aiPerMinute: number;
    voiceSecondsPerDay: number;
    voiceSessionSeconds: number;
    globalAiPerDay: number;
    globalAiPerMinute: number;
    globalVoiceSecondsPerDay: number;
    voiceConcurrentGlobal: number;
};

export type PlanLimits = Pick<Limits, 'chatPerDay' | 'assistPerDay' | 'evalPerDay' | 'voiceSecondsPerDay'>;

export type AppConfig = {
    azureSpeech: { apiKey: string; endpoint: string } | null;
    supabase: { url: string; publishableKey: string; secretKey: string } | null;
    gemini: {
        apiKey: string;
        textModel: string;
        liveModel: string;
        liveApiVersion: 'v1beta' | 'v1alpha';
        thinkingLevel: string | null;
    } | null;
    aiTextEnabled: boolean;
    aiVoiceEnabled: boolean;
    allowedOrigins: string[];
    limits: Limits;
    proLimits: PlanLimits;
    push: { publicKey: string; privateKey: string; subject: string } | null;
    cronSecret: string | null;
    pushBatchUsers: number;
};

const MODEL_ID = /^[a-z0-9][a-z0-9.\-]{2,80}$/;

function int(value: string | undefined, fallback: number, min: number, max: number): number {
    const n = Number.parseInt(value ?? '', 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

function flag(value: string | undefined): boolean {
    return value?.trim().toLowerCase() === 'true';
}

export function loadConfig(env: Env): AppConfig {
    const supabase =
        env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_SECRET_KEY
            ? {
                    url: env.SUPABASE_URL.replace(/\/+$/, ''),
                    publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
                    secretKey: env.SUPABASE_SECRET_KEY,
                }
            : null;

    const textModel = env.GEMINI_TEXT_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const liveModel = env.GEMINI_LIVE_MODEL?.trim() || 'gemini-3.8-live';
    const gemini = env.GEMINI_API_KEY
        ? {
                apiKey: env.GEMINI_API_KEY,
                textModel: MODEL_ID.test(textModel) ? textModel : 'gemini-3.5-flash-lite',
                liveModel: MODEL_ID.test(liveModel) ? liveModel : 'gemini-3.8-live',
                liveApiVersion: env.GEMINI_LIVE_API_VERSION === 'v1alpha' ? ('v1alpha' as const) : ('v1beta' as const),
                thinkingLevel: /^(minimal|low|medium|high)$/.test(env.GEMINI_THINKING_LEVEL ?? '') ? env.GEMINI_THINKING_LEVEL! : null,
            }
        : null;

    return {
        azureSpeech: flag(env.AZURE_PRONUNCIATION_ENABLED) && env.AZURE_SPEECH_KEY &&
            /^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com\/?$/.test(env.AZURE_SPEECH_ENDPOINT ?? '')
            ? { apiKey: env.AZURE_SPEECH_KEY, endpoint: env.AZURE_SPEECH_ENDPOINT!.replace(/\/$/, '') } : null,
        supabase,
        gemini,
        // A feature is only on when explicitly enabled AND its provider is configured.
        aiTextEnabled: flag(env.AI_TEXT_ENABLED) && gemini !== null,
        aiVoiceEnabled: flag(env.AI_VOICE_ENABLED) && gemini !== null,
        allowedOrigins: (env.ALLOWED_ORIGINS ?? '')
            .split(',')
            .map((o) => o.trim().replace(/\/+$/, ''))
            .filter(Boolean),
        limits: {
            chatPerDay: int(env.LIMIT_CHAT_PER_DAY, 60, 0, 10_000),
            assistPerDay: int(env.LIMIT_ASSIST_PER_DAY, 40, 0, 10_000),
            evalPerDay: int(env.LIMIT_EVAL_PER_DAY, 15, 0, 10_000),
            aiPerMinute: int(env.LIMIT_AI_PER_MINUTE, 8, 1, 600),
            voiceSecondsPerDay: int(env.LIMIT_VOICE_SECONDS_PER_DAY, 900, 0, 86_400),
            // Kept under the provider's ~10 minute connection lifetime so no resumption is needed.
            voiceSessionSeconds: int(env.LIMIT_VOICE_SESSION_SECONDS, 300, 60, 540),
            globalAiPerDay: int(env.LIMIT_GLOBAL_AI_PER_DAY, 900, 0, 1_000_000),
            globalAiPerMinute: int(env.LIMIT_GLOBAL_AI_PER_MINUTE, 10, 1, 100_000),
            globalVoiceSecondsPerDay: int(env.LIMIT_GLOBAL_VOICE_SECONDS_PER_DAY, 7200, 0, 10_000_000),
            voiceConcurrentGlobal: int(env.LIMIT_VOICE_CONCURRENT_GLOBAL, 3, 0, 1000),
        },
        proLimits: {
            chatPerDay: int(env.LIMIT_PRO_CHAT_PER_DAY, 200, 0, 10_000),
            assistPerDay: int(env.LIMIT_PRO_ASSIST_PER_DAY, 120, 0, 10_000),
            evalPerDay: int(env.LIMIT_PRO_EVAL_PER_DAY, 40, 0, 10_000),
            voiceSecondsPerDay: int(env.LIMIT_PRO_VOICE_SECONDS_PER_DAY, 2700, 0, 86_400),
        },
        push:
            /^[A-Za-z0-9_-]{87}$/.test(env.VAPID_PUBLIC_KEY ?? '') &&
            /^[A-Za-z0-9_-]{43}$/.test(env.VAPID_PRIVATE_KEY ?? '') &&
            /^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(env.VAPID_SUBJECT ?? '')
                ? { publicKey: env.VAPID_PUBLIC_KEY!, privateKey: env.VAPID_PRIVATE_KEY!, subject: env.VAPID_SUBJECT! }
                : null,
        cronSecret: (env.CRON_SECRET ?? '').length >= 32 ? env.CRON_SECRET! : null,
        // Each user costs up to 3 push requests plus 2 DB calls per run: stay under the
        // Workers free-plan limit of 50 subrequests per invocation.
        pushBatchUsers: int(env.PUSH_BATCH_USERS, 12, 1, 15),
    };
}
