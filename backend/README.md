# Backend for AI Tools Handbook

This directory contains all the backend code for the AI Tools Handbook application.

## Directory Structure

```
backend/
  ├── lib/                  # Core library files
  │   ├── supabase.ts       # Supabase client
  │   ├── optimizedSupabase.ts # Optimized Supabase client with caching
  │   ├── gemini.ts         # Gemini API client
  │   ├── optimizedGemini.ts # Optimized Gemini API client
  │   ├── api-client.ts     # API client for frontend-backend communication
  │   └── favicon.ts        # Favicon utilities
  │
  ├── services/             # Business logic services
  │   ├── aiToolsService.ts # AI tools CRUD operations
  │   ├── bookmarksService.ts # Bookmark management
  │   ├── toolDiscoveryService.ts # Tool discovery service
  │   └── optimizedToolDiscoveryService.ts # Optimized tool discovery
  │
  ├── auth/                 # Authentication related code
  │   └── callback.ts       # Auth callback handler
  │
  ├── middleware.ts         # Next.js middleware for auth
  │
  ├── types/                # Type definitions
  │   └── supabase.ts       # Supabase database types
  │
  ├── scripts/              # Backend scripts
  │   ├── copyToSupabase.js # Copy data to Supabase
  │   ├── discoverTools.ts  # Tool discovery script
  │   ├── migrateToSupabase.ts # Data migration script
  │   ├── optimizedDiscovery.js # Optimized discovery script
  │   ├── standaloneDiscovery.js # Standalone discovery script
  │   ├── strictDuplicateRemoval.js # Duplicate removal
  │   ├── removeDuplicates.js # Duplicate removal script
  │   ├── testEnv.js        # Environment testing script
  │   └── tsconfig.json     # TypeScript config for scripts
  │
  └── supabase/             # Supabase specific files
      ├── functions/        # Edge functions
      │   └── discover-tools/ # Tool discovery edge function
      │       └── index.ts  # Edge function implementation
      ├── schema.sql        # Database schema
      └── README.md         # Supabase setup instructions
```

## Usage

The backend code is imported by the frontend components as needed. The paths in the imports have been updated to reference the backend folder:

```typescript
// Before
import { getPaginatedAITools } from '@/services/aiToolsService';

// After
import { getPaginatedAITools } from '@/backend/services/aiToolsService';
```

## Scripts

The package.json scripts have been updated to reference the backend folder:

```json
"migrate": "ts-node -r tsconfig-paths/register backend/scripts/migrateToSupabase.ts",
"copy-to-supabase": "node backend/scripts/copyToSupabase.js",
"discover-tools": "ts-node -r tsconfig-paths/register backend/scripts/discoverTools.ts",
// etc.
```

## Configuration

The backend uses environment variables defined in `.env.local` for configuration:

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (for admin operations)
- `GEMINI_API_KEY`: Google Gemini API key
- `NEXT_PUBLIC_APP_URL`: Application URL for auth callbacks
