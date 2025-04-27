#!/bin/bash

# Exit on error
set -e

echo "🚀 Starting deployment process..."

# Build the Docker image
echo "🔨 Building Docker image..."
docker-compose build

# Stop and remove existing containers
echo "🛑 Stopping existing containers..."
docker-compose down

# Start the new containers
echo "🏁 Starting new containers..."
docker-compose up -d

echo "✅ Deployment completed successfully!"
echo "🌐 Your application is now running at http://localhost:3000"
