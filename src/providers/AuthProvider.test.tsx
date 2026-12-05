import { act, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { AuthProvider, useAuth } from './AuthProvider';

const auth = vi.hoisted(() => ({
    getSession: vi.fn(), signOut: vi.fn(), unsubscribe: vi.fn(),
    listener: null as ((event: AuthChangeEvent, session: Session | null) => void) | null,
}));
vi.mock('@/lib/supabase', () => ({ supabase: { auth: {
    getSession: auth.getSession, signOut: auth.signOut,
    onAuthStateChange: (callback: typeof auth.listener) => {
        auth.listener = callback;
        return { data: { subscription: { unsubscribe: auth.unsubscribe } } };
    },
} } }));
// Configured regardless of the machine's .env files (CI has none).
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true, env: { supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k', apiBase: '' } }));

const session = (id: string) => ({ user: { id }, access_token: `token-${id}` }) as Session;
let client: QueryClient;
let latest: ReturnType<typeof useAuth>;
function Probe() {
    latest = useAuth();
    return <div>{latest.loading ? 'loading' : latest.user?.id ?? 'guest'}</div>;
}
const mount = () => render(<QueryClientProvider client={client}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>);
/** The SDK is loaded with a dynamic import: wait until the provider subscribed. */
const subscribed = () => waitFor(() => expect(auth.listener).not.toBeNull());
beforeEach(() => {
    vi.clearAllMocks();
    auth.listener = null;
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    auth.getSession.mockResolvedValue({ data: { session: session('A') }, error: null });
});
afterEach(() => client.clear());

describe('authentication lifecycle', () => {
    it('renders the page right away and resolves the session once the SDK has loaded', async () => {
        mount();
        expect(screen.getByText('loading')).toBeInTheDocument();
        expect(await screen.findByText('A')).toBeInTheDocument();
    });
    it('does not restore a stale bootstrap session after sign-out', async () => {
        let resolve!: (value: unknown) => void;
        auth.getSession.mockImplementation(() => new Promise((r) => { resolve = r; }));
        mount();
        await subscribed();
        act(() => auth.listener?.('SIGNED_OUT', null));
        await act(async () => resolve({ data: { session: session('A') }, error: null }));
        expect(screen.getByText('guest')).toBeInTheDocument();
    });
    it('clears cached private data on a direct account switch, but not token refresh', async () => {
        mount();
        await screen.findByText('A');
        client.setQueryData(['conversation', 'private'], { text: 'A secret' });
        act(() => auth.listener?.('TOKEN_REFRESHED', session('A')));
        expect(client.getQueryData(['conversation', 'private'])).toBeDefined();
        act(() => auth.listener?.('SIGNED_IN', session('B')));
        expect(screen.getByText('B')).toBeInTheDocument();
        expect(client.getQueryData(['conversation', 'private'])).toBeUndefined();
    });
    it('leaves the loading state when bootstrap rejects', async () => {
        auth.getSession.mockRejectedValue(new Error('network unavailable'));
        mount();
        expect(await screen.findByText('guest')).toBeInTheDocument();
    });
    it('surfaces sign-out failures instead of pretending the session is gone', async () => {
        auth.signOut.mockResolvedValue({ error: new Error('logout failed') });
        mount();
        await waitFor(() => expect(latest.loading).toBe(false));
        await expect(latest.signOut()).rejects.toThrow('logout failed');
        expect(screen.getByText('A')).toBeInTheDocument();
    });
});
