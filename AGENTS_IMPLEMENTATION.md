# Dynamic Agents Page Implementation Guide

## Overview

This document outlines the new dynamic agents listing system that fetches agent data from the backend API and displays it on the public `/agents` page with loading, error, and empty states.

## Architecture

### Components Created

#### 1. **Types** (`src/lib/types/agent.ts`)
Defines TypeScript interfaces for type-safe agent data handling:
- `Agent` - Main agent interface
- `VerificationStatus` enum
- `ProfileImage` interface

#### 2. **API Utilities** (`src/lib/agents.ts`)
Handles all agent-related API calls:
- `fetchAgents()` - Fetch all verified agents from `/api/agents`
- `fetchAgentById(id)` - Fetch single agent details (optional)

#### 3. **Agent Components** (`src/components/agents/`)

**AgentCard.tsx**
- Displays individual agent information
- Shows profile photo, name, designation, email, phone
- Verification badge displaying agent status
- WhatsApp and email contact buttons
- Responsive image with lazy loading
- Error handling for missing profile images

**AgentsClient.tsx**
- Client-side component managing the rendering logic
- Handles data fetching on component mount
- Manages loading, success, error, and empty states
- Implements retry functionality

**AgentSkeleton.tsx** & **AgentSkeletonGrid.tsx**
- Skeleton loading placeholders
- Provides smooth loading experience
- Matches AgentCard dimensions

**ErrorState.tsx**
- Displays when agents fail to load
- Shows error message
- Includes retry button with callback

**EmptyState.tsx**
- Displays when no agents are available
- Professional empty state with CTA
- Encourages user engagement

#### 4. **Public API Endpoint** (`src/app/api/agents/route.ts`)
- Public-facing endpoint (no authentication required)
- Returns only verified agents
- Excludes sensitive data (passwords, reset tokens)
- Sorted by creation date (newest first)

#### 5. **Updated Agents Page** (`src/app/(public)/agents/page.tsx`)
- Server component with hero section
- Uses ClientAgents component for dynamic content
- Improved metadata for SEO

## Data Flow

```
User visits /agents (page.tsx)
    ↓
Renders Hero + AgentsClient component
    ↓
AgentsClient useEffect triggers on mount
    ↓
fetchAgents() calls /api/agents
    ↓
API connects to DB and queries verified agents
    ↓
Response returned to client
    ↓
AgentsClient renders appropriate state:
  - Loading: AgentSkeletonGrid
  - Error: ErrorState (with retry)
  - Empty: EmptyState
  - Success: AgentCard grid
```

## Key Features

### 1. **Type Safety**
- Full TypeScript support
- Proper interface definitions for agents
- Enum for verification status

### 2. **Performance**
- Skeleton loading placeholders
- Lazy-loaded images
- Optimized Next.js Image component
- No unnecessary re-renders (proper useEffect dependencies)

### 3. **Error Handling**
- Try-catch blocks with informative error messages
- Fallback for missing profile images
- User-friendly error states
- Retry functionality

### 4. **Responsive Design**
- Mobile-first approach
- Grid layouts: 1 column (mobile) → 2 columns (tablet) → 3 columns (desktop)
- Proper spacing and padding

### 5. **Accessibility**
- Semantic HTML
- ARIA-friendly loading states
- Proper alt texts for images
- Meaningful link titles

### 6. **Branding**
- Uses CSS variables for consistent theming:
  - `--brand-bg` - Background color
  - `--brand-font` - Font family
  - `--brand-primary` - Primary color
  - `--brand-accent` - Accent color (typically red)
  - `--brand-muted` - Muted text color

## Agent Data Fields Displayed

```
Profile Photo       (from profileImage.url)
Full Name          (from name)
Designation        (from designation, defaults to "Property Agent")
Email              (from email)
Phone              (from phone)
CEA Registration   (from ceaRegistrationNumber)
Verification Status (from verificationStatus)
```

## API Endpoints

### Public Endpoint
```
GET /api/agents
Returns: Agent[]
Status: 200 (success) | 500 (error)
Features:
  - No authentication required
  - Only verified agents
  - Excludes sensitive fields
```

### Admin Endpoint (Existing)
```
GET /api/admin/agents
Returns: Agent[]
Status: 403 (unauthorized) | 200 (success) | 500 (error)
Features:
  - Admin authentication required
  - All agents (any status)
  - Includes all fields
```

## Environment Configuration

The API base URL is configured via:
```javascript
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";
```

- If `NEXT_PUBLIC_API_BASE` is not set, requests are relative to current domain
- For local development, leave unset (default)
- For external APIs, set in `.env.local`:
  ```
  NEXT_PUBLIC_API_BASE=https://api.example.com
  ```

## WhatsApp Integration

Agent cards include WhatsApp contact button:
- Formats phone number (removes non-digits)
- Pre-fills message with personalized greeting
- Opens WhatsApp Web/Mobile via `wa.me` link
- Click tracking for conversion metrics (optional)

## State Management

AgentsClient uses React hooks:

```typescript
const [agents, setAgents] = useState<Agent[]>([]);
const [state, setState] = useState<LoadingState>("loading");
const [error, setError] = useState<string | null>(null);
```

## Future Enhancements

Potential improvements for future iterations:

1. **Search & Filtering**
   - Search by agent name
   - Filter by designation/specialization

2. **Pagination**
   - Load agents in batches
   - Infinite scroll or page-based navigation

3. **Agent Detail Page**
   - Create `/agents/[id]` page
   - Display full agent profile
   - Show agent's listings

4. **Caching**
   - Implement SWR or React Query
   - Cache agents data
   - Revalidate on schedule

5. **Analytics**
   - Track agent card impressions
   - Click tracking on contact buttons
   - Conversion metrics

6. **Sorting Options**
   - Sort by name, date, experience
   - User preference persistence

## Testing Checklist

- [ ] Agents load correctly on page visit
- [ ] Skeleton shows during loading
- [ ] Error state displays with retry button
- [ ] Empty state shows when no agents exist
- [ ] Agent cards display all information correctly
- [ ] Profile images load or show fallback
- [ ] WhatsApp links work with proper formatting
- [ ] Email links open correctly
- [ ] Verification badge displays correctly
- [ ] Responsive layout works on mobile/tablet/desktop
- [ ] No console errors
- [ ] API calls are efficient (no unnecessary requests)

## File Structure

```
src/
├── app/
│   ├── (public)/
│   │   └── agents/
│   │       └── page.tsx (Updated)
│   └── api/
│       └── agents/
│           └── route.ts (New)
├── components/
│   └── agents/
│       ├── AgentCard.tsx (New)
│       ├── AgentSkeleton.tsx (New)
│       ├── AgentsClient.tsx (New)
│       ├── EmptyState.tsx (New)
│       ├── ErrorState.tsx (New)
│       └── index.ts (New)
└── lib/
    ├── agents.ts (New)
    └── types/
        └── agent.ts (New)
```

## Troubleshooting

### Agents not loading
1. Check browser Network tab for `/api/agents` request
2. Verify API response format
3. Check console for error messages
4. Verify database connection

### Images not displaying
1. Check `profileImage.url` is valid
2. Verify Cloudinary/image hosting is accessible
3. Check CORS if external images

### Verification badge not showing
1. Ensure `verificationStatus` is set in database
2. Check enum values match (VERIFIED vs verified)

### Phone numbers not formatting correctly
1. Verify phone format includes country code
2. Check WhatsApp number validation
3. Test with different phone formats

---

**Version:** 1.0  
**Last Updated:** 2026-04-09  
**Framework:** Next.js 16 with TypeScript
