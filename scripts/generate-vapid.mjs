// Generate a VAPID key pair for Web Push (P-256) and a random CRON_SECRET.
// Prints values to copy into Cloudflare secrets / .dev.vars. Nothing is written to disk.
import { webcrypto } from 'node:crypto';

const b64url = (bytes) => Buffer.from(bytes).toString('base64url');
const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const publicKey = b64url(new Uint8Array(await webcrypto.subtle.exportKey('raw', pair.publicKey)));
const privateKey = (await webcrypto.subtle.exportKey('jwk', pair.privateKey)).d;
const cronSecret = b64url(webcrypto.getRandomValues(new Uint8Array(32)));

console.log(`VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log('VAPID_SUBJECT=mailto:<email-quan-tri>@<domain>');
console.log(`CRON_SECRET=${cronSecret}`);
console.error('\nGiữ VAPID_PRIVATE_KEY và CRON_SECRET bí mật. Đổi khóa VAPID sẽ làm mọi thiết bị phải bật lại thông báo.');
