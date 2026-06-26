/**
 * API request utility with type safety
 * Handles fetch calls with consistent error handling
 */

interface ApiResponse<T = unknown> {
  error?: string;
  [key: string]: unknown;
  data?: T;
}

interface FetchOptions {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers: Record<string, string>;
  body?: string;
  credentials: "include" | "omit" | "same-origin";
}

/**
 * Make a typed API request to the server
 * @param url - Endpoint URL
 * @param method - HTTP method
 * @param body - Request body (will be JSON stringified)
 * @returns Parsed JSON response
 * @throws Error if response is not ok
 */
export async function apiRequest<T = unknown>(
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const options: FetchOptions = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include", // Important for auth cookies
  };

  const res = await fetch(url, options);
  const data: ApiResponse<T> = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }

  return (data.data || data) as T;
}
