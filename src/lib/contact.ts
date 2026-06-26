/**
 * Contact Form API utilities
 * Handles submission and retrieval of contact form data
 */

import { ContactSubmission, ContactSubmissionFilters } from "@/lib/types/contact";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

/**
 * Submit contact form data to the backend
 */
export async function submitContactForm(data: {
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  agentId?: string;
  propertyId?: string;
  source?: string;
}): Promise<ContactSubmission> {
  try {
    const response = await fetch(`${API_BASE}/api/contact-submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error || `API returned ${response.status}`
      );
    }

    const result = await response.json();
    return result.data;
  } catch (err) {
    console.error("Failed to submit contact form:", err);
    throw new Error(
      err instanceof Error
        ? err.message
        : "Failed to submit contact form"
    );
  }
}

/**
 * Fetch contact form submissions (admin only)
 */
export async function fetchContactSubmissions(
  filters?: ContactSubmissionFilters
): Promise<{
  submissions: ContactSubmission[];
  total: number;
  page: number;
  pages: number;
}> {
  try {
    const params = new URLSearchParams();

    if (filters?.status && filters.status !== "all") {
      params.append("status", filters.status);
    }
    if (filters?.interest) {
      params.append("interest", filters.interest);
    }
    if (filters?.startDate) {
      params.append("startDate", filters.startDate.toISOString());
    }
    if (filters?.endDate) {
      params.append("endDate", filters.endDate.toISOString());
    }
    if (filters?.search) {
      params.append("search", filters.search);
    }
    if (filters?.page) {
      params.append("page", filters.page.toString());
    }
    if (filters?.limit) {
      params.append("limit", filters.limit.toString());
    }

    const queryString = params.toString();
    const url = queryString
      ? `${API_BASE}/api/contact-submissions?${queryString}`
      : `${API_BASE}/api/contact-submissions`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const result = await response.json();
    return {
      submissions: result.data,
      total: result.total,
      page: result.page,
      pages: result.pages,
    };
  } catch (err) {
    console.error("Failed to fetch submissions:", err);
    throw new Error("Failed to fetch submissions");
  }
}

/**
 * Get a single submission by ID (admin only)
 */
export async function fetchSubmissionById(
  id: string
): Promise<ContactSubmission> {
  try {
    const response = await fetch(`${API_BASE}/api/contact-submissions/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  } catch (err) {
    console.error(`Failed to fetch submission ${id}:`, err);
    throw new Error("Failed to fetch submission");
  }
}

/**
 * Update submission status (admin only)
 */
export async function updateSubmissionStatus(
  id: string,
  status: string,
  notes?: string
): Promise<ContactSubmission> {
  try {
    const response = await fetch(`${API_BASE}/api/contact-submissions/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status,
        notes,
      }),
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  } catch (err) {
    console.error(`Failed to update submission:`, err);
    throw new Error("Failed to update submission");
  }
}
