import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { build, preview } from 'vite';

// Own the preview server directly: shell process-tree termination can hang on
// Windows. A fresh directory also avoids deleting another run's build artifacts.
export default async function setup() {
    const root = resolve('.wrangler');
    await mkdir(root, { recursive: true });
    const outDir = await mkdtemp(join(root, 'e2e-build-'));
    const clean = () => rm(outDir, { recursive: true, force: true });
    try {
        await build({
            build: { outDir, emptyOutDir: true },
            define: {
                'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://e2e.supabase.co'),
                'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_e2e_test_key'),
            },
        });
        const server = await preview({
            build: { outDir },
            preview: { host: '127.0.0.1', port: 4173, strictPort: true },
        });
        return async () => {
            await new Promise<void>((accept, reject) => {
                server.httpServer.close((error) => error ? reject(error) : accept());
                if ('closeAllConnections' in server.httpServer) server.httpServer.closeAllConnections();
            });
            await clean();
        };
    } catch (error) {
        await clean();
        throw error;
    }
}
