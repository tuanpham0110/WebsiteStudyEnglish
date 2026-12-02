/// <reference types="node" />
import { createECDH, createPublicKey, verify, webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { b64urlDecode, b64urlEncode, encryptPayload, sendPush, vapidAuthorization } from '../push/webpush';

// http_ece is an independent implementation of RFC 8188/8291 used only to decrypt.
const ece = createRequire(import.meta.url)('http_ece') as {
    decrypt(buffer: Buffer, params: { version: string; privateKey: ReturnType<typeof createECDH>; authSecret: string }): Buffer;
};

function browserSubscription() {
    const ecdh = createECDH('prime256v1');
    ecdh.generateKeys();
    const auth = webcrypto.getRandomValues(new Uint8Array(16));
    return { ecdh, target: { endpoint: 'https://fcm.googleapis.com/fcm/send/xyz', p256dh: b64urlEncode(ecdh.getPublicKey()), auth: b64urlEncode(auth) } };
}

async function vapidKeys() {
    const pair = (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as webcrypto.CryptoKeyPair;
    const publicKey = b64urlEncode(new Uint8Array(await webcrypto.subtle.exportKey('raw', pair.publicKey)));
    const privateKey = (await webcrypto.subtle.exportKey('jwk', pair.privateKey)).d!;
    return { publicKey, privateKey, subject: 'mailto:admin@example.com' };
}

describe('web push encryption (RFC 8291)', () => {
    it('produces aes128gcm content that an independent implementation decrypts', async () => {
        const { ecdh, target } = browserSubscription();
        const message = JSON.stringify({ title: 'Ôn bài nào', body: 'Bạn có 5 từ đến hạn.', url: '/app/vocabulary' });
        const body = await encryptPayload(target, new TextEncoder().encode(message));
        // Header: 16-byte salt, record size 4096, key id length 65.
        expect(new DataView(body.buffer).getUint32(16)).toBe(4096);
        expect(body[20]).toBe(65);
        const plain = ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ecdh, authSecret: target.auth });
        expect(plain.toString('utf8')).toBe(message);
    });

    it('rejects malformed subscription keys', async () => {
        await expect(encryptPayload({ endpoint: 'https://fcm.googleapis.com/x', p256dh: 'AAAA', auth: 'AAAA' }, new Uint8Array(1))).rejects.toThrow(/p256dh/);
    });
});

describe('VAPID (RFC 8292)', () => {
    it('signs an ES256 JWT for the push service origin', async () => {
        const vapid = await vapidKeys();
        const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', vapid, Date.UTC(2026, 11, 1));
        const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
        expect(match).not.toBeNull();
        const [, h, c, s, k] = match!;
        expect(k).toBe(vapid.publicKey);
        expect(JSON.parse(Buffer.from(h, 'base64url').toString())).toEqual({ typ: 'JWT', alg: 'ES256' });
        expect(JSON.parse(Buffer.from(c, 'base64url').toString())).toEqual({
            aud: 'https://fcm.googleapis.com',
            exp: Date.UTC(2026, 11, 1) / 1000 + 12 * 3600,
            sub: 'mailto:admin@example.com',
        });
        const pub = b64urlDecode(vapid.publicKey);
        const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64urlEncode(pub.slice(1, 33)), y: b64urlEncode(pub.slice(33)) }, format: 'jwk' });
        expect(verify('sha256', Buffer.from(`${h}.${c}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))).toBe(true);
    });

    it('sends with the required headers and reports the status', async () => {
        const vapid = await vapidKeys();
        const { target } = browserSubscription();
        const calls: { url: string; init: RequestInit }[] = [];
        const status = await sendPush(target, { title: 't', body: 'b', url: '/app' }, vapid, (async (url: string, init: RequestInit) => {
            calls.push({ url, init });
            return new Response(null, { status: 201 });
        }) as unknown as typeof fetch);
        expect(status).toBe(201);
        expect(calls[0].init.redirect).toBe('error');
        const headers = calls[0].init.headers as Record<string, string>;
        expect(headers['Content-Encoding']).toBe('aes128gcm');
        expect(headers.TTL).toBe('43200');
        expect(headers.Authorization).toMatch(/^vapid t=/);
        expect(await sendPush(target, { title: 't', body: 'b', url: '/' }, vapid, (async () => {
            throw new TypeError('network');
        }) as unknown as typeof fetch)).toBe(0);
    });
});
