/**
 * Simple in-memory rate limiter for Next.js App Router
 * Tracks requests per IP in memory (resets on server restart)
 * For production, consider using Redis or external service
 */

// ============ TYPES ============

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

export interface RateLimitOptions {
  maxRequests?: number;
  windowMs?: number;
  keyPrefix?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: Date;
}

// ============ IN-MEMORY STORE ============

const requestCounts = new Map<string, RateLimitEntry>();

// ============ UTILITIES ============

/**
 * Check if request exceeds rate limit
 * @param ip - Client IP address
 * @param options - Rate limit options
 * @returns Rate limit check result
 */
export function rateLimitCheck(
  ip: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  const {
    maxRequests = 5,
    windowMs = 15 * 60 * 1000, // 15 minutes default
    keyPrefix = "rate_limit",
  } = options;

  if (!ip) {
    // If no IP, allow (can happen in development)
    return {
      allowed: true,
      remaining: maxRequests,
      resetTime: new Date(),
    };
  }

  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();

  // Initialize or get existing entry
  let entry = requestCounts.get(key);

  if (!entry || now > entry.resetTime) {
    // Request window expired or new entry
    entry = {
      count: 0,
      resetTime: now + windowMs,
    };
    requestCounts.set(key, entry);
  }

  entry.count++;

  const remaining = Math.max(0, maxRequests - entry.count);
  const allowed = entry.count <= maxRequests;

  return {
    allowed,
    remaining,
    resetTime: new Date(entry.resetTime),
  };
}


/**
 * Reset rate limit for a given IP + prefix on successful auth
 * Call this after a successful login so legit users aren't penalised
 */
export function resetRateLimit(ip: string, keyPrefix: string): void {
  if (!ip) return;
  requestCounts.delete(`${keyPrefix}:${ip}`);
}

/**
 * Extract client IP from request
 * Handles X-Forwarded-For, X-Real-IP, and direct connection
 * @param req - Next.js Request object
 * @returns Client IP address
 */
export function getClientIP(req: {
  headers?: { get(name: string): string | null };
  ip?: string;
}): string {
  // Check headers first (for proxied requests)
  const forwardedFor = req.headers?.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIP = req.headers?.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  // Fallback to peer address
  return req.ip || "127.0.0.1";
}

/**
 * Create rate limit response
 * @param limitInfo - Result from rateLimitCheck
 * @returns JSON response with 429 status
 */
export function createRateLimitResponse(
  limitInfo: RateLimitResult
): Response {
  const resetTime = Math.ceil(
    (limitInfo.resetTime.getTime() - Date.now()) / 1000
  );

  return Response.json(
    {
      error: "Too many requests. Please try again later.",
      retryAfter: resetTime,
    },
    {
      status: 429,
      headers: {
        "Retry-After": resetTime.toString(),
        "X-RateLimit-Remaining": limitInfo.remaining.toString(),
      },
    }
  );
}