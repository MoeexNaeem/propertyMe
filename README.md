# SGLanded

Production-oriented documentation for the `singapore_estates` project.

## 1. Project Overview

### Project Name
`SGLanded` / `singapore_estates`

### Description
SGLanded is a full-stack real estate web application focused on Singapore property discovery and listing management. It combines a public property catalog with role-based portals for buyers, agents, and administrators.

### Purpose
The platform centralizes:

- Public browsing of landed and residential listings
- Buyer account creation and favorites management
- Agent onboarding, profile management, and listing management
- Admin verification, user oversight, and contact lead handling

### Problem It Solves
The application provides one workflow for multiple property stakeholders instead of splitting marketing, listing operations, and user management across separate systems.

### Target Users

- Property buyers browsing and saving listings
- Real estate agents managing their profiles and property inventory
- Admin users verifying agents and managing platform activity
- Internal stakeholders reviewing contact submissions and user activity

### Key Features Implemented

- Public home, listings, agents, contact, and property detail pages
- Buyer signup, login, auth session lookup, and favorites
- Agent signup, login, profile editing, property CRUD, and password reset
- Admin login, dashboard, agent verification, buyer management, subadmin management, and contact submission management
- Google OAuth via NextAuth for existing non-admin accounts
- MongoDB persistence through Mongoose
- Cloudinary-based media upload support

## 2. Tech Stack

### Frontend

- Framework: Next.js 16 App Router
- UI library: React 19
- Language: TypeScript + JavaScript mixed codebase
- Styling: Tailwind CSS v4 with custom CSS variables in parts of the app
- Icons: `lucide-react`, `react-icons`
- Routing: Next.js App Router with route groups

### Backend

- Runtime framework: Next.js Route Handlers
- API architecture: Monolithic serverless-style API inside the same Next.js app
- Authentication:
  - Custom JWT cookie auth for buyer, agent, and admin login flows
  - NextAuth Google OAuth for existing buyer/agent accounts
- Middleware:
  - Role-based route protection in middleware
  - Security headers in `next.config.mjs`
  - In-memory rate limiting utility for selected auth and favorites endpoints

### Database

- Database: MongoDB
- ODM: Mongoose
- Primary models:
  - `User`
  - `Property`
  - `Favorite`
  - `ContactSubmission`

### Dev Tools

- Package manager: npm (`package-lock.json` present)
- Build tool: Next.js build pipeline
- Type checking: TypeScript (`npm run type-check`)
- Linting: ESLint 9 + `eslint-config-next`
- Containerization: Dockerfile included

### Main Dependencies

- `next`, `react`, `react-dom`
- `mongoose`, `mongodb`
- `next-auth`
- `jsonwebtoken`
- `bcrypt`, `bcryptjs`
- `cloudinary`
- `nodemailer`
- `multer` (installed, but route handlers mainly use `formData()`)
- `google-auth-library`

## 3. Project Architecture

### Architectural Style

This project is a single-repository, single-deployment Next.js application. It does not have a separate frontend and backend service. Instead:

- UI is implemented with App Router pages and client/server components
- Backend APIs are implemented as route handlers under `src/app/api`
- Shared business logic lives in `src/lib`
- MongoDB models live in `src/lib/models`

This is best described as a modular monolith.

### Separation of Concerns

- `src/app`: routes, pages, layouts, route handlers
- `src/components`: reusable UI components
- `src/contexts`: React auth state
- `src/lib`: authentication, DB connection, API helpers, validation, email, Cloudinary, middleware utilities
- `src/lib/models`: Mongoose schemas/models
- `src/data`: static/demo property typing data used by homepage sections

### Folder Structure Tree

```text
src/
  app/
    (public)/
      page.tsx
      listings/
      agents/
      contact/
      properties/[id]/
    (auth)/
      login/
      signup/
      forgot-password/
      reset-password/
    (buyer)/
      buyer/favorites/
    (agent)/
      agent/profile/
      agent/properties/
      agent/properties/new/
      agent/properties/[id]/edit/
    (admin)/
      admin/login/
      admin/dashboard/
      admin/verifyAgents/
      admin/verifyProperties/
      admin/buyers/
      admin/subadmins/
      admin/contact-submissions/
      admin/settings/
    api/
      admin/
      agent/
      agents/
      auth/
      buyer/
      contact-submissions/
      properties/[id]/
      upload/
  components/
    admin/
    agents/
  contexts/
  data/
  lib/
    email/
    models/
    types/
```

### Notes on Architecture

- There is no traditional MVC separation, but the code follows a practical modular pattern.
- Models are centralized in `src/lib/models`.
- Authentication helpers are centralized in `src/lib/auth.ts`, `src/lib/adminAuth.ts`, and `src/lib/getAuthUser.ts`.
- Some business rules are duplicated between client forms and route handlers, so validation is only partially centralized.

## 4. Features Documentation

### Public Website

- Home page
  - Displays hero search and featured property sections.
  - Implemented at `src/app/(public)/page.tsx`.
- Listings
  - Displays approved properties and supports rich client-side filtering.
  - Implemented through `src/app/(public)/listings/page.tsx` and `src/components/ListingsClient.tsx`.
- Property details
  - Displays image gallery, basic property metadata, and agent contact block.
  - Implemented at `src/app/(public)/properties/[id]/page.tsx`.
- Agents directory
  - Public directory of verified agents only.
  - Implemented at `src/app/(public)/agents/page.tsx`.
- Contact page
  - Public lead capture form stored in MongoDB.
  - Implemented at `src/app/(public)/contact/page.tsx`.

### Authentication

- Buyer login/signup
  - Email/password auth with JWT cookie.
  - Implemented in buyer auth API routes and shared login/signup pages.
- Agent login/signup
  - Email/password auth with verification state on agent accounts.
  - Agents can request password reset by email.
- Admin login
  - Separate portal.
  - Supports super admin via env credentials and subadmins via DB records.
- Google OAuth
  - Implemented via NextAuth Google provider.
  - Restricted to existing non-admin users already present in the database.

### Buyer Features

- Favorites
  - Buyers can save, list, check, and remove favorite properties.
  - Implemented in `src/app/(buyer)/buyer/favorites/page.tsx` and `/api/buyer/favorites*`.

### Agent Features

- Agent profile management
  - Update name, phone, designation, and profile image.
- Agent property management
  - Create listing
  - Edit listing
  - Delete listing
  - View own listings
- Agent password reset
  - Email token flow using Nodemailer

### Admin Features

- Dashboard
  - Displays counts for agents, buyers, and contact submissions.
- Agent verification
  - Approve/reject agent accounts.
- Buyer management
  - View buyer profiles and preference metadata.
- Subadmin management
  - Super admin can create, list, update, and delete subadmins.
- Contact submission management
  - Filter, view, update status, and delete submissions.
- Settings
  - Super admin password change UI and endpoint.

### Feature Gaps / Incomplete Areas Observed

- `admin/verifyProperties` UI exists, but it requests `/api/admin/properties` and `PATCH /api/admin/properties/[id]`, which are not implemented in the current backend. The property verification workflow is therefore incomplete.
- `src/app/api/contact-form-info/route.ts` exists but is empty.
- The super admin password is stored in MongoDB (bcrypt). On first successful super admin login, a `User` with `adminRole: super_admin` is auto-provisioned if it does not exist, so you do not need to create that record by hand. `PATCH /api/admin/change-password` updates that document; it does not modify `process.env` at runtime.

## 5. API Documentation

The application exposes internal APIs through Next.js route handlers.

### Authentication APIs

#### `POST /api/buyer/signup`
- Description: Create a buyer account
- Auth: No
- Request body:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "StrongPass123",
  "confirmPassword": "StrongPass123"
}
```
- Response:
```json
{
  "message": "Account created successfully. You can now log in."
}
```

#### `POST /api/buyer/login`
- Description: Buyer login and JWT cookie creation
- Auth: No
- Request body:
```json
{
  "email": "jane@example.com",
  "password": "StrongPass123",
  "rememberMe": true
}
```

#### `POST /api/agent/signup`
- Description: Create an agent account in pending verification state
- Auth: No

#### `POST /api/agent/login`
- Description: Agent login and JWT cookie creation
- Auth: No

#### `POST /api/admin/login`
- Description: Admin login for super admin or subadmin
- Auth: No

#### `GET /api/auth/me`
- Description: Return authenticated user profile from JWT or NextAuth session
- Auth: Yes

#### `POST /api/auth/logout`
- Description: Clear custom JWT auth cookie
- Auth: No

#### `GET|POST /api/auth/[...nextauth]`
- Description: NextAuth handler for Google OAuth

### Buyer APIs

#### `GET /api/buyer/favorites`
- Description: List current buyer favorites with pagination
- Auth: Buyer

#### `POST /api/buyer/favorites`
- Description: Add a property to favorites
- Auth: Buyer
- Request body:
```json
{
  "propertyId": "mongodb-object-id"
}
```

#### `POST /api/buyer/favorites/check`
- Description: Check favorite status for a property
- Auth: Buyer

#### `GET /api/buyer/favorites/[id]`
- Description: Check if a property is favorited
- Auth: Buyer

#### `DELETE /api/buyer/favorites/[id]`
- Description: Remove a property from favorites
- Auth: Buyer

### Agent APIs

#### `PUT /api/agent/profile`
- Description: Update agent profile
- Auth: Agent

#### `GET /api/agent/properties`
- Description: Return approved properties publicly
- Auth: No

#### `POST /api/agent/properties`
- Description: Create a property as authenticated agent
- Auth: Agent

#### `GET /api/agent/properties/[id]`
- Description: Get a single property owned by the authenticated agent
- Auth: Agent

#### `PUT /api/agent/properties/[id]`
- Description: Update a single property owned by the authenticated agent
- Auth: Agent

#### `DELETE /api/agent/properties/[id]`
- Description: Delete a single property owned by the authenticated agent
- Auth: Agent

#### `POST /api/agent/forgot-password`
- Description: Generate reset token and send password reset email
- Auth: No

#### `POST /api/agent/reset-password`
- Description: Reset agent password using token
- Auth: No

#### `POST /api/agent/logout`
- Description: Route exists and is used by admin logout flow as well

### Public APIs

#### `GET /api/agents`
- Description: List verified agents for public directory
- Auth: No

#### `GET /api/properties/[id]`
- Description: Get public property details with populated agent data
- Auth: No

#### `POST /api/contact-submissions`
- Description: Save a contact form submission
- Auth: No

#### `GET /api/contact-submissions`
- Description: List contact submissions with filters and pagination
- Auth: Admin

#### `GET /api/contact-submissions/[id]`
- Description: Fetch single contact submission
- Auth: Admin

#### `PATCH /api/contact-submissions/[id]`
- Description: Update submission status and notes
- Auth: Admin

#### `DELETE /api/contact-submissions/[id]`
- Description: Delete contact submission
- Auth: Admin

#### `POST /api/upload`
- Description: Upload a file to Cloudinary
- Auth: Not enforced in route

#### `GET /api/test-db`
- Description: Basic MongoDB connectivity test

### Admin APIs

#### `GET /api/admin/agents`
- Description: List all agents
- Auth: Admin

#### `GET /api/admin/agents/[id]`
- Description: Agent detail with associated properties
- Auth: Admin

#### `PATCH /api/admin/agents/[id]`
- Description: Approve or reject an agent
- Auth: Admin
- Request body:
```json
{
  "action": "approve"
}
```

#### `DELETE /api/admin/agents/[id]/delete`
- Description: Delete agent and associated properties
- Auth: Admin

#### `GET /api/admin/buyers`
- Description: List buyer accounts
- Auth: Admin

#### `GET /api/admin/subadmins`
- Description: List subadmins
- Auth: Super admin

#### `POST /api/admin/subadmins`
- Description: Create subadmin
- Auth: Super admin

#### `PATCH /api/admin/subadmins/[id]`
- Description: Update subadmin name/status
- Auth: Super admin

#### `DELETE /api/admin/subadmins/[id]`
- Description: Delete subadmin
- Auth: Super admin

#### `PATCH /api/admin/change-password`
- Description: Change super admin password (persists a bcrypt hash on the `super_admin` `User` document in MongoDB)
- Auth: Super admin

#### `DELETE /api/admin/properties/[id]`
- Description: Delete property listing
- Auth: Admin

## 6. Database Design

### `User`

Fields include:

- `role`: `agent | admin | buyer`
- `adminRole`: `super_admin | sub_admin`
- `adminStatus`: `active | inactive`
- `name`, `email`, `password`, `phone`
- `ceaRegistrationNumber`, `designation`
- `profileImage`
- `buyerProfile`
- `isVerified`, `verificationStatus`
- `resetToken`, `resetTokenExpiry`

Use cases:

- Buyers
- Agents
- Admins/subadmins

### `Property`

Fields include:

- `propertyTitle`
- `price`
- `bedrooms`, `bathrooms`, `landSize`
- `propertyType`, `condition`, `tenure`, `facing`
- `nearMrt`, `district`, `location`, `houseNumber`, `streetName`
- `amenities`
- `images`
- `openToCobroke`
- `agentId` -> reference to `User`
- `status`
- `description`

### `Favorite`

Fields include:

- `buyerId` -> reference to `User`
- `propertyId` -> reference to `Property`
- Denormalized property snapshot:
  - `propertyTitle`
  - `propertyType`
  - `price`
  - `bedrooms`
  - `bathrooms`
  - `mainImage`

Constraint:

- Unique compound index on `buyerId + propertyId`

### `ContactSubmission`

Fields include:

- `name`, `email`, `phone`
- `interest`
- `message`
- `status`
- `ipAddress`, `userAgent`
- `respondedAt`, `respondedBy`, `notes`

### Relationship Summary

```text
User (agent) 1 --- * Property
User (buyer) 1 --- * Favorite
Property 1 --- * Favorite
ContactSubmission is standalone
```

## 7. Frontend Components Documentation

### Layouts

- `src/app/layout.js`
  - Root layout
  - Wraps app with `AuthProvider`
- `src/app/(public)/layout.tsx`
  - Public shell with `Navbar` and `Footer`

### Core Pages

- `src/app/(public)/page.tsx`
  - Landing page
- `src/app/(public)/listings/page.tsx`
  - Listings shell with suspense
- `src/app/(public)/properties/[id]/page.tsx`
  - Property details page
- `src/app/(public)/agents/page.tsx`
  - Public agents directory
- `src/app/(public)/contact/page.tsx`
  - Contact lead form
- `src/app/(auth)/login/page.tsx`
  - Shared buyer/agent login page
- `src/app/(auth)/signup/page.tsx`
  - Shared buyer/agent signup page
- `src/app/(buyer)/buyer/favorites/page.tsx`
  - Buyer favorites dashboard
- `src/app/(agent)/agent/profile/page.tsx`
  - Agent profile management
- `src/app/(agent)/agent/properties/page.tsx`
  - Agent listing dashboard
- `src/app/(agent)/agent/properties/new/page.tsx`
  - Property creation form
- `src/app/(agent)/agent/properties/[id]/edit/page.tsx`
  - Property editing form
- `src/app/(admin)/admin/dashboard/page.js`
  - Admin dashboard

### Important Shared Components

- `Navbar`
  - Public navigation with auth-aware actions
- `ListingsClient`
  - Fetches approved properties and applies search/filter state
- `PropertyCard`
  - Reusable listing card with favorite toggle support
- `ContactForm`
  - Public lead form bound to contact submission API
- `FavoriteButton`
  - Favorite interactions for buyers
- `UserProfileDropdown`
  - Authenticated user navigation
- `ContactSubmissionsList`
  - Admin table for contact leads
- `ContactSubmissionViewer`
  - Admin detail editor for a single submission
- `AgentsClient`
  - Client-side rendering of public agent directory

### Context

- `src/contexts/AuthContext.tsx`
  - Fetches current user from `/api/auth/me`
  - Exposes `user`, `loading`, `isBuyer`, `isAgent`, `logout`, `refetchUser`

### Hooks

- No custom hooks are currently implemented in `src/hooks`

## 8. Installation Guide

### Prerequisites

- Node.js 20+ recommended
- npm
- MongoDB instance
- Cloudinary account
- Google OAuth credentials if Google sign-in is required
- Gmail or SMTP-compatible credentials for password reset emails

### Steps

```bash
git clone <repository-url>
cd singapore_estates
npm install
```

Create a `.env.local` file with the environment variables listed below, then run:

```bash
npm run dev
```

The default dev URL is [http://localhost:8080](http://localhost:8080).

## 9. Environment Variables

### Required

```env
MONGO_URI=
JWT_SECRET=
NEXTAUTH_SECRET=
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_API_BASE=
ADMIN_EMAIL=
ADMIN_PASSWORD=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
EMAIL_USER=
EMAIL_PASS=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NODE_ENV=development
```

### Variable Purpose

- `MONGO_URI`: MongoDB connection string
- `JWT_SECRET`: secret for custom JWT auth cookies
- `NEXTAUTH_SECRET`: secret for NextAuth JWT/session security
- `NEXT_PUBLIC_APP_URL`: absolute application URL used in server-side fetches and reset links
- `NEXT_PUBLIC_API_BASE`: base prefix used by some client API helpers; can usually be empty for same-origin calls
- `ADMIN_EMAIL`: super admin email
- `ADMIN_PASSWORD`: used with `ADMIN_EMAIL` to authenticate the super admin on login (in addition, the first successful login **upserts** a MongoDB `User` for that email with a bcrypt password so `change-password` and other DB-backed admin flows can target a real user row)
- `CLOUDINARY_CLOUD_NAME`: Cloudinary account name
- `CLOUDINARY_API_KEY`: Cloudinary server API key
- `CLOUDINARY_API_SECRET`: Cloudinary server API secret
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`: public Cloudinary cloud name for client uploads
- `EMAIL_USER`: sender email account for password reset email
- `EMAIL_PASS`: sender email app password / SMTP password
- `GOOGLE_CLIENT_ID`: Google OAuth client ID
- `GOOGLE_CLIENT_SECRET`: Google OAuth client secret
- `NODE_ENV`: runtime mode

## 10. How to Run the Project

### Development

```bash
npm run dev
```

### Type Check

```bash
npm run type-check
```

### Lint

```bash
npm run lint
```

### Production Build

```bash
npm run build
npm start
```

`npm start` runs the app on port `8080`.

## 11. Screens / UI Pages

### Public

- Home page: brand landing page with featured properties
- Listings page: searchable/filterable property catalog
- Property details page: full listing view with images and agent contact info
- Agents page: public list of verified agents
- Contact page: lead capture form

### Auth

- Login page: buyer/agent login plus Google sign-in
- Signup page: buyer/agent registration
- Forgot password page: agent reset initiation
- Reset password page: token-based password reset

### Buyer

- Favorites page: saved properties list

### Agent

- Profile page: editable professional profile
- Properties page: agent listing dashboard
- New property page: listing creation form
- Edit property page: listing update/delete form

### Admin

- Admin login page
- Dashboard page
- Verify agents page
- Buyers page
- Contact submissions list/detail pages
- Subadmins page
- Settings page
- Verify properties page: present in UI, but backend support is incomplete

## 12. Security Considerations

### Implemented

- JWT cookies are set as `httpOnly`
- `sameSite: "strict"` is used for auth cookies
- Middleware restricts `/agent`, `/buyer`, and `/admin` paths by role
- Security headers are configured in `next.config.mjs`
- Input validation exists for auth and contact submission flows
- Rate limiting exists for signup, login, and favorite mutation endpoints

### Current Risks / Limitations

- Rate limiting is in-memory only and resets on server restart
- Some client components upload directly to Cloudinary using a public preset approach rather than only through protected server routes
- Super admin password change is not persisted to a secure store
- Some routes rely on UI-level checks in addition to API checks
- There is mixed auth strategy complexity: JWT cookie auth and NextAuth coexist

## 13. Future Improvements

- Complete property verification backend to match the existing admin UI
- Replace in-memory rate limiter with Redis or managed rate limiting
- Centralize validation using schema validation such as Zod
- Standardize the codebase on TypeScript to reduce mixed JS/TS drift
- Add automated tests for auth, favorites, property CRUD, and admin workflows
- Add audit logging for admin actions
- Persist super admin credentials in a secure user record or secret manager
- Improve image lifecycle handling for edited/deleted property images
- Introduce pagination/filtering on property listing APIs rather than only client-side filtering

## 14. Deployment Guide

### Recommended Hosting

- Vercel for easiest Next.js deployment
- Alternatively: Docker container on a Node-capable host

### Production Setup Checklist

1. Provision MongoDB
2. Configure Cloudinary
3. Configure Google OAuth callback URLs
4. Configure email credentials
5. Set all environment variables
6. Build and run the app behind HTTPS

### Docker

The repository includes a `Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
ENV NODE_ENV=production
RUN npm run build
EXPOSE 8080
CMD ["npm", "start"]
```

### Notes for Production

- Ensure `NEXT_PUBLIC_APP_URL` matches the public domain exactly
- Ensure Google OAuth redirect URIs point to the deployed app
- Use strong secrets for `JWT_SECRET` and `NEXTAUTH_SECRET`
- Serve behind HTTPS so secure cookies work correctly

## 15. Summary

SGLanded is a Next.js-based real estate platform with three operational domains:

- Public property discovery
- Buyer and agent self-service
- Admin governance and contact lead management

The implemented foundation is solid for a modular monolith, with MongoDB-backed persistence, role-based access control, and working CRUD flows for agents and buyers. The main architectural caveat is that some admin property-verification code is present on the frontend without complete backend implementation.
