# Deploying to Vercel

This guide will help you deploy the AI Tools Handbook application to Vercel.

## Prerequisites

1. A [Vercel](https://vercel.com) account
2. The [Vercel CLI](https://vercel.com/docs/cli) installed (optional for CLI deployment)

## Deployment Options

### Option 1: Deploy via Vercel Dashboard (Recommended for first-time deployment)

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)
2. Log in to your Vercel account
3. Click "New Project"
4. Import your repository
5. Configure the project:
   - Framework Preset: Next.js
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Environment Variables: Add any required environment variables
6. Click "Deploy"

### Option 2: Deploy via Vercel CLI

1. Install the Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Log in to your Vercel account:
   ```bash
   vercel login
   ```

3. Deploy the application:
   ```bash
   npm run vercel-deploy
   ```
   
   Or directly:
   ```bash
   vercel --prod
   ```

## Post-Deployment

After deployment, Vercel will provide you with a URL where your application is hosted. You can configure a custom domain in the Vercel dashboard.

## Environment Variables

Make sure to set the following environment variables in the Vercel dashboard or using the Vercel CLI:

- `NEXT_PUBLIC_APP_URL`: The URL of your deployed application

## Continuous Deployment

Vercel automatically sets up continuous deployment from your Git repository. Any push to the main branch will trigger a new deployment.

## Troubleshooting

If you encounter any issues during deployment:

1. Check the build logs in the Vercel dashboard
2. Ensure all required environment variables are set
3. Verify that your application builds locally with `npm run build`
4. Check that your dependencies are correctly listed in `package.json`
