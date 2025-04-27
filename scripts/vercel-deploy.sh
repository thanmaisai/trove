#!/bin/bash

# Exit on error
set -e

# Check if VERCEL_TOKEN is set
if [ -z "$VERCEL_TOKEN" ]; then
  echo "Error: VERCEL_TOKEN environment variable is not set."
  echo "Usage: VERCEL_TOKEN=your_token_here ./scripts/vercel-deploy.sh"
  exit 1
fi

echo "🚀 Starting Vercel deployment..."

# Install Vercel CLI if not already installed
if ! command -v vercel &> /dev/null; then
  echo "📦 Installing Vercel CLI..."
  npm install -g vercel
fi

# Deploy to Vercel
echo "🔄 Deploying to Vercel..."
vercel --prod --confirm --token "$VERCEL_TOKEN"

echo "✅ Deployment completed!"
