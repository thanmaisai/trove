# Weekly suggestions

Status: approved on 2026-12-30.

## Why

Trove should stay current without adding entries by hand every day, and without letting fakes in.
Ten good entries a week beat 500 random ones. Everything has to run for free.

## What the admin sees

1. Every Monday a job on GitHub Actions looks for popular apps, MCP servers and skills.
2. It opens a GitHub issue that only says how many suggestions wait. GitHub emails the owner about it.
3. In Manage > Suggested, every suggestion has a checkbox. Add publishes the ticked ones, Skip drops the rest.

Nothing goes live without the admin. Suggestions that nobody reviewed wait, and the job only tops the
list up to 20. A skipped suggestion never comes back.

## Labels

- **Official:** the maker is on the list of trusted makers, and the entry comes from their own GitHub account
  or from a website name that the MCP Registry verified. Ticked from the start.
- **Looks good:** popular, and no warning sign.
- **Check first:** at least one warning sign, and the list says which.

A warning sign is not proof. The list never calls an entry fake.

## Sources and bars

| Kind | Found through | Has to have |
|---|---|---|
| App | Tranco website ranking, Show HN launches | A high rank or many points, and a homepage that says what the AI does |
| MCP server | GitHub, npm, MCP Registry | Many stars or downloads, a recent change, and a sign that it is a server |
| Skill | GitHub | Many stars, a recent change, and a SKILL.md file |

Never suggested: what Trove has already, skipped entries, archived or abandoned projects, dead links,
link collections, adult sites, and entries without an English description.

Warning signs: stars that grew unusually fast, very few forks for that many stars, a new project, a new
account or website, the name of a known maker without being theirs, a package that runs a script when it is
installed, and instructions that download and run code.

## Approaches

1. Publish everything popular by itself. No work, but this is how fakes get into directories.
2. **Picked:** the admin approves everything, with trusted makers ticked from the start.
3. Publish trusted makers by themselves and let the rest wait. Dropped, because the admin wants to see each entry.

## Decisions

- No AI. Names, links and numbers come from the sources. An unknown price stays empty, and the entry
  joins the "Needs an update" list.
- The issue never names an entry or a warning, because the repository is public.
- A setup command is filled in only when it needs nothing else. Otherwise the entry points to the official page.
- The job has no npm dependencies, because it holds a key that can write to the database.
- It replaces the old weekly workflow, which asked Gemini to read other directories.

## Not included

A Trending section, public submissions, and automatic publishing.
