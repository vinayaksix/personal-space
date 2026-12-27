import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function localNeonApiPlugin(): Plugin {
  return {
    name: 'local-neon-workspace-api',
    configureServer(server) {
      server.middlewares.use('/api/workspace', async (req, res, next) => {
        const nodeReq = req as unknown as {
          method?: string;
          on: (event: string, cb: (chunk?: unknown) => void) => void;
        };
        const method = (nodeReq.method ?? 'GET').toUpperCase();
        if (method !== 'GET' && method !== 'PUT' && method !== 'POST') {
          next();
          return;
        }

        try {
          const env = loadEnv(server.config.mode, server.config.root, '');
          const mod = (await server.ssrLoadModule('/api/_neon.mjs')) as {
            readOrSeedWorkspace: (
              envMap?: Record<string, string | undefined>
            ) => Promise<unknown>;
            writeWorkspaceToNeon: (
              payload: Record<string, unknown>,
              envMap?: Record<string, string | undefined>
            ) => Promise<unknown>;
          };

          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');

          if (method === 'GET') {
            const data = await mod.readOrSeedWorkspace(env);
            res.statusCode = 200;
            res.end(JSON.stringify(data));
            return;
          }

          const chunks: string[] = [];
          await new Promise<void>((resolve, reject) => {
            nodeReq.on('data', (chunk?: unknown) => chunks.push(String(chunk ?? '')));
            nodeReq.on('end', () => resolve());
            nodeReq.on('error', (err?: unknown) => reject(err));
          });

          const rawBody = chunks.join('').trim();
          const payload = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
          const saved = await mod.writeWorkspaceToNeon(payload, env);
          res.statusCode = 200;
          res.end(JSON.stringify(saved));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Local Neon API error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localNeonApiPlugin()],
  build: {
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-core': ['three'],
          'react-three': ['@react-three/fiber', '@react-three/drei'],
          gsap: ['gsap'],
          vendor: ['react', 'react-dom', 'lucide-react', 'canvas-confetti'],
        },
      },
    },
  },
});
