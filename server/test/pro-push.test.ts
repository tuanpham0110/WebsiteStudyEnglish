/// <reference types="node" />
import { createECDH, webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { b64urlEncode } from '../push/webpush';
import { makeTestApp, USERS } from './fakes';

const A = USERS['token-a'].id;
const CRON = 'c'.repeat(40);

async function pushEnv() {
    const pair = (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign'])) as webcrypto.CryptoKeyPair;
    return {
        VAPID_PUBLIC_KEY: b64urlEncode(new Uint8Array(await webcrypto.subtle.exportKey('raw', pair.publicKey))),
        VAPID_PRIVATE_KEY: (await webcrypto.subtle.exportKey('jwk', pair.privateKey)).d!,
        VAPID_SUBJECT: 'mailto:admin@example.com',
        CRON_SECRET: CRON,
    };
}

function subscription(id: string, endpoint = 'https://fcm.googleapis.com/fcm/send/' + id) {
    const ecdh = createECDH('prime256v1');
    ecdh.generateKeys();
    return { id, user_id: A, endpoint, p256dh: b64urlEncode(ecdh.getPublicKey()), auth: b64urlEncode(webcrypto.getRandomValues(new Uint8Array(16))), words_due: 3 };
}

function recordingFetch(status = 201) {
    const calls: string[] = [];
    const fn = (async (url: string) => {
        calls.push(url);
        return new Response(null, { status });
    }) as unknown as typeof fetch;
    return { calls, fn };
}

describe('plans', () => {
    it('reports the plan, effective limits and both plans’ quotas', async () => {
        const { request, db } = makeTestApp({ env: { LIMIT_CHAT_PER_DAY: '30', LIMIT_PRO_CHAT_PER_DAY: '150' } });
        let body = await (await request('/api/config', { token: 'token-a' })).json();
        expect(body.plan).toEqual({ plan: 'free', currentPeriodEnd: null });
        expect(body.limits.chatPerDay).toBe(30);
        expect(body.planLimits.pro.chatPerDay).toBe(150);
        expect(body.pushPublicKey).toBeNull();

        db.pro.add(A);
        body = await (await request('/api/config', { token: 'token-a' })).json();
        expect(body.plan.plan).toBe('pro');
        expect(body.limits.chatPerDay).toBe(150);
    });

    it('applies the Pro daily limit to AI quota checks', async () => {
        const { request, db } = makeTestApp({ env: { LIMIT_ASSIST_PER_DAY: '5', LIMIT_PRO_ASSIST_PER_DAY: '50' } });
        db.pro.add(A);
        await request('/api/ai/assist', { method: 'POST', token: 'token-a', json: { task: 'translate', text: 'Hello', level: 'B1', explanationLanguage: 'vi' } });
        await request('/api/ai/assist', { method: 'POST', token: 'token-b', json: { task: 'translate', text: 'Hello', level: 'B1', explanationLanguage: 'vi' } });
        expect(db.quotaCalls.map((q) => q.dailyLimit)).toEqual([50, 5]);
    });
});

describe('push reminders', () => {
    it('is disabled until VAPID keys and the cron secret are configured', async () => {
        const { request } = makeTestApp();
        expect((await request('/api/push/dispatch', { method: 'POST', headers: { Authorization: `Bearer ${CRON}` } })).status).toBe(503);
    });

    it('requires the cron secret, sends encrypted reminders and records results', async () => {
        const remote = recordingFetch(201);
        const { request, db } = makeTestApp({ env: await pushEnv(), pushFetch: remote.fn });
        db.reminderQueue.push(subscription('s1'), subscription('s2', 'https://evil.example/collect'));

        expect((await request('/api/push/dispatch', { method: 'POST', headers: { Authorization: 'Bearer wrong' } })).status).toBe(401);
        expect(db.reminderQueue).toHaveLength(2);

        const res = await request('/api/push/dispatch', { method: 'POST', headers: { Authorization: `Bearer ${CRON}` } });
        expect(await res.json()).toEqual({ claimed: 1, delivered: 1 });
        // Endpoints outside the known push services are never contacted.
        expect(remote.calls).toEqual(['https://fcm.googleapis.com/fcm/send/s1']);
        expect(db.pushResults).toEqual([{ id: 's1', status: 201 }]);
    });

    it('sends a rate-limited test notification only to the caller’s devices', async () => {
        const remote = recordingFetch(410);
        const { request, db } = makeTestApp({ env: await pushEnv(), pushFetch: remote.fn });
        expect((await request('/api/push/test', { method: 'POST', token: 'token-a' })).status).toBe(400);

        db.pushSubscriptions.push(subscription('mine'), { ...subscription('theirs'), user_id: USERS['token-b'].id });
        const res = await request('/api/push/test', { method: 'POST', token: 'token-a' });
        expect(await res.json()).toEqual({ sent: 1, delivered: 0 });
        expect(remote.calls).toEqual(['https://fcm.googleapis.com/fcm/send/mine']);
        expect(db.pushResults).toEqual([{ id: 'mine', status: 410 }]);
        expect((await request('/api/push/test', { method: 'POST', token: 'token-a' })).status).toBe(429);
    });
});
