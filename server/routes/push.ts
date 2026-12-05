import { bearerToken } from '../auth';
import { ApiError } from '../errors';
import type { AuthedApp, Router } from '../http/context';
import { mapLimit, PUSH_SERVICE, sendPush, type PushMessage } from '../push/webpush';

/** Public (cron-authenticated) push routes. */
export function registerPushDispatchRoute(app: Router) {
    // Scheduled study reminders. Called by a scheduler (e.g. Supabase pg_cron + pg_net)
    // with `Authorization: Bearer <CRON_SECRET>`; every run claims a small batch.
    app.post('/push/dispatch', async (c) => {
        const { config, service, pushFetch } = c.get('deps');
        if (!config.cronSecret || !config.push || !service) {
            throw new ApiError('FEATURE_DISABLED', 'Thông báo nhắc học chưa được cấu hình.');
        }
        const token = bearerToken(c.req.header('Authorization')) ?? '';
        if (!(await constantTimeEqual(token, config.cronSecret))) throw new ApiError('UNAUTHORIZED', 'Không có quyền.');
        const targets = (await service.claimDueReminders(config.pushBatchUsers)).filter((t) => PUSH_SERVICE.test(t.endpoint)).slice(0, 45);
        const results = await mapLimit(targets, 6, async (t) => ({
            id: t.id,
            status: await sendPush(t, reminderMessage(t.words_due), config.push!, pushFetch),
        }));
        await service.recordPushResults(results);
        return c.json({ claimed: targets.length, delivered: results.filter((r) => r.status >= 200 && r.status < 300).length });
    });
}

export function registerPushRoutes(authed: AuthedApp) {
    // ---- Web Push: send a test notification to the caller's own devices
    authed.post('/push/test', async (c) => {
        const { config, service, pushFetch } = c.get('deps');
        if (!config.push || !service) throw new ApiError('FEATURE_DISABLED', 'Thông báo đẩy chưa được cấu hình trên máy chủ.');
        const repo = c.get('repo');
        const subscriptions = (await repo.listPushSubscriptions()).filter((s) => PUSH_SERVICE.test(s.endpoint));
        if (subscriptions.length === 0) throw new ApiError('VALIDATION_ERROR', 'Thiết bị này chưa bật thông báo.');
        if (!(await repo.claimPushTest(c.get('user').id))) {
            throw new ApiError('RATE_LIMITED', 'Bạn vừa gửi thử. Hãy đợi một phút rồi thử lại.');
        }
        const message: PushMessage = { title: 'EnglishAI', body: 'Thông báo đã hoạt động. Bạn sẽ được nhắc học vào giờ đã chọn.', url: '/app/settings', tag: 'test' };
        const results = await mapLimit(subscriptions, 5, async (s) => ({ id: s.id, status: await sendPush(s, message, config.push!, pushFetch) }));
        await service.recordPushResults(results);
        const delivered = results.filter((r) => r.status >= 200 && r.status < 300).length;
        return c.json({ sent: results.length, delivered });
    });
}

function reminderMessage(wordsDue: number): PushMessage {
    return wordsDue > 0
        ? { title: 'Đến giờ học tiếng Anh', body: `Bạn có ${wordsDue} từ đến hạn ôn. Chỉ cần 5 phút để giữ nhịp học.`, url: '/app/vocabulary?tab=review', tag: 'reminder' }
        : { title: 'Đến giờ học tiếng Anh', body: 'Hôm nay bạn chưa học. Dành 5 phút luyện nói hoặc làm một bài ngữ pháp nhé.', url: '/app', tag: 'reminder' };
}

async function constantTimeEqual(a: string, b: string) {
    const encoder = new TextEncoder();
    const [x, y] = await Promise.all([
        crypto.subtle.digest('SHA-256', encoder.encode(a)),
        crypto.subtle.digest('SHA-256', encoder.encode(b)),
    ]);
    const xa = new Uint8Array(x);
    const ya = new Uint8Array(y);
    let diff = 0;
    for (let i = 0; i < xa.length; i++) diff |= xa[i] ^ ya[i];
    return diff === 0;
}
