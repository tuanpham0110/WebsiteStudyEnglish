import { Fragment, createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured } from '@/lib/env';

type AuthContextValue = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    /** True right after following a password-recovery link. */
    recovery: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// The Supabase SDK is the largest start-up dependency (~215 kB). Loading it after the
// first render lets public pages (landing, legal) paint without waiting for it.
const loadSupabase = () => import('@/lib/supabase').then((m) => m.supabase);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(isSupabaseConfigured);
    const [recovery, setRecovery] = useState(false);
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!isSupabaseConfigured) return;
        let active = true;
        let unsubscribe = () => {};
        let authEventReceived = false;
        let currentUserId: string | null = null;
        const applySession = (next: Session | null) => {
            if (!active) return;
            const nextId = next?.user.id ?? null;
            if (nextId !== currentUserId) {
                queryClient.clear();
                setRecovery(false);
            }
            currentUserId = nextId;
            setSession(next);
            setLoading(false);
        };
        void loadSupabase()
            .then((supabase) => {
                if (!active) return;
                if (!supabase) return applySession(null);
                const { data } = supabase.auth.onAuthStateChange((event, next) => {
                    if (!active) return;
                    authEventReceived = true;
                    applySession(next);
                    if (event === 'PASSWORD_RECOVERY') setRecovery(true);
                    if (event === 'SIGNED_OUT') {
                        setRecovery(false);
                        queryClient.clear();
                    }
                });
                unsubscribe = () => data.subscription.unsubscribe();
                void supabase.auth
                    .getSession()
                    .then(({ data, error }) => {
                        if (!authEventReceived) applySession(error ? null : data.session);
                    })
                    .catch(() => {
                        if (!authEventReceived) applySession(null);
                    });
            })
            .catch(() => {
                // The SDK chunk could not be loaded (offline, or removed by a deploy).
                if (!authEventReceived) applySession(null);
            });
        return () => {
            active = false;
            unsubscribe();
        };
    }, [queryClient]);

    const value = useMemo<AuthContextValue>(
        () => ({
            session,
            user: session?.user ?? null,
            loading,
            recovery,
            signOut: async () => {
                const supabase = await loadSupabase();
                const result = await supabase?.auth.signOut();
                if (result?.error) throw result.error;
            },
        }),
        [session, loading, recovery],
    );

    return <AuthContext.Provider value={value}><Fragment key={session?.user.id ?? 'guest'}>{children}</Fragment></AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}
