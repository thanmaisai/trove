# Alternatives and trust

Status: the list was approved on 2026-12-30. Nothing that exists is removed. Separate pages for each entry were
built and dropped on the same day, to keep the site simple. Everything stays in the side panel.

## Why

After the wave of harmful skills in December 2026, people want to know what they install, and what else they
could use. Everything has to run for free.

## What visitors see

1. **Alternatives** in the side panel: entries of the same type with the same category or tags, free ones first.
2. **A Safety box** for MCP servers and installable skills: who made it, what runs where, what it can reach,
   warning signs, and the day of the last automatic check. It never says that something is safe.
3. **Report a problem** on every entry, and **Suggest a tool** at `/suggest`. Both need a sign-in, against spam.

## What the admin sees

- Suggestions of visitors join Manage > Suggested, always under "Check first".
- Manage > Reported lists the reports. Each one can be marked as done, or moved to "Needs an update".
- The weekly check puts dead links and changed skills on "Needs an update".

The admin approves everything. The jobs and visitors cannot change `ai_tools`.

## Weekly check

Runs after the weekly suggestions, on GitHub Actions.

- A link counts as dead when it fails in two checks in a row, so one bad day of a website changes nothing.
- A skill has a fingerprint of all its files. A change puts it on the list and shows in its details until the admin
  clears it there. For trusted makers only a new warning sign does that, because they change skills all the time.
- When more than half of the links fail, the problem is on our side and nothing is saved.

New warning signs: a bundled `node_modules` folder, links to surge.sh, and a new project whose name ends in `-kit`.

## Approaches

1. Put the results of the check into `ai_tools`. Fewer tables, but then a job could change what the admin approved.
2. **Picked:** a table `tool_checks` that everybody can read and only the job can fill.

## Decisions

- A person can send 10 reports and 10 suggestions a day.

## Not included

Pages for single entries, ratings, comments, paid listings, and pages that compare apps.
