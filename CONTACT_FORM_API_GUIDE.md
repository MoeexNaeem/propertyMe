# Contact Form Submission System - Implementation Guide

## Overview

Complete backend system for storing and managing contact form submissions with API endpoints for both public submission and admin retrieval.

## Architecture

### Components Created

#### 1. **Database Model** (`src/lib/models/ContactSubmission.ts`)
Mongoose schema for storing contact submissions with:
- Name, email, phone
- Interest category (dropdown)
- Message
- Submission status (new, reviewed, contacted, resolved)
- IP address & user agent tracking
- Timestamps (created, updated, responded)
- Admin notes

#### 2. **Type Definitions** (`src/lib/types/contact.ts`)
TypeScript interfaces for type safety:
- `ContactSubmission` - Main submission interface
- `ContactSubmissionFilters` - Query filtering interface
- `ContactInterest` enum - Predefined interest categories
- `SubmissionStatus` enum - Submission states

#### 3. **API Utilities** (`src/lib/contact.ts`)
Client-side functions for API communication:
- `submitContactForm()` - Submit form (public)
- `fetchContactSubmissions()` - Get all submissions (admin)
- `fetchSubmissionById()` - Get single submission (admin)
- `updateSubmissionStatus()` - Update status (admin)

#### 4. **Public API Endpoint** (`src/app/api/contact-submissions/route.ts`)
```
POST /api/contact-submissions - Submit new form
GET /api/contact-submissions - Retrieve submissions (admin only)
```

#### 5. **Individual Submission Endpoint** (`src/app/api/contact-submissions/[id]/route.ts`)
```
GET /api/contact-submissions/[id] - Get single submission (admin)
PATCH /api/contact-submissions/[id] - Update submission (admin)
DELETE /api/contact-submissions/[id] - Delete submission (admin)
```

#### 6. **Updated Contact Form** (`src/components/ContactForm.tsx`)
Enhanced component with:
- Form state management
- Loading state
- Success/error messages
- API integration
- Form validation
- Disabled state during submission

## Data Flow

### Submission Flow
```
User fills form on /contact
    ↓
Clicks "Send Message"
    ↓
ContactForm validates input
    ↓
submitContactForm() called
    ↓
POST /api/contact-submissions
    ↓
Server validates data
    ↓
Stores in MongoDB
    ↓
Returns success response
    ↓
Form clears, success message shown
    ↓
Auto-clears after 5 seconds
```

### Admin Retrieval Flow
```
Admin visits admin panel
    ↓
Requests GET /api/contact-submissions
    ↓
Server verifies admin authentication
    ↓
Queries MongoDB with filters
    ↓
Returns paginated results
    ↓
Admin can view/update submissions
```

## API Endpoints

### 1. Submit Contact Form (Public)
```
POST /api/contact-submissions
Authorization: None
Content-Type: application/json

Request Body:
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+65 XXXX XXXX",
  "interest": "Buying a property",
  "message": "I'm interested in buying a property in Singapore"
}

Response (201):
{
  "success": true,
  "message": "Thank you for your submission...",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+65 XXXX XXXX",
    "interest": "Buying a property",
    "message": "...",
    "status": "new",
    "createdAt": "2026-04-09T10:30:00Z"
  }
}

Error Response (400/500):
{
  "error": "Invalid submission data" | "Failed to process..."
}
```

### 2. Get All Submissions (Admin)
```
GET /api/contact-submissions?status=new&page=1&limit=20
Authorization: Admin token required
Accept: application/json

Query Parameters:
- status: "new" | "reviewed" | "contacted" | "resolved" | "all"
- interest: Interest category filter
- startDate: ISO date string
- endDate: ISO date string
- search: Search in name/email/message
- page: Page number (default: 1)
- limit: Items per page (default: 20, max: 100)

Response (200):
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+65 XXXX XXXX",
      "interest": "Buying a property",
      "message": "...",
      "status": "new",
      "createdAt": "2026-04-09T10:30:00Z",
      "respondedAt": null,
      "respondedBy": null,
      "notes": null
    }
  ],
  "total": 150,
  "page": 1,
  "pages": 8
}

Error Response (403):
{
  "error": "Unauthorized. Only admins can view submissions."
}
```

### 3. Get Single Submission (Admin)
```
GET /api/contact-submissions/[id]
Authorization: Admin token required

Response (200):
{
  "success": true,
  "data": { submission object }
}

Error Response (404):
{
  "error": "Submission not found"
}
```

### 4. Update Submission Status (Admin)
```
PATCH /api/contact-submissions/[id]
Authorization: Admin token required
Content-Type: application/json

Request Body:
{
  "status": "reviewed" | "contacted" | "resolved",
  "notes": "Optional admin notes"
}

Response (200):
{
  "success": true,
  "message": "Submission updated successfully",
  "data": { updated submission object }
}
```

### 5. Delete Submission (Admin)
```
DELETE /api/contact-submissions/[id]
Authorization: Admin token required

Response (200):
{
  "success": true,
  "message": "Submission deleted successfully"
}
```

## Form Field Specifications

### Form Fields

| Field | Type | Required | Validation |
|-------|------|----------|-----------|
| name | string | Yes | Trim, max 100 chars |
| email | string | Yes | Valid email format |
| phone | string | No | Trim, max 20 chars |
| interest | enum | Yes | Must be predefined option |
| message | string | Yes | Min 10, Max 5000 chars |

### Interest Categories
```typescript
enum ContactInterest {
  BUYING = "Buying a property",
  SELLING = "Selling a property",
  INVESTMENT = "Investment opportunities",
  OTHER = "Other inquiry",
}
```

### Submission Status
```typescript
enum SubmissionStatus {
  NEW = "new",           // Fresh submission
  REVIEWED = "reviewed", // Admin reviewed
  CONTACTED = "contacted", // Agent contacted user
  RESOLVED = "resolved", // Issue resolved
}
```

## Frontend Integration

### Using the Contact Form
The ContactForm component is already updated and ready to use:

```tsx
// In /contact page
import ContactForm from "@/components/ContactForm";

export default function ContactPage() {
  return (
    <div>
      {/* Header */}
      <h1>Get in Touch</h1>
      
      {/* Form */}
      <ContactForm /> {/* Handles everything automatically */}
    </div>
  );
}
```

### Form State & UX Features

✅ **Real-time Validation**
- Required field validation
- Email format validation
- Message length validation (min 10 chars)

✅ **User Feedback**
- Loading spinner during submission
- Success message (auto-dismisses after 5s)
- Error messages with specific details
- Disabled inputs during submission

✅ **Accessibility**
- Required field indicators (red asterisks)
- Proper labels for all inputs
- Error/success messages with icons
- Focus states on inputs

✅ **Error Handling**
- Network error handling
- Server validation errors
- User-friendly error messages
- Retry capability

## Admin Panel Integration (Future)

### Example Admin Dashboard Implementation

```tsx
// Future: src/app/(admin)/admin/contact-submissions/page.tsx
"use client";

import { useState, useEffect } from "react";
import { fetchContactSubmissions } from "@/lib/contact";
import SubmissionsTable from "@/components/admin/SubmissionsTable";

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState([]);
  const [filters, setFilters] = useState({ status: "new", page: 1 });

  useEffect(() => {
    fetchContactSubmissions(filters).then(data => 
      setSubmissions(data.submissions)
    );
  }, [filters]);

  return (
    <div>
      <h1>Contact Submissions</h1>
      
      {/* Filters */}
      <FilterBar onChange={setFilters} />
      
      {/* Table */}
      <SubmissionsTable submissions={submissions} />
    </div>
  );
}
```

### Admin Features

**Dashboard Capabilities:**
1. View all submissions with pagination
2. Filter by status, date range, interest
3. Search by name/email/message
4. Update submission status
5. Add admin notes
6. Track response times
7. Export submissions (optional)
8. Bulk actions (optional)

## Database Schema

```javascript
ContactSubmission {
  name: String (required, max 100),
  email: String (required, unique within constraint, lowercase),
  phone: String (optional, max 20),
  interest: String (required, enum),
  message: String (required, min 10, max 5000),
  status: String (default: "new", enum),
  ipAddress: String (optional),
  userAgent: String (optional),
  respondedAt: Date (optional),
  respondedBy: String (optional),
  notes: String (optional),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

## Security Features

✅ **Input Validation**
- Server-side validation
- Email format validation
- Message length constraints
- XSS prevention (sanitization)

✅ **Authentication**
- Admin endpoints require authentication
- Public endpoint for submissions
- IP tracking for submissions

✅ **Rate Limiting** (Recommended)
- Consider implementing rate limiter for POST endpoint
- Prevent spam submissions

✅ **Data Privacy**
- GDPR compliance (store minimal data)
- IP address optional
- User agent optional
- Secure error messages (no internal details exposed)

## Error Handling

### Server-Side Errors
```
400: Invalid input (missing fields, validation failed)
401: Unauthorized (missing/invalid token)
403: Forbidden (user not admin)
404: Not found (submission doesn't exist)
500: Internal server error
```

### Client-Side Error Display
```
Network errors → "Unable to connect"
Validation errors → "Please fill required fields"
Server errors → Specific error message from API
Timeout → "Request took too long"
```

## Performance Considerations

✅ **Optimizations**
- Lean queries for admin panel
- Indexed fields for fast queries
- Pagination to limit results
- Async/await for non-blocking operations

✅ **Scaling**
- MongoDB indexes on frequently queried fields
- Pagination for large datasets
- Consider archival for old submissions
- Optional: Elasticsearch for full-text search

## Testing Checklist

- [ ] Submit form with all fields
- [ ] Submit form with missing required fields
- [ ] Submit form with invalid email
- [ ] Submit form with short message (<10 chars)
- [ ] Submit form with phone number (optional)
- [ ] Verify success message appears
- [ ] Verify form clears after submission
- [ ] Check error messages are accurate
- [ ] Admin can view submissions
- [ ] Admin can filter submissions
- [ ] Admin can update submission status
- [ ] Admin can add notes
- [ ] Pagination works correctly
- [ ] Search functionality works
- [ ] Date range filtering works
- [ ] Verify data in MongoDB

## File Structure

```
src/
├── app/
│   └── api/
│       └── contact-submissions/
│           ├── route.ts (New)
│           └── [id]/
│               └── route.ts (New)
├── components/
│   └── ContactForm.tsx (Updated)
├── lib/
│   ├── contact.ts (New)
│   ├── models/
│   │   └── ContactSubmission.ts (New)
│   └── types/
│       └── contact.ts (New)
```

## Next Steps

1. **Test the form** on /contact page
2. **Verify submissions** appear in MongoDB
3. **Create admin panel** to view submissions
4. **Implement status updates** in admin panel
5. **Add email notifications** when status changes
6. **Add rate limiting** to prevent spam
7. **Export functionality** for reports
8. **CRM integration** (optional - future)

---

**Version:** 1.0  
**Last Updated:** 2026-04-09  
**Status:** ✅ Complete and Ready for Use
