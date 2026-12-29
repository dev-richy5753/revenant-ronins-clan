# Revenant Ronins

A Call of Duty: Mobile clan site built with Next.js, PostgreSQL, and Drizzle ORM.

## Deploy to Vercel

1. Create a hosted PostgreSQL database, for example through Vercel's Neon integration.
2. Import this GitHub repository in [Vercel](https://vercel.com/new). Vercel detects Next.js automatically; keep the project root as `.` and use the default build command (`npm run build`).
3. In the Vercel project settings, add these environment variables for every environment you plan to use (Production and Preview):
   - `DATABASE_URL`: the database provider's pooled PostgreSQL URL. Use the provider's SSL-enabled URL for production.
   - `ADMIN_PASSWORD`: a strong, unique initial administrator password.
   - `OWNER_PASSWORD`: a strong, unique initial owner password.
   - Optionally set `ADMIN_USERNAME`, `ADMIN_EMAIL`, `OWNER_USERNAME`, and `OWNER_EMAIL`.
4. Deploy. On the first server start, the app applies the included Drizzle migrations and initializes the database with starter content and the configured accounts.

The database must be reachable from Vercel at runtime. A deployment without a working `DATABASE_URL` cannot serve database-backed pages or API routes. The app intentionally refuses to initialize production accounts unless both production passwords are configured. If you change environment variables later, redeploy for the changes to take effect.

For local development, copy `.env.example` to `.env.local`, fill in the values, and run `npm run dev`.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm run build`
