# Supabase Setup for AI Tools Handbook

This directory contains the necessary files to set up the Supabase backend for the AI Tools Handbook application.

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

1. In your Supabase dashboard, go to Authentication > Settings
2. Set up the Google OAuth provider, which is the only sign-in the app offers:
   - Create a project in the [Google Cloud Console](https://console.cloud.google.com/)
   - Set up OAuth credentials with the redirect URI: `https://[YOUR_PROJECT_REF].supabase.co/auth/v1/callback`
   - Add the Client ID and Client Secret to Supabase

3. In Authentication > URL Configuration, add `http://localhost:3000/auth/callback` and your live address
4. To make yourself an admin, sign in once, then run:

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
```

### 3. Environment Variables

1. Copy the `.env.example` file to `.env.local` in the root of your project
2. Fill in the Supabase URL and anon key from your Supabase project settings
3. For the migration script, also add the service role key (keep this secure and never expose it in client-side code)

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 4. Data Migration

To migrate your existing AI tools data to Supabase:

1. Make sure your `.env.local` file is set up correctly
2. Run the migration script:

```bash
npm run migrate
```

This will transfer all tools from the static data file to your Supabase database.

## Security Considerations

- The database is set up with Row Level Security (RLS) to ensure data protection
- Only authenticated users can manage their own bookmarks
- Only admin users can modify the AI tools data
- The anon key is safe to use in client-side code
- The service role key should NEVER be exposed in client-side code or committed to version control

## Troubleshooting

If you encounter issues:

1. Check that your environment variables are correctly set
2. Verify that the SQL schema was applied successfully
3. Ensure OAuth providers are correctly configured
4. Check the Supabase logs for any errors
