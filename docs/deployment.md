# Deployment

## You need

- The Node.js version in `.nvmrc`
- A Supabase project, set up as described in [supabase/README.md](../supabase/README.md)

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values.

| Name | What for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public key of the project |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Public client ID for Google sign-in. Sign-in is off without it |
| `NEXT_PUBLIC_APP_URL` | Public address of the site, for metadata, `sitemap.xml` and `robots.txt` |
| `SUPABASE_SERVICE_ROLE_KEY` | Only to run the weekly job by hand. The site does not need it, so leave it out of Vercel |

Without any values the site shows the bundled list, and sign-in and the admin page are off.

## Put it live

1. Run `npm run lint`, `npm run typecheck` and `npm run build`.
2. Import the repository in Vercel and add the four `NEXT_PUBLIC_` variables.
3. Add the live address to the authorized JavaScript origins of the Google client, and publish the Google app.
4. Set up the weekly job as described below.

`npm run build` and `npm start` run the same build on your own computer, on port 3000.

## Weekly job

`.github/workflows/weekly-suggestions.yml` runs every Monday, or by hand from the Actions tab. It opens an issue that is
assigned to the owner of the repository, and GitHub emails them about it. In the repository, under Settings > Secrets
and variables > Actions, add:

- Secret `SUPABASE_SERVICE_ROLE_KEY`: a secret key made only for this job in Supabase, under Settings > API Keys, so that
  it can be revoked alone
- Variable `SUPABASE_URL`: the same address as `NEXT_PUBLIC_SUPABASE_URL`
- Variable `SITE_URL`: the public address of the site

GitHub turns a schedule off after 60 days without activity in a public repository. The Actions tab then shows a button to
turn it on again.

The same run checks the entries that are public already: dead links, changed skills and known warning signs. What needs
you joins the list of updates at `/admin`.

To see either result without saving it, run `npm run suggest -- --dry-run` or `npm run recheck -- --dry-run`. Both need
the GitHub command line tool with a sign-in. The trusted makers and the bars for popularity are in
`scripts/suggestions/config.mjs`.

## Security

- `next.config.mjs` sets the Content Security Policy and the other security headers. Change it when you add a resource
  from another website.
- `/api/icon` loads logos from www.google.com, then external-content.duckduckgo.com, and caches them.
- Never commit real secrets. Replace a key that was committed by accident.
