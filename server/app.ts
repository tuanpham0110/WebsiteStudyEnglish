import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bearerToken } from './auth';
import { ApiError, logError, toApiError } from './errors';
import type { AppDeps, AppEnv } from './http/context';
import type { Env } from './env';
import { isAllowedOrigin } from './http/origin';
import { registerAccountRoutes } from './routes/account';
import { registerChatRoutes } from './routes/chat';
import { registerPushDispatchRoute, registerPushRoutes } from './routes/push';
import { registerSpeakingRoutes } from './routes/speaking';
import { registerToolRoutes } from './routes/tools';

export type { AppDeps } from './http/context';
export { isAllowedOrigin } from './http/origin';
export { sessionActiveError, stripForSpeech } from './routes/speaking';

export function createApp(resolveDeps: (env: Env) => AppDeps) {
    const app = new Hono<AppEnv>().basePath('/api');

    app.use('*', async (c, next) => {
        c.set('deps', resolveDeps(c.env ?? {}));
        await next();
        c.header('Cache-Control', 'no-store');
        c.header('X-Content-Type-Options', 'nosniff');
    });

    // CORS: same-origin requests (Pages serves the SPA and the API together) plus an explicit allowlist.
    app.use('*', async (c, next) => {
        const origin = c.req.header('Origin');
        const allowed = !origin || isAllowedOrigin(origin, c.req.url, c.get('deps').config.allowedOrigins);
        if (!allowed) {
            throw new ApiError('FORBIDDEN', 'Origin không được phép.');
        }
        return cors({
            origin: (o) => (o && allowed ? o : ''),
            allowHeaders: ['Authorization', 'Content-Type'],
            allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
            maxAge: 600,
        })(c, next);
    });

    app.onError((error, c) => {
        const apiError = toApiError(error);
        if (apiError.code === 'INTERNAL' || apiError.code === 'PROVIDER_ERROR') logError(`${c.req.method} ${c.req.path}`, error);
        return c.json(apiError.toBody(), apiError.status as 400);
    });
    app.notFound((c) => c.json(new ApiError('NOT_FOUND', 'Không tìm thấy endpoint.').toBody(), 404));

    // ------------------------------------------------------------ public
    app.get('/health', async (c) => {
        const { config, checkDatabase } = c.get('deps');
        const database = checkDatabase ? await checkDatabase().catch(() => false) : config.supabase !== null;
        return c.json({
            ok: database,
            database,
            features: { aiText: config.aiTextEnabled, aiVoice: config.aiVoiceEnabled },
        }, database ? 200 : 503);
    });
    registerPushDispatchRoute(app);

    // ------------------------------------------------------------ authenticated
    const authed = new Hono<AppEnv>();
    authed.use('*', async (c, next) => {
        const { verifyToken, repoFor } = c.get('deps');
        if (!verifyToken || !repoFor) {
            throw new ApiError('FEATURE_DISABLED', 'Máy chủ chưa được cấu hình cơ sở dữ liệu (Supabase).');
        }
        const token = bearerToken(c.req.header('Authorization'));
        const user = token ? await verifyToken(token) : null;
        if (!token || !user) throw new ApiError('UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.');
        c.set('user', user);
        c.set('repo', repoFor(token));
        await next();
    });
    registerAccountRoutes(authed);
    registerChatRoutes(authed);
    registerToolRoutes(authed);
    registerSpeakingRoutes(authed);
    registerPushRoutes(authed);

    app.route('/', authed);
    return app;
}
