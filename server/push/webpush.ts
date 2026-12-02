// Web Push without third-party services: payload encryption (RFC 8291, aes128gcm,
// RFC 8188 framing) and VAPID authentication (RFC 8292), using WebCrypto only so
// the same code runs in Cloudflare Workers and Node.

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type VapidConfig = { publicKey: string; privateKey: string; subject: string };

const encoder = new TextEncoder();
const RECORD_SIZE = 4096;

export function b64urlEncode(bytes: Uint8Array): string {
    let binary = '';
    for (const b of bytes) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(value: string): Uint8Array<ArrayBuffer> {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let offset = 0;
    for (const p of parts) {
        out.set(p, offset);
        offset += p.length;
    }
    return out;
}

async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
    const k = await crypto.subtle.importKey('raw', new Uint8Array(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, new Uint8Array(data)));
}

/** HKDF-SHA-256 with output ≤ 32 bytes (a single expand block). */
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number) {
    const prk = await hmac(salt, ikm);
    return (await hmac(prk, concat(info, new Uint8Array([1])))).slice(0, length);
}

function validateTarget(target: PushTarget) {
    const ua = b64urlDecode(target.p256dh);
    const auth = b64urlDecode(target.auth);
    if (ua.length !== 65 || ua[0] !== 4) throw new Error('invalid p256dh key');
    if (auth.length !== 16) throw new Error('invalid auth secret');
    return { ua, auth };
}

/** Encrypt one payload for one subscription (single record, no padding). */
export async function encryptPayload(target: PushTarget, payload: Uint8Array, salt = crypto.getRandomValues(new Uint8Array(16))) {
    const { ua, auth } = validateTarget(target);
    if (payload.length > RECORD_SIZE - 17 - 86) throw new Error('payload too large');

    const local = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    const asPublic = new Uint8Array((await crypto.subtle.exportKey('raw', local.publicKey)) as ArrayBuffer);
    const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, local.privateKey, 256));

    // RFC 8291 §3.4
    const keyInfo = concat(encoder.encode('WebPush: info\0'), ua, asPublic);
    const ikm = await hkdf(auth, ecdhSecret, keyInfo, 32);
    const cek = await hkdf(salt, ikm, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
    const nonce = await hkdf(salt, ikm, encoder.encode('Content-Encoding: nonce\0'), 12);

    const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    // 0x02 marks the last (only) record.
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(payload, new Uint8Array([2]))));

    const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
    header.set(salt, 0);
    new DataView(header.buffer).setUint32(16, RECORD_SIZE);
    header[20] = asPublic.length;
    header.set(asPublic, 21);
    return concat(header, ciphertext);
}

async function signingKey(vapid: VapidConfig) {
    const pub = b64urlDecode(vapid.publicKey);
    if (pub.length !== 65 || pub[0] !== 4) throw new Error('invalid VAPID public key');
    return crypto.subtle.importKey(
        'jwk',
        { kty: 'EC', crv: 'P-256', x: b64urlEncode(pub.slice(1, 33)), y: b64urlEncode(pub.slice(33, 65)), d: vapid.privateKey, ext: false },
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign'],
    );
}

/** `Authorization: vapid t=<JWT>, k=<public key>` for the push service origin. */
export async function vapidAuthorization(endpoint: string, vapid: VapidConfig, now = Date.now()) {
    const audience = new URL(endpoint).origin;
    const header = b64urlEncode(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const claims = b64urlEncode(encoder.encode(JSON.stringify({ aud: audience, exp: Math.floor(now / 1000) + 12 * 3600, sub: vapid.subject })));
    const input = `${header}.${claims}`;
    // WebCrypto ECDSA returns r||s (64 bytes), the JOSE ES256 signature format.
    const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await signingKey(vapid), encoder.encode(input)));
    return `vapid t=${input}.${b64urlEncode(signature)}, k=${vapid.publicKey}`;
}

export type PushMessage = { title: string; body: string; url: string; tag?: string };

/** Send one notification. Returns the push service HTTP status (0 on network error). */
export async function sendPush(target: PushTarget, message: PushMessage, vapid: VapidConfig, fetchImpl: typeof fetch = fetch): Promise<number> {
    try {
        const body = await encryptPayload(target, encoder.encode(JSON.stringify(message)));
        const response = await fetchImpl(target.endpoint, {
            method: 'POST',
            redirect: 'error',
            headers: {
                Authorization: await vapidAuthorization(target.endpoint, vapid),
                'Content-Encoding': 'aes128gcm',
                'Content-Type': 'application/octet-stream',
                TTL: String(12 * 3600),
                Urgency: 'normal',
            },
            body,
            signal: AbortSignal.timeout(8000),
        });
        await response.body?.cancel().catch(() => undefined);
        return response.status;
    } catch {
        return 0;
    }
}

/** Run `fn` over items with bounded concurrency. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
    const results: R[] = new Array(items.length);
    let next = 0;
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await fn(items[index]);
        }
    });
    await Promise.all(workers);
    return results;
}

export const PUSH_SERVICE = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com)\//;
