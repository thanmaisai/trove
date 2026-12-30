---
name: trove-database
description: Use when changing Trove's Supabase database or the shape of an entry, such as tables, access rules, SQL functions, migrations, a new field on apps, MCP servers or skills, or a new filter.
---

# Trove database

## Tables

| Table | Who reads | Who writes |
| --- | --- | --- |
| `ai_tools` | Everybody | The admin |
| `ai_tool_updates` | The admin | The admin and the weekly job |
| `tool_checks` | Everybody | The weekly job. The admin approves changed files by clearing the update |
| `tool_suggestions` | The admin | The weekly job, and signed-in visitors for themselves |
| `tool_reports` | The admin | Signed-in visitors |
| `bookmarks` | Their owner | Their owner |
| `profiles` | Their owner | Nobody. The database works out the role |

## Change the schema

1. Look at the tables and functions as they are now, in `supabase/schema.sql` or the live database.
2. Write `supabase/migrations/<UTC time>_<what_it_does>.sql`. Never edit a migration that ran already.
3. Make the same change in `supabase/schema.sql`. A new database only gets that file.
4. Ask the owner before you apply it to the live database. Afterwards the file name has to carry the version that
   Supabase recorded.
5. Update `src/types/supabase.ts` for the original tables. Newer tables and all functions are in `src/types/database.ts`.
6. Run the security advisors of Supabase. One old warning about leaked passwords is known.

## Rules for SQL

- Every table has row level security, and a policy for each thing somebody may do.
- Functions are `SECURITY INVOKER` with `SET search_path = ''`, so write `public.ai_tools`, never `ai_tools`.
- Helpers belong in the schema `private`. The Data API offers everything in `public` to the whole web.
- What a visitor types is a value, never SQL. Quote it with `%L`, as `private.tool_conditions` does.
- Page after the last row, never with `OFFSET`, and add an index for a new order.
- Test access rules as `anon`, as a visitor and as the admin, inside a transaction that you roll back.

## Add a field to entries

Go through all of these. A missed one fails quietly.

1. Migration and `schema.sql`, with a check for its values
2. `src/types/supabase.ts` and `AITool` in `src/types/index.ts`
3. `TOOL_COLUMNS` in `src/lib/paging.ts`, or the site never receives it
4. `NO_EXTRAS` and `readExtras` in `src/app/api/admin/ai-tools/admin-tools.ts`, or saving drops it
5. The form in `src/components/admin/admin-tool-form.tsx`
6. `src/components/tool/tool-details.tsx` to show it
7. `review_suggestions` in the database, if suggestions bring it along
8. `FIELDS` in `src/lib/ai-request.ts`, if an AI agent should fill it in
9. `src/data`, for the list without a database

## Add a filter

A filter has two sides, and both have to agree:

1. `FILTERS` in `src/lib/kinds.ts`: its name in the address, its label, and `matches` for the bundled list
2. `private.tool_conditions` in SQL
3. `ToolConditions` in `src/types/database.ts` and `toConditions` in `src/services/ai-tools.ts` connect them
4. `Facet` in `src/lib/kinds.ts` and `tool_facets` in SQL, if it reads a new field. Filters that match nothing stay hidden

## After a change to entries

Changes through the admin API show at once. Changes made straight in the database take up to 5 minutes, because pages are
cached that long.
