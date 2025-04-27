# Vercel Deployment Guide

This guide provides detailed instructions for deploying your Next.js application to Vercel and resolving common authentication issues.

## Understanding the 401 Unauthorized Error

If you're seeing a 401 Unauthorized error during deployment, it means that the authentication credentials being used are either invalid, expired, or don't have the necessary permissions.

## Setting Up Vercel Authentication

### Step 1: Create a New Vercel Token

1. Go to your [Vercel account settings](https://vercel.com/account/tokens)
2. Click "Create" to create a new token
3. Give it a name (e.g., "GitHub Actions Deployment")
4. Set the token scope to "Full Account" to ensure it has all necessary permissions
5. Copy the token immediately (you won't be able to see it again)

### Step 2: Add the Token to GitHub Secrets

1. Go to your GitHub repository
2. Click on "Settings" > "Secrets and variables" > "Actions"
3. Click "New repository secret"
4. Name: `VERCEL_TOKEN`
5. Value: Paste the token you copied
6. Click "Add secret"

### Step 3: Get Your Vercel Project and Organization IDs

1. Install the Vercel CLI locally:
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

4. This will create a `.vercel/project.json` file containing your project and organization IDs:
   ```json
   {
     "projectId": "YOUR_PROJECT_ID",
     "orgId": "YOUR_ORG_ID"
   }
   ```

### Step 4: Add Project and Organization IDs to GitHub Secrets

1. Go to your GitHub repository
2. Click on "Settings" > "Secrets and variables" > "Actions"
3. Add two new secrets:
   - Name: `VERCEL_PROJECT_ID`
   - Value: Your project ID from `.vercel/project.json`
   
   - Name: `VERCEL_ORG_ID`
   - Value: Your organization ID from `.vercel/project.json`

## Manual Deployment to Vercel

If you prefer to deploy manually:

1. Set your Vercel token as an environment variable:
   ```bash
   export VERCEL_TOKEN=your_token_here
   ```

2. Run the deployment script:
   ```bash
   npm run vercel-deploy
   ```

## Troubleshooting Common Issues

### 1. "option requires argument: --token" Error

This error occurs when the `--token` flag is passed without an actual token value. Make sure:

- Your token is properly set as an environment variable
- The token is correctly passed to the Vercel CLI command
- There are no spaces between `--token=` and your token value

### 2. 401 Unauthorized Error

This error occurs when your token is invalid or expired. To fix:

- Create a new token in your Vercel account settings
- Update the `VERCEL_TOKEN` secret in your GitHub repository
- Make sure the token has the necessary permissions (Full Account access)

### 3. Project Not Found Error

This error occurs when your project ID is incorrect or the token doesn't have access to the project:

- Verify your project ID in `.vercel/project.json`
- Make sure the token has access to the project
- Try re-linking your project with `vercel link`

## Verifying Your Setup

To verify that your authentication is set up correctly:

1. Set your token as an environment variable:
   ```bash
   export VERCEL_TOKEN=your_token_here
   ```

2. Run the verification script:
   ```bash
   node scripts/verify-vercel-auth.js
   ```

This will check if your token has the necessary permissions and can access your project.

## Additional Resources

- [Vercel Authentication Documentation](https://vercel.com/docs/rest-api#authentication)
- [GitHub Actions Secrets Documentation](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [Vercel CLI Documentation](https://vercel.com/docs/cli)
