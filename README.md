# Trove

A hand-picked directory of AI apps, MCP servers and skills. Live at [trove-hub.vercel.app](https://trove-hub.vercel.app).

[![Trove on Product Hunt](https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1391774&theme=neutral)](https://www.producthunt.com/products/trove-23)

## Features

- Apps, MCP servers and skills on pages of their own, with filters such as price, student offer or no account needed
- One search for all of them, opened from anywhere with Cmd+K
- Setup to copy for each MCP server, for Claude Code, Cursor and VS Code
- Alternatives and a safety check in the details of an entry
- The day each price and setup was compared with the official page, or a note that this has not happened yet
- Bookmarks, saved in the browser or in your account
- Suggestions and problem reports from visitors, and a weekly search for popular entries, all approved by the admin
- Material 3 design with matching light and dark themes, for phones and large screens

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/architecture/dark.svg">
  <img alt="Visitors browse the Trove site, which reads the live list from Supabase. Suggestions and reports from visitors, and the finds of a weekly GitHub Actions job, go to a waiting list. A GitHub issue emails the admin, who reviews the waiting list and publishes to the live list." src="docs/design/architecture/light.svg">
</picture>

No entry goes live by itself. What visitors suggest and what the weekly job finds goes to the waiting list, and the admin
decides what joins the live list. The job also checks the live entries again, and the result shows in their details.

- [docs/architecture.md](docs/architecture.md): how the parts fit together
- [supabase/README.md](supabase/README.md): the database and Google sign-in
- [AGENTS.md](AGENTS.md): rules and folders, for people and AI agents

## Getting Started

### Development

To run the development server:

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Production Build

To create a production build:

```bash
# Build the application
npm run build

# Start the production server
npm run start
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

The site runs without any values: it shows the bundled tools, and login and the admin page are off. See
[docs/deployment.md](docs/deployment.md) to put it live.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
