# Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/architecture/dark.svg">
  <img alt="Visitors browse the Trove site, which reads the live list from Supabase. Suggestions and reports from visitors, and the finds of a weekly GitHub Actions job, go to a waiting list. A GitHub issue emails the admin, who reviews the waiting list and publishes to the live list." src="design/architecture/light.svg">
</picture>

The image is made with Archify from [diagram.json](design/architecture/diagram.json). Change that file and export both
images again when the parts change.

## The four kinds

Everything Trove lists is a row of `ai_tools`. `kind` decides which optional fields it uses.

| Kind | Page | Special fields |
| --- | --- | --- |
| `app` | `/apps` | `pricing`, `price_note`, `student_offer` |
| `mcp` | `/mcp` | `slug`, `address` or `command`, `sign_in`, `token_url`, `author` |
| `skill` | `/skills` | `format` (`Prompt` or `Skill`), `prompt` or `command`, `author` |
| `site` | `/favorites` | None. Any website, shown among the developer's favorites only |

`src/lib/kinds.ts` holds their names, paths, icons and filters. Start there for anything that depends on the kind.

## From the database to the page

```
Postgres function          search_tools, count_tools, tool_facets, similar_tools
  src/services/ai-tools.ts   load... takes a client, get... is for the browser and falls back to src/data
    src/services/prefetch.ts   server: fills the first page, cached for 5 minutes under TOOLS_TAG
    src/hooks/use-ai-tools.ts  browser: TanStack Query with the same keys (toolKeys)
      src/components/browse      lists, filters, search
      src/components/tool        cards and the details panel
```

- The server and the browser use the same query keys, so the first list arrives with the page and is not loaded twice.
- Filters live in the address of the page. Links, search and the Back button all read them from there.
- Paging starts after the last entry shown (`src/lib/paging.ts`), so page 5,000 is as fast as page 1.
- Without a database, or when it cannot be reached, the bundled list in `src/data` takes over.

## Details

`openDetails(tool)` in `src/context/details-context.tsx` opens an entry. `Sheet` shows it as a side panel from 960px and
as a bottom sheet below that. There are no pages for single entries.

## Changes by the admin

1. Forms in `src/components/admin` call `sendAdminRequest` in `src/hooks/use-admin-entry.ts`.
2. The routes in `src/app/api/admin/ai-tools` wrap their work in `asEditor`, or in `asAdmin` when no entry changes.
3. Both check the role, then act as that person, so the access rules of the database decide once more.
4. `asEditor` clears `TOOLS_TAG`, and the next visitor sees the change.

`profiles.role` is worked out by the database from the email address. Nothing in the app can change it.

## What visitors send

| What | Where | Table | Where the admin sees it |
| --- | --- | --- | --- |
| Suggestion | `/suggest` | `tool_suggestions` | `/admin/suggestions`, always under "Check first" |
| Report | Details panel | `tool_reports` | `/admin/reports` |
| Bookmark | Any card | `bookmarks`, or the browser when signed out | Nowhere |

Suggestions and reports need a sign-in, and the database allows 10 of each a day.

## Every Monday

GitHub Actions runs two scripts, then opens an issue that GitHub emails to the owner.

- `run.mjs` looks for popular entries and fills `tool_suggestions`.
- `recheck.mjs` looks at the public entries and fills `tool_checks`, which the Safety section shows. Dead links and
  changed skills join `ai_tool_updates`, the list "Needs an update".

Neither of them can change `ai_tools`. See [deployment.md](deployment.md) for the setup, and
[the design](specs/2026-12-30-weekly-suggestions-design.md) for the reasons.

## Sign-in

Google's own button returns a token, and Supabase turns it into a session. `src/proxy.ts` keeps the session cookie fresh.
It does not protect pages: the admin pages and the admin API check the role themselves.

## Being found

- Titles and descriptions are in the `metadata` of each page. Shared links use them too, with the picture from
  `opengraph-image.tsx`, drawn by `src/lib/share-image.tsx`.
- `src/lib/structured-data.ts` repeats what a page shows in schema.org's words. It never says more than the page.
- `/llms.txt` lists the newest entries as plain text for AI assistants. Google Search does not use it.
- In `public`, the `google….html` file proves to Search Console who owns the site, and the `.txt` file named after its own
  content does the same for IndexNow, which tells Bing and others about changed pages. Both are public by design. Keep them.

## Styles

`src/app/globals.css` imports the files of `src/styles` in order, and a later file wins. `phone.css` therefore comes
after everything it changes. `tokens.css` holds the Material 3 colors for both themes.
