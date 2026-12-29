Deployment Guide

Overview
This app is a Next.js 16 (React 19) application backed by Supabase. It supports anonymous read access with fallbacks to local data and optional OAuth authentication for bookmarks. It also includes a separate tool discovery workflow powered by Gemini (scripts/ or Supabase Edge function).

Prerequisites
- Node.js 20+
- Supabase project
- Optional: Google OAuth provider configured in Supabase

Environment Variables
Copy .env.example to .env.local and fill in values:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- NEXT_PUBLIC_GOOGLE_CLIENT_ID (public client ID for Google sign-in; sign-in is off without it)
- NEXT_PUBLIC_APP_URL (public address of the site; used for metadata, sitemap.xml and robots.txt)
- SUPABASE_SERVICE_ROLE_KEY (admin API and scripts only; never expose to client)
- GEMINI_API_KEY (for discovery scripts/edge functions)
- GEMINI_MODEL (optional; defaults to gemini-flash-latest)

Supabase Setup
Run supabase/schema.sql on a new project. On a database made from an older schema.sql, run the files in supabase/migrations instead.

1) Tables
- ai_tools: id (uuid, pk), name, description, url, category, tags (text[]), pricing, image (text, nullable), features (text[], nullable), favicon (text, nullable), created_at, updated_at
- bookmarks: id (uuid, pk), user_id (uuid), tool_id (uuid), created_at

2) RLS Policies
- ai_tools: Enable RLS. Allow read for anon (if desired) and authenticated. Inserts/updates only via server role (scripts/edge) or admin.
- bookmarks: Enable RLS. Allow authenticated users to select/insert/delete their own rows (user_id = auth.uid()).

- profiles: Users can read their own row. No client can write to it, because role decides who is an admin.

3) Admins
- Sign in once, then run in the SQL editor: UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';

4) Auth
- Set up Google sign-in as described in supabase/README.md, and add your live address to the authorized JavaScript origins.

Local Development
- npm install
- npm run dev
- Access http://localhost:3000

Production Build
- npm run build
- npm start (port 3000)

Image Domains
/api/icon fetches tool logos from www.google.com, then external-content.duckduckgo.com, and caches them.

Security Headers
next.config.mjs sets CSP, Referrer-Policy, X-Frame-Options, and Permissions-Policy. Adjust if you add external resources.

GitHub Actions (optional)
- .github/workflows/discover-tools.yml runs the discovery job.
- Configure repository secrets: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY.

Tool Discovery
- scripts/standaloneDiscovery.js can run locally with env vars set.
- A Supabase Edge Function version exists under supabase/functions/discover-tools (Deno) and should use env vars only.

Notes
- The client uses local data fallback when Supabase credentials are not present, so the app remains usable in read-only mode.
- Do NOT commit real secrets. Rotate any accidentally committed keys.

