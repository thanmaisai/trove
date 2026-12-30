# AI Tools Directory - Simplified Requirements Document

## 1. Project Overview

### 1.1 Application Purpose
- Comprehensive directory of AI tools with search, filtering, and user management capabilities
- Target: Support for 500+ AI tools with good performance
- Built for individual developer deployment and maintenance

### 1.2 Success Metrics
- Fast page load times
- Mobile-responsive design
- Easy to maintain and update

## 2. Authentication & Authorization System

### 2.1 User Roles & Permissions

#### 2.1.1 Public Users (Unauthenticated)
**Capabilities:**
- Browse all AI tools without registration
- Use search and filtering features
- Access tool details and external links
- View public metrics (view counts, ratings)

**Limitations:**
- Cannot bookmark tools
- Cannot vote on tools
- Cannot submit tool suggestions

#### 2.1.2 Registered Users (Authenticated)
**Additional Capabilities:**
- Bookmark AI tools (saved to database)
- Vote on AI tools (upvote/downvote)
- Submit tool suggestions
- Access user dashboard with bookmarks

**Authentication Methods:**
- Google OAuth only
- GitHub OAuth only

#### 2.1.3 Admin User (Single Admin)
**Exclusive Capabilities:**
- Access admin panel (`/admin`)
- Add, edit, delete AI tools
- Manage categories and tags
- View analytics dashboard
- Approve/reject tool suggestions
- Export data

### 2.2 Authentication Implementation
- OAuth-based authentication (Google/GitHub)
- Simple session management
- Basic rate limiting

## 3. Database Architecture

### 3.1 Core Database Schema

#### 3.1.1 Users Table
```sql
users:
- id (primary key)
- email (unique)
- name
- avatar_url
- provider (google/github)
- provider_id
- role (user/admin)
- created_at
- updated_at
```

#### 3.1.2 AI Tools Table
```sql
ai_tools:
- id (primary key)
- name
- description
- website_url
- logo_url
- pricing_model (free/freemium/paid)
- pricing_details
- output_type (text/image/video/audio/code)
- platform_type (web/extension/api/desktop)
- category_id (foreign key)
- featured (boolean)
- created_at
- updated_at
- status (active/inactive)
```

#### 3.1.3 Categories Table
```sql
categories:
- id (primary key)
- name (unique)
- slug (unique)
- description
- icon_name
- sort_order
- created_at
```

#### 3.1.4 Tags Table
```sql
tags:
- id (primary key)
- name (unique)
- slug (unique)
- color
```

#### 3.1.5 Tool Tags Junction Table
```sql
tool_tags:
- tool_id (foreign key)
- tag_id (foreign key)
- primary key (tool_id, tag_id)
```

#### 3.1.6 Bookmarks Table
```sql
bookmarks:
- id (primary key)
- user_id (foreign key)
- tool_id (foreign key)
- created_at
- unique constraint on (user_id, tool_id)
```

#### 3.1.7 Votes Table
```sql
votes:
- id (primary key)
- user_id (foreign key)
- tool_id (foreign key)
- vote_type (upvote/downvote)
- created_at
- unique constraint on (user_id, tool_id)
```

#### 3.1.8 Tool Suggestions Table
```sql
tool_suggestions:
- id (primary key)
- user_id (foreign key, nullable)
- tool_name
- tool_url
- description
- status (pending/approved/rejected)
- admin_notes
- created_at
```

#### 3.1.9 Tool Views Table
```sql
tool_views:
- id (primary key)
- tool_id (foreign key)
- user_id (foreign key, nullable)
- ip_address (for anonymous tracking)
- created_at
```

## 4. API Design

### 4.1 Public Endpoints
```
GET /api/tools
- Pagination: ?page=1&limit=20
- Filtering: ?category=text&pricing=free&platform=web
- Sorting: ?sort=popularity&order=desc
- Search: ?q=search_term

GET /api/tools/:id
- Tool details with view count and vote count

GET /api/categories
- All categories with tool counts

GET /api/tags
- All tags
```

### 4.2 Authenticated User Endpoints
```
POST /api/auth/google
POST /api/auth/github
POST /api/auth/logout

GET /api/user/bookmarks
POST /api/user/bookmarks
DELETE /api/user/bookmarks/:toolId

POST /api/tools/:id/vote
DELETE /api/tools/:id/vote

POST /api/suggestions
```

### 4.3 Admin Endpoints
```
GET /api/admin/tools
POST /api/admin/tools
PUT /api/admin/tools/:id
DELETE /api/admin/tools/:id

GET /api/admin/categories
POST /api/admin/categories
PUT /api/admin/categories/:id
DELETE /api/admin/categories/:id

GET /api/admin/tags
POST /api/admin/tags

GET /api/admin/suggestions
PUT /api/admin/suggestions/:id

GET /api/admin/analytics
```

## 5. Categories Structure

### 5.1 Main Categories (Simple & Clear)
```
AI Tool Categories
├── By Output / Media Type
│   ├── Text
│   ├── Image
│   ├── Video
│   ├── Audio
│   └── 3D
├── By Platform Type
│   ├── Web Apps
│   ├── Browser Extensions
│   ├── IDE 
├── By Pricing Model
│   ├── Free
│   ├── Freemium
│   ├── Paid / Subscription
├── By Popularity / Trend
│   ├── Trending Now
│   ├── New / Recently Launched
│   ├── Most Popular
│   └── Editor Picks
```

## 6. Core Features

### 6.1 Search & Filtering
- Text search across tool names and descriptions
- Filter by category
- Filter by pricing model (free/freemium/paid)
- Filter by platform type
- Filter by output type
- Sort by popularity, newest, name

### 6.2 Tool Display
- Tool cards with name, description, logo
- View count and vote score
- Pricing badge
- Category and platform badges
- Direct link to tool website

### 6.3 User Features
- Simple bookmark system
- Upvote/downvote tools
- Submit tool suggestions
- User dashboard with bookmarks

### 6.4 Admin Features
- Add/edit tools with form
- Manage categories
- View basic analytics (top tools, recent additions)
- Approve tool suggestions
- Simple user management

## 7. Technical Stack

### 7.1 Backend
- Node.js with Express
- SQLite or PostgreSQL database
- Passport.js for OAuth authentication
- Basic middleware for security

### 7.2 Frontend
- React with TypeScript
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls
- React Hook Form for forms

### 7.3 Deployment
- Single VPS or cloud instance
- Docker for containerization
- Simple CI/CD with GitHub Actions
- Static file serving

## 8. Analytics (Simple)

### 8.1 Basic Metrics
- Tool view counts
- Vote counts (upvotes/downvotes)
- Bookmark counts
- User registration count
- Total tools count

### 8.2 Admin Dashboard
- Most viewed tools
- Most bookmarked tools
- Recent user registrations
- Recent tool submissions
- Simple charts for trends

## 9. Security & Performance

### 9.1 Security
- Input validation
- SQL injection prevention
- XSS protection
- Rate limiting on API endpoints
- Secure cookie handling

### 9.2 Performance
- Database indexing on common queries
- Image optimization
- Simple caching headers
- Pagination for large datasets

## 10. Future Enhancements

### 10.1 Phase 2 Features
- Tool reviews and ratings (1-5 stars)
- Tool comparison feature
- Email notifications for new tools
- Export bookmarks functionality
- API key for external access

### 10.2 Content Management
- Bulk tool import via CSV
- Automated duplicate detection
- Tool status monitoring (check if links are alive)
- Batch operations for admin

## 11. Success Metrics

### 11.1 Key Performance Indicators
- Number of active users
- Number of tools in database
- User engagement (bookmarks, votes)
- Tool submission rate
- Page load performance
- Mobile usability

### 11.2 Monitoring
- Basic error logging
- Performance monitoring
- User activity tracking
- Database performance metrics