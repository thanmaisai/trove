# Trove

A curated collection of AI apps, MCP servers, prompts and skills with a clean, minimal UI and excellent user experience.

## Features

- Fast application with minimal UI and excellent user experience
- Material 3 design in Google blue, with matching light and dark themes
- Apps, MCP servers and skills on pages of their own, with filters such as price, student offer or no account needed
- One search bar for all of them, opened from anywhere with Cmd+K
- Setup to copy for each MCP server, for Claude Code, Cursor and VS Code
- Prompts to copy, with the parts to fill in highlighted
- The day each price and setup was compared with the official page, or a note that this has not happened yet
- Automatic favicon retrieval from URLs
- Bookmarking functionality for saving favorites
- Responsive design for all device sizes
- Side navigation on desktop and a bottom bar on phones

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
[DEPLOYMENT.md](DEPLOYMENT.md) for the Supabase setup.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
