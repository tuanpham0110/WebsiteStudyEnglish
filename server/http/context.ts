import type { Context, Hono } from 'hono';
import type { z } from 'zod';
import type { PlanInfo } from '../../shared/schemas';
import type { Providers, TextChatProvider } from '../ai/types';
import type { AuthUser } from '../auth';
import type { QuotaKind, QuotaResult, Repo, ServiceOps } from '../data/repo';
import type { AppConfig, Env, PlanLimits } from '../env';
import { ApiError, logError, ProviderError } from '../errors';
import { readLimitedText } from '../lib/request-body';

// Shared request context and helpers for the route modules in server/routes.

export type AppDeps = {
    config: AppConfig;
    verifyToken: ((token: string) => Promise<AuthUser | null>) | null;
    repoFor: ((token: string) => Repo) | null;
    providers: Providers;
    checkDatabase?: () => Promise<boolean>;
    service?: ServiceOps | null;
    /** Outgoing HTTP for Web Push (injected in tests). */
    pushFetch?: typeof fetch;
};

export type Vars = { deps: AppDeps; user: AuthUser; repo: Repo; plan?: PlanInfo };
export type AppEnv = { Bindings: Env; Variables: Vars };
export type Ctx = Context<AppEnv>;
export type Router = Hono<AppEnv>;
/** The router behind the authentication middleware: `user` and `repo` are set. */
export type AuthedApp = Router;

/** Earlier turns sent to the model with each new message. */
export const HISTORY_LIMIT = 20;

export function requireText(c: Ctx): TextChatProvider {
    const { config, providers } = c.get('deps');
    if (!config.aiTextEnabled || !providers.text) {
        throw new ApiError('FEATURE_DISABLED', 'Tính năng AI chưa được bật trên máy chủ (chưa cấu hình nhà cung cấp AI).');
    }
    return providers.text;
}

export async function parseJson<T extends z.ZodType>(c: Ctx, schema: T, maxBytes: number): Promise<z.infer<T>> {
    const raw = await readLimitedText(c.req.raw, maxBytes);
    let json: unknown;
    try {
        json = raw ? JSON.parse(raw) : {};
    } catch {
        throw new ApiError('VALIDATION_ERROR', 'Dữ liệu không phải JSON hợp lệ.');
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
        throw new ApiError(
            'VALIDATION_ERROR',
            'Dữ liệu gửi lên không hợp lệ.',
            parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join('.'), message: i.message })),
        );
    }
    return parsed.data;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuidParam(c: Ctx): string {
    const id = c.req.param('id') ?? '';
    if (!UUID.test(id)) throw new ApiError('NOT_FOUND', 'Không tìm thấy dữ liệu.');
    return id;
}

/** The user's plan, looked up once per request. */
export async function planFor(c: Ctx): Promise<PlanInfo> {
    const cached = c.get('plan');
    if (cached) return cached;
    const row = await c.get('repo').getPlan(c.get('user').id);
    const plan: PlanInfo = { plan: row.plan === 'pro' ? 'pro' : 'free', currentPeriodEnd: row.current_period_end ?? null };
    c.set('plan', plan);
    return plan;
}

export function pickPlan(limits: PlanLimits): PlanLimits {
    return { chatPerDay: limits.chatPerDay, assistPerDay: limits.assistPerDay, evalPerDay: limits.evalPerDay, voiceSecondsPerDay: limits.voiceSecondsPerDay };
}

/** Per-user daily limits for the plan. Whole-app caps (config.limits.global*) are never raised. */
export function limitsFor(config: AppConfig, plan: PlanInfo): PlanLimits {
    return plan.plan === 'pro' ? config.proLimits : pickPlan(config.limits);
}

export async function consumeQuota(c: Ctx, kind: QuotaKind, requests: number, provider: { name: string; model: string }) {
    const { config } = c.get('deps');
    const limits = { ...config.limits, ...limitsFor(config, await planFor(c)) };
    const dailyLimit = { chat: limits.chatPerDay, assist: limits.assistPerDay, evaluation: limits.evalPerDay, stt: limits.assistPerDay }[kind];
    const result = await c.get('repo').consumeQuota({
        userId: c.get('user').id,
        kind,
        units: 1,
        requests,
        dailyLimit,
        minuteLimit: limits.aiPerMinute,
        globalLimit: limits.globalAiPerDay,
        globalMinuteLimit: limits.globalAiPerMinute,
        provider: provider.name,
        model: provider.model,
    });
    if (!result.allowed) throw quotaError(result);
    return result;
}

export async function withQuota<T>(c: Ctx, kind: QuotaKind, requests: number, provider: { name: string; model: string }, fn: () => Promise<T>): Promise<T> {
    const quota = await consumeQuota(c, kind, requests, provider);
    try {
        return await fn();
    } catch (error) {
        if (error instanceof ProviderError && quota.log_id) {
            await safe(() => c.get('repo').markUsageError(quota.log_id!, error.kind));
        }
        throw error;
    }
}

function quotaError(result: QuotaResult) {
    switch (result.reason) {
        case 'global_rate_limited':
            return new ApiError('RATE_LIMITED', 'AI đang bận do có nhiều người sử dụng. Hãy đợi khoảng một phút rồi thử lại.');
        case 'rate_limited':
            return new ApiError('RATE_LIMITED', 'Bạn gửi yêu cầu quá nhanh. Hãy đợi khoảng một phút rồi thử lại.');
        case 'fair_share':
            return new ApiError('QUOTA_EXCEEDED', `Hôm nay có rất nhiều người học, nên phần AI miễn phí còn lại được chia đều. Bạn đã dùng ${result.used ?? ''} lượt; hãy tiếp tục với lộ trình, từ vựng, ngữ pháp, nghe, đọc (không giới hạn) và dùng lại AI từ 7:00 sáng mai.`, {
                used: result.used,
                limit: result.limit,
            });
        case 'global_daily':
            return new ApiError('GLOBAL_LIMIT', 'Hệ thống đã dùng hết hạn mức AI miễn phí của hôm nay. Lộ trình, từ vựng, ngữ pháp, nghe và đọc vẫn dùng bình thường; AI mở lại lúc 7:00 sáng mai.');
        default:
            return new ApiError('QUOTA_EXCEEDED', `Bạn đã dùng hết ${result.limit ?? ''} lượt hôm nay. Hạn mức sẽ đặt lại lúc 00:00 UTC (7:00 sáng giờ Việt Nam).`, {
                used: result.used,
                limit: result.limit,
            });
    }
}

/** Run a side effect whose failure must not fail the request. */
export async function safe(fn: () => Promise<unknown>) {
    try {
        await fn();
    } catch (error) {
        logError('background', error);
    }
}
