# Supabase Setup for Trove

This directory contains the necessary files to set up the Supabase backend for the Trove application.

## Prerequisites

1. A Supabase account (sign up at [supabase.com](https://supabase.com))
2. A new Supabase project created for this application

## Setup Instructions

### 1. Database Schema

1. Navigate to the SQL Editor in your Supabase dashboard
2. Copy the contents of `schema.sql` from this directory
3. Paste it into the SQL Editor and run the queries to set up the database schema

If your database came from an older `schema.sql`, run the files in `migrations/` instead. They remove a policy that let
any signed-in user make themselves an admin.

### 2. Authentication Setup

Google is the only sign-in the app offers. It uses Google's own button and a small window, so there is no redirect
address to set up.

1. In the [Google Auth Platform](https://console.cloud.google.com/auth/overview), create or pick a project and fill in the
   branding: app name, support email and, once live, the logo and the links to `/privacy` and `/terms`
2. Under Audience, choose External. While the app is in testing, only the test users you add can sign in, so publish it
   before launch
3. Under Clients, create a client of the type Web application. Add `http://localhost`, `http://localhost:3000` and your
   live address as authorized JavaScript origins. Then:
   - Put the client ID in `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. It is public
   - In your Supabase dashboard, go to Authentication > Sign In / Providers > Google, turn it on and add the same
     client ID. Leave the client secret empty and "Skip nonce checks" off

### Admin

There is one admin: the owner of Trove. The database works the role out from the email address in `profiles.role`, so
nobody can change it through the app, the API or an `UPDATE`. To run your own copy, put your address in `schema.sql`
before you use it.

The admin adds entries at `/admin`. A name, a description and a link are enough. "Update later with AI" puts the entry
in the table `ai_tool_updates`, which only the admin can read. An AI agent with access to the database can work through
that table. "Copy request" on the admin page gives you the text to send to it.

A weekly job puts popular apps, MCP servers and skills into `tool_suggestions`. Nothing in it is public until the admin
ticks it at `/admin/suggestions`. See "Weekly job" in `docs/deployment.md` for the setup.

Signed-in visitors can suggest entries at `/suggest`, which join the same list under "Check first", and report problems,
which show up at `/admin/reports`. Nobody can send more than 10 of each in a day.

The job also checks the entries that are public already and keeps the result in `tool_checks`: who made it, whether a
skill brings scripts, known warning signs, and whether the link works. Dead links and changed skills join
`ai_tool_updates`. Deleting a row there also approves the new files of a skill.

### 3. Environment Variables

1. Copy the `.env.example` file to `.env.local` in the root of your project
2. Fill in the Supabase URL and anon key from your Supabase project settings
3. Only to run the weekly job by hand, also add the service role key (keep this secure and never expose it in client-side code)

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 4. Entries

Add entries on the admin page, or let the weekly job suggest some. Without a database the site shows the bundled list.

## Security Considerations

- The database is set up with Row Level Security (RLS) to ensure data protection
- Only authenticated users can manage their own bookmarks
- Only the owner can modify the AI tools data
- The anon key is safe to use in client-side code
- The service role key should NEVER be exposed in client-side code or committed to version control

## Troubleshooting

If you encounter issues:

1. Check that your environment variables are correctly set
2. Verify that the SQL schema was applied successfully
3. Ensure OAuth providers are correctly configured
4. Check the Supabase logs for any errors
