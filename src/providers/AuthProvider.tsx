import { Fragment, createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

type AuthContextValue = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    /** True right after following a password-recovery link. */
    recovery: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(Boolean(supabase));
    const [recovery, setRecovery] = useState(false);
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!supabase) return;
        let active = true;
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
        void supabase.auth.getSession().then(({ data, error }) => {
            if (!authEventReceived) applySession(error ? null : data.session);
        }).catch(() => {
            if (!authEventReceived) applySession(null);
        });
        return () => {
            active = false;
            data.subscription.unsubscribe();
        };
    }, [queryClient]);

    const value = useMemo<AuthContextValue>(
        () => ({
            session,
            user: session?.user ?? null,
            loading,
            recovery,
            signOut: async () => {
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
