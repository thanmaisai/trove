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

## Docker Deployment

This project includes Docker configuration for easy deployment.

### Prerequisites

- Docker and Docker Compose installed on your server

### Deployment Steps

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/aitools-handbook.git
   cd aitools-handbook
   ```

2. Create a `.env` file based on the example:
   ```bash
   cp .env.example .env
   ```

3. Run the deployment script:
   ```bash
   ./deploy.sh
   ```

4. Access your application at `http://your-server-ip:3000`

### Manual Docker Deployment

Alternatively, you can manually build and run the Docker container:

```bash
# Build the Docker image
docker build -t aitools-handbook .

# Run the container
docker run -p 3000:3000 -d aitools-handbook
```

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Add any other environment variables your application needs
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.
