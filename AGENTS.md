# Trove

A directory of AI apps, MCP servers and skills. Next.js (App Router), React, Tailwind 4 and Supabase. One admin approves
everything that goes live. Hosting has to stay free: Vercel, Supabase and GitHub Actions on their free plans.

Read [docs/architecture.md](docs/architecture.md) before a change that touches more than one folder.

## Where things are

| Folder | What belongs there |
| --- | --- |
| `src/app` | Routes only. A page gets its data ready and hands over to a component |
| `src/components/ui` | Building blocks that know nothing about entries: dialog, sheet, chip, form field, icon |
| `src/components/layout` | The frame around every page, the account menu and sign-in |
| `src/components/browse` | Lists, search, filters and the home page |
| `src/components/tool` | One entry: card, logo, details, safety, report, suggest |
| `src/components/admin` | Everything under `/admin` |
| `src/context` | State that the whole app shares |
| `src/hooks` | Data and behavior for client components |
| `src/services` | Every read of entries and bookmarks. `prefetch.ts` runs on the server only |
| `src/lib` | Small helpers without UI |
| `src/data` | The bundled list, for when there is no database |
| `src/styles` | CSS by area, imported in order by `src/app/globals.css` |
| `src/types` | `index.ts` for the app, `supabase.ts` for the tables, `database.ts` joins both |
| `scripts/suggestions` | The weekly job. Plain Node.js without packages |
| `supabase` | `schema.sql` for a new database, `migrations` for an existing one |
| `docs` | Architecture, deployment, designs in `specs`, and old notes in `archive` |

File names use small letters and dashes. Imports use `@/`.

## Skills

Read the matching file before you start. Agents without skills can open it like any other document.

| Task | File |
| --- | --- |
| Anything people see: components, CSS, motion, forms | `.claude/skills/trove-ui/SKILL.md` |
| Tables, access rules, a new field or a new filter | `.claude/skills/trove-database/SKILL.md` |
| Weekly suggestions, the recheck, trusted makers | `.claude/skills/trove-weekly-job/SKILL.md` |

## Rules

- **Nothing goes live by itself.** Jobs and visitors write to their own tables. Only the admin changes `ai_tools`.
- **No invented data.** A price, setup or offer comes from the official page, with `source_url` and `checked_at`. What
  nobody checked says so.
- **Never load the whole list.** It is built for 100,000 entries. Read one page at a time through `search_tools`.
- **No page for each entry.** Details open in the side panel. The owner tried pages and dropped them.
- **Counts of entries show on the About page only.**
- **Secrets stay out of the code.** `SUPABASE_SERVICE_ROLE_KEY` is for `scripts/` only. The address of the admin is in the
  SQL files only, never in client code or on a page.
- **UI work follows Modern Web Guidance.** `trove-ui` says how.
- Text on the site is short and plain, in sentence case. Comments say why, not what.
- Add a package only when the platform and the installed ones cannot do it.

## Commands

```bash
npm run dev                     # http://localhost:3000
npm run lint                    # ESLint for src and scripts
npm run typecheck               # TypeScript
npm run build                   # Production build
npm run suggest -- --dry-run    # Weekly suggestions, prints only
npm run recheck -- --dry-run    # Weekly check, prints only
```

Run lint, typecheck and build before a deployment or when asked, not after every edit. After adding, moving or removing
a route, restart the dev server when it reports a missing page. There are no automated tests.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
