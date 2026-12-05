import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { App } from './App';
import { shouldRetryQuery } from './lib/api-errors';
import { installChunkReload } from './lib/chunk-reload';
import { AuthProvider } from './providers/AuthProvider';
import { ThemeProvider, useTheme } from './providers/ThemeProvider';
import { FestiveProvider } from './providers/FestiveProvider';
import { SnowFall } from './components/decor/SnowFall';
import { FestiveBackdrop } from './components/decor/FestiveBackdrop';
import { SantaFollower } from './components/decor/SantaFollower';
import './index.css';

installChunkReload();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js').catch(() => {});
}

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: shouldRetryQuery, refetchOnWindowFocus: false },
    },
});

function ThemedToaster() {
    const { resolved } = useTheme();
    return <Toaster theme={resolved} position="top-center" richColors closeButton />;
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <ThemeProvider>
                <FestiveProvider>
                    <AuthProvider>
                        <FestiveBackdrop />
                        <SnowFall />
                        <App />
                        <SantaFollower />
                        <ThemedToaster />
                    </AuthProvider>
                </FestiveProvider>
            </ThemeProvider>
        </QueryClientProvider>
    </StrictMode>,
);
