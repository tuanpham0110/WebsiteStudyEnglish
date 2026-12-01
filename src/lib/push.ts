// Web Push subscription for study reminders. The subscription (endpoint + keys)
// is stored in Supabase under RLS; the server sends with its VAPID key.
import { db, unwrap } from './supabase';

export type PushSupport = 'supported' | 'unsupported' | 'insecure' | 'ios-needs-install';

export function pushSupport(): PushSupport {
    if (typeof window === 'undefined') return 'unsupported';
    if (!window.isSecureContext) return 'insecure';
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    if (/iPad|iPhone|iPod/.test(navigator.userAgent) && !standalone) return 'ios-needs-install';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
    return 'supported';
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
    const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function toBase64url(buffer: ArrayBuffer | null): string {
    if (!buffer) throw new Error('Trình duyệt không trả khóa thông báo.');
    let binary = '';
    for (const b of new Uint8Array(buffer)) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function registration() {
    await navigator.serviceWorker.register('/sw.js');
    return navigator.serviceWorker.ready;
}

export async function currentSubscription(): Promise<PushSubscription | null> {
    if (pushSupport() !== 'supported') return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Ask for permission, subscribe this browser and store the subscription. */
export async function enablePush(userId: string, publicKey: string): Promise<void> {
    const support = pushSupport();
    if (support === 'ios-needs-install') throw new Error('Trên iPhone/iPad, hãy thêm EnglishAI vào Màn hình chính rồi mở từ biểu tượng đó để bật thông báo.');
    if (support !== 'supported') throw new Error('Trình duyệt này không hỗ trợ thông báo đẩy (cần HTTPS).');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Bạn chưa cho phép thông báo. Hãy bật lại trong cài đặt trang của trình duyệt.');
    const reg = await registration();
    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
        subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
    }
    const json = { endpoint: subscription.endpoint, p256dh: toBase64url(subscription.getKey('p256dh')), auth: toBase64url(subscription.getKey('auth')) };
    unwrap(
        await db()
            .from('push_subscriptions')
            .upsert(
                { user_id: userId, ...json, user_agent: navigator.userAgent.slice(0, 200) },
                { onConflict: 'user_id,endpoint', ignoreDuplicates: true },
            ),
    );
}

/** Unsubscribe this browser and forget it on the server. */
export async function disablePush(userId: string): Promise<void> {
    const subscription = await currentSubscription();
    if (!subscription) return;
    unwrap(await db().from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', subscription.endpoint));
    await subscription.unsubscribe();
}
