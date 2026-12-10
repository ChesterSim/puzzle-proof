# Proof of Puzzle

Spec: [docs/PRD.md](docs/PRD.md). Next.js notes: @AGENTS.md (Next 16: `proxy.ts` replaces middleware).

- Supabase clients: `lib/supabase/client.ts` (browser), `server.ts` (server, user session), `admin.ts` (service role, server only).
- DB types: `lib/database.types.ts`. Regenerate after every migration: `npx supabase gen types typescript --linked > lib/database.types.ts`.
- Never import `admin.ts`, the service role key or the OpenAI client in client components.
- Before a PR: `npm run lint && npm run typecheck && npm test && npm run build`.
