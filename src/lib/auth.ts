import jwt from "jsonwebtoken";
import crypto from "crypto";

// ============ TYPES ============

export interface TokenPayload {
  id?: string;
  email?: string;
  role?: string;
  adminRole?: string;
  jti?: string;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface JwtOptions {
  issuer?: string;
  audience?: string;
  expiresIn?: string | number;
}

// ============ UTILITIES ============

/**
 * Get JWT secret from environment variables
 * @returns JWT secret string
 * @throws Error if JWT_SECRET is not defined
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }

  return secret;
}

/**
 * Generate a signed JWT token
 * @param payload - Token payload data
 * @param rememberMe - Whether to use longer expiration (30 days vs 1 day)
 * @returns Signed JWT token
 */
export function generateToken(
  payload: TokenPayload,
  rememberMe: boolean = false
): string {
  const secret = getJwtSecret();
  const expiresIn = rememberMe ? "30d" : "1d";

  const tokenPayload: TokenPayload = {
    ...payload,
    jti: crypto.randomUUID(), // Unique token ID
  };

  return jwt.sign(tokenPayload, secret, {
    expiresIn,
    issuer: "sglanded",
    audience: "sglanded-users",
  });
}

/**
 * Verify and decode a JWT token
 * @param token - JWT token to verify
 * @returns Decoded token payload or null if verification fails
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const secret = getJwtSecret();

    const decoded = jwt.verify(token, secret, {
      issuer: "sglanded",
      audience: "sglanded-users",
    }) as TokenPayload;

    return decoded;
  } catch (err) {
    return null;
  }
}
