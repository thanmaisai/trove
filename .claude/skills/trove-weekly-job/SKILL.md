---
name: trove-weekly-job
description: Use when changing or debugging Trove's weekly GitHub Actions job, its suggestions, the recheck of dead links and changed skills, safety warnings, trusted makers, or popularity limits.
---

# Trove weekly job

Runs every Monday from `.github/workflows/weekly-suggestions.yml`. Everything it finds waits for the admin.

| File in `scripts/suggestions` | What it does |
| --- | --- |
| `config.mjs` | Trusted makers, popularity limits and how much to check. Most changes belong here |
| `run.mjs` | Finds new entries and saves up to 20 in `tool_suggestions` |
| `apps.mjs` | Apps, from the Tranco ranking and Hacker News |
| `projects.mjs` | MCP servers and skills, from GitHub, npm and the MCP Registry |
| `recheck.mjs` | Checks the public entries and saves the result in `tool_checks` |
| `safety.mjs` | Warning signs, fingerprints of skills, and whether a link works |
| `database.mjs` | The only file that uses the secret key |
| `tools.mjs` | Small helpers |

## Try it

```bash
npm run suggest -- --dry-run
npm run recheck -- --dry-run
```

A dry run prints the result, saves nothing and needs no secret key. It needs the GitHub command line tool with a sign-in,
and `unzip`. Do not run either script without `--dry-run` unless the owner asks for it.

## Rules

- Never write to `ai_tools`. Suggestions go to `tool_suggestions`, checks to `tool_checks`, work for the admin to
  `ai_tool_updates`.
- No npm packages. The job has the secret key and skips `npm install`, so no foreign code gets near it.
- Everything it reads comes from strangers. Never run a file of an entry, and never put its text into a shell command.
- An answer that did not come is `null`, not a clean result. The previous result stays.
- A link is dead after two failed checks in a row. When more than half of the links fail, nothing is saved.
- Never say that an entry is safe. Say what was checked, and when.
- The GitHub issue holds numbers only. The repository is public, and the list is not.

## Add a trusted maker

Add it to `MAKERS` in `config.mjs`. Open the official website first and make sure that it links to that GitHub account. A
wrong account would put a stranger's entry among the official ones. Its first site is the one whose name the MCP Registry
verified.

## Why it is built this way

`docs/specs/2026-12-30-weekly-suggestions-design.md` and `docs/specs/2026-12-30-alternatives-and-trust-design.md`
