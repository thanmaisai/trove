# GitHub Actions Setup Guide

This guide will help you set up the necessary GitHub secrets for your CI/CD pipeline.

## GitHub Container Registry (GHCR) Setup

The CI/CD pipeline is configured to use GitHub Container Registry (GHCR) for storing Docker images. This eliminates the need for Docker Hub credentials, as it uses your GitHub authentication.

No additional setup is required for GHCR, as the workflow uses the built-in `GITHUB_TOKEN` secret that GitHub automatically provides to workflows.

## Vercel Deployment Setup

If you want to use the Vercel deployment workflow, you need to set up the following secrets:

1. Go to your GitHub repository
2. Click on "Settings" > "Secrets and variables" > "Actions"
3. Add the following secrets:

   - `VERCEL_TOKEN`: Your Vercel API token
     - You can generate this from your Vercel account settings
   
   - `VERCEL_PROJECT_ID`: Your Vercel project ID
     - This can be found in your `.vercel/project.json` file
   
   - `VERCEL_ORG_ID`: Your Vercel organization ID
     - This can also be found in your `.vercel/project.json` file

## How to Get Vercel Credentials

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Login to Vercel:
   ```bash
   vercel login
   ```

3. Link your project (if not already linked):
   ```bash
   vercel link
   ```

4. After linking, you'll find the project and organization IDs in the `.vercel/project.json` file.

5. To get a Vercel token, go to your Vercel account settings > Tokens and create a new token.

## Testing the Workflow

After setting up the secrets, you can manually trigger the workflow:

1. Go to your GitHub repository
2. Click on "Actions"
3. Select the "Vercel Deployment" workflow
4. Click "Run workflow"

## Troubleshooting

If you encounter any issues with the workflow:

1. Check the workflow logs in the GitHub Actions tab
2. Verify that all required secrets are set correctly
3. Ensure your Vercel token has the necessary permissions
4. Check that your project is properly linked to Vercel
