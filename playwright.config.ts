import { defineConfig, devices } from '@playwright/test';

// End-to-end UI tests against a production build. Supabase and /api are mocked
// at the network layer (see e2e/mocks.ts), so no real accounts are needed.
export default defineConfig({
    testDir: './e2e',
    timeout: 30_000,
    fullyParallel: true,
    workers: 2,
    globalSetup: './e2e/global-setup.ts',
    reporter: [['list']],
    use: {
        baseURL: 'http://127.0.0.1:4173',
        trace: 'retain-on-failure',
        serviceWorkers: 'block',
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
        { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ],
});
