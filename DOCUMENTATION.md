# Aura - AI Tools Handbook Documentation

## Project Overview

Aura is a curated collection of AI tools across various categories with a clean, minimal UI and excellent user experience. The application is built with Next.js and uses Supabase for data storage and authentication.

## Key Features

### 1. Fast Application with Minimal UI

- **Performance Focus**: Optimized for fast data fetching and minimal latency
- **Clean Design**: Production-ready code with unnecessary elements removed
- **Custom Port**: Application runs on port 3003

### 2. Glassmorphic UI Design

- **Visual Appeal**: Modern glassmorphic UI with blur effects and gradient accents
- **Responsive Layout**: Adapts to all device sizes
- **Dark/Light Theme**: Full support for both themes with smooth transitions
- **Minimal Navigation**: Simplified header with only Home and About links

### 3. AI Tools Catalog

- **Card-Based Layout**: Compact, information-rich cards for each AI tool
- **Category Filtering**: Filter tools by categories with visual indicators
- **Dynamic Favicon Retrieval**: Automatically fetches favicons from tool URLs
- **Consistent Card Design**: Uniform layout with shimmer UI during loading

### 4. Search Functionality

- **Command Palette (Cmd+K)**: Global search accessible via keyboard shortcut
- **Multi-criteria Search**: Search by tool name, description, or tags
- **Category Shortcuts**: Quick access to category filters from search
- **Clean Interface**: Minimal design with clear visual feedback

### 5. Bookmarking System

- **Tool Favorites**: Save favorite tools with a bookmark feature
- **Persistent Storage**: Bookmarks saved to Supabase when logged in, localStorage when not
- **Dedicated Page**: View all bookmarked tools in one place

### 6. Authentication

- **Google OAuth**: Sign in with Google account
- **Session Management**: Persistent sessions with automatic token refresh
- **Protected Features**: Enhanced functionality for authenticated users

## Technical Implementation

### Frontend Architecture

- **Framework**: Next.js 15.3.1 with React 19
- **Styling**: Tailwind CSS with custom theme variables
- **Animations**: Framer Motion for smooth transitions and interactions
- **Icons**: Lucide React for consistent iconography

### Backend Integration

- **Database**: Supabase PostgreSQL database
- **Authentication**: Supabase Auth with Google OAuth provider
- **API**: Supabase client for data fetching with local fallback

### Data Model

#### AI Tools

```typescript
interface AITool {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image?: string | null;
  features?: string[] | null;
  favicon?: string | null;
  created_at?: string;
  updated_at?: string;
}
```

#### Bookmarks

```typescript
interface Bookmark {
  id: string;
  user_id: string;
  tool_id: string;
  created_at: string;
}
```

### Key Components

#### UI Components

- **AIToolCard**: Displays individual tool information with favicon and actions
- **FilterBar**: Category filtering with visual indicators
- **CommandPalette**: Global search interface with keyboard navigation
- **Navbar**: Navigation with theme toggle and authentication
- **ShimmerCardGrid**: Loading placeholder with animation

#### Context Providers

- **BookmarksProvider**: Manages bookmarked tools state and persistence
- **CommandPaletteProvider**: Controls the global search functionality
- **SearchParamsProvider**: Handles URL search parameters for filtering

#### Services

- **aiToolsService**: Fetches AI tools from Supabase with local fallback
- **bookmarksService**: Manages user bookmarks in Supabase
- **faviconService**: Utilities for retrieving and managing favicons

### Performance Optimizations

- **Lazy Loading**: Components and images loaded only when needed
- **Memoization**: Expensive calculations cached for better performance
- **Fallback Mechanisms**: Local data used when Supabase is unavailable
- **Image Optimization**: Multiple favicon sources with fallbacks

## UI Design Details

### Theme System

- **Dark Mode (Default)**:
  - Background: #0f0f13
  - Foreground: #ffffff
  - Card: #1a1a22
  - Primary: #6d28d9 (Purple)
  - Secondary: #ec4899 (Pink)

- **Light Mode**:
  - Background: #f8f9fc
  - Foreground: #0f0f13
  - Card: #ffffff
  - Primary: #6d28d9 (Purple)
  - Secondary: #ec4899 (Pink)

### Visual Elements

- **Glassmorphic Cards**: Semi-transparent with blur effect and subtle border
- **Gradient Accents**: Purple to pink gradients for visual interest
- **Background Effects**: Subtle radial gradients and noise texture
- **Animations**: Smooth transitions for interactive elements
- **Category Colors**: Distinct colors for different tool categories

## Deployment

- **Development**: `npm run dev` (runs on port 3003)
- **Production**: `npm run build` followed by `npm run start`
- **Environment Variables**: Configured in .env.local for Supabase connection

## Future Enhancements

- Enhanced user profiles with personalized recommendations
- Advanced filtering and sorting options
- User-contributed tool submissions
- Rating and review system for tools
- More detailed tool information and comparison features
