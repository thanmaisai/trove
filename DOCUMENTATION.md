# Trove Documentation

## Project Overview

Trove is a curated collection of AI tools across various categories with a clean, minimal UI and excellent user experience. The application is built with Next.js and uses Supabase for data storage and authentication.

## Key Features

### 1. Fast Application with Minimal UI

- **Performance Focus**: Optimized for fast data fetching and minimal latency
- **Clean Design**: Production-ready code with unnecessary elements removed
- **Custom Port**: Application runs on port 3000

### 2. Material 3 Design

- **Design System**: Google's Material 3 with flat surfaces and one accent color
- **Responsive Layout**: Adapts to all device sizes
- **Dark/Light Theme**: Full support for both themes with smooth transitions
- **Navigation**: Side rail on desktop, bottom bar on phones, with Home, Saved and About (and Manage for admins)

### 3. AI Tools Catalog

- **Card-Based Layout**: Cards show the name, category, summary and price; a details panel shows the rest
- **Category Filtering**: Filter tools by categories with visual indicators
- **Dynamic Favicon Retrieval**: Automatically fetches favicons from tool URLs
- **Consistent Card Design**: Uniform layout with placeholder cards during loading

### 4. Search Functionality

- **Search Bar**: One search bar with instant results, opened from any page with Cmd+K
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

- **Framework**: Next.js 16 with React 19
- **Styling**: Material 3 tokens and component classes in `src/app/globals.css`, with Tailwind CSS for one-off spacing
- **Font**: Google Sans Flex, loaded through `next/font`
- **Icons**: Material Symbols in `src/components/icon.tsx`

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

- **BrandMark** and **Icon**: The logo and the Material Symbols icons
- **ToolLogo**: A tool's logo, or its first letter when the logo cannot load
- **Sheet**: Side panel on wide screens, bottom sheet on small ones
- **AdminDashboard**: List, add, edit and delete tools

#### Context Providers

- **BookmarksProvider**: Manages bookmarked tools state and persistence
- **SnackbarProvider**: Shows short messages at the bottom of the screen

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

The first visit follows the system theme. The button in the top bar switches it and remembers the choice. All colors are Material 3 roles defined once per theme in `src/app/globals.css`.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| Primary | #0b57d0 | #a8c7fa | Main button, links |
| Secondary container | #c2e7ff | #004a77 | Selected chip, tab and card |
| Surface container low | #f8fafd | #1b1b1b | Page background |
| Panel | #ffffff | #131314 | Main panel |
| Surface container | #f0f4f9 | #1e1f20 | Cards |

### Visual Elements

- **Shape**: Corners of 4 (text fields), 8 (chips), 12 (cards), 16 (panels) and 28 (search, dialogs, sheets)
- **Depth**: Surface color separates areas; only floating elements have a shadow
- **States**: Hover adds an 8% layer of the text color, focus and press 10%
- **Motion**: Short Material easing, turned off when the system asks for reduced motion

## Deployment

- **Development**: `npm run dev` (runs on port 3000)
- **Production**: `npm run build` followed by `npm run start`
- **Environment Variables**: Configured in .env.local for Supabase connection

## Future Enhancements

- Enhanced user profiles with personalized recommendations
- Advanced filtering and sorting options
- User-contributed tool submissions
- Rating and review system for tools
- More detailed tool information and comparison features
