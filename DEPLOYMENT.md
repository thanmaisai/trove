Deployment Guide

Overview
This app is a Next.js 15 (React 19) application backed by Supabase. It supports anonymous read access with fallbacks to local data and optional OAuth authentication for bookmarks. It also includes a separate tool discovery workflow powered by Gemini (scripts/ or Supabase Edge function).

Prerequisites
- Node.js 20+
- Supabase project
- Optional: Google OAuth provider configured in Supabase

Environment Variables
Copy .env.example to .env.local and fill in values:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- NEXT_PUBLIC_APP_URL (optional; used for auth redirect fallback)
- SUPABASE_SERVICE_ROLE_KEY (server-side scripts only; never expose to client)
- GEMINI_API_KEY (for discovery scripts/edge functions)

Supabase Setup
1) Tables
- ai_tools: id (uuid, pk), name, description, url, category, tags (text[]), pricing, image (text, nullable), features (text[], nullable), favicon (text, nullable), created_at, updated_at
- bookmarks: id (uuid, pk), user_id (uuid), tool_id (uuid), created_at

2) RLS Policies
- ai_tools: Enable RLS. Allow read for anon (if desired) and authenticated. Inserts/updates only via server role (scripts/edge) or admin.
- bookmarks: Enable RLS. Allow authenticated users to select/insert/delete their own rows (user_id = auth.uid()).

3) Auth
- Configure Google provider. Set redirect URL to: https://YOURDOMAIN.com/auth/callback
- Add http://localhost:3000/auth/callback for local dev.

Local Development
- npm install
- npm run dev
- Access http://localhost:3000

Production Build
- npm run build
- npm start (defaults to port 3003 per package.json)

Image Domains
This app loads favicons from:
- https://logo.clearbit.com
- https://www.google.com
- https://external-content.duckduckgo.com
Configured in next.config.mjs images.remotePatterns.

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

