Deployment Guide

Overview
This app is a Next.js 16 (React 19) application backed by Supabase. It supports anonymous read access with fallbacks to local data and optional OAuth authentication for bookmarks. A weekly job on GitHub Actions suggests popular entries, which the admin reviews in Manage > Suggested.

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
- SUPABASE_SERVICE_ROLE_KEY (scripts only; the site does not need it; never expose to client)
- GEMINI_API_KEY (for discovery scripts/edge functions)
- GEMINI_MODEL (optional; defaults to gemini-flash-latest)

Supabase Setup
Run supabase/schema.sql on a new project. On a database made from an older schema.sql, run the files in supabase/migrations instead.

1) Tables
- ai_tools: id (uuid, pk), name, description, url, category, tags (text[]), pricing, image (text, nullable), features (text[], nullable), favicon (text, nullable), created_at, updated_at
- ai_tool_updates: tool_id (uuid, pk), note, requested_at. Entries to complete later, visible to the admin only
- tool_suggestions: what the weekly job found, visible to the admin only. Reviewed rows stay, so nothing is suggested twice
- bookmarks: id (uuid, pk), user_id (uuid), tool_id (uuid), created_at

2) RLS Policies
- ai_tools: Enable RLS. Allow read for anon (if desired) and authenticated. Only the admin and the service role (scripts/edge) can insert, update or delete.
- bookmarks: Enable RLS. Allow authenticated users to select/insert/delete their own rows (user_id = auth.uid()).

- profiles: Users can read their own row. No client can write to it, because the email address decides who is the admin.

3) Admins
- The owner's email address is fixed in supabase/schema.sql. profiles.role is a generated column, so it cannot be changed with an UPDATE.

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

Weekly Suggestions (GitHub Actions)
.github/workflows/weekly-suggestions.yml runs every Monday, or by hand from the Actions tab. It opens an issue that is assigned to the owner of the repository, and GitHub emails them about it. In the repository, under Settings > Secrets and variables > Actions, add:
- Secret SUPABASE_SERVICE_ROLE_KEY: a secret key made only for this job in Supabase, under Settings > API Keys, so that it can be revoked alone
- Variable SUPABASE_URL: the same address as NEXT_PUBLIC_SUPABASE_URL
- Variable SITE_URL: the public address of the site

GitHub turns a schedule off after 60 days without activity in a public repository. The Actions tab then shows a button to turn it on again.

The trusted makers and the bars for popularity are in scripts/suggestions/config.mjs. To see what the job would suggest without saving anything, run npm run suggest -- --dry-run. It needs the GitHub command line tool with a sign-in.

Older Tool Discovery (Gemini, not scheduled)
- scripts/standaloneDiscovery.js can run locally with env vars set.
- A Supabase Edge Function version exists under supabase/functions/discover-tools (Deno) and should use env vars only.

Notes
- The client uses local data fallback when Supabase credentials are not present, so the app remains usable in read-only mode.
- Do NOT commit real secrets. Rotate any accidentally committed keys.

