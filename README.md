# Trove

A curated collection of AI tools across various categories with a clean, minimal UI and excellent user experience.

## Features

- Fast application with minimal UI and excellent user experience
- Material 3 design in Google blue, with matching light and dark themes
- One search bar for names, descriptions, categories and tags, opened from anywhere with Cmd+K
- Details panel with features, tags and price for every tool
- Automatic favicon retrieval from URLs
- Bookmarking functionality for saving favorite tools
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
