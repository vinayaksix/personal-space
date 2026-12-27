# Personal Space · Sudiksha (Dec 8)

Interactive 3D birthday island, Kathak-choreographed personal workspace, media Play Cards, Thai-themed block calendar, notes, goals, and Neon PostgreSQL cloud sync.

## Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, GSAP, Three.js / React Three Fiber
- **Backend / API:** Vercel Serverless Function ([`api/workspace.mjs`](api/workspace.mjs))
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) with automatic `localStorage` fallback

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and set `NEONDB` (or `DATABASE_URL`):
   ```bash
   cp .env.example .env
   ```
3. Seed the `sudiksha_workspace` table in Neon:
   ```bash
   npm run db:seed
   ```
4. Start the local app + `/api/workspace` middleware:
   ```bash
   npm run dev
   ```

## Production Build & Vercel Deployment

```bash
npm run build
```

1. Import this repository in Vercel.
2. Add `NEONDB` (your Neon PostgreSQL connection string) under **Settings → Environment Variables**.
3. Deploy — `vercel.json` configures Vite (`dist/`) and keeps `/api/*` serverless routes active.
