# AI Tools Handbook

A curated collection of AI tools across various categories with a clean, minimal UI and excellent user experience.

## Features

- Fast application with minimal UI and excellent user experience
- Glassmorphic UI design for better visual appeal
- Cmd+K search feature for searching through cards by categories and software names
- Automatic favicon retrieval from URLs
- Bookmarking functionality for saving favorite tools
- Responsive design for all device sizes
- Dark/light theme support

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
